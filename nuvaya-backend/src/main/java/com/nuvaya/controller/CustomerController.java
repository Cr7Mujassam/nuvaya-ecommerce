package com.nuvaya.controller;

import com.nuvaya.auth.JwtService;
import com.nuvaya.entity.Customer;
import com.nuvaya.entity.CustomerAddress;
import com.nuvaya.exception.BusinessValidationException;
import com.nuvaya.exception.ResourceNotFoundException;
import com.nuvaya.mapper.OrderMapper;
import com.nuvaya.repository.CustomerRepository;
import com.nuvaya.repository.OrderRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestTemplate;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.*;

@RestController
@RequestMapping("/api/v1/customer")
@RequiredArgsConstructor
public class CustomerController {
    private final CustomerRepository customerRepository;
    private final OrderRepository orderRepository;
    private final OrderMapper orderMapper;
    private final JwtService jwtService;
    private final PasswordEncoder passwordEncoder;

    @Value("${nuvaya.google.client-id:}")
    private String googleClientId;

    @GetMapping("/auth/config")
    public ResponseEntity<?> getAuthConfig() {
        return ResponseEntity.ok(Map.of(
                "googleClientId", googleClientId != null ? googleClientId.trim() : "",
                "enabled", googleClientId != null && !googleClientId.trim().isEmpty()
        ));
    }

    @PostMapping("/auth/google")
    @Transactional
    public ResponseEntity<?> loginWithGoogle(@RequestBody Map<String, Object> body) {
        String idToken = body.get("credential") != null ? String.valueOf(body.get("credential")).trim() : "";
        if (idToken.isEmpty()) {
            throw new BusinessValidationException("Google credential token is required.");
        }

        Map<String, Object> tokenInfo;
        try {
            String url = "https://oauth2.googleapis.com/tokeninfo?id_token=" + URLEncoder.encode(idToken, StandardCharsets.UTF_8);
            @SuppressWarnings("unchecked")
            Map<String, Object> res = new RestTemplate().getForObject(url, Map.class);
            tokenInfo = res;
        } catch (Exception e) {
            throw new BusinessValidationException("Google sign-in verification failed. Please try again.");
        }

        if (tokenInfo == null || tokenInfo.get("sub") == null || tokenInfo.get("email") == null) {
            throw new BusinessValidationException("Invalid Google account response.");
        }

        String configuredAud = googleClientId != null ? googleClientId.trim() : "";
        String tokenAud = String.valueOf(tokenInfo.getOrDefault("aud", ""));
        if (!configuredAud.isEmpty() && !configuredAud.equals(tokenAud)) {
            throw new BusinessValidationException("Google client ID mismatch.");
        }

        String sub = String.valueOf(tokenInfo.get("sub"));
        String email = String.valueOf(tokenInfo.get("email")).trim().toLowerCase(Locale.ROOT);
        String name = tokenInfo.get("name") != null ? String.valueOf(tokenInfo.get("name")).trim() : email.split("@")[0];
        String picture = tokenInfo.get("picture") != null ? String.valueOf(tokenInfo.get("picture")).trim() : null;

        Customer customer = customerRepository.findByGoogleSub(sub)
                .or(() -> customerRepository.findByEmailIgnoreCase(email))
                .orElseGet(() -> Customer.builder()
                        .googleSub(sub)
                        .email(email)
                        .fullName(name)
                        .avatarUrl(picture)
                        .build());

        customer.setGoogleSub(sub);
        customer.setEmail(email);
        if ((customer.getFullName() == null || customer.getFullName().isBlank()) && !name.isBlank()) {
            customer.setFullName(name);
        }
        if (picture != null && !picture.isBlank()) {
            customer.setAvatarUrl(picture);
        }
        customer.setLastLoginAt(LocalDateTime.now());

        // Merge guest wishlist IDs if passed during login
        if (body.get("wishlistIds") instanceof List<?> rawIds) {
            Set<Long> merged = new LinkedHashSet<>(customer.getWishlistProductIds());
            for (Object item : rawIds) {
                if (item != null) {
                    try { merged.add(Long.parseLong(String.valueOf(item))); } catch (NumberFormatException ignored) {}
                }
            }
            customer.setWishlistProductIds(new ArrayList<>(merged));
        }

        Customer saved = customerRepository.save(customer);
        String jwt = jwtService.generateToken("customer:" + saved.getId(), "CUSTOMER");
        return ResponseEntity.ok(Map.of(
                "token", jwt,
                "customer", toCustomerMap(saved)
        ));
    }

