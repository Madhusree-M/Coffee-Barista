package com.demo.coffee;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@RestController
@RequestMapping("/coffee")
public class CoffeeController {

    private static final Logger log = LoggerFactory.getLogger(CoffeeController.class);

    private static final Pattern COFFEE_NAME_LINE = Pattern.compile(
            "(?im)^(?:[#*>\\-\\d.\\s]*)?(?:☕\\s*)?(?:creative\\s+)?coffee\\s+name\\s*[:\\-]\\s*(.+)$"
    );

    private final ChatClient chatClient;
    private final NicknameService nicknameService;
    private final CafeCommunityService communityService;

    public CoffeeController(
            ChatClient.Builder builder,
            NicknameService nicknameService,
            CafeCommunityService communityService) {
        this.chatClient = builder.build();
        this.nicknameService = nicknameService;
        this.communityService = communityService;
    }

    @GetMapping
    public String recommend(
            @RequestParam(defaultValue = "sleepy") String mood,
            @RequestParam(defaultValue = "any") String temperature,
            @RequestParam(required = false) String nickname) {

        String customerNickname = nicknameService.ensureNickname(nickname);
        String normalizedMood = MoodCatalog.normalize(mood);
        String recommendation = callBaristaRecommendation(
                customerNickname,
                normalizedMood,
                temperature,
                "balanced",
                "regular",
                List.of(),
                ""
        );
        String coffeeTitle = extractCoffeeTitle(recommendation, normalizedMood);
        communityService.recordBrew(UUID.randomUUID().toString(), customerNickname, normalizedMood, temperature, coffeeTitle);
        return recommendation;
    }

    @PostMapping("/brew")
    public ResponseEntity<?> brewInteractive(@RequestBody CoffeeDtos.BrewRequest request) {
        String customerNickname = nicknameService.ensureNickname(request.nickname());
        String normalizedMood = MoodCatalog.normalize(request.mood());
        String temperature = defaultIfBlank(request.temperature(), "any");
        String caffeineLevel = defaultIfBlank(request.caffeineLevel(), "balanced");
        String milkPreference = defaultIfBlank(request.milkPreference(), "regular dairy");
        List<String> flavorNotes = request.flavorNotes() == null ? List.of() : request.flavorNotes();
        String customCraving = defaultIfBlank(request.customCraving(), "");

        String recommendation;
        try {
            recommendation = callBaristaRecommendation(
                    customerNickname,
                    normalizedMood,
                    temperature,
                    caffeineLevel,
                    milkPreference,
                    flavorNotes,
                    customCraving
            );
        } catch (Exception ex) {
            String reason = sanitizeErrorMessage(ex);
            log.warn("Brew AI request failed for {}: {}", customerNickname, reason);
            return ResponseEntity.status(HttpStatus.BAD_GATEWAY)
                    .body(Map.of(
                            "error", "Gemini AI request failed",
                            "reason", reason
                    ));
        }

        String coffeeTitle = extractCoffeeTitle(recommendation, normalizedMood);
        String brewId = UUID.randomUUID().toString();
        CoffeeDtos.MoodStatsResponse stats = communityService.recordBrew(
                brewId,
                customerNickname,
                normalizedMood,
                temperature,
                coffeeTitle
        );

        return ResponseEntity.ok(new CoffeeDtos.BrewResponse(
                brewId,
                customerNickname,
                normalizedMood,
                temperature,
                coffeeTitle,
                recommendation,
                stats
        ));
    }

    @PostMapping("/chat")
    public ResponseEntity<?> chatWithBarista(
            @RequestBody CoffeeDtos.BaristaChatRequest request) {
        String customerNickname = nicknameService.ensureNickname(request.nickname());
        String normalizedMood = MoodCatalog.normalize(request.mood());
        String question = defaultIfBlank(request.question(), "What Bengaluru snack pairs best with my coffee?");
        String coffeeContext = defaultIfBlank(request.coffeeContext(), "A freshly brewed signature cup");

        try {
            String reply = chatClient.prompt()
                    .system("""
                        You are Coffee Barista, a warm, witty, and creative Bengaluru coffee expert.
                        Always address the customer by their unique nickname directly!
                        Keep answers concise (3 to 5 sentences), practical, and refined, without using emojis.
                        """)
                    .user("""
                        Customer unique nickname: %s
                        Current mood: %s
                        Their current coffee recipe context:
                        %s

                        Customer's follow-up question: %s
                        """.formatted(customerNickname, normalizedMood, coffeeContext, question))
                    .call()
                    .content();

            return ResponseEntity.ok(new CoffeeDtos.BaristaChatResponse(customerNickname, reply));
        } catch (Exception ex) {
            String reason = sanitizeErrorMessage(ex);
            log.warn("Barista chat request failed for {}: {}", customerNickname, reason);
            return ResponseEntity.status(HttpStatus.BAD_GATEWAY)
                    .body(Map.of(
                            "error", "Gemini AI chat failed",
                            "reason", reason
                    ));
        }
    }

