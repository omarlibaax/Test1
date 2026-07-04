package com.bloodbank.donor;

import com.bloodbank.dashboard.ActivityLog;
import com.bloodbank.dashboard.ActivityLogRepository;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.time.LocalDateTime;
import java.util.Map;

@RestController
@RequestMapping("/api/donors")
public class DonorController {

    private final DonorRepository donorRepository;
    private final ActivityLogRepository activityLogRepository;

    public DonorController(DonorRepository donorRepository, ActivityLogRepository activityLogRepository) {
        this.donorRepository = donorRepository;
        this.activityLogRepository = activityLogRepository;
    }

    @GetMapping
    public ResponseEntity<Page<Donor>> getDonors(
            @RequestParam(required = false, defaultValue = "") String search,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "5") int size
    ) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("id").descending());
        Page<Donor> donors;
        if (search == null || search.trim().isEmpty()) {
            donors = donorRepository.findAll(pageable);
        } else {
            donors = donorRepository.findByFullNameContainingIgnoreCaseOrBloodGroupContainingIgnoreCaseOrPhoneContainingIgnoreCase(
                    search, search, search, pageable
            );
        }
        return ResponseEntity.ok(donors);
    }

    @GetMapping("/{id}")
    public ResponseEntity<Donor> getDonorById(@PathVariable Long id) {
        return donorRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<?> createDonor(@Valid @RequestBody Donor donor, Principal principal) {
        Donor savedDonor = donorRepository.save(donor);

        // Audit Log
        activityLogRepository.save(ActivityLog.builder()
                .action("ADD_DONOR")
                .details("Added donor: " + donor.getFullName() + " (" + donor.getBloodGroup() + ")")
                .timestamp(LocalDateTime.now())
                .username(principal != null ? principal.getName() : "system")
                .build());

        return ResponseEntity.status(HttpStatus.CREATED).body(savedDonor);
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> updateDonor(@PathVariable Long id, @Valid @RequestBody Donor donorDetails, Principal principal) {
        return donorRepository.findById(id)
                .map(donor -> {
                    donor.setFullName(donorDetails.getFullName());
                    donor.setAge(donorDetails.getAge());
                    donor.setGender(donorDetails.getGender());
                    donor.setBloodGroup(donorDetails.getBloodGroup());
                    donor.setPhone(donorDetails.getPhone());
                    donor.setEmail(donorDetails.getEmail());
                    donor.setAddress(donorDetails.getAddress());
                    donor.setLastDonationDate(donorDetails.getLastDonationDate());
                    donor.setStatus(donorDetails.getStatus());
                    donor.setPhoto(donorDetails.getPhoto());
                    Donor updatedDonor = donorRepository.save(donor);

                    // Audit Log
                    activityLogRepository.save(ActivityLog.builder()
                            .action("EDIT_DONOR")
                            .details("Updated donor: " + donor.getFullName())
                            .timestamp(LocalDateTime.now())
                            .username(principal != null ? principal.getName() : "system")
                            .build());

                    return ResponseEntity.ok(updatedDonor);
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteDonor(@PathVariable Long id, Principal principal) {
        return donorRepository.findById(id)
                .map(donor -> {
                    donorRepository.delete(donor);

                    // Audit Log
                    activityLogRepository.save(ActivityLog.builder()
                            .action("DELETE_DONOR")
                            .details("Deleted donor: " + donor.getFullName())
                            .timestamp(LocalDateTime.now())
                            .username(principal != null ? principal.getName() : "system")
                            .build());

                    return ResponseEntity.ok(Map.of("message", "Donor deleted successfully"));
                })
                .orElse(ResponseEntity.notFound().build());
    }
}
