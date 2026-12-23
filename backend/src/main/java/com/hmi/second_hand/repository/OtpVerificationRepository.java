package com.hmi.second_hand.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.hmi.second_hand.entity.OtpVerification;

public interface OtpVerificationRepository extends JpaRepository<OtpVerification, Long> {

    Optional<OtpVerification> findFirstByEmailAndUsedFalseOrderByIdDesc(String email);
}
