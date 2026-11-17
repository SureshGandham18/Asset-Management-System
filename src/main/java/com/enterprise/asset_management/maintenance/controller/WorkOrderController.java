package com.enterprise.asset_management.maintenance.controller;

import java.util.List;

import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.enterprise.asset_management.asset.dto.PagedResponse;
import com.enterprise.asset_management.maintenance.dto.WorkOrderCreateRequest;
import com.enterprise.asset_management.maintenance.dto.WorkOrderResponse;
import com.enterprise.asset_management.maintenance.dto.WorkOrderStatusUpdateRequest;
import com.enterprise.asset_management.maintenance.model.WorkOrderStatus;
// import com.enterprise.asset_management.maintenance.repository.WorkOrderRepository;
import com.enterprise.asset_management.maintenance.service.WorkOrderService;

import jakarta.validation.Valid;

@RestController 
@RequestMapping("/api/work-orders")
public class WorkOrderController {
    private final WorkOrderService workOrderService;
    public WorkOrderController(WorkOrderService workOrderService){
        this.workOrderService = workOrderService;
    }

    @PostMapping 
    public ResponseEntity<WorkOrderResponse> createWorkOrder(@Valid @RequestBody WorkOrderCreateRequest request){
        return ResponseEntity.status(HttpStatus.CREATED).body(workOrderService.createWorkOrder(request));
    }

    @PatchMapping("/{id}/assign/{technicianId}")
    public ResponseEntity<WorkOrderResponse> assignTechnician(
        @PathVariable Long id,
        @PathVariable Long technicianId
    ){
        return ResponseEntity.ok(workOrderService.assignTechnician(id, technicianId));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<WorkOrderResponse> updateStatus(
        @PathVariable Long id,
        @Valid @RequestBody WorkOrderStatusUpdateRequest request
    ){
        return ResponseEntity.ok(workOrderService.updateStatus(id, request));
    }

    @GetMapping("/{id}")
    public ResponseEntity<WorkOrderResponse> getById(@PathVariable Long id){
        return ResponseEntity.ok(workOrderService.getWorkOrderById(id));
    }

    @GetMapping 
    public ResponseEntity<PagedResponse<WorkOrderResponse>> getWorkOrders(
        @RequestParam(required = false) WorkOrderStatus status,
        @PageableDefault(page = 0, size = 10, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable
    ){
        return ResponseEntity.ok(workOrderService.getWorkOrderByStatus(status, pageable));
    }

    @GetMapping("/asset/{assetId}")
    public ResponseEntity<List<WorkOrderResponse>> getByAsset(@PathVariable Long assetId){
        return ResponseEntity.ok(workOrderService.getWorkOrderByAsset(assetId));
    }
}
