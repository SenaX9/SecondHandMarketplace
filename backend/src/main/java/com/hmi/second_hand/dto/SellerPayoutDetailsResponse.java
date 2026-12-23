package com.hmi.second_hand.dto;

public record SellerPayoutDetailsResponse(
        String payoutMethod,
        String payoutAccountName,
        String payoutAccountNumber) {
}