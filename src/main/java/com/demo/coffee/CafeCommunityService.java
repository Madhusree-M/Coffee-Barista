package com.demo.coffee;

import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * Tracks live cafe mood counts, same-mood companions, and recent brews across customers.
 */
@Service
public class CafeCommunityService {

    private static final int MAX_RECENT_BREWS = 20;

    private final Map<String, AtomicInteger> moodCounts = new ConcurrentHashMap<>();
    private final LinkedList<BrewEntry> recentBrews = new LinkedList<>();

    private static final class BrewEntry {
        final String id;
        final String nickname;
        final String mood;
        final String temperature;
        final String coffeeTitle;
        final AtomicInteger cheers;
        final long timestampEpochMs;

        BrewEntry(String id, String nickname, String mood, String temperature,
                  String coffeeTitle, int initialCheers, long timestampEpochMs) {
            this.id = id;
            this.nickname = nickname;
            this.mood = mood;
            this.temperature = temperature;
            this.coffeeTitle = coffeeTitle;
            this.cheers = new AtomicInteger(initialCheers);
            this.timestampEpochMs = timestampEpochMs;
        }

        CoffeeDtos.RecentBrewItem toDto() {
            MoodCatalog.MoodDefinition def = MoodCatalog.getOrDefault(mood);
            return new CoffeeDtos.RecentBrewItem(
                    id,
                    nickname,
                    def.key(),
                    def.label(),
                    def.emoji(),
                    temperature,
                    coffeeTitle,
                    cheers.get(),
                    timestampEpochMs
            );
        }
    }

    public CafeCommunityService() {
        for (MoodCatalog.MoodDefinition mood : MoodCatalog.all()) {
            moodCounts.put(mood.key(), new AtomicInteger(0));
        }
        seedInitialCommunityState();
    }

    private void seedInitialCommunityState() {
        moodCounts.get("sleepy").set(11);
        moodCounts.get("happy").set(8);
        moodCounts.get("stressed").set(9);
        moodCounts.get("bored").set(4);
        moodCounts.get("energetic").set(6);
        moodCounts.get("focused").set(10);
        moodCounts.get("cozy").set(7);
        moodCounts.get("creative").set(5);

        long now = Instant.now().toEpochMilli();
        recentBrews.add(new BrewEntry("seed-1", "MonsoonKaapiNinja", "cozy", "hot",
                "Cardamom Monsoon Filter Fizz", 5, now - 120_000));
        recentBrews.add(new BrewEntry("seed-2", "CubbonCortadoCat", "focused", "hot",
                "Cubbon Park Double-Shot Cortado", 4, now - 300_000));
        recentBrews.add(new BrewEntry("seed-3", "SilkboardEspressoFox", "stressed", "cold",
                "Outer Ring Road Iced Rescue Tonic", 7, now - 480_000));
        recentBrews.add(new BrewEntry("seed-4", "MalgudiMochaMaven", "happy", "cold",
                "Jaggery & Dark Cocoa Cold Brew", 3, now - 720_000));
        recentBrews.add(new BrewEntry("seed-5", "NandiLatteWizard", "sleepy", "hot",
                "Nandi Sunrise Cinnamon Kaapi", 6, now - 960_000));
    }

    /**
     * Records a newly brewed coffee and returns the updated mood statistics snapshot.
     */
    public CoffeeDtos.MoodStatsResponse recordBrew(
            String brewId,
            String nickname,
            String rawMood,
            String temperature,
            String coffeeTitle) {
        String normalizedMood = MoodCatalog.normalize(rawMood);
        moodCounts.computeIfAbsent(normalizedMood, ignored -> new AtomicInteger(0)).incrementAndGet();

        String cleanTemp = (temperature == null || temperature.isBlank()) ? "any" : temperature.trim();
        String cleanTitle = (coffeeTitle == null || coffeeTitle.isBlank()) ? "Custom Barista Special" : coffeeTitle.trim();
        String id = (brewId == null || brewId.isBlank()) ? UUID.randomUUID().toString() : brewId;

        synchronized (recentBrews) {
            recentBrews.addFirst(new BrewEntry(
                    id,
                    nickname,
                    normalizedMood,
                    cleanTemp,
                    cleanTitle,
                    1,
                    Instant.now().toEpochMilli()
            ));
            while (recentBrews.size() > MAX_RECENT_BREWS) {
                recentBrews.removeLast();
            }
        }

        return getMoodStats(normalizedMood);
    }

    /**
     * Builds the current mood chart distribution and same-mood user counts.
     */
    public CoffeeDtos.MoodStatsResponse getMoodStats(String rawMood) {
        String selectedMoodKey = MoodCatalog.normalize(rawMood);
        MoodCatalog.MoodDefinition selectedDef = MoodCatalog.getOrDefault(selectedMoodKey);

        int total = 0;
        for (MoodCatalog.MoodDefinition def : MoodCatalog.all()) {
            total += moodCounts.get(def.key()).get();
        }

        List<CoffeeDtos.MoodStatItem> breakdown = new ArrayList<>();
        MoodCatalog.MoodDefinition trendingDef = MoodCatalog.all().get(0);
        int trendingCount = -1;

        for (MoodCatalog.MoodDefinition def : MoodCatalog.all()) {
            int count = moodCounts.get(def.key()).get();
            double pct = total > 0 ? Math.round((count * 1000.0) / total) / 10.0 : 0.0;
            breakdown.add(new CoffeeDtos.MoodStatItem(
                    def.key(),
                    def.label(),
                    def.emoji(),
                    def.color(),
                    def.tagline(),
                    count,
                    pct
            ));
            if (count > trendingCount) {
                trendingCount = count;
                trendingDef = def;
            }
        }

        int sameMoodCount = moodCounts.get(selectedMoodKey).get();
        double sameMoodPercentage = total > 0 ? Math.round((sameMoodCount * 1000.0) / total) / 10.0 : 0.0;

        List<CoffeeDtos.RecentBrewItem> feedSnapshot;
        synchronized (recentBrews) {
            feedSnapshot = recentBrews.stream().limit(10).map(BrewEntry::toDto).toList();
        }

        return new CoffeeDtos.MoodStatsResponse(
                total,
                selectedDef.key(),
                selectedDef.label(),
                selectedDef.emoji(),
                sameMoodCount,
                sameMoodPercentage,
                trendingDef.key(),
                trendingDef.label(),
                trendingDef.emoji(),
                Math.max(0, trendingCount),
                Collections.unmodifiableList(breakdown),
                feedSnapshot
        );
    }

    /**
     * Increments the virtual cheers/clink counter for a brew in the live cafe feed.
     */
    public CoffeeDtos.CheersResponse addCheers(String brewId) {
        if (brewId == null || brewId.isBlank()) {
            return new CoffeeDtos.CheersResponse("", 0);
        }
        synchronized (recentBrews) {
            for (BrewEntry entry : recentBrews) {
                if (entry.id.equals(brewId)) {
                    return new CoffeeDtos.CheersResponse(brewId, entry.cheers.incrementAndGet());
                }
            }
        }
        return new CoffeeDtos.CheersResponse(brewId, 0);
    }
}
