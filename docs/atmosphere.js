// =========================================================
// ATMOSPHERE MODULE — SYNCED DAY/NIGHT CYCLE, BIOME WEATHER,
// COZY NIGHT LIGHT HALOS & MINIMAL TIME-OF-DAY BADGE
// =========================================================

var DAY_CYCLE_MS = 10 * 60 * 1000; // 10-minute full day synced via Date.now()
var ATMOSPHERE_MAX_NIGHT_ALPHA = 0.30;
var ATMOSPHERE_MAX_DUSK_ALPHA = 0.13;
var AMBIENT_PARTICLE_COUNT = 45;
var AMBIENT_VIEWPORT_PAD = 44;

var ambientParticles = [];

function _atmoClamp(val, minVal, maxVal) {
    if (val < minVal) return minVal;
    if (val > maxVal) return maxVal;
    return val;
}

function _atmoSmoothstep(t) {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    return t * t * (3 - 2 * t);
}

function _atmoRand(minVal, maxVal) {
    return minVal + Math.random() * (maxVal - minVal);
}

// ---------------------------------------------------------
// 1. DETERMINISTIC SYNCED DAY/NIGHT CYCLE
// ---------------------------------------------------------

function getDayTimeInfo(nowMs) {
    var ms = (typeof nowMs === "number" && isFinite(nowMs)) ? nowMs : Date.now();
    var cyclePos = ((ms % DAY_CYCLE_MS) + DAY_CYCLE_MS) % DAY_CYCLE_MS;
    var progress = cyclePos / DAY_CYCLE_MS; // [0, 1)

    var totalMinutes = Math.floor(progress * 1440);
    var hours = Math.floor(totalMinutes / 60) % 24;
    var minutes = totalMinutes % 60;
    var hourText = (hours < 10 ? "0" : "") + hours + ":" + (minutes < 10 ? "0" : "") + minutes;

    var hourFloat = progress * 24; // 00:00 .. 24:00
    var phase;
    var nightFactor = 0;
    var duskFactor = 0;

    if (hourFloat >= 5 && hourFloat < 7) {
        // Dawn (05:00 - 07:00): nightFactor smoothly ramps 1 -> 0
        var tDawn = (hourFloat - 5) / 2;
        phase = "Dawn";
        nightFactor = 1 - _atmoSmoothstep(tDawn);
        duskFactor = Math.sin(tDawn * Math.PI) * 0.75;
    } else if (hourFloat >= 7 && hourFloat < 18) {
        // Day (07:00 - 18:00): crisp, bright Adventure Game 1.0 visibility
        phase = "Day";
        nightFactor = 0;
        duskFactor = 0;
    } else if (hourFloat >= 18 && hourFloat < 20) {
        // Dusk (18:00 - 20:00): nightFactor smoothly ramps 0 -> 1 with warm amber glow
        var tDusk = (hourFloat - 18) / 2;
        phase = "Dusk";
        nightFactor = _atmoSmoothstep(tDusk);
        duskFactor = Math.sin(tDusk * Math.PI);
    } else {
        // Night (20:00 - 05:00): cozy readable midnight blue
        phase = "Night";
        nightFactor = 1;
        duskFactor = 0;
    }

    return {
        phase: phase,
        progress: progress,
        nightFactor: nightFactor,
        duskFactor: duskFactor,
        hourText: hourText
    };
}

// ---------------------------------------------------------
// 2. BIOME DETECTION (EXACT PARITY WITH world.js RECTS)
// ---------------------------------------------------------

function getCurrentBiomeName(x, y) {
    var px = (typeof x === "number" && isFinite(x))
        ? x
        : ((typeof player !== "undefined" && player && typeof player.x === "number") ? player.x : 0);
    var py = (typeof y === "number" && isFinite(y))
        ? y
        : ((typeof player !== "undefined" && player && typeof player.y === "number") ? player.y : 0);

    if (px >= -19500 && px <= -4500 && py >= -8000 && py <= 8000) {
        return "Desert";
    }
    if (px >= -4500 && px <= 10500 && py >= -25000 && py <= -9000) {
        return "Elf Forest";
    }
    if (px >= 2650 && px <= 17650 && py >= -8000 && py <= 8000) {
        return "Snow";
    }
    if (px >= -4500 && px <= 10500 && py >= 9000 && py <= 25000) {
        return "Molten Lands";
    }
    return "Plains";
}

