package com.voyageiq.domain.repository;

import com.voyageiq.domain.entity.TravelPackage;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface TravelPackageRepository extends JpaRepository<TravelPackage, Long> {
    List<TravelPackage> findAllByOrderByBookingCountDesc();
    List<TravelPackage> findByStatusOrderByRatingDesc(String status);
    List<TravelPackage> findByAgencyIdOrderByCreatedAtDesc(Long agencyId);
    List<TravelPackage> findByDestinationIdAndStatus(Long destinationId, String status);
}
