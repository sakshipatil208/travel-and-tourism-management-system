package com.voyageiq.web.controller;

import com.voyageiq.common.ApiException;
import com.voyageiq.domain.entity.*;
import com.voyageiq.domain.repository.*;
import com.voyageiq.security.AuthPrincipal;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.*;

@RestController
@RequestMapping("/api")
public class TravelPlannerController {

    private final ItineraryRepository itineraryRepository;
    private final ItineraryItemRepository itemRepository;
    private final TripCollaboratorRepository collaboratorRepository;
    private final TripExpenseRepository expenseRepository;
    private final WalletDocumentRepository walletRepository;
    private final DestinationRepository destinationRepository;
    private final UserRepository userRepository;

    public TravelPlannerController(
        ItineraryRepository itineraryRepository,
        ItineraryItemRepository itemRepository,
        TripCollaboratorRepository collaboratorRepository,
        TripExpenseRepository expenseRepository,
        WalletDocumentRepository walletRepository,
        DestinationRepository destinationRepository,
        UserRepository userRepository
    ) {
        this.itineraryRepository = itineraryRepository;
        this.itemRepository = itemRepository;
        this.collaboratorRepository = collaboratorRepository;
        this.expenseRepository = expenseRepository;
        this.walletRepository = walletRepository;
        this.destinationRepository = destinationRepository;
        this.userRepository = userRepository;
    }

    @GetMapping("/itineraries")
    public List<Map<String, Object>> myItineraries(@AuthenticationPrincipal AuthPrincipal principal) {
        return itineraryRepository.findByUserIdOrderByCreatedAtDesc(principal.userId()).stream()
            .map(this::toItinDto).toList();
    }

    @PostMapping("/itineraries")
    @Transactional
    public Map<String, Object> createItinerary(@RequestBody Map<String, Object> body, @AuthenticationPrincipal AuthPrincipal principal) {
        User user = userRepository.findById(principal.userId()).orElseThrow();
        Itinerary it = new Itinerary();
        it.setUser(user);
        it.setTitle(String.valueOf(body.getOrDefault("title", "New Travel Itinerary")));
        if (body.get("destinationId") != null) {
            destinationRepository.findById(Long.valueOf(body.get("destinationId").toString())).ifPresent(it::setPrimaryDestination);
        }
        it.setMultiCountryCodes(body.get("multiCountryCodes") != null ? body.get("multiCountryCodes").toString() : "IN");
        it.setStartDate(LocalDate.parse(String.valueOf(body.getOrDefault("startDate", LocalDate.now().plusDays(14)))));
        it.setEndDate(LocalDate.parse(String.valueOf(body.getOrDefault("endDate", LocalDate.now().plusDays(19)))));
        it.setBudgetUsd(new BigDecimal(String.valueOf(body.getOrDefault("budgetUsd", 1500))));
        it.setTravelersCount(Integer.parseInt(String.valueOf(body.getOrDefault("travelersCount", 2))));
        it.setTravelStyle(String.valueOf(body.getOrDefault("travelStyle", "BALANCED")).toUpperCase());
        it.setGroupTrip(Boolean.parseBoolean(String.valueOf(body.getOrDefault("isGroupTrip", false))));
        it.setShareCode("TRP-" + UUID.randomUUID().toString().substring(0, 6).toUpperCase());
        it.setNotes(body.get("notes") != null ? body.get("notes").toString() : "");
        it = itineraryRepository.save(it);
        return toItinDto(it);
    }

    @DeleteMapping("/itineraries/{id}")
    @Transactional
    public Map<String, String> deleteItinerary(@PathVariable Long id, @AuthenticationPrincipal AuthPrincipal principal) {
        Itinerary it = itineraryRepository.findById(id).orElseThrow(() -> ApiException.notFound("Itinerary not found."));
        if (!it.getUser().getId().equals(principal.userId()) && !"ROLE_SUPER_ADMIN".equals(principal.role())) {
            throw ApiException.forbidden("Not allowed.");
        }
        itineraryRepository.delete(it);
        return Map.of("message", "Itinerary deleted.");
    }

