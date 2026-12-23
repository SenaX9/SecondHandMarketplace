package com.hmi.second_hand.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.hmi.second_hand.entity.Category;

public interface CategoryRepository extends JpaRepository<Category, Long> {

    boolean existsByNameIgnoreCase(String name);
    
    boolean existsByNameIgnoreCaseAndIdNot(String name, Long id);

    List<Category> findAllByOrderByIdAsc();
    
}
