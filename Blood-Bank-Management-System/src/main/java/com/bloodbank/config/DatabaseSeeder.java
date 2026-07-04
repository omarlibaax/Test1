package com.bloodbank.config;

import com.bloodbank.appointment.Appointment;
import com.bloodbank.appointment.AppointmentRepository;
import com.bloodbank.bloodrequest.BloodRequest;
import com.bloodbank.bloodrequest.BloodRequestRepository;
import com.bloodbank.dashboard.ActivityLog;
import com.bloodbank.dashboard.ActivityLogRepository;
import com.bloodbank.donationhistory.DonationRecord;
import com.bloodbank.donationhistory.DonationRecordRepository;
import com.bloodbank.donor.Donor;
import com.bloodbank.donor.DonorRepository;
import com.bloodbank.hospital.Hospital;
import com.bloodbank.hospital.HospitalRepository;
import com.bloodbank.inventory.BloodStock;
import com.bloodbank.inventory.BloodStockRepository;
import com.bloodbank.inventory.BloodUnit;
import com.bloodbank.inventory.BloodUnitRepository;
import com.bloodbank.user.Role;
import com.bloodbank.user.User;
import com.bloodbank.user.UserRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.Arrays;

@Component
public class DatabaseSeeder implements CommandLineRunner {

    private final UserRepository userRepository;
    private final DonorRepository donorRepository;
    private final HospitalRepository hospitalRepository;
    private final BloodStockRepository bloodStockRepository;
    private final BloodUnitRepository bloodUnitRepository;
    private final BloodRequestRepository bloodRequestRepository;
    private final AppointmentRepository appointmentRepository;
    private final DonationRecordRepository donationRecordRepository;
    private final ActivityLogRepository activityLogRepository;
    private final PasswordEncoder passwordEncoder;

