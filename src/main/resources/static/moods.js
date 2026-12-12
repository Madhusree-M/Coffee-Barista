(() => {
    const shared = window.CafeShared;
    const icons = window.CafeIcons;

    shared.renderTopbar("moods");

    const state = {
        selectedMood: shared.getSelectedMood(),
        chartMode: "bar"
    };

    const els = {
        kpiTotalBrews: document.getElementById("kpiTotalBrews"),
        kpiTrendingMood: document.getElementById("kpiTrendingMood"),
        kpiSameMood: document.getElementById("kpiSameMood"),
        chartCardTitle: document.getElementById("chartCardTitle"),
        barModeBtn: document.getElementById("barModeBtn"),
        donutModeBtn: document.getElementById("donutModeBtn"),
        barChartView: document.getElementById("barChartView"),
        donutChartView: document.getElementById("donutChartView"),
        moodDonutSvg: document.getElementById("moodDonutSvg"),
        donutCenterIcon: document.getElementById("donutCenterIcon"),
        donutCenterCount: document.getElementById("donutCenterCount"),
        donutCenterLabel: document.getElementById("donutCenterLabel"),
        donutLegend: document.getElementById("donutLegend")
    };

    els.chartCardTitle.prepend(icons.create("barChart", 18));
    els.barModeBtn.prepend(icons.create("barChart", 14));
    els.donutModeBtn.prepend(icons.create("pieChart", 14));

    async function fetchMoodStats(mood = state.selectedMood) {
        try {
            const response = await fetch(`/coffee/mood-stats?mood=${encodeURIComponent(mood)}`);
            if (!response.ok) return;
            const stats = await response.json();
            renderStats(stats);
        } catch {
            // Keep view intact on transient errors.
        }
    }

    function selectMood(moodKey) {
        state.selectedMood = moodKey;
        shared.setSelectedMood(moodKey);
        fetchMoodStats(moodKey);
    }

    function renderStats(stats) {
        els.kpiTotalBrews.replaceChildren(
            icons.create("coffee", 20),
            document.createTextNode(String(stats.totalBrews))
        );
        els.kpiTrendingMood.replaceChildren(
            icons.create(stats.trendingMoodKey, 20),
            document.createTextNode(`${stats.trendingMoodLabel} (${stats.trendingMoodCount})`)
        );
        els.kpiSameMood.replaceChildren(
            icons.create("users", 20),
            document.createTextNode(`${stats.sameMoodCount} (${stats.sameMoodPercentage}%)`)
        );

        renderBarChart(stats);
        renderDonutChart(stats);
    }

    function renderBarChart(stats) {
        els.barChartView.replaceChildren();
        const maxCount = Math.max(1, ...stats.breakdown.map(b => b.count));

        stats.breakdown.forEach(item => {
            const isUserMood = item.key === state.selectedMood;
            const row = document.createElement("div");
            row.className = "bar-row" + (isUserMood ? " is-user-mood" : "");
            row.addEventListener("click", () => selectMood(item.key));

            const meta = document.createElement("div");
            meta.className = "bar-row-meta";

            const left = document.createElement("span");
            left.className = "bar-label-left";
            left.appendChild(icons.create(item.key, 15));
            left.appendChild(document.createTextNode(item.label));
            if (isUserMood) {
                const tag = document.createElement("span");
                tag.className = "you-tag";
                tag.textContent = "YOU";
                left.appendChild(tag);
            }

            const right = document.createElement("span");
            right.textContent = `${item.count} (${item.percentage}%)`;
            meta.append(left, right);

            const track = document.createElement("div");
            track.className = "bar-track";
            const fill = document.createElement("div");
            fill.className = "bar-fill";
            fill.style.width = `${Math.max(4, Math.round((item.count / maxCount) * 100))}%`;
            fill.style.background = item.color;
            track.appendChild(fill);

            row.append(meta, track);
            els.barChartView.appendChild(row);
        });
    }

    function setDonutCenter(iconName, countText, labelText) {
        els.donutCenterIcon.replaceChildren(icons.create(iconName, 22));
        els.donutCenterCount.textContent = countText;
        els.donutCenterLabel.textContent = labelText;
    }

    function renderDonutChart(stats) {
        const svg = els.moodDonutSvg;
        svg.replaceChildren();
        els.donutLegend.replaceChildren();

        const total = Math.max(1, stats.totalBrews);
        const radius = 82;
        const circumference = 2 * Math.PI * radius;
        let offset = 0;

        setDonutCenter("coffee", String(stats.totalBrews), "Total Brews");

        stats.breakdown.forEach(item => {
            const dashLength = (item.count / total) * circumference;

            const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
            circle.setAttribute("cx", "110");
            circle.setAttribute("cy", "110");
            circle.setAttribute("r", String(radius));
            circle.setAttribute("fill", "transparent");
            circle.setAttribute("stroke", item.color);
            circle.setAttribute("stroke-width", item.key === state.selectedMood ? "32" : "26");
            circle.setAttribute("stroke-dasharray", `${dashLength} ${circumference}`);
            circle.setAttribute("stroke-dashoffset", String(-offset));
            circle.setAttribute("class", "donut-segment");

            circle.addEventListener("mouseenter", () => {
                setDonutCenter(item.key, String(item.count), `${item.label} (${item.percentage}%)`);
            });
            circle.addEventListener("mouseleave", () => {
                setDonutCenter("coffee", String(stats.totalBrews), "Total Brews");
            });
            circle.addEventListener("click", () => selectMood(item.key));

            svg.appendChild(circle);
            offset += dashLength;

            const legendItem = document.createElement("div");
            legendItem.className = "legend-item";
            legendItem.addEventListener("click", () => selectMood(item.key));

            const left = document.createElement("span");
            left.className = "legend-left";
            const dot = document.createElement("span");
            dot.className = "legend-dot";
            dot.style.background = item.color;
            const text = document.createElement("span");
            text.textContent = item.label;
            left.append(dot, text);

            const count = document.createElement("strong");
            count.textContent = String(item.count);

            legendItem.append(left, count);
            els.donutLegend.appendChild(legendItem);
        });
    }

    document.querySelectorAll(".toggle-btn").forEach(btn => {
        btn.addEventListener("click", () => {
            document.querySelectorAll(".toggle-btn").forEach(b => b.classList.remove("active"));
            btn.classList.add("active");
            state.chartMode = btn.dataset.chart;
            els.barChartView.classList.toggle("hidden", state.chartMode !== "bar");
            els.donutChartView.classList.toggle("hidden", state.chartMode !== "donut");
        });
    });

    fetchMoodStats(state.selectedMood);
    setInterval(() => fetchMoodStats(state.selectedMood), 25000);
})();
