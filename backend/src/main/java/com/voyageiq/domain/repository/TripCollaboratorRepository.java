package com.voyageiq.domain.repository;

import com.voyageiq.domain.entity.TripCollaborator;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface TripCollaboratorRepository extends JpaRepository<TripCollaborator, Long> {
    List<TripCollaborator> findByItineraryIdOrderByInvitedAtAsc(Long itineraryId);
}