    @PostMapping("/itineraries/{id}/items")
    @Transactional
    public Map<String, Object> addItem(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        Itinerary it = itineraryRepository.findById(id).orElseThrow(() -> ApiException.notFound("Itinerary not found."));
        ItineraryItem item = new ItineraryItem();
        item.setItinerary(it);
        item.setDayNumber(Integer.parseInt(String.valueOf(body.getOrDefault("dayNumber", 1))));
        item.setTimeSlot(String.valueOf(body.getOrDefault("timeSlot", "10:00 AM")));
        item.setTitle(String.valueOf(body.get("title")));
        item.setActivityType(String.valueOf(body.getOrDefault("activityType", "SIGHTSEEING")).toUpperCase());
        item.setLocationName(String.valueOf(body.getOrDefault("locationName", "")));
        item.setEstimatedCostUsd(new BigDecimal(String.valueOf(body.getOrDefault("estimatedCostUsd", 0))));
        item.setNotes(String.valueOf(body.getOrDefault("notes", "")));
        item = itemRepository.save(item);
        it.setEstimatedCostUsd(it.getEstimatedCostUsd().add(item.getEstimatedCostUsd()));
        itineraryRepository.save(it);
        return Map.of("id", item.getId(), "title", item.getTitle(), "estimatedCostUsd", item.getEstimatedCostUsd());
    }

    @PatchMapping("/itinerary-items/{itemId}/toggle")
    @Transactional
    public Map<String, Object> toggleItem(@PathVariable Long itemId) {
        ItineraryItem item = itemRepository.findById(itemId).orElseThrow(() -> ApiException.notFound("Item not found."));
        item.setCompleted(!item.isCompleted());
        itemRepository.save(item);
        return Map.of("id", item.getId(), "completed", item.isCompleted());
    }

    @PostMapping("/itineraries/{id}/collaborators")
    @Transactional
    public Map<String, Object> addCollaborator(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        Itinerary it = itineraryRepository.findById(id).orElseThrow(() -> ApiException.notFound("Itinerary not found."));
        it.setGroupTrip(true);
        TripCollaborator c = new TripCollaborator();
        c.setItinerary(it);
        c.setMemberName(String.valueOf(body.get("memberName")));
        c.setMemberEmail(String.valueOf(body.get("memberEmail")));
        c.setRoleLabel(String.valueOf(body.getOrDefault("roleLabel", "MEMBER")));
        c = collaboratorRepository.save(c);
        // Rebalance equal split across group members
        List<TripCollaborator> all = collaboratorRepository.findByItineraryIdOrderByInvitedAtAsc(id);
        BigDecimal splitBase = it.getEstimatedCostUsd().compareTo(BigDecimal.ZERO) > 0 ? it.getEstimatedCostUsd() : it.getBudgetUsd();
        BigDecimal share = splitBase.divide(BigDecimal.valueOf(Math.max(1, all.size())), 2, RoundingMode.HALF_UP);
        for (TripCollaborator member : all) {
            member.setShareAmountUsd(share);
            collaboratorRepository.save(member);
        }
        itineraryRepository.save(it);
        return toItinDto(it);
    }

    @PatchMapping("/collaborators/{collabId}/settle")
    @Transactional
    public Map<String, Object> toggleSettle(@PathVariable Long collabId) {
        TripCollaborator c = collaboratorRepository.findById(collabId).orElseThrow();
        c.setSettled(!c.isSettled());
        collaboratorRepository.save(c);
        return Map.of("id", c.getId(), "settled", c.isSettled());
    }

    // --- EXPENSES ---
    @GetMapping("/expenses")
    public List<Map<String, Object>> myExpenses(@AuthenticationPrincipal AuthPrincipal principal) {
        return expenseRepository.findByUserIdOrderByExpenseDateDesc(principal.userId()).stream().map(e -> {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", e.getId());
            m.put("itineraryId", e.getItinerary() != null ? e.getItinerary().getId() : null);
            m.put("category", e.getCategory());
            m.put("description", e.getDescription());
            m.put("amountUsd", e.getAmountUsd());
            m.put("expenseDate", e.getExpenseDate());
            m.put("paidBy", e.getPaidBy());
            return m;
        }).toList();
    }

    @PostMapping("/expenses")
    @Transactional
    public Map<String, Object> addExpense(@RequestBody Map<String, Object> body, @AuthenticationPrincipal AuthPrincipal principal) {
        User user = userRepository.findById(principal.userId()).orElseThrow();
        TripExpense e = new TripExpense();
        e.setUser(user);
        if (body.get("itineraryId") != null) {
            itineraryRepository.findById(Long.valueOf(body.get("itineraryId").toString())).ifPresent(it -> {
                e.setItinerary(it);
                BigDecimal amt = new BigDecimal(String.valueOf(body.get("amountUsd")));
                it.setActualSpentUsd(it.getActualSpentUsd().add(amt));
                itineraryRepository.save(it);
            });
        }
        e.setCategory(String.valueOf(body.getOrDefault("category", "OTHER")).toUpperCase());
        e.setDescription(String.valueOf(body.get("description")));
        e.setAmountUsd(new BigDecimal(String.valueOf(body.get("amountUsd"))));
        e.setExpenseDate(LocalDate.parse(String.valueOf(body.getOrDefault("expenseDate", LocalDate.now()))));
        e.setPaidBy(String.valueOf(body.getOrDefault("paidBy", user.getFullName())));
        expenseRepository.save(e);
        return Map.of("id", e.getId(), "amountUsd", e.getAmountUsd(), "category", e.getCategory());
    }

