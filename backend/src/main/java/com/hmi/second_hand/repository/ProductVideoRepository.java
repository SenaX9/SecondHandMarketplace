package com.hmi.second_hand.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.hmi.second_hand.entity.ProductVideo;

import java.util.List;

public interface ProductVideoRepository extends JpaRepository<ProductVideo, Long> {

    void deleteByProductId(Long productId);

    List<ProductVideo> findByProductId(Long productId);
}
