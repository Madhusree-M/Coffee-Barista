package com.demo.coffee;

import java.util.List;

/**
 * Request and response DTOs for the interactive Coffee Barista endpoints.
 */
public final class CoffeeDtos {

    private CoffeeDtos() {}

    public record NicknameRequest(String preferredName, String previousNickname) {}

    public record NicknameResponse(String nickname, String badgeTitle, int customerNumber) {}

    public record BrewRequest(
            String nickname,
            String mood,
            String temperature,
            String caffeineLevel,
            String milkPreference,
            List<String> flavorNotes,
            String customCraving
    ) {}

    public record MoodStatItem(
            String key,
            String label,
            String emoji,
            String color,
            String tagline,
            int count,
            double percentage
    ) {}

    public record RecentBrewItem(
            String id,
            String nickname,
            String mood,
            String moodLabel,
            String moodEmoji,
            String temperature,
            String coffeeTitle,
            int cheers,
            long timestampEpochMs
    ) {}

    public record MoodStatsResponse(
            int totalBrews,
            String selectedMood,
            String selectedMoodLabel,
            String selectedMoodEmoji,
            int sameMoodCount,
            double sameMoodPercentage,
            String trendingMoodKey,
            String trendingMoodLabel,
            String trendingMoodEmoji,
            int trendingMoodCount,
            List<MoodStatItem> breakdown,
            List<RecentBrewItem> recentBrews
    ) {}

    public record BrewResponse(
            String brewId,
            String nickname,
            String mood,
            String temperature,
            String coffeeTitle,
            String recommendation,
            MoodStatsResponse moodStats
    ) {}

    public record BaristaChatRequest(
            String nickname,
            String mood,
            String coffeeContext,
            String question
    ) {}

    public record BaristaChatResponse(
            String nickname,
            String reply
    ) {}

    public record CheersResponse(
            String brewId,
            int cheers
    ) {}
}
