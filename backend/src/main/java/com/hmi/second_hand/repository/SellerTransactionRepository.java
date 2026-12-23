package com.hmi.second_hand.repository;


import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import com.hmi.second_hand.enums.PayoutStatus;
import com.hmi.second_hand.entity.SellerTransaction;
import com.hmi.second_hand.enums.TransactionType;

public interface SellerTransactionRepository extends JpaRepository<SellerTransaction, Long> {

    List<SellerTransaction> findByUserIdOrderByCreatedAtDesc(Long userId);

    List<SellerTransaction> findByType(TransactionType type);

    List<SellerTransaction> findAllByOrderByCreatedAtDesc();
    
    List<SellerTransaction> findByTypeAndPayoutStatusOrderByCreatedAtAsc(
            TransactionType type,
            PayoutStatus payoutStatus);
}
