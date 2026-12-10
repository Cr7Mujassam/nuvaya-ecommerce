package com.nuvaya.service;

import com.nuvaya.entity.Product;
import com.nuvaya.entity.ProductCategory;
import com.nuvaya.repository.ProductCategoryRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Optional;

@Component
@RequiredArgsConstructor
public class CategoryPricingHelper {
    private final ProductCategoryRepository categoryRepository;

    public Optional<BigDecimal> resolveCategoryGlobalPrice(Product product) {
        if (product == null || product.getCategory() == null) return Optional.empty();
        ProductCategory cat = product.getCategory();

        // 1. Sub-category or assigned category's own globalPrice takes highest priority
        if (cat.getGlobalPrice() != null && cat.getGlobalPrice().compareTo(BigDecimal.ZERO) > 0) {
            return Optional.of(cat.getGlobalPrice().setScale(2, RoundingMode.HALF_UP));
        }

        // 2. Otherwise check parent category globalPrice if this is a sub-category
        if (cat.getParentCategoryId() != null) {
            return categoryRepository.findById(cat.getParentCategoryId())
                    .map(ProductCategory::getGlobalPrice)
                    .filter(gp -> gp != null && gp.compareTo(BigDecimal.ZERO) > 0)
                    .map(gp -> gp.setScale(2, RoundingMode.HALF_UP));
        }
        return Optional.empty();
    }

    public BigDecimal effectiveBasePrice(Product product) {
        return resolveCategoryGlobalPrice(product).orElse(product.getBasePrice());
    }

    public BigDecimal effectiveDiscountPrice(Product product) {
        Optional<BigDecimal> global = resolveCategoryGlobalPrice(product);
        if (global.isPresent()) {
            BigDecimal gp = global.get();
            if (product.getBasePrice() != null && product.getDiscountPrice() != null
                    && product.getBasePrice().compareTo(BigDecimal.ZERO) > 0
                    && product.getDiscountPrice().compareTo(BigDecimal.ZERO) > 0
                    && product.getDiscountPrice().compareTo(product.getBasePrice()) < 0) {
                return gp.multiply(product.getDiscountPrice())
                        .divide(product.getBasePrice(), 2, RoundingMode.HALF_UP);
            }
            return gp;
        }
        return product.getDiscountPrice();
    }

    public BigDecimal effectivePackPrice(Product product, BigDecimal rawPackPrice) {
        if (rawPackPrice == null) return null;
        Optional<BigDecimal> global = resolveCategoryGlobalPrice(product);
        if (global.isPresent() && product.getBasePrice() != null && product.getBasePrice().compareTo(BigDecimal.ZERO) > 0) {
            return rawPackPrice.multiply(global.get())
                    .divide(product.getBasePrice(), 2, RoundingMode.HALF_UP);
        }
        return rawPackPrice;
    }

    public BigDecimal effectivePackDiscountPrice(Product product, BigDecimal rawPackDiscountPrice) {
        if (rawPackDiscountPrice == null) return null;
        Optional<BigDecimal> global = resolveCategoryGlobalPrice(product);
        if (global.isPresent() && product.getBasePrice() != null && product.getBasePrice().compareTo(BigDecimal.ZERO) > 0) {
            return rawPackDiscountPrice.multiply(global.get())
                    .divide(product.getBasePrice(), 2, RoundingMode.HALF_UP);
        }
        return rawPackDiscountPrice;
    }
}
