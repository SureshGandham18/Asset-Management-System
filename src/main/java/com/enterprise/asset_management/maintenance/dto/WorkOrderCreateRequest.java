package com.enterprise.asset_management.maintenance.dto;

import java.time.Instant;

import com.enterprise.asset_management.maintenance.model.WorkOrderPriority;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data 
public class WorkOrderCreateRequest {
    @NotNull(message = "Asset ID is required")
    private Long assetId;
    // @NotNull(message = "Reporter Employee ID is required")
    // private Long reportedById;
    @NotNull(message = "Title is required")
    @Size(min = 5, max = 150)
    private String title;
    @NotNull(message = "Description is required")
    private String description;
    @NotNull(message = "Priority level is required")
    private WorkOrderPriority priority;
    private Instant scheduledDate;
}
