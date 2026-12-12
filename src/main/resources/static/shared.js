(() => {
    const KEYS = {
        NICKNAME: "coffeeBarista.nickname",
        SELECTED_MOOD: "coffeeBarista.selectedMood",
        HISTORY: "coffeeBarista.history",
        FAVORITES: "coffeeBarista.favorites",
        CHEERED: "coffeeBarista.cheeredIds"
    };

    const NAV_ITEMS = [
        { id: "home", label: "Story", href: "/", icon: "coffee" },
        { id: "craft", label: "Make Your Coffee", href: "/craft.html", icon: "sparkles" },
        { id: "brew", label: "Brew Studio", href: "/brew.html", icon: "sliders" },
        { id: "menu", label: "Custom Menu", href: "/menu.html", icon: "database" },
        { id: "moods", label: "Mood Analytics", href: "/moods.html", icon: "barChart" },
        { id: "counter", label: "Café Counter", href: "/counter.html", icon: "users" },
        { id: "passport", label: "Passport", href: "/passport.html", icon: "award" }
    ];

    function safeJsonParse(raw, fallback) {
        try {
            return raw ? JSON.parse(raw) : fallback;
        } catch {
            return fallback;
        }
    }

    function saveJson(key, value) {
        localStorage.setItem(key, JSON.stringify(value));
    }

    function getSelectedMood() {
        return localStorage.getItem(KEYS.SELECTED_MOOD) || "sleepy";
    }

    function setSelectedMood(moodKey) {
        localStorage.setItem(KEYS.SELECTED_MOOD, moodKey);
    }

    function getHistory() {
        return safeJsonParse(localStorage.getItem(KEYS.HISTORY), []);
    }

    function addHistoryEntry(entry) {
        const list = getHistory();
        list.unshift(entry);
        saveJson(KEYS.HISTORY, list.slice(0, 20));
    }

    function getFavorites() {
        return safeJsonParse(localStorage.getItem(KEYS.FAVORITES), []);
    }

    function toggleFavorite(entry) {
        const list = getFavorites();
        const idx = list.findIndex(item => item.brewId === entry.brewId);
        if (idx >= 0) {
            list.splice(idx, 1);
            saveJson(KEYS.FAVORITES, list);
            return false;
        }
        list.unshift(entry);
        saveJson(KEYS.FAVORITES, list.slice(0, 20));
        return true;
    }

    function isFavorite(brewId) {
        return getFavorites().some(item => item.brewId === brewId);
    }

    function getCheeredIds() {
        return new Set(safeJsonParse(localStorage.getItem(KEYS.CHEERED), []));
    }

    function markCheered(brewId) {
        const set = getCheeredIds();
        set.add(brewId);
        saveJson(KEYS.CHEERED, Array.from(set));
    }

    async function ensureUniqueNickname() {
        const existing = localStorage.getItem(KEYS.NICKNAME);
        if (existing) {
            return existing;
        }
        try {
            const response = await fetch("/coffee/nickname", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ preferredName: "", previousNickname: "" })
            });
            if (!response.ok) throw new Error("Nickname request failed");
            const data = await response.json();
            localStorage.setItem(KEYS.NICKNAME, data.nickname);
            return data.nickname;
        } catch {
            const fallback = "FilterKaapiGuest";
            localStorage.setItem(KEYS.NICKNAME, fallback);
            return fallback;
        }
    }

    function renderTopbar(activeId) {
        const host = document.getElementById("appTopbar");
        if (!host) return;

        host.className = "topbar";
        host.replaceChildren();

        const inner = document.createElement("div");
        inner.className = "topbar-inner";

        const brandLink = document.createElement("a");
        brandLink.href = "/";
        brandLink.className = "brand";

        const iconWrap = document.createElement("span");
        iconWrap.className = "brand-mark";
        iconWrap.appendChild(window.CafeIcons.create("coffee", 20));

        const titleEl = document.createElement("span");
        titleEl.className = "logo";
        titleEl.textContent = "Coffee Barista";

        brandLink.append(iconWrap, titleEl);

        const nav = document.createElement("nav");
        nav.className = "topnav";
        nav.setAttribute("aria-label", "Primary navigation");

        NAV_ITEMS.forEach(item => {
            const link = document.createElement("a");
            link.href = item.href;
            link.className = "nav-link" + (item.id === activeId ? " active" : "");
            link.appendChild(window.CafeIcons.create(item.icon, 15));
            const label = document.createElement("span");
            label.textContent = item.label;
            link.appendChild(label);
            nav.appendChild(link);
        });

        inner.append(brandLink, nav);
        host.appendChild(inner);
    }

    function formatTimeAgo(epochMs) {
        const diffSec = Math.max(0, Math.floor((Date.now() - epochMs) / 1000));
        if (diffSec < 45) return "just now";
        const mins = Math.floor(diffSec / 60);
        if (mins < 60) return `${mins}m ago`;
        const hrs = Math.floor(mins / 60);
        return `${hrs}h ago`;
    }

    function renderFormattedRecipe(container, text) {
        container.replaceChildren();
        const lines = (text || "").split(/\r?\n/);
        let currentList = null;

        const flushList = () => {
            if (currentList) {
                container.appendChild(currentList);
                currentList = null;
            }
        };

        lines.forEach(rawLine => {
            const line = rawLine.replace(/\*\*/g, "").trim();
            if (!line) {
                flushList();
                return;
            }
            if (/^[-*]\s+/.test(line)) {
                if (!currentList) {
                    currentList = document.createElement("ul");
                    currentList.className = "recipe-list";
                }
                const li = document.createElement("li");
                li.textContent = line.replace(/^[-*]\s+/, "");
                currentList.appendChild(li);
                return;
            }

            flushList();
            if (/^(coffee name|ingredients|why it matches your mood|quick preparation|barista pairing tip)/i.test(line)) {
                const heading = document.createElement("div");
                heading.className = "recipe-section-heading";
                heading.textContent = line;
                container.appendChild(heading);
            } else {
                const p = document.createElement("p");
                p.className = "recipe-paragraph";
                p.textContent = line;
                container.appendChild(p);
            }
        });
        flushList();
    }

    window.CafeShared = {
        KEYS,
        renderTopbar,
        ensureUniqueNickname,
        getSelectedMood,
        setSelectedMood,
        getHistory,
        addHistoryEntry,
        getFavorites,
        toggleFavorite,
        isFavorite,
        getCheeredIds,
        markCheered,
        formatTimeAgo,
        renderFormattedRecipe
    };
})();
