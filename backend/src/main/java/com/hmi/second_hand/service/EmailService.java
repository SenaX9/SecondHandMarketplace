package com.hmi.second_hand.service;

public interface EmailService {

    void sendVerificationCode(String email, String otp);
}
