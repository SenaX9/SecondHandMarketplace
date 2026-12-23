package com.hmi.second_hand.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class MarkPayoutPaidRequest {
    @NotBlank
    @Size(max = 120)
    private String reference;
}