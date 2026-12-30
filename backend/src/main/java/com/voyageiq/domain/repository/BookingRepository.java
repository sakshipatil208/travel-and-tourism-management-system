package com.voyageiq.domain.repository;

import com.voyageiq.domain.entity.Booking;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface BookingRepository extends JpaRepository<Booking, Long> {
    Optional<Booking> findByBookingRefIgnoreCase(String bookingRef);
    List<Booking> findAllByOrderByCreatedAtDesc();
    List<Booking> findByUserIdOrderByCreatedAtDesc(Long userId);
    List<Booking> findByAgencyIdOrderByCreatedAtDesc(Long agencyId);
    List<Booking> findByProviderIdOrderByCreatedAtDesc(Long providerId);
    List<Booking> findByOperatorIdOrderByCreatedAtDesc(Long operatorId);
    List<Booking> findByBookingTypeOrderByCreatedAtDesc(String bookingType);
    long countByStatus(String status);
    long countByPaymentStatus(String paymentStatus);
}
