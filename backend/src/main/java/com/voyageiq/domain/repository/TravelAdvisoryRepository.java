package com.voyageiq.domain.repository;

import com.voyageiq.domain.entity.TravelAdvisory;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface TravelAdvisoryRepository extends JpaRepository<TravelAdvisory, Long> {
    List<TravelAdvisory> findAllByOrderByUpdatedAtDesc();
    List<TravelAdvisory> findByStatusOrderBySeverityAscUpdatedAtDesc(String status);
    List<TravelAdvisory> findByCountryIso2IgnoreCaseAndStatus(String iso2, String status);
}
