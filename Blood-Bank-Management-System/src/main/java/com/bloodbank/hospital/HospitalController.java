package com.bloodbank.hospital;

import com.bloodbank.dashboard.ActivityLog;
import com.bloodbank.dashboard.ActivityLogRepository;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/hospitals")
public class HospitalController {

    private final HospitalRepository hospitalRepository;
    private final ActivityLogRepository activityLogRepository;

    public HospitalController(HospitalRepository hospitalRepository, ActivityLogRepository activityLogRepository) {
        this.hospitalRepository = hospitalRepository;
        this.activityLogRepository = activityLogRepository;
    }

    @GetMapping
    public ResponseEntity<List<Hospital>> getHospitals(@RequestParam(required = false, defaultValue = "") String search) {
        if (search == null || search.trim().isEmpty()) {
            return ResponseEntity.ok(hospitalRepository.findAll());
        }
        return ResponseEntity.ok(hospitalRepository.findByHospitalNameContainingIgnoreCase(search));
    }

    @GetMapping("/{id}")
    public ResponseEntity<Hospital> getHospitalById(@PathVariable Long id) {
        return hospitalRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<?> createHospital(@Valid @RequestBody Hospital hospital, Principal principal) {
        Hospital saved = hospitalRepository.save(hospital);

        // Audit Log
        activityLogRepository.save(ActivityLog.builder()
                .action("ADD_HOSPITAL")
                .details("Added hospital: " + hospital.getHospitalName())
                .timestamp(LocalDateTime.now())
                .username(principal != null ? principal.getName() : "system")
                .build());

        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> updateHospital(@PathVariable Long id, @Valid @RequestBody Hospital hospitalDetails, Principal principal) {
        return hospitalRepository.findById(id)
                .map(hospital -> {
                    hospital.setHospitalName(hospitalDetails.getHospitalName());
                    hospital.setPhone(hospitalDetails.getPhone());
                    hospital.setAddress(hospitalDetails.getAddress());
                    hospital.setContactPerson(hospitalDetails.getContactPerson());
                    Hospital updated = hospitalRepository.save(hospital);

                    // Audit Log
                    activityLogRepository.save(ActivityLog.builder()
                            .action("EDIT_HOSPITAL")
                            .details("Updated hospital: " + hospital.getHospitalName())
                            .timestamp(LocalDateTime.now())
                            .username(principal != null ? principal.getName() : "system")
                            .build());

                    return ResponseEntity.ok(updated);
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteHospital(@PathVariable Long id, Principal principal) {
        return hospitalRepository.findById(id)
                .map(hospital -> {
                    hospitalRepository.delete(hospital);

                    // Audit Log
                    activityLogRepository.save(ActivityLog.builder()
                            .action("DELETE_HOSPITAL")
                            .details("Deleted hospital: " + hospital.getHospitalName())
                            .timestamp(LocalDateTime.now())
                            .username(principal != null ? principal.getName() : "system")
                            .build());

                    return ResponseEntity.ok(Map.of("message", "Hospital deleted successfully"));
                })
                .orElse(ResponseEntity.notFound().build());
    }
}
