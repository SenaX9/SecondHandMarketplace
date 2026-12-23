package com.hmi.second_hand.service;

import java.math.BigDecimal;
import java.util.List;

import com.hmi.second_hand.dto.ProductRequest;
import com.hmi.second_hand.dto.ProductResponse;
import com.hmi.second_hand.enums.ApprovalStatus;

public interface ProductService {

    List<ProductResponse> searchCatalog(String keyword, Long categoryId, BigDecimal minPrice, BigDecimal maxPrice);

    ProductResponse getProduct(Long productId);

    ProductResponse createProduct(Long sellerId, ProductRequest request);

    List<ProductResponse> getSellerProducts(Long sellerId);

    ProductResponse updateProduct(Long sellerId, Long productId, ProductRequest request);

    void deleteProduct(Long sellerId, Long productId);

    List<ProductResponse> getPendingProducts(Long adminId);

    ProductResponse moderateProduct(Long adminId, Long productId, ApprovalStatus status);
    
    List<ProductResponse> getAdminProducts(Long adminId);
}
