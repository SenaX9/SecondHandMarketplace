package com.hmi.second_hand.repository;

import java.math.BigDecimal;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import jakarta.persistence.LockModeType;

import com.hmi.second_hand.entity.Product;
import com.hmi.second_hand.enums.ApprovalStatus;
import com.hmi.second_hand.enums.SaleStatus;

public interface ProductRepository extends JpaRepository<Product, Long> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from Product p where p.id = :productId")
    java.util.Optional<Product> findByIdForUpdate(@Param("productId") Long productId);

    @Query("select distinct p from Product p left join p.category c where p.approvalStatus = :approval "
            + "and p.saleStatus = :sale and (:categoryId is null or c.id = :categoryId) "
            + "and (:minPrice is null or p.price >= :minPrice) and (:maxPrice is null or p.price <= :maxPrice) "
            + "and (:keyword is null or lower(p.title) like lower(concat('%', :keyword, '%')) "
            + "or lower(p.description) like lower(concat('%', :keyword, '%')))")
    List<Product> searchCatalog(@Param("approval") ApprovalStatus approval,
            @Param("sale") SaleStatus sale, @Param("keyword") String keyword,
            @Param("categoryId") Long categoryId, @Param("minPrice") BigDecimal minPrice,
            @Param("maxPrice") BigDecimal maxPrice);

    List<Product> findByApprovalStatus(ApprovalStatus approvalStatus);

    List<Product> findBySellerId(Long sellerId);

    boolean existsByCategoryId(Long categoryId);
    
    long countByApprovalStatus(ApprovalStatus approvalStatus);
}
