package com.voyageiq.web.controller;

import com.voyageiq.common.ApiException;
import com.voyageiq.domain.entity.RefreshToken;
import com.voyageiq.domain.entity.User;
import com.voyageiq.domain.repository.RefreshTokenRepository;
import com.voyageiq.domain.repository.UserRepository;
import com.voyageiq.security.AuthPrincipal;
import com.voyageiq.security.JwtService;
import com.voyageiq.service.AuditService;
import com.voyageiq.service.NotificationService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final UserRepository userRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AuditService auditService;
    private final NotificationService notificationService;

    public AuthController(
        UserRepository userRepository,
        RefreshTokenRepository refreshTokenRepository,
        PasswordEncoder passwordEncoder,
        JwtService jwtService,
        AuditService auditService,
        NotificationService notificationService
    ) {
        this.userRepository = userRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.auditService = auditService;
        this.notificationService = notificationService;
    }

    public record LoginReq(@NotBlank @Email String email, @NotBlank String password) {}
    public record RegisterReq(
        @NotBlank String fullName,
        @NotBlank @Email String email,
        @NotBlank @Size(min = 6) String password,
        String role,
        String phone,
        String organizationName,
        String organizationLicense,
        String preferredCurrency,
        String preferredLanguage
    ) {}
    public record RefreshReq(@NotBlank String refreshToken) {}

    @PostMapping("/login")
    @Transactional
    public Map<String, Object> login(@Valid @RequestBody LoginReq req) {
        User user = userRepository.findByEmailIgnoreCase(req.email().trim())
            .orElseThrow(() -> ApiException.unauthorized("Invalid email or password."));
        if (!passwordEncoder.matches(req.password(), user.getPasswordHash())) {
            throw ApiException.unauthorized("Invalid email or password.");
        }
        if ("PENDING_APPROVAL".equals(user.getStatus())) {
            throw ApiException.forbidden("Your partner account is awaiting Super Admin approval.");
        }
        if (!"ACTIVE".equals(user.getStatus())) {
            throw ApiException.forbidden("Account status is " + user.getStatus() + ". Contact platform administrator.");
        }

        user.setLastLoginAt(Instant.now());
        userRepository.save(user);

        String access = jwtService.generateAccessToken(user.getId(), user.getEmail(), user.getRole(), user.getFullName());
        String refresh = jwtService.generateRefreshToken(user.getId(), user.getEmail());

        RefreshToken rt = new RefreshToken();
        rt.setUser(user);
        rt.setTokenHash(jwtService.hashToken(refresh));
        rt.setExpiresAt(Instant.now().plusMillis(jwtService.getRefreshExpirationMs()));
        refreshTokenRepository.save(rt);

        auditService.logByEmail(user.getEmail(), user.getRole(), "LOGIN", "USER", String.valueOf(user.getId()), "Signed in successfully.");

        return Map.of(
            "accessToken", access,
            "refreshToken", refresh,
            "expiresInMs", jwtService.getAccessExpirationMs(),
            "user", toUserDto(user)
        );
    }

    @PostMapping("/register")
    @Transactional
    public Map<String, Object> register(@Valid @RequestBody RegisterReq req) {
        if (userRepository.existsByEmailIgnoreCase(req.email().trim())) {
            throw ApiException.conflict("An account with this email already exists.");
        }
        String requestedRole = (req.role() == null || req.role().isBlank()) ? "ROLE_CUSTOMER" : req.role().toUpperCase();
        Set<String> allowedPublicRoles = Set.of("ROLE_CUSTOMER", "ROLE_AGENCY", "ROLE_HOTEL_PROVIDER", "ROLE_TOUR_OPERATOR");
        if (!allowedPublicRoles.contains(requestedRole)) {
            throw ApiException.badRequest("Self-registration is allowed for Customer, Travel Agency, Hotel Provider, or Tour Operator.");
        }
        boolean needsApproval = !"ROLE_CUSTOMER".equals(requestedRole);

        User user = new User();
        user.setFullName(req.fullName().trim());
        user.setEmail(req.email().trim().toLowerCase());
        user.setPasswordHash(passwordEncoder.encode(req.password()));
        user.setRole(requestedRole);
        user.setStatus(needsApproval ? "PENDING_APPROVAL" : "ACTIVE");
        user.setPhone(req.phone());
        user.setOrganizationName(req.organizationName());
        user.setOrganizationLicense(req.organizationLicense());
        user.setPreferredCurrency(req.preferredCurrency() != null ? req.preferredCurrency() : "USD");
        user.setPreferredLanguage(req.preferredLanguage() != null ? req.preferredLanguage() : "en");
        user = userRepository.save(user);

        auditService.logByEmail(user.getEmail(), user.getRole(), "REGISTER", "USER", String.valueOf(user.getId()),
            needsApproval ? "Partner registered (pending approval)." : "Customer account created.");

        if (needsApproval) {
            notificationService.notifyRole("ROLE_SUPER_ADMIN", "New Partner Registration",
                user.getFullName() + " (" + user.getRole().replace("ROLE_", "") + ") awaits approval.",
                "SYSTEM", "/admin");
            return Map.of(
                "pendingApproval", true,
                "message", "Registration submitted. A Super Admin must approve your partner account before login.",
                "user", toUserDto(user)
            );
        }

        String access = jwtService.generateAccessToken(user.getId(), user.getEmail(), user.getRole(), user.getFullName());
        String refresh = jwtService.generateRefreshToken(user.getId(), user.getEmail());
        RefreshToken rt = new RefreshToken();
        rt.setUser(user);
        rt.setTokenHash(jwtService.hashToken(refresh));
        rt.setExpiresAt(Instant.now().plusMillis(jwtService.getRefreshExpirationMs()));
        refreshTokenRepository.save(rt);

        return Map.of(
            "pendingApproval", false,
            "accessToken", access,
            "refreshToken", refresh,
            "expiresInMs", jwtService.getAccessExpirationMs(),
            "user", toUserDto(user)
        );
    }

    @PostMapping("/refresh")
    @Transactional
    public Map<String, Object> refresh(@Valid @RequestBody RefreshReq req) {
        String token = req.refreshToken();
        if (!jwtService.isValid(token, "refresh")) {
            throw ApiException.unauthorized("Invalid or expired refresh token.");
        }
        String hash = jwtService.hashToken(token);
        RefreshToken stored = refreshTokenRepository.findByTokenHash(hash)
            .orElseThrow(() -> ApiException.unauthorized("Refresh token not recognized."));
        if (stored.isRevoked() || stored.getExpiresAt().isBefore(Instant.now())) {
            throw ApiException.unauthorized("Refresh token revoked or expired.");
        }
        User user = stored.getUser();
        if (!"ACTIVE".equals(user.getStatus())) {
            throw ApiException.forbidden("Account is not active.");
        }
        stored.setRevoked(true);
        refreshTokenRepository.save(stored);

        String newAccess = jwtService.generateAccessToken(user.getId(), user.getEmail(), user.getRole(), user.getFullName());
        String newRefresh = jwtService.generateRefreshToken(user.getId(), user.getEmail());
        RefreshToken next = new RefreshToken();
        next.setUser(user);
        next.setTokenHash(jwtService.hashToken(newRefresh));
        next.setExpiresAt(Instant.now().plusMillis(jwtService.getRefreshExpirationMs()));
        refreshTokenRepository.save(next);

        return Map.of(
            "accessToken", newAccess,
            "refreshToken", newRefresh,
            "expiresInMs", jwtService.getAccessExpirationMs(),
            "user", toUserDto(user)
        );
    }

    @PostMapping("/logout")
    @Transactional
    public Map<String, String> logout(@RequestBody(required = false) Map<String, String> body) {
        if (body != null && body.containsKey("refreshToken")) {
            String hash = jwtService.hashToken(body.get("refreshToken"));
            refreshTokenRepository.findByTokenHash(hash).ifPresent(rt -> {
                rt.setRevoked(true);
                refreshTokenRepository.save(rt);
            });
        }
        return Map.of("message", "Signed out.");
    }

    @GetMapping("/me")
    public Map<String, Object> me(@AuthenticationPrincipal AuthPrincipal principal) {
        if (principal == null) throw ApiException.unauthorized("Not authenticated.");
        User user = userRepository.findById(principal.userId()).orElseThrow(() -> ApiException.notFound("User not found."));
        return toUserDto(user);
    }

    @PutMapping("/me")
    @Transactional
    public Map<String, Object> updateMe(@AuthenticationPrincipal AuthPrincipal principal, @RequestBody Map<String, String> body) {
        if (principal == null) throw ApiException.unauthorized("Not authenticated.");
        User user = userRepository.findById(principal.userId()).orElseThrow();
        if (body.containsKey("fullName")) user.setFullName(body.get("fullName"));
        if (body.containsKey("phone")) user.setPhone(body.get("phone"));
        if (body.containsKey("preferredCurrency")) user.setPreferredCurrency(body.get("preferredCurrency"));
        if (body.containsKey("preferredLanguage")) user.setPreferredLanguage(body.get("preferredLanguage"));
        if (body.containsKey("travelInterests")) user.setTravelInterests(body.get("travelInterests"));
        if (body.containsKey("travelStyle")) user.setTravelStyle(body.get("travelStyle"));
        if (body.containsKey("bio")) user.setBio(body.get("bio"));
        if (body.containsKey("countryCode")) user.setCountryCode(body.get("countryCode"));
        userRepository.save(user);
        return toUserDto(user);
    }

    public static Map<String, Object> toUserDto(User u) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", u.getId());
        m.put("fullName", u.getFullName());
        m.put("email", u.getEmail());
        m.put("phone", u.getPhone());
        m.put("role", u.getRole());
        m.put("status", u.getStatus());
        m.put("organizationName", u.getOrganizationName());
        m.put("organizationLicense", u.getOrganizationLicense());
        m.put("preferredCurrency", u.getPreferredCurrency());
        m.put("preferredLanguage", u.getPreferredLanguage());
        m.put("travelInterests", u.getTravelInterests());
        m.put("travelStyle", u.getTravelStyle());
        m.put("countryCode", u.getCountryCode());
        m.put("bio", u.getBio());
        m.put("lastLoginAt", u.getLastLoginAt());
        m.put("createdAt", u.getCreatedAt());
        return m;
    }
}
