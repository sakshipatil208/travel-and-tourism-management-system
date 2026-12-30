package com.voyageiq.domain.repository;

import com.voyageiq.domain.entity.IntegrationSyncLog;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface IntegrationSyncLogRepository extends JpaRepository<IntegrationSyncLog, Long> {
    List<IntegrationSyncLog> findTop80ByOrderByExecutedAtDesc();
    Optional<IntegrationSyncLog> findTopByIntegrationNameOrderByExecutedAtDesc(String integrationName);
}
