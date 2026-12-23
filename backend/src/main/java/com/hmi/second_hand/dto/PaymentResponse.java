package com.hmi.second_hand.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;

@Getter
@AllArgsConstructor
public class PaymentResponse {

    private Long id;
    private String name;
    private String accountName;
    private String accountNumber;
}