package com.hmi.second_hand.serviceimpl;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.hmi.second_hand.dto.CategoryRequest;
import com.hmi.second_hand.entity.Category;
import com.hmi.second_hand.repository.CategoryRepository;
import com.hmi.second_hand.repository.ProductRepository;
import com.hmi.second_hand.service.CategoryService;
import com.hmi.second_hand.service.MarketplaceAccessService;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class CategoryServiceImpl implements CategoryService {

    private final CategoryRepository categoryRepository;
    private final ProductRepository productRepository;
    private final MarketplaceAccessService accessService;

    @Override
    @Transactional(readOnly = true)
    public List<Category> getAllCategories() {
        return categoryRepository.findAll();
    }

    @Override
    @Transactional
    public Category createCategory(Long adminId, CategoryRequest request) {
        // accessService.requireAdmin(adminId);
        String cleanName = request.getName().trim();
        if (categoryRepository.existsByNameIgnoreCase(cleanName)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Category name already exists");
        }

        Category category = Category.builder()
                .name(cleanName)
                .imageUrl(normalizeImageUrl(request.getImageUrl()))
                .build();

        return categoryRepository.save(category);
    }

    @Override
    @Transactional
    public Category updateCategory(Long adminId, Long categoryId, CategoryRequest request) {
        // accessService.requireAdmin(adminId);
        Category category = categoryRepository.findById(categoryId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Category not found"));

        String cleanName = request.getName().trim();
        if (categoryRepository.existsByNameIgnoreCaseAndIdNot(cleanName, categoryId)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Category name already exists");
        }

        category.setName(cleanName);
        category.setImageUrl(normalizeImageUrl(request.getImageUrl()));

        return categoryRepository.save(category);
    }

    @Override
    @Transactional
    public void deleteCategory(Long adminId, Long categoryId) {
        // accessService.requireAdmin(adminId);
        Category category = categoryRepository.findById(categoryId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Category not found"));
        categoryRepository.delete(category);
    }
    
    private String normalizeImageUrl(String imageUrl) {
        if (imageUrl == null || imageUrl.isBlank()) {
            return null;
        }
        String trimmed = imageUrl.trim();
        if (!trimmed.startsWith("http://") && !trimmed.startsWith("https://") && !trimmed.startsWith("/")) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Image URL must start with http://, https://, or /"
            );
        }
        return trimmed;
    }

    private Category findCategory(Long categoryId) {
        return categoryRepository.findById(categoryId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Category not found"));
    }
}
