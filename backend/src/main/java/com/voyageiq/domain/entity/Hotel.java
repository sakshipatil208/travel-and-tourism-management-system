package com.voyageiq.domain.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "hotels")
public class Hotel {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "provider_id", nullable = false)
    private User provider;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "destination_id", nullable = false)
    private Destination destination;

    @Column(nullable = false, length = 160)
    private String name;

    @Column(name = "star_rating", nullable = false)
    private Integer starRating = 4;

    @Column(length = 280)
    private String address;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(columnDefinition = "TEXT")
    private String amenities;

    @Column(name = "price_per_night_usd", nullable = false, precision = 10, scale = 2)
    private BigDecimal pricePerNightUsd;

    @Column(name = "total_rooms", nullable = false)
    private Integer totalRooms = 20;

    @Column(name = "available_rooms", nullable = false)
    private Integer availableRooms = 20;

    @Column(name = "occupancy_pct", nullable = false, precision = 5, scale = 2)
    private BigDecimal occupancyPct = BigDecimal.valueOf(65);

    @Column(name = "seasonal_discount_pct", nullable = false, precision = 5, scale = 2)
    private BigDecimal seasonalDiscountPct = BigDecimal.ZERO;

    @Column(nullable = false, precision = 3, scale = 2)
    private BigDecimal rating = BigDecimal.valueOf(4.4);

    @Column(name = "check_in_time", nullable = false, length = 20)
    private String checkInTime = "14:00";

    @Column(name = "check_out_time", nullable = false, length = 20)
    private String checkOutTime = "11:00";

    @Column(name = "image_url", length = 600)
    private String imageUrl;

    @Column(nullable = false, length = 20)
    private String status = "ACTIVE";

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    @PreUpdate public void onUpdate() { this.updatedAt = Instant.now(); }

    public Long getId() { return id; }
    public User getProvider() { return provider; }
    public void setProvider(User provider) { this.provider = provider; }
    public Destination getDestination() { return destination; }
    public void setDestination(Destination destination) { this.destination = destination; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public Integer getStarRating() { return starRating; }
    public void setStarRating(Integer starRating) { this.starRating = starRating; }
    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getAmenities() { return amenities; }
    public void setAmenities(String amenities) { this.amenities = amenities; }
    public BigDecimal getPricePerNightUsd() { return pricePerNightUsd; }
    public void setPricePerNightUsd(BigDecimal pricePerNightUsd) { this.pricePerNightUsd = pricePerNightUsd; }
    public Integer getTotalRooms() { return totalRooms; }
    public void setTotalRooms(Integer totalRooms) { this.totalRooms = totalRooms; }
    public Integer getAvailableRooms() { return availableRooms; }
    public void setAvailableRooms(Integer availableRooms) { this.availableRooms = availableRooms; }
    public BigDecimal getOccupancyPct() { return occupancyPct; }
    public void setOccupancyPct(BigDecimal occupancyPct) { this.occupancyPct = occupancyPct; }
    public BigDecimal getSeasonalDiscountPct() { return seasonalDiscountPct; }
    public void setSeasonalDiscountPct(BigDecimal seasonalDiscountPct) { this.seasonalDiscountPct = seasonalDiscountPct; }
    public BigDecimal getRating() { return rating; }
    public void setRating(BigDecimal rating) { this.rating = rating; }
    public String getCheckInTime() { return checkInTime; }
    public void setCheckInTime(String checkInTime) { this.checkInTime = checkInTime; }
    public String getCheckOutTime() { return checkOutTime; }
    public void setCheckOutTime(String checkOutTime) { this.checkOutTime = checkOutTime; }
    public String getImageUrl() { return imageUrl; }
    public void setImageUrl(String imageUrl) { this.imageUrl = imageUrl; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
