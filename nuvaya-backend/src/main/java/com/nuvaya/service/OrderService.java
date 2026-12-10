package com.nuvaya.service;

import com.nuvaya.dto.request.OrderRequest;
import com.nuvaya.dto.response.OrderResponse;
import com.nuvaya.dto.response.OrderTrackingResponse;
import com.nuvaya.entity.*;
import com.nuvaya.entity.enums.*;
import com.nuvaya.exception.*;
import com.nuvaya.mapper.OrderMapper;
import com.nuvaya.repository.*;
import com.nuvaya.util.OrderReferenceGenerator;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;

@Service @RequiredArgsConstructor
public class OrderService {
    private static final Set<OrderStatus> CONFIRMED_OR_LATER = Set.of(
            OrderStatus.CONFIRMED,
            OrderStatus.PACKED,
            OrderStatus.SHIPPED,
            OrderStatus.DELIVERED
    );

    private final OrderRepository orderRepository;
    private final ProductRepository productRepository;
    private final StoreSettingsService storeSettingsService;
    private final OrderMapper orderMapper;
    private final OrderEmailService orderEmailService;
    private final CategoryPricingHelper pricingHelper;

    @Transactional
    public OrderResponse createOrder(OrderRequest request) {
        StoreSettings settings = storeSettingsService.getEntity();
        BigDecimal subtotal = BigDecimal.ZERO;
        BigDecimal totalDiscount = BigDecimal.ZERO;
        BigDecimal deliveryTotal = BigDecimal.ZERO;

        PaymentMethod pm = request.getPaymentMethod() != null ? request.getPaymentMethod() : PaymentMethod.WHATSAPP;
        if (pm == PaymentMethod.COD && !settings.isCodEnabled()) {
            throw new BusinessValidationException("Cash on Delivery is currently disabled.");
        }
        if (pm == PaymentMethod.ONLINE && !settings.isOnlinePaymentEnabled()) {
            throw new BusinessValidationException("Online payment is currently disabled.");
        }
        if (pm == PaymentMethod.WHATSAPP && !settings.isWhatsappCheckoutEnabled()) {
            throw new BusinessValidationException("WhatsApp checkout is currently disabled.");
        }
        PaymentStatus initialPayStatus = (pm == PaymentMethod.COD) ? PaymentStatus.COD_PENDING : PaymentStatus.PENDING;
        boolean deductStockNow = (pm == PaymentMethod.ONLINE);

        Order order = Order.builder()
                .orderReference(OrderReferenceGenerator.generate())
                .customerId(resolveAuthenticatedCustomerId())
                .customerName(request.getCustomerName().trim())
                .customerMobile(request.getCustomerMobile().trim())
                .customerEmail(request.getCustomerEmail() != null && !request.getCustomerEmail().isBlank() ? request.getCustomerEmail().trim() : null)
                .deliveryAddress(request.getDeliveryAddress().trim())
                .city(request.getCity().trim())
                .state(request.getState().trim())
                .pinCode(request.getPinCode().trim())
                .orderNotes(request.getOrderNotes())
                .paymentMethod(pm)
                .paymentStatus(initialPayStatus)
                .status(OrderStatus.PENDING)
                .items(new ArrayList<>())
                .build();

        for (OrderRequest.OrderItemRequest itemReq : request.getItems()) {
            Product product = productRepository.findById(itemReq.getProductId())
                    .orElseThrow(() -> new ResourceNotFoundException("Product not found: " + itemReq.getProductId()));
            if (product.getStatus() != ProductStatus.ACTIVE)
                throw new BusinessValidationException(product.getName() + " is currently unavailable");

            int qty = itemReq.getQuantity();
            BigDecimal origPrice;
            BigDecimal effPrice;
            String packName = "Single Piece";
            int pieceCount = 1;
            BigDecimal packShipping = BigDecimal.ZERO;
            Long resolvedPackId = null;

            if (itemReq.getPackId() != null) {
                ProductPack pack = product.getPacks().stream()
                        .filter(p -> p.getId().equals(itemReq.getPackId()) && p.isActive())
                        .findFirst().orElseThrow(() -> new BusinessValidationException("Pack unavailable"));
                if (pack.getStockQuantity() < qty)
                    throw new BusinessValidationException("Insufficient stock for " + product.getName());
                if (deductStockNow) {
                    pack.setStockQuantity(pack.getStockQuantity() - qty);
                }
                resolvedPackId = pack.getId();
                origPrice = pricingHelper.effectivePackPrice(product, pack.getPackPrice());
                BigDecimal effPackDisc = pricingHelper.effectivePackDiscountPrice(product, pack.getDiscountPrice());
                effPrice = (effPackDisc != null && effPackDisc.compareTo(BigDecimal.ZERO) > 0)
                        ? effPackDisc : origPrice;
                packName = pack.getPackName();
                pieceCount = pack.getPieceCount();
                packShipping = pack.getPackDeliveryCharge() != null ? pack.getPackDeliveryCharge() : BigDecimal.ZERO;
            } else {
                if (product.getStockQuantity() < qty)
                    throw new BusinessValidationException("Insufficient stock for " + product.getName());
                if (deductStockNow) {
                    int remaining = product.getStockQuantity() - qty;
                    product.setStockQuantity(remaining);
                    if (remaining == 0) product.setStatus(ProductStatus.OUT_OF_STOCK);
                }
                origPrice = pricingHelper.effectiveBasePrice(product);
                BigDecimal effProdDisc = pricingHelper.effectiveDiscountPrice(product);
                effPrice = (effProdDisc != null && effProdDisc.compareTo(BigDecimal.ZERO) > 0)
                        ? effProdDisc : origPrice;
            }

            BigDecimal lineOrig = origPrice.multiply(BigDecimal.valueOf(qty));
            BigDecimal lineEff = effPrice.multiply(BigDecimal.valueOf(qty));
            subtotal = subtotal.add(lineOrig);
            totalDiscount = totalDiscount.add(lineOrig.subtract(lineEff).max(BigDecimal.ZERO));

            BigDecimal fee = product.getDeliveryChargeAmount() != null ? product.getDeliveryChargeAmount() : BigDecimal.ZERO;
            deliveryTotal = deliveryTotal.add(switch (product.getDeliveryChargeType()) {
                case FREE -> BigDecimal.ZERO;
                case FIXED_PER_PRODUCT -> fee;
                case PER_PACK_OPTION -> packShipping;
                case PER_QUANTITY -> fee.multiply(BigDecimal.valueOf(qty));
            });

            String mixed = (itemReq.getMixedColors() != null && !itemReq.getMixedColors().isEmpty())
                    ? String.join(", ", itemReq.getMixedColors()) : null;

            order.getItems().add(OrderItem.builder()
                    .order(order).productId(product.getId()).sku(product.getSku())
                    .barcode(product.getColors().stream()
                            .filter(c -> itemReq.getSelectedColor() != null && c.getName().equalsIgnoreCase(itemReq.getSelectedColor().trim()))
                            .map(c -> (c.getBarcode() != null && !c.getBarcode().isBlank()) ? c.getBarcode().trim() : (product.getSku() + "-" + c.getName().trim().toUpperCase().replaceAll("[^A-Z0-9]+", "-")))
                            .findFirst()
                            .orElse(product.getSku()))
                    .fabric(product.getFabric())
                    .productName(product.getName())
                    .selectedColor(itemReq.getSelectedColor()).mixedColorsSummary(mixed)
                    .selectedSize(itemReq.getSelectedSize()).packName(packName)
                    .pieceCount(pieceCount).quantity(qty).unitPrice(effPrice).lineTotal(lineEff).build());
        }

        BigDecimal net = subtotal.subtract(totalDiscount);
        if (settings.isFreeDeliveryThresholdEnabled() && net.compareTo(settings.getFreeDeliveryThreshold()) >= 0) {
            deliveryTotal = BigDecimal.ZERO;
        }
        boolean fastDelivery = "EXPRESS".equalsIgnoreCase(request.getDeliveryType()) || "FAST".equalsIgnoreCase(request.getDeliveryType());
        BigDecimal fastDeliveryFee = BigDecimal.valueOf(40);
        if (fastDelivery) {
            deliveryTotal = deliveryTotal.add(fastDeliveryFee);
            String existingNotes = order.getOrderNotes() != null ? order.getOrderNotes().trim() : "";
            if (!existingNotes.contains("Fast Delivery")) {
                order.setOrderNotes(existingNotes.isEmpty() ? "Delivery Option: Fast Delivery (+₹40)" : existingNotes + " | Delivery Option: Fast Delivery (+₹40)");
            }
        }
        BigDecimal orderBeforeCodFee = net.add(deliveryTotal);
        if (pm == PaymentMethod.COD && orderBeforeCodFee.compareTo(BigDecimal.valueOf(300)) >= 0) {
            throw new BusinessValidationException("Cash on Delivery is available only for orders below ₹300. Please choose Online Payment (Razorpay) or WhatsApp.");
        }
        BigDecimal codNominalFee = BigDecimal.valueOf(35);
        if (pm == PaymentMethod.COD) {
            deliveryTotal = deliveryTotal.add(codNominalFee);
            if (settings.getCodHandlingFee() != null && settings.getCodHandlingFee().compareTo(BigDecimal.ZERO) > 0) {
                deliveryTotal = deliveryTotal.add(settings.getCodHandlingFee());
            }
        }
        order.setSubtotal(subtotal);
        order.setDiscountAmount(totalDiscount);
        order.setDeliveryCharges(deliveryTotal);
        order.setFinalAmount(net.add(deliveryTotal));

        Order savedOrder = orderRepository.save(order);
        if (pm != PaymentMethod.ONLINE) {
            orderEmailService.sendOrderAlert(savedOrder, "New " + pm + " Order Received");
        }
        return orderMapper.toResponse(savedOrder);
    }

