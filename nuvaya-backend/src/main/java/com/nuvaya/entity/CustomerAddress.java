package com.nuvaya.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;

@Entity @Table(name = "customer_addresses")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class CustomerAddress {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "customer_id", nullable = false)
    private Customer customer;

    @Column(nullable = false, length = 40)
    @Builder.Default
    private String label = "Home";

    @Column(nullable = false, length = 120)
    private String recipientName;

    @Column(nullable = false, length = 20)
    private String mobile;

    @Column(nullable = false, length = 500)
    private String addressLine;

    @Column(nullable = false, length = 80)
    private String city;

    @Column(nullable = false, length = 80)
    private String state;

    @Column(nullable = false, length = 12)
    private String pinCode;

    @Column(nullable = false)
    @Builder.Default
    private boolean defaultAddress = false;
}
