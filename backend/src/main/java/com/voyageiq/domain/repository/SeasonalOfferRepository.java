package com.voyageiq.domain.repository;

import com.voyageiq.domain.entity.SeasonalOffer;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface SeasonalOfferRepository extends JpaRepository<SeasonalOffer, Long> {
    Optional<SeasonalOffer> findByCodeIgnoreCase(String code);
    List<SeasonalOffer> findAllByOrderByEndDateAsc();
    List<SeasonalOffer> findByOwnerIdOrderByEndDateAsc(Long ownerId);
    List<SeasonalOffer> findByStatusAndEndDateBefore(String status, LocalDate date);
}
