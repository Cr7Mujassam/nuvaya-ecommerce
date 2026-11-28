package com.nuvaya.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity @Table(name = "product_colors")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class ProductColor {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "product_id", nullable = false)
    private Product product;
    @Column(nullable = false, length = 60)
    private String name;
    @Column(nullable = false, length = 20)
    private String hexCode;
    @Column(length = 80)
    private String barcode;
    @Column(nullable = false) @Builder.Default
    private boolean inStock = true;
    @Column(nullable = false) @Builder.Default
    private int displayOrder = 0;
}
