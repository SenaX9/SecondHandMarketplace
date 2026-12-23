package com.hmi.second_hand.entity;

import java.util.ArrayList;
import java.util.List;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "payments")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Payment extends BaseEntity {

    @Column(nullable = false, length = 100)
    private String name;

    @Column(length = 150)
    private String accountName;

    @Column(length = 50)
    private String accountNumber;
    
    @OneToMany(mappedBy = "payment")
    @Builder.Default
    private List<BuyerTransaction> buyerTransactions = new ArrayList<>();

    @OneToMany(mappedBy = "payment")
    @Builder.Default
    private List<SellerTransaction> sellerTransactions = new ArrayList<>();
}