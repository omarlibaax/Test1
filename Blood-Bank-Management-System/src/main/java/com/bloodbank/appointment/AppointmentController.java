package com.bloodbank.appointment;

import com.bloodbank.dashboard.ActivityLog;
import com.bloodbank.dashboard.ActivityLogRepository;
import com.bloodbank.donationhistory.DonationRecord;
import com.bloodbank.donationhistory.DonationRecordRepository;
import com.bloodbank.donor.Donor;
import com.bloodbank.donor.DonorRepository;
import com.bloodbank.inventory.BloodStock;
import com.bloodbank.inventory.BloodStockRepository;
import com.bloodbank.inventory.BloodUnit;
import com.bloodbank.inventory.BloodUnitRepository;
import jakarta.transaction.Transactional;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/appointments")
public class AppointmentController {

    private final AppointmentRepository appointmentRepository;
    private final DonorRepository donorRepository;
    private final DonationRecordRepository donationRecordRepository;
    private final BloodUnitRepository bloodUnitRepository;
    private final BloodStockRepository bloodStockRepository;
    private final ActivityLogRepository activityLogRepository;

    public AppointmentController(AppointmentRepository appointmentRepository,
                                 DonorRepository donorRepository,
                                 DonationRecordRepository donationRecordRepository,
                                 BloodUnitRepository bloodUnitRepository,
                                 BloodStockRepository bloodStockRepository,
                                 ActivityLogRepository activityLogRepository) {
        this.appointmentRepository = appointmentRepository;
        this.donorRepository = donorRepository;
        this.donationRecordRepository = donationRecordRepository;
        this.bloodUnitRepository = bloodUnitRepository;
        this.bloodStockRepository = bloodStockRepository;
        this.activityLogRepository = activityLogRepository;
    }

    @GetMapping
    public ResponseEntity<List<Appointment>> getAppointments(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate start,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate end
    ) {
        if (start != null && end != null) {
            return ResponseEntity.ok(appointmentRepository.findByAppointmentDateBetween(start, end));
        }
        return ResponseEntity.ok(appointmentRepository.findAll());
    }

    @GetMapping("/today")
    public ResponseEntity<List<Appointment>> getTodayAppointments() {
        return ResponseEntity.ok(appointmentRepository.findByAppointmentDate(LocalDate.now()));
    }

    @PostMapping
    public ResponseEntity<?> createAppointment(@RequestBody Appointment appointment, Principal principal) {
        if (appointment.getDonorId() == null || appointment.getAppointmentDate() == null ||
            appointment.getAppointmentTime() == null) {
            return ResponseEntity.badRequest().body(Map.of("message", "Invalid appointment details"));
        }

        Donor donor = donorRepository.findById(appointment.getDonorId()).orElse(null);
        if (donor == null) {
            return ResponseEntity.badRequest().body(Map.of("message", "Donor not found"));
        }

        appointment.setDonorName(donor.getFullName());
        if (appointment.getStatus() == null) {
            appointment.setStatus("Pending");
        }

        Appointment saved = appointmentRepository.save(appointment);

        // Audit Log
        activityLogRepository.save(ActivityLog.builder()
                .action("ADD_APPOINTMENT")
                .details("Scheduled appointment for " + donor.getFullName() + " on " + appointment.getAppointmentDate())
                .timestamp(LocalDateTime.now())
                .username(principal != null ? principal.getName() : "system")
                .build());

        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @PostMapping("/{id}/status")
    @Transactional
    public ResponseEntity<?> updateStatus(@PathVariable Long id, @RequestBody Map<String, String> statusMap, Principal principal) {
        String status = statusMap.get("status");
        if (status == null) {
            return ResponseEntity.badRequest().body(Map.of("message", "Status is required"));
        }

        Appointment appointment = appointmentRepository.findById(id).orElse(null);
        if (appointment == null) {
            return ResponseEntity.notFound().build();
        }

        String oldStatus = appointment.getStatus();
        appointment.setStatus(status);
        appointmentRepository.save(appointment);

        // If the appointment is marked as completed, record a donation and update inventory!
        if ("Completed".equalsIgnoreCase(status) && !"Completed".equalsIgnoreCase(oldStatus)) {
            Donor donor = donorRepository.findById(appointment.getDonorId()).orElse(null);
            if (donor != null) {
                // Update donor last donation date and status
                donor.setLastDonationDate(LocalDate.now());
                donorRepository.save(donor);

                // Add donation history log
                DonationRecord record = DonationRecord.builder()
                        .donorId(donor.getId())
                        .donorName(donor.getFullName())
                        .bloodGroup(donor.getBloodGroup())
                        .donationDate(LocalDate.now())
                        .units(1)
                        .supervisingDoctor("Dr. Ahmed") // default supervising doctor
                        .remarks("Completed appointment donation")
                        .build();
                DonationRecord savedRecord = donationRecordRepository.save(record);

                // Add blood bag to inventory
                BloodUnit unit = BloodUnit.builder()
                        .bloodGroup(donor.getBloodGroup())
                        .units(1)
                        .collectionDate(LocalDate.now())
                        .expiryDate(LocalDate.now().plusDays(42))
                        .status("Available")
                        .donorId(donor.getId())
                        .donationId(savedRecord.getId())
                        .build();
                bloodUnitRepository.save(unit);

                // Recalculate blood stock metrics
                recalculateStock(donor.getBloodGroup());

                // Audit Log
                activityLogRepository.save(ActivityLog.builder()
                        .action("COMPLETE_APPOINTMENT")
                        .details("Completed appointment and logged blood collection for donor: " + donor.getFullName())
                        .timestamp(LocalDateTime.now())
                        .username(principal != null ? principal.getName() : "system")
                        .build());
            }
        } else {
            // Log general status change
            activityLogRepository.save(ActivityLog.builder()
                    .action("UPDATE_APPOINTMENT")
                    .details("Appointment ID " + id + " status changed to " + status)
                    .timestamp(LocalDateTime.now())
                    .username(principal != null ? principal.getName() : "system")
                    .build());
        }

        return ResponseEntity.ok(appointment);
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
