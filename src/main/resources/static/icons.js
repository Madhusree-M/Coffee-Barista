(() => {
    const SVG_NS = "http://www.w3.org/2000/svg";

    const PATHS = {
        coffee: [
            '<path d="M17 8h1a4 4 0 1 1 0 8h-1"/>',
            '<path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z"/>',
            '<line x1="6" y1="2" x2="6" y2="4"/>',
            '<line x1="10" y1="2" x2="10" y2="4"/>',
            '<line x1="14" y1="2" x2="14" y2="4"/>'
        ],
        sleepy: [
            '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>'
        ],
        happy: [
            '<circle cx="12" cy="12" r="9"/>',
            '<path d="M8 14s1.5 2 4 2 4-2 4-2"/>',
            '<line x1="9" y1="9" x2="9.01" y2="9"/>',
            '<line x1="15" y1="9" x2="15.01" y2="9"/>'
        ],
        stressed: [
            '<path d="M17.7 7.7a2.5 2.5 0 1 1 1.8 4.3H2"/>',
            '<path d="M9.6 4.6A2 2 0 1 1 11 8H2"/>',
            '<path d="M12.6 19.4A2 2 0 1 0 14 16H2"/>'
        ],
        bored: [
            '<circle cx="12" cy="12" r="9"/>',
            '<line x1="9" y1="15" x2="15" y2="15"/>',
            '<line x1="9" y1="9" x2="9.01" y2="9"/>',
            '<line x1="15" y1="9" x2="15.01" y2="9"/>'
        ],
        energetic: [
            '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>'
        ],
        focused: [
            '<circle cx="12" cy="12" r="9"/>',
            '<circle cx="12" cy="12" r="5"/>',
            '<circle cx="12" cy="12" r="1"/>'
        ],
        cozy: [
            '<path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242"/>',
            '<path d="M8 19v2"/>',
            '<path d="M12 17v2"/>',
            '<path d="M16 19v2"/>'
        ],
        creative: [
            '<path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/>'
        ],
        flame: [
            '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>'
        ],
        snowflake: [
            '<line x1="2" y1="12" x2="22" y2="12"/>',
            '<line x1="12" y1="2" x2="12" y2="22"/>',
            '<path d="m20 16-4-4 4-4"/>',
            '<path d="m4 8 4 4-4 4"/>',
            '<path d="m16 4-4 4-4-4"/>',
            '<path d="m8 20 4-4 4 4"/>'
        ],
        sliders: [
            '<line x1="4" y1="21" x2="4" y2="14"/>',
            '<line x1="4" y1="10" x2="4" y2="3"/>',
            '<line x1="12" y1="21" x2="12" y2="12"/>',
            '<line x1="12" y1="8" x2="12" y2="3"/>',
            '<line x1="20" y1="21" x2="20" y2="16"/>',
            '<line x1="20" y1="12" x2="20" y2="3"/>',
            '<line x1="2" y1="14" x2="6" y2="14"/>',
            '<line x1="10" y1="8" x2="14" y2="8"/>',
            '<line x1="18" y1="16" x2="22" y2="16"/>'
        ],
        barChart: [
            '<line x1="12" y1="20" x2="12" y2="10"/>',
            '<line x1="18" y1="20" x2="18" y2="4"/>',
            '<line x1="6" y1="20" x2="6" y2="16"/>'
        ],
        pieChart: [
            '<path d="M21.21 15.89A10 10 0 1 1 8 2.83"/>',
            '<path d="M22 12A10 10 0 0 0 12 2v10z"/>'
        ],
        users: [
            '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/>',
            '<circle cx="9" cy="7" r="4"/>',
            '<path d="M22 21v-2a4 4 0 0 0-3-3.87"/>',
            '<path d="M16 3.13a4 4 0 0 1 0 7.75"/>'
        ],
        bookmark: [
            '<path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/>'
        ],
        copy: [
            '<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/>',
            '<path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>'
        ],
        refresh: [
            '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/>',
            '<path d="M21 3v5h-5"/>',
            '<path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/>',
            '<path d="M8 16H3v5"/>'
        ],
        award: [
            '<circle cx="12" cy="8" r="6"/>',
            '<path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/>'
        ],
        send: [
            '<path d="m22 2-7 20-4-9-9-4Z"/>',
            '<path d="M22 2 11 13"/>'
        ],
        play: [
            '<polygon points="6 3 20 12 6 21 6 3"/>'
        ],
        pause: [
            '<rect x="14" y="4" width="4" height="16" rx="1"/>',
            '<rect x="6" y="4" width="4" height="16" rx="1"/>'
        ],
        arrowRight: [
            '<line x1="5" y1="12" x2="19" y2="12"/>',
            '<polyline points="12 5 19 12 12 19"/>'
        ],
        check: [
            '<polyline points="20 6 9 17 4 12"/>'
        ],
        message: [
            '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>'
        ],
        heart: [
            '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>'
        ],
        database: [
            '<ellipse cx="12" cy="5" rx="9" ry="3"/>',
            '<path d="M3 5v14a9 3 0 0 0 18 0V5"/>',
            '<path d="M3 12a9 3 0 0 0 18 0"/>'
        ],
        plus: [
            '<line x1="12" y1="5" x2="12" y2="19"/>',
            '<line x1="5" y1="12" x2="19" y2="12"/>'
        ],
        edit: [
            '<path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>',
            '<path d="m15 5 4 4"/>'
        ],
        trash: [
            '<path d="M3 6h18"/>',
            '<path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/>',
            '<path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>'
        ],
        search: [
            '<circle cx="11" cy="11" r="8"/>',
            '<path d="m21 21-4.3-4.3"/>'
        ],
        droplet: [
            '<path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/>'
        ],
        sparkles: [
            '<path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/>'
        ]
    };

    function createIcon(name, size = 16, className = "") {
        const svg = document.createElementNS(SVG_NS, "svg");
        svg.setAttribute("viewBox", "0 0 24 24");
        svg.setAttribute("width", String(size));
        svg.setAttribute("height", String(size));
        svg.setAttribute("fill", "none");
        svg.setAttribute("stroke", "currentColor");
        svg.setAttribute("stroke-width", "1.85");
        svg.setAttribute("stroke-linecap", "round");
        svg.setAttribute("stroke-linejoin", "round");
        svg.setAttribute("aria-hidden", "true");
        if (className) {
            svg.setAttribute("class", className);
        }
        const shapes = PATHS[name] || PATHS.coffee;
        svg.innerHTML = shapes.join("");
        return svg;
    }

    window.CafeIcons = {
        create: createIcon
    };
})();
