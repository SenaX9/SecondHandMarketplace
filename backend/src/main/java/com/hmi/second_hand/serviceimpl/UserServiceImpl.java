package com.hmi.second_hand.serviceimpl;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Locale;

import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.hmi.second_hand.dto.AuthResponse;
import com.hmi.second_hand.dto.LoginRequest;
import com.hmi.second_hand.dto.ProfileResponse;
import com.hmi.second_hand.dto.RegistrationRequest;
import com.hmi.second_hand.dto.UpdateProfileRequest;
import com.hmi.second_hand.dto.VerifyEmailRequest;
import com.hmi.second_hand.entity.OtpVerification;
import com.hmi.second_hand.entity.User;
import com.hmi.second_hand.enums.Role;
import com.hmi.second_hand.repository.OtpVerificationRepository;
import com.hmi.second_hand.repository.UserRepository;
import com.hmi.second_hand.service.EmailService;
import com.hmi.second_hand.service.UserService;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class UserServiceImpl implements UserService {

    private static final int OTP_EXPIRATION_MINUTES = 10;
    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private final UserRepository userRepository;
    private final OtpVerificationRepository otpRepository;
    private final PasswordEncoder passwordEncoder;
    private final EmailService emailService;

    @Override
    @Transactional
    public AuthResponse register(RegistrationRequest request) {
        String email = normalizeEmail(request.getEmail());
        if (userRepository.existsByEmail(email)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Email is already registered");
        }

        User user = User.builder()
                .name(request.getName().trim())
                .email(email)
                .password(passwordEncoder.encode(request.getPassword()))
                .phone(request.getPhone())
                .role(Role.USER)
                .isSeller(Boolean.TRUE.equals(request.getIsSeller()))
                .enabled(false)
                .build();
        userRepository.save(user);
        createAndSendOtp(user);
        return new AuthResponse("Registration successful. Check your email for the verification code.",
                user.getId(), user.getEmail(), user.getName());
    }

    @Override
    @Transactional
    public AuthResponse verifyEmail(VerifyEmailRequest request) {
        String email = normalizeEmail(request.getEmail());
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Account not found"));
        if (Boolean.TRUE.equals(user.getEnabled())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Email is already verified");
        }

        OtpVerification otp = otpRepository.findFirstByEmailAndUsedFalseOrderByIdDesc(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "No active verification code"));
        if (otp.getExpiredAt().isBefore(LocalDateTime.now())) {
            otp.setUsed(true);
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Verification code has expired");
        }
        if (!otp.getOtp().equals(request.getOtp())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid verification code");
        }

        otp.setUsed(true);
        user.setEnabled(true);
        return new AuthResponse("Email verified successfully", user.getId(), user.getEmail(), user.getName());
    }

    @Override
    @Transactional
    public void resendVerification(String rawEmail) {
        String email = normalizeEmail(rawEmail);
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Account not found"));
        if (Boolean.TRUE.equals(user.getEnabled())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Email is already verified");
        }
        createAndSendOtp(user);
    }

    @Override
    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        String email = normalizeEmail(request.getEmail());
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid email or password"));
        if (!passwordEncoder.matches(request.getPassword(), user.getPassword())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid email or password");
        }
        if (!Boolean.TRUE.equals(user.getEnabled())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Verify your email before logging in");
        }
        return new AuthResponse("Login successful", user.getId(), user.getEmail(), user.getName());
    }

    @Override
    @Transactional(readOnly = true)
    public ProfileResponse getProfile(Long userId) {
        User user = findUser(userId);
        return toProfileResponse(user);
    }

    @Override
    @Transactional
    public ProfileResponse updateProfile(Long userId, UpdateProfileRequest request) {
        User user = findUser(userId);

        if (!Boolean.TRUE.equals(user.getEnabled())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Verify your email before continuing");
        }

        String name = request.getName().trim();
        if (name.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Name cannot be blank");
        }
        user.setName(name);

        String phone = request.getPhone();
        user.setPhone(phone == null || phone.isBlank() ? null : phone.trim());

        boolean changingPassword = request.getOldPassword() != null || request.getNewPassword() != null;
        if (changingPassword) {
            if (request.getOldPassword() == null || request.getOldPassword().isBlank()
                    || request.getNewPassword() == null || request.getNewPassword().isBlank()) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "Provide both the current password and a new password");
            }
            if (!passwordEncoder.matches(request.getOldPassword(), user.getPassword())) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Current password is incorrect");
            }
            user.setPassword(passwordEncoder.encode(request.getNewPassword()));
        }

        return toProfileResponse(user);
    }

    private User findUser(Long userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
    }

    private ProfileResponse toProfileResponse(User user) {
        return new ProfileResponse(user.getId(), user.getName(), user.getEmail(), user.getPhone(), user.getRole());
    }

    private void createAndSendOtp(User user) {
        otpRepository.findFirstByEmailAndUsedFalseOrderByIdDesc(user.getEmail())
                .ifPresent(previous -> previous.setUsed(true));
        String code = String.format("%06d", SECURE_RANDOM.nextInt(1_000_000));
        OtpVerification otp = OtpVerification.builder()
                .email(user.getEmail())
                .otp(code)
                .expiredAt(LocalDateTime.now().plusMinutes(OTP_EXPIRATION_MINUTES))
                .used(false)
                .user(user)
                .build();
        otpRepository.save(otp);
        emailService.sendVerificationCode(user.getEmail(), code);
    }

    private String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }
}
