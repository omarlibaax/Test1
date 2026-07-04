package com.bloodbank.donationhistory;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

@Entity
@Table(name = "donation_records")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DonationRecord {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long donorId;

    @Column(nullable = false)
    private String donorName;

    @Column(nullable = false)
    private String bloodGroup;

    @Column(nullable = false)
    private LocalDate donationDate;

    @Column(nullable = false)
    private Integer units; // Usually 1 bag (unit)

    private String supervisingDoctor;

    private String remarks;
}
