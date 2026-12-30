package com.voyageiq.domain.repository;

import com.voyageiq.domain.entity.Hotel;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface HotelRepository extends JpaRepository<Hotel, Long> {
    List<Hotel> findAllByOrderByRatingDesc();
    List<Hotel> findByProviderIdOrderByCreatedAtDesc(Long providerId);
    List<Hotel> findByDestinationId(Long destinationId);
}
