package com.voyageiq.domain.repository;

import com.voyageiq.domain.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmailIgnoreCase(String email);
    boolean existsByEmailIgnoreCase(String email);
    long countByRole(String role);
    long countByStatus(String status);
    List<User> findByStatusOrderByCreatedAtDesc(String status);
    List<User> findAllByOrderByCreatedAtDesc();
}
