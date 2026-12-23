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
public class OrderResponse {
    private Long orderId;
    private String productTitle;
    private String buyerName;
    private String sellerName;
    private BigDecimal totalAmount;
    private BigDecimal platformFee;
    private String paymentProofUrl;
    private boolean paymentProofSubmitted;
    private String status;
    private LocalDateTime createdAt;
    
    private String recipientName;
    private String recipientPhone;
    private String paymentMethodName;
    private String paymentAccountName;
    private String paymentAccountNumber;
    private String shippingCity;
    private String shippingTownship;
    private String shippingAddress;
    private String deliveryNote;
}
