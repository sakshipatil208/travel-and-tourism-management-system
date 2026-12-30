package com.voyageiq.web.controller;

import com.voyageiq.common.ApiException;
import com.voyageiq.domain.entity.*;
import com.voyageiq.domain.repository.*;
import com.voyageiq.security.AuthPrincipal;
import com.voyageiq.service.*;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.*;

@RestController
@RequestMapping("/api")
public class AdminAndAnalyticsController {

    private final AnalyticsService analyticsService;
    private final ReportExportService exportService;
    private final IntegrationSyncService syncService;
    private final UserRepository userRepository;
    private final CurrencyRateRepository currencyRateRepository;
    private final PlatformSettingRepository settingRepository;
    private final AuditLogRepository auditLogRepository;
    private final GeneratedReportRepository reportRepository;
    private final IntegrationSyncLogRepository syncLogRepository;
    private final NotificationRepository notificationRepository;
    private final AuditService auditService;
    private final NotificationService notificationService;

    public AdminAndAnalyticsController(
        AnalyticsService analyticsService,
        ReportExportService exportService,
        IntegrationSyncService syncService,
        UserRepository userRepository,
        CurrencyRateRepository currencyRateRepository,
        PlatformSettingRepository settingRepository,
        AuditLogRepository auditLogRepository,
        GeneratedReportRepository reportRepository,
        IntegrationSyncLogRepository syncLogRepository,
        NotificationRepository notificationRepository,
        AuditService auditService,
        NotificationService notificationService
    ) {
        this.analyticsService = analyticsService;
        this.exportService = exportService;
        this.syncService = syncService;
        this.userRepository = userRepository;
        this.currencyRateRepository = currencyRateRepository;
        this.settingRepository = settingRepository;
        this.auditLogRepository = auditLogRepository;
        this.reportRepository = reportRepository;
        this.syncLogRepository = syncLogRepository;
        this.notificationRepository = notificationRepository;
        this.auditService = auditService;
        this.notificationService = notificationService;
    }

    // --- PUBLIC / SHARED ---
    @GetMapping("/currencies")
    public List<CurrencyRate> currencies() {
        return currencyRateRepository.findAll();
    }

    @GetMapping("/integrations/status")
    public List<Map<String, Object>> integrationStatus() {
        return syncService.getIntegrationStatus();
    }

    // --- NOTIFICATIONS ---
    @GetMapping("/notifications")
    public Map<String, Object> myNotifications(@AuthenticationPrincipal AuthPrincipal principal) {
        List<Map<String, Object>> items = notificationRepository.findByUserIdOrderByCreatedAtDesc(principal.userId()).stream().map(n -> {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", n.getId());
            m.put("title", n.getTitle());
            m.put("message", n.getMessage());
            m.put("category", n.getCategory());
            m.put("read", n.isRead());
            m.put("actionUrl", n.getActionUrl());
            m.put("createdAt", n.getCreatedAt());
            return m;
        }).toList();
        long unread = notificationRepository.countByUserIdAndReadFalse(principal.userId());
        return Map.of("unreadCount", unread, "items", items);
    }

    @PatchMapping("/notifications/{id}/read")
    @Transactional
    public Map<String, String> markRead(@PathVariable Long id, @AuthenticationPrincipal AuthPrincipal principal) {
        notificationRepository.findById(id).ifPresent(n -> {
            if (n.getUser().getId().equals(principal.userId())) {
                n.setRead(true);
                notificationRepository.save(n);
            }
        });
        return Map.of("message", "Marked read.");
    }

    @PostMapping("/notifications/read-all")
    @Transactional
    public Map<String, String> markAllRead(@AuthenticationPrincipal AuthPrincipal principal) {
        List<Notification> list = notificationRepository.findByUserIdOrderByCreatedAtDesc(principal.userId());
        for (Notification n : list) {
            if (!n.isRead()) {
                n.setRead(true);
                notificationRepository.save(n);
            }
        }
        return Map.of("message", "All notifications marked read.");
    }

    // --- ANALYTICS & REPORTS ---
    @GetMapping("/analytics/overview")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','AGENCY','HOTEL_PROVIDER','TOUR_OPERATOR','GOVERNMENT')")
    public Map<String, Object> analyticsOverview(
        @RequestParam(required = false) String bookingType,
        @RequestParam(required = false) String countryIso2,
        @RequestParam(required = false) String travelScope
    ) {
        return analyticsService.getOverview(bookingType, countryIso2, travelScope);
    }

    @GetMapping("/analytics/reports")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','GOVERNMENT','AGENCY')")
    public List<GeneratedReport> listReports() {
        return reportRepository.findTop50ByOrderByCreatedAtDesc();
    }

