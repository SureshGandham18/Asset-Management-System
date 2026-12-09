package com.enterprise.asset_management.maintenance.service;

// import java.nio.file.AccessDeniedException;
import java.time.Instant;
import java.util.List;

import org.hibernate.sql.ast.tree.update.Assignment;
// import org.hibernate.boot.registry.classloading.spi.ClassLoaderService.Work;
// import org.hibernate.query.Page;
// import org.springframework.boot.data.autoconfigure.web.DataWebProperties.Pageable;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
// import org.springframework.web.client.ResourceAccessException;

import com.enterprise.asset_management.asset.dto.PagedResponse;
import com.enterprise.asset_management.asset.model.Asset;
import com.enterprise.asset_management.asset.model.AssetStatus;
import com.enterprise.asset_management.asset.repository.AssetRepository;
import com.enterprise.asset_management.assignment.model.AssignmentStatus;
import com.enterprise.asset_management.assignment.repository.AssetAssignmentRepository;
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
import com.enterprise.asset_management.notification.event.WorkOrderAssignedEvent;
import com.enterprise.asset_management.notification.event.WorkOrderCreatedEvent;
import com.enterprise.asset_management.notification.event.WorkOrderStatusChanged;
import com.enterprise.asset_management.security.model.Role;
import com.enterprise.asset_management.security.model.User;
import com.enterprise.asset_management.security.repository.UserRepository;

import org.springframework.context.ApplicationEventPublisher;

import jakarta.transaction.Transactional;

@Service 
public class WorkOrderServiceImpl implements WorkOrderService {
    private final WorkOrderRepository workOrderRepository;
    private final AssetRepository assetRepository;
    private final EmployeeRepository employeeRepository;
    private final UserRepository userRepository;
    private final AssetAssignmentRepository assignmentRepository;
    private final ApplicationEventPublisher eventPublisher;

    public WorkOrderServiceImpl(WorkOrderRepository workOrderRepository,
            AssetRepository assetRepository,
            EmployeeRepository employeeRepository,
            UserRepository userRepository,
            AssetAssignmentRepository assignmentRepository,
            ApplicationEventPublisher eventPublisher
        ) {
        this.workOrderRepository = workOrderRepository;
        this.assetRepository = assetRepository;
        this.employeeRepository = employeeRepository;
        this.userRepository = userRepository;
        this.assignmentRepository = assignmentRepository;
        this.eventPublisher = eventPublisher;
    }

    @Transactional
    public WorkOrderResponse createWorkOrder(WorkOrderCreateRequest request) {
        String currentUsername = SecurityContextHolder.getContext().getAuthentication().getName();
        User currentUser = userRepository.findByUsername(currentUsername)
                .orElseThrow(() -> new ResourceNotFoundException("Authenticated user not found: "+currentUsername));
        
        Employee reporter = employeeRepository.findByEmailIgnoreCase(currentUser.getEmail())
                .orElseThrow(() -> new ResourceNotFoundException("No employee profile linked to user: "+currentUser.getEmail()));

        Asset asset = assetRepository.findById(request.getAssetId())
                .orElseThrow(() -> new ResourceNotFoundException("Asset not found with ID: " + request.getAssetId()));
        if (asset.getStatus() == AssetStatus.DICOMMISSIONED) {
            throw new IllegalStateException("Cannot create a work order for a DECOMMISSIONED asset.");
        }
        

        if(currentUser.getRole() == Role.ROLE_EMPLOYEE){
            boolean isAssignedToCaller = assignmentRepository.existsByAssetIdAndEmployeeIdAndStatus(
                    asset.getId(),
                    reporter.getId(),
                    AssignmentStatus.ACTIVE
            );

            if(!isAssignedToCaller){
                throw new AccessDeniedException("Access Denied: Employees can only create work orders for assets currently assigned to them.");
            }
        }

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

        // Inside createWorkOrder(...)
WorkOrder saved = workOrderRepository.save(workOrder);
eventPublisher.publishEvent(new WorkOrderCreatedEvent(
    saved.getId(),
    asset.getName(),
    asset.getSerialNumber(),
    saved.getPriority().name(),
    reporter.getFirstName()+" "+reporter.getLastName()
));
        return mapToResponse(saved);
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

        // Inside assignTechnician(...)
WorkOrder updated = workOrderRepository.save(workOrder);
eventPublisher.publishEvent(new WorkOrderAssignedEvent(
    updated.getId(),
    technician.getId(),
    technician.getFirstName()+" "+technician.getLastName(),
    technician.getEmail(),
    updated.getAsset().getName(),
    updated.getPriority().name()
));
        return mapToResponse(updated);
    }

    @Transactional
    public WorkOrderResponse updateStatus(Long workOrderId, WorkOrderStatusUpdateRequest request) {
        WorkOrder workOrder = workOrderRepository.findWithDetailsById(workOrderId)
                .orElseThrow(() -> new ResourceNotFoundException("Work order not found with ID: " + workOrderId));

        verifyUpdatePermission(workOrder);

        validateStatusTransition(workOrder.getStatus(), request.getStatus());
        String oldStatus = workOrder.getStatus().name();
        workOrder.setStatus(request.getStatus());
        if (request.getResolutionNotes() != null && !request.getResolutionNotes().isBlank()) {
            workOrder.setResolutionNotes(request.getResolutionNotes().trim());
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

       
        WorkOrder updated = workOrderRepository.save(workOrder);

        if(updated.getReportedBy() != null && updated.getReportedBy().getEmail() != null){
            eventPublisher.publishEvent(new WorkOrderStatusChanged(updated.getId(), updated.getAsset().getName(), oldStatus, updated.getStatus().name(), updated.getResolutionNotes(), updated.getReportedBy().getEmail()));
        }

        return mapToResponse(updated);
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
            throw new ResourceNotFoundException("Asset not found with ID: " + assetId);
        }
        return workOrderRepository.findByAssetIdOrderByCreatedAtDesc(assetId).stream()
                .map(this::mapToResponse)
                .toList();
    }

    private void verifyUpdatePermission(WorkOrder workOrder){
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        String currentUsername = auth.getName();

        User currentUser = userRepository.findByUsername(currentUsername)
                .orElseThrow(() -> new ResourceNotFoundException("Authenticated user not found: "+ currentUsername));
        
        if(currentUser.getRole() == Role.ROLE_ADMIN || currentUser.getRole() == Role.ROLE_ASSET_MANAGER){
            return;
        }

        if(currentUser.getRole() == Role.ROLE_TECHNICIAN){
            Employee assignedTech = workOrder.getAssignedTechnician();

            if(assignedTech == null){
                throw new AccessDeniedException("This work has not been assigned to any technician yet.");
            }

            if(!assignedTech.getEmail().equalsIgnoreCase(currentUser.getEmail())){
                throw new AccessDeniedException("Access Denied: Work order #" + workOrder.getId() + " is assigned to another technician.");
            }
            return;
        }
        throw new AccessDeniedException("You do not have permission to update work order statuses.");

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
