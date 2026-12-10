package com.nuvaya.repository;

import com.nuvaya.entity.Customer;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface CustomerRepository extends JpaRepository<Customer, Long> {
    Optional<Customer> findByGoogleSub(String googleSub);
    Optional<Customer> findByEmailIgnoreCase(String email);
}
