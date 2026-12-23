package com.hmi.second_hand.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.hmi.second_hand.entity.ProductImage;

import java.util.List;

public interface ProductImageRepository extends JpaRepository<ProductImage, Long> {

    void deleteByProductId(Long productId);

    List<ProductImage> findByProductId(Long productId);
}
