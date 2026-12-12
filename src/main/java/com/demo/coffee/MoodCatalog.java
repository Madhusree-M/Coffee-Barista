package com.demo.coffee;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * Defines supported customer moods and their visual metadata for charts and UI badges.
 */
public final class MoodCatalog {

    public record MoodDefinition(String key, String label, String emoji, String color, String tagline) {}

    private static final List<MoodDefinition> MOODS = List.of(
            new MoodDefinition("sleepy", "Sleepy", "😴", "#6c5ce7", "Need a gentle jolt from slumber"),
            new MoodDefinition("happy", "Happy", "😊", "#f39c12", "Good vibes & sunshine in a cup"),
            new MoodDefinition("stressed", "Stressed", "😵", "#e17055", "Deep breaths and comforting crema"),
            new MoodDefinition("bored", "Bored", "🥱", "#00b894", "Craving a wild flavor adventure"),
            new MoodDefinition("energetic", "Energetic", "⚡", "#e84393", "Ready to conquer Bengaluru traffic"),
            new MoodDefinition("focused", "Need Focus", "🧠", "#0984e3", "Locked-in flow state fuel"),
            new MoodDefinition("cozy", "Rainy & Cozy", "🌧️", "#75452d", "Monsoon breeze & warm mug energy"),
            new MoodDefinition("creative", "Creative", "🎨", "#a55eea", "Sparking fresh ideas & late-night riffs")
    );

    private static final Map<String, MoodDefinition> BY_KEY = new LinkedHashMap<>();

    static {
        for (MoodDefinition mood : MOODS) {
            BY_KEY.put(mood.key(), mood);
        }
    }

    private MoodCatalog() {}

    public static List<MoodDefinition> all() {
        return MOODS;
    }

    public static String normalize(String rawMood) {
        if (rawMood == null || rawMood.isBlank()) {
            return "sleepy";
        }
        String key = rawMood.trim().toLowerCase(Locale.ROOT);
        return BY_KEY.containsKey(key) ? key : "sleepy";
    }

    public static MoodDefinition getOrDefault(String rawMood) {
        return BY_KEY.get(normalize(rawMood));
    }
}
