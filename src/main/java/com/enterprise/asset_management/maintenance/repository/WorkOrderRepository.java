package com.enterprise.asset_management.maintenance.repository;

// import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
// import org.hibernate.boot.registry.classloading.spi.ClassLoaderService.Work;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import com.enterprise.asset_management.maintenance.model.WorkOrder;
import com.enterprise.asset_management.maintenance.model.WorkOrderStatus;
import java.util.List;


// @Repository 
public interface  WorkOrderRepository extends JpaRepository<WorkOrder, Long>{
    boolean existsByAssetIdAndStatusIn(Long assetId, Collection<WorkOrderStatus> statuses);
    
    @EntityGraph(attributePaths = {"asset", "reportedBy", "assignedTechnician"})
    Optional<WorkOrder> findWithDetailsById(Long id);

    @EntityGraph(attributePaths = {"asset", "reportedBy", "assignedTechnician"})
    Page<WorkOrder> findByStatus(WorkOrderStatus status, Pageable pageable);

    @EntityGraph(attributePaths = {"asset", "reportedBy", "assignedTechnician"})
    List<WorkOrder> findByAssetIdOrderByCreatedAtDesc(Long assetId);
    

}
