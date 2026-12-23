package com.hmi.second_hand.dto;

import java.math.BigDecimal;
import java.util.List;

import com.hmi.second_hand.enums.ApprovalStatus;
import com.hmi.second_hand.enums.ProductCondition;
import com.hmi.second_hand.enums.SaleStatus;

import lombok.AllArgsConstructor;
import lombok.Getter;

@Getter
@AllArgsConstructor
public class ProductResponse {

    private Long id;
    private String title;
    private String description;
    private BigDecimal price;
    private ProductCondition condition;
    private ApprovalStatus approvalStatus;
    private SaleStatus saleStatus;
    private Long quantity;
    private Long categoryId;
    private String categoryName;
    private Long sellerId;
    private String sellerName;
    private String sellerEmail;
    private List<String> imageUrls;
    private List<String> videoUrls;
}
