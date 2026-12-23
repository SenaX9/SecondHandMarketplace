package com.hmi.second_hand.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.http.MediaType;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.hmi.second_hand.dto.OrderResponse;
import com.hmi.second_hand.dto.PlaceOrderRequest;
import com.hmi.second_hand.service.OrderService;
import com.hmi.second_hand.security.MarketplacePrincipal;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/orders")
@RequiredArgsConstructor
public class OrderController {

    private final OrderService orderService;

    @PostMapping
    public ResponseEntity<OrderResponse> placeOrder(@AuthenticationPrincipal MarketplacePrincipal principal,
            @Valid @RequestBody PlaceOrderRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(orderService.placeOrder(principal.getId(), request.getProductId(), request));
    }

    @PostMapping(
            value = "/{orderId}/payment-proof",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    public OrderResponse uploadPaymentProof(
            @AuthenticationPrincipal MarketplacePrincipal principal,
            @PathVariable Long orderId,
            @RequestParam("file") MultipartFile file) {
        return orderService.uploadPaymentProof(principal.getId(), orderId, file);
    }

    @PostMapping("/{orderId}/confirm-delivery")
    public OrderResponse confirmDelivery(@AuthenticationPrincipal MarketplacePrincipal principal, @PathVariable Long orderId) {
        return orderService.confirmDelivery(principal.getId(), orderId);
    }

    @GetMapping("/my-purchases")
    public List<OrderResponse> getBuyerOrders(@AuthenticationPrincipal MarketplacePrincipal principal) {
        return orderService.getBuyerOrders(principal.getId());
    }

    @GetMapping("/my-sales")
    public List<OrderResponse> getSellerOrders(@AuthenticationPrincipal MarketplacePrincipal principal) {
        return orderService.getSellerOrders(principal.getId());
    }

    @PostMapping("/{orderId}/ship")
    public OrderResponse shipOrder(@AuthenticationPrincipal MarketplacePrincipal principal, @PathVariable Long orderId) {
        return orderService.shipOrder(principal.getId(), orderId);
    }

    @GetMapping("/admin")
    public List<OrderResponse> getAllOrders(@AuthenticationPrincipal MarketplacePrincipal principal) {
        return orderService.getAllOrders(principal.getId());
    }

    @GetMapping("/admin/payment-review")
    public List<OrderResponse> getPaymentReviewQueue(@AuthenticationPrincipal MarketplacePrincipal principal) {
        return orderService.getPaymentReviewQueue(principal.getId());
    }

    @PostMapping("/admin/{orderId}/verify-payment")
    public OrderResponse verifyPayment(@AuthenticationPrincipal MarketplacePrincipal principal, @PathVariable Long orderId) {
        return orderService.verifyPayment(principal.getId(), orderId);
    }

    @PostMapping("/admin/{orderId}/confirm-delivery")
    public OrderResponse confirmDeliveryByAdmin(@AuthenticationPrincipal MarketplacePrincipal principal,
            @PathVariable Long orderId) {
        return orderService.confirmDeliveryByAdmin(principal.getId(), orderId);
    }

    @PostMapping("/admin/{orderId}/refund")
    public OrderResponse refundOrder(@AuthenticationPrincipal MarketplacePrincipal principal, @PathVariable Long orderId) {
        return orderService.refundOrder(principal.getId(), orderId);
    }
    
    @GetMapping(
            value = "/admin/{orderId}/payment-proof",
            produces = MediaType.IMAGE_JPEG_VALUE
    )
    public ResponseEntity<byte[]> getPaymentProofForAdmin(
            @AuthenticationPrincipal MarketplacePrincipal principal,
            @PathVariable Long orderId) {
        return ResponseEntity.ok(
                orderService.getPaymentProofForAdmin(principal.getId(), orderId)
        );
    }
}