    private void adjustStockForOrder(Order order, boolean deduct) {
        for (OrderItem item : order.getItems()) {
            Product product = productRepository.findById(item.getProductId()).orElse(null);
            if (product == null) continue;
            int qty = item.getQuantity();
            ProductPack matchedPack = (item.getPackName() != null && !item.getPackName().isBlank() && !"Single Piece".equalsIgnoreCase(item.getPackName()))
                    ? product.getPacks().stream().filter(p -> item.getPackName().equalsIgnoreCase(p.getPackName())).findFirst().orElse(null)
                    : null;

            if (matchedPack != null) {
                if (deduct) {
                    if (matchedPack.getStockQuantity() < qty) {
                        throw new BusinessValidationException("Insufficient pack stock for " + product.getName());
                    }
                    matchedPack.setStockQuantity(matchedPack.getStockQuantity() - qty);
                } else {
                    matchedPack.setStockQuantity(matchedPack.getStockQuantity() + qty);
                }
            } else {
                if (deduct) {
                    if (product.getStockQuantity() < qty) {
                        throw new BusinessValidationException("Insufficient stock for " + product.getName());
                    }
                    int nextQty = product.getStockQuantity() - qty;
                    product.setStockQuantity(nextQty);
                    if (nextQty == 0) {
                        product.setStatus(ProductStatus.OUT_OF_STOCK);
                    }
                } else {
                    int nextQty = product.getStockQuantity() + qty;
                    product.setStockQuantity(nextQty);
                    if (nextQty > 0 && product.getStatus() == ProductStatus.OUT_OF_STOCK) {
                        product.setStatus(ProductStatus.ACTIVE);
                    }
                }
            }
        }
    }