// ---------------------------------------------------------
// 3. BIOME-SPECIFIC GEOMETRIC WEATHER & AMBIENT PARTICLES
// ---------------------------------------------------------

function _configureAmbientParticle(p, biome) {
    p.biome = biome;
    p.phase = _atmoRand(0, Math.PI * 2);
    p.variant = Math.floor(Math.random() * 3);
    p.length = 0;

    if (biome === "Desert") {
        p.vx = _atmoRand(155, 265);
        p.vy = _atmoRand(10, 34);
        p.size = _atmoRand(2.2, 4.4);
        p.length = _atmoRand(12, 26);
        p.wobbleAmp = _atmoRand(4, 12);
        p.wobbleSpeed = _atmoRand(2.4, 4.2);
        p.pulseSpeed = 1.0;
        p.alpha = _atmoRand(0.32, 0.58);
    } else if (biome === "Snow") {
        p.vx = _atmoRand(-32, -10);
        p.vy = _atmoRand(44, 86);
        p.size = _atmoRand(3.0, 5.6);
        p.wobbleAmp = _atmoRand(12, 26);
        p.wobbleSpeed = _atmoRand(1.2, 2.4);
        p.pulseSpeed = 1.0;
        p.alpha = _atmoRand(0.62, 0.92);
    } else if (biome === "Elf Forest") {
        p.vx = _atmoRand(-8, 8);
        p.vy = _atmoRand(-34, -14);
        p.size = _atmoRand(2.8, 4.6);
        p.wobbleAmp = _atmoRand(14, 28);
        p.wobbleSpeed = _atmoRand(1.0, 2.0);
        p.pulseSpeed = _atmoRand(2.0, 3.6);
        p.alpha = _atmoRand(0.56, 0.88);
    } else if (biome === "Molten Lands") {
        p.vx = _atmoRand(-20, 20);
        p.vy = _atmoRand(-94, -46);
        p.size = _atmoRand(2.6, 4.8);
        p.wobbleAmp = _atmoRand(16, 32);
        p.wobbleSpeed = _atmoRand(2.4, 4.2);
        p.pulseSpeed = _atmoRand(4.0, 7.5);
        p.alpha = _atmoRand(0.66, 0.95);
    } else {
        // Plains (daytime dandelion flecks / nighttime golden fireflies)
        p.vx = _atmoRand(8, 22);
        p.vy = _atmoRand(-10, 8);
        p.size = _atmoRand(2.5, 4.2);
        p.wobbleAmp = _atmoRand(10, 22);
        p.wobbleSpeed = _atmoRand(1.1, 2.2);
        p.pulseSpeed = _atmoRand(2.2, 4.2);
        p.alpha = _atmoRand(0.48, 0.78);
    }
    return p;
}

function _spawnAmbientParticle(camX, camY, viewW, viewH) {
    var pad = AMBIENT_VIEWPORT_PAD;
    var wx = camX - pad + Math.random() * (viewW + pad * 2);
    var wy = camY - pad + Math.random() * (viewH + pad * 2);
    var p = {
        x: wx,
        y: wy,
        vx: 0,
        vy: 0,
        size: 3,
        length: 0,
        phase: 0,
        wobbleAmp: 12,
        wobbleSpeed: 1.5,
        pulseSpeed: 2.5,
        alpha: 0.7,
        variant: 0,
        biome: "Plains"
    };
    return _configureAmbientParticle(p, getCurrentBiomeName(wx, wy));
}

function resetAmbientParticles() {
    ambientParticles.length = 0;
}

