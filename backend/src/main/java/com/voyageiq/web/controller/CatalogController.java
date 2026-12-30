package com.voyageiq.web.controller;

import com.voyageiq.common.ApiException;
import com.voyageiq.domain.entity.*;
import com.voyageiq.domain.repository.*;
import com.voyageiq.security.AuthPrincipal;
import com.voyageiq.service.AuditService;
import com.voyageiq.service.NotificationService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.*;

@RestController
@RequestMapping("/api")
public class CatalogController {

    private final TravelPackageRepository packageRepository;
    private final SeasonalOfferRepository offerRepository;
    private final HotelRepository hotelRepository;
    private final HotelRoomRepository roomRepository;
    private final TourRepository tourRepository;
    private final DestinationRepository destinationRepository;
    private final UserRepository userRepository;
    private final AuditService auditService;
    private final NotificationService notificationService;

    public CatalogController(
        TravelPackageRepository packageRepository,
        SeasonalOfferRepository offerRepository,
        HotelRepository hotelRepository,
        HotelRoomRepository roomRepository,
        TourRepository tourRepository,
        DestinationRepository destinationRepository,
        UserRepository userRepository,
        AuditService auditService,
        NotificationService notificationService
    ) {
        this.packageRepository = packageRepository;
        this.offerRepository = offerRepository;
        this.hotelRepository = hotelRepository;
        this.roomRepository = roomRepository;
        this.tourRepository = tourRepository;
        this.destinationRepository = destinationRepository;
        this.userRepository = userRepository;
        this.auditService = auditService;
        this.notificationService = notificationService;
    }

    // --- PACKAGES ---
    @GetMapping("/packages")
    public List<Map<String, Object>> listPackages(@RequestParam(required = false) String scope) {
        return packageRepository.findAllByOrderByBookingCountDesc().stream()
            .filter(p -> scope == null || scope.isBlank() || scope.equalsIgnoreCase(p.getPackageScope()))
            .map(this::toPkgDto).toList();
    }

    @PostMapping("/packages")
    @PreAuthorize("hasAnyRole('AGENCY','SUPER_ADMIN')")
    @Transactional
    public Map<String, Object> createPackage(@RequestBody Map<String, Object> body, @AuthenticationPrincipal AuthPrincipal actor) {
        User agency = userRepository.findById(actor.userId()).orElseThrow();
        Destination dest = destinationRepository.findById(Long.valueOf(body.get("destinationId").toString()))
            .orElseThrow(() -> ApiException.badRequest("Destination not found."));

        TravelPackage p = new TravelPackage();
        p.setAgency(agency);
        p.setDestination(dest);
        p.setTitle(String.valueOf(body.get("title")));
        p.setDescription(String.valueOf(body.getOrDefault("description", "Curated travel experience.")));
        p.setPackageScope(String.valueOf(body.getOrDefault("packageScope", "DOMESTIC")).toUpperCase());
        p.setDurationDays(Integer.parseInt(String.valueOf(body.getOrDefault("durationDays", 5))));
        p.setPriceUsd(new BigDecimal(String.valueOf(body.getOrDefault("priceUsd", 750))));
        p.setDiscountPct(new BigDecimal(String.valueOf(body.getOrDefault("discountPct", 0))));
        p.setMaxTravelers(Integer.parseInt(String.valueOf(body.getOrDefault("maxTravelers", 16))));
        p.setAvailableSlots(p.getMaxTravelers());
        p.setInclusions(String.valueOf(body.getOrDefault("inclusions", "Hotels, Breakfast, Guided Transfers")));
        p.setExclusions(String.valueOf(body.getOrDefault("exclusions", "Flights, Personal expenses")));
        p.setHotelPartner(String.valueOf(body.getOrDefault("hotelPartner", "Verified Partner Hotels")));
        p.setTransportPartner(String.valueOf(body.getOrDefault("transportPartner", "Meridian Fleet")));
        p.setCommissionPct(new BigDecimal(String.valueOf(body.getOrDefault("commissionPct", 10))));
        p.setImageUrl(dest.getImageUrl());
        p = packageRepository.save(p);
        auditService.log(actor, "CREATE_PACKAGE", "TRAVEL_PACKAGE", String.valueOf(p.getId()), "Created package: " + p.getTitle());
        return toPkgDto(p);
    }

