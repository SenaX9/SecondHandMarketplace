package com.hmi.second_hand.serviceimpl;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.hmi.second_hand.dto.ProductRequest;
import com.hmi.second_hand.dto.ProductResponse;
import com.hmi.second_hand.entity.Category;
import com.hmi.second_hand.entity.Product;
import com.hmi.second_hand.entity.ProductImage;
import com.hmi.second_hand.entity.ProductVideo;
import com.hmi.second_hand.entity.User;
import com.hmi.second_hand.enums.ApprovalStatus;
import com.hmi.second_hand.enums.SaleStatus;
import com.hmi.second_hand.repository.CategoryRepository;
import com.hmi.second_hand.repository.OrderRepository;
import com.hmi.second_hand.repository.ProductImageRepository;
import com.hmi.second_hand.repository.ProductRepository;
import com.hmi.second_hand.repository.ProductVideoRepository;
import com.hmi.second_hand.service.MarketplaceAccessService;
import com.hmi.second_hand.service.ProductService;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class ProductServiceImpl implements ProductService {

    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;
    private final ProductImageRepository imageRepository;
    private final ProductVideoRepository videoRepository;
    private final OrderRepository orderRepository;
    
    private final MarketplaceAccessService accessService;

    @Value("${marketplace.commission-rate:0.05}")
    private BigDecimal commissionRate;

    @Override
    @Transactional(readOnly = true)
    public List<ProductResponse> searchCatalog(String keyword, Long categoryId, BigDecimal minPrice, BigDecimal maxPrice) {
        validatePriceRange(minPrice, maxPrice);
        String query = keyword == null || keyword.isBlank() ? null : keyword.trim();
        return productRepository.searchCatalog(ApprovalStatus.APPROVED, SaleStatus.AVAILABLE,
                query, categoryId, minPrice, maxPrice).stream().map(this::toResponse).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public ProductResponse getProduct(Long productId) {
        Product product = findProduct(productId);
        if (product.getApprovalStatus() != ApprovalStatus.APPROVED
                || product.getSaleStatus() != SaleStatus.AVAILABLE) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Product is not available");
        }
        return toResponse(product);
    }

    @Override
    @Transactional
    public ProductResponse createProduct(Long sellerId, ProductRequest request) {
        User seller = accessService.requireApprovedSeller(sellerId);
        Category category = findCategory(request.getCategoryId());
        Product product = Product.builder()
                .seller(seller)
                .category(category)
                .title(request.getTitle().trim())
                .description(request.getDescription())
                .price(request.getPrice().setScale(2, RoundingMode.HALF_UP))
                .commissionFee(request.getPrice().multiply(commissionRate).setScale(2, RoundingMode.HALF_UP))
                .condition(request.getCondition())
                .approvalStatus(ApprovalStatus.APPROVED)
                .saleStatus(SaleStatus.AVAILABLE)
                .quantity(request.getQuantity())
                .build();
        productRepository.save(product);
        saveMedia(product, request);
        return toResponse(product);
    }

    @Override
    @Transactional(readOnly = true)
    public List<ProductResponse> getSellerProducts(Long sellerId) {
        accessService.requireApprovedSeller(sellerId);
        return productRepository.findBySellerId(sellerId).stream().map(this::toResponse).toList();
    }

    @Override
    @Transactional
    public ProductResponse updateProduct(Long sellerId, Long productId, ProductRequest request) {
        User seller = accessService.requireApprovedSeller(sellerId);
        Product product = findProduct(productId);
        requireOwner(seller, product);
        if (product.getSaleStatus() != SaleStatus.AVAILABLE) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Only available listings can be edited");
        }
        product.setCategory(findCategory(request.getCategoryId()));
        product.setTitle(request.getTitle().trim());
        product.setDescription(request.getDescription());
        product.setPrice(request.getPrice().setScale(2, RoundingMode.HALF_UP));
        product.setCommissionFee(request.getPrice().multiply(commissionRate).setScale(2, RoundingMode.HALF_UP));
        product.setCondition(request.getCondition());
        product.setQuantity(request.getQuantity());
        imageRepository.deleteByProductId(productId);
        videoRepository.deleteByProductId(productId);
        saveMedia(product, request);
        return toResponse(product);
    }

    @Override
    @Transactional
    public void deleteProduct(Long sellerId, Long productId) {
        User seller = accessService.requireApprovedSeller(sellerId);
        Product product = findProduct(productId);
        requireOwner(seller, product);
        if (product.getSaleStatus() != SaleStatus.AVAILABLE || orderRepository.existsByProductId(productId)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "A reserved, sold, or ordered listing cannot be deleted");
        }
        imageRepository.deleteByProductId(productId);
        videoRepository.deleteByProductId(productId);
        productRepository.delete(product);
    }

    @Override
    @Transactional(readOnly = true)
    public List<ProductResponse> getPendingProducts(Long adminId) {
        accessService.requireAdmin(adminId);
        return productRepository.findByApprovalStatus(ApprovalStatus.PENDING).stream().map(this::toResponse).toList();
    }

    @Override
    @Transactional
    public ProductResponse moderateProduct(Long adminId, Long productId, ApprovalStatus status) {
        accessService.requireAdmin(adminId);
        if (status != ApprovalStatus.APPROVED && status != ApprovalStatus.REJECTED) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Status must be APPROVED or REJECTED");
        }
        Product product = findProduct(productId);
        if (product.getApprovalStatus() != ApprovalStatus.PENDING) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Only pending listings can be moderated");
        }
        product.setApprovalStatus(status);
        return toResponse(product);
    }

    private void saveMedia(Product product, ProductRequest request) {
        List<String> images = request.getImageUrls() == null ? List.of() : request.getImageUrls();
        for (int i = 0; i < images.size(); i++) {
            imageRepository.save(ProductImage.builder().product(product).imageUrl(images.get(i).trim())
                    .isPrimary(i == 0).build());
        }
        List<String> videos = request.getVideoUrls() == null ? List.of() : request.getVideoUrls();
        for (String url : videos) {
            videoRepository.save(ProductVideo.builder().product(product).videoUrl(url.trim()).build());
        }
    }

    private ProductResponse toResponse(Product product) {
        return new ProductResponse(product.getId(), product.getTitle(), product.getDescription(), product.getPrice(),
                product.getCondition(), product.getApprovalStatus(), product.getSaleStatus(), product.getQuantity(),
                product.getCategory().getId(), product.getCategory().getName(), product.getSeller().getId(),
                product.getSeller().getName(), product.getSeller().getEmail(),
                imageRepository.findByProductId(product.getId()).stream().map(ProductImage::getImageUrl).toList(),
                videoRepository.findByProductId(product.getId()).stream().map(ProductVideo::getVideoUrl).toList());
    }

    private Product findProduct(Long productId) {
        return productRepository.findById(productId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Product not found"));
    }

    private Category findCategory(Long categoryId) {
        return categoryRepository.findById(categoryId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Category not found"));
    }

    private void requireOwner(User seller, Product product) {
        if (!product.getSeller().getId().equals(seller.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You do not own this product");
        }
    }

    private void validatePriceRange(BigDecimal minPrice, BigDecimal maxPrice) {
        if (minPrice != null && minPrice.signum() < 0 || maxPrice != null && maxPrice.signum() < 0
                || minPrice != null && maxPrice != null && minPrice.compareTo(maxPrice) > 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid price range");
        }
    }
    
    @Override
    @Transactional(readOnly = true)
    public List<ProductResponse> getAdminProducts(Long adminId) {
        accessService.requireAdmin(adminId);
        return productRepository.findAll().stream()
                .map(this::toResponse)
                .toList();
    }
}
