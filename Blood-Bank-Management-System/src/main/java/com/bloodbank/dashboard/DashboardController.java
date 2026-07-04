package com.bloodbank.dashboard;

import com.bloodbank.appointment.Appointment;
import com.bloodbank.appointment.AppointmentRepository;
import com.bloodbank.bloodrequest.BloodRequestRepository;
import com.bloodbank.donor.DonorRepository;
import com.bloodbank.hospital.HospitalRepository;
import com.bloodbank.inventory.BloodStock;
import com.bloodbank.inventory.BloodStockRepository;
import com.bloodbank.inventory.BloodUnit;
import com.bloodbank.inventory.BloodUnitRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/dashboard")
public class DashboardController {

    private final DonorRepository donorRepository;
    private final HospitalRepository hospitalRepository;
    private final BloodRequestRepository bloodRequestRepository;
    private final BloodStockRepository bloodStockRepository;
    private final BloodUnitRepository bloodUnitRepository;
    private final AppointmentRepository appointmentRepository;
    private final ActivityLogRepository activityLogRepository;

    public DashboardController(DonorRepository donorRepository, HospitalRepository hospitalRepository,
                               BloodRequestRepository bloodRequestRepository, BloodStockRepository bloodStockRepository,
                               BloodUnitRepository bloodUnitRepository, AppointmentRepository appointmentRepository,
                               ActivityLogRepository activityLogRepository) {
        this.donorRepository = donorRepository;
        this.hospitalRepository = hospitalRepository;
        this.bloodRequestRepository = bloodRequestRepository;
        this.bloodStockRepository = bloodStockRepository;
        this.bloodUnitRepository = bloodUnitRepository;
        this.appointmentRepository = appointmentRepository;
        this.activityLogRepository = activityLogRepository;
    }

    @GetMapping("/stats")
    public ResponseEntity<Map<String, Object>> getStats() {
        Map<String, Object> stats = new HashMap<>();

        // Counters
        long totalDonors = donorRepository.count();
        long totalHospitals = hospitalRepository.count();
        long totalRequests = bloodRequestRepository.count();
        long pendingRequestsCount = bloodRequestRepository.countByStatus("Pending");

        // Available blood units sum
        List<BloodUnit> availableUnitsList = bloodUnitRepository.findByStatus("Available");
        int totalBloodUnits = 0;
        for (BloodUnit u : availableUnitsList) {
            totalBloodUnits += u.getUnits();
        }

        // Blood Group Distribution map
        List<BloodStock> stocks = bloodStockRepository.findAll();
        Map<String, Integer> groupDistribution = new HashMap<>();
        List<Map<String, Object>> lowStockList = new ArrayList<>();
        
        for (BloodStock stock : stocks) {
            groupDistribution.put(stock.getBloodGroup(), stock.getAvailableUnits());
            
            // Stock alerts: Available Units <= 10 -> Critical, <= 25 -> Low Stock
            if (stock.getAvailableUnits() <= 10) {
                lowStockList.add(Map.of(
                        "bloodGroup", stock.getBloodGroup(),
                        "availableUnits", stock.getAvailableUnits(),
                        "status", "Critical"
                ));
            } else if (stock.getAvailableUnits() <= 25) {
                lowStockList.add(Map.of(
                        "bloodGroup", stock.getBloodGroup(),
                        "availableUnits", stock.getAvailableUnits(),
                        "status", "Low Stock"
                ));
            }
        }

        // Today's appointments
        LocalDate today = LocalDate.now();
        List<Appointment> todayAppointments = appointmentRepository.findByAppointmentDate(today);

        // Expiring blood units list (Available units expiring in <= 7 days)
        LocalDate sevenDaysLater = today.plusDays(7);
        List<BloodUnit> expiringUnits = availableUnitsList.stream()
                .filter(u -> !u.getExpiryDate().isBefore(today) && !u.getExpiryDate().isAfter(sevenDaysLater))
                .sorted(Comparator.comparing(BloodUnit::getExpiryDate))
                .collect(Collectors.toList());

        // Recent Activity Logs
        List<ActivityLog> recentActivity = activityLogRepository.findTop10ByOrderByTimestampDesc();

        // Assemble stats
        stats.put("totalDonors", totalDonors);
        stats.put("totalHospitals", totalHospitals);
        stats.put("totalRequests", totalRequests);
        stats.put("pendingRequests", pendingRequestsCount);
        stats.put("totalBloodUnits", totalBloodUnits);
        stats.put("bloodGroupDistribution", groupDistribution);
        stats.put("lowStockAlerts", lowStockList);
        stats.put("todayAppointments", todayAppointments);
        stats.put("expiringUnits", expiringUnits);
        stats.put("recentActivities", recentActivity);

        return ResponseEntity.ok(stats);
    }
}