    @DeleteMapping("/packages/{id}")
    @PreAuthorize("hasAnyRole('AGENCY','SUPER_ADMIN')")
    @Transactional
    public Map<String, String> deletePackage(@PathVariable Long id, @AuthenticationPrincipal AuthPrincipal actor) {
        packageRepository.deleteById(id);
        auditService.log(actor, "DELETE_PACKAGE", "TRAVEL_PACKAGE", String.valueOf(id), "Deleted travel package.");
        return Map.of("message", "Package deleted.");
    }

    // --- SEASONAL OFFERS ---
    @GetMapping("/offers/active")
    public List<Map<String, Object>> activeOffers() {
        return offerRepository.findAllByOrderByEndDateAsc().stream()
            .filter(o -> "ACTIVE".equals(o.getStatus()))
            .map(this::toOfferDto).toList();
    }

    @GetMapping("/offers")
    @PreAuthorize("hasAnyRole('AGENCY','HOTEL_PROVIDER','SUPER_ADMIN')")
    public List<Map<String, Object>> allOffers() {
        return offerRepository.findAllByOrderByEndDateAsc().stream().map(this::toOfferDto).toList();
    }

    @PostMapping("/offers")
    @PreAuthorize("hasAnyRole('AGENCY','HOTEL_PROVIDER','SUPER_ADMIN')")
    @Transactional
    public Map<String, Object> createOffer(@RequestBody Map<String, Object> body, @AuthenticationPrincipal AuthPrincipal actor) {
        User owner = userRepository.findById(actor.userId()).orElseThrow();
        SeasonalOffer o = new SeasonalOffer();
        o.setOwner(owner);
        o.setCode(String.valueOf(body.get("code")).trim().toUpperCase());
        o.setTitle(String.valueOf(body.get("title")));
        o.setDiscountPct(new BigDecimal(String.valueOf(body.getOrDefault("discountPct", 10))));
        o.setMinAmountUsd(new BigDecimal(String.valueOf(body.getOrDefault("minAmountUsd", 200))));
        o.setStartDate(LocalDate.parse(String.valueOf(body.getOrDefault("startDate", LocalDate.now().toString()))));
        o.setEndDate(LocalDate.parse(String.valueOf(body.getOrDefault("endDate", LocalDate.now().plusDays(60).toString()))));
        o.setUsageLimit(Integer.parseInt(String.valueOf(body.getOrDefault("usageLimit", 100))));
        o.setStatus("ACTIVE");
        o = offerRepository.save(o);
        return toOfferDto(o);
    }

    // --- HOTELS & ROOMS ---
    @GetMapping("/hotels")
    public List<Map<String, Object>> listHotels() {
        return hotelRepository.findAllByOrderByRatingDesc().stream().map(this::toHotelDto).toList();
    }

