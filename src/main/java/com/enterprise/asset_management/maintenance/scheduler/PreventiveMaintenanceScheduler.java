package com.enterprise.asset_management.maintenance.scheduler;

import com.enterprise.asset_management.assignment.model.AssetAssignment;
import com.enterprise.asset_management.assignment.model.AssignmentStatus;
import com.enterprise.asset_management.assignment.repository.AssetAssignmentRepository;
import com.enterprise.asset_management.security.model.Role;
import com.enterprise.asset_management.security.repository.UserRepository;
import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Optional;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import com.enterprise.asset_management.asset.model.Asset;
import com.enterprise.asset_management.asset.model.AssetStatus;
import com.enterprise.asset_management.asset.repository.AssetRepository;
import com.enterprise.asset_management.employee.model.Employee;
import com.enterprise.asset_management.employee.repository.EmployeeRepository;
import com.enterprise.asset_management.maintenance.model.WorkOrder;
import com.enterprise.asset_management.maintenance.model.WorkOrderPriority;
import com.enterprise.asset_management.maintenance.model.WorkOrderStatus;
import com.enterprise.asset_management.maintenance.repository.WorkOrderRepository;

import lombok.extern.slf4j.Slf4j;

@Slf4j 
@Component 
public class PreventiveMaintenanceScheduler {
    private final AssetAssignmentRepository assetAssignmentRepository;
    private final UserRepository userRepository;
    private final AssetRepository assetRepository;
    private final WorkOrderRepository workOrderRepository;
    private final EmployeeRepository employeeRepository;

    public PreventiveMaintenanceScheduler(
        AssetRepository assetRepository,
        WorkOrderRepository workOrderRepository,
        EmployeeRepository employeeRepository, UserRepository userRepository, AssetAssignmentRepository assetAssignmentRepository
    ){
        this.assetRepository = assetRepository;
        this.workOrderRepository = workOrderRepository;
        this.employeeRepository = employeeRepository;
        this.userRepository = userRepository;
        this.assetAssignmentRepository = assetAssignmentRepository;
    }

    // @Scheduled(cron = "0 0 2 * * *")
    @Scheduled(fixedRate = 10000)
    @Transactional 
    public  void generateWarrantyExpirationWorkOrders(){
        LocalDate today = LocalDate.now();
        LocalDate thirtyDaysOut = today.plusDays(30);

        log.info("Running Preventive Maintenance scan for warranties expiring between {} and {}", today, thirtyDaysOut);

        List<Asset> expiringAssets = assetRepository.findByStatusInAndWarrantyExpiryDateBetween(
            List.of(AssetStatus.AVAILABLE, AssetStatus.ASSIGNED), today, thirtyDaysOut);
        
        if(expiringAssets.isEmpty()){
            log.info("No expiring assets found during preventive maintenance scan. ");
        }

        Employee inventoryFallbackReporter = resolveInventoryManager();

        int createdCount = 0;
        for(Asset asset: expiringAssets){
            boolean alreadyHasActiveTicket = workOrderRepository.existsByAssetIdAndStatusIn(
                asset.getId(), List.of(WorkOrderStatus.OPEN, WorkOrderStatus.IN_PROGRESS));

            if(alreadyHasActiveTicket) continue;
            Employee ticketOwner = resolveAssetOwner(asset, inventoryFallbackReporter);
             
            if(ticketOwner == null){
                log.warn("Skipping asset {} (ID: {}): Unable to resolve an active custodian or fallback inventory manager.", asset.getSerialNumber(), asset.getId());
            }

            WorkOrder pmOrder = WorkOrder.builder()
                        .asset(asset)
                        .reportedBy(ticketOwner)
                        .title("Preventive Inspection: Warranty Expiring (" + asset.getWarrantyExpiryDate() + ")")
                        .description("Automated preventive maintenance ticket generated 30 days prior to warranty expiration for serial " + asset.getSerialNumber() + ".")
                        .priority(WorkOrderPriority.MEDIUM)
                        .status(WorkOrderStatus.OPEN)
                        .scheduledDate(Instant.now().plus(7, ChronoUnit.DAYS))
                        .build();

                workOrderRepository.save(pmOrder);
                createdCount++;
        }
        log.info("Preventive Maintenance scan complete. Generated {} new work orders.", createdCount);
    }

    private Employee resolveAssetOwner(Asset asset, Employee fallbackReporter){
        if(asset.getStatus() == AssetStatus.ASSIGNED){
            return assetAssignmentRepository.findByAssetIdAndStatus(asset.getId(), AssignmentStatus.ACTIVE)
                    .map(AssetAssignment::getEmployee)
                    .orElse(fallbackReporter);
        }
        return fallbackReporter;
    }
    private Employee resolveInventoryManager(){
        return userRepository.findAll().stream()
                .filter(u -> u.getRole() == Role.ROLE_ASSET_MANAGER || u.getRole() == Role.ROLE_ADMIN)
                .map(u -> employeeRepository.findByEmailIgnoreCase(u.getEmail()))
                .filter(Optional :: isPresent)
                .map(Optional::get)
                .findFirst()
                .orElse(null);
    }
}
