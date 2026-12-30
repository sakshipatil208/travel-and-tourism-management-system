package com.voyageiq.domain.repository;

import com.voyageiq.domain.entity.AuditLog;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface AuditLogRepository extends JpaRepository<AuditLog, Long> {
    List<AuditLog> findTop150ByOrderByCreatedAtDesc();
}
