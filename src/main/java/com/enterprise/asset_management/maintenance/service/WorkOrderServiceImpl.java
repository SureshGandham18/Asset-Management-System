package com.enterprise.asset_management.maintenance.service;

import java.time.Instant;
import java.util.List;

// import org.hibernate.boot.registry.classloading.spi.ClassLoaderService.Work;
// import org.hibernate.query.Page;
// import org.springframework.boot.data.autoconfigure.web.DataWebProperties.Pageable;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.web.client.ResourceAccessException;

import com.enterprise.asset_management.asset.dto.PagedResponse;
import com.enterprise.asset_management.asset.model.Asset;
import com.enterprise.asset_management.asset.model.AssetStatus;
import com.enterprise.asset_management.asset.repository.AssetRepository;
import com.enterprise.asset_management.common.exception.ResourceNotFoundException;
import com.enterprise.asset_management.employee.model.Employee;
import com.enterprise.asset_management.employee.repository.EmployeeRepository;
import com.enterprise.asset_management.maintenance.dto.WorkOrderCreateRequest;
import com.enterprise.asset_management.maintenance.dto.WorkOrderResponse;
import com.enterprise.asset_management.maintenance.dto.WorkOrderStatusUpdateRequest;
import com.enterprise.asset_management.maintenance.model.WorkOrder;
import com.enterprise.asset_management.maintenance.model.WorkOrderPriority;
import com.enterprise.asset_management.maintenance.model.WorkOrderStatus;
import com.enterprise.asset_management.maintenance.repository.WorkOrderRepository;

import jakarta.transaction.Transactional;

@Service 
public class WorkOrderServiceImpl implements WorkOrderService {
    private final WorkOrderRepository workOrderRepository;
    private final AssetRepository assetRepository;
    private final EmployeeRepository employeeRepository;

    public WorkOrderServiceImpl(WorkOrderRepository workOrderRepository,
            AssetRepository assetRepository,
            EmployeeRepository employeeRepository) {
        this.workOrderRepository = workOrderRepository;
        this.assetRepository = assetRepository;
        this.employeeRepository = employeeRepository;
    }

    @Transactional
    public WorkOrderResponse createWorkOrder(WorkOrderCreateRequest request) {
        Asset asset = assetRepository.findById(request.getAssetId())
                .orElseThrow(() -> new ResourceNotFoundException("Asset not found with ID: " + request.getAssetId()));
        if (asset.getStatus() == AssetStatus.DICOMMISSIONED) {
            throw new IllegalStateException("Cannot create a work order for a DECOMMISSIONED asset.");
        }
        Employee reporter = employeeRepository.findById(request.getReportedById())
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Reporter employee not found with ID: " + request.getReportedById()));

        if (asset.getStatus() == AssetStatus.AVAILABLE &&
                (request.getPriority() == WorkOrderPriority.HIGH
                        || request.getPriority() == WorkOrderPriority.CRITICAL)) {
            asset.setStatus(AssetStatus.UNDER_MAINTENANCE);
            assetRepository.save(asset);
        }
        WorkOrder workOrder = WorkOrder.builder()
                .asset(asset)
                .reportedBy(reporter)
                .title(request.getTitle().trim())
                .description(request.getDescription().trim())
                .priority(request.getPriority())
                .status(WorkOrderStatus.OPEN)
                .scheduledDate(request.getScheduledDate())
                .build();
        return mapToResponse(workOrderRepository.save(workOrder));
    }

