package com.voyageiq.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.voyageiq.domain.entity.*;
import com.voyageiq.domain.repository.*;
import com.voyageiq.security.AuthPrincipal;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestClient;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.*;

@Service
public class AiAgentService {

    private final DestinationRepository destinationRepository;
    private final TravelPackageRepository packageRepository;
    private final TravelAdvisoryRepository advisoryRepository;
    private final BookingRepository bookingRepository;
    private final ItineraryRepository itineraryRepository;
    private final ItineraryItemRepository itineraryItemRepository;
    private final AiChatMessageRepository chatMessageRepository;
    private final UserRepository userRepository;
    private final AnalyticsService analyticsService;
    private final RestClient restClient;
    private final ObjectMapper objectMapper;

    @Value("${app.integrations.llm.enabled:false}")
    private boolean llmEnabled;
    @Value("${app.integrations.llm.base-url:https://api.openai.com/v1}")
    private String llmBaseUrl;
    @Value("${app.integrations.llm.api-key:}")
    private String llmApiKey;
    @Value("${app.integrations.llm.model:gpt-4o-mini}")
    private String llmModel;

    public AiAgentService(
        DestinationRepository destinationRepository,
        TravelPackageRepository packageRepository,
        TravelAdvisoryRepository advisoryRepository,
        BookingRepository bookingRepository,
        ItineraryRepository itineraryRepository,
        ItineraryItemRepository itineraryItemRepository,
        AiChatMessageRepository chatMessageRepository,
        UserRepository userRepository,
        AnalyticsService analyticsService,
        RestClient restClient,
        ObjectMapper objectMapper
    ) {
        this.destinationRepository = destinationRepository;
        this.packageRepository = packageRepository;
        this.advisoryRepository = advisoryRepository;
        this.bookingRepository = bookingRepository;
        this.itineraryRepository = itineraryRepository;
        this.itineraryItemRepository = itineraryItemRepository;
        this.chatMessageRepository = chatMessageRepository;
        this.userRepository = userRepository;
        this.analyticsService = analyticsService;
        this.restClient = restClient;
        this.objectMapper = objectMapper;
    }

    public boolean isLlmConnected() {
        return llmEnabled && llmApiKey != null && !llmApiKey.isBlank();
    }

