package com.voyageiq.web.controller;

import com.voyageiq.common.ApiException;
import com.voyageiq.domain.entity.*;
import com.voyageiq.domain.repository.*;
import com.voyageiq.security.AuthPrincipal;
import com.voyageiq.service.AiAgentService;
import com.voyageiq.service.AnalyticsService;
import com.voyageiq.service.AuditService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.time.LocalDate;
import java.util.*;

@RestController
@RequestMapping("/api")
public class AiAndAdvisoryController {

    private final AiAgentService aiAgentService;
    private final AiChatMessageRepository chatRepository;
    private final AiRecommendationRepository recommendationRepository;
    private final TravelAdvisoryRepository advisoryRepository;
    private final CountryRepository countryRepository;
    private final RegionRepository regionRepository;
    private final UserRepository userRepository;
    private final AnalyticsService analyticsService;
    private final AuditService auditService;

    public AiAndAdvisoryController(
        AiAgentService aiAgentService,
        AiChatMessageRepository chatRepository,
        AiRecommendationRepository recommendationRepository,
        TravelAdvisoryRepository advisoryRepository,
        CountryRepository countryRepository,
        RegionRepository regionRepository,
        UserRepository userRepository,
        AnalyticsService analyticsService,
        AuditService auditService
    ) {
        this.aiAgentService = aiAgentService;
        this.chatRepository = chatRepository;
        this.recommendationRepository = recommendationRepository;
        this.advisoryRepository = advisoryRepository;
        this.countryRepository = countryRepository;
        this.regionRepository = regionRepository;
        this.userRepository = userRepository;
        this.analyticsService = analyticsService;
        this.auditService = auditService;
    }

    @PostMapping("/ai/chat")
    public Map<String, Object> chat(@RequestBody Map<String, String> body, @AuthenticationPrincipal AuthPrincipal principal) {
        String prompt = body.get("message");
        if (prompt == null || prompt.isBlank()) throw ApiException.badRequest("Message cannot be empty.");
        return aiAgentService.chat(principal, body.get("sessionId"), prompt.trim());
    }

    @GetMapping("/ai/history")
    public List<Map<String, Object>> history(@RequestParam(required = false) String sessionId, @AuthenticationPrincipal AuthPrincipal principal) {
        String sid = (sessionId == null || sessionId.isBlank()) ? "default-" + principal.userId() : sessionId;
        return chatRepository.findByUserIdAndSessionIdOrderByCreatedAtAsc(principal.userId(), sid).stream().map(m -> Map.<String, Object>of(
            "id", m.getId(), "sender", m.getSender(), "content", m.getContent(),
            "engineMode", m.getEngineMode(), "createdAt", m.getCreatedAt()
        )).toList();
    }

    @PostMapping("/ai/trip-generator")
    public Map<String, Object> tripGenerator(@RequestBody Map<String, Object> body, @AuthenticationPrincipal AuthPrincipal principal) {
        return aiAgentService.generateSmartItinerary(principal, body);
    }

    @GetMapping("/ai/risk-analysis/{destinationId}")
    public Map<String, Object> riskAnalysis(@PathVariable Long destinationId) {
        return aiAgentService.analyzeRisk(destinationId);
    }

    @GetMapping("/ai/recommendations/destinations")
    public List<Map<String, Object>> recommendDestinations(
        @RequestParam(required = false) String interests,
        @RequestParam(required = false) Double maxBudget,
        @RequestParam(required = false) String scope
    ) {
        return aiAgentService.recommendDestinations(interests, maxBudget, scope);
    }

    @GetMapping("/ai/decisions")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','AGENCY','HOTEL_PROVIDER','GOVERNMENT','TOUR_OPERATOR')")
    public List<Map<String, Object>> listDecisions(@AuthenticationPrincipal AuthPrincipal principal) {
        List<AiRecommendation> list = "ROLE_SUPER_ADMIN".equals(principal.role())
            ? recommendationRepository.findAllByOrderByCreatedAtDesc()
            : recommendationRepository.findByTargetRoleOrderByCreatedAtDesc(principal.role());
        return list.stream().map(this::toRecDto).toList();
    }

    @PostMapping("/ai/decisions/generate")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','GOVERNMENT','AGENCY','HOTEL_PROVIDER')")
    public List<Map<String, Object>> triggerInsights(@AuthenticationPrincipal AuthPrincipal actor) {
        var created = analyticsService.generateDecisionInsights();
        auditService.log(actor, "GENERATE_AI_INSIGHTS", "AI_DECISION", "batch", "Generated " + created.size() + " insights.");
        return created.stream().map(this::toRecDto).toList();
    }

    @PatchMapping("/ai/decisions/{id}/review")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','AGENCY','HOTEL_PROVIDER','GOVERNMENT')")
    @Transactional
    public Map<String, Object> reviewDecision(
        @PathVariable Long id,
        @RequestBody Map<String, String> body,
        @AuthenticationPrincipal AuthPrincipal actor
    ) {
        AiRecommendation rec = recommendationRepository.findById(id).orElseThrow(() -> ApiException.notFound("Recommendation not found."));
        String decision = body.getOrDefault("status", "APPROVED").toUpperCase();
        if (!Set.of("APPROVED", "DISMISSED").contains(decision)) {
            throw ApiException.badRequest("Status must be APPROVED or DISMISSED.");
        }
        User reviewer = userRepository.findById(actor.userId()).orElseThrow();
        rec.setStatus(decision);
        rec.setReviewedBy(reviewer);
        rec.setReviewedAt(Instant.now());
        rec.setReviewNote(body.getOrDefault("note", "Reviewed by human operator."));
        recommendationRepository.save(rec);
        auditService.log(actor, "REVIEW_AI_DECISION_" + decision, "AI_RECOMMENDATION", String.valueOf(id), rec.getTitle());
        return toRecDto(rec);
    }