    @PostMapping("/hotels")
    @PreAuthorize("hasAnyRole('HOTEL_PROVIDER','SUPER_ADMIN')")
    @Transactional
    public Map<String, Object> createHotel(@RequestBody Map<String, Object> body, @AuthenticationPrincipal AuthPrincipal actor) {
        User provider = userRepository.findById(actor.userId()).orElseThrow();
        Destination dest = destinationRepository.findById(Long.valueOf(body.get("destinationId").toString()))
            .orElseThrow(() -> ApiException.badRequest("Destination not found."));
        Hotel h = new Hotel();
        h.setProvider(provider);
        h.setDestination(dest);
        h.setName(String.valueOf(body.get("name")));
        h.setStarRating(Integer.parseInt(String.valueOf(body.getOrDefault("starRating", 4))));
        h.setAddress(String.valueOf(body.getOrDefault("address", dest.getCity())));
        h.setDescription(String.valueOf(body.getOrDefault("description", "Comfort & hospitality partner property.")));
        h.setAmenities(String.valueOf(body.getOrDefault("amenities", "Wi-Fi, Breakfast, Concierge")));
        h.setPricePerNightUsd(new BigDecimal(String.valueOf(body.getOrDefault("pricePerNightUsd", 160))));
        h.setTotalRooms(Integer.parseInt(String.valueOf(body.getOrDefault("totalRooms", 20))));
        h.setAvailableRooms(Integer.parseInt(String.valueOf(body.getOrDefault("availableRooms", h.getTotalRooms()))));
        h.setOccupancyPct(BigDecimal.valueOf(Math.max(0, ((h.getTotalRooms() - h.getAvailableRooms()) * 100.0) / Math.max(1, h.getTotalRooms()))));
        h.setImageUrl(dest.getImageUrl());
        h = hotelRepository.save(h);
        auditService.log(actor, "CREATE_HOTEL", "HOTEL", String.valueOf(h.getId()), "Added hotel: " + h.getName());
        return toHotelDto(h);
    }

    @PatchMapping("/hotels/{id}/pricing")
    @PreAuthorize("hasAnyRole('HOTEL_PROVIDER','SUPER_ADMIN')")
    @Transactional
    public Map<String, Object> updateHotelPricing(@PathVariable Long id, @RequestBody Map<String, Object> body, @AuthenticationPrincipal AuthPrincipal actor) {
        Hotel h = hotelRepository.findById(id).orElseThrow(() -> ApiException.notFound("Hotel not found."));
        if (body.get("pricePerNightUsd") != null) h.setPricePerNightUsd(new BigDecimal(body.get("pricePerNightUsd").toString()));
        if (body.get("seasonalDiscountPct") != null) h.setSeasonalDiscountPct(new BigDecimal(body.get("seasonalDiscountPct").toString()));
        if (body.get("availableRooms") != null) {
            int avail = Math.max(0, Math.min(h.getTotalRooms(), Integer.parseInt(body.get("availableRooms").toString())));
            h.setAvailableRooms(avail);
            h.setOccupancyPct(BigDecimal.valueOf(((h.getTotalRooms() - avail) * 100.0) / Math.max(1, h.getTotalRooms())));
        }
        hotelRepository.save(h);
        auditService.log(actor, "UPDATE_HOTEL_PRICING", "HOTEL", String.valueOf(id), "Updated price/availability for " + h.getName());
        return toHotelDto(h);
    }

    @GetMapping("/hotels/{id}/rooms")
    public List<Map<String, Object>> listRooms(@PathVariable Long id) {
        return roomRepository.findByHotelIdOrderByRoomNumberAsc(id).stream().map(r -> Map.<String, Object>of(
            "id", r.getId(), "roomNumber", r.getRoomNumber(), "roomType", r.getRoomType(),
            "capacity", r.getCapacity(), "priceUsd", r.getPriceUsd(),
            "availabilityStatus", r.getAvailabilityStatus(), "amenities", r.getAmenities() != null ? r.getAmenities() : ""
        )).toList();
    }

    @PatchMapping("/rooms/{roomId}/status")
    @PreAuthorize("hasAnyRole('HOTEL_PROVIDER','SUPER_ADMIN')")
    @Transactional
    public Map<String, Object> updateRoomStatus(@PathVariable Long roomId, @RequestBody Map<String, String> body) {
        HotelRoom r = roomRepository.findById(roomId).orElseThrow(() -> ApiException.notFound("Room not found."));
        r.setAvailabilityStatus(body.getOrDefault("availabilityStatus", "AVAILABLE").toUpperCase());
        roomRepository.save(r);
        return Map.of("id", r.getId(), "availabilityStatus", r.getAvailabilityStatus());
    }

