package com.voyageiq.service;

import com.voyageiq.domain.entity.AuditLog;
import com.voyageiq.domain.repository.AuditLogRepository;
import com.voyageiq.security.AuthPrincipal;
import org.springframework.stereotype.Service;

@Service
public class AuditService {

    private final AuditLogRepository auditLogRepository;

    public AuditService(AuditLogRepository auditLogRepository) {
        this.auditLogRepository = auditLogRepository;
    }

    public void log(AuthPrincipal actor, String action, String entityType, String entityId, String details) {
        AuditLog entry = new AuditLog();
        if (actor != null) {
            entry.setActorUserId(actor.userId());
            entry.setActorEmail(actor.email());
            entry.setActorRole(actor.role());
        } else {
            entry.setActorEmail("system@voyageiq.com");
            entry.setActorRole("SYSTEM");
        }
        entry.setAction(action);
        entry.setEntityType(entityType);
        entry.setEntityId(entityId);
        entry.setDetails(details != null && details.length() > 990 ? details.substring(0, 990) : details);
        entry.setIpAddress("api");
        auditLogRepository.save(entry);
    }

    public void logByEmail(String email, String role, String action, String entityType, String entityId, String details) {
        AuditLog entry = new AuditLog();
        entry.setActorEmail(email);
        entry.setActorRole(role);
        entry.setAction(action);
        entry.setEntityType(entityType);
        entry.setEntityId(entityId);
        entry.setDetails(details != null && details.length() > 990 ? details.substring(0, 990) : details);
        entry.setIpAddress("api");
        auditLogRepository.save(entry);
    }
}
