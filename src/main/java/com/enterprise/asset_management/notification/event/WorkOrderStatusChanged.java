package com.enterprise.asset_management.notification.event;

public record WorkOrderStatusChanged (
    Long workOrderId,
    String assetName,
    String oldStatus,
    String newStatus,
    String resolutionNotes,
    String reporterEmail
){}