    // --- TOURS & SCHEDULES ---
    @GetMapping("/tours")
    public List<Map<String, Object>> listTours() {
        return tourRepository.findAllByOrderByStartDatetimeAsc().stream().map(this::toTourDto).toList();
    }

    @PostMapping("/tours")
    @PreAuthorize("hasAnyRole('TOUR_OPERATOR','SUPER_ADMIN')")
    @Transactional
    public Map<String, Object> createTour(@RequestBody Map<String, Object> body, @AuthenticationPrincipal AuthPrincipal actor) {
        User op = userRepository.findById(actor.userId()).orElseThrow();
        Destination dest = destinationRepository.findById(Long.valueOf(body.get("destinationId").toString()))
            .orElseThrow(() -> ApiException.badRequest("Destination not found."));
        Tour t = new Tour();
        t.setOperator(op);
        t.setDestination(dest);
        t.setTitle(String.valueOf(body.get("title")));
        t.setCategory(String.valueOf(body.getOrDefault("category", "SIGHTSEEING")).toUpperCase());
        t.setDescription(String.valueOf(body.getOrDefault("description", "Guided local experience.")));
        t.setMeetingPoint(String.valueOf(body.getOrDefault("meetingPoint", dest.getCity() + " Central")));
        t.setStartDatetime(body.get("startDatetime") != null ? Instant.parse(body.get("startDatetime").toString()) : Instant.now().plusSeconds(86400 * 7));
        t.setDurationHours(new BigDecimal(String.valueOf(body.getOrDefault("durationHours", 4.0))));
        t.setCapacity(Integer.parseInt(String.valueOf(body.getOrDefault("capacity", 14))));
        t.setPriceUsd(new BigDecimal(String.valueOf(body.getOrDefault("priceUsd", 65))));
        t.setGuideName(String.valueOf(body.getOrDefault("guideName", "Assigned Guide")));
        t.setGuidePhone(String.valueOf(body.getOrDefault("guidePhone", "")));
        t.setTransportVehicle(String.valueOf(body.getOrDefault("transportVehicle", "AC Tourist Coach")));
        t = tourRepository.save(t);
        auditService.log(actor, "CREATE_TOUR", "TOUR", String.valueOf(t.getId()), "Scheduled tour: " + t.getTitle());
        return toTourDto(t);
    }

    @PatchMapping("/tours/{id}/schedule")
    @PreAuthorize("hasAnyRole('TOUR_OPERATOR','SUPER_ADMIN')")
    @Transactional
    public Map<String, Object> updateTourSchedule(@PathVariable Long id, @RequestBody Map<String, Object> body, @AuthenticationPrincipal AuthPrincipal actor) {
        Tour t = tourRepository.findById(id).orElseThrow(() -> ApiException.notFound("Tour not found."));
        if (body.get("scheduleStatus") != null) t.setScheduleStatus(body.get("scheduleStatus").toString().toUpperCase());
        if (body.get("guideName") != null) t.setGuideName(body.get("guideName").toString());
        if (body.get("transportVehicle") != null) t.setTransportVehicle(body.get("transportVehicle").toString());
        if (body.get("note") != null) t.setLastScheduleNote(body.get("note").toString());
        tourRepository.save(t);
        notificationService.notifyRole("ROLE_CUSTOMER", "Tour Schedule Update: " + t.getTitle(),
            "Status changed to " + t.getScheduleStatus() + (t.getLastScheduleNote() != null ? " — " + t.getLastScheduleNote() : ""),
            "SCHEDULE", "/bookings");
        auditService.log(actor, "UPDATE_TOUR_SCHEDULE", "TOUR", String.valueOf(id), "Schedule status -> " + t.getScheduleStatus());
        return toTourDto(t);
    }

