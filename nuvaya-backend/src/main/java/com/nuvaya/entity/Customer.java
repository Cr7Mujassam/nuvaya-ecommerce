package com.nuvaya.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity @Table(name = "customers")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Customer {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 120)
    private String googleSub;

    @Column(nullable = false, unique = true, length = 160)
    private String email;

    @Column(nullable = false, length = 140)
    private String fullName;

    @Column(length = 25)
    private String mobile;

    @Column(length = 600)
    private String avatarUrl;

    @Column(length = 255)
    private String passwordHash;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "customer_wishlist_items", joinColumns = @JoinColumn(name = "customer_id"))
    @Column(name = "product_id")
    @Builder.Default
    private List<Long> wishlistProductIds = new ArrayList<>();

    @OneToMany(mappedBy = "customer", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.EAGER)
    @OrderBy("defaultAddress DESC, id DESC")
    @Builder.Default
    private List<CustomerAddress> addresses = new ArrayList<>();

    private LocalDateTime createdAt;
    private LocalDateTime lastLoginAt;

    @PrePersist
    void onCreate() {
        this.createdAt = LocalDateTime.now();
        this.lastLoginAt = LocalDateTime.now();
    }
}
