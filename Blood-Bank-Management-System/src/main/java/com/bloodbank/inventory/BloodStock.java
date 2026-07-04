package com.bloodbank.inventory;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "blood_stock")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BloodStock {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String bloodGroup; // "A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"

    @Column(nullable = false)
    private Integer totalUnits;

    @Column(nullable = false)
    private Integer availableUnits;

    @Column(nullable = false)
    private Integer expiringSoonUnits; // e.g. expiring within 7 days

    @Column(nullable = false)
    private Integer expiredUnits;
}
