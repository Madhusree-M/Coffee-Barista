(() => {
    const shared = window.CafeShared;
    const icons = window.CafeIcons;

    shared.renderTopbar("craft");

    const CUPS = [
        { id: "porcelain", name: "Ivory Porcelain", accent: "#d7b476" },
        { id: "glass", name: "Double-Wall Glass", accent: "#dce8f0" },
        { id: "terracotta", name: "Terracotta Kulhad", accent: "#b85d38" },
        { id: "obsidian", name: "Matte Obsidian", accent: "#c77d48" }
    ];

    const SAUCERS = [
        { id: "walnut", name: "Walnut Wood" },
        { id: "marble", name: "Carrara Marble" },
        { id: "ceramic", name: "Classic Porcelain" },
        { id: "brass", name: "Brushed Brass" }
    ];

    const MILKS = [
        { id: "dairy", name: "Whole Dairy", color: [252, 246, 236] },
        { id: "oat", name: "Creamy Oat", color: [243, 230, 206] },
        { id: "almond", name: "Roasted Almond", color: [244, 234, 217] },
        { id: "coconut", name: "Coconut Cream", color: [255, 253, 249] }
    ];

    const SUGARS = [
        { id: "white", name: "White Crystal", color: "#ffffff" },
        { id: "brown", name: "Cane Brown", color: "#d69853" },
        { id: "jaggery", name: "Palm Jaggery", color: "#a65d24" },
        { id: "none", name: "Zero Sugar", color: "#cfc5b9" }
    ];

    const LATTE_ARTS = [
        { id: "rosetta", name: "Heart & Rosetta" },
        { id: "fern", name: "Twin Fern Leaves" },
        { id: "wreath", name: "Heart Wreath" },
        { id: "swirl", name: "Velvet Swirl" }
    ];

    const TOPPINGS = [
        { id: "cinnamon", name: "Cinnamon Dust" },
        { id: "cocoa", name: "Cocoa Powder" },
        { id: "caramel", name: "Caramel Drizzle" },
        { id: "hazelnut", name: "Crushed Hazelnut" },
        { id: "whipped", name: "Whipped Cream" }
    ];

    const state = {
        cupId: "porcelain",
        saucerId: "walnut",
        milkId: "dairy",
        sugarType: "white",
        latteArt: "rosetta",
        toppings: new Set(),
        espressoLevel: 0,      // 0..0.55
        milkLevel: 0,          // 0..0.55
        sugarCubes: 0,         // 0..4
        pouringEspresso: false,
        pouringMilk: false,
        served: false,
        artBloom: 0,
        renderedEspresso: 0,
        renderedMilk: 0,
        cupDropAnim: 1,
        saucerSlideAnim: 1,
        fallingCrystals: [],
        surfaceRipples: [],
        toppingBurstTime: 0,
        servedTime: 0,
        score: 0
    };

    const canvas = document.getElementById("craftCanvas");
    const ctx = canvas.getContext("2d");

    const els = {
        cupGrid: document.getElementById("cupGrid"),
        saucerGrid: document.getElementById("saucerGrid"),
        milkRow: document.getElementById("milkRow"),
        sugarRow: document.getElementById("sugarRow"),
        artGrid: document.getElementById("artGrid"),
        toppingRow: document.getElementById("toppingRow"),
        holdEspressoBtn: document.getElementById("holdEspressoBtn"),
        quickEspressoBtn: document.getElementById("quickEspressoBtn"),
        holdMilkBtn: document.getElementById("holdMilkBtn"),
        quickMilkBtn: document.getElementById("quickMilkBtn"),
        addSugarBtn: document.getElementById("addSugarBtn"),
        serveBtn: document.getElementById("serveBtn"),
        resetBtn: document.getElementById("resetBtn"),
        saveDbBtn: document.getElementById("saveDbBtn"),
        customDrinkName: document.getElementById("customDrinkName"),
        espressoBar: document.getElementById("espressoBar"),
        milkBar: document.getElementById("milkBar"),
        sugarCountBadge: document.getElementById("sugarCountBadge"),
        scoreValue: document.getElementById("scoreValue"),
        rankLabel: document.getElementById("rankLabel"),
        craftToast: document.getElementById("craftToast"),
        servedBanner: document.getElementById("servedBanner"),
        servedSummary: document.getElementById("servedSummary")
    };

    let width = 640;
    let height = 560;
    let dpr = 1;

    function clamp01(v) {
        return Math.max(0, Math.min(1, v));
    }

    function lerp(a, b, t) {
        return a + (b - a) * t;
    }

    function lerpColor(c1, c2, t) {
        const k = clamp01(t);
        return `rgb(${Math.round(lerp(c1[0], c2[0], k))}, ${Math.round(lerp(c1[1], c2[1], k))}, ${Math.round(lerp(c1[2], c2[2], k))})`;
    }

    function seeded(i, salt = 1) {
        const x = Math.sin((i + 1) * 97.3 + salt * 211.7) * 43758.5453;
        return x - Math.floor(x);
    }

    function resizeCanvas() {
        const rect = canvas.getBoundingClientRect();
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        width = Math.max(300, rect.width);
        height = Math.max(360, rect.height);
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function calculateScore() {
        let score = 10; // Base for picking cup & saucer
        if (state.espressoLevel >= 0.25 && state.espressoLevel <= 0.45) {
            score += 30;
        } else if (state.espressoLevel > 0.05) {
            score += 18;
        }
        const totalFill = state.espressoLevel + state.milkLevel;
        if (state.milkLevel >= 0.25 && totalFill >= 0.72 && totalFill <= 0.94) {
            score += 30;
        } else if (state.milkLevel > 0.05) {
            score += 16;
        }
        if (state.sugarType === "none" || (state.sugarCubes >= 1 && state.sugarCubes <= 3)) {
            score += 10;
        } else if (state.sugarCubes > 3) {
            score += 5;
        }
        if (state.artBloom > 0.2) {
            score += 10;
        }
        if (state.toppings.size > 0) {
            score += 10;
        }
        state.score = Math.min(100, score);

        els.scoreValue.textContent = `${state.score}/100`;
        if (state.score >= 90) {
            els.rankLabel.textContent = "Master Barista";
        } else if (state.score >= 65) {
            els.rankLabel.textContent = "Latte Artist";
        } else if (state.score >= 35) {
            els.rankLabel.textContent = "Skilled Pourer";
        } else {
            els.rankLabel.textContent = "Apprentice";
        }
    }

    function showToast(msg) {
        els.craftToast.textContent = msg;
        els.craftToast.classList.remove("hidden");
    }

    function hideToast() {
        els.craftToast.classList.add("hidden");
    }

    function updateMeters() {
        const espPct = Math.round((state.espressoLevel / 0.5) * 100);
        const totalPct = Math.round(((state.espressoLevel + state.milkLevel) / 0.96) * 100);
        els.espressoBar.style.width = `${Math.min(100, espPct)}%`;
        els.milkBar.style.width = `${Math.min(100, totalPct)}%`;
        els.sugarCountBadge.textContent = state.sugarType === "none"
            ? "Zero Sugar"
            : `${state.sugarCubes} / 4 cubes`;
        calculateScore();
    }

    function drawStudioTable(cx, tableY) {
        const bg = ctx.createRadialGradient(cx, height * 0.44, 30, cx, height * 0.44, Math.max(width, height) * 0.8);
        bg.addColorStop(0, "#3b2316");
        bg.addColorStop(0.55, "#23130c");
        bg.addColorStop(1, "#120905");
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, width, height);

        const tableGrad = ctx.createLinearGradient(0, tableY, 0, height);
        tableGrad.addColorStop(0, "#472919");
        tableGrad.addColorStop(0.3, "#321b10");
        tableGrad.addColorStop(1, "#190c06");
        ctx.fillStyle = tableGrad;
        ctx.fillRect(0, tableY, width, height - tableY);

        ctx.strokeStyle = "rgba(240, 190, 134, 0.16)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(0, tableY);
        ctx.lineTo(width, tableY);
        ctx.stroke();
    }

    function drawSaucer(cx, bottomY, scale) {
        const slideOffset = lerp(-120 * scale, 0, state.saucerSlideAnim);
        ctx.save();
        ctx.translate(slideOffset, 0);

        // Contact shadow
        ctx.fillStyle = "rgba(0, 0, 0, 0.5)";
        ctx.beginPath();
        ctx.ellipse(cx + 4 * scale, bottomY + 20 * scale, 162 * scale, 32 * scale, 0, 0, Math.PI * 2);
        ctx.fill();

        const rx = 152 * scale;
        const ry = 29 * scale;
        const sy = bottomY + 10 * scale;

        if (state.saucerId === "walnut") {
            const grad = ctx.createLinearGradient(cx - rx, sy, cx + rx, sy);
            grad.addColorStop(0, "#63361c");
            grad.addColorStop(0.4, "#9d5f36");
            grad.addColorStop(0.75, "#784222");
            grad.addColorStop(1, "#4a2511");
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.ellipse(cx, sy, rx, ry, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = "rgba(255, 224, 185, 0.24)";
            ctx.lineWidth = 1.5 * scale;
            ctx.stroke();
        } else if (state.saucerId === "marble") {
            const grad = ctx.createLinearGradient(cx - rx, sy, cx + rx, sy);
            grad.addColorStop(0, "#d8d6d2");
            grad.addColorStop(0.45, "#f7f6f4");
            grad.addColorStop(1, "#c7c4be");
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.ellipse(cx, sy, rx, ry, 0, 0, Math.PI * 2);
            ctx.fill();

            // Subtle grey marble veins
            ctx.save();
            ctx.clip();
            ctx.strokeStyle = "rgba(130, 128, 124, 0.35)";
            ctx.lineWidth = 1.6 * scale;
            ctx.beginPath();
            ctx.moveTo(cx - rx * 0.7, sy - 10 * scale);
            ctx.quadraticCurveTo(cx - 10 * scale, sy + 6 * scale, cx + rx * 0.8, sy - 4 * scale);
            ctx.stroke();
            ctx.restore();

            ctx.strokeStyle = "#d4af68";
            ctx.lineWidth = 2.2 * scale;
            ctx.beginPath();
            ctx.ellipse(cx, sy, rx - 2 * scale, ry - 1 * scale, 0, 0, Math.PI * 2);
            ctx.stroke();
        } else if (state.saucerId === "brass") {
            const grad = ctx.createLinearGradient(cx - rx, sy, cx + rx, sy);
            grad.addColorStop(0, "#8f692a");
            grad.addColorStop(0.35, "#efd089");
            grad.addColorStop(0.65, "#c59846");
            grad.addColorStop(1, "#79561e");
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.ellipse(cx, sy, rx, ry, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = "rgba(255, 245, 212, 0.45)";
            ctx.lineWidth = 1.8 * scale;
            ctx.stroke();
        } else {
            // Classic ceramic
            const grad = ctx.createLinearGradient(cx - rx, sy, cx + rx, sy);
            grad.addColorStop(0, "#d5c7b5");
            grad.addColorStop(0.35, "#fffdf9");
            grad.addColorStop(0.75, "#efe4d5");
            grad.addColorStop(1, "#c4b39e");
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.ellipse(cx, sy, rx, ry, 0, 0, Math.PI * 2);
            ctx.fill();
        }

        // Saucer inner recess
        ctx.fillStyle = "rgba(20, 10, 5, 0.22)";
        ctx.beginPath();
        ctx.ellipse(cx, sy - 2 * scale, 82 * scale, 15 * scale, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }

    function drawLatteArt(cx, surfaceY, rx, ry, scale) {
        const bloom = state.artBloom;
        if (bloom <= 0.02) return;

        ctx.save();
        ctx.translate(cx, surfaceY + 1 * scale);
        ctx.scale(bloom * scale, bloom * 0.34 * scale);

        const drawMiniHeart = (hx, hy, sz, rot = 0) => {
            ctx.save();
            ctx.translate(hx, hy);
            ctx.rotate(rot);
            ctx.fillStyle = "rgba(255, 250, 242, 0.94)";
            ctx.beginPath();
            ctx.moveTo(0, sz * 0.55);
            ctx.bezierCurveTo(-sz * 0.95, -sz * 0.2, -sz * 0.95, -sz * 0.9, 0, -sz * 0.35);
            ctx.bezierCurveTo(sz * 0.95, -sz * 0.9, sz * 0.95, -sz * 0.2, 0, sz * 0.55);
            ctx.fill();
            ctx.restore();
        };

        if (state.latteArt === "rosetta") {
            // Inspired by top hanging plate: feathered leaves + heart crown + two side mini hearts
            for (let i = 0; i < 6; i++) {
                const y = 34 - i * 11;
                const w = 44 - i * 4.5;
                ctx.fillStyle = "rgba(255, 249, 240, 0.9)";
                ctx.beginPath();
                ctx.ellipse(-w * 0.45, y, w * 0.48, 5.5, -0.22, 0, Math.PI * 2);
                ctx.ellipse(w * 0.45, y, w * 0.48, 5.5, 0.22, 0, Math.PI * 2);
                ctx.fill();
            }
            drawMiniHeart(0, -34, 24, 0);
            drawMiniHeart(-46, -24, 11, -0.35);
            drawMiniHeart(46, -24, 11, 0.35);
        } else if (state.latteArt === "fern") {
            // Inspired by bottom-left plate: twin delicate feathered fern fronds
            [-22, 24].forEach((offsetX, frondIdx) => {
                const count = frondIdx === 0 ? 7 : 6;
                const hScale = frondIdx === 0 ? 1 : 0.85;
                for (let i = 0; i < count; i++) {
                    const fy = (36 - i * 11.5) * hScale;
                    const fw = (22 - i * 1.8) * hScale;
                    ctx.fillStyle = "rgba(255, 249, 240, 0.92)";
                    ctx.beginPath();
                    ctx.ellipse(offsetX - fw * 0.55, fy, fw * 0.58, 4.4, -0.35, 0, Math.PI * 2);
                    ctx.ellipse(offsetX + fw * 0.55, fy, fw * 0.58, 4.4, 0.35, 0, Math.PI * 2);
                    ctx.fill();
                }
                drawMiniHeart(offsetX, -42 * hScale, 11 * hScale, 0);
            });
        } else if (state.latteArt === "wreath") {
            // Inspired by bottom-right plate: swirling double ring of hearts
            for (let i = 0; i < 12; i++) {
                const ang = (i / 12) * Math.PI * 2;
                const r = 48;
                drawMiniHeart(Math.cos(ang) * r, Math.sin(ang) * r, 10, ang + Math.PI * 0.5);
            }
            for (let i = 0; i < 7; i++) {
                const ang = (i / 7) * Math.PI * 2 + 0.3;
                const r = 23;
                drawMiniHeart(Math.cos(ang) * r, Math.sin(ang) * r, 8, ang + Math.PI * 0.5);
            }
        } else {
            // Velvet swirl
            ctx.strokeStyle = "rgba(255, 249, 240, 0.92)";
            ctx.lineWidth = 7;
            ctx.lineCap = "round";
            ctx.beginPath();
            for (let t = 0; t <= 42; t++) {
                const ang = t * 0.32;
                const rad = t * 1.4;
                const x = Math.cos(ang) * rad;
                const y = Math.sin(ang) * rad;
                if (t === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
            }
            ctx.stroke();
        }

        ctx.restore();
    }

    function drawToppings(cx, surfaceY, rimRx, rimRy, scale) {
        if (state.toppings.size === 0) return;

        // Whipped cream peak sits gently in center
        if (state.toppings.has("whipped")) {
            ctx.save();
            for (let layer = 0; layer < 3; layer++) {
                const rX = (38 - layer * 10) * scale;
                const rY = (14 - layer * 3) * scale;
                const ly = surfaceY - (6 + layer * 10) * scale;
                const grad = ctx.createRadialGradient(cx - 8 * scale, ly - 4 * scale, 2, cx, ly, rX);
                grad.addColorStop(0, "#ffffff");
                grad.addColorStop(1, "#eadfcf");
                ctx.fillStyle = grad;
                ctx.beginPath();
                ctx.ellipse(cx, ly, rX, rY, 0, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();
        }

        // Caramel drizzle lattice
        if (state.toppings.has("caramel")) {
            ctx.save();
            ctx.strokeStyle = "rgba(198, 108, 28, 0.88)";
            ctx.lineWidth = 2.6 * scale;
            ctx.lineCap = "round";
            for (let i = -2; i <= 2; i++) {
                const yOff = i * 5.2 * scale;
                ctx.beginPath();
                ctx.moveTo(cx - 56 * scale, surfaceY + yOff);
                ctx.quadraticCurveTo(cx, surfaceY + yOff + (i % 2 === 0 ? 6 : -6) * scale, cx + 56 * scale, surfaceY + yOff);
                ctx.stroke();
            }
            ctx.restore();
        }

        // Cinnamon, Cocoa, or Crushed Hazelnut particles across the top
        if (state.toppings.has("cinnamon") || state.toppings.has("cocoa") || state.toppings.has("hazelnut")) {
            for (let i = 0; i < 48; i++) {
                const ang = seeded(i, 80) * Math.PI * 2;
                const dist = Math.sqrt(seeded(i, 81)) * 0.78;
                const px = cx + Math.cos(ang) * rimRx * dist;
                const py = surfaceY + Math.sin(ang) * rimRy * dist;

                if (state.toppings.has("hazelnut") && i % 3 === 0) {
                    ctx.fillStyle = "#c98b49";
                    ctx.beginPath();
                    ctx.arc(px, py, 2.3 * scale, 0, Math.PI * 2);
                    ctx.fill();
                } else if (state.toppings.has("cocoa") && i % 2 === 0) {
                    ctx.fillStyle = "rgba(52, 24, 12, 0.75)";
                    ctx.beginPath();
                    ctx.arc(px, py, 1.5 * scale, 0, Math.PI * 2);
                    ctx.fill();
                } else if (state.toppings.has("cinnamon")) {
                    ctx.fillStyle = "rgba(155, 78, 28, 0.75)";
                    ctx.beginPath();
                    ctx.arc(px, py, 1.4 * scale, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
        }
    }

    function drawCupScene(cx, cupCenterY, scale, timeSec) {
        const rimRx = 112 * scale;
        const rimRy = 27 * scale;
        const baseRx = 66 * scale;
        const cupTopY = cupCenterY - 74 * scale;
        const cupBottomY = cupCenterY + 82 * scale;

        const dropOffset = lerp(-24 * scale, 0, state.cupDropAnim);
        ctx.save();
        ctx.translate(0, dropOffset);

        // Handle styling per cup
        const isGlass = state.cupId === "glass";
        const isObsidian = state.cupId === "obsidian";
        const isTerracotta = state.cupId === "terracotta";

        if (!isTerracotta) {
            ctx.save();
            ctx.strokeStyle = isGlass
                ? "rgba(220, 236, 246, 0.55)"
                : isObsidian
                    ? "#322e2b"
                    : "#d8c7b2";
            ctx.lineWidth = 18 * scale;
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.arc(cx + 100 * scale, cupCenterY + 6 * scale, 35 * scale, -Math.PI * 0.42, Math.PI * 0.44);
            ctx.stroke();

            ctx.strokeStyle = isGlass
                ? "rgba(255, 255, 255, 0.7)"
                : isObsidian
                    ? "#524b46"
                    : "#fffaf2";
            ctx.lineWidth = 6 * scale;
            ctx.beginPath();
            ctx.arc(cx + 99 * scale, cupCenterY + 3 * scale, 35 * scale, -Math.PI * 0.36, Math.PI * 0.3);
            ctx.stroke();
            ctx.restore();
        }

        // Cup silhouette path
        function traceBody() {
            ctx.beginPath();
            ctx.moveTo(cx - rimRx, cupTopY);
            ctx.bezierCurveTo(
                cx - rimRx + 4 * scale, cupCenterY + 30 * scale,
                cx - baseRx - 12 * scale, cupBottomY - 6 * scale,
                cx - baseRx, cupBottomY
            );
            ctx.ellipse(cx, cupBottomY, baseRx, 16 * scale, 0, Math.PI, 0, true);
            ctx.bezierCurveTo(
                cx + baseRx + 12 * scale, cupBottomY - 6 * scale,
                cx + rimRx - 4 * scale, cupCenterY + 30 * scale,
                cx + rimRx, cupTopY
            );
            ctx.closePath();
        }

        const totalFill = clamp01(state.renderedEspresso + state.renderedMilk);
        const milkObj = MILKS.find(m => m.id === state.milkId) || MILKS[0];
        const milkRatio = totalFill > 0.01 ? clamp01(state.renderedMilk / totalFill) : 0;

        if (isGlass) {
            // Double-wall glass: draw liquid strata visible through transparent glass!
            ctx.save();
            traceBody();
            ctx.clip();

            ctx.fillStyle = "rgba(210, 228, 240, 0.16)";
            ctx.fillRect(cx - rimRx, cupTopY, rimRx * 2, cupBottomY - cupTopY + 20 * scale);

            if (totalFill > 0.01) {
                const espTop = lerp(cupBottomY, cupTopY + 12 * scale, state.renderedEspresso);
                const milkTop = lerp(cupBottomY, cupTopY + 12 * scale, totalFill);

                // Lower rich espresso layer
                if (state.renderedEspresso > 0.01) {
                    const eGrad = ctx.createLinearGradient(cx - rimRx, espTop, cx + rimRx, cupBottomY);
                    eGrad.addColorStop(0, "#3a1709");
                    eGrad.addColorStop(0.5, "#592610");
                    eGrad.addColorStop(1, "#210b03");
                    ctx.fillStyle = eGrad;
                    ctx.fillRect(cx - rimRx, espTop, rimRx * 2, cupBottomY - espTop + 20 * scale);
                }
                // Upper steamed milk layer
                if (state.renderedMilk > 0.01) {
                    const mGrad = ctx.createLinearGradient(cx, milkTop, cx, espTop + 18 * scale);
                    mGrad.addColorStop(0, lerpColor(milkObj.color, [214, 158, 106], 0.15));
                    mGrad.addColorStop(0.7, lerpColor(milkObj.color, [160, 102, 58], 0.5));
                    mGrad.addColorStop(1, "rgba(74, 34, 14, 0.88)");
                    ctx.fillStyle = mGrad;
                    ctx.fillRect(cx - rimRx, milkTop, rimRx * 2, espTop - milkTop + 18 * scale);
                }
            }
            ctx.restore();

            traceBody();
            ctx.strokeStyle = "rgba(235, 246, 255, 0.65)";
            ctx.lineWidth = 3 * scale;
            ctx.stroke();

            // Specular glass streak
            ctx.fillStyle = "rgba(255, 255, 255, 0.18)";
            ctx.beginPath();
            ctx.ellipse(cx - rimRx * 0.5, cupCenterY + 8 * scale, 14 * scale, 52 * scale, -0.14, 0, Math.PI * 2);
            ctx.fill();
        } else {
            traceBody();
            const bodyGrad = ctx.createLinearGradient(cx - rimRx, cupTopY, cx + rimRx, cupTopY);
            if (isObsidian) {
                bodyGrad.addColorStop(0, "#191716");
                bodyGrad.addColorStop(0.28, "#45403c");
                bodyGrad.addColorStop(0.62, "#292624");
                bodyGrad.addColorStop(1, "#110f0e");
            } else if (isTerracotta) {
                bodyGrad.addColorStop(0, "#8f4324");
                bodyGrad.addColorStop(0.26, "#d2774c");
                bodyGrad.addColorStop(0.64, "#b25934");
                bodyGrad.addColorStop(1, "#6f2e15");
            } else {
                bodyGrad.addColorStop(0, "#cbb7a0");
                bodyGrad.addColorStop(0.24, "#fffdf9");
                bodyGrad.addColorStop(0.6, "#f4eadc");
                bodyGrad.addColorStop(1, "#bda68c");
            }
            ctx.fillStyle = bodyGrad;
            ctx.fill();

            ctx.fillStyle = isObsidian ? "rgba(255, 255, 255, 0.08)" : "rgba(255, 255, 255, 0.22)";
            ctx.beginPath();
            ctx.ellipse(cx - rimRx * 0.48, cupCenterY + 6 * scale, 15 * scale, 50 * scale, -0.14, 0, Math.PI * 2);
            ctx.fill();
        }

        // Cup interior cavity & liquid surface
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(cx, cupTopY, rimRx - 5 * scale, rimRy - 3 * scale, 0, 0, Math.PI * 2);
        ctx.clip();

        const innerGrad = ctx.createLinearGradient(cx, cupTopY - rimRy, cx, cupTopY + rimRy * 2);
        if (isObsidian) {
            innerGrad.addColorStop(0, "#3a2419");
            innerGrad.addColorStop(1, "#704229");
        } else if (isTerracotta) {
            innerGrad.addColorStop(0, "#5e2915");
            innerGrad.addColorStop(1, "#b8643c");
        } else {
            innerGrad.addColorStop(0, "#756152");
            innerGrad.addColorStop(1, "#efe3d3");
        }
        ctx.fillStyle = innerGrad;
        ctx.fillRect(cx - rimRx, cupTopY - rimRy, rimRx * 2, rimRy * 2.5);

        const surfaceY = lerp(cupTopY + 26 * scale, cupTopY + 3 * scale, totalFill);
        if (totalFill > 0.01) {
            const surfaceColor = lerpColor([42, 16, 7], lerpColor([180, 120, 74], milkObj.color, 0.28), milkRatio);
            ctx.fillStyle = surfaceColor;
            ctx.beginPath();
            ctx.ellipse(cx, surfaceY, rimRx - 5 * scale, rimRy - 3 * scale, 0, 0, Math.PI * 2);
            ctx.fill();

            // Crema rim ring
            ctx.strokeStyle = "rgba(218, 156, 94, 0.55)";
            ctx.lineWidth = 3.5 * scale;
            ctx.beginPath();
            ctx.ellipse(cx, surfaceY, rimRx - 9 * scale, rimRy - 5 * scale, 0, 0, Math.PI * 2);
            ctx.stroke();

            // Surface splash ripples from sugar or pouring
            state.surfaceRipples.forEach(rp => {
                ctx.strokeStyle = `rgba(255, 245, 224, ${rp.alpha})`;
                ctx.lineWidth = 1.5 * scale;
                ctx.beginPath();
                ctx.ellipse(cx + rp.x * scale, surfaceY, rp.r * 1.4 * scale, rp.r * 0.36 * scale, 0, 0, Math.PI * 2);
                ctx.stroke();
            });

            drawLatteArt(cx, surfaceY, rimRx, rimRy, scale);
            drawToppings(cx, surfaceY, rimRx, rimRy, scale);
        }
        ctx.restore();

        // Rim accent ring
        ctx.strokeStyle = state.cupId === "porcelain"
            ? "#d7b476"
            : isObsidian
                ? "#a36339"
                : isTerracotta
                    ? "#df8d62"
                    : "rgba(255, 255, 255, 0.85)";
        ctx.lineWidth = 3.2 * scale;
        ctx.beginPath();
        ctx.ellipse(cx, cupTopY, rimRx - 1.5 * scale, rimRy, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Live espresso pour stream
        if (state.pouringEspresso) {
            const streamTop = cupTopY - 170 * scale;
            const streamGrad = ctx.createLinearGradient(cx, streamTop, cx, surfaceY);
            streamGrad.addColorStop(0, "rgba(74, 34, 14, 0.2)");
            streamGrad.addColorStop(0.2, "#4f230e");
            streamGrad.addColorStop(1, "#210b03");
            ctx.strokeStyle = streamGrad;
            ctx.lineWidth = 8.5 * scale;
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.moveTo(cx, streamTop);
            ctx.quadraticCurveTo(cx + Math.sin(timeSec * 16) * 2.5 * scale, (streamTop + surfaceY) * 0.5, cx, surfaceY);
            ctx.stroke();
        }

        // Live steamed milk pitcher & ribbon
        if (state.pouringMilk) {
            const spoutX = cx - 116 * scale;
            const spoutY = cupTopY - 165 * scale;

            ctx.save();
            ctx.translate(spoutX - 38 * scale, spoutY - 20 * scale);
            ctx.rotate(0.42);
            const steelGrad = ctx.createLinearGradient(-42 * scale, -26 * scale, 42 * scale, 30 * scale);
            steelGrad.addColorStop(0, "#aeb6bf");
            steelGrad.addColorStop(0.45, "#eef2f5");
            steelGrad.addColorStop(1, "#7d858e");
            ctx.fillStyle = steelGrad;
            ctx.beginPath();
            ctx.moveTo(-40 * scale, -22 * scale);
            ctx.lineTo(40 * scale, -14 * scale);
            ctx.lineTo(48 * scale, -22 * scale);
            ctx.lineTo(32 * scale, 30 * scale);
            ctx.lineTo(-30 * scale, 30 * scale);
            ctx.closePath();
            ctx.fill();
            ctx.restore();

            ctx.strokeStyle = `rgb(${milkObj.color.join(",")})`;
            ctx.lineWidth = 10 * scale;
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.moveTo(spoutX + 4 * scale, spoutY);
            ctx.quadraticCurveTo(cx - 32 * scale, spoutY + 42 * scale, cx - 6 * scale, surfaceY);
            ctx.stroke();
        }

        // Falling sugar crystals animation
        state.fallingCrystals.forEach(c => {
            ctx.save();
            ctx.translate(cx + c.x * scale, c.y);
            ctx.rotate(c.rot);
            ctx.fillStyle = c.color;
            const sz = c.size * scale;
            ctx.fillRect(-sz * 0.5, -sz * 0.5, sz, sz);
            ctx.restore();
        });

        // Rising steam on warm/served drink
        if (totalFill > 0.25) {
            const steamStrength = state.served ? 0.36 : 0.16;
            for (let s = 0; s < 4; s++) {
                const baseX = cx + (s - 1.5) * 26 * scale;
                ctx.beginPath();
                for (let step = 0; step <= 20; step++) {
                    const f = step / 20;
                    const wx = baseX + Math.sin(timeSec * 2.2 + f * 4.8 + s) * (7 + f * 15) * scale;
                    const wy = cupTopY - 10 * scale - f * 125 * scale;
                    if (step === 0) ctx.moveTo(wx, wy);
                    else ctx.lineTo(wx, wy);
                }
                const stGrad = ctx.createLinearGradient(0, cupTopY - 10 * scale, 0, cupTopY - 135 * scale);
                stGrad.addColorStop(0, `rgba(255, 246, 234, ${steamStrength})`);
                stGrad.addColorStop(1, "rgba(255, 246, 234, 0)");
                ctx.strokeStyle = stGrad;
                ctx.lineWidth = 5.5 * scale;
                ctx.lineCap = "round";
                ctx.stroke();
            }
        }

        ctx.restore();
    }

    let lastTime = performance.now();
    function tick(now) {
        const dt = Math.min(0.05, (now - lastTime) / 1000);
        lastTime = now;
        const timeSec = now * 0.001;

        if (state.pouringEspresso) {
            state.espressoLevel = Math.min(0.5, state.espressoLevel + dt * 0.34);
            if (Math.random() < 0.25) {
                state.surfaceRipples.push({ x: (Math.random() - 0.5) * 14, r: 6, alpha: 0.65 });
            }
            updateMeters();
        }
        if (state.pouringMilk) {
            const room = Math.max(0, 0.96 - state.espressoLevel);
            state.milkLevel = Math.min(room, state.milkLevel + dt * 0.36);
            if (Math.random() < 0.25) {
                state.surfaceRipples.push({ x: -6 + (Math.random() - 0.5) * 16, r: 7, alpha: 0.7 });
            }
            updateMeters();
        }

        state.renderedEspresso += (state.espressoLevel - state.renderedEspresso) * 0.18;
        state.renderedMilk += (state.milkLevel - state.renderedMilk) * 0.18;
        state.cupDropAnim = Math.min(1, state.cupDropAnim + dt * 3.5);
        state.saucerSlideAnim = Math.min(1, state.saucerSlideAnim + dt * 3.5);

        if (state.espressoLevel + state.milkLevel >= 0.45) {
            state.artBloom = Math.min(1, state.artBloom + dt * 1.4);
        } else {
            state.artBloom = Math.max(0, state.artBloom - dt * 2.0);
        }

        const cx = width * 0.5;
        const scale = Math.max(0.75, Math.min(width * 0.72, height * 0.84) / 430);
        const cupCenterY = height * 0.6;
        const tableY = cupCenterY + 62 * scale;
        const surfaceTargetY = cupCenterY - 68 * scale;

        // Update falling sugar crystals
        state.fallingCrystals = state.fallingCrystals.filter(c => {
            c.vy += 420 * dt;
            c.y += c.vy * dt;
            c.rot += c.vRot * dt;
            if (c.y >= surfaceTargetY) {
                state.surfaceRipples.push({ x: c.x, r: 5, alpha: 0.75 });
                return false;
            }
            return true;
        });

        state.surfaceRipples = state.surfaceRipples.filter(rp => {
            rp.r += 34 * dt;
            rp.alpha -= 1.2 * dt;
            return rp.alpha > 0.02;
        });

        drawStudioTable(cx, tableY);
        drawSaucer(cx, cupCenterY + 82 * scale, scale);
        drawCupScene(cx, cupCenterY, scale, timeSec);

        requestAnimationFrame(tick);
    }

    function spawnSugarBurst() {
        if (state.sugarType === "none") {
            showToast("Zero sugar selected. Pick a sweetener to add cubes.");
            return;
        }
        if (state.sugarCubes >= 4) {
            showToast("Maximum 4 sugar cubes reached for balanced sweetness.");
            return;
        }
        state.sugarCubes++;
        const sugarObj = SUGARS.find(s => s.id === state.sugarType) || SUGARS[0];
        const cupTopY = height * 0.6 - 74 * Math.max(0.75, Math.min(width * 0.72, height * 0.84) / 430);
        for (let i = 0; i < 12; i++) {
            state.fallingCrystals.push({
                x: (Math.random() - 0.5) * 44,
                y: cupTopY - 120 - Math.random() * 45,
                vy: 40 + Math.random() * 60,
                rot: Math.random() * 3,
                vRot: (Math.random() - 0.5) * 8,
                size: 4 + Math.random() * 3.5,
                color: sugarObj.color
            });
        }
        updateMeters();
        hideToast();
    }

    function renderOptionGrids() {
        els.cupGrid.replaceChildren();
        CUPS.forEach(cup => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "craft-choice" + (cup.id === state.cupId ? " active" : "");
            btn.appendChild(icons.create("coffee", 16));
            const span = document.createElement("span");
            span.textContent = cup.name;
            btn.appendChild(span);
            btn.addEventListener("click", () => {
                state.cupId = cup.id;
                state.cupDropAnim = 0.2;
                renderOptionGrids();
            });
            els.cupGrid.appendChild(btn);
        });

        els.saucerGrid.replaceChildren();
        SAUCERS.forEach(saucer => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "craft-choice" + (saucer.id === state.saucerId ? " active" : "");
            const dot = document.createElement("span");
            dot.className = "saucer-swatch";
            dot.dataset.saucer = saucer.id;
            const span = document.createElement("span");
            span.textContent = saucer.name;
            btn.append(dot, span);
            btn.addEventListener("click", () => {
                state.saucerId = saucer.id;
                state.saucerSlideAnim = 0.15;
                renderOptionGrids();
            });
            els.saucerGrid.appendChild(btn);
        });

        els.milkRow.replaceChildren();
        MILKS.forEach(milk => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "option-chip" + (milk.id === state.milkId ? " active" : "");
            btn.textContent = milk.name;
            btn.addEventListener("click", () => {
                state.milkId = milk.id;
                renderOptionGrids();
            });
            els.milkRow.appendChild(btn);
        });

        els.sugarRow.replaceChildren();
        SUGARS.forEach(s => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "option-chip" + (s.id === state.sugarType ? " active" : "");
            btn.textContent = s.name;
            btn.addEventListener("click", () => {
                state.sugarType = s.id;
                if (s.id === "none") state.sugarCubes = 0;
                updateMeters();
                renderOptionGrids();
            });
            els.sugarRow.appendChild(btn);
        });

        els.artGrid.replaceChildren();
        LATTE_ARTS.forEach(art => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "craft-choice" + (art.id === state.latteArt ? " active" : "");
            btn.appendChild(icons.create("sparkles", 15));
            const span = document.createElement("span");
            span.textContent = art.name;
            btn.appendChild(span);
            btn.addEventListener("click", () => {
                state.latteArt = art.id;
                state.artBloom = 0.1;
                updateMeters();
                renderOptionGrids();
            });
            els.artGrid.appendChild(btn);
        });

        els.toppingRow.replaceChildren();
        TOPPINGS.forEach(t => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "flavor-chip" + (state.toppings.has(t.id) ? " active" : "");
            btn.textContent = t.name;
            btn.addEventListener("click", () => {
                if (state.toppings.has(t.id)) state.toppings.delete(t.id);
                else state.toppings.add(t.id);
                updateMeters();
                renderOptionGrids();
            });
            els.toppingRow.appendChild(btn);
        });
    }

    function bindHoldButton(btn, flagName) {
        const start = e => {
            e.preventDefault();
            state[flagName] = true;
            hideToast();
        };
        const stop = () => {
            state[flagName] = false;
        };
        btn.addEventListener("pointerdown", start);
        window.addEventListener("pointerup", stop);
        btn.addEventListener("pointerleave", stop);
    }

    function resetCraft() {
        state.espressoLevel = 0;
        state.milkLevel = 0;
        state.sugarCubes = 0;
        state.toppings.clear();
        state.served = false;
        state.artBloom = 0;
        els.servedBanner.classList.add("hidden");
        hideToast();
        updateMeters();
        renderOptionGrids();
    }

    async function saveCreationToDb() {
        const nick = await shared.ensureUniqueNickname();
        const cupName = CUPS.find(c => c.id === state.cupId)?.name || state.cupId;
        const saucerName = SAUCERS.find(s => s.id === state.saucerId)?.name || state.saucerId;
        const milkName = MILKS.find(m => m.id === state.milkId)?.name || state.milkId;
        const artName = LATTE_ARTS.find(a => a.id === state.latteArt)?.name || state.latteArt;
        const toppingNames = Array.from(state.toppings).join(", ") || "No extra garnish";
        const defaultName = `${artName} ${milkName} Craft`;
        const coffeeName = (els.customDrinkName.value || "").trim() || defaultName;
        const sugarLabel = state.sugarType === "none" ? "No Sugar" : `${state.sugarCubes} cube(s) (${state.sugarType})`;

        els.saveDbBtn.disabled = true;
        try {
            const res = await fetch("/api/coffees", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    coffeeName,
                    customerNickname: nick,
                    mood: shared.getSelectedMood(),
                    temperature: "hot",
                    sugarLevel: sugarLabel,
                    priceInr: 220,
                    notes: `${cupName} on ${saucerName} • ${milkName} • ${toppingNames} • Score ${state.score}/100`
                })
            });
            if (!res.ok) throw new Error("Database save failed");
            showToast(`Saved "${coffeeName}" to Custom Menu database.`);
        } catch {
            showToast("Could not reach database. Ensure MySQL is configured in application.properties.");
        } finally {
            els.saveDbBtn.disabled = false;
        }
    }

    function bindEvents() {
        window.addEventListener("resize", resizeCanvas);
        bindHoldButton(els.holdEspressoBtn, "pouringEspresso");
        bindHoldButton(els.holdMilkBtn, "pouringMilk");

        els.quickEspressoBtn.addEventListener("click", () => {
            state.espressoLevel = 0.36;
            hideToast();
            updateMeters();
        });

        els.quickMilkBtn.addEventListener("click", () => {
            if (state.espressoLevel < 0.05) state.espressoLevel = 0.34;
            state.milkLevel = Math.max(0.28, 0.86 - state.espressoLevel);
            hideToast();
            updateMeters();
        });

        els.addSugarBtn.addEventListener("click", spawnSugarBurst);

        els.serveBtn.addEventListener("click", async () => {
            if (state.espressoLevel < 0.1) {
                showToast("Pull an espresso shot first before serving.");
                return;
            }
            state.served = true;
            state.servedTime = performance.now();
            updateMeters();
            const nick = await shared.ensureUniqueNickname();
            const artName = LATTE_ARTS.find(a => a.id === state.latteArt)?.name || "Latte Art";
            els.servedSummary.textContent = `Prepared for ${nick} • Craft Score ${state.score}/100 (${artName})`;
            els.servedBanner.classList.remove("hidden");
        });

        els.resetBtn.addEventListener("click", resetCraft);
        els.saveDbBtn.addEventListener("click", saveCreationToDb);
    }

    els.holdEspressoBtn.prepend(icons.create("droplet", 15));
    els.holdMilkBtn.prepend(icons.create("droplet", 15));
    els.addSugarBtn.prepend(icons.create("plus", 15));
    els.serveBtn.prepend(icons.create("award", 16));
    els.resetBtn.prepend(icons.create("refresh", 14));
    els.saveDbBtn.prepend(icons.create("database", 15));

    resizeCanvas();
    renderOptionGrids();
    updateMeters();
    bindEvents();
    requestAnimationFrame(tick);
})();
