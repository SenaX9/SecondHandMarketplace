package com.hmi.second_hand.service;

import com.hmi.second_hand.dto.AuthResponse;
import com.hmi.second_hand.dto.LoginRequest;
import com.hmi.second_hand.dto.ProfileResponse;
import com.hmi.second_hand.dto.RegistrationRequest;
import com.hmi.second_hand.dto.UpdateProfileRequest;
import com.hmi.second_hand.dto.VerifyEmailRequest;

public interface UserService {

    AuthResponse register(RegistrationRequest request);

    AuthResponse verifyEmail(VerifyEmailRequest request);

    void resendVerification(String email);

    AuthResponse login(LoginRequest request);

    ProfileResponse getProfile(Long userId);

    ProfileResponse updateProfile(Long userId, UpdateProfileRequest request);
}