    // --- GOVERNMENT TRAVEL ADVISORIES ---
    @GetMapping("/advisories")
    public List<Map<String, Object>> listAdvisories(@RequestParam(required = false) String status) {
        List<TravelAdvisory> list = (status != null && !status.isBlank())
            ? advisoryRepository.findByStatusOrderBySeverityAscUpdatedAtDesc(status.toUpperCase())
            : advisoryRepository.findAllByOrderByUpdatedAtDesc();
        return list.stream().map(this::toAdvDto).toList();
    }

    @PostMapping("/advisories")
    @PreAuthorize("hasAnyRole('GOVERNMENT','SUPER_ADMIN')")
    @Transactional
    public Map<String, Object> createAdvisory(@RequestBody Map<String, Object> body, @AuthenticationPrincipal AuthPrincipal actor) {
        String iso2 = String.valueOf(body.getOrDefault("countryIso2", "IN"));
        Country country = countryRepository.findByIso2IgnoreCase(iso2).orElseThrow(() -> ApiException.badRequest("Country not found."));
        User creator = userRepository.findById(actor.userId()).orElseThrow();
        TravelAdvisory a = new TravelAdvisory();
        a.setCountry(country);
        if (body.get("regionId") != null) {
            regionRepository.findById(Long.valueOf(body.get("regionId").toString())).ifPresent(a::setRegion);
        }
        a.setCreatedBy(creator);
        a.setTitle(String.valueOf(body.get("title")));
        a.setSeverity(String.valueOf(body.getOrDefault("severity", "MODERATE")).toUpperCase());
        a.setCategory(String.valueOf(body.getOrDefault("category", "SAFETY")).toUpperCase());
        a.setSummary(String.valueOf(body.get("summary")));
        a.setGuidance(String.valueOf(body.getOrDefault("guidance", "")));
        a.setEffectiveFrom(LocalDate.parse(String.valueOf(body.getOrDefault("effectiveFrom", LocalDate.now()))));
        if (body.get("effectiveUntil") != null && !body.get("effectiveUntil").toString().isBlank()) {
            a.setEffectiveUntil(LocalDate.parse(body.get("effectiveUntil").toString()));
        }
        a.setStatus("ACTIVE");
        a = advisoryRepository.save(a);
        auditService.log(actor, "CREATE_ADVISORY", "TRAVEL_ADVISORY", String.valueOf(a.getId()), a.getTitle());
        return toAdvDto(a);
    }

    @PatchMapping("/advisories/{id}/resolve")
    @PreAuthorize("hasAnyRole('GOVERNMENT','SUPER_ADMIN')")
    @Transactional
    public Map<String, Object> resolveAdvisory(@PathVariable Long id, @AuthenticationPrincipal AuthPrincipal actor) {
        TravelAdvisory a = advisoryRepository.findById(id).orElseThrow(() -> ApiException.notFound("Advisory not found."));
        a.setStatus("RESOLVED");
        advisoryRepository.save(a);
        auditService.log(actor, "RESOLVE_ADVISORY", "TRAVEL_ADVISORY", String.valueOf(id), a.getTitle());
        return toAdvDto(a);
    }

    private Map<String, Object> toRecDto(AiRecommendation r) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", r.getId());
        m.put("targetRole", r.getTargetRole());
        m.put("category", r.getCategory());
        m.put("title", r.getTitle());
        m.put("summary", r.getSummary());
        m.put("rationale", r.getRationale());
        m.put("supportingData", r.getSupportingData());
        m.put("confidencePct", r.getConfidencePct());
        m.put("impactLevel", r.getImpactLevel());
        m.put("requiresHumanApproval", r.isRequiresHumanApproval());
        m.put("status", r.getStatus());
        m.put("reviewedBy", r.getReviewedBy() != null ? r.getReviewedBy().getFullName() : null);
        m.put("reviewedAt", r.getReviewedAt());
        m.put("reviewNote", r.getReviewNote());
        m.put("generatedBy", r.getGeneratedBy());
        m.put("createdAt", r.getCreatedAt());
        return m;
    }

    private Map<String, Object> toAdvDto(TravelAdvisory a) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", a.getId());
        m.put("countryIso2", a.getCountry().getIso2());
        m.put("countryName", a.getCountry().getName());
        m.put("regionName", a.getRegion() != null ? a.getRegion().getName() : null);
        m.put("title", a.getTitle());
        m.put("severity", a.getSeverity());
        m.put("category", a.getCategory());
        m.put("summary", a.getSummary());
        m.put("guidance", a.getGuidance());
        m.put("effectiveFrom", a.getEffectiveFrom());
        m.put("effectiveUntil", a.getEffectiveUntil());
        m.put("status", a.getStatus());
        m.put("sourceName", a.getSourceName());
        m.put("updatedAt", a.getUpdatedAt());
        return m;
    }
}