    @DeleteMapping("/expenses/{id}")
    @Transactional
    public Map<String, String> deleteExpense(@PathVariable Long id) {
        expenseRepository.deleteById(id);
        return Map.of("message", "Expense deleted.");
    }

    // --- DIGITAL TRAVEL WALLET ---
    @GetMapping("/wallet/documents")
    public List<Map<String, Object>> myDocuments(@AuthenticationPrincipal AuthPrincipal principal) {
        return walletRepository.findByUserIdOrderByCreatedAtDesc(principal.userId()).stream()
            .map(this::toWalletDto).toList();
    }

    @PostMapping("/wallet/documents")
    @Transactional
    public Map<String, Object> addDocument(@RequestBody Map<String, Object> body, @AuthenticationPrincipal AuthPrincipal principal) {
        User user = userRepository.findById(principal.userId()).orElseThrow();
        WalletDocument doc = new WalletDocument();
        doc.setUser(user);
        doc.setDocType(String.valueOf(body.getOrDefault("docType", "PASSPORT")).toUpperCase());
        doc.setTitle(String.valueOf(body.get("title")));
        doc.setReferenceNumber(String.valueOf(body.getOrDefault("referenceNumber", "")));
        doc.setIssuingCountry(String.valueOf(body.getOrDefault("issuingCountry", "")));
        if (body.get("expiryDate") != null && !body.get("expiryDate").toString().isBlank()) {
            doc.setExpiryDate(LocalDate.parse(body.get("expiryDate").toString()));
        }
        doc.setStatus(String.valueOf(body.getOrDefault("status", "VALID")).toUpperCase());
        doc.setNotes(String.valueOf(body.getOrDefault("notes", "")));
        return toWalletDto(walletRepository.save(doc));
    }

    private Map<String, Object> toWalletDto(WalletDocument d) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", d.getId());
        m.put("docType", d.getDocType());
        m.put("title", d.getTitle());
        m.put("referenceNumber", d.getReferenceNumber());
        m.put("issuingCountry", d.getIssuingCountry());
        m.put("expiryDate", d.getExpiryDate());
        m.put("status", d.getStatus());
        m.put("notes", d.getNotes());
        m.put("createdAt", d.getCreatedAt());
        return m;
    }

    @DeleteMapping("/wallet/documents/{id}")
    @Transactional
    public Map<String, String> deleteDocument(@PathVariable Long id) {
        walletRepository.deleteById(id);
        return Map.of("message", "Document deleted.");
    }

    private Map<String, Object> toItinDto(Itinerary it) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", it.getId());
        m.put("title", it.getTitle());
        m.put("destinationName", it.getPrimaryDestination() != null ? it.getPrimaryDestination().getName() : "Multi-Destination");
        m.put("multiCountryCodes", it.getMultiCountryCodes());
        m.put("startDate", it.getStartDate());
        m.put("endDate", it.getEndDate());
        m.put("budgetUsd", it.getBudgetUsd());
        m.put("estimatedCostUsd", it.getEstimatedCostUsd());
        m.put("actualSpentUsd", it.getActualSpentUsd());
        m.put("travelersCount", it.getTravelersCount());
        m.put("travelStyle", it.getTravelStyle());
        m.put("groupTrip", it.isGroupTrip());
        m.put("shareCode", it.getShareCode());
        m.put("aiGenerated", it.isAiGenerated());
        m.put("notes", it.getNotes());
        m.put("status", it.getStatus());
        m.put("items", itemRepository.findByItineraryIdOrderByDayNumberAscTimeSlotAsc(it.getId()).stream().map(i -> Map.<String, Object>of(
            "id", i.getId(), "dayNumber", i.getDayNumber(), "timeSlot", i.getTimeSlot(),
            "title", i.getTitle(), "activityType", i.getActivityType(),
            "locationName", i.getLocationName() != null ? i.getLocationName() : "",
            "estimatedCostUsd", i.getEstimatedCostUsd(), "notes", i.getNotes() != null ? i.getNotes() : "",
            "completed", i.isCompleted()
        )).toList());
        m.put("collaborators", collaboratorRepository.findByItineraryIdOrderByInvitedAtAsc(it.getId()).stream().map(c -> Map.<String, Object>of(
            "id", c.getId(), "memberName", c.getMemberName(), "memberEmail", c.getMemberEmail(),
            "roleLabel", c.getRoleLabel(), "shareAmountUsd", c.getShareAmountUsd(), "settled", c.isSettled()
        )).toList());
        return m;
    }
}