    @Transactional
    public Map<String, Object> chat(AuthPrincipal principal, String sessionId, String userPrompt) {
        String sid = (sessionId == null || sessionId.isBlank()) ? "default-" + principal.userId() : sessionId;
        User user = userRepository.findById(principal.userId()).orElseThrow();

        AiChatMessage userMsg = new AiChatMessage();
        userMsg.setUser(user);
        userMsg.setSessionId(sid);
        userMsg.setSender("USER");
        userMsg.setContent(userPrompt);
        userMsg.setEngineMode(isLlmConnected() ? "LLM_CONNECTED" : "LOCAL_RAG_AGENT");
        chatMessageRepository.save(userMsg);

        // 1. Retrieve verified RAG context from DB (destinations, packages, advisories, user's own bookings)
        String lower = userPrompt.toLowerCase(Locale.ROOT);
        List<Destination> matchedDests = retrieveRelevantDestinations(lower, user);
        List<TravelAdvisory> activeAdvisories = advisoryRepository.findByStatusOrderBySeverityAscUpdatedAtDesc("ACTIVE");
        List<Booking> userBookings = bookingRepository.findByUserIdOrderByCreatedAtDesc(user.getId());

        List<String> toolsInvoked = new ArrayList<>();
        toolsInvoked.add("rag.destination_lookup");

        String replyText;
        String engineMode = "LOCAL_RAG_AGENT";
        Map<String, Object> structuredCard = new LinkedHashMap<>();

        if (lower.contains("my booking") || lower.contains("booking status") || lower.contains("reservation") || lower.contains("refund")) {
            toolsInvoked.add("bookings.read_authorized");
            replyText = formatBookingLookupReply(userBookings);
            structuredCard.put("type", "BOOKINGS_SUMMARY");
            structuredCard.put("count", userBookings.size());
        } else if (lower.contains("risk") || lower.contains("safety") || lower.contains("advisory") || lower.contains("safe")) {
            toolsInvoked.add("advisories.risk_analyzer");
            Destination target = matchedDests.isEmpty() ? null : matchedDests.get(0);
            Map<String, Object> risk = analyzeRisk(target != null ? target.getId() : null);
            replyText = formatRiskReply(target, risk, activeAdvisories);
            structuredCard = risk;
        } else if (lower.contains("compare") && lower.contains("package")) {
            toolsInvoked.add("packages.compare");
            List<TravelPackage> topPkgs = packageRepository.findByStatusOrderByRatingDesc("ACTIVE").stream().limit(3).toList();
            replyText = formatPackageComparison(topPkgs);
            structuredCard.put("type", "PACKAGE_COMPARISON");
            structuredCard.put("packages", topPkgs.stream().map(p -> Map.of(
                "id", p.getId(), "title", p.getTitle(), "days", p.getDurationDays(),
                "priceUsd", p.getPriceUsd(), "rating", p.getRating(), "scope", p.getPackageScope()
            )).toList());
        } else if (lower.contains("insight") || lower.contains("revenue") || lower.contains("forecast") || lower.contains("demand") || lower.contains("report")) {
            if ("ROLE_SUPER_ADMIN".equals(principal.role()) || "ROLE_GOVERNMENT".equals(principal.role())
                || "ROLE_AGENCY".equals(principal.role()) || "ROLE_HOTEL_PROVIDER".equals(principal.role())) {
                toolsInvoked.add("analytics.decision_intelligence");
                Map<String, Object> overview = analyticsService.getOverview(null, null, null);
                replyText = String.format(Locale.US,
                    "**Executive Decision Intelligence Summary (Live DB)**\n\n" +
                    "- **Total Bookings:** %s (Cancellation rate: %s%%)\n" +
                    "- **Total Active Revenue:** $%s\n" +
                    "- **Projected Next-Month Revenue:** $%s\n" +
                    "- **Avg Hotel Occupancy:** %s%%\n" +
                    "- **Pending Human Approvals:** %s AI recommendations awaiting review.\n\n" +
                    "*Governance Note:* Pricing, marketing, and policy actions require explicit human sign-off from your dashboard.",
                    overview.get("totalBookings"), overview.get("cancellationRatePct"),
                    overview.get("totalRevenueUsd"), overview.get("predictedNextMonthRevenueUsd"),
                    overview.get("avgHotelOccupancyPct"), overview.get("pendingAiInsights"));
                structuredCard.put("type", "EXECUTIVE_SNAPSHOT");
                structuredCard.put("predictedNextMonthRevenueUsd", overview.get("predictedNextMonthRevenueUsd"));
            } else {
                replyText = "Executive revenue analytics are restricted to authorized admin, agency, hotel, and government roles. Ask me to plan a trip, optimize your budget, check travel risks, or review your bookings!";
            }
        } else if (lower.contains("budget") || lower.contains("cheap") || lower.contains("cost") || lower.contains("estimate")) {
            toolsInvoked.add("budget.optimizer");
            Destination target = matchedDests.isEmpty() ? destinationRepository.findAllByOrderByPopularityScoreDesc().get(0) : matchedDests.get(0);
            int days = extractNumber(lower, "day", target.getIdealDays());
            int travelers = extractNumber(lower, "people|person|traveler|guest", 2);
            double daily = target.getAvgBudgetUsdPerDay().doubleValue();
            double totalEst = daily * days * travelers;
            replyText = String.format(Locale.US,
                "**Intelligent Budget Estimate — %s**\n\n" +
                "- **Duration:** %d days | **Travelers:** %d\n" +
                "- **Estimated Total:** **$%.0f** ($%.0f / person / day)\n" +
                "- **Smart Allocation:**\n" +
                "  - Accommodation (38%%): $%.0f\n" +
                "  - Transport & Transit (24%%): $%.0f\n" +
                "  - Food & Local Culture (22%%): $%.0f\n" +
                "  - Sightseeing & Activities (16%%): $%.0f\n\n" +
                "**Sustainability Snapshot:** Eco Score **%d/100** (~%.0f kg CO₂ per day). Prefer rail/shared transfers to cut footprint by ~35%%.",
                target.getName(), days, travelers, totalEst, daily,
                totalEst * 0.38, totalEst * 0.24, totalEst * 0.22, totalEst * 0.16,
                target.getEcoScore(), target.getCarbonFootprintKgPerDay().doubleValue());
            structuredCard.put("type", "BUDGET_BREAKDOWN");
            structuredCard.put("destinationId", target.getId());
            structuredCard.put("destinationName", target.getName());
            structuredCard.put("totalUsd", Math.round(totalEst));
        } else {
            // Try external LLM if configured; otherwise produce rich grounded RAG response
            if (isLlmConnected()) {
                try {
                    String ragContext = buildRagContext(matchedDests, activeAdvisories);
                    replyText = callExternalLlm(ragContext, userPrompt);
                    engineMode = "LLM_CONNECTED";
                    toolsInvoked.add("llm.external_completion");
                } catch (Exception ex) {
                    replyText = formatRecommendationReply(matchedDests, userPrompt);
                    toolsInvoked.add("rag.local_fallback");
                }
            } else {
                replyText = formatRecommendationReply(matchedDests, userPrompt);
            }
            structuredCard.put("type", "DESTINATION_RECOMMENDATIONS");
            structuredCard.put("destinations", matchedDests.stream().limit(3).map(d -> Map.of(
                "id", d.getId(), "name", d.getName(), "country", d.getCountry().getName(),
                "budgetPerDay", d.getAvgBudgetUsdPerDay(), "rating", d.getRating(),
                "safetyScore", d.getSafetyScore(), "ecoScore", d.getEcoScore()
            )).toList());
        }

        String metaJson = toJson(Map.of("tools", toolsInvoked, "card", structuredCard));
        AiChatMessage botMsg = new AiChatMessage();
        botMsg.setUser(user);
        botMsg.setSessionId(sid);
        botMsg.setSender("ASSISTANT");
        botMsg.setContent(replyText);
        botMsg.setMetadataJson(metaJson);
        botMsg.setEngineMode(engineMode);
        chatMessageRepository.save(botMsg);

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("sessionId", sid);
        out.put("reply", replyText);
        out.put("engineMode", engineMode);
        out.put("toolsInvoked", toolsInvoked);
        out.put("structuredData", structuredCard);
        out.put("messageId", botMsg.getId());
        out.put("createdAt", botMsg.getCreatedAt().toString());
        return out;
    }

