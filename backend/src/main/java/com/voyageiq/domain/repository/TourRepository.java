package com.voyageiq.domain.repository;

import com.voyageiq.domain.entity.Tour;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface TourRepository extends JpaRepository<Tour, Long> {
    List<Tour> findAllByOrderByStartDatetimeAsc();
    List<Tour> findByOperatorIdOrderByStartDatetimeAsc(Long operatorId);
    List<Tour> findByDestinationIdOrderByStartDatetimeAsc(Long destinationId);
}
