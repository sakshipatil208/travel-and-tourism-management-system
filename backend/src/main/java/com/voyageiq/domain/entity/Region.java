package com.voyageiq.domain.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;

@Entity
@Table(name = "regions")
public class Region {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "country_id", nullable = false)
    private Country country;

    @Column(nullable = false, length = 20)
    private String code;

    @Column(nullable = false, length = 120)
    private String name;

    @Column(name = "region_type", nullable = false, length = 40)
    private String regionType;

    @Column(name = "capital_city", length = 100)
    private String capitalCity;

    @Column(name = "tourist_arrivals_annual", nullable = false)
    private Integer touristArrivalsAnnual = 0;

    @Column(name = "tourism_revenue_usd", nullable = false, precision = 15, scale = 2)
    private BigDecimal tourismRevenueUsd = BigDecimal.ZERO;

    @Column(name = "infrastructure_score", nullable = false)
    private Integer infrastructureScore = 72;

    @Column(name = "growth_rate_pct", nullable = false, precision = 6, scale = 2)
    private BigDecimal growthRatePct = BigDecimal.valueOf(5.0);

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Country getCountry() { return country; }
    public void setCountry(Country country) { this.country = country; }
    public String getCode() { return code; }
    public void setCode(String code) { this.code = code; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getRegionType() { return regionType; }
    public void setRegionType(String regionType) { this.regionType = regionType; }
    public String getCapitalCity() { return capitalCity; }
    public void setCapitalCity(String capitalCity) { this.capitalCity = capitalCity; }
    public Integer getTouristArrivalsAnnual() { return touristArrivalsAnnual; }
    public void setTouristArrivalsAnnual(Integer touristArrivalsAnnual) { this.touristArrivalsAnnual = touristArrivalsAnnual; }
    public BigDecimal getTourismRevenueUsd() { return tourismRevenueUsd; }
    public void setTourismRevenueUsd(BigDecimal tourismRevenueUsd) { this.tourismRevenueUsd = tourismRevenueUsd; }
    public Integer getInfrastructureScore() { return infrastructureScore; }
    public void setInfrastructureScore(Integer infrastructureScore) { this.infrastructureScore = infrastructureScore; }
    public BigDecimal getGrowthRatePct() { return growthRatePct; }
    public void setGrowthRatePct(BigDecimal growthRatePct) { this.growthRatePct = growthRatePct; }
}
