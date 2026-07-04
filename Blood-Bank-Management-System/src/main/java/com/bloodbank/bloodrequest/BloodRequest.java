package com.bloodbank.bloodrequest;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

@Entity
@Table(name = "blood_requests")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BloodRequest {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long hospitalId;

    @Column(nullable = false)
    private String hospitalName;

    @Column(nullable = false)
    private String bloodGroup;

    @Column(nullable = false)
    private Integer quantity; // Quantity in units

    @Column(nullable = false)
    private String priority; // "Low", "Medium", "High", "Urgent"

    @Column(nullable = false)
    private String status; // "Pending", "Approved", "Rejected"

    @Column(nullable = false)
    private LocalDate requestDate;

    private LocalDate resolvedDate;
}
