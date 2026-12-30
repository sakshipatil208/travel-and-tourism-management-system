package com.voyageiq.domain.repository;

import com.voyageiq.domain.entity.AiChatMessage;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface AiChatMessageRepository extends JpaRepository<AiChatMessage, Long> {
    List<AiChatMessage> findByUserIdAndSessionIdOrderByCreatedAtAsc(Long userId, String sessionId);
    List<AiChatMessage> findTop20ByUserIdOrderByCreatedAtDesc(Long userId);
}
