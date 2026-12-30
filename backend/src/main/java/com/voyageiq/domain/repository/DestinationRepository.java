package com.voyageiq.domain.repository;

import com.voyageiq.domain.entity.Destination;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

public interface DestinationRepository extends JpaRepository<Destination, Long> {
    Optional<Destination> findBySlug(String slug);
    List<Destination> findAllByOrderByPopularityScoreDesc();
    List<Destination> findByFeaturedTrueOrderByPopularityScoreDesc();
    List<Destination> findByHiddenGemTrueOrderByRatingDesc();
    List<Destination> findByUnescoTrueOrderByPopularityScoreDesc();

    @Query("SELECT d FROM Destination d WHERE d.status = 'ACTIVE' " +
           "AND (:q IS NULL OR LOWER(d.name) LIKE LOWER(CONCAT('%', :q, '%')) " +
           "     OR LOWER(d.city) LIKE LOWER(CONCAT('%', :q, '%')) " +
           "     OR LOWER(d.country.name) LIKE LOWER(CONCAT('%', :q, '%')) " +
           "     OR LOWER(d.description) LIKE LOWER(CONCAT('%', :q, '%'))) " +
           "AND (:category IS NULL OR UPPER(d.category) = UPPER(:category)) " +
           "AND (:countryIso2 IS NULL OR UPPER(d.country.iso2) = UPPER(:countryIso2)) " +
           "AND (:regionId IS NULL OR d.region.id = :regionId) " +
           "AND (:continent IS NULL OR UPPER(d.country.continent) = UPPER(:continent)) " +
           "AND (:budgetTier IS NULL OR UPPER(d.budgetTier) = UPPER(:budgetTier)) " +
           "AND (:maxBudget IS NULL OR d.avgBudgetUsdPerDay <= :maxBudget) " +
           "AND (:unescoOnly = FALSE OR d.unesco = TRUE) " +
           "AND (:hiddenGemOnly = FALSE OR d.hiddenGem = TRUE) " +
           "ORDER BY d.popularityScore DESC, d.rating DESC")
    List<Destination> search(
        @Param("q") String q,
        @Param("category") String category,
        @Param("countryIso2") String countryIso2,
        @Param("regionId") Long regionId,
        @Param("continent") String continent,
        @Param("budgetTier") String budgetTier,
        @Param("maxBudget") BigDecimal maxBudget,
        @Param("unescoOnly") boolean unescoOnly,
        @Param("hiddenGemOnly") boolean hiddenGemOnly
    );
}
