package com.nuvaya.repository;

import com.nuvaya.entity.Order;
import com.nuvaya.entity.enums.OrderStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface OrderRepository extends JpaRepository<Order, Long> {
    Page<Order> findAllByOrderByCreatedAtDesc(Pageable pageable);
    Page<Order> findByStatusOrderByCreatedAtDesc(OrderStatus status, Pageable pageable);
    List<Order> findTop8ByOrderByCreatedAtDesc();
    long countByStatus(OrderStatus status);
    Optional<Order> findByOrderReferenceIgnoreCase(String orderReference);

    @org.springframework.data.jpa.repository.Query("SELECT o FROM Order o WHERE o.customerId = :customerId OR (:email IS NOT NULL AND LOWER(o.customerEmail) = LOWER(:email)) OR (:mobile IS NOT NULL AND o.customerMobile = :mobile) ORDER BY o.createdAt DESC")
    List<Order> findCustomerOrders(@org.springframework.data.repository.query.Param("customerId") Long customerId,
                                   @org.springframework.data.repository.query.Param("email") String email,
                                   @org.springframework.data.repository.query.Param("mobile") String mobile);
}
