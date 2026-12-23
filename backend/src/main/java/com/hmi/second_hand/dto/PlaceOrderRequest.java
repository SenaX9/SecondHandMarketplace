package com.hmi.second_hand.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PlaceOrderRequest {
    @NotNull
    @Positive
    private Long productId;

    @NotNull
    @Positive
    private Long quantity;

    @NotNull
    @Positive
    private Long paymentMethodId;
    
    @NotBlank
    @Size(max = 100)
    private String recipientName;

    @NotBlank
    @Size(max = 30)
    private String recipientPhone;

    @NotBlank
    @Size(max = 100)
    private String shippingCity;

    @NotBlank
    @Size(max = 100)
    private String shippingTownship;

    @NotBlank
    @Size(max = 500)
    private String shippingAddress;

    @Size(max = 500)
    private String deliveryNote;
}
