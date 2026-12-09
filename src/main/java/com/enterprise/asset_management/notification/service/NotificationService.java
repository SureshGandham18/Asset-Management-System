package com.enterprise.asset_management.notification.service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import com.enterprise.asset_management.common.exception.ResourceNotFoundException;
import com.enterprise.asset_management.notification.dto.NotificationResponse;
import com.enterprise.asset_management.notification.model.Notification;
import com.enterprise.asset_management.notification.repository.NotificationRepository;
import com.enterprise.asset_management.security.model.User;
import com.enterprise.asset_management.security.repository.UserRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j 
@Service 
@RequiredArgsConstructor 
public class NotificationService {
    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void notifyUser(User recipient, String title, String message, Long workOrderId){
        Notification notification = Notification.builder()
                .recipient(recipient)
                .title(title)
                .message(message)
                .workOrderId(workOrderId)
                .read(false)
                .build();
        notificationRepository.save(notification);
        log.info("Saved notification for user '{}': {}", recipient.getUsername(), title);
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void notifyUserById(Long userId, String title, String message, Long workOrderId){
        User recipient = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with ID: " + userId));
        notifyUser(recipient, title, message, workOrderId);
    }

    @Transactional(readOnly = true)
    public List<NotificationResponse> getUnreadForUser(String username){
        User user = userRepository.findByUsername(username).orElseThrow(()-> new ResourceNotFoundException("User not found: " + username));
        return notificationRepository.findByRecipientIdAndReadFalseOrderByCreatedAtDesc(user.getId()).stream().map(NotificationResponse::from).toList();
    }

    @Transactional 
    public void markAsRead(Long notificationId, String username){
        Notification notification = notificationRepository.findById(notificationId)
            .orElseThrow(() -> new ResourceNotFoundException("Notification not found: " + notificationId));
        if(!notification.getRecipient().getUsername().equals(username)){
            throw new IllegalStateException("Cannot modify another user's notification.");
        }
        notification.setRead(true);
        notificationRepository.save(notification);
    }
}