    @GetMapping("/me")
    @Transactional(readOnly = true)
    public ResponseEntity<?> getProfile(Authentication auth) {
        Customer c = requireCustomer(auth);
        return ResponseEntity.ok(toCustomerMap(c));
    }

    @PutMapping("/me")
    @Transactional
    public ResponseEntity<?> updateProfile(Authentication auth, @RequestBody Map<String, Object> body) {
        Customer c = requireCustomer(auth);
        if (body.get("fullName") != null && !String.valueOf(body.get("fullName")).trim().isEmpty()) {
            c.setFullName(String.valueOf(body.get("fullName")).trim());
        }
        if (body.containsKey("mobile")) {
            String mob = body.get("mobile") != null ? String.valueOf(body.get("mobile")).trim() : "";
            c.setMobile(mob.isEmpty() ? null : mob);
        }
        return ResponseEntity.ok(toCustomerMap(customerRepository.save(c)));
    }

    @GetMapping("/orders")
    @Transactional(readOnly = true)
    public ResponseEntity<?> getMyOrders(Authentication auth) {
        Customer c = requireCustomer(auth);
        String mobile = (c.getMobile() != null && !c.getMobile().isBlank())
                ? c.getMobile().trim()
                : c.getAddresses().stream().map(CustomerAddress::getMobile).filter(m -> m != null && !m.isBlank()).findFirst().orElse(null);
        var list = orderRepository.findCustomerOrders(c.getId(), c.getEmail(), mobile)
                .stream().map(orderMapper::toResponse).toList();
        return ResponseEntity.ok(list);
    }

    @PostMapping("/addresses")
    @Transactional
    public ResponseEntity<?> addAddress(Authentication auth, @RequestBody Map<String, Object> body) {
        Customer c = requireCustomer(auth);
        boolean makeDefault = Boolean.TRUE.equals(body.get("defaultAddress")) || c.getAddresses().isEmpty();
        if (makeDefault) {
            c.getAddresses().forEach(a -> a.setDefaultAddress(false));
        }
        CustomerAddress addr = CustomerAddress.builder()
                .customer(c)
                .label(strOrDefault(body.get("label"), "Home"))
                .recipientName(requiredStr(body.get("recipientName"), "Recipient name is required"))
                .mobile(requiredStr(body.get("mobile"), "Mobile number is required"))
                .addressLine(requiredStr(body.get("addressLine"), "Delivery address is required"))
                .city(requiredStr(body.get("city"), "City is required"))
                .state(requiredStr(body.get("state"), "State is required"))
                .pinCode(requiredStr(body.get("pinCode"), "PIN code is required"))
                .defaultAddress(makeDefault)
                .build();
        c.getAddresses().add(addr);
        Customer saved = customerRepository.save(c);
        return ResponseEntity.ok(toCustomerMap(saved));
    }

    @PutMapping("/addresses/{addressId}")
    @Transactional
    public ResponseEntity<?> updateAddress(Authentication auth, @PathVariable Long addressId, @RequestBody Map<String, Object> body) {
        Customer c = requireCustomer(auth);
        CustomerAddress addr = c.getAddresses().stream()
                .filter(a -> a.getId().equals(addressId))
                .findFirst().orElseThrow(() -> new ResourceNotFoundException("Address not found"));

        if (body.get("label") != null) addr.setLabel(strOrDefault(body.get("label"), "Home"));
        if (body.get("recipientName") != null) addr.setRecipientName(requiredStr(body.get("recipientName"), "Recipient name is required"));
        if (body.get("mobile") != null) addr.setMobile(requiredStr(body.get("mobile"), "Mobile number is required"));
        if (body.get("addressLine") != null) addr.setAddressLine(requiredStr(body.get("addressLine"), "Delivery address is required"));
        if (body.get("city") != null) addr.setCity(requiredStr(body.get("city"), "City is required"));
        if (body.get("state") != null) addr.setState(requiredStr(body.get("state"), "State is required"));
        if (body.get("pinCode") != null) addr.setPinCode(requiredStr(body.get("pinCode"), "PIN code is required"));

        if (Boolean.TRUE.equals(body.get("defaultAddress"))) {
            c.getAddresses().forEach(a -> a.setDefaultAddress(false));
            addr.setDefaultAddress(true);
        }
        return ResponseEntity.ok(toCustomerMap(customerRepository.save(c)));
    }

