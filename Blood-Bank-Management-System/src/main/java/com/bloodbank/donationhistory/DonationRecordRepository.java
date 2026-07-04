package com.bloodbank.donationhistory;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface DonationRecordRepository extends JpaRepository<DonationRecord, Long> {
    List<DonationRecord> findByDonorId(Long donorId);
    List<DonationRecord> findByDonorNameContainingIgnoreCaseOrBloodGroupContainingIgnoreCase(String name, String bloodGroup);
}
