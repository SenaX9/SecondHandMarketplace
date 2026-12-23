package com.hmi.second_hand.controller;

import java.math.BigDecimal;
import java.util.List;

import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import com.hmi.second_hand.dto.AdminPayoutResponse;
import com.hmi.second_hand.dto.MarkPayoutPaidRequest;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.security.core.annotation.AuthenticationPrincipal;

import com.hmi.second_hand.dto.TransactionResponse;
import com.hmi.second_hand.enums.TransactionType;
import com.hmi.second_hand.service.TransactionService;
import com.hmi.second_hand.security.MarketplacePrincipal;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/transactions")
@RequiredArgsConstructor
public class TransactionController {

    private final TransactionService transactionService;

    @GetMapping("/mine")
    public List<TransactionResponse> getMyHistory(@AuthenticationPrincipal MarketplacePrincipal principal) {
        return transactionService.getUserHistory(principal.getId());
    }

    @GetMapping("/admin")
    public List<TransactionResponse> getAdminHistory(@AuthenticationPrincipal MarketplacePrincipal principal,
            @RequestParam(required = false) TransactionType type) {
        return transactionService.getAdminHistory(principal.getId(), type);
    }

    @GetMapping("/admin/fee-revenue")
    public BigDecimal getFeeRevenue(@AuthenticationPrincipal MarketplacePrincipal principal) {
        return transactionService.getFeeRevenue(principal.getId());
    }
    
    @GetMapping("/admin/payouts/pending")
    public List<AdminPayoutResponse> getPendingPayouts(
            @AuthenticationPrincipal MarketplacePrincipal principal) {
        return transactionService.getPendingPayouts(principal.getId());
    }

    @PostMapping("/admin/payouts/{transactionId}/mark-paid")
    public AdminPayoutResponse markPayoutPaid(
            @AuthenticationPrincipal MarketplacePrincipal principal,
            @PathVariable Long transactionId) {
        return transactionService.markPayoutPaid(
                principal.getId(),
                transactionId);
    }
    
}
