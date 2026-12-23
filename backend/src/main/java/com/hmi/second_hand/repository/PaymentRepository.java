package com.hmi.second_hand.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.hmi.second_hand.entity.Payment;

public interface PaymentRepository extends JpaRepository<Payment, Long> {
}
