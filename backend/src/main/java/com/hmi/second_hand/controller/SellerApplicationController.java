package com.hmi.second_hand.controller;

import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import java.util.Map;


import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import jakarta.validation.Valid;
import com.hmi.second_hand.dto.SellerPayoutDetailsRequest;
import com.hmi.second_hand.dto.SellerPayoutDetailsResponse;
import com.hmi.second_hand.dto.UserSummary;
import com.hmi.second_hand.security.MarketplacePrincipal;
import com.hmi.second_hand.service.PrivateSellerDocumentStorageService;
import com.hmi.second_hand.service.SellerApplicationService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import com.hmi.second_hand.dto.SellerPayoutDetailsRequest;
import com.hmi.second_hand.dto.SellerPayoutDetailsResponse;
import com.hmi.second_hand.entity.User;
import com.hmi.second_hand.repository.UserRepository;
import com.hmi.second_hand.service.ProfileImageStorageService;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class SellerApplicationController {

    private final SellerApplicationService applicationService;
    private final UserRepository userRepository;
    private final ProfileImageStorageService profileImageStorageService;
    
    
    @PostMapping(
            value = "/seller/apply",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<UserSummary> apply(
            @AuthenticationPrincipal MarketplacePrincipal principal,
            @RequestParam("nrcNumber") String nrcNumber,
            @RequestParam("city") String city,
            @RequestParam("township") String township,
            @RequestParam("payoutMethod") String payoutMethod,
            @RequestParam("payoutAccountName") String payoutAccountName,
            @RequestParam("payoutAccountNumber") String payoutAccountNumber,
            @RequestParam("acceptedTerms") boolean acceptedTerms,
            @RequestParam("nrcImageFront") MultipartFile nrcImageFront,
            @RequestParam("nrcImageBack") MultipartFile nrcImageBack) {

        UserSummary application = applicationService.apply(
                principal.getId(),
                nrcNumber,
                city,
                township,
                payoutMethod,
                payoutAccountName,
                payoutAccountNumber,
                acceptedTerms,
                nrcImageFront,
                nrcImageBack);

        return ResponseEntity.status(HttpStatus.CREATED).body(application);
    }

    @GetMapping("/admin/sellers/{sellerId}/nrc-image/{side}")
    public ResponseEntity<byte[]> getNrcImage(
            @AuthenticationPrincipal MarketplacePrincipal principal,
            @PathVariable("sellerId") Long sellerId,
            @PathVariable("side") String side) {

        PrivateSellerDocumentStorageService.StoredDocument document =
                applicationService.getNrcImage(principal.getId(), sellerId, side);

        return ResponseEntity.ok()
                .contentType(document.mediaType())
                .cacheControl(CacheControl.noStore())
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline")
                .body(document.bytes());
    }
    
    @GetMapping("/seller/application-status")
    public Map<String, Boolean> getApplicationStatus(
            @AuthenticationPrincipal MarketplacePrincipal principal) {
        return applicationService.getApplicationStatus(principal.getId());
    }
    
    @GetMapping("/seller/payout-details")
    public SellerPayoutDetailsResponse getPayoutDetails(
            @AuthenticationPrincipal MarketplacePrincipal principal) {
        return applicationService.getPayoutDetails(principal.getId());
    }

    @PutMapping("/seller/payout-details")
    public SellerPayoutDetailsResponse updatePayoutDetails(
            @AuthenticationPrincipal MarketplacePrincipal principal,
            @Valid @RequestBody SellerPayoutDetailsRequest request) {
        return applicationService.updatePayoutDetails(principal.getId(), request);
    }

    @PostMapping(
            value = "/users/me/profile-image",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public Map<String, String> uploadProfileImage(
            @AuthenticationPrincipal MarketplacePrincipal principal,
            @RequestParam("file") MultipartFile file) {

        String path = profileImageStorageService.store(principal.getId(), file);

        User user = userRepository.findById(principal.getId())
                .orElseThrow(() -> new org.springframework.web.server.ResponseStatusException(
                        HttpStatus.NOT_FOUND, "User not found"));

        user.setProfileImagePath(path);
        userRepository.save(user);

        String imageUrl = ServletUriComponentsBuilder.fromCurrentContextPath()
                .path("/uploads/")
                .path(path)
                .toUriString();

        return Map.of(
                "profileImagePath", path,
                "profileImageUrl", imageUrl);
    } 
    
    @GetMapping("/users/me/profile-image")
    public Map<String, String> getProfileImage(
            @AuthenticationPrincipal MarketplacePrincipal principal) {

        User user = userRepository.findById(principal.getId())
                .orElseThrow(() -> new org.springframework.web.server.ResponseStatusException(
                        HttpStatus.NOT_FOUND, "User not found"));

        String imageUrl = "";

        if (user.getProfileImagePath() != null
                && !user.getProfileImagePath().isBlank()) {
            imageUrl = ServletUriComponentsBuilder.fromCurrentContextPath()
                    .path("/uploads/")
                    .path(user.getProfileImagePath())
                    .toUriString();
        }

        return Map.of("profileImageUrl", imageUrl);
    }
    
}