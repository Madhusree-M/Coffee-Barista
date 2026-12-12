(() => {
    const shared = window.CafeShared;
    const icons = window.CafeIcons;

    shared.renderTopbar("brew");

    const state = {
        nickname: "",
        selectedMood: shared.getSelectedMood(),
        temperature: "any",
        caffeineLevel: "balanced",
        flavorNotes: new Set(),
        currentBrew: null
    };

    const els = {
        sameMoodIconHost: document.getElementById("sameMoodIconHost"),
        sameMoodHeadline: document.getElementById("sameMoodHeadline"),
        moodGrid: document.getElementById("moodGrid"),
        tempOptions: document.getElementById("tempOptions"),
        caffeineOptions: document.getElementById("caffeineOptions"),
        milkSelect: document.getElementById("milkSelect"),
        customCraving: document.getElementById("customCraving"),
        flavorOptions: document.getElementById("flavorOptions"),
        brewButton: document.getElementById("brewButton"),
        brewingLoader: document.getElementById("brewingLoader"),
        resultCard: document.getElementById("resultCard"),
        resultActions: document.getElementById("resultActions"),
        servedNickname: document.getElementById("servedNickname"),
        recipeTitle: document.getElementById("recipeTitle"),
        recipeBody: document.getElementById("recipeBody"),
        saveFavoriteBtn: document.getElementById("saveFavoriteBtn"),
        addToMenuBtn: document.getElementById("addToMenuBtn"),
        copyRecipeBtn: document.getElementById("copyRecipeBtn"),
        baristaChatBox: document.getElementById("baristaChatBox"),
        chatTitleHost: document.getElementById("chatTitleHost"),
        chatMessages: document.getElementById("chatMessages"),
        chatForm: document.getElementById("chatForm"),
        chatInput: document.getElementById("chatInput"),
        chatSendBtn: document.getElementById("chatSendBtn")
    };

    function decorateButtonsWithIcons() {
        els.sameMoodIconHost.replaceChildren(icons.create("users", 17));
        els.brewButton.prepend(icons.create("coffee", 17));
        els.addToMenuBtn.replaceChildren(icons.create("database", 14), document.createTextNode(" Add to Menu"));
        els.saveFavoriteBtn.replaceChildren(icons.create("bookmark", 14), document.createTextNode(" Save"));
        els.copyRecipeBtn.replaceChildren(icons.create("copy", 14), document.createTextNode(" Copy"));
        els.chatTitleHost.replaceChildren(icons.create("message", 15), document.createTextNode(" Ask the Barista"));
        els.chatSendBtn.replaceChildren(icons.create("send", 14), document.createTextNode(" Send"));

        const viewMoodChartLink = document.getElementById("viewMoodChartLink");
        if (viewMoodChartLink) {
            viewMoodChartLink.prepend(icons.create("barChart", 15));
        }

        const hotBtn = els.tempOptions.querySelector('[data-value="hot"]');
        const coldBtn = els.tempOptions.querySelector('[data-value="cold"]');
        if (hotBtn) hotBtn.prepend(icons.create("flame", 14));
        if (coldBtn) coldBtn.prepend(icons.create("snowflake", 14));
    }

    async function fetchMoodStats(mood = state.selectedMood) {
        try {
            const response = await fetch(`/coffee/mood-stats?mood=${encodeURIComponent(mood)}`);
            if (!response.ok) return;
            const stats = await response.json();
            applyMoodStats(stats);
        } catch {
            // Keep UI interactive if offline.
        }
    }

    function applyMoodStats(stats) {
        const count = stats.sameMoodCount;
        const pct = stats.sameMoodPercentage;
        els.sameMoodHeadline.textContent = count === 1
            ? `1 user is in the ${stats.selectedMoodLabel} mood right now (${pct}%)`
            : `${count} users share your ${stats.selectedMoodLabel} mood right now (${pct}%)`;

        renderMoodGrid(stats.breakdown);
    }

    function renderMoodGrid(breakdown) {
        els.moodGrid.replaceChildren();
        breakdown.forEach(item => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "mood-card" + (item.key === state.selectedMood ? " active" : "");
            btn.setAttribute("role", "radio");
            btn.setAttribute("aria-checked", String(item.key === state.selectedMood));

            const iconCircle = document.createElement("span");
            iconCircle.className = "mood-icon-circle";
            iconCircle.appendChild(icons.create(item.key, 18));

            const nameEl = document.createElement("span");
            nameEl.className = "mood-card-name";
            nameEl.textContent = item.label;

            const countEl = document.createElement("span");
            countEl.className = "mood-card-count";
            countEl.textContent = `${item.count}`;

            btn.append(iconCircle, nameEl, countEl);
            btn.addEventListener("click", () => {
                state.selectedMood = item.key;
                shared.setSelectedMood(item.key);
                fetchMoodStats(item.key);
            });
            els.moodGrid.appendChild(btn);
        });
    }

    async function readErrorReason(response) {
        const raw = await response.text();
        try {
            const parsed = JSON.parse(raw);
            return parsed.reason || parsed.message || parsed.error || `HTTP ${response.status}`;
        } catch {
            return raw ? `HTTP ${response.status}: ${raw}` : `HTTP ${response.status}`;
        }
    }

    async function brewCoffee() {
        state.nickname = await shared.ensureUniqueNickname();
        state.currentBrew = null;
        els.brewButton.disabled = true;
        els.brewingLoader.classList.remove("hidden");
        els.resultCard.classList.add("hidden");

        const payload = {
            nickname: state.nickname,
            mood: state.selectedMood,
            temperature: state.temperature,
            caffeineLevel: state.caffeineLevel,
            milkPreference: els.milkSelect.value,
            flavorNotes: Array.from(state.flavorNotes),
            customCraving: els.customCraving.value.trim()
        };

        try {
            const response = await fetch("/coffee/brew", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });
            if (!response.ok) {
                throw new Error(await readErrorReason(response));
            }

            const brew = await response.json();
            state.currentBrew = brew;
            if (brew.nickname) {
                state.nickname = brew.nickname;
                localStorage.setItem(shared.KEYS.NICKNAME, brew.nickname);
            }

            displayBrewResult(brew);
            if (brew.moodStats) {
                applyMoodStats(brew.moodStats);
            }
            shared.addHistoryEntry({
                brewId: brew.brewId,
                nickname: brew.nickname,
                mood: brew.mood,
                temperature: brew.temperature,
                coffeeTitle: brew.coffeeTitle,
                recommendation: brew.recommendation,
                timestamp: Date.now()
            });
        } catch (err) {
            els.resultCard.classList.remove("hidden");
            els.resultActions.classList.add("hidden");
            els.baristaChatBox.classList.add("hidden");
            els.servedNickname.textContent = state.nickname;
            els.recipeTitle.textContent = "Brew Request Failed";
            els.recipeBody.replaceChildren();
            const p = document.createElement("p");
            p.className = "recipe-paragraph";
            p.textContent = err && err.message
                ? `Reason: ${err.message}`
                : "Unable to reach the barista server. Please verify Spring Boot is running and try again.";
            els.recipeBody.appendChild(p);
        } finally {
            els.brewButton.disabled = false;
            els.brewingLoader.classList.add("hidden");
        }
    }

    function displayBrewResult(brew) {
        els.resultCard.classList.remove("hidden");
        els.resultActions.classList.remove("hidden");
        els.baristaChatBox.classList.remove("hidden");
        els.servedNickname.textContent = brew.nickname;
        els.recipeTitle.textContent = brew.coffeeTitle || "Custom Brew";
        shared.renderFormattedRecipe(els.recipeBody, brew.recommendation);
        updateFavoriteButton();

        els.addToMenuBtn.replaceChildren(icons.create("database", 14), document.createTextNode(" Add to Menu"));
        els.addToMenuBtn.disabled = false;
        els.chatMessages.replaceChildren();
        appendChatBubble("bot", `Hello ${brew.nickname}. Your ${brew.coffeeTitle} is ready. Ask if you would like adjustments or pairings.`);
    }

    function updateFavoriteButton() {
        if (!state.currentBrew) return;
        const saved = shared.isFavorite(state.currentBrew.brewId);
        els.saveFavoriteBtn.replaceChildren(
            icons.create(saved ? "heart" : "bookmark", 14),
            document.createTextNode(saved ? " Saved" : " Save")
        );
    }

    function appendChatBubble(role, text) {
        const bubble = document.createElement("div");
        bubble.className = `chat-bubble ${role}`;
        bubble.textContent = text;
        els.chatMessages.appendChild(bubble);
        els.chatMessages.scrollTop = els.chatMessages.scrollHeight;
    }

    async function askBarista(questionText) {
        if (!questionText || !state.currentBrew) return;
        appendChatBubble("user", questionText);
        els.chatInput.value = "";
        els.chatSendBtn.disabled = true;

        try {
            const response = await fetch("/coffee/chat", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    nickname: state.nickname,
                    mood: state.selectedMood,
                    coffeeContext: state.currentBrew.recommendation,
                    question: questionText
                })
            });
            if (!response.ok) throw new Error(await readErrorReason(response));
            const data = await response.json();
            appendChatBubble("bot", data.reply);
        } catch (err) {
            appendChatBubble(
                "bot",
                err && err.message ? `Barista chat failed: ${err.message}` : "Unable to send your question right now."
            );
        } finally {
            els.chatSendBtn.disabled = false;
        }
    }

    function bindEvents() {
        els.tempOptions.addEventListener("click", e => {
            const btn = e.target.closest(".option-chip");
            if (!btn) return;
            els.tempOptions.querySelectorAll(".option-chip").forEach(b => b.classList.remove("active"));
            btn.classList.add("active");
            state.temperature = btn.dataset.value;
        });

        els.caffeineOptions.addEventListener("click", e => {
            const btn = e.target.closest(".option-chip");
            if (!btn) return;
            els.caffeineOptions.querySelectorAll(".option-chip").forEach(b => b.classList.remove("active"));
            btn.classList.add("active");
            state.caffeineLevel = btn.dataset.value;
        });

        els.flavorOptions.addEventListener("click", e => {
            const btn = e.target.closest(".flavor-chip");
            if (!btn) return;
            const flavor = btn.dataset.value;
            if (state.flavorNotes.has(flavor)) {
                state.flavorNotes.delete(flavor);
                btn.classList.remove("active");
            } else {
                state.flavorNotes.add(flavor);
                btn.classList.add("active");
            }
        });

        els.brewButton.addEventListener("click", brewCoffee);

        els.addToMenuBtn.addEventListener("click", async () => {
            if (!state.currentBrew) return;
            els.addToMenuBtn.disabled = true;
            try {
                const res = await fetch("/api/coffees", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        coffeeName: state.currentBrew.coffeeTitle,
                        customerNickname: state.currentBrew.nickname,
                        mood: state.currentBrew.mood,
                        temperature: state.currentBrew.temperature,
                        sugarLevel: "Regular",
                        priceInr: 190,
                        notes: els.milkSelect.value
                    })
                });
                if (!res.ok) throw new Error(await readErrorReason(res));
                els.addToMenuBtn.replaceChildren(icons.create("check", 14), document.createTextNode(" In Menu"));
            } catch {
                els.addToMenuBtn.disabled = false;
                els.addToMenuBtn.replaceChildren(icons.create("database", 14), document.createTextNode(" DB Unavailable"));
            }
        });

        els.saveFavoriteBtn.addEventListener("click", () => {
            if (!state.currentBrew) return;
            shared.toggleFavorite({
                brewId: state.currentBrew.brewId,
                nickname: state.currentBrew.nickname,
                mood: state.currentBrew.mood,
                temperature: state.currentBrew.temperature,
                coffeeTitle: state.currentBrew.coffeeTitle,
                recommendation: state.currentBrew.recommendation,
                timestamp: Date.now()
            });
            updateFavoriteButton();
        });

        els.copyRecipeBtn.addEventListener("click", async () => {
            if (!state.currentBrew) return;
            try {
                await navigator.clipboard.writeText(state.currentBrew.recommendation);
                els.copyRecipeBtn.replaceChildren(icons.create("check", 14), document.createTextNode(" Copied"));
                setTimeout(() => {
                    els.copyRecipeBtn.replaceChildren(icons.create("copy", 14), document.createTextNode(" Copy"));
                }, 1500);
            } catch {
                // Ignore clipboard errors.
            }
        });

        els.chatForm.addEventListener("submit", e => {
            e.preventDefault();
            askBarista(els.chatInput.value.trim());
        });
    }

    async function init() {
        decorateButtonsWithIcons();
        bindEvents();
        state.nickname = await shared.ensureUniqueNickname();
        await fetchMoodStats(state.selectedMood);
    }

    init();
})();
