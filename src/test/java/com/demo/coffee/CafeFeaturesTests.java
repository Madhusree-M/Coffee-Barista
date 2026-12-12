package com.demo.coffee;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import java.lang.reflect.Proxy;
import java.util.*;
import java.util.concurrent.atomic.AtomicLong;

import static org.junit.jupiter.api.Assertions.*;

class CafeFeaturesTests {

    @Test
    void assignsUniqueNicknamesAcrossCustomers() {
        NicknameService service = new NicknameService();
        Set<String> seen = new HashSet<>();

        for (int i = 0; i < 40; i++) {
            CoffeeDtos.NicknameResponse response = service.assignNickname(null, null);
            assertNotNull(response.nickname());
            assertFalse(response.nickname().isBlank());
            assertTrue(seen.add(response.nickname()), "Duplicate nickname generated: " + response.nickname());
        }
    }

    @Test
    void personalizesAndDeduplicatesCustomNicknames() {
        NicknameService service = new NicknameService();
        CoffeeDtos.NicknameResponse first = service.assignNickname("Madhu!", null);
        CoffeeDtos.NicknameResponse second = service.assignNickname("Madhu!", null);

        assertTrue(first.nickname().startsWith("Madhu-"));
        assertTrue(second.nickname().startsWith("Madhu-"));
        assertNotEquals(first.nickname(), second.nickname());
    }

    @Test
    void tracksMoodStatsSameMoodCountAndCheers() {
        CafeCommunityService community = new CafeCommunityService();
        CoffeeDtos.MoodStatsResponse initial = community.getMoodStats("sleepy");
        int beforeSleepy = initial.sameMoodCount();
        int beforeTotal = initial.totalBrews();

        CoffeeDtos.MoodStatsResponse after = community.recordBrew(
                "brew-123",
                "CubbonKaapiNinja",
                "sleepy",
                "hot",
                "Bengaluru Filter Wakeup"
        );

        assertEquals(beforeSleepy + 1, after.sameMoodCount());
        assertEquals(beforeTotal + 1, after.totalBrews());
        assertFalse(after.recentBrews().isEmpty());
        assertEquals("brew-123", after.recentBrews().get(0).id());
        assertEquals("CubbonKaapiNinja", after.recentBrews().get(0).nickname());

        CoffeeDtos.CheersResponse cheers = community.addCheers("brew-123");
        assertEquals(2, cheers.cheers());
    }

    @Test
    void extractsCoffeeTitleCleanlyFromMarkdownResponse() {
        String sample = """
                **Coffee Name:** Monsoon Jaggery Filter Bomb ☕
                Ingredients:
                - Filter decoction
                """;
        String title = CoffeeController.extractCoffeeTitle(sample, "cozy");
        assertEquals("Monsoon Jaggery Filter Bomb ☕", title);
    }

    @Test
    void performsFullCrudLifecycleOnCustomCoffees() {
        Map<Long, CustomCoffee> store = new LinkedHashMap<>();
        AtomicLong seq = new AtomicLong(0);

        CustomCoffeeRepository repo = (CustomCoffeeRepository) Proxy.newProxyInstance(
                CustomCoffeeRepository.class.getClassLoader(),
                new Class<?>[]{CustomCoffeeRepository.class},
                (proxy, method, args) -> switch (method.getName()) {
                    case "save" -> {
                        CustomCoffee entity = (CustomCoffee) args[0];
                        if (entity.getId() == null) {
                            entity.setId(seq.incrementAndGet());
                        }
                        store.put(entity.getId(), entity);
                        yield entity;
                    }
                    case "findAllByOrderByUpdatedAtDesc" -> new ArrayList<>(store.values());
                    case "findById" -> Optional.ofNullable(store.get((Long) args[0]));
                    case "existsById" -> store.containsKey((Long) args[0]);
                    case "deleteById" -> {
                        store.remove((Long) args[0]);
                        yield null;
                    }
                    default -> throw new UnsupportedOperationException("Unexpected call: " + method.getName());
                }
        );

        CustomCoffeeController controller = new CustomCoffeeController(repo, new NicknameService());

        // CREATE
        ResponseEntity<?> createdResp = controller.create(new CustomCoffeeController.CustomCoffeePayload(
                "Monsoon Cardamom Latte", "CubbonKaapiNinja", "cozy", "hot", "Light", 195, "Oat milk"
        ));
        assertEquals(HttpStatus.CREATED, createdResp.getStatusCode());
        CustomCoffee created = (CustomCoffee) createdResp.getBody();
        assertNotNull(created);
        assertEquals(1L, created.getId());

        // READ
        List<CustomCoffee> all = controller.listAll(null);
        assertEquals(1, all.size());
        assertEquals("Monsoon Cardamom Latte", all.get(0).getCoffeeName());

        // UPDATE
        ResponseEntity<?> updatedResp = controller.update(1L, new CustomCoffeeController.CustomCoffeePayload(
                "Roasted Hazelnut Cortado", "CubbonKaapiNinja", "focused", "hot", "No Sugar", 210, "Double shot"
        ));
        assertEquals(HttpStatus.OK, updatedResp.getStatusCode());
        CustomCoffee updated = (CustomCoffee) updatedResp.getBody();
        assertNotNull(updated);
        assertEquals("Roasted Hazelnut Cortado", updated.getCoffeeName());
        assertEquals(210, updated.getPriceInr());

        // DELETE
        ResponseEntity<?> deleteResp = controller.delete(1L);
        assertEquals(HttpStatus.OK, deleteResp.getStatusCode());
        assertTrue(controller.listAll(null).isEmpty());
        assertEquals(HttpStatus.NOT_FOUND, controller.getById(1L).getStatusCode());
    }
}
