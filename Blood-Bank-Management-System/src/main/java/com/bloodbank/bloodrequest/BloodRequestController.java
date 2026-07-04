package com.bloodbank.bloodrequest;

import com.bloodbank.dashboard.ActivityLog;
import com.bloodbank.dashboard.ActivityLogRepository;
import com.bloodbank.inventory.BloodStock;
import com.bloodbank.inventory.BloodStockRepository;
import com.bloodbank.inventory.BloodUnit;
import com.bloodbank.inventory.BloodUnitRepository;
import com.bloodbank.util.BloodCompatibilityUtil;
import jakarta.transaction.Transactional;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/requests")
public class BloodRequestController {

    private final BloodRequestRepository bloodRequestRepository;
    private final BloodUnitRepository bloodUnitRepository;
    private final BloodStockRepository bloodStockRepository;
    private final ActivityLogRepository activityLogRepository;

    public BloodRequestController(BloodRequestRepository bloodRequestRepository,
                                  BloodUnitRepository bloodUnitRepository,
                                  BloodStockRepository bloodStockRepository,
                                  ActivityLogRepository activityLogRepository) {
        this.bloodRequestRepository = bloodRequestRepository;
        this.bloodUnitRepository = bloodUnitRepository;
        this.bloodStockRepository = bloodStockRepository;
        this.activityLogRepository = activityLogRepository;
    }

    @GetMapping
    public ResponseEntity<List<BloodRequest>> getRequests(@RequestParam(required = false, defaultValue = "") String search) {
        if (search == null || search.trim().isEmpty()) {
            return ResponseEntity.ok(bloodRequestRepository.findAll());
        }
        return ResponseEntity.ok(bloodRequestRepository.findByHospitalNameContainingIgnoreCaseOrBloodGroupContainingIgnoreCase(search, search));
    }

