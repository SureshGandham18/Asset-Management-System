package com.enterprise.asset_management.maintenance.dto;

import java.time.Instant;

// import org.hibernate.id.insert.InsertReturningDelegate;

import com.enterprise.asset_management.maintenance.model.WorkOrderPriority;
import com.enterprise.asset_management.maintenance.model.WorkOrderStatus;

import lombok.Builder;
import lombok.Data;

@Data 
@Builder 
public class WorkOrderResponse {
    private Long id;
    private Long assetId;
    private String assetName;
    private String serialNumber;
    private String reportedByName;
    private String assignedTechnicianName;
    private String title;
    private String description;
    private WorkOrderPriority priority;
    private WorkOrderStatus status;
    private String resolutionNotes;
    private Instant scheduledDate;
    private Instant compltedAt;
    private Instant createdAt;
}
