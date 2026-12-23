package com.hmi.second_hand.service;

import java.util.List;

import com.hmi.second_hand.dto.UserSummary;

public interface SellerApprovalService {

    List<UserSummary> getPendingSellerApplications(Long adminId);

    UserSummary approveSeller(Long adminId, Long sellerId);
 
    
    UserSummary rejectSeller(Long adminId, Long sellerId);
}