function updateAmbientParticles(dt, dayInfo, camX, camY, viewW, viewH, nowSec) {
    var pad = AMBIENT_VIEWPORT_PAD;
    var minX = camX - pad;
    var maxX = camX + viewW + pad;
    var minY = camY - pad;
    var maxY = camY + viewH + pad;
    var spanW = viewW + pad * 2;
    var spanH = viewH + pad * 2;
    var teleportDistX = viewW + pad * 4;
    var teleportDistY = viewH + pad * 4;
    var isFireflyTime = dayInfo && dayInfo.nightFactor > 0.25;

    while (ambientParticles.length < AMBIENT_PARTICLE_COUNT) {
        ambientParticles.push(_spawnAmbientParticle(camX, camY, viewW, viewH));
    }
    if (ambientParticles.length > AMBIENT_PARTICLE_COUNT) {
        ambientParticles.length = AMBIENT_PARTICLE_COUNT;
    }

    for (var i = 0; i < ambientParticles.length; i++) {
        var p = ambientParticles[i];
        var sway = Math.sin(nowSec * p.wobbleSpeed + p.phase) * p.wobbleAmp;

        if (p.biome === "Plains" && isFireflyTime) {
            // Fireflies wander lazily with bobbing drift
            p.x += (p.vx * 0.35 + sway) * dt;
            p.y += (Math.cos(nowSec * (p.wobbleSpeed * 0.85) + p.phase) * p.wobbleAmp * 0.85) * dt;
        } else if (p.biome === "Desert") {
            p.x += p.vx * dt;
            p.y += (p.vy + sway * 0.65) * dt;
        } else if (p.biome === "Snow" || p.biome === "Elf Forest" || p.biome === "Molten Lands") {
            p.x += (p.vx + sway) * dt;
            p.y += p.vy * dt;
        } else {
            // Plains daytime dandelion flecks
            p.x += p.vx * dt;
            p.y += (p.vy + sway * 0.75) * dt;
        }

        // Far outside viewport (camera jump / dungeon exit) -> re-seed immediately
        if (Math.abs(p.x - (camX + viewW * 0.5)) > teleportDistX ||
            Math.abs(p.y - (camY + viewH * 0.5)) > teleportDistY) {
            p.x = minX + Math.random() * spanW;
            p.y = minY + Math.random() * spanH;
            _configureAmbientParticle(p, getCurrentBiomeName(p.x, p.y));
            continue;
        }

        // Smooth edge wrap around viewport
        var wrapped = false;
        if (p.x < minX) {
            p.x = maxX - Math.random() * 14;
            p.y = minY + Math.random() * spanH;
            wrapped = true;
        } else if (p.x > maxX) {
            p.x = minX + Math.random() * 14;
            p.y = minY + Math.random() * spanH;
            wrapped = true;
        }
        if (p.y < minY) {
            p.y = maxY - Math.random() * 14;
            p.x = minX + Math.random() * spanW;
            wrapped = true;
        } else if (p.y > maxY) {
            p.y = minY + Math.random() * 14;
            p.x = minX + Math.random() * spanW;
            wrapped = true;
        }

        if (wrapped) {
            var nextBiome = getCurrentBiomeName(p.x, p.y);
            if (nextBiome !== p.biome) {
                _configureAmbientParticle(p, nextBiome);
            }
        }
    }
}

