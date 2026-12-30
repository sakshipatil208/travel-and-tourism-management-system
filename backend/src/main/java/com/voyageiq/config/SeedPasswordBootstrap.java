package com.voyageiq.config;

import com.voyageiq.domain.entity.User;
import com.voyageiq.domain.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Ensures seeded demo accounts have a verified BCrypt hash matching 'VoyageIQ@2026'
 * without overwriting custom passwords changed later by users.
 */
@Component
public class SeedPasswordBootstrap implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(SeedPasswordBootstrap.class);
    private static final String PLACEHOLDER_SEED_HASH = "$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy";
    private static final List<String> DEMO_EMAILS = List.of(
        "admin@voyageiq.com",
        "customer@voyageiq.com",
        "rohan@voyageiq.com",
        "agency@voyageiq.com",
        "hotel@voyageiq.com",
        "operator@voyageiq.com",
        "gov@voyageiq.com",
        "pending.agency@voyageiq.com"
    );

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public SeedPasswordBootstrap(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(ApplicationArguments args) {
        int updated = 0;
        for (String email : DEMO_EMAILS) {
            var opt = userRepository.findByEmailIgnoreCase(email);
            if (opt.isPresent()) {
                var user = opt.get();
                if (PLACEHOLDER_SEED_HASH.equals(user.getPasswordHash())) {
                    user.setPasswordHash(passwordEncoder.encode("VoyageIQ@2026"));
                    userRepository.save(user);
                    updated++;
                }
            }
        }
        if (updated > 0) {
            log.info("Initialized BCrypt password hashes for {} seeded demo accounts.", updated);
        }

        // Ensure Sakshi Patil Super Admin account exists (idempotent, preserves Flyway checksums)
        String sakshiEmail = "sakshi.patil@voyageiq.com";
        if (!userRepository.existsByEmailIgnoreCase(sakshiEmail)) {
            User sakshi = new User();
            sakshi.setFullName("Sakshi Patil");
            sakshi.setEmail(sakshiEmail);
            sakshi.setPasswordHash(passwordEncoder.encode("VoyageIQ@2026"));
            sakshi.setRole("ROLE_SUPER_ADMIN");
            sakshi.setStatus("ACTIVE");
            sakshi.setOrganizationName("VoyageIQ Global HQ");
            sakshi.setOrganizationLicense("VHQ-SUPER-ADMIN-002");
            sakshi.setPreferredCurrency("INR");
            sakshi.setPreferredLanguage("en");
            sakshi.setTravelInterests("analytics,heritage,luxury,eco");
            sakshi.setTravelStyle("LUXURY");
            sakshi.setCountryCode("IN");
            sakshi.setBio("Platform Super Administrator & Lead Architect overseeing global operations and AI governance.");
            userRepository.save(sakshi);
            log.info("Created Super Admin account: {} ({})", sakshi.getFullName(), sakshiEmail);
        }
    }
}
