package com.hmi.second_hand.service;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.hmi.second_hand.entity.User;
import com.hmi.second_hand.enums.Role;
import com.hmi.second_hand.repository.UserRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class MarketplaceAccessService {

    private final UserRepository userRepository;

    public User requireUser(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
        if (!Boolean.TRUE.equals(user.getEnabled())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Verify your email before continuing");
        }
        return user;
    }

    public User requireAdmin(Long userId) {
        User user = requireUser(userId);
        if (user.getRole() != Role.ADMIN) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Admin access required");
        }
        return user;
    }

    public User requireApprovedSeller(Long userId) {
        User user = requireUser(userId);
        if (!Boolean.TRUE.equals(user.getIsSeller()) || !Boolean.TRUE.equals(user.getSellerApproved())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Approved seller access required");
        }
        return user;
    }
}
