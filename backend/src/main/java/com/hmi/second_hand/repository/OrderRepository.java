package com.hmi.second_hand.repository;


import java.util.List;
import java.util.Collection;

import org.springframework.data.jpa.repository.JpaRepository;

import com.hmi.second_hand.entity.Order;
import com.hmi.second_hand.enums.OrderStatus;

public interface OrderRepository extends JpaRepository<Order, Long> {

    List<Order> findByBuyerIdOrderByCreatedAtDesc(Long buyerId);

    List<Order> findBySellerIdOrderByCreatedAtDesc(Long sellerId);

    boolean existsByProductId(Long productId);

    boolean existsByProductIdAndStatusIn(Long productId, Collection<com.hmi.second_hand.enums.OrderStatus> statuses);

    List<Order> findByStatusOrderByCreatedAtAsc(OrderStatus status);
}
