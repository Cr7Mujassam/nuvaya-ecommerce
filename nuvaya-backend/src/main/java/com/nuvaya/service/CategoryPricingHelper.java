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

    public record GlobalPricePair(BigDecimal mrp, BigDecimal sellingPrice) {}

    private Optional<GlobalPricePair> extractPair(ProductCategory cat) {
        if (cat == null) return Optional.empty();
        BigDecimal mrp = (cat.getGlobalPrice() != null && cat.getGlobalPrice().compareTo(BigDecimal.ZERO) > 0)
                ? cat.getGlobalPrice().setScale(2, RoundingMode.HALF_UP) : null;
        BigDecimal disc = (cat.getGlobalDiscountPrice() != null && cat.getGlobalDiscountPrice().compareTo(BigDecimal.ZERO) > 0)
                ? cat.getGlobalDiscountPrice().setScale(2, RoundingMode.HALF_UP) : null;

        if (mrp == null && disc == null) return Optional.empty();
        if (mrp != null && disc != null) {
            if (disc.compareTo(mrp) >= 0) {
                return Optional.of(new GlobalPricePair(mrp, mrp));
            }
            return Optional.of(new GlobalPricePair(mrp, disc));
        }
        // Only one price provided -> use the same price for both MRP and Selling Price
        BigDecimal single = (mrp != null) ? mrp : disc;
        return Optional.of(new GlobalPricePair(single, single));
    }

    public Optional<GlobalPricePair> resolveCategoryGlobalPair(Product product) {
        if (product == null || product.getCategory() == null) return Optional.empty();
        ProductCategory cat = product.getCategory();

        // 1. Sub-category or assigned category's own global pricing takes highest priority
        Optional<GlobalPricePair> own = extractPair(cat);
        if (own.isPresent()) return own;

        // 2. Otherwise inherit parent category global pricing if this is a sub-category
        if (cat.getParentCategoryId() != null) {
            return categoryRepository.findById(cat.getParentCategoryId()).flatMap(this::extractPair);
        }
        return Optional.empty();
    }

    public Optional<BigDecimal> resolveCategoryGlobalPrice(Product product) {
        return resolveCategoryGlobalPair(product).map(GlobalPricePair::mrp);
    }

    public BigDecimal effectiveBasePrice(Product product) {
        return resolveCategoryGlobalPair(product)
                .map(GlobalPricePair::mrp)
                .orElse(product.getBasePrice());
    }

    public BigDecimal effectiveDiscountPrice(Product product) {
        Optional<GlobalPricePair> pair = resolveCategoryGlobalPair(product);
        if (pair.isPresent()) {
            return pair.get().sellingPrice();
        }
        return product.getDiscountPrice();
    }

    public BigDecimal effectivePackPrice(Product product, BigDecimal rawPackPrice) {
        if (rawPackPrice == null) return null;
        Optional<GlobalPricePair> pair = resolveCategoryGlobalPair(product);
        if (pair.isPresent() && product.getBasePrice() != null && product.getBasePrice().compareTo(BigDecimal.ZERO) > 0) {
            return rawPackPrice.multiply(pair.get().mrp())
                    .divide(product.getBasePrice(), 2, RoundingMode.HALF_UP);
        }
        return rawPackPrice;
    }

    public BigDecimal effectivePackDiscountPrice(Product product, BigDecimal rawPackDiscountPrice) {
        if (rawPackDiscountPrice == null) return null;
        Optional<GlobalPricePair> pair = resolveCategoryGlobalPair(product);
        if (pair.isPresent() && product.getBasePrice() != null && product.getBasePrice().compareTo(BigDecimal.ZERO) > 0) {
            return rawPackDiscountPrice.multiply(pair.get().sellingPrice())
                    .divide(product.getBasePrice(), 2, RoundingMode.HALF_UP);
        }
        return rawPackDiscountPrice;
    }
}