    private Map<String, Object> toPkgDto(TravelPackage p) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", p.getId());
        m.put("title", p.getTitle());
        m.put("description", p.getDescription());
        m.put("packageScope", p.getPackageScope());
        m.put("durationDays", p.getDurationDays());
        m.put("priceUsd", p.getPriceUsd());
        m.put("discountPct", p.getDiscountPct());
        m.put("maxTravelers", p.getMaxTravelers());
        m.put("availableSlots", p.getAvailableSlots());
        m.put("inclusions", p.getInclusions());
        m.put("exclusions", p.getExclusions());
        m.put("hotelPartner", p.getHotelPartner());
        m.put("transportPartner", p.getTransportPartner());
        m.put("commissionPct", p.getCommissionPct());
        m.put("rating", p.getRating());
        m.put("bookingCount", p.getBookingCount());
        m.put("status", p.getStatus());
        m.put("imageUrl", p.getImageUrl());
        m.put("agencyName", p.getAgency().getOrganizationName() != null ? p.getAgency().getOrganizationName() : p.getAgency().getFullName());
        m.put("destinationId", p.getDestination().getId());
        m.put("destinationName", p.getDestination().getName());
        m.put("countryName", p.getDestination().getCountry().getName());
        return m;
    }

    private Map<String, Object> toOfferDto(SeasonalOffer o) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", o.getId());
        m.put("code", o.getCode());
        m.put("title", o.getTitle());
        m.put("discountPct", o.getDiscountPct());
        m.put("minAmountUsd", o.getMinAmountUsd());
        m.put("startDate", o.getStartDate());
        m.put("endDate", o.getEndDate());
        m.put("usageLimit", o.getUsageLimit());
        m.put("usedCount", o.getUsedCount());
        m.put("status", o.getStatus());
        return m;
    }

    private Map<String, Object> toHotelDto(Hotel h) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", h.getId());
        m.put("name", h.getName());
        m.put("starRating", h.getStarRating());
        m.put("address", h.getAddress());
        m.put("description", h.getDescription());
        m.put("amenities", h.getAmenities());
        m.put("pricePerNightUsd", h.getPricePerNightUsd());
        m.put("totalRooms", h.getTotalRooms());
        m.put("availableRooms", h.getAvailableRooms());
        m.put("occupancyPct", h.getOccupancyPct());
        m.put("seasonalDiscountPct", h.getSeasonalDiscountPct());
        m.put("rating", h.getRating());
        m.put("checkInTime", h.getCheckInTime());
        m.put("checkOutTime", h.getCheckOutTime());
        m.put("imageUrl", h.getImageUrl());
        m.put("destinationId", h.getDestination().getId());
        m.put("destinationName", h.getDestination().getName());
        m.put("city", h.getDestination().getCity());
        m.put("countryName", h.getDestination().getCountry().getName());
        m.put("status", h.getStatus());
        return m;
    }

    private Map<String, Object> toTourDto(Tour t) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", t.getId());
        m.put("title", t.getTitle());
        m.put("category", t.getCategory());
        m.put("description", t.getDescription());
        m.put("meetingPoint", t.getMeetingPoint());
        m.put("startDatetime", t.getStartDatetime());
        m.put("durationHours", t.getDurationHours());
        m.put("capacity", t.getCapacity());
        m.put("bookedCount", t.getBookedCount());
        m.put("priceUsd", t.getPriceUsd());
        m.put("guideName", t.getGuideName());
        m.put("guidePhone", t.getGuidePhone());
        m.put("transportVehicle", t.getTransportVehicle());
        m.put("scheduleStatus", t.getScheduleStatus());
        m.put("lastScheduleNote", t.getLastScheduleNote());
        m.put("destinationId", t.getDestination().getId());
        m.put("destinationName", t.getDestination().getName());
        m.put("countryName", t.getDestination().getCountry().getName());
        return m;
    }
}
