package com.hmi.second_hand.dto;

import java.math.BigDecimal;
import java.util.List;

import com.hmi.second_hand.enums.ProductCondition;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class ProductRequest {

    @NotNull
    private Long categoryId;

    @NotBlank
    @Size(max = 200)
    private String title;

    @Size(max = 3000)
    private String description;

    @NotNull
    @DecimalMin(value = "0.01")
    private BigDecimal price;

    @NotNull
    private ProductCondition condition;

    @NotNull
    @Positive
    private Long quantity;

    private List<@NotBlank @Size(max = 1000) String> imageUrls;

    private List<@NotBlank @Size(max = 1000) String> videoUrls;
}