    public DatabaseSeeder(UserRepository userRepository, DonorRepository donorRepository,
                          HospitalRepository hospitalRepository, BloodStockRepository bloodStockRepository,
                          BloodUnitRepository bloodUnitRepository, BloodRequestRepository bloodRequestRepository,
                          AppointmentRepository appointmentRepository, DonationRecordRepository donationRecordRepository,
                          ActivityLogRepository activityLogRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.donorRepository = donorRepository;
        this.hospitalRepository = hospitalRepository;
        this.bloodStockRepository = bloodStockRepository;
        this.bloodUnitRepository = bloodUnitRepository;
        this.bloodRequestRepository = bloodRequestRepository;
        this.appointmentRepository = appointmentRepository;
        this.donationRecordRepository = donationRecordRepository;
        this.activityLogRepository = activityLogRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) throws Exception {
        // Automatically convert any plain-text passwords to BCrypt hashes
        java.util.List<User> existingUsers = userRepository.findAll();
        System.out.println("DATABASE USERS DIAGNOSTIC SUMMARY:");
        for (User u : existingUsers) {
            String pwd = u.getPassword();
            String prefix = (pwd != null && pwd.length() > 5) ? pwd.substring(0, 5) : "short";
            System.out.println(" - User: " + u.getUsername() + " | Role: " + u.getRole() + " | Pwd prefix: " + prefix);
            if (pwd != null && !pwd.startsWith("$2a$") && !pwd.startsWith("$2b$") && !pwd.startsWith("$2y$")) {
                u.setPassword(passwordEncoder.encode(pwd));
                userRepository.save(u);
                System.out.println("   --> Converted plain-text password to BCrypt for user: " + u.getUsername());
            }
        }

        if (userRepository.count() > 0) {
            return; // Already seeded
        }

        // 1. Seed Users
        User admin = User.builder()
                .fullName("Omar Hassan")
                .username("admin")
                .email("admin@bloodbank.com")
                .password(passwordEncoder.encode("admin123"))
                .role(Role.ADMIN)
                .phone("+12345678")
                .photo("")
                .build();

        User staff = User.builder()
                .fullName("Fatima Ahmed")
                .username("staff")
                .email("staff@bloodbank.com")
                .password(passwordEncoder.encode("staff123"))
                .role(Role.STAFF)
                .phone("+87654321")
                .photo("")
                .build();

        userRepository.saveAll(Arrays.asList(admin, staff));

        // 2. Seed Donors
        Donor d1 = Donor.builder().fullName("Omar Hassan").age(32).gender("Male").bloodGroup("A+").phone("612345678").email("omar@gmail.com").address("Mogadishu, Somalia").lastDonationDate(LocalDate.now().minusDays(43)).status("Active").photo("").build();
        Donor d2 = Donor.builder().fullName("Aisha Ahmed").age(28).gender("Female").bloodGroup("O-").phone("617890123").email("aisha@gmail.com").address("Hargeisa, Somalia").lastDonationDate(LocalDate.now().minusDays(45)).status("Active").photo("").build();
        Donor d3 = Donor.builder().fullName("Mohamed Ali").age(35).gender("Male").bloodGroup("B+").phone("61590123").email("mohamed@gmail.com").address("Kismayo, Somalia").lastDonationDate(LocalDate.now().minusDays(48)).status("Active").photo("").build();
        Donor d4 = Donor.builder().fullName("Fatima Yusuf").age(25).gender("Female").bloodGroup("AB+").phone("613456789").email("fatima@gmail.com").address("Garowe, Somalia").lastDonationDate(LocalDate.now().minusDays(53)).status("Inactive").photo("").build();
        Donor d5 = Donor.builder().fullName("Abdimalik").age(40).gender("Male").bloodGroup("O+").phone("611755890").email("abdi@gmail.com").address("Baidoa, Somalia").lastDonationDate(LocalDate.now().minusDays(58)).status("Active").photo("").build();

        donorRepository.saveAll(Arrays.asList(d1, d2, d3, d4, d5));

        // 3. Seed Hospitals
        Hospital h1 = Hospital.builder().hospitalName("Digfeer Hospital").phone("612345678").address("Mogadishu, Somalia").contactPerson("Dr. Ahmed Yusuf").build();
        Hospital h2 = Hospital.builder().hospitalName("Medina Hospital").phone("613456789").address("Hargeisa, Somalia").contactPerson("Dr. Hassan Ali").build();
        Hospital h3 = Hospital.builder().hospitalName("Somali Hospital").phone("617890123").address("Kismayo, Somalia").contactPerson("Dr. Abdullahi Omar").build();
        Hospital h4 = Hospital.builder().hospitalName("Banadir Hospital").phone("61590123").address("Baidoa, Somalia").contactPerson("Dr. Mohamed Ibrahim").build();
        Hospital h5 = Hospital.builder().hospitalName("Care Hospital").phone("613958577").address("Bosaso, Somalia").contactPerson("Dr. Farah Mohamed").build();

        hospitalRepository.saveAll(Arrays.asList(h1, h2, h3, h4, h5));

        // 4. Seed Blood Stock (aggregate views)
        bloodStockRepository.save(BloodStock.builder().bloodGroup("A+").totalUnits(112).availableUnits(98).expiringSoonUnits(10).expiredUnits(4).build());
        bloodStockRepository.save(BloodStock.builder().bloodGroup("A-").totalUnits(28).availableUnits(21).expiringSoonUnits(5).expiredUnits(2).build());
        bloodStockRepository.save(BloodStock.builder().bloodGroup("B+").totalUnits(64).availableUnits(52).expiringSoonUnits(8).expiredUnits(4).build());
        bloodStockRepository.save(BloodStock.builder().bloodGroup("B-").totalUnits(14).availableUnits(10).expiringSoonUnits(3).expiredUnits(1).build());
        bloodStockRepository.save(BloodStock.builder().bloodGroup("O+").totalUnits(80).availableUnits(65).expiringSoonUnits(10).expiredUnits(5).build());
        bloodStockRepository.save(BloodStock.builder().bloodGroup("O-").totalUnits(32).availableUnits(26).expiringSoonUnits(5).expiredUnits(1).build());
        bloodStockRepository.save(BloodStock.builder().bloodGroup("AB+").totalUnits(19).availableUnits(12).expiringSoonUnits(4).expiredUnits(3).build());
        bloodStockRepository.save(BloodStock.builder().bloodGroup("AB-").totalUnits(12).availableUnits(7).expiringSoonUnits(2).expiredUnits(3).build());

        // 5. Seed Blood Units (individual bags)
        LocalDate today = LocalDate.now();
        // Omar Hassan's A+ bag - expiring soon (collected 37 days ago, expires in 5 days)
        bloodUnitRepository.save(BloodUnit.builder().bloodGroup("A+").units(1).collectionDate(today.minusDays(37)).expiryDate(today.minusDays(37).plusDays(42)).status("Available").donorId(1L).build());
        // Aisha Ahmed's O- bag - expired (collected 45 days ago, expired 3 days ago)
        bloodUnitRepository.save(BloodUnit.builder().bloodGroup("O-").units(1).collectionDate(today.minusDays(45)).expiryDate(today.minusDays(45).plusDays(42)).status("Expired").donorId(2L).build());
        // Mohamed Ali's B+ bag - available (collected 10 days ago, expires in 32 days)
        bloodUnitRepository.save(BloodUnit.builder().bloodGroup("B+").units(1).collectionDate(today.minusDays(10)).expiryDate(today.minusDays(10).plusDays(42)).status("Available").donorId(3L).build());
        // Add more mock units to back up aggregate numbers
        for (int i = 0; i < 97; i++) {
            bloodUnitRepository.save(BloodUnit.builder().bloodGroup("A+").units(1).collectionDate(today.minusDays(5)).expiryDate(today.minusDays(5).plusDays(42)).status("Available").build());
        }
        for (int i = 0; i < 25; i++) {
            bloodUnitRepository.save(BloodUnit.builder().bloodGroup("O-").units(1).collectionDate(today.minusDays(15)).expiryDate(today.minusDays(15).plusDays(42)).status("Available").build());
        }

        // 6. Seed Blood Requests
        BloodRequest r1 = BloodRequest.builder().hospitalId(1L).hospitalName("Digfeer Hospital").bloodGroup("O-").quantity(3).priority("Urgent").status("Pending").requestDate(today).build();
        BloodRequest r2 = BloodRequest.builder().hospitalId(2L).hospitalName("Medina Hospital").bloodGroup("A+").quantity(2).priority("High").status("Approved").requestDate(today.minusDays(2)).resolvedDate(today).build();
        BloodRequest r3 = BloodRequest.builder().hospitalId(2L).hospitalName("Medina Hospital").bloodGroup("B+").quantity(4).priority("Medium").status("Approved").requestDate(today.minusDays(4)).resolvedDate(today.minusDays(2)).build();
        BloodRequest r4 = BloodRequest.builder().hospitalId(3L).hospitalName("Somali Hospital").bloodGroup("O+").quantity(1).priority("Low").status("Rejected").requestDate(today.minusDays(1)).resolvedDate(today).build();
        BloodRequest r5 = BloodRequest.builder().hospitalId(4L).hospitalName("Banadir Hospital").bloodGroup("O-").quantity(5).priority("High").status("Pending").requestDate(today).build();

        bloodRequestRepository.saveAll(Arrays.asList(r1, r2, r3, r4, r5));

        // 7. Seed Appointments
        Appointment ap1 = Appointment.builder().donorId(1L).donorName("Omar Hassan").appointmentDate(today).appointmentTime(LocalTime.of(10, 0)).status("Confirmed").build();
        Appointment ap2 = Appointment.builder().donorId(4L).donorName("Fatima Yusuf").appointmentDate(today).appointmentTime(LocalTime.of(11, 30)).status("Pending").build();
        Appointment ap3 = Appointment.builder().donorId(3L).donorName("Mohamed Ali").appointmentDate(today).appointmentTime(LocalTime.of(14, 0)).status("Completed").build();
        Appointment ap4 = Appointment.builder().donorId(5L).donorName("Abdimalik").appointmentDate(today).appointmentTime(LocalTime.of(15, 30)).status("Confirmed").build();
        
        // Let's add some appointments on other days of June/July 2026 (the mockup matches June 2026 calendar)
        Appointment ap5 = Appointment.builder().donorId(2L).donorName("Aisha Ahmed").appointmentDate(LocalDate.of(2026, 6, 10)).appointmentTime(LocalTime.of(9, 30)).status("Confirmed").build();
        Appointment ap6 = Appointment.builder().donorId(3L).donorName("Mohamed Ali").appointmentDate(LocalDate.of(2026, 6, 12)).appointmentTime(LocalTime.of(11, 0)).status("Confirmed").build();
        Appointment ap7 = Appointment.builder().donorId(1L).donorName("Omar Hassan").appointmentDate(LocalDate.of(2026, 6, 9)).appointmentTime(LocalTime.of(10, 0)).status("Completed").build();

        appointmentRepository.saveAll(Arrays.asList(ap1, ap2, ap3, ap4, ap5, ap6, ap7));

        // 8. Seed Donation Records
        donationRecordRepository.save(DonationRecord.builder().donorId(1L).donorName("Omar Hassan").bloodGroup("A+").donationDate(today.minusDays(43)).units(1).supervisingDoctor("Dr. Ahmed").remarks("Good").build());
        donationRecordRepository.save(DonationRecord.builder().donorId(2L).donorName("Aisha Ahmed").bloodGroup("O-").donationDate(today.minusDays(45)).units(1).supervisingDoctor("Dr. Yusuf").remarks("Good").build());
        donationRecordRepository.save(DonationRecord.builder().donorId(3L).donorName("Mohamed Ali").bloodGroup("B+").donationDate(today.minusDays(48)).units(1).supervisingDoctor("Dr. Ali").remarks("Good").build());
        donationRecordRepository.save(DonationRecord.builder().donorId(4L).donorName("Fatima Yusuf").bloodGroup("AB+").donationDate(today.minusDays(53)).units(1).supervisingDoctor("Dr. Yusuf").remarks("Good").build());
        donationRecordRepository.save(DonationRecord.builder().donorId(5L).donorName("Abdimalik").bloodGroup("O+").donationDate(today.minusDays(58)).units(1).supervisingDoctor("Dr. Hassan").remarks("Excellent").build());

        // 9. Seed Activity Logs
        activityLogRepository.save(ActivityLog.builder().action("DONATION").details("Omar Hassan donated blood (A+)").timestamp(LocalDateTime.now().minusHours(2)).username("admin").build());
        activityLogRepository.save(ActivityLog.builder().action("REQUEST").details("Digfeer Hospital requested 3 units (O-)").timestamp(LocalDateTime.now().minusHours(4)).username("admin").build());
        activityLogRepository.save(ActivityLog.builder().action("APPOINTMENT").details("Appointment with Abdimalik registered").timestamp(LocalDateTime.now().minusDays(1)).username("admin").build());
        activityLogRepository.save(ActivityLog.builder().action("INVENTORY").details("Blood unit (O-) expired").timestamp(LocalDateTime.now().minusDays(3)).username("system").build());
    }
}
