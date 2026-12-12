(() => {
    const shared = window.CafeShared;
    const icons = window.CafeIcons;

    shared.renderTopbar("counter");

    const els = {
        liveFeed: document.getElementById("liveFeed"),
        refreshStatsBtn: document.getElementById("refreshStatsBtn")
    };

    els.refreshStatsBtn.prepend(icons.create("refresh", 14));

    async function loadCounter() {
        try {
            const response = await fetch(`/coffee/mood-stats?mood=${encodeURIComponent(shared.getSelectedMood())}`);
            if (!response.ok) return;
            const stats = await response.json();
            renderFeed(stats.recentBrews || []);
        } catch {
            // Keep existing items.
        }
    }

    function renderFeed(recentBrews) {
        els.liveFeed.replaceChildren();
        if (recentBrews.length === 0) {
            const empty = document.createElement("p");
            empty.className = "empty-state";
            empty.textContent = "No brews recorded yet.";
            els.liveFeed.appendChild(empty);
            return;
        }

        const cheeredIds = shared.getCheeredIds();
        recentBrews.forEach(item => {
            const card = document.createElement("div");
            card.className = "feed-item";

            const main = document.createElement("div");
            main.className = "feed-main";

            const iconBadge = document.createElement("span");
            iconBadge.className = "icon-badge";
            iconBadge.appendChild(icons.create(item.mood, 16));

            const textWrap = document.createElement("div");
            const nick = document.createElement("div");
            nick.className = "feed-nick";
            nick.textContent = item.nickname;

            const detail = document.createElement("div");
            detail.className = "feed-detail";
            detail.textContent = item.coffeeTitle;

            const meta = document.createElement("div");
            meta.className = "feed-meta";
            meta.textContent = `${item.moodLabel} • ${item.temperature} • ${shared.formatTimeAgo(item.timestampEpochMs)}`;

            textWrap.append(nick, detail, meta);
            main.append(iconBadge, textWrap);

            const cheersBtn = document.createElement("button");
            cheersBtn.type = "button";
            const isCheered = cheeredIds.has(item.id);
            cheersBtn.className = "cheers-btn" + (isCheered ? " cheered" : "");
            cheersBtn.append(icons.create("coffee", 14), document.createTextNode(String(item.cheers)));
            cheersBtn.addEventListener("click", () => handleCheers(item.id, cheersBtn));

            card.append(main, cheersBtn);
            els.liveFeed.appendChild(card);
        });
    }

    async function handleCheers(brewId, btn) {
        if (shared.getCheeredIds().has(brewId)) return;
        try {
            const res = await fetch(`/coffee/cheers/${encodeURIComponent(brewId)}`, { method: "POST" });
            if (!res.ok) return;
            const data = await res.json();
            shared.markCheered(brewId);
            btn.classList.add("cheered");
            btn.replaceChildren(icons.create("coffee", 14), document.createTextNode(String(data.cheers)));
        } catch {
            // Ignore transient error.
        }
    }

    els.refreshStatsBtn.addEventListener("click", loadCounter);
    loadCounter();
    setInterval(loadCounter, 25000);
})();
