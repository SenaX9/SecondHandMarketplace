package com.hmi.second_hand.dto;

import java.time.LocalDateTime;

import com.hmi.second_hand.enums.Role;

import lombok.AllArgsConstructor;
import lombok.Getter;

@Getter
@AllArgsConstructor
public class UserSummary {

    private Long id;
    private String name;
    private String email;
    private String phone;
    private String nrcNumber;
    private String city;
    private String township;
    private String payoutMethod;
    private String payoutAccountName;
    private String payoutAccountNumber;
    private LocalDateTime sellerTermsAcceptedAt;
    private boolean sellerApproved;
    private Role role;
}
