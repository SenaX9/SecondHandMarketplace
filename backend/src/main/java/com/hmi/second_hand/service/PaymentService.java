package com.hmi.second_hand.service;

import java.util.List;

import com.hmi.second_hand.dto.PaymentRequest;
import com.hmi.second_hand.dto.PaymentResponse;

public interface PaymentService {

    List<PaymentResponse> getPaymentMethods();

    PaymentResponse createPaymentMethod(Long adminId, PaymentRequest request);
}
