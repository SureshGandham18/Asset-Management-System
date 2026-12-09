package com.enterprise.asset_management.notification.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.enterprise.asset_management.notification.model.Notification;

public interface  NotificationRepository extends JpaRepository<Notification, Long>{
    List<Notification> findByRecipientIdAndReadFalseOrderByCreatedAtDesc(Long recipientId);
}
