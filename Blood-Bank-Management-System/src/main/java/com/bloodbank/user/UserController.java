package com.bloodbank.user;

import com.bloodbank.authentication.UserResponse;
import com.bloodbank.dashboard.ActivityLog;
import com.bloodbank.dashboard.ActivityLogRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.time.LocalDateTime;
import java.util.Map;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final ActivityLogRepository activityLogRepository;

    public UserController(UserRepository userRepository, PasswordEncoder passwordEncoder,
                          ActivityLogRepository activityLogRepository) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.activityLogRepository = activityLogRepository;
    }

    @PutMapping("/profile")
    public ResponseEntity<?> updateProfile(@RequestBody Map<String, String> body, Principal principal) {
        if (principal == null) {
            return ResponseEntity.status(401).body(Map.of("message", "Not authenticated"));
        }

        User user = userRepository.findByUsername(principal.getName()).orElse(null);
        if (user == null) {
            return ResponseEntity.status(404).body(Map.of("message", "User not found"));
        }

        String fullName = body.get("fullName");
        String email = body.get("email");
        String phone = body.get("phone");
        String photo = body.get("photo");

        if (fullName == null || fullName.trim().isEmpty() || email == null || email.trim().isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Name and email are required"));
        }

        // Verify email unique if changing
        if (!user.getEmail().equalsIgnoreCase(email) && userRepository.existsByEmail(email)) {
            return ResponseEntity.badRequest().body(Map.of("message", "Email is already taken"));
        }

        user.setFullName(fullName);
        user.setEmail(email);
        user.setPhone(phone);
        if (photo != null) {
            user.setPhoto(photo);
        }

        userRepository.save(user);

        // Audit Log
        activityLogRepository.save(ActivityLog.builder()
                .action("EDIT_PROFILE")
                .details("Updated profile details for: " + user.getUsername())
                .timestamp(LocalDateTime.now())
                .username(user.getUsername())
                .build());

        return ResponseEntity.ok(UserResponse.fromUser(user));
    }

    @PutMapping("/password")
    public ResponseEntity<?> updatePassword(@RequestBody Map<String, String> body, Principal principal) {
        if (principal == null) {
            return ResponseEntity.status(401).body(Map.of("message", "Not authenticated"));
        }

        User user = userRepository.findByUsername(principal.getName()).orElse(null);
        if (user == null) {
            return ResponseEntity.status(404).body(Map.of("message", "User not found"));
        }

        String currentPassword = body.get("currentPassword");
        String newPassword = body.get("newPassword");
        String confirmPassword = body.get("confirmPassword");

        if (currentPassword == null || newPassword == null || confirmPassword == null) {
            return ResponseEntity.badRequest().body(Map.of("message", "All password fields are required"));
        }

        if (!passwordEncoder.matches(currentPassword, user.getPassword())) {
            return ResponseEntity.badRequest().body(Map.of("message", "Current password is incorrect"));
        }

        if (!newPassword.equals(confirmPassword)) {
            return ResponseEntity.badRequest().body(Map.of("message", "New passwords do not match"));
        }

        user.setPassword(passwordEncoder.encode(newPassword));
        userRepository.save(user);

        // Audit Log
        activityLogRepository.save(ActivityLog.builder()
                .action("CHANGE_PASSWORD")
                .details("Password updated for user: " + user.getUsername())
                .timestamp(LocalDateTime.now())
                .username(user.getUsername())
                .build());

        return ResponseEntity.ok(Map.of("message", "Password updated successfully"));
    }
}
