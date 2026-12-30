package com.voyageiq.domain.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "destinations")
public class Destination {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "country_id", nullable = false)
    private Country country;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "region_id")
    private Region region;

    @Column(nullable = false, length = 160)
    private String name;

    @Column(nullable = false, unique = true, length = 180)
    private String slug;

    @Column(nullable = false, length = 100)
    private String city;

    @Column(nullable = false, length = 40)
    private String category;

    @Column(name = "is_unesco", nullable = false)
    private boolean unesco = false;

    @Column(name = "is_hidden_gem", nullable = false)
    private boolean hiddenGem = false;

    @Column(name = "is_featured", nullable = false)
    private boolean featured = false;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String description;

    @Column(columnDefinition = "TEXT")
    private String attractions;

    @Column(name = "best_season", nullable = false, length = 120)
    private String bestSeason;

    @Column(name = "ideal_days", nullable = false)
    private Integer idealDays = 4;

    @Column(name = "avg_budget_usd_per_day", nullable = false, precision = 10, scale = 2)
    private BigDecimal avgBudgetUsdPerDay;

    @Column(name = "budget_tier", nullable = false, length = 20)
    private String budgetTier;

    @Column(name = "accommodation_info", columnDefinition = "TEXT")
    private String accommodationInfo;

    @Column(name = "local_transport", columnDefinition = "TEXT")
    private String localTransport;

    @Column(name = "safety_score", nullable = false)
    private Integer safetyScore = 80;

    @Column(name = "safety_notes", length = 500)
    private String safetyNotes;

    @Column(name = "eco_score", nullable = false)
    private Integer ecoScore = 70;

    @Column(name = "carbon_footprint_kg_per_day", nullable = false, precision = 8, scale = 2)
    private BigDecimal carbonFootprintKgPerDay = BigDecimal.valueOf(42);

    @Column(name = "local_language", length = 80)
    private String localLanguage;

    @Column(name = "currency_code", length = 10)
    private String currencyCode;

    @Column(name = "image_url", length = 600)
    private String imageUrl;

    @Column(name = "gallery_urls", columnDefinition = "TEXT")
    private String galleryUrls;

    @Column(nullable = false, precision = 9, scale = 6)
    private BigDecimal latitude;

    @Column(nullable = false, precision = 9, scale = 6)
    private BigDecimal longitude;

    @Column(nullable = false, precision = 3, scale = 2)
    private BigDecimal rating = BigDecimal.valueOf(4.50);

    @Column(name = "review_count", nullable = false)
    private Integer reviewCount = 0;

    @Column(name = "annual_visitors", nullable = false)
    private Integer annualVisitors = 0;

    @Column(name = "popularity_score", nullable = false)
    private Integer popularityScore = 70;

    @Column(name = "demand_trend", nullable = false, length = 20)
    private String demandTrend = "STABLE";

    @Column(name = "weather_temp_c", precision = 5, scale = 2)
    private BigDecimal weatherTempC;

    @Column(name = "weather_condition", length = 80)
    private String weatherCondition;

    @Column(name = "weather_humidity_pct")
    private Integer weatherHumidityPct;

    @Column(name = "weather_source", length = 80)
    private String weatherSource;

    @Column(name = "weather_updated_at")
    private Instant weatherUpdatedAt;

    @Column(nullable = false, length = 20)
    private String status = "ACTIVE";

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    @PreUpdate
    public void onUpdate() { this.updatedAt = Instant.now(); }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Country getCountry() { return country; }
    public void setCountry(Country country) { this.country = country; }
    public Region getRegion() { return region; }
    public void setRegion(Region region) { this.region = region; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getSlug() { return slug; }
    public void setSlug(String slug) { this.slug = slug; }
    public String getCity() { return city; }
    public void setCity(String city) { this.city = city; }
    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }
    public boolean isUnesco() { return unesco; }
    public void setUnesco(boolean unesco) { this.unesco = unesco; }
    public boolean isHiddenGem() { return hiddenGem; }
    public void setHiddenGem(boolean hiddenGem) { this.hiddenGem = hiddenGem; }
    public boolean isFeatured() { return featured; }
    public void setFeatured(boolean featured) { this.featured = featured; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getAttractions() { return attractions; }
    public void setAttractions(String attractions) { this.attractions = attractions; }
    public String getBestSeason() { return bestSeason; }
    public void setBestSeason(String bestSeason) { this.bestSeason = bestSeason; }
    public Integer getIdealDays() { return idealDays; }
    public void setIdealDays(Integer idealDays) { this.idealDays = idealDays; }
    public BigDecimal getAvgBudgetUsdPerDay() { return avgBudgetUsdPerDay; }
    public void setAvgBudgetUsdPerDay(BigDecimal avgBudgetUsdPerDay) { this.avgBudgetUsdPerDay = avgBudgetUsdPerDay; }
    public String getBudgetTier() { return budgetTier; }
    public void setBudgetTier(String budgetTier) { this.budgetTier = budgetTier; }
    public String getAccommodationInfo() { return accommodationInfo; }
    public void setAccommodationInfo(String accommodationInfo) { this.accommodationInfo = accommodationInfo; }
    public String getLocalTransport() { return localTransport; }
    public void setLocalTransport(String localTransport) { this.localTransport = localTransport; }
    public Integer getSafetyScore() { return safetyScore; }
    public void setSafetyScore(Integer safetyScore) { this.safetyScore = safetyScore; }
    public String getSafetyNotes() { return safetyNotes; }
    public void setSafetyNotes(String safetyNotes) { this.safetyNotes = safetyNotes; }
    public Integer getEcoScore() { return ecoScore; }
    public void setEcoScore(Integer ecoScore) { this.ecoScore = ecoScore; }
    public BigDecimal getCarbonFootprintKgPerDay() { return carbonFootprintKgPerDay; }
    public void setCarbonFootprintKgPerDay(BigDecimal carbonFootprintKgPerDay) { this.carbonFootprintKgPerDay = carbonFootprintKgPerDay; }
    public String getLocalLanguage() { return localLanguage; }
    public void setLocalLanguage(String localLanguage) { this.localLanguage = localLanguage; }
    public String getCurrencyCode() { return currencyCode; }
    public void setCurrencyCode(String currencyCode) { this.currencyCode = currencyCode; }
    public String getImageUrl() { return imageUrl; }
    public void setImageUrl(String imageUrl) { this.imageUrl = imageUrl; }
    public String getGalleryUrls() { return galleryUrls; }
    public void setGalleryUrls(String galleryUrls) { this.galleryUrls = galleryUrls; }
    public BigDecimal getLatitude() { return latitude; }
    public void setLatitude(BigDecimal latitude) { this.latitude = latitude; }
    public BigDecimal getLongitude() { return longitude; }
    public void setLongitude(BigDecimal longitude) { this.longitude = longitude; }
    public BigDecimal getRating() { return rating; }
    public void setRating(BigDecimal rating) { this.rating = rating; }
    public Integer getReviewCount() { return reviewCount; }
    public void setReviewCount(Integer reviewCount) { this.reviewCount = reviewCount; }
    public Integer getAnnualVisitors() { return annualVisitors; }
    public void setAnnualVisitors(Integer annualVisitors) { this.annualVisitors = annualVisitors; }
    public Integer getPopularityScore() { return popularityScore; }
    public void setPopularityScore(Integer popularityScore) { this.popularityScore = popularityScore; }
    public String getDemandTrend() { return demandTrend; }
    public void setDemandTrend(String demandTrend) { this.demandTrend = demandTrend; }
    public BigDecimal getWeatherTempC() { return weatherTempC; }
    public void setWeatherTempC(BigDecimal weatherTempC) { this.weatherTempC = weatherTempC; }
    public String getWeatherCondition() { return weatherCondition; }
    public void setWeatherCondition(String weatherCondition) { this.weatherCondition = weatherCondition; }
    public Integer getWeatherHumidityPct() { return weatherHumidityPct; }
    public void setWeatherHumidityPct(Integer weatherHumidityPct) { this.weatherHumidityPct = weatherHumidityPct; }
    public String getWeatherSource() { return weatherSource; }
    public void setWeatherSource(String weatherSource) { this.weatherSource = weatherSource; }
    public Instant getWeatherUpdatedAt() { return weatherUpdatedAt; }
    public void setWeatherUpdatedAt(Instant weatherUpdatedAt) { this.weatherUpdatedAt = weatherUpdatedAt; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
