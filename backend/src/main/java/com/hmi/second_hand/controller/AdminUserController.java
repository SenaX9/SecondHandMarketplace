package com.hmi.second_hand.controller;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.security.core.annotation.AuthenticationPrincipal;

import com.hmi.second_hand.dto.UserSummary;
import com.hmi.second_hand.service.SellerApprovalService;
import com.hmi.second_hand.security.MarketplacePrincipal;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/admin/sellers")
@RequiredArgsConstructor
public class AdminUserController {

    private final SellerApprovalService sellerApprovalService;

    @GetMapping("/pending")
    public List<UserSummary> getPendingSellerApplications(@AuthenticationPrincipal MarketplacePrincipal principal) {
        return sellerApprovalService.getPendingSellerApplications(principal.getId());
    }

    @PostMapping("/{sellerId}/approve")
    public UserSummary approveSeller(@AuthenticationPrincipal MarketplacePrincipal principal, @PathVariable Long sellerId) {
        return sellerApprovalService.approveSeller(principal.getId(), sellerId);
    }
    
    @PostMapping("/{sellerId}/reject")
    public UserSummary rejectSeller(
            @AuthenticationPrincipal MarketplacePrincipal principal,
            @PathVariable("sellerId") Long sellerId) {
        return sellerApprovalService.rejectSeller(principal.getId(), sellerId);
    }
}