    @Transactional(readOnly = true)
    public Page<OrderResponse> getAllOrders(OrderStatus status, Pageable pageable) {
        return (status != null ? orderRepository.findByStatusOrderByCreatedAtDesc(status, pageable)
                : orderRepository.findAllByOrderByCreatedAtDesc(pageable)).map(orderMapper::toResponse);
    }

    @Transactional(readOnly = true)
    public OrderResponse getOrderById(Long id) {
        return orderMapper.toResponse(orderRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found")));
    }

    @Transactional
    public OrderResponse updateOrderStatus(Long id, OrderStatus status, String trackingId, String courierPartner) {
        Order o = orderRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Order not found"));
        OrderStatus previousStatus = o.getStatus();
        boolean stockAlreadyReserved = (o.getPaymentMethod() == PaymentMethod.ONLINE) || CONFIRMED_OR_LATER.contains(previousStatus);

        if (status != null) {
            boolean movingToConfirmedOrLater = CONFIRMED_OR_LATER.contains(status);
            if (movingToConfirmedOrLater && !stockAlreadyReserved) {
                adjustStockForOrder(o, true);
            } else if (status == OrderStatus.CANCELLED && stockAlreadyReserved && previousStatus != OrderStatus.CANCELLED) {
                adjustStockForOrder(o, false);
            }
            o.setStatus(status);
            if (status == OrderStatus.DELIVERED && o.getPaymentMethod() == PaymentMethod.COD) {
                o.setPaymentStatus(PaymentStatus.PAID);
            }
        }
        if (trackingId != null) {
            o.setTrackingId(trackingId.trim().isEmpty() ? null : trackingId.trim());
        }
        if (courierPartner != null) {
            o.setCourierPartner(courierPartner.trim().isEmpty() ? null : courierPartner.trim());
        }
        Order updated = orderRepository.save(o);
        if (status == OrderStatus.CONFIRMED || status == OrderStatus.PACKED || status == OrderStatus.SHIPPED || status == OrderStatus.DELIVERED) {
            orderEmailService.sendOrderAlert(updated, "Order Status Updated: " + status);
        }
        return orderMapper.toResponse(updated);
    }

    @Transactional(readOnly = true)
    public OrderTrackingResponse trackOrder(String orderReference) {
        String cleanRef = orderReference == null ? "" : orderReference.trim();
        Order o = orderRepository.findByOrderReferenceIgnoreCase(cleanRef)
                .orElseThrow(() -> new ResourceNotFoundException("No order found with reference: " + cleanRef));
        return orderMapper.toTrackingResponse(o);
    }

    @Transactional(readOnly = true)
    public List<OrderResponse> getRecentOrders() {
        return orderRepository.findTop8ByOrderByCreatedAtDesc().stream().map(orderMapper::toResponse).toList();
    }

    @Transactional
    public void deleteOrder(Long id) {
        Order o = orderRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found: " + id));
        orderRepository.delete(o);
    }

    private Long resolveAuthenticatedCustomerId() {
        try {
            var auth = org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication();
            if (auth != null && auth.getPrincipal() instanceof String principal && principal.startsWith("customer:")) {
                return Long.parseLong(principal.substring("customer:".length()));
            }
        } catch (Exception ignored) {}
        return null;
    }
}
