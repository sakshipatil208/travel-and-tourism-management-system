package com.voyageiq.domain.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

@Entity
@Table(name = "bookings")
public class Booking {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "booking_ref", nullable = false, unique = true, length = 30)
    private String bookingRef;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "destination_id", nullable = false)
    private Destination destination;

    @Column(name = "booking_type", nullable = false, length = 30)
    private String bookingType;

    @Column(name = "travel_scope", nullable = false, length = 20)
    private String travelScope;

    @Column(name = "item_title", nullable = false, length = 200)
    private String itemTitle;

    @Column(name = "package_id")
    private Long packageId;

    @Column(name = "hotel_id")
    private Long hotelId;

    @Column(name = "tour_id")
    private Long tourId;

    @Column(name = "agency_id")
    private Long agencyId;

    @Column(name = "provider_id")
    private Long providerId;

    @Column(name = "operator_id")
    private Long operatorId;

    @Column(name = "start_date", nullable = false)
    private LocalDate startDate;

    @Column(name = "end_date", nullable = false)
    private LocalDate endDate;

    @Column(name = "travelers_count", nullable = false)
    private Integer travelersCount = 1;

    @Column(name = "unit_price_usd", nullable = false, precision = 10, scale = 2)
    private BigDecimal unitPriceUsd;

    @Column(name = "discount_usd", nullable = false, precision = 10, scale = 2)
    private BigDecimal discountUsd = BigDecimal.ZERO;

    @Column(name = "tax_usd", nullable = false, precision = 10, scale = 2)
    private BigDecimal taxUsd = BigDecimal.ZERO;

    @Column(name = "total_amount_usd", nullable = false, precision = 10, scale = 2)
    private BigDecimal totalAmountUsd;

    @Column(name = "currency_code", nullable = false, length = 10)
    private String currencyCode = "USD";

    @Column(nullable = false, length = 30)
    private String status = "CONFIRMED";

    @Column(name = "payment_status", nullable = false, length = 30)
    private String paymentStatus = "PENDING";

    @Column(name = "payment_method", length = 40)
    private String paymentMethod = "SANDBOX_CARD";

    @Column(name = "provider_mode", nullable = false, length = 30)
    private String providerMode = "SANDBOX_DEMO";

    @Column(name = "promo_code", length = 40)
    private String promoCode;

    @Column(name = "special_requests", length = 500)
    private String specialRequests;

    @Column(name = "cancellation_reason", length = 400)
    private String cancellationReason;

    @Column(name = "refund_amount_usd", precision = 10, scale = 2)
    private BigDecimal refundAmountUsd = BigDecimal.ZERO;

    @Column(name = "voucher_code", length = 40)
    private String voucherCode;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    @PreUpdate public void onUpdate() { this.updatedAt = Instant.now(); }

    public Long getId() { return id; }
    public String getBookingRef() { return bookingRef; }
    public void setBookingRef(String bookingRef) { this.bookingRef = bookingRef; }
    public User getUser() { return user; }
    public void setUser(User user) { this.user = user; }
    public Destination getDestination() { return destination; }
    public void setDestination(Destination destination) { this.destination = destination; }
    public String getBookingType() { return bookingType; }
    public void setBookingType(String bookingType) { this.bookingType = bookingType; }
    public String getTravelScope() { return travelScope; }
    public void setTravelScope(String travelScope) { this.travelScope = travelScope; }
    public String getItemTitle() { return itemTitle; }
    public void setItemTitle(String itemTitle) { this.itemTitle = itemTitle; }
    public Long getPackageId() { return packageId; }
    public void setPackageId(Long packageId) { this.packageId = packageId; }
    public Long getHotelId() { return hotelId; }
    public void setHotelId(Long hotelId) { this.hotelId = hotelId; }
    public Long getTourId() { return tourId; }
    public void setTourId(Long tourId) { this.tourId = tourId; }
    public Long getAgencyId() { return agencyId; }
    public void setAgencyId(Long agencyId) { this.agencyId = agencyId; }
    public Long getProviderId() { return providerId; }
    public void setProviderId(Long providerId) { this.providerId = providerId; }
    public Long getOperatorId() { return operatorId; }
    public void setOperatorId(Long operatorId) { this.operatorId = operatorId; }
    public LocalDate getStartDate() { return startDate; }
    public void setStartDate(LocalDate startDate) { this.startDate = startDate; }
    public LocalDate getEndDate() { return endDate; }
    public void setEndDate(LocalDate endDate) { this.endDate = endDate; }
    public Integer getTravelersCount() { return travelersCount; }
    public void setTravelersCount(Integer travelersCount) { this.travelersCount = travelersCount; }
    public BigDecimal getUnitPriceUsd() { return unitPriceUsd; }
    public void setUnitPriceUsd(BigDecimal unitPriceUsd) { this.unitPriceUsd = unitPriceUsd; }
    public BigDecimal getDiscountUsd() { return discountUsd; }
    public void setDiscountUsd(BigDecimal discountUsd) { this.discountUsd = discountUsd; }
    public BigDecimal getTaxUsd() { return taxUsd; }
    public void setTaxUsd(BigDecimal taxUsd) { this.taxUsd = taxUsd; }
    public BigDecimal getTotalAmountUsd() { return totalAmountUsd; }
    public void setTotalAmountUsd(BigDecimal totalAmountUsd) { this.totalAmountUsd = totalAmountUsd; }
    public String getCurrencyCode() { return currencyCode; }
    public void setCurrencyCode(String currencyCode) { this.currencyCode = currencyCode; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public String getPaymentStatus() { return paymentStatus; }
    public void setPaymentStatus(String paymentStatus) { this.paymentStatus = paymentStatus; }
    public String getPaymentMethod() { return paymentMethod; }
    public void setPaymentMethod(String paymentMethod) { this.paymentMethod = paymentMethod; }
    public String getProviderMode() { return providerMode; }
    public void setProviderMode(String providerMode) { this.providerMode = providerMode; }
    public String getPromoCode() { return promoCode; }
    public void setPromoCode(String promoCode) { this.promoCode = promoCode; }
    public String getSpecialRequests() { return specialRequests; }
    public void setSpecialRequests(String specialRequests) { this.specialRequests = specialRequests; }
    public String getCancellationReason() { return cancellationReason; }
    public void setCancellationReason(String cancellationReason) { this.cancellationReason = cancellationReason; }
    public BigDecimal getRefundAmountUsd() { return refundAmountUsd; }
    public void setRefundAmountUsd(BigDecimal refundAmountUsd) { this.refundAmountUsd = refundAmountUsd; }
    public String getVoucherCode() { return voucherCode; }
    public void setVoucherCode(String voucherCode) { this.voucherCode = voucherCode; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
