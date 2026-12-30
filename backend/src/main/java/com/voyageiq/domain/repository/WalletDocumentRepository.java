package com.voyageiq.domain.repository;

import com.voyageiq.domain.entity.WalletDocument;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface WalletDocumentRepository extends JpaRepository<WalletDocument, Long> {
    List<WalletDocument> findByUserIdOrderByCreatedAtDesc(Long userId);
}
