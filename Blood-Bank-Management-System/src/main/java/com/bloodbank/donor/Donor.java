package com.bloodbank.donor;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

@Entity
@Table(name = "donors")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Donor {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String fullName;

    private Integer age;

    private String gender;

    @Column(nullable = false)
    private String bloodGroup;

    private String phone;

    private String email;

    private String address;

    private LocalDate lastDonationDate;

    @Column(nullable = false)
    private String status; // "Active", "Inactive", "Deferred"

    @Lob
    @Column(columnDefinition = "TEXT")
    private String photo; // Base64 profile photo data
}
