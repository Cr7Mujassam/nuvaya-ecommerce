package com.nuvaya.config;

import com.nuvaya.entity.ProductColor;
import com.nuvaya.repository.ProductColorRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Slf4j
@Component
@Order(20)
@RequiredArgsConstructor
public class BarcodeBackfillRunner implements CommandLineRunner {

    private final ProductColorRepository productColorRepository;

    @Override
    @Transactional
    public void run(String... args) {
        List<ProductColor> allColors = productColorRepository.findAll();
        int updated = 0;
        for (ProductColor c : allColors) {
            if (c.getBarcode() == null || c.getBarcode().isBlank()) {
                String sku = (c.getProduct() != null && c.getProduct().getSku() != null && !c.getProduct().getSku().isBlank())
                        ? c.getProduct().getSku().trim().toUpperCase()
                        : "NUV";
                String colorSlug = (c.getName() != null && !c.getName().isBlank())
                        ? c.getName().trim().toUpperCase().replaceAll("[^A-Z0-9]+", "-").replaceAll("^-|-$", "")
                        : ("CLR-" + c.getId());
                c.setBarcode(sku + "-" + colorSlug);
                updated++;
            }
        }
        if (updated > 0) {
            productColorRepository.saveAll(allColors);
            log.info("Backfilled permanent barcodes for {} existing product color variants", updated);
        }
    }
}
