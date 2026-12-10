package com.nuvaya.controller;

import com.nuvaya.dto.request.ProductRequest;
import com.nuvaya.dto.response.ProductResponse;
import com.nuvaya.entity.ProductCategory;
import com.nuvaya.entity.ProductColor;
import com.nuvaya.entity.enums.OrderStatus;
import com.nuvaya.entity.enums.ProductStatus;
import com.nuvaya.repository.*;
import com.nuvaya.service.OrderService;
import com.nuvaya.service.ProductService;
import com.nuvaya.service.storage.ImageStorageService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/admin")
@RequiredArgsConstructor
public class AdminProductController {
    private final ProductService productService;
    private final ProductRepository productRepository;
    private final OrderRepository orderRepository;
    private final OrderService orderService;
    private final ProductCategoryRepository categoryRepository;
    private final ImageStorageService storageService;
    private final ProductColorRepository productColorRepository;
    private final CustomerRepository customerRepository;

    @GetMapping("/dashboard")
    public ResponseEntity<Object> dashboard() {
        return ResponseEntity.ok(Map.of(
                "totalCustomers", customerRepository.count(),
                "totalProducts", productRepository.count(),
                "activeProducts", productRepository.countByStatus(ProductStatus.ACTIVE),
                "outOfStockProducts", productRepository.countByStockQuantityLessThanEqual(0),
                "totalOrders", orderRepository.count(),
                "pendingOrders", orderRepository.countByStatus(OrderStatus.PENDING),
                "recentOrders", orderService.getRecentOrders(),
                "recentProducts", productService.getAllAdminProducts(0, 5).getContent()
        ));
    }

    
    @GetMapping("/customers")
    public ResponseEntity<?> listCustomers() {
        var customers = customerRepository.findAll(org.springframework.data.domain.Sort.by(org.springframework.data.domain.Sort.Direction.DESC, "createdAt"))
                .stream()
                .map(c -> Map.of(
                        "id", c.getId(),
                        "fullName", c.getFullName() != null ? c.getFullName() : "",
                        "email", c.getEmail() != null ? c.getEmail() : "",
                        "mobile", c.getMobile() != null ? c.getMobile() : "",
                        "hasPassword", c.getPasswordHash() != null && !c.getPasswordHash().isBlank(),
                        "savedAddressesCount", c.getAddresses() != null ? c.getAddresses().size() : 0,
                        "wishlistCount", c.getWishlistProductIds() != null ? c.getWishlistProductIds().size() : 0,
                        "createdAt", c.getCreatedAt() != null ? c.getCreatedAt().toString() : "",
                        "lastLoginAt", c.getLastLoginAt() != null ? c.getLastLoginAt().toString() : ""
                ))
                .toList();
        return ResponseEntity.ok(customers);
    }

    @GetMapping("/products")
    public ResponseEntity<Page<ProductResponse>> listAll(@RequestParam(defaultValue = "0") int page,
                                                         @RequestParam(defaultValue = "50") int size) {
        return ResponseEntity.ok(productService.getAllAdminProducts(page, size));
    }

    @PostMapping("/products")
    public ResponseEntity<ProductResponse> create(@Valid @RequestBody ProductRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(productService.createProduct(req));
    }

    @PutMapping("/products/{id}")
    public ResponseEntity<ProductResponse> update(@PathVariable Long id, @Valid @RequestBody ProductRequest req) {
        return ResponseEntity.ok(productService.updateProduct(id, req));
    }

    @PatchMapping("/products/{id}/status")
    public ResponseEntity<ProductResponse> updateStatus(@PathVariable Long id, @RequestBody Map<String, String> body) {
        var product = productRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Product not found: " + id));
        String raw = body != null ? body.get("status") : null;
        ProductStatus next = (raw != null && !raw.isBlank())
                ? ProductStatus.valueOf(raw.trim().toUpperCase())
                : (product.getStatus() == ProductStatus.ACTIVE ? ProductStatus.INACTIVE : ProductStatus.ACTIVE);
        product.setStatus(next);
        productRepository.save(product);
        return ResponseEntity.ok(productService.getAllAdminProducts(0, 200).getContent().stream()
                .filter(p -> p.getId().equals(id)).findFirst().orElse(null));
    }

    @DeleteMapping("/products/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        productService.deleteProduct(id);
        return ResponseEntity.noContent().build();
    }


    @PatchMapping("/products/colors/{colorId}/barcode")
    public ResponseEntity<Object> updateColorBarcode(@PathVariable Long colorId, @RequestBody Map<String, String> body) {
        ProductColor color = productColorRepository.findById(colorId)
                .orElseThrow(() -> new RuntimeException("Color variant not found: " + colorId));
        String raw = body != null ? body.get("barcode") : null;
        String clean = raw == null ? "" : raw.trim().toUpperCase();
        if (clean.isEmpty()) {
            String sku = color.getProduct() != null && color.getProduct().getSku() != null ? color.getProduct().getSku().trim() : "NUV";
            String slug = color.getName() != null ? color.getName().trim().toUpperCase().replaceAll("[^A-Z0-9]+", "-").replaceAll("^-|-$", "") : "STD";
            clean = sku + "-" + slug;
        }
        color.setBarcode(clean);
        productColorRepository.save(color);
        return ResponseEntity.ok(Map.of("id", color.getId(), "name", color.getName(), "barcode", color.getBarcode()));
    }

    @PostMapping("/uploads/image")
    public ResponseEntity<Object> uploadImage(@RequestParam("file") MultipartFile file) {
        String url = storageService.store(file, "products");
        return ResponseEntity.ok(Map.of("imageUrl", url));
    }
}
