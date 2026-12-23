package com.hmi.second_hand.repository;


import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.hmi.second_hand.entity.BuyerTransaction;
import com.hmi.second_hand.enums.TransactionType;

public interface BuyerTransactionRepository extends JpaRepository<BuyerTransaction, Long> {

    List<BuyerTransaction> findByUserIdOrderByCreatedAtDesc(Long userId);

    List<BuyerTransaction> findByType(TransactionType type);

    List<BuyerTransaction> findAllByOrderByCreatedAtDesc();
}
