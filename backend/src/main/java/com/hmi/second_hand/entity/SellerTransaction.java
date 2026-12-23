package com.hmi.second_hand.entity;

import java.math.BigDecimal;

import com.hmi.second_hand.enums.TransactionType;
import com.hmi.second_hand.enums.PayoutStatus;
import java.time.LocalDateTime;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "seller_transactions")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SellerTransaction extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "order_id", nullable = false)
    private Order order;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal amount;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private TransactionType type;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "payment_id")
    private Payment payment;
    
    @Enumerated(EnumType.STRING)
    @Column(length = 20)
    private PayoutStatus payoutStatus;

    @Column(length = 120)
    private String payoutReference;

    private LocalDateTime payoutPaidAt;
    
    @Column(length = 50)
    private String payoutMethod;

    @Column(length = 150)
    private String payoutAccountName;

    @Column(length = 100)
    private String payoutAccountNumber;
}