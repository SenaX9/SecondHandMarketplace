package com.hmi.second_hand.serviceimpl;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.hmi.second_hand.dto.DashboardSummary;
import com.hmi.second_hand.enums.ApprovalStatus; // ကိုယ့် enum နာမည်အတိုင်း စစ်ပါ
import com.hmi.second_hand.repository.OrderRepository;
import com.hmi.second_hand.repository.ProductRepository;
import com.hmi.second_hand.repository.UserRepository;
import com.hmi.second_hand.service.AdminDashboardService;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class AdminDashboardServiceImpl implements AdminDashboardService {

    private final UserRepository userRepository;
    private final ProductRepository productRepository;
    private final OrderRepository orderRepository;

    @Override
    public DashboardSummary getSummary() {
        long totalUsers = userRepository.count();
        long pendingProducts = productRepository.countByApprovalStatus(ApprovalStatus.PENDING);
        long totalProducts = productRepository.count();
        long totalOrders = orderRepository.count();

        return new DashboardSummary(
                totalUsers,
                pendingProducts,
                totalProducts,
                totalOrders
        );
    }
}