package com.hmi.second_hand.entity;

import java.math.BigDecimal;

import com.hmi.second_hand.enums.OrderStatus;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "orders")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Order extends BaseEntity {

    private String orderCode;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "product_id", nullable = false)
    private Product product;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "buyer_id", nullable = false)
    private User buyer;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "seller_id", nullable = false)
    private User seller;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "payment_id", nullable = false)
    private Payment paymentMethod;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal totalAmount;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal platformFee;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private OrderStatus status;

    @Column(length = 1000)
    private String paymentProof;

    @Builder.Default
    @Column(nullable = false)
    private Long quantity = 1L;
    
    
    @Column(length = 100)
    private String recipientName;

    @Column(length = 30)
    private String recipientPhone;
    
    @Column(length = 100)
    private String paymentMethodName;

    @Column(length = 150)
    private String paymentAccountName;

    @Column(length = 50)
    private String paymentAccountNumber;

    @Column(length = 100)
    private String shippingCity;

    @Column(length = 100)
    private String shippingTownship;

    @Column(length = 500)
    private String shippingAddress;

    @Column(length = 500)
    private String deliveryNote;
}