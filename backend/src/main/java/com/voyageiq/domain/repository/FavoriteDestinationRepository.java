package com.voyageiq.domain.repository;

import com.voyageiq.domain.entity.FavoriteDestination;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface FavoriteDestinationRepository extends JpaRepository<FavoriteDestination, Long> {
    List<FavoriteDestination> findByUserIdOrderByCreatedAtDesc(Long userId);
    Optional<FavoriteDestination> findByUserIdAndDestinationId(Long userId, Long destinationId);
    boolean existsByUserIdAndDestinationId(Long userId, Long destinationId);
}
