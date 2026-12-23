package com.hmi.second_hand.controller;

import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import com.hmi.second_hand.security.MarketplacePrincipal;
import com.hmi.second_hand.service.ProductImageStorageService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/uploads")
@RequiredArgsConstructor
public class ProductImageUploadController {

    private final ProductImageStorageService storageService;

    @PostMapping(
            value = "/product-image",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    public ResponseEntity<Map<String, String>> uploadProductImage(
            @AuthenticationPrincipal MarketplacePrincipal principal,
            @RequestParam("file") MultipartFile file) {

        String fileName = storageService.storeProductImage(principal.getId(), file);
        String url = ServletUriComponentsBuilder
                .fromCurrentContextPath()
                .path("/uploads/")
                .path(fileName)
                .toUriString();

        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("url", url));
    }
    
    
    @PostMapping(
            value = "/product-video",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    public ResponseEntity<Map<String, String>> uploadProductVideo(
            @AuthenticationPrincipal MarketplacePrincipal principal,
            @RequestParam("file") MultipartFile file) {

        String fileName = storageService.storeProductVideo(principal.getId(), file);
        String url = ServletUriComponentsBuilder
                .fromCurrentContextPath()
                .path("/uploads/")
                .path(fileName)
                .toUriString();

        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("url", url));
    }
}