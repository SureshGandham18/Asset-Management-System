package com.enterprise.asset_management.notification.controller;

import java.security.Principal;
import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.enterprise.asset_management.notification.dto.NotificationResponse;
import com.enterprise.asset_management.notification.service.NotificationService;

import lombok.RequiredArgsConstructor;

@RestController 
@RequestMapping("/api/notifications")
@RequiredArgsConstructor 
public class NotificationController {
    private final NotificationService notificationService;

    @GetMapping("/unread")
    public ResponseEntity<List<NotificationResponse>> getUnreadNotifications(Principal principal){
        return ResponseEntity.ok(notificationService.getUnreadForUser(principal.getName()));
    }

    @PatchMapping("/{id}/read")
    public ResponseEntity<Void> markNotificationAsRead(@PathVariable("id") Long id, Principal principal){
        notificationService.markAsRead(id, principal.getName());
        return ResponseEntity.noContent().build();
    }
}
