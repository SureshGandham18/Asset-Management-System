package com.enterprise.asset_management.notification.event;

public record WorkOrderCreatedEvent (
    Long workOrderId,
    String assetName,
    String serialNumber,
    String priority,
    String reportedBy
){}
