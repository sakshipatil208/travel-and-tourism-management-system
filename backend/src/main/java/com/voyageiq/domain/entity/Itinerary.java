package com.voyageiq.domain.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

@Entity
@Table(name = "itineraries")
public class Itinerary {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(nullable = false, length = 180)
    private String title;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "primary_destination_id")
    private Destination primaryDestination;

    @Column(name = "multi_country_codes", length = 120)
    private String multiCountryCodes;

    @Column(name = "start_date", nullable = false)
    private LocalDate startDate;

    @Column(name = "end_date", nullable = false)
    private LocalDate endDate;

    @Column(name = "budget_usd", nullable = false, precision = 10, scale = 2)
    private BigDecimal budgetUsd;

    @Column(name = "estimated_cost_usd", nullable = false, precision = 10, scale = 2)
    private BigDecimal estimatedCostUsd = BigDecimal.ZERO;

    @Column(name = "actual_spent_usd", nullable = false, precision = 10, scale = 2)
    private BigDecimal actualSpentUsd = BigDecimal.ZERO;

    @Column(name = "travelers_count", nullable = false)
    private Integer travelersCount = 1;

    @Column(name = "travel_style", nullable = false, length = 40)
    private String travelStyle = "BALANCED";

    @Column(name = "is_group_trip", nullable = false)
    private boolean groupTrip = false;

    @Column(name = "share_code", unique = true, length = 24)
    private String shareCode;

    @Column(name = "ai_generated", nullable = false)
    private boolean aiGenerated = false;

    @Column(columnDefinition = "TEXT")
    private String notes;

    @Column(nullable = false, length = 20)
    private String status = "PLANNED";

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    @PreUpdate public void onUpdate() { this.updatedAt = Instant.now(); }

    public Long getId() { return id; }
    public User getUser() { return user; }
    public void setUser(User user) { this.user = user; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public Destination getPrimaryDestination() { return primaryDestination; }
    public void setPrimaryDestination(Destination primaryDestination) { this.primaryDestination = primaryDestination; }
    public String getMultiCountryCodes() { return multiCountryCodes; }
    public void setMultiCountryCodes(String multiCountryCodes) { this.multiCountryCodes = multiCountryCodes; }
    public LocalDate getStartDate() { return startDate; }
    public void setStartDate(LocalDate startDate) { this.startDate = startDate; }
    public LocalDate getEndDate() { return endDate; }
    public void setEndDate(LocalDate endDate) { this.endDate = endDate; }
    public BigDecimal getBudgetUsd() { return budgetUsd; }
    public void setBudgetUsd(BigDecimal budgetUsd) { this.budgetUsd = budgetUsd; }
    public BigDecimal getEstimatedCostUsd() { return estimatedCostUsd; }
    public void setEstimatedCostUsd(BigDecimal estimatedCostUsd) { this.estimatedCostUsd = estimatedCostUsd; }
    public BigDecimal getActualSpentUsd() { return actualSpentUsd; }
    public void setActualSpentUsd(BigDecimal actualSpentUsd) { this.actualSpentUsd = actualSpentUsd; }
    public Integer getTravelersCount() { return travelersCount; }
    public void setTravelersCount(Integer travelersCount) { this.travelersCount = travelersCount; }
    public String getTravelStyle() { return travelStyle; }
    public void setTravelStyle(String travelStyle) { this.travelStyle = travelStyle; }
    public boolean isGroupTrip() { return groupTrip; }
    public void setGroupTrip(boolean groupTrip) { this.groupTrip = groupTrip; }
    public String getShareCode() { return shareCode; }
    public void setShareCode(String shareCode) { this.shareCode = shareCode; }
    public boolean isAiGenerated() { return aiGenerated; }
    public void setAiGenerated(boolean aiGenerated) { this.aiGenerated = aiGenerated; }
    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
