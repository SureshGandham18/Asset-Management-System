package com.enterprise.asset_management.maintenance.dto;

import com.enterprise.asset_management.maintenance.model.WorkOrderStatus;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data 
public class WorkOrderStatusUpdateRequest {
    @NotNull(message = "Target status is required")
    private WorkOrderStatus status;
    private String resoultionNotes;
}