function drawAmbientParticles(dayInfo, layer, camX, camY, viewW, viewH, nowSec) {
    if (typeof ctx === "undefined" || !ctx) return;
    var nf = dayInfo ? dayInfo.nightFactor : 0;
    var isFirefly = nf > 0.25;
    var fireflyFade = isFirefly ? _atmoClamp((nf - 0.25) / 0.30, 0.25, 1) : 0;
    var drawGlowLayer = (layer === "glow");

    for (var i = 0; i < ambientParticles.length; i++) {
        var p = ambientParticles[i];
        var sx = p.x - camX;
        var sy = p.y - camY;
        if (sx < -36 || sy < -36 || sx > viewW + 36 || sy > viewH + 36) continue;

        var isEmissive = (p.biome === "Elf Forest") ||
            (p.biome === "Molten Lands") ||
            (p.biome === "Plains" && isFirefly);

        if (drawGlowLayer !== isEmissive) continue;

        if (p.biome === "Plains") {
            if (isFirefly) {
                var fPulse = 0.42 + 0.58 * (0.5 + 0.5 * Math.sin(nowSec * p.pulseSpeed + p.phase));
                var fAlpha = fPulse * fireflyFade;
                // Soft warm golden firefly aura
                fill(255, 224, 92, 0.24 * fAlpha);
                ellipse(sx, sy, p.size * 2.8, p.size * 2.8, 0);
                // Crisp glowing geometric core
                fill(255, 246, 152, 0.94 * fAlpha);
                rect(sx - p.size * 0.5, sy - p.size * 0.5, p.size, p.size, 0);
            } else {
                // Soft drifting dandelion flecks by day
                var dAlpha = p.alpha * (1 - _atmoClamp((nf - 0.12) / 0.15, 0, 1));
                if (dAlpha > 0.02) {
                    fill(252, 250, 232, dAlpha);
                    rect(sx - p.size * 0.5, sy - p.size * 0.5, p.size, p.size, 0);
                    if (p.variant === 0) {
                        fill(255, 255, 255, dAlpha * 0.55);
                        rect(sx - p.size * 0.5 - 2, sy - 1, p.size + 4, 1.5, 0);
                    }
                }
            }
        } else if (p.biome === "Desert") {
            // Fast horizontal warm sand dust streaks & squares
            if (p.variant === 2) {
                fill(236, 194, 114, p.alpha);
                rect(sx, sy, p.size, p.size, 0.35);
            } else {
                var rCol = p.variant === 0 ? 244 : 226;
                var gCol = p.variant === 0 ? 210 : 178;
                var bCol = p.variant === 0 ? 138 : 98;
                fill(rCol, gCol, bCol, p.alpha);
                rect(sx, sy, p.length, p.size * 0.62, 0);
            }
        } else if (p.biome === "Snow") {
            // Crisp diagonal falling white & icy-blue square snowflakes
            var rot = p.variant === 2 ? Math.PI / 4 : 0;
            // Subtle cool slate rim so crisp snowflakes pop against snow ground
            fill(98, 134, 168, p.alpha * 0.32);
            rect(sx - 1, sy - 1, p.size + 2, p.size + 2, rot);
            if (p.variant === 1) {
                fill(186, 228, 255, p.alpha);
            } else {
                fill(250, 253, 255, p.alpha);
            }
            rect(sx, sy, p.size, p.size, rot);
        } else if (p.biome === "Elf Forest") {
            // Floating emerald & mint spirit motes bobbing softly upward
            var mPulse = 0.55 + 0.45 * (0.5 + 0.5 * Math.sin(nowSec * p.pulseSpeed + p.phase));
            var nightBoost = 1 + nf * 0.35;
            var mHaloA = _atmoClamp(0.22 * mPulse * nightBoost, 0, 0.45);
            fill(68, 238, 158, mHaloA);
            ellipse(sx, sy, p.size * 2.5, p.size * 2.5, 0);
            if (p.variant === 0) {
                fill(72, 238, 152, p.alpha * mPulse);
            } else if (p.variant === 1) {
                fill(164, 255, 214, p.alpha * mPulse);
            } else {
                fill(218, 255, 238, p.alpha * mPulse);
            }
            rect(sx, sy - p.size * 0.7, p.size, p.size, Math.PI / 4);
        } else if (p.biome === "Molten Lands") {
            // Rising glowing orange-gold volcanic embers
            var ePulse = 0.52 + 0.48 * (0.5 + 0.5 * Math.sin(nowSec * p.pulseSpeed + p.phase));
            fill(255, 118, 28, 0.28 * ePulse);
            ellipse(sx, sy, p.size * 2.4, p.size * 2.4, 0);
            if (p.variant === 0) {
                fill(255, 218, 76, p.alpha * ePulse);
            } else if (p.variant === 1) {
                fill(255, 128, 32, p.alpha * ePulse);
            } else {
                fill(248, 72, 22, p.alpha * ePulse);
            }
            rect(sx - p.size * 0.5, sy - p.size * 0.5, p.size, p.size, 0);
        }
    }
}

