package com.hmi.second_hand.service;

import java.util.List;

import com.hmi.second_hand.dto.CategoryRequest;
import com.hmi.second_hand.entity.Category;

public interface CategoryService {

    List<Category> getAllCategories();

    Category createCategory(Long adminId, CategoryRequest request);

    Category updateCategory(Long adminId, Long categoryId, CategoryRequest request);

    void deleteCategory(Long adminId, Long categoryId);
}
