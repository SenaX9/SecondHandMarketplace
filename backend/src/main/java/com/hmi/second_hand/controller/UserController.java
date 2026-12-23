package com.hmi.second_hand.controller;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.hmi.second_hand.dto.ProfileResponse;
import com.hmi.second_hand.dto.UpdateProfileRequest;
import com.hmi.second_hand.security.MarketplacePrincipal;
import com.hmi.second_hand.service.UserService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;

    @GetMapping("/me")
    public ProfileResponse getProfile(@AuthenticationPrincipal MarketplacePrincipal principal) {
        return userService.getProfile(principal.getId());
    }

    @PutMapping("/me")
    public ProfileResponse updateProfile(@AuthenticationPrincipal MarketplacePrincipal principal,
            @Valid @RequestBody UpdateProfileRequest request) {
        return userService.updateProfile(principal.getId(), request);
    }
}
