package com.hmi.second_hand.entity;


import java.util.ArrayList;
import java.util.List;
import java.math.BigDecimal;
import java.time.LocalDateTime;

import com.hmi.second_hand.enums.Role;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "users")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class User extends BaseEntity {

    @Column(nullable = false, length = 150)
    private String name;

    @Column(nullable = false, unique = true, length = 180)
    private String email;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String password;

    @Column(length = 30)
    private String phone;

    @Column(length = 500)
    private String nrcImageFront;

    @Column(length = 500)
    private String nrcImageBack;

    @Column(length = 50)
    private String nrcNumber;

    @Column(length = 100)
    private String city;

    @Column(length = 100)
    private String township;

    @Column(length = 50)
    private String payoutMethod;

    @Column(length = 150)
    private String payoutAccountName;

    @Column(length = 100)
    private String payoutAccountNumber;

    @Column
    @Builder.Default
    private Boolean sellerTermsAccepted = false;

    @Column
    private LocalDateTime sellerTermsAcceptedAt;

    @Column(length = 20)
    private String sellerTermsVersion;
    
    @Column(length = 500)
    private String profileImagePath;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Role role;

    @Column(nullable = false)
    private Boolean isSeller;

    @Column(nullable = false)
    private Boolean enabled;

    @Column(nullable = false)
    @Builder.Default
    private Boolean sellerApproved = false;

    @Column(nullable = false, precision = 14, scale = 2)
    @Builder.Default
    private BigDecimal walletBalance = BigDecimal.ZERO;

    @OneToMany(mappedBy = "user")
    @Builder.Default
    private List<OtpVerification> otpVerifications = new ArrayList<>();

    @OneToMany(mappedBy = "seller")
    @Builder.Default
    private List<Product> products = new ArrayList<>();

    @OneToMany(mappedBy = "buyer")
    @Builder.Default
    private List<Order> buyerOrders = new ArrayList<>();

    @OneToMany(mappedBy = "seller")
    @Builder.Default
    private List<Order> sellerOrders = new ArrayList<>();

    @OneToMany(mappedBy = "user")
    @Builder.Default
    private List<BuyerTransaction> buyerTransactions = new ArrayList<>();

    @OneToMany(mappedBy = "user")
    @Builder.Default
    private List<SellerTransaction> sellerTransactions = new ArrayList<>();
}