    @DeleteMapping("/addresses/{addressId}")
    @Transactional
    public ResponseEntity<?> deleteAddress(Authentication auth, @PathVariable Long addressId) {
        Customer c = requireCustomer(auth);
        boolean removed = c.getAddresses().removeIf(a -> a.getId().equals(addressId));
        if (!removed) throw new ResourceNotFoundException("Address not found");
        if (!c.getAddresses().isEmpty() && c.getAddresses().stream().noneMatch(CustomerAddress::isDefaultAddress)) {
            c.getAddresses().get(0).setDefaultAddress(true);
        }
        return ResponseEntity.ok(toCustomerMap(customerRepository.save(c)));
    }

    @PostMapping("/wishlist/toggle/{productId}")
    @Transactional
    public ResponseEntity<?> toggleWishlist(Authentication auth, @PathVariable Long productId) {
        Customer c = requireCustomer(auth);
        List<Long> ids = new ArrayList<>(c.getWishlistProductIds());
        if (ids.contains(productId)) {
            ids.remove(productId);
        } else {
            ids.add(0, productId);
        }
        c.setWishlistProductIds(ids);
        customerRepository.save(c);
        return ResponseEntity.ok(Map.of("wishlistIds", ids));
    }

    @PostMapping("/wishlist/sync")
    @Transactional
    public ResponseEntity<?> syncWishlist(Authentication auth, @RequestBody Map<String, Object> body) {
        Customer c = requireCustomer(auth);
        Set<Long> merged = new LinkedHashSet<>(c.getWishlistProductIds());
        if (body.get("wishlistIds") instanceof List<?> rawIds) {
            for (Object item : rawIds) {
                if (item != null) {
                    try { merged.add(Long.parseLong(String.valueOf(item))); } catch (NumberFormatException ignored) {}
                }
            }
        }
        List<Long> finalList = new ArrayList<>(merged);
        c.setWishlistProductIds(finalList);
        customerRepository.save(c);
        return ResponseEntity.ok(Map.of("wishlistIds", finalList));
    }

    private Customer requireCustomer(Authentication auth) {
        if (auth == null || !(auth.getPrincipal() instanceof String principal) || !principal.startsWith("customer:")) {
            throw new BusinessValidationException("Customer sign-in required.");
        }
        Long id = Long.parseLong(principal.substring("customer:".length()));
        return customerRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Customer not found"));
    }

