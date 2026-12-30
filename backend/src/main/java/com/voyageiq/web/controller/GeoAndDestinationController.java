package com.voyageiq.web.controller;

import com.voyageiq.common.ApiException;
import com.voyageiq.domain.entity.*;
import com.voyageiq.domain.repository.*;
import com.voyageiq.security.AuthPrincipal;
import com.voyageiq.service.AuditService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.*;

@RestController
@RequestMapping("/api")
public class GeoAndDestinationController {

    private final CountryRepository countryRepository;
    private final RegionRepository regionRepository;
    private final DestinationRepository destinationRepository;
    private final FavoriteDestinationRepository favoriteRepository;
    private final DestinationReviewRepository reviewRepository;
    private final UserRepository userRepository;
    private final AuditService auditService;

    public GeoAndDestinationController(
        CountryRepository countryRepository,
        RegionRepository regionRepository,
        DestinationRepository destinationRepository,
        FavoriteDestinationRepository favoriteRepository,
        DestinationReviewRepository reviewRepository,
        UserRepository userRepository,
        AuditService auditService
    ) {
        this.countryRepository = countryRepository;
        this.regionRepository = regionRepository;
        this.destinationRepository = destinationRepository;
        this.favoriteRepository = favoriteRepository;
        this.reviewRepository = reviewRepository;
        this.userRepository = userRepository;
        this.auditService = auditService;
    }

    @GetMapping("/geo/countries")
    public List<Country> listCountries(@RequestParam(required = false) String continent, @RequestParam(required = false) String q) {
        List<Country> base = (continent != null && !continent.isBlank())
            ? countryRepository.findByContinentIgnoreCaseOrderByNameAsc(continent)
            : countryRepository.findAllByOrderByNameAsc();
        if (q == null || q.isBlank()) return base;
        String lower = q.toLowerCase();
        return base.stream()
            .filter(c -> c.getName().toLowerCase().contains(lower) || c.getIso2().toLowerCase().contains(lower)
                || (c.getCapital() != null && c.getCapital().toLowerCase().contains(lower)))
            .toList();
    }

    @GetMapping("/geo/countries/{iso2}/regions")
    public List<Region> listRegionsByCountry(@PathVariable String iso2) {
        return regionRepository.findByCountryIso2IgnoreCaseOrderByNameAsc(iso2);
    }

    @GetMapping("/geo/regions")
    public List<Region> listAllRegions() {
        return regionRepository.findAllByOrderByGrowthRatePctDesc();
    }

    @GetMapping("/geo/summary")
    public Map<String, Object> geoSummary() {
        List<Country> countries = countryRepository.findAll();
        Map<String, Long> byContinent = new LinkedHashMap<>();
        for (Country c : countries) {
            byContinent.merge(c.getContinent(), 1L, Long::sum);
        }
        return Map.of(
            "totalCountries", countries.size(),
            "unMemberStates", countries.stream().filter(c -> "MEMBER".equals(c.getUnStatus())).count(),
            "unObserverStates", countries.stream().filter(c -> "OBSERVER".equals(c.getUnStatus())).count(),
            "indiaRegions", regionRepository.findByCountryIso2IgnoreCaseOrderByNameAsc("IN").size(),
            "totalRegions", regionRepository.count(),
            "totalDestinations", destinationRepository.count(),
            "byContinent", byContinent
        );
    }

    @GetMapping("/destinations")
    public List<Map<String, Object>> searchDestinations(
        @RequestParam(required = false) String q,
        @RequestParam(required = false) String category,
        @RequestParam(required = false) String countryIso2,
        @RequestParam(required = false) Long regionId,
        @RequestParam(required = false) String continent,
        @RequestParam(required = false) String budgetTier,
        @RequestParam(required = false) BigDecimal maxBudget,
        @RequestParam(defaultValue = "false") boolean unescoOnly,
        @RequestParam(defaultValue = "false") boolean hiddenGemOnly,
        @AuthenticationPrincipal AuthPrincipal principal
    ) {
        Set<Long> favIds = (principal != null)
            ? favoriteRepository.findByUserIdOrderByCreatedAtDesc(principal.userId()).stream()
                .map(f -> f.getDestination().getId()).collect(java.util.stream.Collectors.toSet())
            : Set.of();

        return destinationRepository.search(
            blankToNull(q), blankToNull(category), blankToNull(countryIso2), regionId,
            blankToNull(continent), blankToNull(budgetTier), maxBudget, unescoOnly, hiddenGemOnly
        ).stream().map(d -> toDestDto(d, favIds.contains(d.getId()))).toList();
    }

