package com.enterprise.asset_management.maintenance.service;

import java.util.List;

import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

// import org.springframework.boot.data.autoconfigure.web.DataWebProperties.Pageable;

import com.enterprise.asset_management.asset.dto.PagedResponse;
import com.enterprise.asset_management.maintenance.dto.WorkOrderCreateRequest;
import com.enterprise.asset_management.maintenance.dto.WorkOrderResponse;
import com.enterprise.asset_management.maintenance.dto.WorkOrderStatusUpdateRequest;
import com.enterprise.asset_management.maintenance.model.WorkOrderStatus;

@Service 
public interface WorkOrderService {
    WorkOrderResponse createWorkOrder(WorkOrderCreateRequest request);
    WorkOrderResponse assignTechnician(Long workOrderId, Long techinicianId);
    WorkOrderResponse updateStatus(Long workOrderId, WorkOrderStatusUpdateRequest request);
    WorkOrderResponse getWorkOrderById(Long id);
    PagedResponse<WorkOrderResponse> getWorkOrderByStatus(WorkOrderStatus status, Pageable pageable);
    List<WorkOrderResponse> getWorkOrderByAsset(Long assetId);
}
