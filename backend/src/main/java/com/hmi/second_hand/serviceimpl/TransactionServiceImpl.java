package com.hmi.second_hand.serviceimpl;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.hmi.second_hand.dto.AdminPayoutResponse;
import com.hmi.second_hand.dto.TransactionResponse;
import com.hmi.second_hand.entity.BuyerTransaction;
import com.hmi.second_hand.entity.Order;
import com.hmi.second_hand.entity.SellerTransaction;
import com.hmi.second_hand.entity.User;
import com.hmi.second_hand.enums.PayoutStatus;
import com.hmi.second_hand.enums.TransactionType;
import com.hmi.second_hand.repository.BuyerTransactionRepository;
import com.hmi.second_hand.repository.SellerTransactionRepository;
import com.hmi.second_hand.service.MarketplaceAccessService;
import com.hmi.second_hand.service.TransactionService;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class TransactionServiceImpl implements TransactionService {

    private final BuyerTransactionRepository buyerTransactionRepository;
    private final SellerTransactionRepository sellerTransactionRepository;
    private final MarketplaceAccessService accessService;

    @Override
    @Transactional
    public void recordPurchase(Order order) {
        buyerTransactionRepository.save(BuyerTransaction.builder()
                .user(order.getBuyer())
                .order(order)
                .amount(order.getTotalAmount())
                .type(TransactionType.PURCHASE)
                .payment(order.getPaymentMethod())
                .build());
    }

    @Override
    @Transactional
    public void recordPayoutAndFee(Order order) {
        BigDecimal payout = order.getTotalAmount().subtract(order.getPlatformFee());
        User seller = order.getSeller();

        sellerTransactionRepository.save(SellerTransaction.builder()
                .user(seller)
                .order(order)
                .amount(payout)
                .type(TransactionType.PAYOUT)
                .payment(order.getPaymentMethod())
                .payoutStatus(PayoutStatus.PENDING)
                .payoutMethod(seller.getPayoutMethod())
                .payoutAccountName(seller.getPayoutAccountName())
                .payoutAccountNumber(seller.getPayoutAccountNumber())
                .build());

        if (order.getPlatformFee().signum() > 0) {
            sellerTransactionRepository.save(SellerTransaction.builder()
                    .user(seller)
                    .order(order)
                    .amount(order.getPlatformFee())
                    .type(TransactionType.FEE)
                    .payment(order.getPaymentMethod())
                    .build());
        }
    }

    @Override
    @Transactional
    public void recordRefund(Order order) {
        buyerTransactionRepository.save(BuyerTransaction.builder()
                .user(order.getBuyer())
                .order(order)
                .amount(order.getTotalAmount())
                .type(TransactionType.REFUND)
                .payment(order.getPaymentMethod())
                .build());
    }

    @Override
    @Transactional(readOnly = true)
    public List<TransactionResponse> getUserHistory(Long userId) {
        accessService.requireUser(userId);
        List<TransactionResponse> history = new ArrayList<>();

        buyerTransactionRepository.findByUserIdOrderByCreatedAtDesc(userId)
                .forEach(transaction -> history.add(toResponse(transaction)));

        sellerTransactionRepository.findByUserIdOrderByCreatedAtDesc(userId)
                .forEach(transaction -> history.add(toResponse(transaction)));

        history.sort(Comparator.comparing(
                TransactionResponse::getCreatedAt,
                Comparator.nullsLast(Comparator.reverseOrder())));

        return history;
    }

    @Override
    @Transactional(readOnly = true)
    public List<TransactionResponse> getAdminHistory(
            Long adminId,
            TransactionType type) {
        accessService.requireAdmin(adminId);
        List<TransactionResponse> history = new ArrayList<>();

        List<BuyerTransaction> buyerRows = type == null
                ? buyerTransactionRepository.findAllByOrderByCreatedAtDesc()
                : buyerTransactionRepository.findByType(type);

        List<SellerTransaction> sellerRows = type == null
                ? sellerTransactionRepository.findAllByOrderByCreatedAtDesc()
                : sellerTransactionRepository.findByType(type);

        buyerRows.forEach(transaction -> history.add(toResponse(transaction)));
        sellerRows.forEach(transaction -> history.add(toResponse(transaction)));

        history.sort(Comparator.comparing(
                TransactionResponse::getCreatedAt,
                Comparator.nullsLast(Comparator.reverseOrder())));

        return history;
    }

    @Override
    @Transactional(readOnly = true)
    public List<AdminPayoutResponse> getPendingPayouts(Long adminId) {
        accessService.requireAdmin(adminId);

        return sellerTransactionRepository
                .findByTypeAndPayoutStatusOrderByCreatedAtAsc(
                        TransactionType.PAYOUT,
                        PayoutStatus.PENDING)
                .stream()
                .map(this::toAdminPayoutResponse)
                .toList();
    }

    @Override
    @Transactional
    public AdminPayoutResponse markPayoutPaid(
            Long adminId,
            Long transactionId) {
        accessService.requireAdmin(adminId);

        SellerTransaction payout = sellerTransactionRepository.findById(transactionId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Payout not found"));

        if (payout.getType() != TransactionType.PAYOUT) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "This transaction is not a seller payout");
        }

        if (payout.getPayoutStatus() != PayoutStatus.PENDING) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "This payout has already been processed");
        }

        User seller = payout.getUser();

        // Older pending payouts may not have saved the seller's payout details.
        // Use the seller's current details and save them onto this payout.
        payout.setPayoutMethod(firstNonBlank(
                payout.getPayoutMethod(),
                seller.getPayoutMethod()));
        payout.setPayoutAccountName(firstNonBlank(
                payout.getPayoutAccountName(),
                seller.getPayoutAccountName()));
        payout.setPayoutAccountNumber(firstNonBlank(
                payout.getPayoutAccountNumber(),
                seller.getPayoutAccountNumber()));

        if (isBlank(payout.getPayoutMethod())
                || isBlank(payout.getPayoutAccountName())
                || isBlank(payout.getPayoutAccountNumber())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Seller payout account details are incomplete");
        }

        BigDecimal balance = seller.getWalletBalance() == null
                ? BigDecimal.ZERO
                : seller.getWalletBalance();

        if (balance.compareTo(payout.getAmount()) < 0) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Seller wallet balance is lower than this payout");
        }

        seller.setWalletBalance(balance.subtract(payout.getAmount()));
        payout.setPayoutStatus(PayoutStatus.PAID);
        payout.setPayoutPaidAt(LocalDateTime.now());

        sellerTransactionRepository.save(payout);
        return toAdminPayoutResponse(payout);
    }

    @Override
    @Transactional(readOnly = true)
    public BigDecimal getFeeRevenue(Long adminId) {
        accessService.requireAdmin(adminId);

        return sellerTransactionRepository.findByType(TransactionType.FEE).stream()
                .map(SellerTransaction::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    private TransactionResponse toResponse(BuyerTransaction transaction) {
        return TransactionResponse.builder()
                .id(transaction.getId())
                .amount(transaction.getAmount())
                .type(transaction.getType().name())
                .createdAt(transaction.getCreatedAt())
                .build();
    }

    private TransactionResponse toResponse(SellerTransaction transaction) {
        return TransactionResponse.builder()
                .id(transaction.getId())
                .amount(transaction.getAmount())
                .type(transaction.getType().name())
                .createdAt(transaction.getCreatedAt())
                .build();
    }

    private AdminPayoutResponse toAdminPayoutResponse(
            SellerTransaction transaction) {
        User seller = transaction.getUser();

        return AdminPayoutResponse.builder()
                .transactionId(transaction.getId())
                .orderId(transaction.getOrder().getId())
                .productTitle(transaction.getOrder().getProduct().getTitle())
                .sellerName(seller.getName())
                .payoutAmount(transaction.getAmount())
                .payoutMethod(firstNonBlank(
                        transaction.getPayoutMethod(),
                        seller.getPayoutMethod()))
                .payoutAccountName(firstNonBlank(
                        transaction.getPayoutAccountName(),
                        seller.getPayoutAccountName()))
                .payoutAccountNumber(firstNonBlank(
                        transaction.getPayoutAccountNumber(),
                        seller.getPayoutAccountNumber()))
                .payoutStatus(
                        transaction.getPayoutStatus() == null
                                ? null
                                : transaction.getPayoutStatus().name())
                .payoutReference(transaction.getPayoutReference())
                .createdAt(transaction.getCreatedAt())
                .payoutPaidAt(transaction.getPayoutPaidAt())
                .build();
    }

    private String firstNonBlank(String savedValue, String currentValue) {
        return !isBlank(savedValue) ? savedValue : currentValue;
    }

    private boolean isBlank(String value) {
        return value == null || value.isBlank();
    }
}