// ---------------------------------------------------------
// 4. COZY DUSK/NIGHT WASH & NIGHTTIME LIGHT HALOS
// ---------------------------------------------------------

function _drawSoftLightHalo(sx, sy, radius, r, g, b, alpha, viewW, viewH) {
    if (alpha <= 0.004 || radius <= 2) return;
    if (sx < -radius - 20 || sy < -radius - 20 || sx > viewW + radius + 20 || sy > viewH + radius + 20) return;

    var usedGradient = false;
    if (typeof ctx.createRadialGradient === "function") {
        try {
            var grad = ctx.createRadialGradient(sx, sy, radius * 0.08, sx, sy, radius);
            if (grad && typeof grad.addColorStop === "function") {
                grad.addColorStop(0, "rgba(" + r + ", " + g + ", " + b + ", " + alpha.toFixed(3) + ")");
                grad.addColorStop(0.45, "rgba(" + r + ", " + g + ", " + b + ", " + (alpha * 0.42).toFixed(3) + ")");
                grad.addColorStop(1, "rgba(" + r + ", " + g + ", " + b + ", 0)");
                ctx.fillStyle = grad;
                ellipse(sx, sy, radius, radius, 0);
                usedGradient = true;
            }
        } catch (e) {
            usedGradient = false;
        }
    }

    if (!usedGradient) {
        // Clean geometric concentric fallback (headless VM & legacy canvas safe)
        fill(r, g, b, alpha * 0.28);
        ellipse(sx, sy, radius, radius, 0);
        fill(r, g, b, alpha * 0.42);
        ellipse(sx, sy, radius * 0.62, radius * 0.62, 0);
        fill(r, g, b, alpha * 0.55);
        ellipse(sx, sy, radius * 0.30, radius * 0.30, 0);
    }
}

function drawNightLightHalos(nightFactor, nowMs, camX, camY, viewW, viewH) {
    if (typeof ctx === "undefined" || !ctx) return;
    if (typeof scene !== "undefined" && scene !== "adventure") return;
    if (nightFactor <= 0.15) return;

    var strength = _atmoClamp((nightFactor - 0.15) / 0.85, 0, 1);
    var nowSec = (typeof nowMs === "number" ? nowMs : Date.now()) * 0.001;
    var breathe = Math.sin(nowSec * 3.1) * 4;
    var flicker = Math.sin(nowSec * 9.5) * 6 + Math.sin(nowSec * 15.2) * 3;

    var prevComposite = ctx.globalCompositeOperation;
    ctx.save();
    try {
        ctx.globalCompositeOperation = "lighter";

        // 1. Local player warm lantern glow
        if (typeof player !== "undefined" && player && typeof player.x === "number" && typeof player.y === "number") {
            _drawSoftLightHalo(
                player.x - camX,
                player.y - camY,
                178 + breathe,
                255, 206, 114,
                0.20 * strength,
                viewW, viewH
            );
        }

        // 2. Starter Village center (200, 0) cozy town lantern glow + Blacksmith anvil ember
        _drawSoftLightHalo(
            200 - camX,
            0 - camY,
            430 + breathe * 1.5,
            255, 194, 96,
            0.18 * strength,
            viewW, viewH
        );
        _drawSoftLightHalo(
            415 - camX,
            -232 - camY,
            130 + flicker * 0.6,
            255, 134, 48,
            0.17 * strength,
            viewW, viewH
        );

        // 3. Nearby WORLD_POIS campfires, shrines, forges, oasis & dungeon portals
        if (typeof WORLD_POIS !== "undefined" && WORLD_POIS && WORLD_POIS.length) {
            for (var i = 0; i < WORLD_POIS.length; i++) {
                var poi = WORLD_POIS[i];
                if (!poi || poi.kind === "village") continue;
                var psx = poi.x - camX;
                var psy = poi.y - camY;

                if (poi.kind === "goblin_camp") {
                    // Central camp bonfire
                    _drawSoftLightHalo(psx, psy, 225 + flicker, 255, 142, 48, 0.24 * strength, viewW, viewH);
                } else if (poi.kind === "ice_fort") {
                    // Glacial Watchtower twin campfires (x - 110, x + 110 in pois.js)
                    _drawSoftLightHalo(psx - 110, psy, 185 + flicker, 255, 148, 56, 0.22 * strength, viewW, viewH);
                    _drawSoftLightHalo(psx + 110, psy, 185 - flicker * 0.8, 255, 148, 56, 0.22 * strength, viewW, viewH);
                } else if (poi.kind === "grove") {
                    // Moonwell Grove sacred emerald shrine
                    _drawSoftLightHalo(psx, psy, 290 + breathe * 2, 74, 242, 166, 0.24 * strength, viewW, viewH);
                } else if (poi.kind === "forge") {
                    // Obsidian Forge volcanic hearth
                    _drawSoftLightHalo(psx, psy, 305 + flicker * 1.1, 255, 114, 34, 0.26 * strength, viewW, viewH);
                } else if (poi.kind === "oasis") {
                    // Sunstone Oasis moonlit spring shimmer
                    _drawSoftLightHalo(psx, psy, 220 + breathe * 1.5, 96, 214, 242, 0.14 * strength, viewW, viewH);
                } else if (poi.kind === "dungeon" && poi.color && poi.color.length >= 3) {
                    // Subtle dungeon portal aura
                    _drawSoftLightHalo(psx, psy, 175 + breathe, poi.color[0], poi.color[1], poi.color[2], 0.14 * strength, viewW, viewH);
                }
            }
        }
    } finally {
        ctx.globalCompositeOperation = prevComposite || "source-over";
        ctx.restore();
    }
}

