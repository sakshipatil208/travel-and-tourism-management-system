package com.voyageiq.domain.repository;

import com.voyageiq.domain.entity.Itinerary;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface ItineraryRepository extends JpaRepository<Itinerary, Long> {
    List<Itinerary> findByUserIdOrderByCreatedAtDesc(Long userId);
    Optional<Itinerary> findByShareCode(String shareCode);
}
