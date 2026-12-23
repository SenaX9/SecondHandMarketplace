package com.hmi.second_hand.service;

import java.math.BigDecimal;
import java.util.List;
import com.hmi.second_hand.dto.AdminPayoutResponse;
import com.hmi.second_hand.dto.TransactionResponse;
import com.hmi.second_hand.entity.Order;
import com.hmi.second_hand.enums.TransactionType;

public interface TransactionService {

    void recordPurchase(Order order);

    void recordPayoutAndFee(Order order);

    void recordRefund(Order order);

    List<TransactionResponse> getUserHistory(Long userId);

    List<TransactionResponse> getAdminHistory(Long adminId, TransactionType type);
    
    List<AdminPayoutResponse> getPendingPayouts(Long adminId);

    AdminPayoutResponse markPayoutPaid(Long adminId, Long transactionId);

    BigDecimal getFeeRevenue(Long adminId);
}
