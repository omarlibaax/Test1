package com.bloodbank.inventory;

import com.bloodbank.dashboard.ActivityLog;
import com.bloodbank.dashboard.ActivityLogRepository;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/inventory")
public class BloodInventoryController {

    private final BloodStockRepository bloodStockRepository;
    private final BloodUnitRepository bloodUnitRepository;
    private final ActivityLogRepository activityLogRepository;

    public BloodInventoryController(BloodStockRepository bloodStockRepository,
                                    BloodUnitRepository bloodUnitRepository,
                                    ActivityLogRepository activityLogRepository) {
        this.bloodStockRepository = bloodStockRepository;
        this.bloodUnitRepository = bloodUnitRepository;
        this.activityLogRepository = activityLogRepository;
    }

    @GetMapping("/stock")
    public ResponseEntity<List<BloodStock>> getStock() {
        // Run expiry checks for all stocks to ensure numbers are updated
        List<BloodStock> stocks = bloodStockRepository.findAll();
        for (BloodStock stock : stocks) {
            recalculateStock(stock.getBloodGroup());
        }
        return ResponseEntity.ok(bloodStockRepository.findAll());
    }

    @GetMapping("/units")
    public ResponseEntity<List<BloodUnit>> getUnits() {
        return ResponseEntity.ok(bloodUnitRepository.findAll());
    }

    @PostMapping("/units")
    public ResponseEntity<?> addBloodUnit(@RequestBody BloodUnit unit, Principal principal) {
        if (unit.getBloodGroup() == null || unit.getUnits() == null || unit.getUnits() <= 0) {
            return ResponseEntity.badRequest().body(Map.of("message", "Invalid blood unit details"));
        }

        if (unit.getCollectionDate() == null) {
            unit.setCollectionDate(LocalDate.now());
        }
        if (unit.getExpiryDate() == null) {
            unit.setExpiryDate(unit.getCollectionDate().plusDays(42));
        }
        if (unit.getStatus() == null) {
            unit.setStatus("Available");
        }

        BloodUnit saved = bloodUnitRepository.save(unit);
        recalculateStock(unit.getBloodGroup());

        // Audit Log
        activityLogRepository.save(ActivityLog.builder()
                .action("ADD_BLOOD")
                .details("Collected " + unit.getUnits() + " unit(s) of " + unit.getBloodGroup())
                .timestamp(LocalDateTime.now())
                .username(principal != null ? principal.getName() : "system")
                .build());

        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @DeleteMapping("/units/expired")
    public ResponseEntity<?> removeExpiredBlood(Principal principal) {
        LocalDate today = LocalDate.now();
        List<BloodUnit> expiredUnits = bloodUnitRepository.findByExpiryDateBeforeAndStatus(today, "Available");
        
        // Also get any explicitly marked expired units
        expiredUnits.addAll(bloodUnitRepository.findByStatus("Expired"));

        if (expiredUnits.isEmpty()) {
            return ResponseEntity.ok(Map.of("message", "No expired blood units found."));
        }

        int count = expiredUnits.size();
        bloodUnitRepository.deleteAll(expiredUnits);

        // Recalculate stock for all groups to sync numbers
        List<BloodStock> stocks = bloodStockRepository.findAll();
        for (BloodStock stock : stocks) {
            recalculateStock(stock.getBloodGroup());
        }

        // Audit Log
        activityLogRepository.save(ActivityLog.builder()
                .action("CLEAN_EXPIRED")
                .details("Removed " + count + " expired blood units from inventory")
                .timestamp(LocalDateTime.now())
                .username(principal != null ? principal.getName() : "system")
                .build());

        return ResponseEntity.ok(Map.of("message", "Successfully removed " + count + " expired unit(s)"));
    }

    @DeleteMapping("/units/{id}")
    public ResponseEntity<?> deleteUnit(@PathVariable Long id, Principal principal) {
        return bloodUnitRepository.findById(id)
                .map(unit -> {
                    bloodUnitRepository.delete(unit);
                    recalculateStock(unit.getBloodGroup());

                    // Audit Log
                    activityLogRepository.save(ActivityLog.builder()
                            .action("DELETE_BLOOD")
                            .details("Discarded blood unit ID: " + id + " (" + unit.getBloodGroup() + ")")
                            .timestamp(LocalDateTime.now())
                            .username(principal != null ? principal.getName() : "system")
                            .build());

                    return ResponseEntity.ok(Map.of("message", "Blood unit removed"));
                })
                .orElse(ResponseEntity.notFound().build());
    }

    private void recalculateStock(String bloodGroup) {
        List<BloodUnit> availableUnits = bloodUnitRepository.findByBloodGroupAndStatus(bloodGroup, "Available");
        
        // Check if any "Available" unit has expired, and update them to "Expired"
        LocalDate today = LocalDate.now();
        int newlyExpired = 0;
        for (BloodUnit u : availableUnits) {
            if (u.getExpiryDate().isBefore(today)) {
                u.setStatus("Expired");
                bloodUnitRepository.save(u);
                newlyExpired++;
            }
        }
        
        // Refetch if updates occurred
        if (newlyExpired > 0) {
            availableUnits = bloodUnitRepository.findByBloodGroupAndStatus(bloodGroup, "Available");
        }
        
        List<BloodUnit> expiredUnits = bloodUnitRepository.findByBloodGroupAndStatus(bloodGroup, "Expired");
        
        // Expiring soon: available units expiring within 7 days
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
