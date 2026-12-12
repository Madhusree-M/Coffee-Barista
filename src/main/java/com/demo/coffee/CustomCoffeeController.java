package com.demo.coffee;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * REST CRUD controller for persisting user-created custom coffees in the database.
 */
@RestController
@RequestMapping("/api/coffees")
public class CustomCoffeeController {

    public record CustomCoffeePayload(
            String coffeeName,
            String customerNickname,
            String mood,
            String temperature,
            String sugarLevel,
            Integer priceInr,
            String notes
    ) {}

    private final CustomCoffeeRepository repository;
    private final NicknameService nicknameService;

    public CustomCoffeeController(CustomCoffeeRepository repository, NicknameService nicknameService) {
        this.repository = repository;
        this.nicknameService = nicknameService;
    }

    @GetMapping
    public List<CustomCoffee> listAll(@RequestParam(required = false) String search) {
        if (search != null && !search.isBlank()) {
            String q = search.trim();
            return repository.findByCoffeeNameContainingIgnoreCaseOrMoodContainingIgnoreCaseOrderByUpdatedAtDesc(q, q);
        }
        return repository.findAllByOrderByUpdatedAtDesc();
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getById(@PathVariable Long id) {
        return repository.findById(id)
                .<ResponseEntity<?>>map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.status(HttpStatus.NOT_FOUND)
                        .body(Map.of("error", "Coffee item not found")));
    }

    @PostMapping
    public ResponseEntity<?> create(@RequestBody CustomCoffeePayload payload) {
        if (payload == null || payload.coffeeName() == null || payload.coffeeName().isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Coffee name is required"));
        }

        CustomCoffee entity = new CustomCoffee();
        applyPayload(entity, payload);
        CustomCoffee saved = repository.save(entity);
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> update(@PathVariable Long id, @RequestBody CustomCoffeePayload payload) {
        if (payload == null || payload.coffeeName() == null || payload.coffeeName().isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Coffee name is required"));
        }

        return repository.findById(id)
                .<ResponseEntity<?>>map(existing -> {
                    applyPayload(existing, payload);
                    return ResponseEntity.ok(repository.save(existing));
                })
                .orElseGet(() -> ResponseEntity.status(HttpStatus.NOT_FOUND)
                        .body(Map.of("error", "Coffee item not found")));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(@PathVariable Long id) {
        if (!repository.existsById(id)) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("error", "Coffee item not found"));
        }
        repository.deleteById(id);
        return ResponseEntity.ok(Map.of("deletedId", id));
    }

    private void applyPayload(CustomCoffee target, CustomCoffeePayload payload) {
        target.setCoffeeName(trimMax(payload.coffeeName(), 100));
        target.setCustomerNickname(nicknameService.ensureNickname(payload.customerNickname()));
        target.setMood(MoodCatalog.normalize(payload.mood()));
        target.setTemperature(defaultOrTrim(payload.temperature(), "hot", 20));
        target.setSugarLevel(defaultOrTrim(payload.sugarLevel(), "Regular", 30));

        int price = payload.priceInr() == null ? 180 : Math.max(40, Math.min(2000, payload.priceInr()));
        target.setPriceInr(price);
        target.setNotes(payload.notes() == null ? "" : trimMax(payload.notes(), 250));
    }

    private static String defaultOrTrim(String value, String fallback, int maxLen) {
        if (value == null || value.isBlank()) {
            return fallback;
        }
        return trimMax(value, maxLen);
    }

    private static String trimMax(String value, int maxLen) {
        String trimmed = value.trim();
        return trimmed.length() > maxLen ? trimmed.substring(0, maxLen) : trimmed;
    }
}
