package com.voyageiq.web.controller;

import com.voyageiq.common.ApiException;
import com.voyageiq.domain.entity.*;
import com.voyageiq.domain.repository.*;
import com.voyageiq.security.AuthPrincipal;
import com.voyageiq.service.AuditService;
import com.voyageiq.service.NotificationService;
import com.voyageiq.service.ReportExportService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.*;

@RestController
@RequestMapping("/api/bookings")
public class BookingController {

    private final BookingRepository bookingRepository;
    private final PaymentRepository paymentRepository;
    private final DestinationRepository destinationRepository;
    private final TravelPackageRepository packageRepository;
    private final HotelRepository hotelRepository;
    private final TourRepository tourRepository;
    private final SeasonalOfferRepository offerRepository;
    private final UserRepository userRepository;
    private final AuditService auditService;
    private final NotificationService notificationService;
    private final ReportExportService exportService;

    @Value("${app.integrations.booking-provider.enabled:false}")
    private boolean liveBookingProvider;

    public BookingController(
        BookingRepository bookingRepository,
        PaymentRepository paymentRepository,
        DestinationRepository destinationRepository,
        TravelPackageRepository packageRepository,
        HotelRepository hotelRepository,
        TourRepository tourRepository,
        SeasonalOfferRepository offerRepository,
        UserRepository userRepository,
        AuditService auditService,
        NotificationService notificationService,
        ReportExportService exportService
    ) {
        this.bookingRepository = bookingRepository;
        this.paymentRepository = paymentRepository;
        this.destinationRepository = destinationRepository;
        this.packageRepository = packageRepository;
        this.hotelRepository = hotelRepository;
        this.tourRepository = tourRepository;
        this.offerRepository = offerRepository;
        this.userRepository = userRepository;
        this.auditService = auditService;
        this.notificationService = notificationService;
        this.exportService = exportService;
    }

    @GetMapping
    public List<Map<String, Object>> listBookings(@AuthenticationPrincipal AuthPrincipal principal) {
        if (principal == null) throw ApiException.unauthorized("Authentication required.");
        List<Booking> list = switch (principal.role()) {
            case "ROLE_SUPER_ADMIN", "ROLE_GOVERNMENT" -> bookingRepository.findAllByOrderByCreatedAtDesc();
            case "ROLE_AGENCY" -> bookingRepository.findAllByOrderByCreatedAtDesc().stream()
                .filter(b -> "PACKAGE".equals(b.getBookingType()) || principal.userId().equals(b.getAgencyId())).toList();
            case "ROLE_HOTEL_PROVIDER" -> bookingRepository.findAllByOrderByCreatedAtDesc().stream()
                .filter(b -> "HOTEL".equals(b.getBookingType()) || principal.userId().equals(b.getProviderId())).toList();
            case "ROLE_TOUR_OPERATOR" -> bookingRepository.findAllByOrderByCreatedAtDesc().stream()
                .filter(b -> "TOUR".equals(b.getBookingType()) || "ACTIVITY".equals(b.getBookingType()) || principal.userId().equals(b.getOperatorId())).toList();
            default -> bookingRepository.findByUserIdOrderByCreatedAtDesc(principal.userId());
        };
        return list.stream().map(this::toDto).toList();
    }

