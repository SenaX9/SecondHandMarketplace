package com.hmi.second_hand.dto;

public record DashboardSummary(
        long totalUsers,
        long pendingProducts,
        long totalProducts,
        long totalOrders
) {
}