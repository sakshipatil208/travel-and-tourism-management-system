package com.voyageiq.domain.repository;

import com.voyageiq.domain.entity.DestinationReview;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface DestinationReviewRepository extends JpaRepository<DestinationReview, Long> {
    List<DestinationReview> findByDestinationIdOrderByCreatedAtDesc(Long destinationId);
}
