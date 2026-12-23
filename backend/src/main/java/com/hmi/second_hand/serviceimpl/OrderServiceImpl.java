package com.hmi.second_hand.serviceimpl;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;


import org.springframework.web.multipart.MultipartFile;
import com.hmi.second_hand.service.PaymentProofStorageService;
import com.hmi.second_hand.dto.OrderResponse;
import com.hmi.second_hand.dto.PlaceOrderRequest;
import com.hmi.second_hand.entity.Order;
import com.hmi.second_hand.entity.Payment;
import com.hmi.second_hand.entity.Product;
import com.hmi.second_hand.entity.User;
import com.hmi.second_hand.enums.ApprovalStatus;
import com.hmi.second_hand.enums.OrderStatus;
import com.hmi.second_hand.enums.SaleStatus;
import com.hmi.second_hand.repository.OrderRepository;
import com.hmi.second_hand.repository.PaymentRepository;
import com.hmi.second_hand.repository.ProductRepository;
import com.hmi.second_hand.repository.UserRepository;
import com.hmi.second_hand.service.MarketplaceAccessService;
import com.hmi.second_hand.service.OrderService;
import com.hmi.second_hand.service.TransactionService;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class OrderServiceImpl implements OrderService {

    private final OrderRepository orderRepository;
    private final ProductRepository productRepository;
    private final UserRepository userRepository;
    private final PaymentRepository paymentRepository;
    private final MarketplaceAccessService accessService;
    private final TransactionService transactionService;
    private final PaymentProofStorageService paymentProofStorageService;

    @Override
    @Transactional
    public OrderResponse placeOrder(Long buyerId, Long productId, PlaceOrderRequest request) {
        User buyer = accessService.requireUser(buyerId);
        Product product = productRepository.findByIdForUpdate(productId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Product not found"));
        if (product.getSeller().getId().equals(buyerId)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "You cannot buy your own listing");
        }
        if (product.getApprovalStatus() != ApprovalStatus.APPROVED || product.getSaleStatus() != SaleStatus.AVAILABLE) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Product is not available for purchase");
        }
        if (request.getQuantity() > product.getQuantity()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Requested quantity exceeds available quantity");
        }
        Payment payment = paymentRepository.findById(request.getPaymentMethodId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Payment method not found"));
        BigDecimal quantity = BigDecimal.valueOf(request.getQuantity());
        BigDecimal total = product.getPrice().multiply(quantity).setScale(2, RoundingMode.HALF_UP);
        BigDecimal fee = product.getCommissionFee().multiply(quantity).setScale(2, RoundingMode.HALF_UP);
        Order order = Order.builder().product(product).buyer(buyer).seller(product.getSeller())
        		
                .paymentMethod(payment)
                .quantity(request.getQuantity())
                .totalAmount(total).platformFee(fee)
                .recipientName(request.getRecipientName())
                .recipientPhone(request.getRecipientPhone())
                .paymentMethodName(payment.getName())
                .paymentAccountName(payment.getAccountName())
                .paymentAccountNumber(payment.getAccountNumber())
                .shippingCity(request.getShippingCity())
                .shippingTownship(request.getShippingTownship())
                .shippingAddress(request.getShippingAddress())
                .deliveryNote(request.getDeliveryNote())
                .status(OrderStatus.AWAITING_PAYMENT).build();
        
        product.setSaleStatus(SaleStatus.RESERVED);
        orderRepository.save(order);
        return toBuyerResponse(order);
    }
    
    @Override
    @Transactional(readOnly = true)
    public byte[] getPaymentProofForAdmin(Long adminId, Long orderId) {
        accessService.requireAdmin(adminId);

        Order order = findOrder(orderId);
        if (order.getPaymentProof() == null || order.getPaymentProof().isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Payment proof not found");
        }

        return paymentProofStorageService.load(order.getPaymentProof()).bytes();
    }

    @Override
    @Transactional
    public OrderResponse verifyPayment(Long adminId, Long orderId) {
        accessService.requireAdmin(adminId);
        Order order = findOrder(orderId);
        requireStatus(order, OrderStatus.AWAITING_PAYMENT);
        if (order.getPaymentProof() == null || order.getPaymentProof().isBlank()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Buyer has not uploaded payment proof");
        }
        order.setStatus(OrderStatus.PAID);
        transactionService.recordPurchase(order);
        return toAdminResponse(order);
    }

    @Override
    @Transactional
    public OrderResponse shipOrder(Long sellerId, Long orderId) {
        accessService.requireApprovedSeller(sellerId);
        Order order = findOrder(orderId);
        requireSeller(sellerId, order);
        requireStatus(order, OrderStatus.PAID);
        order.setStatus(OrderStatus.SHIPPING);
        return toSellerResponse(order);
    }

    @Override
    @Transactional
    public OrderResponse confirmDelivery(Long buyerId, Long orderId) {
        accessService.requireUser(buyerId);
        Order order = findOrder(orderId);
        requireBuyer(buyerId, order);
        requireStatus(order, OrderStatus.SHIPPING);
        completeOrder(order);
        return toBuyerResponse(order);
    }

    @Override
    @Transactional
    public OrderResponse confirmDeliveryByAdmin(Long adminId, Long orderId) {
        accessService.requireAdmin(adminId);
        Order order = findOrder(orderId);
        requireStatus(order, OrderStatus.SHIPPING);
        completeOrder(order);
        return toAdminResponse(order);
    }

    @Override
    @Transactional
    public OrderResponse refundOrder(Long adminId, Long orderId) {
        accessService.requireAdmin(adminId);
        Order order = findOrder(orderId);
        if (order.getStatus() != OrderStatus.AWAITING_PAYMENT && order.getStatus() != OrderStatus.PAID
                && order.getStatus() != OrderStatus.SHIPPING) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This order cannot be refunded");
        }
        if (order.getStatus() != OrderStatus.AWAITING_PAYMENT) {
            transactionService.recordRefund(order);
        }
        order.setStatus(OrderStatus.REFUNDED);
        order.getProduct().setSaleStatus(SaleStatus.AVAILABLE);
        return toAdminResponse(order);
    }

    @Override
    @Transactional(readOnly = true)
    public List<OrderResponse> getBuyerOrders(Long buyerId) {
        accessService.requireUser(buyerId);
        return orderRepository.findByBuyerIdOrderByCreatedAtDesc(buyerId).stream().map(this::toBuyerResponse).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<OrderResponse> getSellerOrders(Long sellerId) {
        accessService.requireApprovedSeller(sellerId);
        return orderRepository.findBySellerIdOrderByCreatedAtDesc(sellerId).stream().map(this::toSellerResponse).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<OrderResponse> getAllOrders(Long adminId) {
        accessService.requireAdmin(adminId);
        return orderRepository.findAll().stream().map(order -> toResponse(order, true,false,false)).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<OrderResponse> getPaymentReviewQueue(Long adminId) {
        accessService.requireAdmin(adminId);
        return orderRepository.findByStatusOrderByCreatedAtAsc(OrderStatus.AWAITING_PAYMENT).stream()
        		.map(order -> toResponse(order, true,false,false)).toList();
    }

    private void completeOrder(Order order) {
        order.setStatus(OrderStatus.COMPLETED);
        Product product = order.getProduct();
        product.setQuantity(product.getQuantity() - order.getQuantity());
        product.setSaleStatus(product.getQuantity() == 0 ? SaleStatus.SOLD : SaleStatus.AVAILABLE);
        BigDecimal payout = order.getTotalAmount().subtract(order.getPlatformFee());
        if (payout.signum() < 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Platform fee cannot exceed order total");
        }
        User seller = order.getSeller();
        seller.setWalletBalance(seller.getWalletBalance().add(payout));
        transactionService.recordPayoutAndFee(order);
    }

    private Product findProduct(Long productId) {
        return productRepository.findById(productId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Product not found"));
    }

    private Order findOrder(Long orderId) {
        return orderRepository.findById(orderId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Order not found"));
    }

    private void requireStatus(Order order, OrderStatus expected) {
        if (order.getStatus() != expected) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Order must be " + expected);
        }
    }

    private void requireBuyer(Long buyerId, Order order) {
        if (!order.getBuyer().getId().equals(buyerId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "This order does not belong to the buyer");
        }
    }

    private void requireSeller(Long sellerId, Order order) {
        if (!order.getSeller().getId().equals(sellerId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "This order does not belong to the seller");
        }
    }

        
    
    private OrderResponse toBuyerResponse(Order order) {
        return toResponse(order, false, true, true);
    }

    private OrderResponse toSellerResponse(Order order) {
        boolean canSeeAddress =
                order.getStatus() == OrderStatus.PAID
                        || order.getStatus() == OrderStatus.SHIPPING
                        || order.getStatus() == OrderStatus.COMPLETED;

        return toResponse(order, false, canSeeAddress, false);
    }

    private OrderResponse toAdminResponse(Order order) {
        return toResponse(order, false, false, false);
    }

    private OrderResponse toResponse(
            Order order,
            boolean includePaymentProof,
            boolean includeShippingAddress,
            boolean includePaymentInstructions) {

        return OrderResponse.builder()
                .orderId(order.getId())
                .productTitle(order.getProduct().getTitle())
                .buyerName(order.getBuyer().getName())
                .sellerName(order.getSeller().getName())
                .totalAmount(order.getTotalAmount())
                .platformFee(order.getPlatformFee())
                .paymentProofUrl(
                        includePaymentProof && order.getPaymentProof() != null
                                ? "/orders/admin/" + order.getId() + "/payment-proof"
                                : null)
                .paymentProofSubmitted(
                        order.getPaymentProof() != null && !order.getPaymentProof().isBlank())
                .status(order.getStatus().name())
                .createdAt(order.getCreatedAt())
                .recipientName(includeShippingAddress ? order.getRecipientName() : null)
                .recipientPhone(includeShippingAddress ? order.getRecipientPhone() : null)
                .shippingCity(includeShippingAddress ? order.getShippingCity() : null)
                .shippingTownship(includeShippingAddress ? order.getShippingTownship() : null)
                .shippingAddress(includeShippingAddress ? order.getShippingAddress() : null)
                .deliveryNote(includeShippingAddress ? order.getDeliveryNote() : null)
                .paymentMethodName(includePaymentInstructions ? order.getPaymentMethodName() : null)
                .paymentAccountName(includePaymentInstructions ? order.getPaymentAccountName() : null)
                .paymentAccountNumber(includePaymentInstructions ? order.getPaymentAccountNumber() : null)
                .build();
    }

    @Override
    @Transactional
    public OrderResponse uploadPaymentProof(
            Long buyerId,
            Long orderId,
            MultipartFile file) {
        accessService.requireUser(buyerId);

        Order order = findOrder(orderId);
        requireBuyer(buyerId, order);
        requireStatus(order, OrderStatus.AWAITING_PAYMENT);

        if (order.getPaymentProof() != null && !order.getPaymentProof().isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Payment proof has already been submitted");
        }

        order.setPaymentProof(paymentProofStorageService.store(orderId, file));
        return toBuyerResponse(order);
    }
    
}
