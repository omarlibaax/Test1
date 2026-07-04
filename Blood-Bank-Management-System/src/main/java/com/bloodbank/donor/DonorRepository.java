package com.bloodbank.donor;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface DonorRepository extends JpaRepository<Donor, Long> {
    Page<Donor> findByFullNameContainingIgnoreCaseOrBloodGroupContainingIgnoreCaseOrPhoneContainingIgnoreCase(
            String name, String bloodGroup, String phone, Pageable pageable
    );
}
