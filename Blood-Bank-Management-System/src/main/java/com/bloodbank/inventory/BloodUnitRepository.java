package com.bloodbank.inventory;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface BloodUnitRepository extends JpaRepository<BloodUnit, Long> {
    List<BloodUnit> findByStatus(String status);
    List<BloodUnit> findByBloodGroupAndStatus(String bloodGroup, String status);
    List<BloodUnit> findByBloodGroupInAndStatusOrderByExpiryDateAsc(List<String> bloodGroups, String status);
    List<BloodUnit> findByExpiryDateBeforeAndStatus(LocalDate date, String status);
    List<BloodUnit> findByExpiryDateBetweenAndStatus(LocalDate startDate, LocalDate endDate, String status);
    long countByStatus(String status);
    long countByExpiryDateBetweenAndStatus(LocalDate startDate, LocalDate endDate, String status);
}
