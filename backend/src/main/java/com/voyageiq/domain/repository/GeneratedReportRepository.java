package com.voyageiq.domain.repository;

import com.voyageiq.domain.entity.GeneratedReport;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface GeneratedReportRepository extends JpaRepository<GeneratedReport, Long> {
    List<GeneratedReport> findTop50ByOrderByCreatedAtDesc();
}