    @PostMapping
    @Transactional
    public Map<String, Object> createBooking(@RequestBody Map<String, Object> body, @AuthenticationPrincipal AuthPrincipal principal) {
        User user = userRepository.findById(principal.userId()).orElseThrow();
        Destination dest = destinationRepository.findById(Long.valueOf(body.get("destinationId").toString()))
            .orElseThrow(() -> ApiException.badRequest("Destination not found."));

        String type = String.valueOf(body.getOrDefault("bookingType", "PACKAGE")).toUpperCase();
        String scope = "IN".equalsIgnoreCase(dest.getCountry().getIso2()) ? "DOMESTIC" : "INTERNATIONAL";
        int travelers = Math.max(1, Integer.parseInt(String.valueOf(body.getOrDefault("travelersCount", 1))));
        LocalDate start = LocalDate.parse(String.valueOf(body.getOrDefault("startDate", LocalDate.now().plusDays(14))));
        LocalDate end = LocalDate.parse(String.valueOf(body.getOrDefault("endDate", start.plusDays(4))));

        BigDecimal unitPrice = new BigDecimal(String.valueOf(body.getOrDefault("unitPriceUsd", dest.getAvgBudgetUsdPerDay().multiply(BigDecimal.valueOf(3)))));
        String itemTitle = String.valueOf(body.getOrDefault("itemTitle", dest.getName() + " " + type + " Reservation"));

        Booking b = new Booking();
        b.setBookingRef("VIQ-" + LocalDate.now().getYear() + "-" + (1000 + new Random().nextInt(8999)));
        b.setUser(user);
        b.setDestination(dest);
        b.setBookingType(type);
        b.setTravelScope(scope);
        b.setItemTitle(itemTitle);

        if (body.get("packageId") != null) {
            Long pkgId = Long.valueOf(body.get("packageId").toString());
            TravelPackage pkg = packageRepository.findById(pkgId).orElseThrow(() -> ApiException.badRequest("Package not found."));
            b.setPackageId(pkgId);
            b.setAgencyId(pkg.getAgency().getId());
            b.setItemTitle(pkg.getTitle());
            unitPrice = pkg.getPriceUsd();
            pkg.setBookingCount(pkg.getBookingCount() + 1);
            pkg.setAvailableSlots(Math.max(0, pkg.getAvailableSlots() - travelers));
            packageRepository.save(pkg);
        }
        if (body.get("hotelId") != null) {
            Long hotelId = Long.valueOf(body.get("hotelId").toString());
            Hotel h = hotelRepository.findById(hotelId).orElseThrow(() -> ApiException.badRequest("Hotel not found."));
            b.setHotelId(hotelId);
            b.setProviderId(h.getProvider().getId());
            long nights = Math.max(1, java.time.temporal.ChronoUnit.DAYS.between(start, end));
            unitPrice = h.getPricePerNightUsd().multiply(BigDecimal.valueOf(nights));
            b.setItemTitle(h.getName() + " (" + nights + " nights)");
            h.setAvailableRooms(Math.max(0, h.getAvailableRooms() - 1));
            hotelRepository.save(h);
        }
        if (body.get("tourId") != null) {
            Long tourId = Long.valueOf(body.get("tourId").toString());
            Tour t = tourRepository.findById(tourId).orElseThrow(() -> ApiException.badRequest("Tour not found."));
            b.setTourId(tourId);
            b.setOperatorId(t.getOperator().getId());
            b.setItemTitle(t.getTitle());
            unitPrice = t.getPriceUsd();
            t.setBookedCount(Math.min(t.getCapacity(), t.getBookedCount() + travelers));
            tourRepository.save(t);
        }

        BigDecimal subtotal = unitPrice.multiply(BigDecimal.valueOf(travelers));
        BigDecimal discount = BigDecimal.ZERO;
        String promoCode = body.get("promoCode") != null ? body.get("promoCode").toString().trim().toUpperCase() : "";
        if (!promoCode.isBlank()) {
            var offerOpt = offerRepository.findByCodeIgnoreCase(promoCode);
            if (offerOpt.isPresent() && "ACTIVE".equals(offerOpt.get().getStatus())) {
                SeasonalOffer offer = offerOpt.get();
                if (subtotal.compareTo(offer.getMinAmountUsd()) >= 0 && offer.getUsedCount() < offer.getUsageLimit()) {
                    discount = subtotal.multiply(offer.getDiscountPct()).divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
                    offer.setUsedCount(offer.getUsedCount() + 1);
                    offerRepository.save(offer);
                    b.setPromoCode(promoCode);
                }
            }
        }
        BigDecimal taxPct = "DOMESTIC".equals(scope) ? BigDecimal.valueOf(5) : BigDecimal.valueOf(10);
        BigDecimal taxable = subtotal.subtract(discount).max(BigDecimal.ZERO);
        BigDecimal tax = taxable.multiply(taxPct).divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
        BigDecimal total = taxable.add(tax);

        b.setStartDate(start);
        b.setEndDate(end);
        b.setTravelersCount(travelers);
        b.setUnitPriceUsd(unitPrice);
        b.setDiscountUsd(discount);
        b.setTaxUsd(tax);
        b.setTotalAmountUsd(total);
        b.setCurrencyCode(String.valueOf(body.getOrDefault("currencyCode", "USD")));
        b.setStatus("CONFIRMED");
        b.setPaymentStatus("PAID");
        b.setPaymentMethod(String.valueOf(body.getOrDefault("paymentMethod", "SANDBOX_CARD")));
        b.setProviderMode(liveBookingProvider ? "LIVE_PROVIDER" : "SANDBOX_DEMO");
        b.setSpecialRequests(body.get("specialRequests") != null ? body.get("specialRequests").toString() : null);
        b.setVoucherCode("VCH-" + b.getBookingRef().substring(b.getBookingRef().length() - 4));
        b = bookingRepository.save(b);

        Payment pay = new Payment();
        pay.setBooking(b);
        pay.setUser(user);
        pay.setTransactionRef("TXN-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase());
        pay.setAmountUsd(total);
        pay.setPaymentType("CHARGE");
        pay.setMethod(b.getPaymentMethod());
        pay.setGateway(liveBookingProvider ? "STRIPE" : "SANDBOX");
        pay.setStatus("SUCCEEDED");
        paymentRepository.save(pay);

        notificationService.notifyUser(user.getId(), "Booking Confirmed: " + b.getBookingRef(),
            b.getItemTitle() + " (" + b.getProviderMode() + "). Voucher " + b.getVoucherCode() + " ready.",
            "BOOKING", "/wallet");
        auditService.log(principal, "CREATE_BOOKING", "BOOKING", b.getBookingRef(), "Total $" + total + " (" + b.getProviderMode() + ")");

        return toDto(b);
    }

    @PostMapping("/{id}/cancel")
    @Transactional
    public Map<String, Object> cancelBooking(@PathVariable Long id, @RequestBody(required = false) Map<String, String> body, @AuthenticationPrincipal AuthPrincipal principal) {
        Booking b = bookingRepository.findById(id).orElseThrow(() -> ApiException.notFound("Booking not found."));
        boolean canCancel = principal.userId().equals(b.getUser().getId())
            || Set.of("ROLE_SUPER_ADMIN", "ROLE_AGENCY", "ROLE_HOTEL_PROVIDER").contains(principal.role());
        if (!canCancel) throw ApiException.forbidden("Not authorized to cancel this booking.");
        if ("CANCELLED".equals(b.getStatus())) throw ApiException.badRequest("Booking already cancelled.");

        BigDecimal refund = b.getTotalAmountUsd().multiply(BigDecimal.valueOf(0.90)).setScale(2, RoundingMode.HALF_UP);
        b.setStatus("CANCELLED");
        b.setPaymentStatus("REFUNDED");
        b.setRefundAmountUsd(refund);
        b.setCancellationReason(body != null ? body.getOrDefault("reason", "Traveler requested cancellation") : "Cancelled");
        bookingRepository.save(b);

        Payment rf = new Payment();
        rf.setBooking(b);
        rf.setUser(b.getUser());
        rf.setTransactionRef("RFN-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase());
        rf.setAmountUsd(refund);
        rf.setPaymentType("REFUND");
        rf.setMethod(b.getPaymentMethod());
        rf.setGateway(liveBookingProvider ? "STRIPE" : "SANDBOX");
        rf.setStatus("REFUNDED");
        paymentRepository.save(rf);

        notificationService.notifyUser(b.getUser().getId(), "Booking Cancelled & Refund Queued",
            b.getBookingRef() + " cancelled. Refund amount: $" + refund + " (90% policy).",
            "PAYMENT", "/bookings");
        auditService.log(principal, "CANCEL_BOOKING", "BOOKING", b.getBookingRef(), "Refund $" + refund);
        return toDto(b);
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','HOTEL_PROVIDER','AGENCY','TOUR_OPERATOR')")
    @Transactional
    public Map<String, Object> updateStatus(@PathVariable Long id, @RequestBody Map<String, String> body, @AuthenticationPrincipal AuthPrincipal principal) {
        Booking b = bookingRepository.findById(id).orElseThrow(() -> ApiException.notFound("Booking not found."));
        String status = body.getOrDefault("status", b.getStatus()).toUpperCase();
        b.setStatus(status);
        bookingRepository.save(b);
        notificationService.notifyUser(b.getUser().getId(), "Reservation Updated: " + b.getBookingRef(),
            "Status changed to " + status + ".", "BOOKING", "/bookings");
        auditService.log(principal, "UPDATE_BOOKING_STATUS", "BOOKING", b.getBookingRef(), "Status -> " + status);
        return toDto(b);
    }

    @GetMapping("/{id}/voucher.pdf")
    public ResponseEntity<byte[]> downloadVoucher(@PathVariable Long id, @AuthenticationPrincipal AuthPrincipal principal) {
        Booking b = bookingRepository.findById(id).orElseThrow(() -> ApiException.notFound("Booking not found."));
        byte[] pdf = exportService.exportBookingVoucherPdf(b);
        return ResponseEntity.ok()
            .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=VoyageIQ-Voucher-" + b.getBookingRef() + ".pdf")
            .contentType(MediaType.APPLICATION_PDF)
            .body(pdf);
    }

    private Map<String, Object> toDto(Booking b) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", b.getId());
        m.put("bookingRef", b.getBookingRef());
        m.put("customerName", b.getUser().getFullName());
        m.put("customerEmail", b.getUser().getEmail());
        m.put("destinationId", b.getDestination().getId());
        m.put("destinationName", b.getDestination().getName());
        m.put("countryName", b.getDestination().getCountry().getName());
        m.put("bookingType", b.getBookingType());
        m.put("travelScope", b.getTravelScope());
        m.put("itemTitle", b.getItemTitle());
        m.put("startDate", b.getStartDate());
        m.put("endDate", b.getEndDate());
        m.put("travelersCount", b.getTravelersCount());
        m.put("unitPriceUsd", b.getUnitPriceUsd());
        m.put("discountUsd", b.getDiscountUsd());
        m.put("taxUsd", b.getTaxUsd());
        m.put("totalAmountUsd", b.getTotalAmountUsd());
        m.put("currencyCode", b.getCurrencyCode());
        m.put("status", b.getStatus());
        m.put("paymentStatus", b.getPaymentStatus());
        m.put("paymentMethod", b.getPaymentMethod());
        m.put("providerMode", b.getProviderMode());
        m.put("promoCode", b.getPromoCode());
        m.put("refundAmountUsd", b.getRefundAmountUsd());
        m.put("voucherCode", b.getVoucherCode());
        m.put("cancellationReason", b.getCancellationReason());
        m.put("createdAt", b.getCreatedAt());
        return m;
    }
}
