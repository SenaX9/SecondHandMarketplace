package com.hmi.second_hand.controller;

import java.math.BigDecimal;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.hmi.second_hand.dto.ProductRequest;
import com.hmi.second_hand.dto.ProductResponse;
import com.hmi.second_hand.enums.ApprovalStatus;
import com.hmi.second_hand.service.ProductService;
import com.hmi.second_hand.security.MarketplacePrincipal;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/products")
@RequiredArgsConstructor
public class ProductController {

    private final ProductService productService;

    @GetMapping
    public List<ProductResponse> searchCatalog(@RequestParam(required = false) String keyword,
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) BigDecimal minPrice,
            @RequestParam(required = false) BigDecimal maxPrice) {
        return productService.searchCatalog(keyword, categoryId, minPrice, maxPrice);
    }

    @GetMapping("/{productId}")
    public ProductResponse getProduct(@PathVariable Long productId) {
        return productService.getProduct(productId);
    }

    @PostMapping
    public ResponseEntity<ProductResponse> createProduct(@AuthenticationPrincipal MarketplacePrincipal principal,
            @Valid @RequestBody ProductRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(productService.createProduct(principal.getId(), request));
    }

    @GetMapping("/admin/all")
    public List<ProductResponse> getAdminProducts(
            @AuthenticationPrincipal MarketplacePrincipal principal) {
        return productService.getAdminProducts(principal.getId());
    }
    
    @GetMapping("/seller/mine")
    public List<ProductResponse> getSellerProducts(@AuthenticationPrincipal MarketplacePrincipal principal) {
        return productService.getSellerProducts(principal.getId());
    }

    @PutMapping("/{productId}")
    public ProductResponse updateProduct(@AuthenticationPrincipal MarketplacePrincipal principal,
            @PathVariable Long productId, @Valid @RequestBody ProductRequest request) {
        return productService.updateProduct(principal.getId(), productId, request);
    }

    @DeleteMapping("/{productId}")
    public ResponseEntity<Void> deleteProduct(@AuthenticationPrincipal MarketplacePrincipal principal,
            @PathVariable Long productId) {
        productService.deleteProduct(principal.getId(), productId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/admin/pending")
    public List<ProductResponse> getPendingProducts(@AuthenticationPrincipal MarketplacePrincipal principal) {
        return productService.getPendingProducts(principal.getId());
    }

    @PutMapping("/admin/{productId}/approval")
    public ProductResponse moderateProduct(@AuthenticationPrincipal MarketplacePrincipal principal,
            @PathVariable Long productId, @RequestParam ApprovalStatus status) {
        return productService.moderateProduct(principal.getId(), productId, status);
    }
}
