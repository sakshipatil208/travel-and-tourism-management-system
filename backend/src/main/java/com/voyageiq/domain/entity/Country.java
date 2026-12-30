package com.voyageiq.domain.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "countries")
public class Country {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 2)
    private String iso2;

    @Column(nullable = false, unique = true, length = 3)
    private String iso3;

    @Column(nullable = false, length = 120)
    private String name;

    @Column(name = "official_name", length = 180)
    private String officialName;

    @Column(nullable = false, length = 40)
    private String continent;

    @Column(length = 80)
    private String subregion;

    @Column(length = 100)
    private String capital;

    @Column(name = "currency_code", nullable = false, length = 10)
    private String currencyCode;

    @Column(name = "currency_name", length = 80)
    private String currencyName;

    @Column(name = "calling_code", length = 20)
    private String callingCode;

    @Column(name = "primary_language", length = 80)
    private String primaryLanguage;

    @Column(name = "emergency_police", length = 40)
    private String emergencyPolice;

    @Column(name = "emergency_ambulance", length = 40)
    private String emergencyAmbulance;

    @Column(name = "emergency_fire", length = 40)
    private String emergencyFire;

    @Column(nullable = false, precision = 9, scale = 6)
    private BigDecimal latitude;

    @Column(nullable = false, precision = 9, scale = 6)
    private BigDecimal longitude;

    @Column(name = "visa_guidance", length = 300)
    private String visaGuidance;

    @Column(name = "safety_index", nullable = false)
    private Integer safetyIndex = 75;

    @Column(name = "un_status", nullable = false, length = 30)
    private String unStatus = "MEMBER";

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getIso2() { return iso2; }
    public void setIso2(String iso2) { this.iso2 = iso2; }
    public String getIso3() { return iso3; }
    public void setIso3(String iso3) { this.iso3 = iso3; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getOfficialName() { return officialName; }
    public void setOfficialName(String officialName) { this.officialName = officialName; }
    public String getContinent() { return continent; }
    public void setContinent(String continent) { this.continent = continent; }
    public String getSubregion() { return subregion; }
    public void setSubregion(String subregion) { this.subregion = subregion; }
    public String getCapital() { return capital; }
    public void setCapital(String capital) { this.capital = capital; }
    public String getCurrencyCode() { return currencyCode; }
    public void setCurrencyCode(String currencyCode) { this.currencyCode = currencyCode; }
    public String getCurrencyName() { return currencyName; }
    public void setCurrencyName(String currencyName) { this.currencyName = currencyName; }
    public String getCallingCode() { return callingCode; }
    public void setCallingCode(String callingCode) { this.callingCode = callingCode; }
    public String getPrimaryLanguage() { return primaryLanguage; }
    public void setPrimaryLanguage(String primaryLanguage) { this.primaryLanguage = primaryLanguage; }
    public String getEmergencyPolice() { return emergencyPolice; }
    public void setEmergencyPolice(String emergencyPolice) { this.emergencyPolice = emergencyPolice; }
    public String getEmergencyAmbulance() { return emergencyAmbulance; }
    public void setEmergencyAmbulance(String emergencyAmbulance) { this.emergencyAmbulance = emergencyAmbulance; }
    public String getEmergencyFire() { return emergencyFire; }
    public void setEmergencyFire(String emergencyFire) { this.emergencyFire = emergencyFire; }
    public BigDecimal getLatitude() { return latitude; }
    public void setLatitude(BigDecimal latitude) { this.latitude = latitude; }
    public BigDecimal getLongitude() { return longitude; }
    public void setLongitude(BigDecimal longitude) { this.longitude = longitude; }
    public String getVisaGuidance() { return visaGuidance; }
    public void setVisaGuidance(String visaGuidance) { this.visaGuidance = visaGuidance; }
    public Integer getSafetyIndex() { return safetyIndex; }
    public void setSafetyIndex(Integer safetyIndex) { this.safetyIndex = safetyIndex; }
    public String getUnStatus() { return unStatus; }
    public void setUnStatus(String unStatus) { this.unStatus = unStatus; }
    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
