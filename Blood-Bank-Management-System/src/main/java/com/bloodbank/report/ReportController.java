package com.bloodbank.report;

import com.bloodbank.bloodrequest.BloodRequest;
import com.bloodbank.bloodrequest.BloodRequestRepository;
import com.bloodbank.donationhistory.DonationRecord;
import com.bloodbank.donationhistory.DonationRecordRepository;
import com.bloodbank.hospital.Hospital;
import com.bloodbank.hospital.HospitalRepository;
import com.bloodbank.inventory.BloodUnit;
import com.bloodbank.inventory.BloodUnitRepository;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/reports")
public class ReportController {

    private final DonationRecordRepository donationRecordRepository;
    private final BloodUnitRepository bloodUnitRepository;
    private final BloodRequestRepository bloodRequestRepository;
    private final HospitalRepository hospitalRepository;

    public ReportController(DonationRecordRepository donationRecordRepository,
                            BloodUnitRepository bloodUnitRepository,
                            BloodRequestRepository bloodRequestRepository,
                            HospitalRepository hospitalRepository) {
        this.donationRecordRepository = donationRecordRepository;
        this.bloodUnitRepository = bloodUnitRepository;
        this.bloodRequestRepository = bloodRequestRepository;
        this.hospitalRepository = hospitalRepository;
    }

    @GetMapping("/donation")
    public ResponseEntity<List<DonationRecord>> getDonationReport(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
            @RequestParam(required = false, defaultValue = "") String bloodGroup
    ) {
        List<DonationRecord> list = donationRecordRepository.findAll();
        return ResponseEntity.ok(list.stream()
                .filter(r -> (startDate == null || !r.getDonationDate().isBefore(startDate)))
                .filter(r -> (endDate == null || !r.getDonationDate().isAfter(endDate)))
                .filter(r -> (bloodGroup.isEmpty() || r.getBloodGroup().equalsIgnoreCase(bloodGroup)))
                .collect(Collectors.toList()));
    }

    @GetMapping("/inventory")
    public ResponseEntity<List<BloodUnit>> getInventoryReport(
            @RequestParam(required = false, defaultValue = "") String bloodGroup,
            @RequestParam(required = false, defaultValue = "") String status
    ) {
        List<BloodUnit> list = bloodUnitRepository.findAll();
        return ResponseEntity.ok(list.stream()
                .filter(u -> (bloodGroup.isEmpty() || u.getBloodGroup().equalsIgnoreCase(bloodGroup)))
                .filter(u -> (status.isEmpty() || u.getStatus().equalsIgnoreCase(status)))
                .collect(Collectors.toList()));
    }

    @GetMapping("/request")
    public ResponseEntity<List<BloodRequest>> getRequestReport(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
            @RequestParam(required = false, defaultValue = "") String bloodGroup,
            @RequestParam(required = false, defaultValue = "") String status
    ) {
        List<BloodRequest> list = bloodRequestRepository.findAll();
        return ResponseEntity.ok(list.stream()
                .filter(r -> (startDate == null || !r.getRequestDate().isBefore(startDate)))
                .filter(r -> (endDate == null || !r.getRequestDate().isAfter(endDate)))
                .filter(r -> (bloodGroup.isEmpty() || r.getBloodGroup().equalsIgnoreCase(bloodGroup)))
                .filter(r -> (status.isEmpty() || r.getStatus().equalsIgnoreCase(status)))
                .collect(Collectors.toList()));
    }

    @GetMapping("/hospital")
    public ResponseEntity<List<Hospital>> getHospitalReport() {
        return ResponseEntity.ok(hospitalRepository.findAll());
    }
}
