package com.hmi.second_hand.serviceimpl;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.hmi.second_hand.dto.UserSummary;
import com.hmi.second_hand.entity.User;
import com.hmi.second_hand.repository.UserRepository;
import com.hmi.second_hand.service.MarketplaceAccessService;
import com.hmi.second_hand.service.PrivateSellerDocumentStorageService;
import com.hmi.second_hand.service.SellerApprovalService;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class SellerApprovalServiceImpl implements SellerApprovalService {

    private final UserRepository userRepository;
    private final MarketplaceAccessService accessService;
    private final PrivateSellerDocumentStorageService documentStorageService;

    @Override
    @Transactional(readOnly = true)
    public List<UserSummary> getPendingSellerApplications(Long adminId) {
        accessService.requireAdmin(adminId);

        return userRepository
                .findByIsSellerTrueAndSellerApprovedFalseAndEnabledTrue()
                .stream()
                .map(this::toSummary)
                .toList();
    }

    @Override
    @Transactional
    public UserSummary approveSeller(Long adminId, Long sellerId) {
        accessService.requireAdmin(adminId);

        User seller = userRepository.findById(sellerId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "User not found"));

        if (!Boolean.TRUE.equals(seller.getIsSeller())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "This user did not apply to be a seller");
        }

        seller.setSellerApproved(true);
        return toSummary(seller);
    }

    @Override
    @Transactional
    public UserSummary rejectSeller(Long adminId, Long sellerId) {
        accessService.requireAdmin(adminId);

        User seller = userRepository.findById(sellerId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "User not found"));

        if (!Boolean.TRUE.equals(seller.getIsSeller())
                || Boolean.TRUE.equals(seller.getSellerApproved())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "This user does not have a pending seller application");
        }

        documentStorageService.delete(seller.getNrcImageFront());
        documentStorageService.delete(seller.getNrcImageBack());

        seller.setIsSeller(false);
        seller.setSellerApproved(false);
        seller.setNrcNumber(null);
        seller.setNrcImageFront(null);
        seller.setNrcImageBack(null);
        seller.setCity(null);
        seller.setTownship(null);
        seller.setPayoutMethod(null);
        seller.setPayoutAccountName(null);
        seller.setPayoutAccountNumber(null);
        seller.setSellerTermsAccepted(false);
        seller.setSellerTermsAcceptedAt(null);
        seller.setSellerTermsVersion(null);

        userRepository.save(seller);
        return toSummary(seller);
    }

    private UserSummary toSummary(User user) {
        return new UserSummary(
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getPhone(),
                user.getNrcNumber(),
                user.getCity(),
                user.getTownship(),
                user.getPayoutMethod(),
                user.getPayoutAccountName(),
                user.getPayoutAccountNumber(),
                user.getSellerTermsAcceptedAt(),
                Boolean.TRUE.equals(user.getSellerApproved()),
                user.getRole());
    }
}