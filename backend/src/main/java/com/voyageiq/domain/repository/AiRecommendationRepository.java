package com.voyageiq.domain.repository;

import com.voyageiq.domain.entity.AiRecommendation;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface AiRecommendationRepository extends JpaRepository<AiRecommendation, Long> {
    List<AiRecommendation> findAllByOrderByCreatedAtDesc();
    List<AiRecommendation> findByTargetRoleOrderByCreatedAtDesc(String targetRole);
    List<AiRecommendation> findByTargetRoleAndStatusOrderByCreatedAtDesc(String targetRole, String status);
    long countByStatus(String status);
}
