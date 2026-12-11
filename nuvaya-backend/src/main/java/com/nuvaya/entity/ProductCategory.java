package com.nuvaya.entity;

import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;

@Entity @Table(name = "product_categories")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class ProductCategory {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false, unique = true, length = 100)
    private String name;
    @Column(nullable = false, unique = true, length = 120)
    private String slug;
    @Column(length = 500)
    private String description;
    @Column(length = 500)
    private String bannerImageUrl;
    @Column
    private Long parentCategoryId;
    @Column(length = 100)
    private String parentCategoryName;
    @Column(precision = 10, scale = 2)
    @Builder.Default
    private BigDecimal globalPrice = null;
    @Column(precision = 10, scale = 2)
    @Builder.Default
    private BigDecimal globalDiscountPrice = null;
    @Column(nullable = false) @Builder.Default
    private boolean active = true;
    @Column(nullable = false) @Builder.Default
    private int displayOrder = 0;
}
