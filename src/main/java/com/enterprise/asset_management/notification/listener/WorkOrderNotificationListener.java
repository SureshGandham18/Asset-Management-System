package com.enterprise.asset_management.notification.listener;

import java.util.List;

import org.aspectj.lang.annotation.Aspect;
import org.springframework.boot.webmvc.autoconfigure.WebMvcProperties.Apiversion.Use;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

import com.enterprise.asset_management.notification.event.WorkOrderAssignedEvent;
import com.enterprise.asset_management.notification.event.WorkOrderCreatedEvent;
import com.enterprise.asset_management.notification.event.WorkOrderStatusChanged;
import com.enterprise.asset_management.notification.service.NotificationService;
import com.enterprise.asset_management.security.model.Role;
import com.enterprise.asset_management.security.model.User;
import com.enterprise.asset_management.security.repository.UserRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j 
@Component 
@RequiredArgsConstructor 
public class WorkOrderNotificationListener {
    private  final NotificationService notificationService;
    private final UserRepository userRepository;

    @Async 
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void handleWorkOrderCreated(WorkOrderCreatedEvent event){
        log.info("Notifying managers of new Work Order #{}", event.workOrderId());
        List<User> managers = userRepository.findByRoleIn(List.of(Role.ROLE_ADMIN, Role.ROLE_ASSET_MANAGER));

        String title = "New Work Order #" + event.workOrderId() + " (" + event.priority() + ")";
        String body = String.format("Asset %s (%s) reported by %s requires technician assignment.", event.assetName(), event.serialNumber(), event.reportedBy());

        for(User manager : managers){
            notificationService.notifyUser(manager, title, body, event.workOrderId());
        }
    }

    @Async
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void handleWorkOrderAssigned(WorkOrderAssignedEvent event) {
        log.info("Notifying technician {} of assigned Work Order #{}", event.technicianName(), event.workOrderId());
        String title = "Work Order #" + event.workOrderId() + " Assigned to You";
        String body = String.format("You have been assigned to service %s (Priority: %s).",
            event.assetName(), event.priority());

        notificationService.notifyUserById(event.technicianUserId(), title, body, event.workOrderId());
    }

    @Async 
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void handleWorkOrderStatusChanged(WorkOrderStatusChanged event){
        if(event.reporterEmail() == null || event.reporterEmail().isBlank()){
            return;
        }
        userRepository.findByEmailIgnoreCase(event.reporterEmail()).ifPresentOrElse(
            user -> {
                String title = String.format("Work Order #%d is now %s", event.workOrderId(), event.newStatus());
            String body = (event.resolutionNotes() != null && !event.resolutionNotes().isBlank())
                ? String.format("Status for %s changed from %s to %s. Notes: %s",
                    event.assetName(), event.oldStatus(), event.newStatus(), event.resolutionNotes())
                : String.format("Status for %s changed from %s to %s.",
                    event.assetName(), event.oldStatus(), event.newStatus());

            notificationService.notifyUser(user, title, body, event.workOrderId());
        },
        () -> log.warn("No User account found for employee email {} — skipping notification for Work Order #{}",
            event.reporterEmail(), event.workOrderId())
        );
    }
}
