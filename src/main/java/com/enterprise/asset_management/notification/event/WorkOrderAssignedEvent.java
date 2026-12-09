package com.enterprise.asset_management.notification.event;

public record WorkOrderAssignedEvent(
    Long workOrderId,
    Long technicianUserId,
    String technicianName,
    String technicianEmail,
    String assetName,
    String priority
) {
    
}
