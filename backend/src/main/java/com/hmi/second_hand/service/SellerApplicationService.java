package com.hmi.second_hand.service;

import java.time.LocalDateTime;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;
import java.util.Map;
import com.hmi.second_hand.dto.SellerPayoutDetailsRequest;
import com.hmi.second_hand.dto.SellerPayoutDetailsResponse;
import com.hmi.second_hand.dto.UserSummary;
import com.hmi.second_hand.entity.User;
import com.hmi.second_hand.repository.UserRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class SellerApplicationService {

    private static final String TERMS_VERSION = "v1";

    private final UserRepository userRepository;
    private final MarketplaceAccessService accessService;
    private final PrivateSellerDocumentStorageService documentStorageService;

    @Transactional
    public UserSummary apply(
            Long userId,
            String nrcNumber,
            String city,
            String township,
            String payoutMethod,
            String payoutAccountName,
            String payoutAccountNumber,
            boolean acceptedTerms,
            MultipartFile nrcImageFront,
            MultipartFile nrcImageBack) {

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "User not found"));

        if (!Boolean.TRUE.equals(user.getEnabled())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "Verify your email before applying");
        }

        if (Boolean.TRUE.equals(user.getIsSeller())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "A seller application already exists");
        }

        requireValue(nrcNumber, 50, "Enter a valid NRIC number");
        requireValue(city, 100, "Enter your city");
        requireValue(township, 100, "Enter your township");
        requireValue(payoutMethod, 50, "Choose a payout method");
        requireValue(payoutAccountName, 150, "Enter the payout account name");
        requireValue(payoutAccountNumber, 100, "Enter the payout account number");

        if (!acceptedTerms) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "You must accept the seller terms");
        }

        String frontImage = documentStorageService.store(nrcImageFront);
        String backImage = documentStorageService.store(nrcImageBack);

        user.setNrcNumber(nrcNumber.trim());
        user.setNrcImageFront(frontImage);
        user.setNrcImageBack(backImage);
        user.setCity(city.trim());
        user.setTownship(township.trim());
        user.setPayoutMethod(payoutMethod.trim());
        user.setPayoutAccountName(payoutAccountName.trim());
        user.setPayoutAccountNumber(payoutAccountNumber.trim());
        user.setSellerTermsAccepted(true);
        user.setSellerTermsAcceptedAt(LocalDateTime.now());
        user.setSellerTermsVersion(TERMS_VERSION);
        user.setIsSeller(true);
        user.setSellerApproved(false);

        userRepository.save(user);

        return toSummary(user);
    }

    @Transactional(readOnly = true)
    public SellerPayoutDetailsResponse getPayoutDetails(Long sellerId) {
        User seller = accessService.requireApprovedSeller(sellerId);

        return new SellerPayoutDetailsResponse(
                seller.getPayoutMethod(),
                seller.getPayoutAccountName(),
                seller.getPayoutAccountNumber());
    }

    @Transactional
    public SellerPayoutDetailsResponse updatePayoutDetails(
            Long sellerId,
            SellerPayoutDetailsRequest request) {
        User seller = accessService.requireApprovedSeller(sellerId);

        seller.setPayoutMethod(request.payoutMethod().trim());
        seller.setPayoutAccountName(request.payoutAccountName().trim());
        seller.setPayoutAccountNumber(request.payoutAccountNumber().trim());

        userRepository.save(seller);

        return new SellerPayoutDetailsResponse(
                seller.getPayoutMethod(),
                seller.getPayoutAccountName(),
                seller.getPayoutAccountNumber());
    }
    
    @Transactional(readOnly = true)
    public PrivateSellerDocumentStorageService.StoredDocument getNrcImage(
            Long adminId, Long sellerId, String side) {
        accessService.requireAdmin(adminId);

        User seller = userRepository.findById(sellerId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "User not found"));

        if (!Boolean.TRUE.equals(seller.getIsSeller())) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND, "Seller application not found");
        }

        String imageName;

        if ("front".equalsIgnoreCase(side)) {
            imageName = seller.getNrcImageFront();
        } else if ("back".equalsIgnoreCase(side)) {
            imageName = seller.getNrcImageBack();
        } else {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "NRIC image side must be front or back");
        }

        return documentStorageService.load(imageName);
    }

    private void requireValue(String value, int maxLength, String message) {
        if (value == null || value.isBlank() || value.trim().length() > maxLength) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
        }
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
    
    
    @Transactional(readOnly = true)
    public Map<String, Boolean> getApplicationStatus(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "User not found"));

        return Map.of(
                "applied", Boolean.TRUE.equals(user.getIsSeller()),
                "approved", Boolean.TRUE.equals(user.getSellerApproved()));
    }
    
    
}