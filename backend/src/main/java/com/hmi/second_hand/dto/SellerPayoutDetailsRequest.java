package com.hmi.second_hand.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record SellerPayoutDetailsRequest(
        @NotBlank @Size(max = 50) String payoutMethod,
        @NotBlank @Size(max = 150) String payoutAccountName,
        @NotBlank @Size(max = 100) String payoutAccountNumber) {
}