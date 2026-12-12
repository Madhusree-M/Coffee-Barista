(() => {
    const stageSection = document.getElementById("coffeeStorySection");
    const canvas = document.getElementById("coffeeStoryCanvas");
    if (!stageSection || !canvas) return;

    const ctx = canvas.getContext("2d");

    const hud = {
        stepNumber: document.getElementById("storyStepNumber"),
        stepBadge: document.getElementById("storyStepBadge"),
        stepTitle: document.getElementById("storyStepTitle"),
        stepDesc: document.getElementById("storyStepDesc"),
        progressFill: document.getElementById("storyProgressFill"),
        deliveredCard: document.getElementById("storyDeliveredCard"),
        deliveredNickname: document.getElementById("storyDeliveredNickname"),
        scrollHint: document.getElementById("storyScrollHint"),
        stepButtons: Array.from(document.querySelectorAll(".story-step-btn")),
        autoPlayBtn: document.getElementById("storyAutoPlayBtn")
    };

    const STAGES = [
        {
            start: 0.0,
            end: 0.21,
            badge: "STEP 01 • ROAST & BURST",
            title: "Roasted Coffee Seeds Burst Open",
            desc: "Scroll down to crack open sun-dried Malabar & Coorg Arabica beans, releasing rich aromatic oils."
        },
        {
            start: 0.21,
            end: 0.42,
            badge: "STEP 02 • MICRO-GRIND",
            title: "Seeds Transform Into Fine Powder",
            desc: "Burst fragments spiral through precision burrs into velvety, aromatic espresso grounds."
        },
        {
            start: 0.42,
            end: 0.69,
            badge: "STEP 03 • BREW & MILK SWIRL",
            title: "Espresso Pours & Silky Milk Swirls In",
            desc: "Dark glossy decoction fills the porcelain cup, followed by steamed velvety milk creating marble eddies."
        },
        {
            start: 0.69,
            end: 0.86,
            badge: "STEP 04 • SWEET CRYSTAL FINISH",
            title: "Sparkling Sugar Crystals Dissolve",
            desc: "Golden sugar crystals rain gently onto the crema, rippling into a warm caramelized sheen."
        },
        {
            start: 0.86,
            end: 1.01,
            badge: "STEP 05 • SERVED FRESH",
            title: "Your Steaming Cup Is Delivered",
            desc: "Latte art blooms on top as fresh aromatic steam rises. Ready to craft your mood brew below!"
        }
    ];

    function seeded(index, salt = 1) {
        const x = Math.sin((index + 1) * 127.1 + salt * 311.7) * 43758.5453123;
        return x - Math.floor(x);
    }

    function clamp01(v) {
        return Math.max(0, Math.min(1, v));
    }

    function rangeProgress(p, start, end) {
        return clamp01((p - start) / (end - start));
    }

    function easeOutCubic(t) {
        return 1 - Math.pow(1 - clamp01(t), 3);
    }

    function easeInOutCubic(t) {
        const x = clamp01(t);
        return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
    }

    function lerp(a, b, t) {
        return a + (b - a) * t;
    }

    function lerpColor(rgb1, rgb2, t) {
        const k = clamp01(t);
        const r = Math.round(lerp(rgb1[0], rgb2[0], k));
        const g = Math.round(lerp(rgb1[1], rgb2[1], k));
        const b = Math.round(lerp(rgb1[2], rgb2[2], k));
        return `rgb(${r}, ${g}, ${b})`;
    }

    // Hero macro coffee beans (6 prominent roasted beans)
    const BEANS = [
        { x: 0,    y: -14, angle: -0.22, scale: 1.24, burstAngle: -2.4, burstDist: 105 },
        { x: -96,  y: 22,  angle: 0.42,  scale: 1.08, burstAngle: 2.7,  burstDist: 125 },
        { x: 98,   y: 16,  angle: -0.58, scale: 1.12, burstAngle: -0.4, burstDist: 120 },
        { x: -58,  y: -66, angle: 0.18,  scale: 0.96, burstAngle: -2.0, burstDist: 110 },
        { x: 64,   y: -62, angle: 0.65,  scale: 1.00, burstAngle: -0.9, burstDist: 115 },
        { x: 8,    y: 66,  angle: -0.10, scale: 1.04, burstAngle: 1.5,  burstDist: 95  }
    ];

    // 420 realistic espresso ground particles
    const POWDER_GRAINS = Array.from({ length: 420 }, (_, i) => ({
        beanIdx: i % BEANS.length,
        angle: seeded(i, 10) * Math.PI * 2,
        swirlRadius: 16 + seeded(i, 11) * 145,
        fallDelay: seeded(i, 12) * 0.45,
        size: 1.3 + seeded(i, 13) * 3.4,
        pileX: (seeded(i, 14) - 0.5) * 140,
        pileY: seeded(i, 15) * 28,
        shade: seeded(i, 16)
    }));

    // Shards flying off when beans burst
    const BURST_SHARDS = Array.from({ length: 42 }, (_, i) => ({
        beanIdx: i % BEANS.length,
        angle: seeded(i, 40) * Math.PI * 2,
        dist: 45 + seeded(i, 41) * 140,
        size: 3 + seeded(i, 42) * 6,
        rot: seeded(i, 43) * 6,
        light: seeded(i, 44) > 0.55
    }));

    // Faceted sugar crystals
    const SUGAR_CRYSTALS = Array.from({ length: 64 }, (_, i) => ({
        delay: seeded(i, 20) * 0.52,
        xDrift: (seeded(i, 21) - 0.5) * 76,
        size: 3.5 + seeded(i, 22) * 5.2,
        spin: (seeded(i, 23) - 0.5) * 9,
        warm: seeded(i, 24) > 0.4
    }));

    // Soft warm café bokeh + floating roast motes
    const BOKEH_LIGHTS = Array.from({ length: 10 }, (_, i) => ({
        x: seeded(i, 50),
        y: seeded(i, 51) * 0.62,
        r: 26 + seeded(i, 52) * 58,
        alpha: 0.03 + seeded(i, 53) * 0.055
    }));

    const AMBIENT_MOTES = Array.from({ length: 34 }, (_, i) => ({
        x: seeded(i, 30),
        y: seeded(i, 31),
        r: 1 + seeded(i, 32) * 2.4,
        speed: 0.18 + seeded(i, 33) * 0.45
    }));

    let targetProgress = 0;
    let renderedProgress = 0;
    let width = 1200;
    let height = 800;
    let dpr = 1;
    let autoPlayRaf = null;
    let lastStageIdx = -1;

    function resizeCanvas() {
        const rect = canvas.getBoundingClientRect();
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        width = Math.max(320, rect.width);
        height = Math.max(420, rect.height);
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function computeScrollProgress() {
        const rect = stageSection.getBoundingClientRect();
        const scrollable = Math.max(1, stageSection.offsetHeight - window.innerHeight);
        const scrolled = -rect.top;
        targetProgress = clamp01(scrolled / scrollable);
    }

    function updateHud(p) {
        const activeIdx = Math.min(
            STAGES.length - 1,
            STAGES.findIndex(s => p >= s.start && p < s.end)
        );
        const idx = activeIdx === -1 ? STAGES.length - 1 : activeIdx;

        if (hud.progressFill) {
            hud.progressFill.style.width = `${Math.round(p * 100)}%`;
        }
        if (hud.scrollHint) {
            hud.scrollHint.style.opacity = p < 0.08 ? "1" : "0";
        }
        if (hud.deliveredCard) {
            const showDelivered = p >= 0.87;
            hud.deliveredCard.classList.toggle("visible", showDelivered);
            const nick = localStorage.getItem("coffeeBarista.nickname") || "Coffee Lover";
            if (hud.deliveredNickname) {
                hud.deliveredNickname.textContent = nick;
            }
        }

        if (idx !== lastStageIdx) {
            lastStageIdx = idx;
            const stage = STAGES[idx];
            if (hud.stepNumber) hud.stepNumber.textContent = `0${idx + 1}`;
            if (hud.stepBadge) hud.stepBadge.textContent = stage.badge;
            if (hud.stepTitle) hud.stepTitle.textContent = stage.title;
            if (hud.stepDesc) hud.stepDesc.textContent = stage.desc;
            hud.stepButtons.forEach((btn, i) => {
                btn.classList.toggle("active", i === idx);
                btn.classList.toggle("completed", i < idx);
            });
        }
    }

    function drawBackdrop(p, sceneCenterX, tableHorizonY, timeSec) {
        // Warm studio roastery backdrop
        const bgGrad = ctx.createRadialGradient(
            sceneCenterX,
            height * 0.44,
            30,
            sceneCenterX,
            height * 0.44,
            Math.max(width, height) * 0.82
        );
        const warmth = clamp01(p * 1.15);
        bgGrad.addColorStop(0, lerpColor([72, 41, 24], [104, 58, 32], warmth));
        bgGrad.addColorStop(0.52, "#2a160d");
        bgGrad.addColorStop(1, "#120905");
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, width, height);

        // Warm out-of-focus café bokeh lights
        BOKEH_LIGHTS.forEach((b, i) => {
            const bx = b.x * width + Math.sin(timeSec * 0.3 + i) * 10;
            const by = b.y * height + Math.cos(timeSec * 0.22 + i) * 6;
            const bGrad = ctx.createRadialGradient(bx, by, 0, bx, by, b.r);
            bGrad.addColorStop(0, `rgba(255, 205, 138, ${b.alpha})`);
            bGrad.addColorStop(1, "rgba(255, 205, 138, 0)");
            ctx.fillStyle = bGrad;
            ctx.beginPath();
            ctx.arc(bx, by, b.r, 0, Math.PI * 2);
            ctx.fill();
        });

        // Walnut wood café table surface in the lower third
        const tableGrad = ctx.createLinearGradient(0, tableHorizonY, 0, height);
        tableGrad.addColorStop(0, "#3d2214");
        tableGrad.addColorStop(0.22, "#2f190e");
        tableGrad.addColorStop(1, "#160b06");
        ctx.fillStyle = tableGrad;
        ctx.fillRect(0, tableHorizonY, width, height - tableHorizonY);

        // Subtle table rim highlight + wood grain streaks
        ctx.strokeStyle = "rgba(235, 182, 128, 0.14)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(0, tableHorizonY);
        ctx.lineTo(width, tableHorizonY);
        ctx.stroke();

        ctx.strokeStyle = "rgba(18, 8, 4, 0.35)";
        ctx.lineWidth = 1;
        for (let g = 1; g <= 5; g++) {
            const gy = tableHorizonY + g * ((height - tableHorizonY) / 6);
            ctx.beginPath();
            ctx.moveTo(0, gy);
            ctx.bezierCurveTo(width * 0.33, gy + 4, width * 0.66, gy - 4, width, gy);
            ctx.stroke();
        }

        // Floating golden roast aroma dust
        AMBIENT_MOTES.forEach((m, i) => {
            const mx = (m.x + Math.sin(timeSec * 0.25 + i) * 0.02) * width;
            const my = (((m.y - timeSec * 0.015 * m.speed) % 1 + 1) % 1) * height;
            ctx.fillStyle = `rgba(255, 212, 148, ${0.14 + 0.14 * Math.sin(timeSec + i)})`;
            ctx.beginPath();
            ctx.arc(mx, my, m.r, 0, Math.PI * 2);
            ctx.fill();
        });
    }

    /**
     * Draws one realistic coffee bean (whole with dark S-curve center cleft, or split cleanly into halves on burst).
     */
    function drawRealisticBean(x, y, rx, ry, angle, splitFraction, glow, timeSec, idx) {
        const splitGap = splitFraction * rx * 1.45;

        // Soft drop shadow behind bean
        if (splitFraction < 0.75) {
            ctx.save();
            ctx.translate(x + 8, y + 14);
            ctx.rotate(angle);
            ctx.fillStyle = `rgba(8, 3, 1, ${0.42 * (1 - splitFraction)})`;
            ctx.beginPath();
            ctx.ellipse(0, 0, rx * 1.02, ry * 0.98, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        if (splitFraction <= 0.03) {
            // Whole macro coffee bean with deep S-curve cleft and roasted pores
            ctx.save();
            ctx.translate(x, y);
            ctx.rotate(angle);

            // Outer organic bean body
            ctx.beginPath();
            ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
            const bodyGrad = ctx.createRadialGradient(-rx * 0.32, -ry * 0.34, rx * 0.12, 0, 0, ry * 1.15);
            bodyGrad.addColorStop(0, lerpColor([178, 102, 52], [225, 134, 60], glow));
            bodyGrad.addColorStop(0.42, "#5c2b13");
            bodyGrad.addColorStop(0.82, "#2c1207");
            bodyGrad.addColorStop(1, "#160703");
            ctx.fillStyle = bodyGrad;
            ctx.fill();

            // Warm rim bounce light along bottom-right contour
            ctx.strokeStyle = `rgba(232, 162, 102, ${0.28 + glow * 0.4})`;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.ellipse(0, 0, rx - 1, ry - 1, 0, 0.25, Math.PI * 0.85);
            ctx.stroke();

            // Subtle glossy specular highlight on top-left cheek
            ctx.fillStyle = "rgba(255, 224, 185, 0.16)";
            ctx.beginPath();
            ctx.ellipse(-rx * 0.42, -ry * 0.28, rx * 0.22, ry * 0.42, -0.25, 0, Math.PI * 2);
            ctx.fill();

            // Signature deep S-curve coffee bean crease (cleft)
            ctx.lineCap = "round";

            // Outer crease shadow
            ctx.strokeStyle = "rgba(18, 6, 2, 0.92)";
            ctx.lineWidth = Math.max(4, rx * 0.22);
            ctx.beginPath();
            ctx.moveTo(rx * 0.06, -ry * 0.86);
            ctx.bezierCurveTo(-rx * 0.28, -ry * 0.28, rx * 0.28, ry * 0.28, -rx * 0.06, ry * 0.86);
            ctx.stroke();

            // Inner lighter roasted chaff ridge / ember crack as bean heats up
            ctx.strokeStyle = glow > 0.08
                ? `rgba(255, 168, 76, ${0.35 + glow * 0.65})`
                : "rgba(176, 114, 66, 0.45)";
            ctx.lineWidth = Math.max(1.5, rx * 0.07);
            ctx.beginPath();
            ctx.moveTo(rx * 0.04, -ry * 0.78);
            ctx.bezierCurveTo(-rx * 0.24, -ry * 0.26, rx * 0.24, ry * 0.26, -rx * 0.04, ry * 0.78);
            ctx.stroke();

            // Tiny natural roasted surface pores
            ctx.fillStyle = "rgba(18, 6, 2, 0.35)";
            for (let pIdx = 0; pIdx < 6; pIdx++) {
                const px = (seeded(idx * 10 + pIdx, 70) - 0.5) * rx * 1.1;
                const py = (seeded(idx * 10 + pIdx, 71) - 0.5) * ry * 1.2;
                if (Math.abs(px) > rx * 0.18) {
                    ctx.beginPath();
                    ctx.arc(px, py, 1.3, 0, Math.PI * 2);
                    ctx.fill();
                }
            }

            ctx.restore();
            return;
        }

        // Bursting: Left and Right halves crack apart exposing toasted nutty interior
        [-1, 1].forEach(side => {
            ctx.save();
            const halfAngle = angle + side * splitFraction * 0.42;
            const offsetX = Math.cos(angle) * side * splitGap;
            const offsetY = Math.sin(angle) * side * splitGap;
            ctx.translate(x + offsetX, y + offsetY);
            ctx.rotate(halfAngle);

            ctx.beginPath();
            if (side < 0) {
                ctx.ellipse(0, 0, rx, ry, 0, Math.PI * 0.5, Math.PI * 1.5);
                ctx.bezierCurveTo(-rx * 0.22, -ry * 0.28, rx * 0.22, ry * 0.28, 0, ry);
            } else {
                ctx.ellipse(0, 0, rx, ry, 0, -Math.PI * 0.5, Math.PI * 0.5);
                ctx.bezierCurveTo(rx * 0.22, ry * 0.28, -rx * 0.22, -ry * 0.28, 0, -ry);
            }
            ctx.closePath();

            const halfGrad = ctx.createRadialGradient(side * rx * 0.2, -ry * 0.25, 3, 0, 0, ry * 1.1);
            halfGrad.addColorStop(0, "#a85c2d");
            halfGrad.addColorStop(0.55, "#4c220e");
            halfGrad.addColorStop(1, "#180803");
            ctx.fillStyle = halfGrad;
            ctx.fill();

            // Exposed inner roasted golden-caramel core along the split seam
            ctx.strokeStyle = `rgba(255, 194, 114, ${0.45 + glow * 0.5})`;
            ctx.lineWidth = 3.2;
            ctx.beginPath();
            if (side < 0) {
                ctx.moveTo(0, -ry * 0.88);
                ctx.bezierCurveTo(-rx * 0.22, -ry * 0.28, rx * 0.22, ry * 0.28, 0, ry * 0.88);
            } else {
                ctx.moveTo(0, ry * 0.88);
                ctx.bezierCurveTo(rx * 0.22, ry * 0.28, -rx * 0.22, -ry * 0.28, 0, -ry * 0.88);
            }
            ctx.stroke();
            ctx.restore();
        });
    }

    function drawWholeOrBurstingBeans(p, cx, topY, scale, timeSec) {
        if (p > 0.29) return;

        const gatherT = easeInOutCubic(rangeProgress(p, 0.0, 0.11));
        const crackGlow = easeInOutCubic(rangeProgress(p, 0.06, 0.16));
        const burstT = easeOutCubic(rangeProgress(p, 0.12, 0.24));
        const fadeOut = 1 - easeInOutCubic(rangeProgress(p, 0.21, 0.29));
        if (fadeOut <= 0.01) return;

        ctx.save();
        ctx.globalAlpha = fadeOut;

        // Warm ember burst glow & shockwave ring
        if (burstT > 0.01 && burstT < 0.99) {
            const glowR = (40 + burstT * 210) * scale;
            const flash = ctx.createRadialGradient(cx, topY, 0, cx, topY, glowR);
            flash.addColorStop(0, `rgba(255, 195, 110, ${(1 - burstT) * 0.45})`);
            flash.addColorStop(1, "rgba(255, 160, 70, 0)");
            ctx.fillStyle = flash;
            ctx.beginPath();
            ctx.arc(cx, topY, glowR, 0, Math.PI * 2);
            ctx.fill();

            ctx.beginPath();
            ctx.arc(cx, topY, (32 + burstT * 195) * scale, 0, Math.PI * 2);
            ctx.strokeStyle = `rgba(255, 208, 138, ${(1 - burstT) * 0.7})`;
            ctx.lineWidth = (3.5 * (1 - burstT) + 0.6) * scale;
            ctx.stroke();
        }

        BEANS.forEach((b, i) => {
            const floatY = Math.sin(timeSec * 1.9 + i * 1.1) * 7 * scale * (1 - burstT);
            const jitter = crackGlow * (1 - burstT) * Math.sin(timeSec * 44 + i * 3) * 3 * scale;

            const spreadFactor = lerp(1.0, 0.56, gatherT);
            const bx = cx + b.x * scale * spreadFactor + jitter;
            const by = topY + b.y * scale * spreadFactor + floatY;
            const scatterX = Math.cos(b.burstAngle) * b.burstDist * scale * burstT;
            const scatterY = Math.sin(b.burstAngle) * b.burstDist * 0.62 * scale * burstT;

            // Macro bean size: ~95-125px tall at desktop scale
            const rx = 28 * b.scale * scale;
            const ry = 41 * b.scale * scale;
            const rot = b.angle + burstT * (i % 2 === 0 ? -0.55 : 0.55);

            drawRealisticBean(
                bx + scatterX,
                by + scatterY,
                rx,
                ry,
                rot,
                burstT,
                crackGlow * (1 - burstT * 0.45),
                timeSec,
                i
            );
        });

        // Flying roasted husk & kernel shards on burst
        if (burstT > 0.05) {
            BURST_SHARDS.forEach(s => {
                const bean = BEANS[s.beanIdx];
                const sx = cx + bean.x * scale * 0.56 + Math.cos(s.angle) * s.dist * scale * burstT;
                const sy = topY + bean.y * scale * 0.56 + Math.sin(s.angle) * s.dist * 0.72 * scale * burstT;
                ctx.save();
                ctx.translate(sx, sy);
                ctx.rotate(s.rot + burstT * 4);
                ctx.fillStyle = s.light ? "#c78144" : "#3a1909";
                ctx.beginPath();
                ctx.moveTo(-s.size * scale, 0);
                ctx.lineTo(0, -s.size * 0.65 * scale);
                ctx.lineTo(s.size * 0.8 * scale, s.size * 0.55 * scale);
                ctx.closePath();
                ctx.fill();
                ctx.restore();
            });
        }

        ctx.restore();
    }

    function drawPowderTransformation(p, cx, topY, cupRimY, scale) {
        if (p < 0.17 || p > 0.50) return;

        const appearT = easeOutCubic(rangeProgress(p, 0.17, 0.26));
        const swirlToFallT = easeInOutCubic(rangeProgress(p, 0.22, 0.39));
        const fadeOut = 1 - easeInOutCubic(rangeProgress(p, 0.42, 0.50));

        ctx.save();
        ctx.globalAlpha = appearT * fadeOut;

        // Sleek bronze grinder cone shimmer during grinding
        const grinderAlpha = Math.sin(rangeProgress(p, 0.20, 0.39) * Math.PI);
        if (grinderAlpha > 0.02) {
            ctx.save();
            ctx.globalAlpha = grinderAlpha * 0.45 * fadeOut;
            const funnelTopY = topY - 40 * scale;
            const funnelBotY = topY + 62 * scale;
            const coneGrad = ctx.createLinearGradient(cx - 110 * scale, funnelTopY, cx + 110 * scale, funnelTopY);
            coneGrad.addColorStop(0, "rgba(180, 120, 72, 0.08)");
            coneGrad.addColorStop(0.5, "rgba(230, 175, 118, 0.25)");
            coneGrad.addColorStop(1, "rgba(180, 120, 72, 0.08)");
            ctx.fillStyle = coneGrad;
            ctx.beginPath();
            ctx.moveTo(cx - 125 * scale, funnelTopY);
            ctx.lineTo(cx + 125 * scale, funnelTopY);
            ctx.lineTo(cx + 36 * scale, funnelBotY);
            ctx.lineTo(cx - 36 * scale, funnelBotY);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
        }

        const targetBaseY = cupRimY - 34 * scale;

        POWDER_GRAINS.forEach(g => {
            const bean = BEANS[g.beanIdx];
            const startX = cx + bean.x * scale * 0.56 + Math.cos(g.angle) * g.swirlRadius * 0.6 * scale;
            const startY = topY + bean.y * scale * 0.56 + Math.sin(g.angle) * 24 * scale;

            const grainT = clamp01((swirlToFallT - g.fallDelay * 0.52) / (1 - g.fallDelay * 0.52));
            const swirlAngle = g.angle + grainT * 5.8;
            const spiralRadius = lerp(g.swirlRadius * scale, 10 * scale, easeInOutCubic(grainT));

            const midX = cx + Math.cos(swirlAngle) * spiralRadius;
            const midY = lerp(startY, targetBaseY - g.pileY * scale, easeInOutCubic(grainT));

            const settleT = easeOutCubic(rangeProgress(p, 0.31, 0.42));
            const gx = lerp(midX, cx + g.pileX * scale, settleT);
            const gy = lerp(midY, targetBaseY - g.pileY * 0.65 * scale, settleT);

            ctx.fillStyle = g.shade > 0.66
                ? "#8b4b25"
                : g.shade > 0.32
                    ? "#542912"
                    : "#241007";
            ctx.beginPath();
            ctx.arc(gx, gy, g.size * scale, 0, Math.PI * 2);
            ctx.fill();
        });

        // Rich 3D textured espresso ground-coffee mound poised above cup
        const moundT = easeOutCubic(rangeProgress(p, 0.33, 0.41));
        if (moundT > 0.02) {
            ctx.save();
            ctx.globalAlpha = moundT * fadeOut;
            const moundW = 92 * scale;
            const moundH = 58 * scale * moundT;
            const moundGrad = ctx.createRadialGradient(
                cx - 18 * scale,
                targetBaseY - moundH * 0.45,
                4,
                cx,
                targetBaseY,
                moundW
            );
            moundGrad.addColorStop(0, "#7c4221");
            moundGrad.addColorStop(0.55, "#421e0c");
            moundGrad.addColorStop(1, "#1c0b04");
            ctx.fillStyle = moundGrad;
            ctx.beginPath();
            ctx.moveTo(cx - moundW, targetBaseY + 6 * scale);
            ctx.quadraticCurveTo(cx, targetBaseY - moundH, cx + moundW, targetBaseY + 6 * scale);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
        }

        ctx.restore();
    }

    function drawCup(p, cx, cupCenterY, scale, timeSec) {
        const cupAppear = easeOutCubic(rangeProgress(p, 0.28, 0.39));
        if (cupAppear <= 0.01) return;

        // Big, realistic porcelain cappuccino cup dimensions
        const rimRx = 114 * scale;
        const rimRy = 28 * scale;
        const baseRx = 68 * scale;
        const cupTopY = cupCenterY - 76 * scale;
        const cupBottomY = cupCenterY + 86 * scale;
        const deliveryLift = easeInOutCubic(rangeProgress(p, 0.85, 0.96));

        ctx.save();
        ctx.globalAlpha = cupAppear;
        ctx.translate(0, lerp(44 * scale, 0, cupAppear));

        // Walnut serving saucer slides in smoothly on delivery
        if (deliveryLift > 0.01) {
            ctx.save();
            const saucerSlideX = lerp(-180 * scale, 0, deliveryLift);
            ctx.globalAlpha = deliveryLift;
            ctx.translate(saucerSlideX, 0);

            // Deep ambient contact shadow on café table
            ctx.fillStyle = "rgba(0, 0, 0, 0.55)";
            ctx.beginPath();
            ctx.ellipse(cx + 6 * scale, cupBottomY + 22 * scale, 166 * scale, 34 * scale, 0, 0, Math.PI * 2);
            ctx.fill();

            // Handcrafted walnut saucer rim
            const woodGrad = ctx.createLinearGradient(cx - 158 * scale, cupBottomY, cx + 158 * scale, cupBottomY + 28 * scale);
            woodGrad.addColorStop(0, "#6c3c20");
            woodGrad.addColorStop(0.35, "#a9693d");
            woodGrad.addColorStop(0.7, "#824926");
            woodGrad.addColorStop(1, "#4f2913");
            ctx.fillStyle = woodGrad;
            ctx.beginPath();
            ctx.ellipse(cx, cupBottomY + 12 * scale, 158 * scale, 31 * scale, 0, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = "rgba(255, 224, 185, 0.26)";
            ctx.lineWidth = 1.6 * scale;
            ctx.stroke();

            // Inner saucer well
            ctx.fillStyle = "rgba(26, 12, 6, 0.36)";
            ctx.beginPath();
            ctx.ellipse(cx, cupBottomY + 9 * scale, 86 * scale, 17 * scale, 0, 0, Math.PI * 2);
            ctx.fill();

            // Small decorative roasted coffee bean resting on the saucer edge
            drawRealisticBean(
                cx - 104 * scale,
                cupBottomY + 11 * scale,
                11 * scale,
                16 * scale,
                0.7,
                0,
                0.05,
                timeSec,
                99
            );

            ctx.restore();
        } else {
            ctx.fillStyle = "rgba(0, 0, 0, 0.46)";
            ctx.beginPath();
            ctx.ellipse(cx + 4 * scale, cupBottomY + 10 * scale, 92 * scale, 19 * scale, 0, 0, Math.PI * 2);
            ctx.fill();
        }

        // Sculpted 3D porcelain handle
        ctx.save();
        ctx.strokeStyle = "#d9c8b4";
        ctx.lineWidth = 19 * scale;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.arc(cx + 102 * scale, cupCenterY + 6 * scale, 36 * scale, -Math.PI * 0.43, Math.PI * 0.46);
        ctx.stroke();

        ctx.strokeStyle = "#fffaf3";
        ctx.lineWidth = 8 * scale;
        ctx.beginPath();
        ctx.arc(cx + 101 * scale, cupCenterY + 3 * scale, 36 * scale, -Math.PI * 0.38, Math.PI * 0.32);
        ctx.stroke();
        ctx.restore();

        // Porcelain cup body
        ctx.beginPath();
        ctx.moveTo(cx - rimRx, cupTopY);
        ctx.bezierCurveTo(
            cx - rimRx + 5 * scale, cupCenterY + 32 * scale,
            cx - baseRx - 14 * scale, cupBottomY - 8 * scale,
            cx - baseRx, cupBottomY
        );
        ctx.ellipse(cx, cupBottomY, baseRx, 17 * scale, 0, Math.PI, 0, true);
        ctx.bezierCurveTo(
            cx + baseRx + 14 * scale, cupBottomY - 8 * scale,
            cx + rimRx - 5 * scale, cupCenterY + 32 * scale,
            cx + rimRx, cupTopY
        );
        ctx.closePath();

        const bodyGrad = ctx.createLinearGradient(cx - rimRx, cupTopY, cx + rimRx, cupTopY);
        bodyGrad.addColorStop(0, "#cab69f");
        bodyGrad.addColorStop(0.22, "#fffdf9");
        bodyGrad.addColorStop(0.55, "#f6ecde");
        bodyGrad.addColorStop(0.86, "#dfcdb7");
        bodyGrad.addColorStop(1, "#baa389");
        ctx.fillStyle = bodyGrad;
        ctx.fill();

        // Soft studio vertical sheen on left face of porcelain
        ctx.fillStyle = "rgba(255, 255, 255, 0.24)";
        ctx.beginPath();
        ctx.ellipse(cx - rimRx * 0.48, cupCenterY + 6 * scale, 16 * scale, 54 * scale, -0.14, 0, Math.PI * 2);
        ctx.fill();

        // Cup interior cavity + liquid surface
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(cx, cupTopY, rimRx - 5 * scale, rimRy - 3 * scale, 0, 0, Math.PI * 2);
        ctx.clip();

        const innerGrad = ctx.createLinearGradient(cx, cupTopY - rimRy, cx, cupTopY + rimRy * 2);
        innerGrad.addColorStop(0, "#705b4c");
        innerGrad.addColorStop(0.65, "#cbb8a4");
        innerGrad.addColorStop(1, "#efe3d3");
        ctx.fillStyle = innerGrad;
        ctx.fillRect(cx - rimRx, cupTopY - rimRy, rimRx * 2, rimRy * 2.5);

        const espressoFill = easeOutCubic(rangeProgress(p, 0.42, 0.55));
        const milkFill = easeInOutCubic(rangeProgress(p, 0.54, 0.70));
        const sugarDissolve = easeInOutCubic(rangeProgress(p, 0.73, 0.86));

        const liquidLevel = espressoFill * 0.52 + milkFill * 0.43;
        if (liquidLevel > 0.01) {
            const surfaceY = lerp(cupTopY + 24 * scale, cupTopY + 4 * scale, liquidLevel);
            const surfaceColor = lerpColor(
                lerpColor([44, 17, 7], [186, 126, 78], milkFill),
                [202, 142, 86],
                sugarDissolve * 0.55
            );

            ctx.fillStyle = surfaceColor;
            ctx.beginPath();
            ctx.ellipse(cx, surfaceY, rimRx - 5 * scale, rimRy - 3 * scale, 0, 0, Math.PI * 2);
            ctx.fill();

            // Golden crema rim ring
            ctx.strokeStyle = `rgba(218, 158, 96, ${0.42 + espressoFill * 0.25})`;
            ctx.lineWidth = 4 * scale;
            ctx.beginPath();
            ctx.ellipse(cx, surfaceY, rimRx - 9 * scale, rimRy - 5 * scale, 0, 0, Math.PI * 2);
            ctx.stroke();

            // Espresso pour surface ripples
            const espressoPour = Math.sin(rangeProgress(p, 0.42, 0.56) * Math.PI);
            if (espressoPour > 0.05) {
                ctx.strokeStyle = `rgba(226, 162, 98, ${espressoPour * 0.6})`;
                ctx.lineWidth = 1.8 * scale;
                const r = (10 + ((timeSec * 34) % 34)) * scale;
                ctx.beginPath();
                ctx.ellipse(cx, surfaceY, r * 1.45, r * 0.4, 0, 0, Math.PI * 2);
                ctx.stroke();
            }

            // Marbled steamed milk swirls
            if (milkFill > 0.02) {
                ctx.save();
                ctx.globalAlpha = milkFill * (1 - deliveryLift * 0.68);
                ctx.strokeStyle = "rgba(255, 249, 239, 0.82)";
                ctx.lineWidth = 4.2 * scale;
                ctx.lineCap = "round";
                for (let s = 0; s < 4; s++) {
                    const ang = milkFill * 4.8 + s * 1.6;
                    ctx.beginPath();
                    ctx.arc(
                        cx + Math.cos(ang) * 20 * scale,
                        surfaceY + Math.sin(ang) * 5 * scale,
                        (20 + s * 13) * scale,
                        ang,
                        ang + Math.PI * 0.85
                    );
                    ctx.stroke();
                }
                ctx.restore();
            }

            // Sugar crystal splash ripples
            const sugarActive = rangeProgress(p, 0.70, 0.85);
            if (sugarActive > 0.02 && sugarActive < 0.96) {
                ctx.strokeStyle = `rgba(255, 245, 218, ${(1 - sugarActive) * 0.75})`;
                ctx.lineWidth = 1.6 * scale;
                for (let k = 0; k < 3; k++) {
                    const rr = (8 + ((sugarActive * 72 + k * 16) % 42)) * scale;
                    ctx.beginPath();
                    ctx.ellipse(cx + (k - 1) * 16 * scale, surfaceY, rr * 1.35, rr * 0.36, 0, 0, Math.PI * 2);
                    ctx.stroke();
                }
            }

            // Detailed Latte-Art Heart & Tulip Rosetta on delivered cup
            const artBloom = easeOutCubic(rangeProgress(p, 0.85, 0.96));
            if (artBloom > 0.02) {
                ctx.save();
                ctx.translate(cx, surfaceY + 2 * scale);
                ctx.scale(artBloom * 1.42 * scale, artBloom * 0.44 * scale);
                ctx.fillStyle = "rgba(255, 250, 242, 0.94)";
                ctx.beginPath();
                ctx.moveTo(0, 18);
                ctx.bezierCurveTo(-30, -8, -30, -28, 0, -11);
                ctx.bezierCurveTo(30, -28, 30, -8, 0, 18);
                ctx.fill();

                // Subtle inner crema ring accent
                ctx.strokeStyle = "rgba(196, 134, 78, 0.4)";
                ctx.lineWidth = 2;
                ctx.stroke();
                ctx.restore();
            }
        }
        ctx.restore();

        // Crisp glazed porcelain rim highlight
        ctx.strokeStyle = "#fffdf8";
        ctx.lineWidth = 3.8 * scale;
        ctx.beginPath();
        ctx.ellipse(cx, cupTopY, rimRx - 1.5 * scale, rimRy, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Glossy espresso stream pouring into the cup
        const espressoStream = Math.sin(rangeProgress(p, 0.41, 0.55) * Math.PI);
        if (espressoStream > 0.04) {
            const streamTop = cupTopY - 210 * scale;
            const surfaceY = lerp(cupTopY + 24 * scale, cupTopY + 13 * scale, espressoFill);
            const streamGrad = ctx.createLinearGradient(cx, streamTop, cx, surfaceY);
            streamGrad.addColorStop(0, "rgba(74, 34, 14, 0.12)");
            streamGrad.addColorStop(0.2, "#542610");
            streamGrad.addColorStop(1, "#210b03");
            ctx.strokeStyle = streamGrad;
            ctx.lineWidth = (5 + espressoStream * 8.5) * scale;
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.moveTo(cx, streamTop);
            ctx.quadraticCurveTo(
                cx + Math.sin(timeSec * 12) * 3.5 * scale,
                (streamTop + surfaceY) * 0.5,
                cx,
                surfaceY
            );
            ctx.stroke();
        }

        // Brushed steel pitcher pouring silky steamed milk
        const milkStream = Math.sin(rangeProgress(p, 0.54, 0.69) * Math.PI);
        if (milkStream > 0.04) {
            const spoutX = cx - 122 * scale;
            const spoutY = cupTopY - 190 * scale;
            const targetY = lerp(cupTopY + 13 * scale, cupTopY + 4 * scale, milkFill);

            ctx.save();
            ctx.globalAlpha = milkStream;

            // Tilted steel barista pitcher silhouette
            ctx.save();
            ctx.translate(spoutX - 42 * scale, spoutY - 24 * scale);
            ctx.rotate(0.45);
            const steelGrad = ctx.createLinearGradient(-45 * scale, -30 * scale, 45 * scale, 35 * scale);
            steelGrad.addColorStop(0, "#aeb6bf");
            steelGrad.addColorStop(0.45, "#eef2f5");
            steelGrad.addColorStop(1, "#7d858e");
            ctx.fillStyle = steelGrad;
            ctx.beginPath();
            ctx.moveTo(-44 * scale, -26 * scale);
            ctx.lineTo(44 * scale, -18 * scale);
            ctx.lineTo(54 * scale, -26 * scale);
            ctx.lineTo(36 * scale, 34 * scale);
            ctx.lineTo(-34 * scale, 34 * scale);
            ctx.closePath();
            ctx.fill();
            ctx.restore();

            const milkGrad = ctx.createLinearGradient(spoutX, spoutY, cx, targetY);
            milkGrad.addColorStop(0, "#ffffff");
            milkGrad.addColorStop(1, "#f7ead7");
            ctx.strokeStyle = milkGrad;
            ctx.lineWidth = (5.5 + milkStream * 10) * scale;
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.moveTo(spoutX + 4 * scale, spoutY);
            ctx.quadraticCurveTo(cx - 34 * scale, spoutY + 48 * scale, cx - 8 * scale, targetY);
            ctx.stroke();
            ctx.restore();
        }

        // Silver spoon & sparkling faceted sugar crystals
        const sugarStage = rangeProgress(p, 0.69, 0.85);
        if (sugarStage > 0.01 && sugarStage < 0.99) {
            const spoonAlpha = Math.sin(sugarStage * Math.PI);
            ctx.save();
            ctx.globalAlpha = spoonAlpha;
            ctx.translate(cx + 88 * scale, cupTopY - 168 * scale);
            ctx.rotate(-0.42 + spoonAlpha * 0.28);
            const spoonGrad = ctx.createLinearGradient(-28 * scale, -10 * scale, 70 * scale, 10 * scale);
            spoonGrad.addColorStop(0, "#f2f5f8");
            spoonGrad.addColorStop(0.5, "#bfc6ce");
            spoonGrad.addColorStop(1, "#eef2f6");
            ctx.fillStyle = spoonGrad;
            ctx.beginPath();
            ctx.ellipse(0, 0, 30 * scale, 11 * scale, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillRect(22 * scale, -3.5 * scale, 78 * scale, 7 * scale);
            ctx.restore();

            SUGAR_CRYSTALS.forEach(c => {
                const ct = clamp01((sugarStage - c.delay) / (1 - c.delay));
                if (ct <= 0.01 || ct >= 0.98) return;
                const sx = cx + lerp(72 + c.xDrift * 0.25, c.xDrift, ct) * scale;
                const sy = lerp(cupTopY - 158 * scale, cupTopY + 7 * scale, ct * ct);
                const alpha = (1 - smoothEnd(ct)) * spoonAlpha;

                ctx.save();
                ctx.globalAlpha = alpha;
                ctx.translate(sx, sy);
                ctx.rotate(c.spin * ct);
                const sz = c.size * scale;
                ctx.fillStyle = c.warm ? "#ffe4a8" : "#ffffff";
                ctx.fillRect(-sz * 0.5, -sz * 0.5, sz, sz);
                ctx.strokeStyle = "rgba(255, 224, 155, 0.85)";
                ctx.lineWidth = 1;
                ctx.strokeRect(-sz * 0.5, -sz * 0.5, sz, sz);
                ctx.restore();
            });
        }

        // Realistic billowing aromatic steam plumes
        const steamAlpha = easeOutCubic(rangeProgress(p, 0.82, 0.95));
        if (steamAlpha > 0.02) {
            ctx.save();
            for (let s = 0; s < 5; s++) {
                const baseX = cx + (s - 2) * 26 * scale;
                ctx.beginPath();
                for (let yStep = 0; yStep <= 24; yStep++) {
                    const frac = yStep / 24;
                    const waveX = baseX + Math.sin(timeSec * 2.2 + frac * 5.0 + s * 1.3) * (8 + frac * 18) * scale;
                    const waveY = cupTopY - 10 * scale - frac * 155 * scale;
                    if (yStep === 0) ctx.moveTo(waveX, waveY);
                    else ctx.lineTo(waveX, waveY);
                }
                const steamGrad = ctx.createLinearGradient(0, cupTopY - 10 * scale, 0, cupTopY - 165 * scale);
                steamGrad.addColorStop(0, `rgba(255, 245, 232, ${steamAlpha * 0.32})`);
                steamGrad.addColorStop(1, "rgba(255, 245, 232, 0)");
                ctx.strokeStyle = steamGrad;
                ctx.lineWidth = (7 + (s % 2) * 3) * scale;
                ctx.lineCap = "round";
                ctx.stroke();
            }
            ctx.restore();
        }

        ctx.restore();
    }

    function smoothEnd(t) {
        return t > 0.82 ? (t - 0.82) / 0.18 : 0;
    }

    function renderFrame(nowMs) {
        const timeSec = nowMs * 0.001;
        renderedProgress += (targetProgress - renderedProgress) * 0.14;
        if (Math.abs(targetProgress - renderedProgress) < 0.0004) {
            renderedProgress = targetProgress;
        }

        const p = renderedProgress;
        const isWide = width >= 900;
        const sceneCenterX = isWide ? width * 0.64 : width * 0.5;
        const scale = isWide
            ? Math.max(0.95, Math.min(width * 0.44, height * 0.86) / 480)
            : Math.max(0.68, Math.min(width * 0.82, height * 0.56) / 480);

        const topActionY = isWide ? height * 0.34 : height * 0.46;
        const cupCenterY = isWide ? height * 0.67 : height * 0.74;
        const tableHorizonY = cupCenterY + 62 * scale;

        drawBackdrop(p, sceneCenterX, tableHorizonY, timeSec);
        drawWholeOrBurstingBeans(p, sceneCenterX, topActionY, scale, timeSec);
        drawPowderTransformation(p, sceneCenterX, topActionY, cupCenterY - 76 * scale, scale);
        drawCup(p, sceneCenterX, cupCenterY, scale, timeSec);

        updateHud(p);
        requestAnimationFrame(renderFrame);
    }

    function scrollToProgress(targetP) {
        const top = stageSection.offsetTop;
        const scrollable = Math.max(1, stageSection.offsetHeight - window.innerHeight);
        window.scrollTo({
            top: top + targetP * scrollable,
            behavior: "smooth"
        });
    }

    function stopAutoPlay() {
        if (autoPlayRaf !== null) {
            cancelAnimationFrame(autoPlayRaf);
            autoPlayRaf = null;
            if (hud.autoPlayBtn) {
                hud.autoPlayBtn.textContent = "Auto-Brew Story";
            }
        }
    }

    function toggleAutoPlay() {
        if (autoPlayRaf !== null) {
            stopAutoPlay();
            return;
        }
        const startTop = stageSection.offsetTop;
        const scrollable = Math.max(1, stageSection.offsetHeight - window.innerHeight);
        if (window.scrollY >= startTop + scrollable - 10) {
            window.scrollTo(0, startTop);
        }
        const initialY = Math.max(startTop, window.scrollY);
        const endY = startTop + scrollable;
        const duration = Math.max(2200, ((endY - initialY) / scrollable) * 9500);
        const startTime = performance.now();

        if (hud.autoPlayBtn) {
            hud.autoPlayBtn.textContent = "Pause Story";
        }

        function step(now) {
            const elapsed = now - startTime;
            const t = clamp01(elapsed / duration);
            window.scrollTo(0, lerp(initialY, endY, t));
            if (t < 1 && autoPlayRaf !== null) {
                autoPlayRaf = requestAnimationFrame(step);
            } else {
                stopAutoPlay();
            }
        }

        autoPlayRaf = requestAnimationFrame(step);
    }

    function bindEvents() {
        window.addEventListener("resize", resizeCanvas);
        window.addEventListener("scroll", computeScrollProgress, { passive: true });
        window.addEventListener("wheel", stopAutoPlay, { passive: true });
        window.addEventListener("touchstart", stopAutoPlay, { passive: true });

        hud.stepButtons.forEach((btn, idx) => {
            btn.addEventListener("click", () => {
                stopAutoPlay();
                const targets = [0.06, 0.29, 0.57, 0.77, 0.96];
                scrollToProgress(targets[idx] ?? 0);
            });
        });

        if (hud.autoPlayBtn) {
            hud.autoPlayBtn.addEventListener("click", toggleAutoPlay);
        }
    }

    resizeCanvas();
    computeScrollProgress();
    bindEvents();
    requestAnimationFrame(renderFrame);
})();