    @GetMapping("/destinations/{id}")
    public Map<String, Object> getDestination(@PathVariable Long id, @AuthenticationPrincipal AuthPrincipal principal) {
        Destination d = destinationRepository.findById(id).orElseThrow(() -> ApiException.notFound("Destination not found."));
        boolean fav = principal != null && favoriteRepository.existsByUserIdAndDestinationId(principal.userId(), id);
        Map<String, Object> dto = toDestDto(d, fav);
        dto.put("reviews", reviewRepository.findByDestinationIdOrderByCreatedAtDesc(id).stream().map(r -> Map.of(
            "id", r.getId(), "author", r.getUser().getFullName(), "rating", r.getRating(),
            "title", r.getTitle(), "comment", r.getComment(), "travelMonth", r.getTravelMonth() != null ? r.getTravelMonth() : "",
            "createdAt", r.getCreatedAt()
        )).toList());
        return dto;
    }

    @PostMapping("/destinations")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    @Transactional
    public Map<String, Object> createDestination(@RequestBody Map<String, Object> body, @AuthenticationPrincipal AuthPrincipal actor) {
        String iso2 = String.valueOf(body.getOrDefault("countryIso2", "IN"));
        Country country = countryRepository.findByIso2IgnoreCase(iso2)
            .orElseThrow(() -> ApiException.badRequest("Country ISO2 not found: " + iso2));
        Destination d = new Destination();
        applyDestFields(d, body, country);
        d.setSlug(String.valueOf(body.get("name")).toLowerCase().replaceAll("[^a-z0-9]+", "-") + "-" + System.currentTimeMillis() % 10000);
        d = destinationRepository.save(d);
        auditService.log(actor, "CREATE_DESTINATION", "DESTINATION", String.valueOf(d.getId()), "Added destination " + d.getName());
        return toDestDto(d, false);
    }

    @DeleteMapping("/destinations/{id}")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    @Transactional
    public Map<String, String> deleteDestination(@PathVariable Long id, @AuthenticationPrincipal AuthPrincipal actor) {
        Destination d = destinationRepository.findById(id).orElseThrow(() -> ApiException.notFound("Destination not found."));
        destinationRepository.delete(d);
        auditService.log(actor, "DELETE_DESTINATION", "DESTINATION", String.valueOf(id), "Removed destination " + d.getName());
        return Map.of("message", "Destination deleted.");
    }

    @GetMapping("/favorites")
    public List<Map<String, Object>> myFavorites(@AuthenticationPrincipal AuthPrincipal principal) {
        if (principal == null) throw ApiException.unauthorized("Login required.");
        return favoriteRepository.findByUserIdOrderByCreatedAtDesc(principal.userId()).stream()
            .map(f -> toDestDto(f.getDestination(), true)).toList();
    }

    @PostMapping("/favorites/{destinationId}/toggle")
    @Transactional
    public Map<String, Object> toggleFavorite(@PathVariable Long destinationId, @AuthenticationPrincipal AuthPrincipal principal) {
        if (principal == null) throw ApiException.unauthorized("Login required.");
        var existing = favoriteRepository.findByUserIdAndDestinationId(principal.userId(), destinationId);
        if (existing.isPresent()) {
            favoriteRepository.delete(existing.get());
            return Map.of("favorited", false);
        }
        Destination d = destinationRepository.findById(destinationId).orElseThrow(() -> ApiException.notFound("Destination not found."));
        User u = userRepository.findById(principal.userId()).orElseThrow();
        FavoriteDestination fd = new FavoriteDestination();
        fd.setUser(u);
        fd.setDestination(d);
        favoriteRepository.save(fd);
        return Map.of("favorited", true);
    }

    @PostMapping("/destinations/{id}/reviews")
    @Transactional
    public Map<String, Object> addReview(@PathVariable Long id, @RequestBody Map<String, Object> body, @AuthenticationPrincipal AuthPrincipal principal) {
        if (principal == null) throw ApiException.unauthorized("Login required.");
        Destination d = destinationRepository.findById(id).orElseThrow(() -> ApiException.notFound("Destination not found."));
        User u = userRepository.findById(principal.userId()).orElseThrow();
        int rating = Math.max(1, Math.min(5, Integer.parseInt(String.valueOf(body.getOrDefault("rating", 5)))));

        DestinationReview rev = new DestinationReview();
        rev.setDestination(d);
        rev.setUser(u);
        rev.setRating(rating);
        rev.setTitle(String.valueOf(body.getOrDefault("title", "Great destination")));
        rev.setComment(String.valueOf(body.getOrDefault("comment", "")));
        rev.setTravelMonth(String.valueOf(body.getOrDefault("travelMonth", "")));
        reviewRepository.save(rev);

        int newCount = d.getReviewCount() + 1;
        BigDecimal newAvg = d.getRating().multiply(BigDecimal.valueOf(d.getReviewCount()))
            .add(BigDecimal.valueOf(rating))
            .divide(BigDecimal.valueOf(newCount), 2, RoundingMode.HALF_UP);
        d.setReviewCount(newCount);
        d.setRating(newAvg);
        destinationRepository.save(d);

        return Map.of("message", "Review submitted.", "newRating", newAvg, "reviewCount", newCount);
    }

