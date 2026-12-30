package com.voyageiq.service;

import com.voyageiq.domain.entity.Notification;
import com.voyageiq.domain.entity.User;
import com.voyageiq.domain.repository.NotificationRepository;
import com.voyageiq.domain.repository.UserRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;

    public NotificationService(NotificationRepository notificationRepository, UserRepository userRepository) {
        this.notificationRepository = notificationRepository;
        this.userRepository = userRepository;
    }

    public Notification notifyUser(Long userId, String title, String message, String category, String actionUrl) {
        User user = userRepository.findById(userId).orElse(null);
        if (user == null) return null;
        Notification n = new Notification();
        n.setUser(user);
        n.setTitle(title);
        n.setMessage(message != null && message.length() > 590 ? message.substring(0, 590) : message);
        n.setCategory(category);
        n.setActionUrl(actionUrl);
        return notificationRepository.save(n);
    }

    public void notifyRole(String role, String title, String message, String category, String actionUrl) {
        List<User> users = userRepository.findAll().stream()
            .filter(u -> role.equals(u.getRole()) && "ACTIVE".equals(u.getStatus()))
            .toList();
        for (User u : users) {
            notifyUser(u.getId(), title, message, category, actionUrl);
        }
    }
}
