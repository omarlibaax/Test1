package com.bloodbank.donationhistory;

import com.bloodbank.dashboard.ActivityLog;
import com.bloodbank.dashboard.ActivityLogRepository;
import com.bloodbank.donor.Donor;
import com.bloodbank.donor.DonorRepository;
import com.bloodbank.inventory.BloodStock;
import com.bloodbank.inventory.BloodStockRepository;
import com.bloodbank.inventory.BloodUnit;
import com.bloodbank.inventory.BloodUnitRepository;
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
@RequestMapping("/api/donations")
public class DonationRecordController {

    private final DonationRecordRepository donationRecordRepository;
    private final DonorRepository donorRepository;
    private final BloodUnitRepository bloodUnitRepository;
    private final BloodStockRepository bloodStockRepository;
    private final ActivityLogRepository activityLogRepository;

    public DonationRecordController(DonationRecordRepository donationRecordRepository,
                                    DonorRepository donorRepository,
                                    BloodUnitRepository bloodUnitRepository,
                                    BloodStockRepository bloodStockRepository,
                                    ActivityLogRepository activityLogRepository) {
        this.donationRecordRepository = donationRecordRepository;
        this.donorRepository = donorRepository;
        this.bloodUnitRepository = bloodUnitRepository;
        this.bloodStockRepository = bloodStockRepository;
        this.activityLogRepository = activityLogRepository;
    }

    @GetMapping
    public ResponseEntity<List<DonationRecord>> getDonationRecords(@RequestParam(required = false, defaultValue = "") String search) {
        if (search == null || search.trim().isEmpty()) {
            return ResponseEntity.ok(donationRecordRepository.findAll());
        }
        return ResponseEntity.ok(donationRecordRepository.findByDonorNameContainingIgnoreCaseOrBloodGroupContainingIgnoreCase(search, search));
    }

    @PostMapping
    @Transactional
    public ResponseEntity<?> createDonationRecord(@RequestBody DonationRecord record, Principal principal) {
        if (record.getDonorId() == null || record.getUnits() == null || record.getUnits() <= 0) {
            return ResponseEntity.badRequest().body(Map.of("message", "Invalid donation details"));
        }

        Donor donor = donorRepository.findById(record.getDonorId()).orElse(null);
        if (donor == null) {
            return ResponseEntity.badRequest().body(Map.of("message", "Donor not found"));
        }

        record.setDonorName(donor.getFullName());
        record.setBloodGroup(donor.getBloodGroup());
        if (record.getDonationDate() == null) {
            record.setDonationDate(LocalDate.now());
        }

        DonationRecord savedRecord = donationRecordRepository.save(record);

        // Update donor last donation date and status to Active
        donor.setLastDonationDate(record.getDonationDate());
        donor.setStatus("Active");
        donorRepository.save(donor);

        // Auto-add corresponding BloodUnit to inventory
        BloodUnit unit = BloodUnit.builder()
                .bloodGroup(donor.getBloodGroup())
                .units(record.getUnits())
                .collectionDate(record.getDonationDate())
                .expiryDate(record.getDonationDate().plusDays(42))
                .status("Available")
                .donorId(donor.getId())
                .donationId(savedRecord.getId())
                .build();
        bloodUnitRepository.save(unit);

        // Recalculate blood stock metrics
        recalculateStock(donor.getBloodGroup());

        // Audit Log
        activityLogRepository.save(ActivityLog.builder()
                .action("ADD_DONATION")
                .details("Logged " + record.getUnits() + " unit(s) of " + donor.getBloodGroup() + " from donor: " + donor.getFullName())
                .timestamp(LocalDateTime.now())
                .username(principal != null ? principal.getName() : "system")
                .build());

        return ResponseEntity.status(HttpStatus.CREATED).body(savedRecord);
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
