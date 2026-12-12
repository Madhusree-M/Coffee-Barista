package com.demo.coffee;

import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ThreadLocalRandom;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * Assigns and tracks unique Bengaluru coffee-themed customer nicknames.
 */
@Service
public class NicknameService {

    private static final List<String> VIBES = List.of(
            "Filter", "Monsoon", "Cubbon", "Velvet", "Midnight",
            "Caramel", "Indiranagar", "Malgudi", "Nandi", "Silkboard",
            "Koramangala", "Jaggery", "Cardamom", "Crema", "Hazelnut",
            "DoubleShot", "Breezy", "Frothy", "Roasted", "Golden"
    );

    private static final List<String> PERSONAS = List.of(
            "KaapiNinja", "EspressoFox", "LatteWizard", "MacchiatoOwl",
            "MochaMaven", "CortadoCat", "RoastBoss", "BeanWhisperer",
            "DecoctionPro", "BaristaBuddy", "CappuccinoStar", "PourOverPal",
            "AffogatoAce", "ColdBrewCrew"
    );

    private static final List<String> BADGE_TITLES = List.of(
            "Corner Table Regular",
            "Filter Kaapi Connoisseur",
            "Peak-Hour Caffeine Explorer",
            "Monsoon Mug Dreamer",
            "Bengaluru Roast VIP"
    );

    private final Set<String> issuedNicknames = ConcurrentHashMap.newKeySet();
    private final AtomicInteger customerSequence = new AtomicInteger(100);

    public NicknameService() {
        // Reserve seed nicknames shown in the live cafe feed.
        issuedNicknames.add("MonsoonKaapiNinja");
        issuedNicknames.add("CubbonCortadoCat");
        issuedNicknames.add("SilkboardEspressoFox");
        issuedNicknames.add("MalgudiMochaMaven");
        issuedNicknames.add("NandiLatteWizard");
        issuedNicknames.add("IndiranagarAffogatoAce");
    }

    /**
     * Returns a guaranteed-unique nickname. Releases the previous nickname if provided.
     */
    public CoffeeDtos.NicknameResponse assignNickname(String preferredName, String previousNickname) {
        if (previousNickname != null && !previousNickname.isBlank()) {
            issuedNicknames.remove(previousNickname.trim());
        }

        int customerNumber = customerSequence.incrementAndGet();
        String badgeTitle = BADGE_TITLES.get(Math.floorMod(customerNumber, BADGE_TITLES.size()));

        if (preferredName != null && !preferredName.isBlank()) {
            String sanitized = sanitize(preferredName);
            if (!sanitized.isEmpty()) {
                String candidate = buildPersonalizedNickname(sanitized);
                return new CoffeeDtos.NicknameResponse(candidate, badgeTitle, customerNumber);
            }
        }

        String generated = generateUniqueNickname();
        return new CoffeeDtos.NicknameResponse(generated, badgeTitle, customerNumber);
    }

    /**
     * Ensures an incoming request nickname is non-blank and registered.
     */
    public String ensureNickname(String candidate) {
        if (candidate == null || candidate.isBlank()) {
            return generateUniqueNickname();
        }
        String trimmed = candidate.trim();
        if (trimmed.length() > 36) {
            trimmed = trimmed.substring(0, 36);
        }
        issuedNicknames.add(trimmed);
        return trimmed;
    }

    private String buildPersonalizedNickname(String baseName) {
        String persona = PERSONAS.get(ThreadLocalRandom.current().nextInt(PERSONAS.size()));
        String candidate = baseName + "-" + persona;
        if (issuedNicknames.add(candidate)) {
            return candidate;
        }
        for (int attempt = 2; attempt <= 99; attempt++) {
            String numbered = candidate + "#" + attempt;
            if (issuedNicknames.add(numbered)) {
                return numbered;
            }
        }
        String fallback = baseName + "#" + System.nanoTime() % 10000;
        issuedNicknames.add(fallback);
        return fallback;
    }

    private String generateUniqueNickname() {
        for (int attempt = 0; attempt < 25; attempt++) {
            String vibe = VIBES.get(ThreadLocalRandom.current().nextInt(VIBES.size()));
            String persona = PERSONAS.get(ThreadLocalRandom.current().nextInt(PERSONAS.size()));
            String candidate = vibe + persona;
            if (issuedNicknames.add(candidate)) {
                return candidate;
            }
        }
        int suffix = customerSequence.incrementAndGet();
        String fallback = VIBES.get(suffix % VIBES.size())
                + PERSONAS.get(suffix % PERSONAS.size())
                + "#" + suffix;
        issuedNicknames.add(fallback);
        return fallback;
    }

    private String sanitize(String raw) {
        String cleaned = raw.trim().replaceAll("[^a-zA-Z0-9 _-]", "").replaceAll("\\s+", "");
        if (cleaned.length() > 18) {
            return cleaned.substring(0, 18);
        }
        return cleaned;
    }
}
