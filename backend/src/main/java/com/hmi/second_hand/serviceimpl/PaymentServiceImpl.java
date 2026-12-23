package com.hmi.second_hand.serviceimpl;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.hmi.second_hand.dto.PaymentRequest;
import com.hmi.second_hand.dto.PaymentResponse;
import com.hmi.second_hand.entity.Payment;
import com.hmi.second_hand.repository.PaymentRepository;
import com.hmi.second_hand.service.MarketplaceAccessService;
import com.hmi.second_hand.service.PaymentService;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class PaymentServiceImpl implements PaymentService {

    private final PaymentRepository paymentRepository;
    private final MarketplaceAccessService accessService;

    @Override
    @Transactional(readOnly = true)
    public List<PaymentResponse> getPaymentMethods() {
        return paymentRepository.findAll().stream()
        		.map(payment -> new PaymentResponse(
        		        payment.getId(),
        		        payment.getName(),
        		        payment.getAccountName(),
        		        payment.getAccountNumber()
        		)).toList();
    }

    @Override
    @Transactional
    public PaymentResponse createPaymentMethod(Long adminId, PaymentRequest request) {
        accessService.requireAdmin(adminId);
        Payment payment = paymentRepository.save(Payment.builder()
                .name(request.getName().trim())
                .accountName(request.getAccountName().trim())
                .accountNumber(request.getAccountNumber().trim())
                .build());

        return new PaymentResponse(
                payment.getId(),
                payment.getName(),
                payment.getAccountName(),
                payment.getAccountNumber()
        );
    }
}
