package com.hmi.second_hand.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AdminPayoutResponse {
    private Long transactionId;
    private Long orderId;
    private String productTitle;
    private String sellerName;
    private BigDecimal payoutAmount;
    private String payoutMethod;
    private String payoutAccountName;
    private String payoutAccountNumber;
    private String payoutStatus;
    private String payoutReference;
    private LocalDateTime createdAt;
    private LocalDateTime payoutPaidAt;
}