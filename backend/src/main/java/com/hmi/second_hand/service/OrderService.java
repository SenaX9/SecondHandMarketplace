package com.hmi.second_hand.service;

import java.util.List;

import org.springframework.web.multipart.MultipartFile;

import com.hmi.second_hand.dto.OrderResponse;
import com.hmi.second_hand.dto.PlaceOrderRequest;

public interface OrderService {

    OrderResponse placeOrder(
            Long buyerId,
            Long productId,
            PlaceOrderRequest request);

    OrderResponse uploadPaymentProof(
            Long buyerId,
            Long orderId,
            MultipartFile file);

    byte[] getPaymentProofForAdmin(Long adminId, Long orderId);

    OrderResponse verifyPayment(Long adminId, Long orderId);

    OrderResponse shipOrder(Long sellerId, Long orderId);

    OrderResponse confirmDelivery(Long buyerId, Long orderId);

    OrderResponse confirmDeliveryByAdmin(Long adminId, Long orderId);

    OrderResponse refundOrder(Long adminId, Long orderId);

    List<OrderResponse> getBuyerOrders(Long buyerId);

    List<OrderResponse> getSellerOrders(Long sellerId);

    List<OrderResponse> getAllOrders(Long adminId);

    List<OrderResponse> getPaymentReviewQueue(Long adminId);
}