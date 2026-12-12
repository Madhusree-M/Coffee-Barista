(() => {
    const shared = window.CafeShared;
    const icons = window.CafeIcons;

    shared.renderTopbar("passport");

    let activeTab = "history";

    const els = {
        passportHeading: document.getElementById("passportHeading"),
        stampsRow: document.getElementById("stampsRow"),
        passportList: document.getElementById("passportList"),
        passportPreviewCard: document.getElementById("passportPreviewCard"),
        previewNick: document.getElementById("previewNick"),
        previewTitle: document.getElementById("previewTitle"),
        previewBody: document.getElementById("previewBody")
    };

    function renderPassport() {
        const history = shared.getHistory();
        const favorites = shared.getFavorites();
        const earned = Math.min(5, history.length);

        els.passportHeading.replaceChildren(
            icons.create("award", 18),
            document.createTextNode(
                history.length >= 5
                    ? `Certified Kaapi Legend (${history.length} brews)`
                    : `Loyalty Stamps (${earned}/5)`
            )
        );

        els.stampsRow.replaceChildren();
        for (let i = 0; i < 5; i++) {
            const slot = document.createElement("div");
            slot.className = "stamp-slot" + (i < earned ? " earned" : "");
            if (i < earned) {
                slot.appendChild(icons.create("coffee", 20));
            } else {
                slot.textContent = String(i + 1);
            }
            els.stampsRow.appendChild(slot);
        }

        const list = activeTab === "favorites" ? favorites : history;
        els.passportList.replaceChildren();
        if (list.length === 0) {
            const empty = document.createElement("p");
            empty.className = "empty-state";
            empty.textContent = activeTab === "favorites"
                ? "No saved favorites yet."
                : "No brews recorded yet.";
            els.passportList.appendChild(empty);
            return;
        }

        list.forEach(item => {
            const row = document.createElement("div");
            row.className = "passport-item";

            const title = document.createElement("div");
            title.className = "passport-item-title";
            title.textContent = item.coffeeTitle;

            const meta = document.createElement("div");
            meta.className = "passport-item-meta";
            meta.textContent = `${item.mood} • ${item.temperature} • ${shared.formatTimeAgo(item.timestamp)}`;

            row.append(title, meta);
            row.addEventListener("click", () => {
                els.passportPreviewCard.classList.remove("hidden");
                els.previewNick.textContent = item.nickname;
                els.previewTitle.textContent = item.coffeeTitle;
                shared.renderFormattedRecipe(els.previewBody, item.recommendation);
                els.passportPreviewCard.scrollIntoView({ behavior: "smooth", block: "nearest" });
            });
            els.passportList.appendChild(row);
        });
    }

    document.querySelectorAll(".tab-btn").forEach(btn => {
        btn.addEventListener("click", () => {
            document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
            btn.classList.add("active");
            activeTab = btn.dataset.tab;
            renderPassport();
        });
    });

    renderPassport();
})();