    @Transactional
    public Map<String, Object> generateSmartItinerary(AuthPrincipal principal, Map<String, Object> req) {
        User user = userRepository.findById(principal.userId()).orElseThrow();
        Long destId = req.get("destinationId") != null ? Long.valueOf(req.get("destinationId").toString()) : null;
        Destination dest = (destId != null)
            ? destinationRepository.findById(destId).orElseThrow()
            : destinationRepository.findAllByOrderByPopularityScoreDesc().get(0);

        int days = req.get("days") != null ? Math.max(2, Math.min(14, Integer.parseInt(req.get("days").toString()))) : dest.getIdealDays();
        int travelers = req.get("travelers") != null ? Math.max(1, Integer.parseInt(req.get("travelers").toString())) : 2;
        String style = req.get("travelStyle") != null ? req.get("travelStyle").toString().toUpperCase() : "BALANCED";
        BigDecimal requestedBudget = req.get("budgetUsd") != null
            ? new BigDecimal(req.get("budgetUsd").toString())
            : dest.getAvgBudgetUsdPerDay().multiply(BigDecimal.valueOf((long) days * travelers));
        LocalDate startDate = req.get("startDate") != null
            ? LocalDate.parse(req.get("startDate").toString())
            : LocalDate.now().plusDays(21);
        String multiCountries = req.get("multiCountryCodes") != null ? req.get("multiCountryCodes").toString() : dest.getCountry().getIso2();

        double styleMult = switch (style) {
            case "LUXURY" -> 1.45;
            case "PREMIUM" -> 1.25;
            case "BUDGET" -> 0.72;
            case "ECO" -> 0.90;
            default -> 1.00;
        };

        List<String> attractions = Arrays.stream((dest.getAttractions() != null ? dest.getAttractions() : dest.getName()).split(","))
            .map(String::trim).filter(s -> !s.isBlank()).toList();

        Itinerary itin = new Itinerary();
        itin.setUser(user);
        itin.setTitle(days + "-Day " + style.charAt(0) + style.substring(1).toLowerCase() + " Trip: " + dest.getName());
        itin.setPrimaryDestination(dest);
        itin.setMultiCountryCodes(multiCountries);
        itin.setStartDate(startDate);
        itin.setEndDate(startDate.plusDays(days - 1L));
        itin.setBudgetUsd(requestedBudget);
        itin.setTravelersCount(travelers);
        itin.setTravelStyle(style);
        itin.setGroupTrip(Boolean.TRUE.equals(req.get("isGroupTrip")));
        itin.setShareCode("AI-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase());
        itin.setAiGenerated(true);
        itin.setNotes("AI-generated itinerary tailored to " + dest.getBestSeason() + ". Local transport: " + dest.getLocalTransport()
            + ". Safety note: " + dest.getSafetyNotes());
        itin.setStatus("PLANNED");
        itin = itineraryRepository.save(itin);

        double basePerDay = dest.getAvgBudgetUsdPerDay().doubleValue() * styleMult * travelers;
        BigDecimal totalEst = BigDecimal.ZERO;
        List<ItineraryItem> items = new ArrayList<>();

        for (int d = 1; d <= days; d++) {
            String mainAttraction = attractions.isEmpty() ? dest.getName() + " highlights" : attractions.get((d - 1) % attractions.size());
            String secondAttraction = attractions.size() > 1 ? attractions.get(d % attractions.size()) : "Local cultural quarter walk";

            items.add(createItem(itin, d, "09:00 AM",
                d == 1 ? "Arrival & Check-in at " + dest.getCity() : "Explore " + mainAttraction,
                d == 1 ? "HOTEL" : "SIGHTSEEING", dest.getCity(),
                BigDecimal.valueOf(basePerDay * 0.42).setScale(2, RoundingMode.HALF_UP),
                d == 1 ? dest.getAccommodationInfo() : "Recommended early start for lighter crowds."));

            items.add(createItem(itin, d, "01:00 PM",
                "Local Culinary Experience in " + dest.getCity(),
                "DINING", dest.getCity(),
                BigDecimal.valueOf(basePerDay * 0.22).setScale(2, RoundingMode.HALF_UP),
                "Sample authentic regional specialties and sustainable cafes."));

            items.add(createItem(itin, d, "04:00 PM",
                d == days ? "Departure Prep & Souvenir Stroll" : secondAttraction,
                d == days ? "TRANSPORT" : "ADVENTURE", dest.getCity(),
                BigDecimal.valueOf(basePerDay * 0.36).setScale(2, RoundingMode.HALF_UP),
                d == days ? "Airport/rail transfer via: " + dest.getLocalTransport() : "Golden-hour photography & guided walk."));
        }
        for (ItineraryItem item : items) {
            totalEst = totalEst.add(item.getEstimatedCostUsd());
            itineraryItemRepository.save(item);
        }
        itin.setEstimatedCostUsd(totalEst);
        itineraryRepository.save(itin);

        boolean withinBudget = totalEst.compareTo(requestedBudget) <= 0;
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("itineraryId", itin.getId());
        result.put("title", itin.getTitle());
        result.put("shareCode", itin.getShareCode());
        result.put("destination", dest.getName());
        result.put("days", days);
        result.put("budgetUsd", requestedBudget);
        result.put("estimatedCostUsd", totalEst);
        result.put("withinBudget", withinBudget);
        result.put("budgetAdvice", withinBudget
            ? "Great balance! You retain $" + requestedBudget.subtract(totalEst) + " as a contingency buffer."
            : "Estimated cost exceeds target budget by $" + totalEst.subtract(requestedBudget) + ". Switch style to BUDGET or reduce hotel tier to rebalance.");
        result.put("ecoScore", dest.getEcoScore());
        result.put("carbonEstimateKg", dest.getCarbonFootprintKgPerDay().multiply(BigDecimal.valueOf((long) days * travelers)));
        result.put("engineMode", isLlmConnected() ? "LLM_CONNECTED" : "LOCAL_SMART_PLANNER");
        result.put("items", items.stream().map(i -> Map.of(
            "dayNumber", i.getDayNumber(), "timeSlot", i.getTimeSlot(),
            "title", i.getTitle(), "activityType", i.getActivityType(),
            "estimatedCostUsd", i.getEstimatedCostUsd(), "notes", i.getNotes() != null ? i.getNotes() : ""
        )).toList());
        return result;
    }

    public Map<String, Object> analyzeRisk(Long destinationId) {
        Destination d = destinationId != null
            ? destinationRepository.findById(destinationId).orElse(null)
            : destinationRepository.findAllByOrderByPopularityScoreDesc().get(0);
        if (d == null) return Map.of("riskLevel", "LOW", "riskScore", 20);

        List<TravelAdvisory> advs = advisoryRepository.findByCountryIso2IgnoreCaseAndStatus(d.getCountry().getIso2(), "ACTIVE");
        int advisoryPenalty = advs.stream().mapToInt(a -> switch (a.getSeverity()) {
            case "CRITICAL" -> 35;
            case "HIGH" -> 22;
            case "MODERATE" -> 12;
            default -> 5;
        }).sum();

        int safetyRisk = Math.max(0, 100 - d.getSafetyScore());
        int crowdRisk = d.getPopularityScore() > 93 ? 16 : 8;
        int totalRisk = Math.min(95, (int) Math.round(safetyRisk * 0.65 + advisoryPenalty + crowdRisk * 0.6));
        String level = totalRisk >= 60 ? "HIGH" : totalRisk >= 35 ? "MODERATE" : "LOW";

        // Alternative safer/eco destinations in same continent or category
        List<Map<String, Object>> alternatives = destinationRepository.findAllByOrderByPopularityScoreDesc().stream()
            .filter(alt -> !alt.getId().equals(d.getId()) && alt.getSafetyScore() >= d.getSafetyScore())
            .limit(3)
            .map(alt -> {
                Map<String, Object> m = new LinkedHashMap<>();
                m.put("id", alt.getId());
                m.put("name", alt.getName());
                m.put("country", alt.getCountry().getName());
                m.put("safetyScore", alt.getSafetyScore());
                m.put("ecoScore", alt.getEcoScore());
                return m;
            }).toList();

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("type", "RISK_ANALYSIS");
        out.put("destinationName", d.getName());
        out.put("country", d.getCountry().getName());
        out.put("riskScore", totalRisk);
        out.put("riskLevel", level);
        out.put("safetyIndex", d.getSafetyScore());
        out.put("safetyNotes", d.getSafetyNotes());
        out.put("bestSeason", d.getBestSeason());
        out.put("activeAdvisories", advs.stream().map(a -> Map.of(
            "title", a.getTitle(), "severity", a.getSeverity(), "guidance", a.getGuidance() != null ? a.getGuidance() : a.getSummary()
        )).toList());
        out.put("emergencyContacts", Map.of(
            "police", d.getCountry().getEmergencyPolice(),
            "ambulance", d.getCountry().getEmergencyAmbulance(),
            "fire", d.getCountry().getEmergencyFire()
        ));
        out.put("saferAlternatives", alternatives);
        return out;
    }

    public List<Map<String, Object>> recommendDestinations(String interests, Double maxBudgetPerDay, String scope) {
        String interestStr = interests != null ? interests.toLowerCase(Locale.ROOT) : "";
        return destinationRepository.findAllByOrderByPopularityScoreDesc().stream()
            .filter(d -> maxBudgetPerDay == null || d.getAvgBudgetUsdPerDay().doubleValue() <= maxBudgetPerDay)
            .filter(d -> scope == null || scope.isBlank()
                || ("DOMESTIC".equalsIgnoreCase(scope) && "IN".equalsIgnoreCase(d.getCountry().getIso2()))
                || ("INTERNATIONAL".equalsIgnoreCase(scope) && !"IN".equalsIgnoreCase(d.getCountry().getIso2())))
            .map(d -> {
                int score = d.getPopularityScore() / 2 + d.getSafetyScore() / 5 + d.getEcoScore() / 5;
                if (!interestStr.isBlank()) {
                    for (String tag : interestStr.split(",")) {
                        String t = tag.trim();
                        if (!t.isBlank() && (d.getCategory().toLowerCase().contains(t)
                            || d.getDescription().toLowerCase().contains(t)
                            || (d.getAttractions() != null && d.getAttractions().toLowerCase().contains(t)))) {
                            score += 18;
                        }
                    }
                }
                int matchPct = Math.min(99, score);
                Map<String, Object> m = new LinkedHashMap<>();
                m.put("id", d.getId());
                m.put("name", d.getName());
                m.put("city", d.getCity());
                m.put("country", d.getCountry().getName());
                m.put("category", d.getCategory());
                m.put("matchScorePct", matchPct);
                m.put("avgBudgetUsdPerDay", d.getAvgBudgetUsdPerDay());
                m.put("rating", d.getRating());
                m.put("ecoScore", d.getEcoScore());
                m.put("safetyScore", d.getSafetyScore());
                m.put("bestSeason", d.getBestSeason());
                m.put("imageUrl", d.getImageUrl());
                m.put("demandTrend", d.getDemandTrend());
                return m;
            })
            .sorted((a, b) -> Integer.compare((Integer) b.get("matchScorePct"), (Integer) a.get("matchScorePct")))
            .limit(8)
            .toList();
    }

    private ItineraryItem createItem(Itinerary itin, int day, String slot, String title, String type, String loc, BigDecimal cost, String notes) {
        ItineraryItem item = new ItineraryItem();
        item.setItinerary(itin);
        item.setDayNumber(day);
        item.setTimeSlot(slot);
        item.setTitle(title);
        item.setActivityType(type);
        item.setLocationName(loc);
        item.setEstimatedCostUsd(cost);
        item.setNotes(notes);
        return item;
    }

    private List<Destination> retrieveRelevantDestinations(String lower, User user) {
        List<Destination> all = destinationRepository.findAllByOrderByPopularityScoreDesc();
        List<Destination> direct = all.stream()
            .filter(d -> lower.contains(d.getCity().toLowerCase()) || lower.contains(d.getCountry().getName().toLowerCase())
                || lower.contains(d.getName().toLowerCase().split(" ")[0]))
            .limit(4).toList();
        if (!direct.isEmpty()) return direct;

        String interests = user.getTravelInterests() != null ? user.getTravelInterests().toLowerCase() : "";
        return all.stream()
            .filter(d -> lower.contains(d.getCategory().toLowerCase())
                || (lower.contains("beach") && "BEACH".equals(d.getCategory()))
                || (lower.contains("mountain") && "MOUNTAIN".equals(d.getCategory()))
                || (lower.contains("island") && "ISLAND".equals(d.getCategory()))
                || (lower.contains("heritage") && "HERITAGE".equals(d.getCategory()))
                || (lower.contains("hidden") && d.isHiddenGem())
                || (lower.contains("eco") && d.getEcoScore() >= 85)
                || (lower.contains("india") && "IN".equals(d.getCountry().getIso2()))
                || (!interests.isBlank() && interests.contains(d.getCategory().toLowerCase())))
            .limit(4).toList();
    }

    private String formatBookingLookupReply(List<Booking> bookings) {
        if (bookings.isEmpty()) {
            return "You don't have any active bookings yet. Head to **Destinations** or **Bookings** to explore packages, hotels, and guided tours (sandbox demo mode).";
        }
        StringBuilder sb = new StringBuilder("**Your Authorized Booking Summary:**\n\n");
        for (Booking b : bookings.stream().limit(5).toList()) {
            sb.append(String.format(Locale.US, "- **%s** — %s (`%s` | Payment: `%s` | **$%.2f**)\n",
                b.getBookingRef(), b.getItemTitle(), b.getStatus(), b.getPaymentStatus(), b.getTotalAmountUsd()));
        }
        sb.append("\nYou can download PDF vouchers & invoices anytime from **Digital Wallet** or **Bookings**.");
        return sb.toString();
    }

    private String formatRiskReply(Destination target, Map<String, Object> risk, List<TravelAdvisory> advs) {
        String name = target != null ? target.getName() : "Global Portfolio";
        return String.format(
            "**AI Travel Risk & Safety Assessment — %s**\n\n" +
            "- **Risk Level:** `%s` (Score: %s/100)\n" +
            "- **Destination Safety Index:** %s/100\n" +
            "- **Best Visiting Season:** %s\n" +
            "- **Key Guidance:** %s\n" +
            "- **Active Global Advisories:** %d tracked in database.\n\n" +
            "*Verify official embassy guidance prior to international departures.*",
            name, risk.get("riskLevel"), risk.get("riskScore"), risk.get("safetyIndex"),
            risk.get("bestSeason"), risk.get("safetyNotes"), advs.size());
    }

    private String formatPackageComparison(List<TravelPackage> pkgs) {
        StringBuilder sb = new StringBuilder("**Top Curated Travel Packages Compared:**\n\n");
        for (TravelPackage p : pkgs) {
            sb.append(String.format(Locale.US, "- **%s** (%s) — %d days | **$%.0f** | ★ %s | %d slots left\n",
                p.getTitle(), p.getPackageScope(), p.getDurationDays(), p.getPriceUsd(), p.getRating(), p.getAvailableSlots()));
        }
        sb.append("\nTip: Use promo code **VOYAGE15** for eligible bookings above $400.");
        return sb.toString();
    }

    private String formatRecommendationReply(List<Destination> dests, String prompt) {
        List<Destination> list = dests.isEmpty() ? destinationRepository.findByFeaturedTrueOrderByPopularityScoreDesc().stream().limit(3).toList() : dests;
        StringBuilder sb = new StringBuilder("Based on verified VoyageIQ destination data, here are my top recommendations:\n\n");
        for (Destination d : list.stream().limit(3).toList()) {
            sb.append(String.format(Locale.US, "- **%s** (%s) — ~$%.0f/day | Best: %s | Safety %d/100 | Eco %d/100\n  *%s*\n",
                d.getName(), d.getCountry().getName(), d.getAvgBudgetUsdPerDay(), d.getBestSeason(),
                d.getSafetyScore(), d.getEcoScore(), d.getDescription()));
        }
        sb.append("\nAsk me to *\"estimate budget for Kyoto for 5 days for 2 people\"*, *\"check safety for Ladakh\"*, *\"compare packages\"*, or use the **Smart Trip Generator** to save a full day-by-day itinerary!");
        return sb.toString();
    }

    private String buildRagContext(List<Destination> dests, List<TravelAdvisory> advs) {
        StringBuilder sb = new StringBuilder("Verified destinations:\n");
        for (Destination d : dests) {
            sb.append("- ").append(d.getName()).append(" (").append(d.getCountry().getName())
              .append("), budget $").append(d.getAvgBudgetUsdPerDay()).append("/day, best: ").append(d.getBestSeason())
              .append(", safety ").append(d.getSafetyScore()).append(", eco ").append(d.getEcoScore()).append("\n");
        }
        sb.append("Active advisories:\n");
        for (TravelAdvisory a : advs.stream().limit(5).toList()) {
            sb.append("- ").append(a.getCountry().getName()).append(": ").append(a.getTitle()).append(" (").append(a.getSeverity()).append(")\n");
        }
        return sb.toString();
    }

    private String callExternalLlm(String ragContext, String userPrompt) {
        Map<String, Object> body = Map.of(
            "model", llmModel,
            "messages", List.of(
                Map.of("role", "system", "content", "You are VoyageIQ, an expert travel AI assistant. Answer concisely using ONLY verified facts below when referencing platform data.\n" + ragContext),
                Map.of("role", "user", "content", userPrompt)
            )
        );
        String resp = restClient.post()
            .uri(llmBaseUrl + "/chat/completions")
            .header("Authorization", "Bearer " + llmApiKey)
            .header("Content-Type", "application/json")
            .body(body)
            .retrieve()
            .body(String.class);
        try {
            JsonNode node = objectMapper.readTree(resp);
            return node.path("choices").get(0).path("message").path("content").asText();
        } catch (Exception e) {
            throw new IllegalStateException("Failed to parse LLM response");
        }
    }

    private int extractNumber(String text, String keywordRegex, int fallback) {
        var m = java.util.regex.Pattern.compile("(\\d{1,2})\\s*(?:" + keywordRegex + ")").matcher(text);
        return m.find() ? Math.max(1, Integer.parseInt(m.group(1))) : fallback;
    }

    private String toJson(Object obj) {
        try { return objectMapper.writeValueAsString(obj); } catch (Exception e) { return "{}"; }
    }
}