    @PostMapping("/analytics/reports/generate")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','GOVERNMENT')")
    public GeneratedReport generateReport(@RequestBody(required = false) Map<String, String> body, @AuthenticationPrincipal AuthPrincipal actor) {
        String type = body != null ? body.getOrDefault("reportType", "MONTHLY_EXECUTIVE") : "MONTHLY_EXECUTIVE";
        GeneratedReport rep = analyticsService.generateAutomatedReport(type);
        auditService.log(actor, "GENERATE_REPORT", "REPORT", String.valueOf(rep.getId()), rep.getTitle());
        return rep;
    }

    @GetMapping("/analytics/export/pdf")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','GOVERNMENT','AGENCY','HOTEL_PROVIDER')")
    public ResponseEntity<byte[]> exportPdf() {
        byte[] bytes = exportService.exportAnalyticsPdf();
        return ResponseEntity.ok()
            .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=VoyageIQ-Analytics-Report.pdf")
            .contentType(MediaType.APPLICATION_PDF)
            .body(bytes);
    }

    @GetMapping("/analytics/export/excel")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','GOVERNMENT','AGENCY','HOTEL_PROVIDER')")
    public ResponseEntity<byte[]> exportExcel() {
        byte[] bytes = exportService.exportAnalyticsExcel();
        return ResponseEntity.ok()
            .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=VoyageIQ-Analytics-Report.xlsx")
            .contentType(MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
            .body(bytes);
    }

    // --- SUPER ADMIN ---
    @GetMapping("/admin/users")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public List<Map<String, Object>> listUsers() {
        return userRepository.findAllByOrderByCreatedAtDesc().stream().map(AuthController::toUserDto).toList();
    }

    @PatchMapping("/admin/users/{id}/status")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    @Transactional
    public Map<String, Object> updateUserStatus(@PathVariable Long id, @RequestBody Map<String, String> body, @AuthenticationPrincipal AuthPrincipal actor) {
        User u = userRepository.findById(id).orElseThrow(() -> ApiException.notFound("User not found."));
        String status = body.getOrDefault("status", "ACTIVE").toUpperCase();
        u.setStatus(status);
        if (body.get("role") != null && !body.get("role").isBlank()) {
            u.setRole(body.get("role").toUpperCase());
        }
        userRepository.save(u);
        notificationService.notifyUser(u.getId(), "Account Status Updated",
            "Your account status is now " + status + ".", "SYSTEM", "/");
        auditService.log(actor, "UPDATE_USER_STATUS", "USER", String.valueOf(id), u.getEmail() + " -> " + status + " / " + u.getRole());
        return AuthController.toUserDto(u);
    }

    @GetMapping("/admin/settings")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public List<PlatformSetting> getSettings() {
        return settingRepository.findAll();
    }

    @PutMapping("/admin/settings/{key}")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    @Transactional
    public PlatformSetting updateSetting(@PathVariable String key, @RequestBody Map<String, String> body, @AuthenticationPrincipal AuthPrincipal actor) {
        PlatformSetting ps = settingRepository.findById(key).orElseGet(() -> {
            PlatformSetting created = new PlatformSetting();
            created.setSettingKey(key);
            return created;
        });
        ps.setSettingValue(body.getOrDefault("settingValue", ""));
        if (body.containsKey("description")) ps.setDescription(body.get("description"));
        ps.setUpdatedBy(actor.email());
        ps.setUpdatedAt(Instant.now());
        settingRepository.save(ps);
        auditService.log(actor, "UPDATE_SETTING", "SETTING", key, "Set value to " + ps.getSettingValue());
        return ps;
    }

    @GetMapping("/admin/audit-logs")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public List<AuditLog> auditLogs() {
        return auditLogRepository.findTop150ByOrderByCreatedAtDesc();
    }

    @GetMapping("/admin/sync-logs")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public List<IntegrationSyncLog> syncLogs() {
        return syncLogRepository.findTop80ByOrderByExecutedAtDesc();
    }

    @PostMapping("/admin/sync/{job}")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public Map<String, Object> runSyncJob(@PathVariable String job, @AuthenticationPrincipal AuthPrincipal actor) {
        Map<String, Object> result = switch (job.toLowerCase()) {
            case "weather" -> syncService.syncWeather();
            case "currency" -> syncService.syncCurrencyRates();
            case "offers" -> syncService.expireOutdatedOffers();
            case "insights" -> {
                var list = analyticsService.generateDecisionInsights();
                yield Map.of("integration", "AI_INSIGHTS", "status", "SUCCESS", "recordsAffected", list.size(), "message", "Generated " + list.size() + " AI recommendations.");
            }
            default -> throw ApiException.badRequest("Unknown sync job: " + job);
        };
        auditService.log(actor, "RUN_SYNC_JOB", "INTEGRATION", job, String.valueOf(result.get("message")));
        return result;
    }
}