    @Transactional
    public WorkOrderResponse assignTechnician(Long workOrderId, Long technicianId) {
        WorkOrder workOrder = workOrderRepository.findWithDetailsById(workOrderId)
                .orElseThrow(() -> new ResourceNotFoundException("Work order not found with ID: " + workOrderId));
        if (workOrder.getStatus() == WorkOrderStatus.RESOLVED || workOrder.getStatus() == WorkOrderStatus.CANCELLED) {
            throw new IllegalStateException("Cannot assign technician to a closed work order.");
        }
        Employee technician = employeeRepository.findById(technicianId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Technician employee is not found with ID: " + technicianId));
        workOrder.setAssignedTechnician(technician);
        if (workOrder.getStatus() == WorkOrderStatus.OPEN) {
            workOrder.setStatus(WorkOrderStatus.IN_PROGRESS);
        }

        Asset asset = workOrder.getAsset();
        if (asset.getStatus() == AssetStatus.AVAILABLE) {
            asset.setStatus(AssetStatus.UNDER_MAINTENANCE);
            assetRepository.save(asset);
        }
        return mapToResponse(workOrderRepository.save(workOrder));
    }

    @Transactional
    public WorkOrderResponse updateStatus(Long workOrderId, WorkOrderStatusUpdateRequest request) {
        WorkOrder workOrder = workOrderRepository.findWithDetailsById(workOrderId)
                .orElseThrow(() -> new ResourceNotFoundException("Work order not found with ID: " + workOrderId));

        validateStatusTransition(workOrder.getStatus(), request.getStatus());

        workOrder.setStatus(request.getStatus());
        if (request.getResoultionNotes() != null && !request.getResoultionNotes().isBlank()) {
            workOrder.setResolutionNotes(request.getResoultionNotes().trim());
        }
        if (request.getStatus() == WorkOrderStatus.RESOLVED || request.getStatus() == WorkOrderStatus.CANCELLED) {
            workOrder.setCompletedAt(Instant.now());
            workOrderRepository.saveAndFlush(workOrder);
            Asset asset = workOrder.getAsset();
            boolean hasOtherActiveOrders = workOrderRepository.existsByAssetIdAndStatusIn(asset.getId(),
                    List.of(WorkOrderStatus.OPEN, WorkOrderStatus.IN_PROGRESS));
            if (!hasOtherActiveOrders && asset.getStatus() == AssetStatus.UNDER_MAINTENANCE) {
                asset.setStatus(AssetStatus.AVAILABLE);
                assetRepository.save(asset);
            }
        }
        return mapToResponse(workOrderRepository.save(workOrder));
    }

    public WorkOrderResponse getWorkOrderById(Long id) {
        WorkOrder workOrder = workOrderRepository.findWithDetailsById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Work order not found with Id: " + id));
        return mapToResponse(workOrder);
    }
    @Transactional 
    public PagedResponse<WorkOrderResponse> getWorkOrderByStatus(WorkOrderStatus status, Pageable pageable) {
        Page<WorkOrder> page = (status != null)
                ? workOrderRepository.findByStatus(status, pageable)
                : workOrderRepository.findAll(pageable);
        return PagedResponse.of(page.map(this::mapToResponse));
    }

    public List<WorkOrderResponse> getWorkOrderByAsset(Long assetId) {
        if (!assetRepository.existsById(assetId)) {
            throw new ResourceAccessException("Asset not found with ID: " + assetId);
        }
        return workOrderRepository.findByAssetIdOrderByCreatedAtDesc(assetId).stream()
                .map(this::mapToResponse)
                .toList();
    }

    private void validateStatusTransition(WorkOrderStatus current, WorkOrderStatus target) {
        if (current == target) {
            throw new IllegalStateException("Work order is already is status: " + current);
        }
        if (current == WorkOrderStatus.RESOLVED || current == WorkOrderStatus.CANCELLED) {
            throw new IllegalStateException(
                    "Cannot transition a terminal work order from " + current + " to " + target);
        }
    }

    private WorkOrderResponse mapToResponse(WorkOrder wo){
        String techName = (wo.getAssignedTechnician() != null)
                ? wo.getAssignedTechnician().getFirstName() + " " + wo.getAssignedTechnician().getLastName()
                : null;
        return WorkOrderResponse.builder()
            .id(wo.getId())
            .assetId(wo.getAsset().getId())
            .assetName(wo.getAsset().getName())
            .serialNumber(wo.getAsset().getSerialNumber())
            .reportedByName(wo.getReportedBy().getFirstName() + " " + wo.getReportedBy().getLastName())
            .assignedTechnicianName(techName)
            .title(wo.getTitle())
            .description(wo.getDescription())
            .priority(wo.getPriority())
            .status(wo.getStatus())
            .resolutionNotes(wo.getResolutionNotes())
            .scheduledDate(wo.getScheduledDate())
            .compltedAt(wo.getCompletedAt())
            .createdAt(wo.getCreatedAt())
            .build();
    }

}