    @PostMapping
    public ResponseEntity<?> createRequest(@RequestBody BloodRequest request, Principal principal) {
        if (request.getHospitalId() == null || request.getHospitalName() == null ||
            request.getBloodGroup() == null || request.getQuantity() == null || request.getQuantity() <= 0) {
            return ResponseEntity.badRequest().body(Map.of("message", "Invalid request details"));
        }

        request.setStatus("Pending");
        request.setRequestDate(LocalDate.now());
        BloodRequest saved = bloodRequestRepository.save(request);

        // Audit Log
        activityLogRepository.save(ActivityLog.builder()
                .action("ADD_REQUEST")
                .details(request.getHospitalName() + " requested " + request.getQuantity() + " unit(s) of " + request.getBloodGroup())
                .timestamp(LocalDateTime.now())
                .username(principal != null ? principal.getName() : "system")
                .build());

        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @PostMapping("/{id}/approve")
    @Transactional
    public ResponseEntity<?> approveRequest(@PathVariable Long id, Principal principal) {
        BloodRequest request = bloodRequestRepository.findById(id).orElse(null);
        if (request == null) {
            return ResponseEntity.notFound().build();
        }

        if (!"Pending".equalsIgnoreCase(request.getStatus())) {
            return ResponseEntity.badRequest().body(Map.of("message", "Request is already resolved"));
        }

        String bloodGroup = request.getBloodGroup();
        int requestedQty = request.getQuantity();

        // 1. Get compatible blood groups
        List<String> compatibleGroups = BloodCompatibilityUtil.getCompatibleDonors(bloodGroup);

        // 2. Fetch available bags sorted by expiry date (FIFO/FEFO)
        List<BloodUnit> availableBags = bloodUnitRepository.findByBloodGroupInAndStatusOrderByExpiryDateAsc(
                compatibleGroups, "Available"
        );

        // 3. Count total available units from compatible bags
        int availableQty = 0;
        for (BloodUnit bag : availableBags) {
            availableQty += bag.getUnits();
        }

        // 4. Verify inventory sufficiency
        if (availableQty < requestedQty) {
            return ResponseEntity.badRequest().body(Map.of(
                    "message", "Insufficient compatible inventory. Required: " + requestedQty + ", Available: " + availableQty
            ));
        }

        // 5. Allocate units (mark as ALLOCATED)
        int remainingToAllocate = requestedQty;
        for (BloodUnit bag : availableBags) {
            if (remainingToAllocate <= 0) break;

            if (bag.getUnits() <= remainingToAllocate) {
                remainingToAllocate -= bag.getUnits();
                bag.setStatus("Allocated");
            } else {
                int extra = bag.getUnits() - remainingToAllocate;
                bag.setUnits(remainingToAllocate);
                bag.setStatus("Allocated");
                
                BloodUnit splitBag = BloodUnit.builder()
                        .bloodGroup(bag.getBloodGroup())
                        .units(extra)
                        .collectionDate(bag.getCollectionDate())
                        .expiryDate(bag.getExpiryDate())
                        .status("Available")
                        .donorId(bag.getDonorId())
                        .build();
                bloodUnitRepository.save(splitBag);
                
                remainingToAllocate = 0;
            }
            bloodUnitRepository.save(bag);
        }

        // 6. Update request status
        request.setStatus("Approved");
        request.setResolvedDate(LocalDate.now());
        bloodRequestRepository.save(request);

        // 7. Recalculate stock for all affected blood groups
        for (String group : compatibleGroups) {
            recalculateStock(group);
        }

        // Audit Log
        activityLogRepository.save(ActivityLog.builder()
                .action("APPROVE_REQUEST")
                .details("Approved request " + id + " for " + request.getHospitalName() + " (" + requestedQty + " unit(s) of " + request.getBloodGroup() + ")")
                .timestamp(LocalDateTime.now())
                .username(principal != null ? principal.getName() : "system")
                .build());

        return ResponseEntity.ok(Map.of("message", "Request approved successfully"));
    }

    @PostMapping("/{id}/reject")
    public ResponseEntity<?> rejectRequest(@PathVariable Long id, Principal principal) {
        return bloodRequestRepository.findById(id)
                .map(request -> {
                    if (!"Pending".equalsIgnoreCase(request.getStatus())) {
                        return ResponseEntity.badRequest().body(Map.of("message", "Request is already resolved"));
                    }

                    request.setStatus("Rejected");
                    request.setResolvedDate(LocalDate.now());
                    bloodRequestRepository.save(request);

                    // Audit Log
                    activityLogRepository.save(ActivityLog.builder()
                            .action("REJECT_REQUEST")
                            .details("Rejected request " + id + " for " + request.getHospitalName())
                            .timestamp(LocalDateTime.now())
                            .username(principal != null ? principal.getName() : "system")
                            .build());

                    return ResponseEntity.ok(Map.of("message", "Request rejected successfully"));
                })
                .orElse(ResponseEntity.notFound().build());
    }

    private void recalculateStock(String bloodGroup) {
        List<BloodUnit> availableUnits = bloodUnitRepository.findByBloodGroupAndStatus(bloodGroup, "Available");
        LocalDate today = LocalDate.now();
        int newlyExpired = 0;
        for (BloodUnit u : availableUnits) {
            if (u.getExpiryDate().isBefore(today)) {
                u.setStatus("Expired");
                bloodUnitRepository.save(u);
                newlyExpired++;
            }
        }
        if (newlyExpired > 0) {
            availableUnits = bloodUnitRepository.findByBloodGroupAndStatus(bloodGroup, "Available");
        }
        
        List<BloodUnit> expiredUnits = bloodUnitRepository.findByBloodGroupAndStatus(bloodGroup, "Expired");
        LocalDate sevenDaysFromNow = today.plusDays(7);
        int expiringSoon = 0;
        for (BloodUnit u : availableUnits) {
            if (!u.getExpiryDate().isBefore(today) && !u.getExpiryDate().isAfter(sevenDaysFromNow)) {
                expiringSoon++;
            }
        }

        BloodStock stock = bloodStockRepository.findByBloodGroup(bloodGroup)
                .orElse(BloodStock.builder()
                        .bloodGroup(bloodGroup)
                        .totalUnits(0)
                        .availableUnits(0)
                        .expiringSoonUnits(0)
                        .expiredUnits(0)
                        .build());
                        
        int total = availableUnits.size() + expiredUnits.size();
        stock.setTotalUnits(total);
        stock.setAvailableUnits(availableUnits.size());
        stock.setExpiredUnits(expiredUnits.size());
        stock.setExpiringSoonUnits(expiringSoon);
        
        bloodStockRepository.save(stock);
    }
}
