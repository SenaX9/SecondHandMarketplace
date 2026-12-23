package com.hmi.second_hand.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.hmi.second_hand.dto.PaymentRequest;
import com.hmi.second_hand.dto.PaymentResponse;
import com.hmi.second_hand.service.PaymentService;
import com.hmi.second_hand.security.MarketplacePrincipal;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/payments")
@RequiredArgsConstructor
public class PaymentController {

    private final PaymentService paymentService;

    @GetMapping
    public List<PaymentResponse> getPaymentMethods() {
        return paymentService.getPaymentMethods();
    }

    @PostMapping
    public ResponseEntity<PaymentResponse> createPaymentMethod(@AuthenticationPrincipal MarketplacePrincipal principal,
            @Valid @RequestBody PaymentRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(paymentService.createPaymentMethod(principal.getId(), request));
    }
}