    private void applyDestFields(Destination d, Map<String, Object> b, Country c) {
        d.setCountry(c);
        if (b.get("regionId") != null) {
            regionRepository.findById(Long.valueOf(b.get("regionId").toString())).ifPresent(d::setRegion);
        }
        d.setName(String.valueOf(b.get("name")));
        d.setCity(String.valueOf(b.getOrDefault("city", c.getCapital())));
        d.setCategory(String.valueOf(b.getOrDefault("category", "CULTURAL")).toUpperCase());
        d.setUnesco(Boolean.parseBoolean(String.valueOf(b.getOrDefault("unesco", false))));
        d.setHiddenGem(Boolean.parseBoolean(String.valueOf(b.getOrDefault("hiddenGem", false))));
        d.setFeatured(Boolean.parseBoolean(String.valueOf(b.getOrDefault("featured", false))));
        d.setDescription(String.valueOf(b.getOrDefault("description", "Curated travel destination.")));
        d.setAttractions(String.valueOf(b.getOrDefault("attractions", "")));
        d.setBestSeason(String.valueOf(b.getOrDefault("bestSeason", "Year-round")));
        d.setIdealDays(Integer.parseInt(String.valueOf(b.getOrDefault("idealDays", 4))));
        d.setAvgBudgetUsdPerDay(new BigDecimal(String.valueOf(b.getOrDefault("avgBudgetUsdPerDay", 90))));
        d.setBudgetTier(String.valueOf(b.getOrDefault("budgetTier", "MODERATE")).toUpperCase());
        d.setSafetyScore(Integer.parseInt(String.valueOf(b.getOrDefault("safetyScore", c.getSafetyIndex()))));
        d.setEcoScore(Integer.parseInt(String.valueOf(b.getOrDefault("ecoScore", 75))));
        d.setLocalLanguage(c.getPrimaryLanguage());
        d.setCurrencyCode(c.getCurrencyCode());
        d.setLatitude(new BigDecimal(String.valueOf(b.getOrDefault("latitude", c.getLatitude()))));
        d.setLongitude(new BigDecimal(String.valueOf(b.getOrDefault("longitude", c.getLongitude()))));
        d.setImageUrl(String.valueOf(b.getOrDefault("imageUrl", "https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&w=1200&q=80")));
    }

    private String blankToNull(String s) { return (s == null || s.isBlank()) ? null : s.trim(); }

    public static Map<String, Object> toDestDto(Destination d, boolean favorited) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", d.getId());
        m.put("name", d.getName());
        m.put("slug", d.getSlug());
        m.put("city", d.getCity());
        m.put("countryIso2", d.getCountry().getIso2());
        m.put("countryName", d.getCountry().getName());
        m.put("continent", d.getCountry().getContinent());
        m.put("regionName", d.getRegion() != null ? d.getRegion().getName() : null);
        m.put("regionId", d.getRegion() != null ? d.getRegion().getId() : null);
        m.put("category", d.getCategory());
        m.put("unesco", d.isUnesco());
        m.put("hiddenGem", d.isHiddenGem());
        m.put("featured", d.isFeatured());
        m.put("description", d.getDescription());
        m.put("attractions", d.getAttractions());
        m.put("bestSeason", d.getBestSeason());
        m.put("idealDays", d.getIdealDays());
        m.put("avgBudgetUsdPerDay", d.getAvgBudgetUsdPerDay());
        m.put("budgetTier", d.getBudgetTier());
        m.put("accommodationInfo", d.getAccommodationInfo());
        m.put("localTransport", d.getLocalTransport());
        m.put("safetyScore", d.getSafetyScore());
        m.put("safetyNotes", d.getSafetyNotes());
        m.put("ecoScore", d.getEcoScore());
        m.put("carbonFootprintKgPerDay", d.getCarbonFootprintKgPerDay());
        m.put("localLanguage", d.getLocalLanguage());
        m.put("currencyCode", d.getCurrencyCode());
        m.put("imageUrl", d.getImageUrl());
        m.put("latitude", d.getLatitude());
        m.put("longitude", d.getLongitude());
        m.put("rating", d.getRating());
        m.put("reviewCount", d.getReviewCount());
        m.put("annualVisitors", d.getAnnualVisitors());
        m.put("popularityScore", d.getPopularityScore());
        m.put("demandTrend", d.getDemandTrend());
        m.put("weatherTempC", d.getWeatherTempC());
        m.put("weatherCondition", d.getWeatherCondition());
        m.put("weatherHumidityPct", d.getWeatherHumidityPct());
        m.put("weatherSource", d.getWeatherSource());
        m.put("weatherUpdatedAt", d.getWeatherUpdatedAt());
        m.put("emergencyPolice", d.getCountry().getEmergencyPolice());
        m.put("emergencyAmbulance", d.getCountry().getEmergencyAmbulance());
        m.put("emergencyFire", d.getCountry().getEmergencyFire());
        m.put("visaGuidance", d.getCountry().getVisaGuidance());
        m.put("favorited", favorited);
        return m;
    }
}