// ---------------------------------------------------------
// 5. MINIMAL BOTTOM-CENTER BIOME + SUN/MOON BADGE
// ---------------------------------------------------------

function drawTimeOfDayBadge() {
    if (typeof ctx === "undefined" || !ctx || typeof canvas === "undefined" || !canvas) return;
    if (typeof scene !== "undefined" && scene !== "adventure") return;
    if (typeof inventoryOpen !== "undefined" && inventoryOpen) return;
    if (typeof skillTreeOpen !== "undefined" && skillTreeOpen) return;
    if (typeof mapOpen !== "undefined" && mapOpen) return;
    if (typeof talking !== "undefined" && talking) return;

    var viewW = canvas.width || 1280;
    var viewH = canvas.height || 720;
    var info = getDayTimeInfo(Date.now());
    var pxWorld = (typeof player !== "undefined" && player && typeof player.x === "number") ? player.x : 0;
    var pyWorld = (typeof player !== "undefined" && player && typeof player.y === "number") ? player.y : 0;
    var biome = getCurrentBiomeName(pxWorld, pyWorld);

    var pw = 180;
    var ph = 24;
    var cx = Math.round(viewW / 2);
    var cy = Math.round(viewH - 16);
    var bx = Math.round(cx - pw / 2);
    var by = Math.round(cy - ph / 2);

    ctx.save();
    try {
        // Crisp 3px black Adventure Game 1.0 border + dark flat pill
        fill(0, 0, 0, 0.88);
        rect(bx - 3, by - 3, pw + 6, ph + 6, 0);
        fill(24, 28, 36, 0.90);
        rect(bx, by, pw, ph, 0);

        // Geometric Sun or Crescent Moon icon on the left
        var iconX = bx + 15;
        var iconY = by + ph / 2;

        if (info.phase === "Night") {
            // Crescent moon
            fill(216, 232, 255, 0.98);
            ellipse(iconX, iconY, 5.5, 5.5, 0);
            fill(24, 28, 36, 1);
            ellipse(iconX + 2.6, iconY - 1.7, 4.6, 4.6, 0);
            // Tiny star speck
            fill(238, 246, 255, 0.92);
            rect(iconX + 4, iconY - 5, 1.8, 1.8, 0);
        } else {
            var isWarm = (info.phase === "Dawn" || info.phase === "Dusk");
            var sr = 255;
            var sg = isWarm ? 154 : 216;
            var sb = isWarm ? 56 : 64;
            // Geometric cardinal + diagonal sun rays
            strokeWeight(1.5);
            stroke(sr, isWarm ? 196 : 236, isWarm ? 98 : 124, 0.92);
            line(iconX - 7.5, iconY, iconX + 7.5, iconY);
            line(iconX, iconY - 7.5, iconX, iconY + 7.5);
            line(iconX - 5.2, iconY - 5.2, iconX + 5.2, iconY + 5.2);
            line(iconX - 5.2, iconY + 5.2, iconX + 5.2, iconY - 5.2);
            // Sun disc
            fill(24, 28, 36, 1);
            ellipse(iconX, iconY, 5.2, 5.2, 0);
            fill(sr, sg, sb, 1);
            ellipse(iconX, iconY, 4.2, 4.2, 0);
        }

        // Crisp concise label ("Plains • Day")
        fill(238, 242, 248, 0.96);
        textAlign("center");
        text(biome + " \u2022 " + info.phase, bx + 24 + (pw - 28) / 2, by + 16, 12);
    } finally {
        ctx.restore();
    }
}