    private Map<String, Object> toCustomerMap(Customer c) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", c.getId());
        m.put("email", c.getEmail());
        m.put("fullName", c.getFullName());
        m.put("mobile", c.getMobile() != null ? c.getMobile() : "");
        m.put("avatarUrl", c.getAvatarUrl() != null ? c.getAvatarUrl() : "");
        m.put("hasPassword", c.getPasswordHash() != null && !c.getPasswordHash().isBlank());
        m.put("wishlistProductIds", c.getWishlistProductIds() != null ? c.getWishlistProductIds() : List.of());
        m.put("addresses", c.getAddresses() != null ? c.getAddresses() : List.of());
        return m;
    }

    private String requiredStr(Object val, String err) {
        String s = val != null ? String.valueOf(val).trim() : "";
        if (s.isEmpty()) throw new BusinessValidationException(err);
        return s;
    }

    private String strOrDefault(Object val, String def) {
        String s = val != null ? String.valueOf(val).trim() : "";
        return s.isEmpty() ? def : s;
    }

    private Map<String, Object> verifyGoogleIdToken(String idToken) {
        if (idToken == null || idToken.trim().isEmpty()) {
            throw new BusinessValidationException("Google credential token is required.");
        }
        Map<String, Object> tokenInfo;
        try {
            String url = "https://oauth2.googleapis.com/tokeninfo?id_token=" + URLEncoder.encode(idToken.trim(), StandardCharsets.UTF_8);
            @SuppressWarnings("unchecked")
            Map<String, Object> res = new RestTemplate().getForObject(url, Map.class);
            tokenInfo = res;
        } catch (Exception e) {
            throw new BusinessValidationException("Google verification failed. Please try again.");
        }
        if (tokenInfo == null || tokenInfo.get("sub") == null || tokenInfo.get("email") == null) {
            throw new BusinessValidationException("Invalid Google account response.");
        }
        String configuredAud = googleClientId != null ? googleClientId.trim() : "";
        String tokenAud = String.valueOf(tokenInfo.getOrDefault("aud", ""));
        if (!configuredAud.isEmpty() && !configuredAud.equals(tokenAud)) {
            throw new BusinessValidationException("Google client ID mismatch.");
        }
        return tokenInfo;
    }

    @PostMapping("/auth/login")
    @Transactional
    public ResponseEntity<?> loginWithPassword(@RequestBody Map<String, Object> body) {
        String email = body.get("email") != null ? String.valueOf(body.get("email")).trim().toLowerCase(Locale.ROOT) : "";
        String password = body.get("password") != null ? String.valueOf(body.get("password")) : "";
        if (email.isEmpty() || password.isEmpty()) {
            throw new BusinessValidationException("Email and password are required.");
        }
        Customer customer = customerRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new BusinessValidationException("No account found with this email. Please sign in with Google first."));
        if (customer.getPasswordHash() == null || customer.getPasswordHash().isBlank()) {
            throw new BusinessValidationException("Password not set yet. Please sign in with Google once to create your password.");
        }
        if (!passwordEncoder.matches(password, customer.getPasswordHash())) {
            throw new BusinessValidationException("Incorrect password. Try again or use Forgot Password via Google.");
        }
        if (body.get("wishlistIds") instanceof List<?> rawIds) {
            Set<Long> merged = new LinkedHashSet<>(customer.getWishlistProductIds());
            for (Object item : rawIds) {
                if (item != null) {
                    try { merged.add(Long.parseLong(String.valueOf(item))); } catch (NumberFormatException ignored) {}
                }
            }
            customer.setWishlistProductIds(new ArrayList<>(merged));
        }
        customer.setLastLoginAt(LocalDateTime.now());
        Customer saved = customerRepository.save(customer);
        String jwt = jwtService.generateToken("customer:" + saved.getId(), "CUSTOMER");
        return ResponseEntity.ok(Map.of("token", jwt, "customer", toCustomerMap(saved)));
    }

    @PostMapping("/auth/set-password")
    @Transactional
    public ResponseEntity<?> setPassword(Authentication auth, @RequestBody Map<String, Object> body) {
        Customer c = requireCustomer(auth);
        String newPassword = body.get("newPassword") != null ? String.valueOf(body.get("newPassword")).trim() : "";
        if (newPassword.length() < 6) {
            throw new BusinessValidationException("Password must be at least 6 characters.");
        }
        if (body.get("fullName") != null && !String.valueOf(body.get("fullName")).trim().isEmpty()) {
            c.setFullName(String.valueOf(body.get("fullName")).trim());
        }
        c.setPasswordHash(passwordEncoder.encode(newPassword));
        Customer saved = customerRepository.save(c);
        return ResponseEntity.ok(toCustomerMap(saved));
    }

    @PostMapping("/auth/reset-password-google")
    @Transactional
    public ResponseEntity<?> resetPasswordWithGoogle(@RequestBody Map<String, Object> body) {
        String credential = body.get("credential") != null ? String.valueOf(body.get("credential")).trim() : "";
        String newPassword = body.get("newPassword") != null ? String.valueOf(body.get("newPassword")).trim() : "";
        if (newPassword.length() < 6) {
            throw new BusinessValidationException("New password must be at least 6 characters.");
        }
        Map<String, Object> tokenInfo = verifyGoogleIdToken(credential);
        String sub = String.valueOf(tokenInfo.get("sub"));
        String email = String.valueOf(tokenInfo.get("email")).trim().toLowerCase(Locale.ROOT);
        Customer customer = customerRepository.findByGoogleSub(sub)
                .or(() -> customerRepository.findByEmailIgnoreCase(email))
                .orElseThrow(() -> new BusinessValidationException("No account found for this Google email. Please sign in with Google first."));
        customer.setPasswordHash(passwordEncoder.encode(newPassword));
        customer.setLastLoginAt(LocalDateTime.now());
        Customer saved = customerRepository.save(customer);
        String jwt = jwtService.generateToken("customer:" + saved.getId(), "CUSTOMER");
        return ResponseEntity.ok(Map.of("token", jwt, "customer", toCustomerMap(saved)));
    }
}
