package com.nuvaya.mapper;

import com.nuvaya.dto.response.OrderResponse;
import com.nuvaya.dto.response.OrderTrackingResponse;
import com.nuvaya.entity.Order;
import com.nuvaya.entity.OrderItem;
import com.nuvaya.entity.Product;
import com.nuvaya.entity.ProductColor;
import com.nuvaya.repository.ProductRepository;
import org.springframework.stereotype.Component;
import java.util.List;

@Component
public class OrderMapper {

    private final ProductRepository productRepository;

    public OrderMapper(ProductRepository productRepository) {
        this.productRepository = productRepository;
    }
    public OrderResponse toResponse(Order o) {
        return OrderResponse.builder()
                .id(o.getId())
                .orderReference(o.getOrderReference())
                .customerName(o.getCustomerName())
                .customerMobile(o.getCustomerMobile())
                .customerEmail(o.getCustomerEmail())
                .deliveryAddress(o.getDeliveryAddress())
                .city(o.getCity())
                .state(o.getState())
                .pinCode(o.getPinCode())
                .orderNotes(o.getOrderNotes())
                .trackingId(o.getTrackingId())
                .courierPartner(o.getCourierPartner())
                .paymentMethod(o.getPaymentMethod())
                .paymentStatus(o.getPaymentStatus())
                .razorpayOrderId(o.getRazorpayOrderId())
                .razorpayPaymentId(o.getRazorpayPaymentId())
                .subtotal(o.getSubtotal())
                .deliveryCharges(o.getDeliveryCharges())
                .discountAmount(o.getDiscountAmount())
                .finalAmount(o.getFinalAmount())
                .status(o.getStatus())
                .createdAt(o.getCreatedAt())
                .items(mapItems(o))
                .build();
    }

    public OrderTrackingResponse toTrackingResponse(Order o) {
        return OrderTrackingResponse.builder()
                .orderReference(o.getOrderReference())
                .customerName(o.getCustomerName())
                .city(o.getCity())
                .state(o.getState())
                .pinCode(o.getPinCode())
                .status(o.getStatus())
                .paymentMethod(o.getPaymentMethod())
                .paymentStatus(o.getPaymentStatus())
                .trackingId(o.getTrackingId())
                .courierPartner(o.getCourierPartner())
                .finalAmount(o.getFinalAmount())
                .createdAt(o.getCreatedAt())
                .items(mapItems(o))
                .build();
    }

    private String resolveSku(OrderItem i) {
        if (i.getSku() != null && !i.getSku().isBlank()) {
            return i.getSku().trim();
        }
        if (i.getProductId() == null) return "";
        return productRepository.findById(i.getProductId())
                .map(Product::getSku)
                .filter(s -> s != null && !s.isBlank())
                .map(String::trim)
                .orElse("");
    }

    private String resolveBarcode(OrderItem i) {
        if (i.getBarcode() != null && !i.getBarcode().isBlank()) {
            return i.getBarcode().trim();
        }
        String baseSku = resolveSku(i);
        if (i.getProductId() != null) {
            Product prod = productRepository.findById(i.getProductId()).orElse(null);
            if (prod != null && i.getSelectedColor() != null && !i.getSelectedColor().isBlank()) {
                String wanted = i.getSelectedColor().trim();
                for (ProductColor c : prod.getColors()) {
                    if (c.getName() != null && c.getName().trim().equalsIgnoreCase(wanted)) {
                        if (c.getBarcode() != null && !c.getBarcode().isBlank()) return c.getBarcode().trim();
                        String colorSlug = c.getName().trim().toUpperCase().replaceAll("[^A-Z0-9]+", "-").replaceAll("^-|-$", "");
                        return baseSku.isEmpty() ? colorSlug : (baseSku + "-" + colorSlug);
                    }
                }
            }
        }
        return baseSku;
    }

    private String resolveFabric(OrderItem i) {
        if (i.getFabric() != null && !i.getFabric().isBlank()) return i.getFabric().trim();
        if (i.getProductId() == null) return "";
        return productRepository.findById(i.getProductId())
                .map(Product::getFabric)
                .filter(f -> f != null && !f.isBlank())
                .map(String::trim)
                .orElse("");
    }

    private List<OrderResponse.OrderItemView> mapItems(Order o) {
        return o.getItems().stream().map(i -> OrderResponse.OrderItemView.builder()
                .productId(i.getProductId()).sku(resolveSku(i)).barcode(resolveBarcode(i)).fabric(resolveFabric(i)).productName(i.getProductName())
                .selectedColor(i.getSelectedColor()).mixedColorsSummary(i.getMixedColorsSummary())
                .selectedSize(i.getSelectedSize()).packName(i.getPackName())
                .pieceCount(i.getPieceCount()).quantity(i.getQuantity())
                .unitPrice(i.getUnitPrice()).lineTotal(i.getLineTotal()).build()).toList();
    }
}