// ---------------------------------------------------------
// 6. MAIN ENTRY POINT (WORLD WEATHER + LIGHTING + HALOS)
// ---------------------------------------------------------

function updateAndDrawAtmosphere() {
    if (typeof ctx === "undefined" || !ctx || typeof canvas === "undefined" || !canvas) return;
    if (typeof scene !== "undefined" && scene !== "adventure") return;

    var nowMs = Date.now();
    var nowSec = nowMs * 0.001;
    var dt = (typeof frameDt === "number" && isFinite(frameDt) && frameDt > 0 && frameDt < 0.25) ? frameDt : 0.016;
    var viewW = canvas.width || 1280;
    var viewH = canvas.height || 720;
    var camX = (typeof cam !== "undefined" && cam && typeof cam.x === "number") ? cam.x : 0;
    var camY = (typeof cam !== "undefined" && cam && typeof cam.y === "number") ? cam.y : 0;

    var dayInfo = getDayTimeInfo(nowMs);

    // 1. Update & draw non-emissive biome weather particles (dandelions, sand, snow)
    updateAmbientParticles(dt, dayInfo, camX, camY, viewW, viewH, nowSec);
    drawAmbientParticles(dayInfo, "base", camX, camY, viewW, viewH, nowSec);

    // 2. Subtle warm dusk/dawn amber wash + readable cozy midnight-blue night wash
    if (dayInfo.duskFactor > 0.004) {
        var duskAlpha = _atmoClamp(dayInfo.duskFactor * ATMOSPHERE_MAX_DUSK_ALPHA, 0, ATMOSPHERE_MAX_DUSK_ALPHA);
        fill(235, 120, 42, duskAlpha);
        rect(0, 0, viewW, viewH, 0);
    }
    if (dayInfo.nightFactor > 0.004) {
        var nightAlpha = _atmoClamp(dayInfo.nightFactor * ATMOSPHERE_MAX_NIGHT_ALPHA, 0, ATMOSPHERE_MAX_NIGHT_ALPHA);
        fill(14, 22, 48, nightAlpha);
        rect(0, 0, viewW, viewH, 0);
    }

    // 3. Nighttime cozy light halos (player, Starter Village, POI campfires/shrines/forges)
    if (dayInfo.nightFactor > 0.15) {
        drawNightLightHalos(dayInfo.nightFactor, nowMs, camX, camY, viewW, viewH);
    }

    // 4. Emissive glowing particles rendered above night wash (fireflies, elf motes, volcanic embers)
    drawAmbientParticles(dayInfo, "glow", camX, camY, viewW, viewH, nowSec);
}
