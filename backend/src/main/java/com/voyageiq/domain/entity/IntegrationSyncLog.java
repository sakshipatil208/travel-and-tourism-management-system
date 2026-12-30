package com.voyageiq.domain.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "integration_sync_logs")
public class IntegrationSyncLog {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "integration_name", nullable = false, length = 60)
    private String integrationName;

    @Column(nullable = false, length = 30)
    private String status;

    @Column(nullable = false, length = 500)
    private String message;

    @Column(name = "records_affected", nullable = false)
    private Integer recordsAffected = 0;

    @Column(name = "executed_at", nullable = false, updatable = false)
    private Instant executedAt = Instant.now();

    public Long getId() { return id; }
    public String getIntegrationName() { return integrationName; }
    public void setIntegrationName(String integrationName) { this.integrationName = integrationName; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public String getMessage() { return message; }
    public void setMessage(String message) { this.message = message; }
    public Integer getRecordsAffected() { return recordsAffected; }
    public void setRecordsAffected(Integer recordsAffected) { this.recordsAffected = recordsAffected; }
    public Instant getExecutedAt() { return executedAt; }
}
