package com.enterprise.asset_management.notification.dto;

import java.time.Instant;

import com.enterprise.asset_management.notification.model.Notification;

import lombok.Builder;
import lombok.Data;

@Data 
@Builder 
public class NotificationResponse {
    private Long id;
    private String title;
    private String message;
    private Long workOrderId;
    private boolean read;
    private Instant createdAt;

    public static NotificationResponse from(Notification n){
        return NotificationResponse.builder()
                .id(n.getId())
                .title(n.getTitle())
                .message(n.getMessage())
                .workOrderId(n.getWorkOrderId())
                .read(n.isRead())
                .createdAt(n.getCreatedAt())
                .build();
    }
}
