package com.bloodbank.bloodrequest;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface BloodRequestRepository extends JpaRepository<BloodRequest, Long> {
    List<BloodRequest> findByStatus(String status);
    long countByStatus(String status);
    List<BloodRequest> findByHospitalNameContainingIgnoreCaseOrBloodGroupContainingIgnoreCase(String hospital, String bloodGroup);
}