    @GetMapping("/mood-stats")
    public ResponseEntity<CoffeeDtos.MoodStatsResponse> getMoodStats(
            @RequestParam(defaultValue = "sleepy") String mood) {
        return ResponseEntity.ok(communityService.getMoodStats(mood));
    }

    @PostMapping("/nickname")
    public ResponseEntity<CoffeeDtos.NicknameResponse> createNickname(
            @RequestBody(required = false) CoffeeDtos.NicknameRequest request) {
        String preferredName = request == null ? null : request.preferredName();
        String previousNickname = request == null ? null : request.previousNickname();
        return ResponseEntity.ok(nicknameService.assignNickname(preferredName, previousNickname));
    }

    @PostMapping("/cheers/{brewId}")
    public ResponseEntity<CoffeeDtos.CheersResponse> addCheers(@PathVariable String brewId) {
        return ResponseEntity.ok(communityService.addCheers(brewId));
    }

    private String callBaristaRecommendation(
            String customerNickname,
            String mood,
            String temperature,
            String caffeineLevel,
            String milkPreference,
            List<String> flavorNotes,
            String customCraving) {

        MoodCatalog.MoodDefinition moodDef = MoodCatalog.getOrDefault(mood);
        String flavorsText = flavorNotes.isEmpty() ? "barista's choice" : String.join(", ", flavorNotes);
        String cravingText = customCraving.isBlank() ? "None specified" : customCraving;

        return chatClient.prompt()
                .system("""
                    You are Coffee Barista, a funny, warm, and creative Bengaluru coffee expert.
                    Always greet and address the customer directly using their unique nickname!

                    Recommend one unique coffee tailored to the customer's mood, temperature, strength,
                    milk preference, flavor notes, and any custom craving.

                    Format the response clearly using these exact section headings:
                    Coffee Name: <creative drink name>
                    Ingredients:
                    - <ingredient list>
                    Why It Matches Your Mood:
                    <short fun explanation addressing the customer by their nickname>
                    Quick Preparation:
                    <3-4 concise steps>
                    Barista Pairing Tip:
                    <1 fun Bengaluru snack or vibe pairing>

                    Keep the tone warm, refined, and concise, without using emojis.
                    """)
                .user("""
                    Customer unique nickname: %s
                    Customer mood: %s (%s)
                    Temperature preference: %s
                    Caffeine strength: %s
                    Milk / base preference: %s
                    Flavor notes: %s
                    Extra craving or note: %s
                    """.formatted(
                        customerNickname,
                        moodDef.label(),
                        moodDef.tagline(),
                        temperature,
                        caffeineLevel,
                        milkPreference,
                        flavorsText,
                        cravingText
                ))
                .call()
                .content();
    }

    static String extractCoffeeTitle(String recommendation, String mood) {
        if (recommendation != null && !recommendation.isBlank()) {
            Matcher matcher = COFFEE_NAME_LINE.matcher(recommendation);
            if (matcher.find()) {
                String raw = matcher.group(1)
                        .replace("*", "")
                        .replace("`", "")
                        .trim();
                if (!raw.isEmpty()) {
                    return raw.length() > 52 ? raw.substring(0, 52) + "..." : raw;
                }
            }
        }
        MoodCatalog.MoodDefinition def = MoodCatalog.getOrDefault(mood);
        return def.label() + " Barista Special";
    }

    private static String defaultIfBlank(String value, String fallback) {
        return (value == null || value.isBlank()) ? fallback : value.trim();
    }

    private static String sanitizeErrorMessage(Throwable ex) {
        Throwable root = ex;
        while (root.getCause() != null && root.getCause() != root) {
            root = root.getCause();
        }
        String raw = root.getMessage();
        if (raw == null || raw.isBlank()) {
            raw = ex.getMessage();
        }
        if (raw == null || raw.isBlank()) {
            return ex.getClass().getSimpleName();
        }
        // Never leak API keys if present in any URL/query message.
        String sanitized = raw.replaceAll("(?i)(key|api_key|apiKey)=([^&\\s]+)", "$1=***");
        return sanitized.length() > 260 ? sanitized.substring(0, 260) + "..." : sanitized;
    }
}
