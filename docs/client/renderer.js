/**
 * WorldRenderer — Clean Geometric Vector HTML5 Canvas Renderer
 *
 * Exposes `window.WorldRenderer`:
 *  - renderWorld(ctx, width, height, camera, state, world, localPlayer, profile, time)
 *  - drawWeaponGraphic(ctx, x, y, angle, size, itemDef, isTool, enchantColor)
 *  - drawMinimap(ctx, width, height, state, world, localPlayer)
 *
 * Design principles:
 *  - Crisp, colorful geometric vector graphics (circles, rounded rects, lines, triangles)
 *  - Zero `ctx.shadowBlur` bottlenecks (uses layered translucent geometric glows)
 *  - Fast viewport culling + Y-sorted depth rendering + smooth behind-prop transparency
 *  - Blocky 3-tone swaying trees, 7 distinct town shops, 4 bespoke procedural dungeons
 */
(function (global) {
    'use strict';

    // =========================================================================
    // 1. INTERNAL STATE CACHES (ZERO LEAKS, BOUNDED SIZE)
    // =========================================================================

    const _renderQueue = [];
    const _fadeAlpha = new Map();       // propKey -> current smoothly lerped alpha
    const _playerMeta = new Map();      // playerId -> { prevX, prevY, walkPhase, angleHistory, afterimages, lastSeen }
    let _lastTime = 0;
    let _frameCounter = 0;
    let _cachedDungeonBoundsRef = null;
    let _cachedDungeonBounds = null;

    // Reusable ambient particle table (camera-wrapped, zero per-frame allocations)
    const AMBIENT_SEEDS = [];
    for (let i = 0; i < 42; i++) {
        AMBIENT_SEEDS.push({
            rx: ((i * 73.137) % 1 + 1) % 1,
            ry: ((i * 37.913) % 1 + 1) % 1,
            spd: 0.65 + ((i * 19.7) % 1) * 0.85,
            size: 2.2 + ((i * 11.3) % 1) * 3.2,
            phase: (i * 2.39996) % (Math.PI * 2)
        });
    }

    // Tree biome palettes (3-tone blocky canopy + trunk + shade + branch)
    const TREE_PALETTES = {
        oak_tree: {
            deep: '#1b5424',
            mid: '#2e8538',
            bright: '#56bd53',
            trunk: '#7d522d',
            trunkShade: '#54341a',
            branch: '#4d2f17',
            style: 'oak'
        },
        town_tree: {
            deep: '#1e5c29',
            mid: '#359440',
            bright: '#62c95d',
            trunk: '#805530',
            trunkShade: '#57361c',
            branch: '#4f3018',
            style: 'oak'
        },
        sand_tree: {
            deep: '#4d6b27',
            mid: '#769c3c',
            bright: '#a6cc58',
            trunk: '#b88c4f',
            trunkShade: '#876230',
            branch: '#6e4e24',
            style: 'palm'
        },
        frost_pine: {
            deep: '#274f69',
            mid: '#4a85a8',
            bright: '#e0f2fe',
            trunk: '#57463e',
            trunkShade: '#382c27',
            branch: '#3a302b',
            style: 'pine'
        },
        elder_tree: {
            deep: '#0e4a2e',
            mid: '#198754',
            bright: '#5eead4',
            trunk: '#4b3b36',
            trunkShade: '#2e2320',
            branch: '#2e2421',
            glow: '#34d399',
            style: 'elder'
        },
        cinder_tree: {
            deep: '#291717',
            mid: '#6b1d1d',
            bright: '#f97316',
            trunk: '#292020',
            trunkShade: '#171111',
            branch: '#1d1515',
            glow: '#fb923c',
            style: 'cinder'
        }
    };

    // Ore vein palettes
    const ORE_PALETTES = {
        copper_vein: { rock: '#785a46', rockDark: '#523c2e', ore: '#ea8c4a', glint: '#fed7aa', shape: 'nugget' },
        iron_vein: { rock: '#64748b', rockDark: '#475569', ore: '#cbd5e1', glint: '#f8fafc', shape: 'nugget' },
        coal_vein: { rock: '#4b4540', rockDark: '#2f2b28', ore: '#1f2937', glint: '#6b7280', shape: 'chunk' },
        gold_vein: { rock: '#78716c', rockDark: '#524d49', ore: '#f59e0b', glint: '#fef08a', shape: 'nugget', sparkle: true },
        frost_crystal_vein: { rock: '#1e4b6b', rockDark: '#0f2d42', ore: '#38bdf8', glint: '#e0f2fe', shape: 'crystal', glow: '#38bdf8' },
        mithril_vein: { rock: '#21403e', rockDark: '#132625', ore: '#10b981', glint: '#a7f3d0', shape: 'crystal', glow: '#34d399' },
        obsidian_vein: { rock: '#27242b', rockDark: '#141217', ore: '#9333ea', glint: '#e9d5ff', shape: 'crystal', glow: '#a855f7' }
    };

    // Ground-only prop types drawn beneath characters (never Y-occluding)
    const GROUND_PROP_TYPES = new Set([
        'sand_ripple',
        'snowdrift',
        'ash_pile',
        'ember_crack',
        'cracked_tile',
        'sand_pile',
        'sandstone_rubble',
        'magma_crack',
        'basalt_rune',
        'lava_bubble',
        'flowerbed',
        'flower',
        'frozen_rift',
        'firefly_cluster'
    ]);

    // =========================================================================
    // 2. MATH, GEOMETRY & DATA HELPERS
    // =========================================================================

    function getGD() {
        return global.GameData || null;
    }

    function clamp(v, lo, hi) {
        return v < lo ? lo : (v > hi ? hi : v);
    }

    function lerp(a, b, t) {
        return a + (b - a) * t;
    }

    function angleDiff(a, b) {
        let d = b - a;
        while (d > Math.PI) d -= Math.PI * 2;
        while (d < -Math.PI) d += Math.PI * 2;
        return d;
    }

    function hash2D(ix, iy) {
        let h = (Math.imul(ix | 0, 374761393) + Math.imul(iy | 0, 668265263)) | 0;
        h = Math.imul(h ^ (h >>> 13), 1274126177);
        return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
    }

    function roundRectPath(ctx, x, y, w, h, r) {
        const rad = Math.min(r, w * 0.5, h * 0.5);
        ctx.beginPath();
        ctx.moveTo(x + rad, y);
        ctx.arcTo(x + w, y, x + w, y + h, rad);
        ctx.arcTo(x + w, y + h, x, y + h, rad);
        ctx.arcTo(x, y + h, x, y, rad);
        ctx.arcTo(x, y, x + w, y, rad);
        ctx.closePath();
    }

    function fillRoundRect(ctx, x, y, w, h, r, color) {
        roundRectPath(ctx, x, y, w, h, r);
        ctx.fillStyle = color;
        ctx.fill();
    }

    function strokeRoundRect(ctx, x, y, w, h, r, color, lineWidth) {
        roundRectPath(ctx, x, y, w, h, r);
        ctx.strokeStyle = color;
        ctx.lineWidth = lineWidth || 1.5;
        ctx.stroke();
    }

    function forEachEntry(collection, cb) {
        if (!collection) return;
        if (Array.isArray(collection)) {
            for (let i = 0; i < collection.length; i++) {
                if (collection[i] != null) cb(collection[i], i);
            }
        } else if (collection instanceof Map) {
            collection.forEach(function (val, key) {
                if (val != null) cb(val, key);
            });
        } else if (typeof collection === 'object') {
            const keys = Object.keys(collection);
            for (let i = 0; i < keys.length; i++) {
                const v = collection[keys[i]];
                if (v != null) cb(v, keys[i]);
            }
        }
    }

    function getLookupEntry(collection, id) {
        if (!collection || id == null) return null;
        if (collection instanceof Map) return collection.get(id) || null;
        if (Array.isArray(collection)) return null;
        return collection[id] || null;
    }

    function buildIdLookup(collection) {
        if (!collection) return null;
        if (!Array.isArray(collection)) return collection;
        const map = Object.create(null);
        for (let i = 0; i < collection.length; i++) {
            const item = collection[i];
            if (item && item.id != null) map[item.id] = item;
        }
        return map;
    }

    function getFadeAlpha(key, occluded, dt) {
        const target = occluded ? 0.35 : 1.0;
        let cur = _fadeAlpha.get(key);
        if (cur === undefined) {
            cur = target;
        } else {
            const step = Math.min(1, dt * 14);
            cur = cur + (target - cur) * step;
            if (Math.abs(cur - target) < 0.01) cur = target;
        }
        if (cur >= 0.995 && !occluded) {
            _fadeAlpha.delete(key);
            return 1.0;
        }
        _fadeAlpha.set(key, cur);
        return cur;
    }

    function isPlayerBehindBox(localPlayer, sortY, minX, maxX, minY, maxY) {
        if (!localPlayer || localPlayer.dead || localPlayer.alive === false) return false;
        const px = localPlayer.x;
        const py = localPlayer.y;
        const pr = (localPlayer.r || 20) * 0.72;
        if (py >= sortY) return false;
        return (
            px + pr > minX &&
            px - pr < maxX &&
            py + pr > minY &&
            py - pr < maxY
        );
    }

    function drawSoftGlow(ctx, x, y, radius, color, alpha) {
        ctx.save();
        const baseAlpha = ctx.globalAlpha;
        ctx.fillStyle = color;
        ctx.globalAlpha = baseAlpha * alpha * 0.38;
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = baseAlpha * alpha * 0.65;
        ctx.beginPath();
        ctx.arc(x, y, radius * 0.56, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    function drawPromptPill(ctx, x, y, text, accentColor, time) {
        const bob = Math.sin(time * 4.5) * 3;
        const py = y + bob;
        ctx.save();
        ctx.font = '700 12px Inter, Segoe UI, sans-serif';
        const tw = ctx.measureText(text).width;
        const pw = tw + 20;
        const ph = 24;

        fillRoundRect(ctx, x - pw * 0.5, py - ph * 0.5, pw, ph, 12, 'rgba(15, 23, 42, 0.88)');
        strokeRoundRect(ctx, x - pw * 0.5, py - ph * 0.5, pw, ph, 12, accentColor || '#38bdf8', 1.6);

        ctx.fillStyle = '#f8fafc';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, x, py + 0.5);
        ctx.restore();
    }

    function drawStar(ctx, cx, cy, outerR, innerR, points, fillColor, strokeColor) {
        ctx.beginPath();
        const step = Math.PI / points;
        for (let i = 0; i < points * 2; i++) {
            const r = i % 2 === 0 ? outerR : innerR;
            const a = i * step - Math.PI * 0.5;
            const sx = cx + Math.cos(a) * r;
            const sy = cy + Math.sin(a) * r;
            if (i === 0) ctx.moveTo(sx, sy);
            else ctx.lineTo(sx, sy);
        }
        ctx.closePath();
        if (fillColor) {
            ctx.fillStyle = fillColor;
            ctx.fill();
        }
        if (strokeColor) {
            ctx.strokeStyle = strokeColor;
            ctx.lineWidth = 1.2;
            ctx.stroke();
        }
    }

    // =========================================================================
    // 3. REUSABLE PROCEDURAL WEAPON & TOOL GRAPHIC RENDERER
    // =========================================================================

    /**
     * Renders any weapon or gathering tool cleanly at (x, y) oriented along `angle`.
     * Reusable for both in-world player hands and Shop / Inventory UI preview cards.
     *
     * @param {CanvasRenderingContext2D} ctx
     * @param {number} x
     * @param {number} y
     * @param {number} angle
     * @param {number} size        Visual length (defaults to itemDef.reach or 64)
     * @param {object|string} itemDef  Weapon or Tool definition (or id string)
     * @param {boolean} [isTool]
     * @param {string|null} [enchantColor]
     */
    function drawWeaponGraphic(ctx, x, y, angle, size, itemDef, isTool, enchantColor) {
        const GD = getGD();
        let def = itemDef;
        if (typeof def === 'string' && GD) {
            def = (isTool ? GD.TOOLS[def] : GD.WEAPONS[def]) || GD.WEAPONS[def] || GD.TOOLS[def] || null;
        }
        if (!def) {
            def = { kind: 'sword', color: '#8b5a2b', bladeColor: '#cbd5e1', reach: 64, width: 10 };
        }

        const treatAsTool = Boolean(isTool || def.toolType);
        const L = Math.max(22, size || def.reach || 64);
        const scale = L / 74;
        const gripColor = def.color || '#78350f';
        const bladeColor = def.bladeColor || def.color || '#cbd5e1';
        const kind = treatAsTool ? (def.toolType || 'pickaxe') : (def.kind || 'sword');
        const auraColor = enchantColor || null;
        const t = _lastTime || 0;

        // Subtle base offset: pommel at -0.18*L, tip at +0.82*L
        const startX = -L * 0.18;
        const endX = L * 0.82;

        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle || 0);
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';

        if (kind === 'pickaxe') {
            const handleThick = Math.max(3.2, 5.2 * scale);
            const headX = L * 0.56;
            const headSpan = L * 0.34;
            const headThick = Math.max(4.5, 8 * scale);

            // Handle shaft
            fillRoundRect(ctx, startX, -handleThick * 0.5, L * 0.80, handleThick, 2, '#8b5a2b');
            strokeRoundRect(ctx, startX, -handleThick * 0.5, L * 0.80, handleThick, 2, '#3b2410', 1.3);

            // Enchant glow behind head
            if (auraColor) {
                ctx.save();
                ctx.globalAlpha = 0.28;
                ctx.fillStyle = auraColor;
                ctx.beginPath();
                ctx.arc(headX, 0, headSpan * 0.78, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }

            // Twin curved pickaxe prongs
            ctx.beginPath();
            ctx.moveTo(headX + headThick * 0.6, 0);
            ctx.quadraticCurveTo(headX + headThick * 0.55, -headSpan * 0.55, headX - headThick * 1.15, -headSpan);
            ctx.quadraticCurveTo(headX - headThick * 0.25, -headSpan * 0.45, headX - headThick * 0.55, 0);
            ctx.quadraticCurveTo(headX - headThick * 0.25, headSpan * 0.45, headX - headThick * 1.15, headSpan);
            ctx.quadraticCurveTo(headX + headThick * 0.55, headSpan * 0.55, headX + headThick * 0.6, 0);
            ctx.closePath();
            ctx.fillStyle = bladeColor;
            ctx.fill();
            ctx.strokeStyle = '#1e293b';
            ctx.lineWidth = 1.6;
            ctx.stroke();

            // Specular highlight along front edge
            ctx.beginPath();
            ctx.moveTo(headX + headThick * 0.25, -headSpan * 0.65);
            ctx.lineTo(headX + headThick * 0.38, 0);
            ctx.lineTo(headX + headThick * 0.25, headSpan * 0.65);
            ctx.strokeStyle = 'rgba(255,255,255,0.55)';
            ctx.lineWidth = Math.max(1.2, 1.8 * scale);
            ctx.stroke();

            // Socket collar
            fillRoundRect(ctx, headX - headThick * 0.55, -headThick * 0.55, headThick * 1.15, headThick * 1.1, 2, '#475569');
            strokeRoundRect(ctx, headX - headThick * 0.55, -headThick * 0.55, headThick * 1.15, headThick * 1.1, 2, '#1e293b', 1.3);
        } else if (kind === 'axe') {
            const handleThick = Math.max(3.4, 5.4 * scale);
            const headX = L * 0.56;
            const bladeDrop = L * 0.32;
            const bladeW = L * 0.26;

            // Handle shaft
            fillRoundRect(ctx, startX, -handleThick * 0.5, L * 0.84, handleThick, 2, '#8b5a2b');
            strokeRoundRect(ctx, startX, -handleThick * 0.5, L * 0.84, handleThick, 2, '#3b2410', 1.3);

            if (auraColor) {
                ctx.save();
                ctx.globalAlpha = 0.28;
                ctx.fillStyle = auraColor;
                ctx.beginPath();
                ctx.arc(headX, bladeDrop * 0.35, bladeDrop * 0.9, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }

            // Swept cleaver axe blade (main side + small rear poll)
            ctx.beginPath();
            ctx.moveTo(headX - bladeW * 0.45, -handleThick * 0.7);
            ctx.lineTo(headX + bladeW * 0.45, -handleThick * 0.7);
            ctx.lineTo(headX + bladeW * 0.75, bladeDrop * 0.85);
            ctx.quadraticCurveTo(headX, bladeDrop * 1.18, headX - bladeW * 0.68, bladeDrop * 0.78);
            ctx.closePath();
            ctx.fillStyle = bladeColor;
            ctx.fill();
            ctx.strokeStyle = '#1e293b';
            ctx.lineWidth = 1.6;
            ctx.stroke();

            // Bright cutting bevel edge
            ctx.beginPath();
            ctx.moveTo(headX + bladeW * 0.62, bladeDrop * 0.74);
            ctx.quadraticCurveTo(headX, bladeDrop * 1.02, headX - bladeW * 0.56, bladeDrop * 0.68);
            ctx.strokeStyle = 'rgba(255,255,255,0.7)';
            ctx.lineWidth = Math.max(1.5, 2.2 * scale);
            ctx.stroke();

            // Rear hammer poll
            fillRoundRect(ctx, headX - bladeW * 0.38, -handleThick * 1.25, bladeW * 0.76, handleThick * 0.75, 2, '#475569');
            strokeRoundRect(ctx, headX - bladeW * 0.38, -handleThick * 1.25, bladeW * 0.76, handleThick * 0.75, 2, '#1e293b', 1.2);
        } else if (kind === 'spear') {
            const shaftThick = Math.max(3, 4.6 * scale);
            const tipLen = L * 0.28;
            const tipW = Math.max(5.5, 9 * scale);
            const shaftEnd = endX - tipLen * 0.72;

            // Long spear shaft
            fillRoundRect(ctx, startX, -shaftThick * 0.5, shaftEnd - startX, shaftThick, 2, gripColor);
            strokeRoundRect(ctx, startX, -shaftThick * 0.5, shaftEnd - startX, shaftThick, 2, '#1e293b', 1.3);

            // Collar wrap near spearhead
            fillRoundRect(ctx, shaftEnd - 7 * scale, -shaftThick * 0.9, 8 * scale, shaftThick * 1.8, 2, '#fbbf24');

            // Halberd crescent side-blade for Heartwood Spear
            if (def.id === 'elder_halberd') {
                ctx.beginPath();
                ctx.moveTo(shaftEnd - 6 * scale, 0);
                ctx.lineTo(shaftEnd + tipLen * 0.32, tipW * 1.65);
                ctx.quadraticCurveTo(shaftEnd - 2 * scale, tipW * 2.1, shaftEnd - 14 * scale, tipW * 1.1);
                ctx.closePath();
                ctx.fillStyle = bladeColor;
                ctx.fill();
                ctx.strokeStyle = '#1e293b';
                ctx.lineWidth = 1.5;
                ctx.stroke();
            }

            if (auraColor) {
                ctx.save();
                ctx.globalAlpha = 0.3;
                ctx.fillStyle = auraColor;
                ctx.beginPath();
                ctx.moveTo(shaftEnd - 4, 0);
                ctx.lineTo(shaftEnd + tipLen * 0.35, -tipW * 1.35);
                ctx.lineTo(endX + 5, 0);
                ctx.lineTo(shaftEnd + tipLen * 0.35, tipW * 1.35);
                ctx.closePath();
                ctx.fill();
                ctx.restore();
            }

            // Razor diamond spearhead
            ctx.beginPath();
            ctx.moveTo(shaftEnd - 2, 0);
            ctx.lineTo(shaftEnd + tipLen * 0.32, -tipW);
            ctx.lineTo(endX, 0);
            ctx.lineTo(shaftEnd + tipLen * 0.32, tipW);
            ctx.closePath();
            ctx.fillStyle = bladeColor;
            ctx.fill();
            ctx.strokeStyle = '#1e293b';
            ctx.lineWidth = 1.6;
            ctx.stroke();

            // Center ridge
            ctx.beginPath();
            ctx.moveTo(shaftEnd + 1, 0);
            ctx.lineTo(endX - 3, 0);
            ctx.strokeStyle = 'rgba(255,255,255,0.68)';
            ctx.lineWidth = Math.max(1.2, 1.8 * scale);
            ctx.stroke();
        } else if (kind === 'mace') {
            const shaftThick = Math.max(3.6, 5.4 * scale);
            const headR = Math.max(8, 12.5 * scale);
            const headX = endX - headR * 0.9;

            // Reinforced shaft
            fillRoundRect(ctx, startX, -shaftThick * 0.5, headX - startX, shaftThick, 2, gripColor);
            strokeRoundRect(ctx, startX, -shaftThick * 0.5, headX - startX, shaftThick, 2, '#1e293b', 1.3);

            // Pommel cap
            ctx.beginPath();
            ctx.arc(startX, 0, shaftThick * 0.78, 0, Math.PI * 2);
            ctx.fillStyle = '#475569';
            ctx.fill();
            ctx.strokeStyle = '#1e293b';
            ctx.lineWidth = 1.2;
            ctx.stroke();

            if (auraColor) {
                drawSoftGlow(ctx, headX, 0, headR * 1.65, auraColor, 0.55);
            }

            // Spikes around mace head
            ctx.fillStyle = '#e2e8f0';
            ctx.strokeStyle = '#1e293b';
            ctx.lineWidth = 1.3;
            for (let i = 0; i < 6; i++) {
                const a = (i / 6) * Math.PI * 2;
                const bx = headX + Math.cos(a) * (headR * 0.72);
                const by = Math.sin(a) * (headR * 0.72);
                const tx = headX + Math.cos(a) * (headR * 1.42);
                const ty = Math.sin(a) * (headR * 1.42);
                const px = -Math.sin(a) * (headR * 0.28);
                const py = Math.cos(a) * (headR * 0.28);
                ctx.beginPath();
                ctx.moveTo(bx + px, by + py);
                ctx.lineTo(tx, ty);
                ctx.lineTo(bx - px, by - py);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
            }

            // Core mace head
            ctx.beginPath();
            ctx.arc(headX, 0, headR, 0, Math.PI * 2);
            ctx.fillStyle = bladeColor;
            ctx.fill();
            ctx.strokeStyle = '#1e293b';
            ctx.lineWidth = 1.8;
            ctx.stroke();

            // Specular ring highlight
            ctx.beginPath();
            ctx.arc(headX - headR * 0.22, -headR * 0.22, headR * 0.34, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(255,255,255,0.45)';
            ctx.fill();
        } else if (kind === 'katana') {
            const hiltLen = L * 0.24;
            const guardX = startX + hiltLen;
            const bladeW = Math.max(4, 6.2 * scale);

            // Wrapped hilt
            fillRoundRect(ctx, startX, -bladeW * 0.45, hiltLen, bladeW * 0.9, 2, gripColor);
            strokeRoundRect(ctx, startX, -bladeW * 0.45, hiltLen, bladeW * 0.9, 2, '#0f172a', 1.2);

            // Enchant aura along curved blade
            if (auraColor) {
                ctx.save();
                ctx.globalAlpha = 0.28;
                ctx.strokeStyle = auraColor;
                ctx.lineWidth = bladeW * 2.1;
                ctx.beginPath();
                ctx.moveTo(guardX + 2, 0);
                ctx.quadraticCurveTo(L * 0.42, -bladeW * 0.85, endX, -bladeW * 0.2);
                ctx.stroke();
                ctx.restore();
            }

            // Sleek curved single-edge katana blade
            ctx.beginPath();
            ctx.moveTo(guardX, -bladeW * 0.42);
            ctx.quadraticCurveTo(L * 0.42, -bladeW * 1.15, endX, -bladeW * 0.28);
            ctx.lineTo(endX - bladeW * 1.2, bladeW * 0.45);
            ctx.quadraticCurveTo(L * 0.42, -bladeW * 0.15, guardX, bladeW * 0.42);
            ctx.closePath();
            ctx.fillStyle = bladeColor;
            ctx.fill();
            ctx.strokeStyle = '#1e293b';
            ctx.lineWidth = 1.5;
            ctx.stroke();

            // Razor gleam edge
            ctx.beginPath();
            ctx.moveTo(guardX + 3, -bladeW * 0.35);
            ctx.quadraticCurveTo(L * 0.42, -bladeW * 0.98, endX - 2, -bladeW * 0.26);
            ctx.strokeStyle = 'rgba(255,255,255,0.8)';
            ctx.lineWidth = Math.max(1.2, 1.6 * scale);
            ctx.stroke();

            // Tsuba oval guard
            fillRoundRect(ctx, guardX - 2.5 * scale, -bladeW * 1.25, 5 * scale, bladeW * 2.5, 2, '#fbbf24');
            strokeRoundRect(ctx, guardX - 2.5 * scale, -bladeW * 1.25, 5 * scale, bladeW * 2.5, 2, '#1e293b', 1.2);
        } else {
            // 'sword' and 'greatsword'
            const isGreat = kind === 'greatsword';
            const hiltLen = L * (isGreat ? 0.24 : 0.22);
            const guardX = startX + hiltLen;
            const bladeHalfW = Math.max(isGreat ? 5.5 : 3.8, (isGreat ? 9.5 : 5.6) * scale);
            const guardHalfH = bladeHalfW * (isGreat ? 1.85 : 2.05);
            const tipStart = endX - bladeHalfW * (isGreat ? 1.9 : 2.1);

            // Grip
            fillRoundRect(ctx, startX, -bladeHalfW * 0.42, hiltLen, bladeHalfW * 0.84, 2, gripColor);
            strokeRoundRect(ctx, startX, -bladeHalfW * 0.42, hiltLen, bladeHalfW * 0.84, 2, '#1e293b', 1.2);

            // Pommel
            ctx.beginPath();
            ctx.arc(startX, 0, bladeHalfW * (isGreat ? 0.65 : 0.72), 0, Math.PI * 2);
            ctx.fillStyle = '#fbbf24';
            ctx.fill();
            ctx.strokeStyle = '#1e293b';
            ctx.lineWidth = 1.2;
            ctx.stroke();

            // Enchant aura silhouette
            if (auraColor) {
                ctx.save();
                ctx.globalAlpha = 0.28;
                ctx.fillStyle = auraColor;
                ctx.beginPath();
                ctx.moveTo(guardX, -bladeHalfW * 1.55);
                ctx.lineTo(tipStart, -bladeHalfW * 1.45);
                ctx.lineTo(endX + 5, 0);
                ctx.lineTo(tipStart, bladeHalfW * 1.45);
                ctx.lineTo(guardX, bladeHalfW * 1.55);
                ctx.closePath();
                ctx.fill();
                ctx.restore();
            }

            // Main blade body
            ctx.beginPath();
            ctx.moveTo(guardX, -bladeHalfW);
            ctx.lineTo(tipStart, -bladeHalfW * (isGreat ? 0.94 : 0.82));
            ctx.lineTo(endX, 0);
            ctx.lineTo(tipStart, bladeHalfW * (isGreat ? 0.94 : 0.82));
            ctx.lineTo(guardX, bladeHalfW);
            ctx.closePath();
            ctx.fillStyle = bladeColor;
            ctx.fill();
            ctx.strokeStyle = '#1e293b';
            ctx.lineWidth = isGreat ? 2.0 : 1.5;
            ctx.stroke();

            // Upper bevel bright half
            ctx.beginPath();
            ctx.moveTo(guardX + 1, -bladeHalfW + 1);
            ctx.lineTo(tipStart, -bladeHalfW * (isGreat ? 0.86 : 0.74));
            ctx.lineTo(endX - 2, 0);
            ctx.lineTo(guardX + 1, 0);
            ctx.closePath();
            ctx.fillStyle = 'rgba(255,255,255,0.28)';
            ctx.fill();

            // Central fuller line (molten glow on Dragon Slayer!)
            ctx.beginPath();
            ctx.moveTo(guardX + 4 * scale, 0);
            ctx.lineTo(tipStart - 2 * scale, 0);
            ctx.strokeStyle = def.id === 'dragon_slayer' ? '#fde047' : 'rgba(15,23,42,0.28)';
            ctx.lineWidth = Math.max(1.4, (isGreat ? 3.0 : 1.6) * scale);
            ctx.stroke();

            // Crossguard
            fillRoundRect(
                ctx,
                guardX - (isGreat ? 4.5 : 3.2) * scale,
                -guardHalfH,
                (isGreat ? 9 : 6.4) * scale,
                guardHalfH * 2,
                2.5,
                isGreat ? '#475569' : '#d97706'
            );
            strokeRoundRect(
                ctx,
                guardX - (isGreat ? 4.5 : 3.2) * scale,
                -guardHalfH,
                (isGreat ? 9 : 6.4) * scale,
                guardHalfH * 2,
                2.5,
                '#1e293b',
                1.4
            );
        }

        // Animated enchantment diamond sparks along the blade
        if (auraColor) {
            ctx.fillStyle = auraColor;
            for (let i = 0; i < 3; i++) {
                const prog = ((t * 0.9 + i * 0.33) % 1);
                const sx = lerp(L * 0.12, L * 0.78, prog);
                const sy = Math.sin(t * 6 + i * 2.1) * (5.5 * scale);
                const sr = (2.0 + Math.sin(prog * Math.PI) * 2.2) * Math.max(0.7, scale);
                ctx.save();
                ctx.globalAlpha = Math.sin(prog * Math.PI) * 0.9;
                ctx.translate(sx, sy);
                ctx.rotate(Math.PI * 0.25);
                ctx.fillRect(-sr * 0.5, -sr * 0.5, sr, sr);
                ctx.restore();
            }
        }

        ctx.restore();
    }

    // =========================================================================
    // 4. BLOCKY LAYERED SWAYING TREES & GEOMETRIC ORE VEINS
    // =========================================================================

    function drawBlockyTree(ctx, x, y, type, scale, phase, time, shakeX, hitFlash, depleted, hpRatio) {
        const pal = TREE_PALETTES[type] || TREE_PALETTES.oak_tree;
        const s = scale || 1;

        ctx.save();
        ctx.translate(x + (shakeX || 0), y);

        // Ground shadow ellipse
        ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
        ctx.beginPath();
        ctx.ellipse(0, 5 * s, (depleted ? 22 : 42) * s, (depleted ? 9 : 15) * s, 0, 0, Math.PI * 2);
        ctx.fill();

        if (depleted) {
            // Clean flat-topped chopped stump with blocky root flares
            const tw = 22 * s;
            const th = 16 * s;
            ctx.fillStyle = pal.trunk;
            ctx.fillRect(-tw * 0.5, -th, tw, th);
            ctx.fillStyle = pal.trunkShade;
            ctx.fillRect(tw * 0.14, -th, tw * 0.36, th);
            // Root flares
            ctx.fillStyle = pal.trunk;
            ctx.fillRect(-tw * 0.78, -6 * s, 7 * s, 7 * s);
            ctx.fillStyle = pal.trunkShade;
            ctx.fillRect(tw * 0.42, -6 * s, 7 * s, 7 * s);
            // Cut top wood ring
            ctx.fillStyle = '#d6b485';
            ctx.fillRect(-tw * 0.5, -th - 3 * s, tw, 6 * s);
            ctx.strokeStyle = '#52341a';
            ctx.lineWidth = 1.4;
            ctx.strokeRect(-tw * 0.5, -th - 3 * s, tw, 6 * s);
            ctx.restore();
            return;
        }

        // Squash-stretch bounce when hit
        if (hitFlash > 0) {
            ctx.scale(1 + hitFlash * 0.08, 1 - hitFlash * 0.06);
        }

        const trunkW = (pal.style === 'palm' ? 16 : 22) * s;
        const trunkH = (pal.style === 'palm' ? 68 : 56) * s;

        // 1. Sturdy rectangular trunk + darker side-shade strip + blocky root flares
        ctx.fillStyle = pal.trunk;
        ctx.fillRect(-trunkW * 0.5, -trunkH, trunkW, trunkH);
        ctx.fillStyle = pal.trunkShade;
        ctx.fillRect(trunkW * 0.12, -trunkH, trunkW * 0.38, trunkH);

        // Blocky root flares at bottom
        ctx.fillStyle = pal.trunk;
        ctx.fillRect(-trunkW * 0.85, -10 * s, trunkW * 0.45, 11 * s);
        ctx.fillRect(-trunkW * 0.55, -16 * s, trunkW * 0.25, 7 * s);
        ctx.fillStyle = pal.trunkShade;
        ctx.fillRect(trunkW * 0.38, -10 * s, trunkW * 0.48, 11 * s);
        ctx.fillRect(trunkW * 0.28, -15 * s, trunkW * 0.24, 6 * s);

        // Special trunk details (palm rings / elder glow / cinder crack)
        if (pal.style === 'palm') {
            ctx.fillStyle = 'rgba(0,0,0,0.16)';
            for (let ry = -14; ry > -trunkH + 6; ry -= 12) {
                ctx.fillRect(-trunkW * 0.5, ry * s, trunkW, 3 * s);
            }
        } else if (pal.glow) {
            ctx.save();
            ctx.globalAlpha *= 0.72;
            ctx.fillStyle = pal.glow;
            ctx.fillRect(-2 * s, -trunkH + 10 * s, 4 * s, trunkH - 22 * s);
            ctx.restore();
        }

        // Trunk crisp outline
        ctx.strokeStyle = 'rgba(20, 14, 10, 0.55)';
        ctx.lineWidth = 1.6;
        ctx.strokeRect(-trunkW * 0.5, -trunkH, trunkW, trunkH);

        // 2. Visible dark-brown angled rectangular/line branches reaching upward/outward into the crown
        const sway0 = Math.sin(time * 1.9 + phase) * 2.2 * s;
        ctx.strokeStyle = pal.branch;
        ctx.lineCap = 'square';
        ctx.lineWidth = Math.max(4, 6.2 * s);
        ctx.beginPath();
        // Left branch
        ctx.moveTo(-trunkW * 0.22, -trunkH * 0.64);
        ctx.lineTo(-27 * s + sway0 * 0.4, -trunkH - 12 * s);
        // Right branch
        ctx.moveTo(trunkW * 0.22, -trunkH * 0.74);
        ctx.lineTo(28 * s + sway0 * 0.4, -trunkH - 16 * s);
        // Center-upper fork
        ctx.moveTo(0, -trunkH * 0.85);
        ctx.lineTo(2 * s + sway0 * 0.5, -trunkH - 28 * s);
        ctx.stroke();

        // 3. Layered overlapping squares/rectangles canopy in 3 distinct tones + gentle sway!
        //    Sway formula: Math.sin(time * 1.9 + phase + layerIdx * 0.75) * (2.2 + layerIdx * 1.3)
        let layers;
        if (pal.style === 'pine') {
            // Tiered conical frosty pine blocks
            layers = [
                // Layer 0: Deep shaded bottom tier blocks
                {
                    idx: 0,
                    tone: pal.deep,
                    blocks: [
                        [-46, -64, 34, 24],
                        [-14, -60, 32, 24],
                        [14, -64, 32, 24],
                        [-36, -86, 30, 22],
                        [6, -86, 30, 22]
                    ]
                },
                // Layer 1: Rich mid-tone pine body blocks
                {
                    idx: 1,
                    tone: pal.mid,
                    blocks: [
                        [-40, -72, 30, 22],
                        [-14, -74, 30, 24],
                        [10, -72, 30, 22],
                        [-28, -96, 26, 22],
                        [2, -96, 26, 22],
                        [-16, -116, 32, 22]
                    ]
                },
                // Layer 2: Bright snow-lit upper cap squares
                {
                    idx: 2,
                    tone: pal.bright,
                    blocks: [
                        [-34, -76, 20, 12],
                        [14, -76, 20, 12],
                        [-22, -102, 22, 13],
                        [2, -102, 20, 13],
                        [-13, -124, 26, 16],
                        [-7, -134, 14, 12]
                    ]
                }
            ];
        } else if (pal.style === 'palm') {
            // Splayed blocky desert palm fronds
            layers = [
                {
                    idx: 0,
                    tone: pal.deep,
                    blocks: [
                        [-52, -74, 32, 16],
                        [20, -74, 32, 16],
                        [-34, -88, 28, 16],
                        [6, -88, 28, 16],
                        [-16, -70, 32, 16]
                    ]
                },
                {
                    idx: 1,
                    tone: pal.mid,
                    blocks: [
                        [-46, -84, 30, 16],
                        [16, -84, 30, 16],
                        [-26, -98, 26, 18],
                        [0, -98, 26, 18],
                        [-14, -108, 28, 16]
                    ]
                },
                {
                    idx: 2,
                    tone: pal.bright,
                    blocks: [
                        [-38, -90, 20, 11],
                        [18, -90, 20, 11],
                        [-18, -106, 18, 12],
                        [2, -106, 18, 12],
                        [-9, -116, 18, 11]
                    ]
                }
            ];
        } else {
            // Classic lush Oak / Town / Elder / Cinderbark blocky crown (matching user reference!)
            layers = [
                // Layer 0: Deep shaded bottom-edge squares
                {
                    idx: 0,
                    tone: pal.deep,
                    blocks: [
                        [-48, -78, 34, 30],
                        [-18, -72, 36, 30],
                        [14, -78, 34, 30],
                        [-42, -100, 30, 28],
                        [12, -100, 30, 28]
                    ]
                },
                // Layer 1: Rich mid-tone body squares
                {
                    idx: 1,
                    tone: pal.mid,
                    blocks: [
                        [-44, -92, 32, 30],
                        [-18, -96, 36, 32],
                        [12, -92, 32, 30],
                        [-30, -116, 32, 28],
                        [-2, -116, 32, 28]
                    ]
                },
                // Layer 2: Bright sun-lit upper highlight squares
                {
                    idx: 2,
                    tone: pal.bright,
                    blocks: [
                        [-36, -106, 24, 22],
                        [-12, -112, 26, 22],
                        [12, -104, 22, 20],
                        [-20, -126, 26, 20],
                        [2, -124, 22, 18]
                    ]
                }
            ];
        }

        for (let l = 0; l < layers.length; l++) {
            const layer = layers[l];
            const layerSway = Math.sin(time * 1.9 + phase + layer.idx * 0.75) * (2.2 + layer.idx * 1.3) * s;
            const blocks = layer.blocks;
            ctx.fillStyle = layer.tone;
            for (let b = 0; b < blocks.length; b++) {
                const bl = blocks[b];
                const bx = bl[0] * s + layerSway;
                const by = bl[1] * s;
                const bw = bl[2] * s;
                const bh = bl[3] * s;
                ctx.fillRect(bx, by, bw, bh);
                // Crisp subtle dark bottom-right edge on mid/deep blocks for geometric pop
                if (layer.idx < 2) {
                    ctx.fillStyle = 'rgba(0, 0, 0, 0.12)';
                    ctx.fillRect(bx, by + bh - 3 * s, bw, 3 * s);
                    ctx.fillStyle = layer.tone;
                }
            }
        }

        // Elder glowing spore flecks / Cinder rising ember flecks in crown
        if (pal.glow) {
            ctx.fillStyle = pal.glow;
            for (let i = 0; i < 3; i++) {
                const sp = (time * 0.8 + phase + i * 2.1) % 3;
                const fx = Math.sin(time * 2 + phase + i * 2.4) * 32 * s;
                const fy = (-78 - sp * 18) * s;
                ctx.fillRect(fx, fy, 4 * s, 4 * s);
            }
        }

        // Crisp white hit-flash overlay
        if (hitFlash > 0) {
            ctx.save();
            ctx.globalAlpha = Math.min(0.82, hitFlash * 0.85);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(-trunkW * 0.5, -trunkH, trunkW, trunkH);
            ctx.fillRect(-44 * s, -124 * s, 88 * s, 72 * s);
            ctx.restore();
        }

        // Mini resource HP bar if actively being chopped
        if (hpRatio !== null && hpRatio < 0.999 && hpRatio > 0) {
            drawMiniBar(ctx, 0, 14 * s, 48, 6, hpRatio, '#4ade80');
        }

        ctx.restore();
    }

    function drawOreVein(ctx, x, y, type, scale, phase, time, shakeX, hitFlash, depleted, hpRatio) {
        const pal = ORE_PALETTES[type] || ORE_PALETTES.copper_vein;
        const s = scale || 1;

        ctx.save();
        ctx.translate(x + (shakeX || 0), y);

        // Shadow ellipse
        ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
        ctx.beginPath();
        ctx.ellipse(0, 6 * s, (depleted ? 20 : 30) * s, (depleted ? 8 : 12) * s, 0, 0, Math.PI * 2);
        ctx.fill();

        if (depleted) {
            // Crushed low rock rubble base
            ctx.fillStyle = pal.rockDark;
            ctx.fillRect(-16 * s, -6 * s, 14 * s, 8 * s);
            ctx.fillStyle = pal.rock;
            ctx.fillRect(-2 * s, -8 * s, 16 * s, 9 * s);
            ctx.fillRect(-10 * s, -11 * s, 12 * s, 6 * s);
            ctx.restore();
            return;
        }

        if (hitFlash > 0) {
            ctx.scale(1 + hitFlash * 0.12, 1 - hitFlash * 0.08);
        }

        // Soft glowing aura for crystal veins (Frostium, Mithril, Obsidian)
        if (pal.glow) {
            const pulse = 0.22 + 0.1 * Math.sin(time * 2.8 + phase);
            drawSoftGlow(ctx, 0, -14 * s, 36 * s, pal.glow, pulse);
        }

        // Host boulder faceted polygon
        ctx.beginPath();
        ctx.moveTo(-26 * s, 4 * s);
        ctx.lineTo(-22 * s, -16 * s);
        ctx.lineTo(-6 * s, -28 * s);
        ctx.lineTo(14 * s, -24 * s);
        ctx.lineTo(26 * s, -8 * s);
        ctx.lineTo(24 * s, 6 * s);
        ctx.closePath();
        ctx.fillStyle = pal.rock;
        ctx.fill();
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Shaded lower-right rock facet
        ctx.beginPath();
        ctx.moveTo(2 * s, -25 * s);
        ctx.lineTo(14 * s, -24 * s);
        ctx.lineTo(26 * s, -8 * s);
        ctx.lineTo(24 * s, 6 * s);
        ctx.lineTo(-4 * s, 5 * s);
        ctx.closePath();
        ctx.fillStyle = pal.rockDark;
        ctx.fill();

        if (pal.shape === 'crystal') {
            // Sprouting geometric crystal prisms
            const spikes = [
                [-14, -12, -20, -34, -4, -18],
                [-4, -14, 2, -42, 11, -15],
                [8, -8, 22, -30, 18, -6]
            ];
            for (let i = 0; i < spikes.length; i++) {
                const sp = spikes[i];
                ctx.beginPath();
                ctx.moveTo(sp[0] * s, sp[1] * s);
                ctx.lineTo(sp[2] * s, sp[3] * s);
                ctx.lineTo(sp[4] * s, sp[5] * s);
                ctx.closePath();
                ctx.fillStyle = pal.ore;
                ctx.fill();
                ctx.strokeStyle = '#0f172a';
                ctx.lineWidth = 1.4;
                ctx.stroke();

                // Bright edge highlight
                ctx.beginPath();
                ctx.moveTo(sp[0] * s, sp[1] * s);
                ctx.lineTo(sp[2] * s, sp[3] * s);
                ctx.strokeStyle = pal.glint;
                ctx.lineWidth = 1.6;
                ctx.stroke();
            }
        } else {
            // Geometric ore nuggets / coal chunks embedded in rock
            const nuggets = [
                [-14, -14, 10, 8],
                [2, -20, 11, 9],
                [-5, -6, 10, 8],
                [10, -8, 9, 8]
            ];
            for (let i = 0; i < nuggets.length; i++) {
                const ng = nuggets[i];
                fillRoundRect(ctx, ng[0] * s, ng[1] * s, ng[2] * s, ng[3] * s, 2.5, pal.ore);
                strokeRoundRect(ctx, ng[0] * s, ng[1] * s, ng[2] * s, ng[3] * s, 2.5, 'rgba(15,23,42,0.55)', 1.2);
                // Specular glint corner
                ctx.fillStyle = pal.glint;
                ctx.fillRect((ng[0] + 1.5) * s, (ng[1] + 1.5) * s, 3.5 * s, 2.5 * s);
            }
        }

        // Periodic gold/crystal glint star
        if (pal.sparkle || pal.glow) {
            const twinkle = Math.sin(time * 3.4 + phase * 2);
            if (twinkle > 0.55) {
                const ts = (twinkle - 0.55) * 14 * s;
                drawStar(ctx, 4 * s, -22 * s, ts, ts * 0.32, 4, '#ffffff', null);
            }
        }

        if (hitFlash > 0) {
            ctx.save();
            ctx.globalAlpha = Math.min(0.85, hitFlash * 0.85);
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(0, -10 * s, 25 * s, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        if (hpRatio !== null && hpRatio < 0.999 && hpRatio > 0) {
            drawMiniBar(ctx, 0, 15 * s, 46, 6, hpRatio, '#fbbf24');
        }

        ctx.restore();
    }

    function drawMiniBar(ctx, x, y, w, h, ratio, fillColor) {
        const pct = clamp(ratio, 0, 1);
        fillRoundRect(ctx, x - w * 0.5, y, w, h, 3, 'rgba(15, 23, 42, 0.82)');
        if (pct > 0) {
            fillRoundRect(ctx, x - w * 0.5 + 1, y + 1, Math.max(2, (w - 2) * pct), h - 2, 2, fillColor);
        }
        strokeRoundRect(ctx, x - w * 0.5, y, w, h, 3, 'rgba(255, 255, 255, 0.25)', 1);
    }

    // =========================================================================
    // 5. OVERWORLD GROUND, TOWN ARCHITECTURE, PORTALS & SIGNPOSTS
    // =========================================================================

    function drawOverworldGround(ctx, world, viewMinX, viewMaxX, viewMinY, viewMaxY, time) {
        const limit = 7400;

        // 1. Base 4 outer biome wedges matching GameData.getBiomeAt(x, y)
        // North: Elf Forest
        ctx.fillStyle = '#226b2d';
        ctx.beginPath();
        ctx.moveTo(-2200, -2200);
        ctx.lineTo(-limit, -limit);
        ctx.lineTo(limit, -limit);
        ctx.lineTo(2200, -2200);
        ctx.closePath();
        ctx.fill();

        // South: Magma Wastes
        ctx.fillStyle = '#4a251c';
        ctx.beginPath();
        ctx.moveTo(-2200, 2200);
        ctx.lineTo(2200, 2200);
        ctx.lineTo(limit, limit);
        ctx.lineTo(-limit, limit);
        ctx.closePath();
        ctx.fill();

        // West: Desert
        ctx.fillStyle = '#d6a354';
        ctx.beginPath();
        ctx.moveTo(-2200, -2200);
        ctx.lineTo(-2200, 2200);
        ctx.lineTo(-limit, limit);
        ctx.lineTo(-limit, -limit);
        ctx.closePath();
        ctx.fill();

        // East: Snow Tundra
        ctx.fillStyle = '#d8e4ef';
        ctx.beginPath();
        ctx.moveTo(2200, -2200);
        ctx.lineTo(limit, -limit);
        ctx.lineTo(limit, limit);
        ctx.lineTo(2200, 2200);
        ctx.closePath();
        ctx.fill();

        // 2. Smooth layered edge transition bands around the ±2200 Grasslands slab
        const fadeSteps = [
            { pad: 150, alpha: 0.22 },
            { pad: 80, alpha: 0.42 },
            { pad: 28, alpha: 0.65 }
        ];
        ctx.fillStyle = '#3c9142';
        for (let i = 0; i < fadeSteps.length; i++) {
            const st = fadeSteps[i];
            ctx.save();
            ctx.globalAlpha = st.alpha;
            fillRoundRect(ctx, -2200 - st.pad, -2200 - st.pad, 4400 + st.pad * 2, 4400 + st.pad * 2, 90, '#3c9142');
            ctx.restore();
        }
        // Central Grasslands core
        ctx.fillStyle = '#3c9142';
        ctx.fillRect(-2200, -2200, 4400, 4400);

        // Diagonal biome seam soft overlays
        ctx.save();
        ctx.lineWidth = 110;
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.08)';
        ctx.beginPath();
        ctx.moveTo(-2200, -2200); ctx.lineTo(-limit, -limit);
        ctx.moveTo(2200, -2200);  ctx.lineTo(limit, -limit);
        ctx.moveTo(-2200, 2200);  ctx.lineTo(-limit, limit);
        ctx.moveTo(2200, 2200);   ctx.lineTo(limit, limit);
        ctx.stroke();
        ctx.restore();

        // 3. Viewport-culled clean geometric ground slabs/tiles per biome
        const cellSize = 300;
        const gx0 = Math.floor(Math.max(-6800, viewMinX) / cellSize);
        const gx1 = Math.ceil(Math.min(6800, viewMaxX) / cellSize);
        const gy0 = Math.floor(Math.max(-6800, viewMinY) / cellSize);
        const gy1 = Math.ceil(Math.min(6800, viewMaxY) / cellSize);
        const tb = (world && world.townBounds) || { minX: -1050, maxX: 1050, minY: -850, maxY: 850 };

        for (let gy = gy0; gy <= gy1; gy++) {
            const wy = gy * cellSize + cellSize * 0.5;
            for (let gx = gx0; gx <= gx1; gx++) {
                const wx = gx * cellSize + cellSize * 0.5;
                if (wx > tb.minX - 40 && wx < tb.maxX + 40 && wy > tb.minY - 40 && wy < tb.maxY + 40) {
                    continue;
                }
                const h = hash2D(gx, gy);
                if (h < 0.38) continue;

                const ox = (hash2D(gx + 17, gy - 9) - 0.5) * 140;
                const oy = (hash2D(gx - 13, gy + 23) - 0.5) * 140;
                const px = wx + ox;
                const py = wy + oy;

                // Resolve biome quickly
                let biome;
                if (Math.abs(px) < 2200 && Math.abs(py) < 2200) biome = 'grasslands';
                else if (Math.abs(px) >= Math.abs(py)) biome = px < 0 ? 'desert' : 'snow';
                else biome = py < 0 ? 'elf' : 'magma';

                if (biome === 'grasslands') {
                    fillRoundRect(ctx, px - 46, py - 24, 92, 48, 16, h > 0.7 ? '#338239' : '#469e4c');
                } else if (biome === 'desert') {
                    fillRoundRect(ctx, px - 64, py - 18, 128, 36, 18, h > 0.68 ? '#c79142' : '#e0b063');
                } else if (biome === 'snow') {
                    fillRoundRect(ctx, px - 54, py - 22, 108, 44, 18, h > 0.68 ? '#c5d8ea' : '#e8f1f8');
                } else if (biome === 'elf') {
                    fillRoundRect(ctx, px - 50, py - 24, 100, 48, 18, h > 0.72 ? '#1a5724' : '#2a7d37');
                } else {
                    // Volcanic basalt slab + faint pulsing magma seam
                    fillRoundRect(ctx, px - 50, py - 26, 100, 52, 10, '#3a1c15');
                    if (h > 0.75) {
                        const glowA = 0.32 + 0.18 * Math.sin(time * 2.2 + h * 10);
                        ctx.save();
                        ctx.globalAlpha = glowA;
                        ctx.strokeStyle = '#f97316';
                        ctx.lineWidth = 3;
                        ctx.beginPath();
                        ctx.moveTo(px - 28, py - 4);
                        ctx.lineTo(px, py + 6);
                        ctx.lineTo(px + 26, py - 5);
                        ctx.stroke();
                        ctx.restore();
                    }
                }
            }
        }

        // 4. Havenbrook Town Courtyard Ground (with lush trimmed lawn quadrants!)
        if (viewMaxX >= tb.minX - 80 && viewMinX <= tb.maxX + 80 && viewMaxY >= tb.minY - 80 && viewMinY <= tb.maxY + 80) {
            // Soft outer apron around town wall
            fillRoundRect(ctx, tb.minX - 24, tb.minY - 24, (tb.maxX - tb.minX) + 48, (tb.maxY - tb.minY) + 48, 22, '#7d735f');
            // Town warm courtyard base
            ctx.fillStyle = '#c4b393';
            ctx.fillRect(tb.minX, tb.minY, tb.maxX - tb.minX, tb.maxY - tb.minY);

            // 4 neat trimmed park/shop green lawns inside town quadrants
            const lawns = [
                { x: -980, y: -780, w: 850, h: 650 },
                { x: 130, y: -780, w: 850, h: 650 },
                { x: -980, y: 130, w: 850, h: 650 },
                { x: 130, y: 130, w: 850, h: 650 }
            ];
            for (let i = 0; i < lawns.length; i++) {
                const lw = lawns[i];
                fillRoundRect(ctx, lw.x, lw.y, lw.w, lw.h, 18, '#5a9e4b');
                strokeRoundRect(ctx, lw.x, lw.y, lw.w, lw.h, 18, '#9c8b6d', 4);
            }
        }

        // 5. Roads, Avenues, Plaza & Trails to all 4 Dungeon Portals
        const roads = (world && world.roads) || [];
        for (let i = 0; i < roads.length; i++) {
            const rd = roads[i];
            if (rd.x + rd.w < viewMinX || rd.x > viewMaxX || rd.y + rd.h < viewMinY || rd.y > viewMaxY) {
                continue;
            }
            if (rd.style === 'dirt_trail') {
                const trailColor = rd.biome === 'snow' ? '#a8bfd4'
                    : rd.biome === 'magma' ? '#5c3124'
                    : rd.biome === 'elf' ? '#524933'
                    : '#b5925e';
                const edgeColor = rd.biome === 'snow' ? '#8ea8bf' : 'rgba(58, 42, 24, 0.35)';
                fillRoundRect(ctx, rd.x, rd.y, rd.w, rd.h, 12, trailColor);
                strokeRoundRect(ctx, rd.x, rd.y, rd.w, rd.h, 12, edgeColor, 3);

                // Subtle stepping stone accents along the trail (viewport-culled!)
                const isHoriz = rd.w > rd.h;
                ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
                if (isHoriz) {
                    const sx0 = Math.max(rd.x + 40, Math.floor(viewMinX / 110) * 110);
                    const sx1 = Math.min(rd.x + rd.w - 40, viewMaxX);
                    for (let sx = sx0; sx <= sx1; sx += 110) {
                        const off = (hash2D(sx, rd.y) - 0.5) * 44;
                        fillRoundRect(ctx, sx, rd.y + rd.h * 0.5 + off - 9, 26, 18, 6, 'rgba(255,255,255,0.12)');
                    }
                } else {
                    const sy0 = Math.max(rd.y + 40, Math.floor(viewMinY / 110) * 110);
                    const sy1 = Math.min(rd.y + rd.h - 40, viewMaxY);
                    for (let sy = sy0; sy <= sy1; sy += 110) {
                        const off = (hash2D(rd.x, sy) - 0.5) * 44;
                        fillRoundRect(ctx, rd.x + rd.w * 0.5 + off - 13, sy, 26, 18, 6, 'rgba(255,255,255,0.12)');
                    }
                }
            } else if (rd.style === 'plaza') {
                fillRoundRect(ctx, rd.x, rd.y, rd.w, rd.h, 24, '#cfc5b4');
                strokeRoundRect(ctx, rd.x, rd.y, rd.w, rd.h, 24, '#8c806c', 5);
                // Decorative geometric compass ring in center of town plaza
                ctx.strokeStyle = '#9e927d';
                ctx.lineWidth = 3;
                ctx.beginPath();
                ctx.arc(0, 0, 122, 0, Math.PI * 2);
                ctx.stroke();
                ctx.beginPath();
                ctx.arc(0, 0, 86, 0, Math.PI * 2);
                ctx.stroke();
                // 8 radial mosaic lines
                for (let k = 0; k < 8; k++) {
                    const a = (k / 8) * Math.PI * 2;
                    ctx.beginPath();
                    ctx.moveTo(Math.cos(a) * 60, Math.sin(a) * 60);
                    ctx.lineTo(Math.cos(a) * 122, Math.sin(a) * 122);
                    ctx.stroke();
                }
            } else {
                // Cobblestone avenues & shop walkways
                fillRoundRect(ctx, rd.x, rd.y, rd.w, rd.h, 8, rd.style === 'cobble' ? '#bdb29f' : '#c9beab');
                strokeRoundRect(ctx, rd.x, rd.y, rd.w, rd.h, 8, '#8a7f6d', 3);

                // Viewport-culled geometric cobblestone bricks
                const bx0 = Math.max(rd.x + 8, Math.floor(viewMinX / 44) * 44);
                const bx1 = Math.min(rd.x + rd.w - 28, viewMaxX);
                const by0 = Math.max(rd.y + 8, Math.floor(viewMinY / 32) * 32);
                const by1 = Math.min(rd.y + rd.h - 20, viewMaxY);
                for (let by = by0; by <= by1; by += 32) {
                    const stagger = (Math.floor(by / 32) % 2) * 18;
                    for (let bx = bx0; bx <= bx1; bx += 44) {
                        const rx = bx + stagger;
                        if (rx + 34 > rd.x + rd.w - 4) continue;
                        const shade = hash2D(rx, by) > 0.5 ? '#c7bca8' : '#b0a591';
                        fillRoundRect(ctx, rx, by, 34, 22, 4, shade);
                    }
                }
            }
        }

        // 6. Central Town Fountain (animated bubbling water!)
        if (world && world.fountain) {
            const f = world.fountain;
            if (f.x + f.r + 30 >= viewMinX && f.x - f.r - 30 <= viewMaxX && f.y + f.r + 30 >= viewMinY && f.y - f.r - 30 <= viewMaxY) {
                drawTownFountain(ctx, f.x, f.y, f.r, time);
            }
        }

        // 7. Town Perimeter Stone Walls
        const walls = (world && world.walls) || [];
        for (let i = 0; i < walls.length; i++) {
            const w = walls[i];
            if (w.style !== 'town_wall') continue;
            if (w.x + w.w < viewMinX || w.x > viewMaxX || w.y + w.h < viewMinY || w.y > viewMaxY) continue;
            drawTownStoneWall(ctx, w);
        }

        // 8. Overworld Outer Boundary Rim (±6800)
        ctx.save();
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.65)';
        ctx.lineWidth = 28;
        ctx.strokeRect(-6800, -6800, 13600, 13600);
        ctx.restore();
    }

    function drawTownFountain(ctx, x, y, r, time) {
        ctx.save();
        ctx.translate(x, y);

        // Outer drop shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
        ctx.beginPath();
        ctx.ellipse(0, 7, r + 6, r + 2, 0, 0, Math.PI * 2);
        ctx.fill();

        // Outer stone rim
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fillStyle = '#9ca3af';
        ctx.fill();
        ctx.strokeStyle = '#4b5563';
        ctx.lineWidth = 3;
        ctx.stroke();

        // Inner bevel rim
        ctx.beginPath();
        ctx.arc(0, 0, r - 9, 0, Math.PI * 2);
        ctx.fillStyle = '#0284c7';
        ctx.fill();

        // Shimmering water body
        ctx.beginPath();
        ctx.arc(0, 0, r - 12, 0, Math.PI * 2);
        ctx.fillStyle = '#38bdf8';
        ctx.fill();

        // Expanding animated water ripples
        for (let i = 0; i < 3; i++) {
            const prog = (time * 0.55 + i * 0.33) % 1;
            const rr = 14 + prog * (r - 28);
            ctx.strokeStyle = 'rgba(224, 242, 254, ' + ((1 - prog) * 0.7).toFixed(2) + ')';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(0, 0, rr, 0, Math.PI * 2);
            ctx.stroke();
        }

        // 4 bubbling water jets arcing outward from centerpiece
        for (let i = 0; i < 4; i++) {
            const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
            const pulse = 0.8 + 0.2 * Math.sin(time * 5 + i * 1.6);
            const ex = Math.cos(a) * (r - 22) * pulse;
            const ey = Math.sin(a) * (r - 22) * pulse;
            ctx.strokeStyle = 'rgba(224, 242, 254, 0.85)';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(0, -4);
            ctx.lineTo(ex, ey);
            ctx.stroke();
            ctx.fillStyle = '#e0f2fe';
            ctx.beginPath();
            ctx.arc(ex, ey, 4 + Math.sin(time * 7 + i) * 1.4, 0, Math.PI * 2);
            ctx.fill();
        }

        // Center sculpted stone pedestal
        ctx.beginPath();
        ctx.arc(0, -2, 16, 0, Math.PI * 2);
        ctx.fillStyle = '#cbd5e1';
        ctx.fill();
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Bubbling white foam crown on top
        const foamR = 7 + Math.sin(time * 8) * 1.8;
        ctx.beginPath();
        ctx.arc(0, -4, foamR, 0, Math.PI * 2);
        ctx.fillStyle = '#f0f9ff';
        ctx.fill();

        ctx.restore();
    }

    function drawTownStoneWall(ctx, w) {
        // Wall shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
        ctx.fillRect(w.x + 6, w.y + 8, w.w, w.h);

        // Darker stone side wall base
        ctx.fillStyle = '#6b7280';
        ctx.fillRect(w.x, w.y, w.w, w.h);

        // Lighter top parapet cap
        ctx.fillStyle = '#9ca3af';
        ctx.fillRect(w.x + 3, w.y + 3, Math.max(0, w.w - 6), Math.max(0, w.h - 12));

        // Crisp geometric crenellation blocks along wall length
        ctx.fillStyle = '#cbd5e1';
        if (w.w > w.h) {
            for (let bx = w.x + 10; bx < w.x + w.w - 22; bx += 44) {
                ctx.fillRect(bx, w.y + 5, 22, w.h - 18);
            }
        } else {
            for (let by = w.y + 10; by < w.y + w.h - 22; by += 44) {
                ctx.fillRect(w.x + 6, by, w.w - 12, 22);
            }
        }

        ctx.strokeStyle = '#374151';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(w.x, w.y, w.w, w.h);
    }

    function drawTownBuilding(ctx, b, time) {
        const GD = getGD();
        const npcInfo = GD && GD.NPCS_BY_ID ? GD.NPCS_BY_ID[b.npcId] : null;
        const signLabel = (npcInfo && npcInfo.building && npcInfo.building.sign) || b.name.toUpperCase();

        ctx.save();

        // Building drop shadow
        fillRoundRect(ctx, b.x + 10, b.y + 12, b.w, b.h, 8, 'rgba(0, 0, 0, 0.26)');

        // Wall facade (lower 42% of building)
        const wallY = b.y + b.h * 0.56;
        const wallH = b.h * 0.44;
        ctx.fillStyle = b.wallColor || '#cfc3ae';
        ctx.fillRect(b.x + 4, wallY, b.w - 8, wallH);

        // Stone foundation trim
        ctx.fillStyle = 'rgba(30, 41, 59, 0.25)';
        ctx.fillRect(b.x + 4, b.y + b.h - 10, b.w - 8, 10);

        // Wooden plank vertical corner pillars
        ctx.fillStyle = '#5c3a21';
        ctx.fillRect(b.x + 4, wallY, 10, wallH);
        ctx.fillRect(b.x + b.w - 14, wallY, 10, wallH);

        // Arched wooden shop doorway (center south)
        const doorW = 36;
        const doorH = 44;
        const doorX = b.x + b.w * 0.5 - doorW * 0.5;
        const doorY = b.y + b.h - doorH;
        fillRoundRect(ctx, doorX, doorY, doorW, doorH, 10, '#4a2c18');
        strokeRoundRect(ctx, doorX, doorY, doorW, doorH, 10, '#29170b', 2);
        // Brass doorknob
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(doorX + doorW - 8, doorY + doorH * 0.56, 2.8, 0, Math.PI * 2);
        ctx.fill();

        // Warm lit shop windows flanking doorway
        const winPositions = [b.x + 26, b.x + b.w - 60];
        for (let i = 0; i < winPositions.length; i++) {
            const wx = winPositions[i];
            const wy = wallY + 14;
            fillRoundRect(ctx, wx, wy, 34, 28, 4, '#fef08a');
            strokeRoundRect(ctx, wx, wy, 34, 28, 4, '#5c3a21', 2.5);
            // Window mullions
            ctx.strokeStyle = '#5c3a21';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(wx + 17, wy);
            ctx.lineTo(wx + 17, wy + 28);
            ctx.moveTo(wx, wy + 14);
            ctx.lineTo(wx + 34, wy + 14);
            ctx.stroke();
        }

        // Building outline
        ctx.strokeStyle = '#292018';
        ctx.lineWidth = 2.4;
        ctx.strokeRect(b.x + 4, wallY, b.w - 8, wallH);

        // Layered pitched roof overhanging slightly
        const roofPad = 10;
        const roofH = b.h * 0.62;
        fillRoundRect(ctx, b.x - roofPad, b.y - 6, b.w + roofPad * 2, roofH, 10, b.roofColor || '#7c3a27');

        // Darker lower roof eave bevel
        ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
        ctx.fillRect(b.x - roofPad + 4, b.y + roofH - 18, b.w + roofPad * 2 - 8, 12);

        // Lighter upper roof slope highlight & ridge beam
        fillRoundRect(ctx, b.x - roofPad + 12, b.y + 4, b.w + roofPad * 2 - 24, roofH * 0.42, 6, 'rgba(255, 255, 255, 0.14)');
        fillRoundRect(ctx, b.x - 4, b.y + roofH * 0.36, b.w + 8, 7, 3, 'rgba(0, 0, 0, 0.25)');

        strokeRoundRect(ctx, b.x - roofPad, b.y - 6, b.w + roofPad * 2, roofH, 10, '#1e1b18', 2.4);

        // Shop-specific decorative roof emblem
        const cx = b.x + b.w * 0.5;
        const emblemY = b.y + 30;
        drawBuildingEmblem(ctx, cx, emblemY, b.icon, b.accentColor || '#fbbf24', time);

        // Hanging wooden signboard above doorway
        ctx.font = '800 11px Inter, Segoe UI, sans-serif';
        const tw = ctx.measureText(signLabel).width;
        const sw = Math.max(108, tw + 22);
        const sh = 22;
        const sx = cx - sw * 0.5;
        const sy = wallY - 12;
        fillRoundRect(ctx, sx, sy, sw, sh, 5, '#472c18');
        strokeRoundRect(ctx, sx, sy, sw, sh, 5, b.accentColor || '#d97706', 1.8);
        ctx.fillStyle = '#fef3c7';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(signLabel, cx, sy + sh * 0.5 + 0.5);

        ctx.restore();
    }

    function drawBuildingEmblem(ctx, x, y, icon, color, time) {
        ctx.save();
        ctx.translate(x, y);

        // Circular badge backing
        ctx.beginPath();
        ctx.arc(0, 0, 17, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
        ctx.fill();
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = color;
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.4;

        if (icon === 'shield') {
            ctx.beginPath();
            ctx.moveTo(0, -10);
            ctx.lineTo(9, -6);
            ctx.lineTo(7, 4);
            ctx.lineTo(0, 11);
            ctx.lineTo(-7, 4);
            ctx.lineTo(-9, -6);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
        } else if (icon === 'anvil') {
            ctx.fillRect(-9, -2, 18, 5);
            ctx.fillRect(-5, 3, 10, 5);
            ctx.fillRect(-8, 7, 16, 3);
            // Forge spark
            const spark = Math.sin(time * 6) * 2;
            ctx.fillStyle = '#fde047';
            ctx.fillRect(-2, -9 + spark, 4, 4);
        } else if (icon === 'pickaxe') {
            ctx.strokeStyle = '#d6b485';
            ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.moveTo(-7, 7);
            ctx.lineTo(6, -6);
            ctx.stroke();
            ctx.strokeStyle = color;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(-2, -9);
            ctx.quadraticCurveTo(6, -6, 9, 2);
            ctx.stroke();
        } else if (icon === 'crystal') {
            const hover = Math.sin(time * 3.5) * 2;
            ctx.beginPath();
            ctx.moveTo(0, -11 + hover);
            ctx.lineTo(7, hover);
            ctx.lineTo(0, 11 + hover);
            ctx.lineTo(-7, hover);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
        } else if (icon === 'rune') {
            ctx.rotate(time * 0.6);
            ctx.strokeStyle = color;
            ctx.lineWidth = 2.2;
            ctx.strokeRect(-7, -7, 14, 14);
            ctx.rotate(Math.PI * 0.25);
            ctx.strokeRect(-6, -6, 12, 12);
        } else if (icon === 'crate') {
            ctx.fillRect(-8, -8, 16, 16);
            ctx.strokeRect(-8, -8, 16, 16);
            ctx.beginPath();
            ctx.moveTo(-8, -8); ctx.lineTo(8, 8);
            ctx.moveTo(8, -8); ctx.lineTo(-8, 8);
            ctx.stroke();
        } else {
            // Coin
            ctx.beginPath();
            ctx.arc(0, 0, 9, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#fef9c3';
            ctx.fillRect(-2, -5, 4, 10);
        }

        ctx.restore();
    }

    function drawTownNpc(ctx, npc, idx, localPlayer, time) {
        const bounce = Math.sin(time * 2.6 + idx * 1.1) * 2.2;
        const r = 19;

        // Look toward localPlayer when nearby
        let lookAngle = Math.PI * 0.5;
        let isNear = false;
        if (localPlayer) {
            const dx = localPlayer.x - npc.x;
            const dy = localPlayer.y - npc.y;
            const dSq = dx * dx + dy * dy;
            if (dSq < 260 * 260) {
                lookAngle = Math.atan2(dy, dx);
            }
            if (dSq < 115 * 115) {
                isNear = true;
            }
        }

        ctx.save();
        ctx.translate(npc.x, npc.y);

        // Selection ring under feet when player is close
        if (isNear) {
            const pulse = 1 + Math.sin(time * 5) * 0.08;
            ctx.strokeStyle = npc.accentColor || '#fbbf24';
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.ellipse(0, 8, 28 * pulse, 12 * pulse, 0, 0, Math.PI * 2);
            ctx.stroke();
        }

        // Ground shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
        ctx.beginPath();
        ctx.ellipse(0, 9, 18, 8, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.translate(0, bounce);

        // Body circle
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fillStyle = npc.color || '#3b82f6';
        ctx.fill();
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2.4;
        ctx.stroke();

        // Accent robe/armor ring
        ctx.beginPath();
        ctx.arc(0, 0, r - 4, 0, Math.PI * 2);
        ctx.strokeStyle = npc.accentColor || '#e2e8f0';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        // Facing eyes
        const ex = Math.cos(lookAngle);
        const ey = Math.sin(lookAngle);
        const px = -ey;
        const py = ex;
        for (let s = -1; s <= 1; s += 2) {
            const ox = ex * 7 + px * s * 5.2;
            const oy = ey * 7 + py * s * 5.2;
            ctx.fillStyle = '#0f172a';
            ctx.beginPath();
            ctx.arc(ox, oy, 3.1, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(ox - 0.9, oy - 0.9, 1.1, 0, Math.PI * 2);
            ctx.fill();
        }

        // Distinct NPC hat / crown / accessory accent
        if (npc.id === 'zeminia_arcanist') {
            // Arcane purple wizard hat triangle
            ctx.beginPath();
            ctx.moveTo(-12, -13);
            ctx.lineTo(0, -30);
            ctx.lineTo(12, -13);
            ctx.closePath();
            ctx.fillStyle = '#5b21b6';
            ctx.fill();
            ctx.strokeStyle = '#ddd6fe';
            ctx.lineWidth = 1.5;
            ctx.stroke();
        } else if (npc.id === 'milo_merchant') {
            // Gold headband coin
            ctx.fillStyle = '#fef08a';
            ctx.beginPath();
            ctx.arc(0, -14, 5.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#854d0e';
            ctx.lineWidth = 1.4;
            ctx.stroke();
        } else if (npc.id === 'bob_guard') {
            // Knight helm plume
            fillRoundRect(ctx, -4, -26, 8, 12, 3, '#ef4444');
        } else if (npc.id === 'lyra_runekeeper') {
            // Floating rune diamond above head
            ctx.save();
            ctx.translate(0, -26 + Math.sin(time * 4) * 2);
            ctx.rotate(Math.PI * 0.25);
            ctx.fillStyle = '#2dd4bf';
            ctx.fillRect(-4.5, -4.5, 9, 9);
            ctx.restore();
        }

        // Nameplate & role
        ctx.font = '700 12px Inter, Segoe UI, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.88)';
        ctx.strokeText(npc.name, 0, -28);
        ctx.fillStyle = '#f8fafc';
        ctx.fillText(npc.name, 0, -28);

        ctx.font = '600 10px Inter, Segoe UI, sans-serif';
        ctx.strokeText(npc.role || '', 0, -16);
        ctx.fillStyle = npc.accentColor || '#cbd5e1';
        ctx.fillText(npc.role || '', 0, -16);

        ctx.restore();

        if (isNear) {
            drawPromptPill(ctx, npc.x, npc.y - 58, '[E / Space] Talk', npc.accentColor || '#fbbf24', time);
        }
    }

    function drawSignpost(ctx, sign) {
        ctx.save();
        ctx.translate(sign.x, sign.y);

        // Ground shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
        ctx.beginPath();
        ctx.ellipse(0, 4, 16, 6, 0, 0, Math.PI * 2);
        ctx.fill();

        // Wooden post
        ctx.fillStyle = '#6b4226';
        ctx.fillRect(-4, -46, 8, 48);
        ctx.strokeStyle = '#3b2110';
        ctx.lineWidth = 1.6;
        ctx.strokeRect(-4, -46, 8, 48);

        // Wooden sign board
        ctx.font = '700 11px Inter, Segoe UI, sans-serif';
        const w1 = ctx.measureText(sign.label || '').width;
        const bw = Math.max(122, w1 + 24);
        const bh = 32;
        fillRoundRect(ctx, -bw * 0.5, -56, bw, bh, 5, '#8c5a32');
        strokeRoundRect(ctx, -bw * 0.5, -56, bw, bh, 5, '#3b2110', 2);

        ctx.fillStyle = '#fef3c7';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(sign.label || '', 0, -45);

        if (sign.sublabel) {
            ctx.font = '600 9px Inter, Segoe UI, sans-serif';
            ctx.fillStyle = '#fde68a';
            ctx.fillText(sign.sublabel, 0, -32);
        }

        ctx.restore();
    }

    function drawSwirlingPortal(ctx, portal, localPlayer, time, isExit) {
        const x = portal.x;
        const y = portal.y;
        const r = portal.r || 56;
        const color = portal.color || (isExit ? '#38bdf8' : '#a855f7');
        const glowColor = portal.glowColor || (isExit ? '#e0f2fe' : '#f3e8ff');

        ctx.save();
        ctx.translate(x, y);

        // Soft outer energy halo
        const pulse = 1 + Math.sin(time * 3.2) * 0.08;
        drawSoftGlow(ctx, 0, 0, r * 1.48 * pulse, color, 0.45);

        // Carved outer stone rune pedestal ring
        ctx.beginPath();
        ctx.arc(0, 0, r + 9, 0, Math.PI * 2);
        ctx.fillStyle = '#334155';
        ctx.fill();
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        // 8 glowing rune ticks on stone ring
        ctx.strokeStyle = glowColor;
        ctx.lineWidth = 2.5;
        for (let i = 0; i < 8; i++) {
            const a = (i / 8) * Math.PI * 2 + time * 0.35;
            ctx.beginPath();
            ctx.moveTo(Math.cos(a) * (r + 1), Math.sin(a) * (r + 1));
            ctx.lineTo(Math.cos(a) * (r + 7), Math.sin(a) * (r + 7));
            ctx.stroke();
        }

        // Deep vortex background
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fillStyle = '#0f172a';
        ctx.fill();

        // Concentric animated swirling portal bands
        ctx.save();
        ctx.rotate(time * 1.8);
        for (let i = 0; i < 4; i++) {
            const startA = (i / 4) * Math.PI * 2;
            ctx.strokeStyle = color;
            ctx.lineWidth = 7;
            ctx.beginPath();
            ctx.arc(0, 0, r * 0.72, startA, startA + 1.05);
            ctx.stroke();
        }
        ctx.restore();

        ctx.save();
        ctx.rotate(-time * 2.8);
        for (let i = 0; i < 3; i++) {
            const startA = (i / 3) * Math.PI * 2;
            ctx.strokeStyle = glowColor;
            ctx.lineWidth = 5;
            ctx.beginPath();
            ctx.arc(0, 0, r * 0.44, startA, startA + 1.25);
            ctx.stroke();
        }
        ctx.restore();

        // Bright glowing vortex core
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.24 * pulse, 0, Math.PI * 2);
        ctx.fillStyle = glowColor;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.13, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();

        // Orbiting geometric energy motes
        ctx.fillStyle = glowColor;
        for (let i = 0; i < 6; i++) {
            const a = time * 2.1 + (i / 6) * Math.PI * 2;
            const d = r * (0.85 + 0.18 * Math.sin(time * 3 + i));
            ctx.fillRect(Math.cos(a) * d - 2.5, Math.sin(a) * d - 2.5, 5, 5);
        }

        // Portal name label
        const GD = getGD();
        const dDef = (!isExit && GD && GD.DUNGEONS && portal.dungeonId) ? GD.DUNGEONS[portal.dungeonId] : null;
        const title = isExit ? 'Exit Portal' : (portal.name || (dDef && dDef.name) || 'Dungeon Portal');
        const sub = isExit ? 'Return to Overworld' : (dDef ? ('Rec. Lv. ' + dDef.recommendedLevel) : 'Dungeon Entrance');

        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.lineWidth = 3.6;
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.9)';
        ctx.font = '800 14px Inter, Segoe UI, sans-serif';
        ctx.strokeText(title, 0, -r - 20);
        ctx.fillStyle = glowColor;
        ctx.fillText(title, 0, -r - 20);

        ctx.font = '600 11px Inter, Segoe UI, sans-serif';
        ctx.strokeText(sub, 0, -r - 6);
        ctx.fillStyle = '#e2e8f0';
        ctx.fillText(sub, 0, -r - 6);

        ctx.restore();

        // Proximity interact prompt
        if (localPlayer) {
            const dx = localPlayer.x - x;
            const dy = localPlayer.y - y;
            if (dx * dx + dy * dy < (r + 58) * (r + 58)) {
                drawPromptPill(
                    ctx,
                    x,
                    y - r - 48,
                    isExit ? '[E / Space] Leave Dungeon' : '[E / Space] Enter Dungeon',
                    color,
                    time
                );
            }
        }
    }

    // =========================================================================
    // 6. ALL 4 BESPOKE DUNGEONS (BACKGROUND, FLOORS, WALLS, HAZARDS, POTS)
    // =========================================================================

    function drawDungeonGroundAndWalls(ctx, world, state, viewMinX, viewMaxX, viewMinY, viewMaxY, time) {
        const id = world.id || 'desert';
        const theme = world.theme || {};

        // 1. Background / Void Fill
        if (id === 'magma') {
            drawAnimatedLavaLake(ctx, viewMinX, viewMaxX, viewMinY, viewMaxY, time);
        } else {
            ctx.fillStyle = theme.bgColor || '#1e1b18';
            ctx.fillRect(viewMinX - 20, viewMinY - 20, (viewMaxX - viewMinX) + 40, (viewMaxY - viewMinY) + 40);
        }

        // 2. Walkable Floor Rooms / Corridors / Islands / Bridges
        const rooms = world.rooms || [];
        const tileSize = world.tileSize || 110;

        for (let i = 0; i < rooms.length; i++) {
            const rm = rooms[i];
            if (rm.x + rm.w < viewMinX || rm.x > viewMaxX || rm.y + rm.h < viewMinY || rm.y > viewMaxY) {
                continue;
            }

            if (id === 'magma') {
                // Molten glowing cliff rim around obsidian islands & bridges
                fillRoundRect(ctx, rm.x - 10, rm.y - 10, rm.w + 20, rm.h + 20, 12, 'rgba(251, 146, 60, 0.55)');
                fillRoundRect(ctx, rm.x - 4, rm.y - 4, rm.w + 8, rm.h + 8, 8, '#171217');
            }

            // Base floor fill
            let baseColor = theme.floorColor || '#8c6d46';
            if (id === 'desert' && rm.kind === 'treasure') baseColor = '#e0bd79';
            if (id === 'elf' && rm.kind === 'heart') baseColor = '#4a3d28';
            if (id === 'magma' && rm.kind === 'bridge') baseColor = '#3a3136';

            ctx.fillStyle = baseColor;
            ctx.fillRect(rm.x, rm.y, rm.w, rm.h);

            // Viewport-culled geometric tile pattern per dungeon theme
            const tx0 = Math.max(rm.x, Math.floor(viewMinX / tileSize) * tileSize);
            const tx1 = Math.min(rm.x + rm.w, viewMaxX);
            const ty0 = Math.max(rm.y, Math.floor(viewMinY / tileSize) * tileSize);
            const ty1 = Math.min(rm.y + rm.h, viewMaxY);

            if (id === 'desert') {
                for (let ty = ty0; ty < ty1; ty += tileSize) {
                    for (let tx = tx0; tx < tx1; tx += tileSize) {
                        const tw = Math.min(tileSize, rm.x + rm.w - tx);
                        const th = Math.min(tileSize, rm.y + rm.h - ty);
                        const h = hash2D(Math.round(tx), Math.round(ty));
                        if (h > 0.55) {
                            ctx.fillStyle = 'rgba(139, 90, 43, 0.12)';
                            ctx.fillRect(tx + 3, ty + 3, tw - 6, th - 6);
                        }
                        ctx.strokeStyle = 'rgba(110, 72, 32, 0.28)';
                        ctx.lineWidth = 1.5;
                        ctx.strokeRect(tx, ty, tw, th);
                    }
                }
            } else if (id === 'snow') {
                for (let ty = ty0; ty < ty1; ty += tileSize) {
                    for (let tx = tx0; tx < tx1; tx += tileSize) {
                        const tw = Math.min(tileSize, rm.x + rm.w - tx);
                        const th = Math.min(tileSize, rm.y + rm.h - ty);
                        const h = hash2D(Math.round(tx), Math.round(ty));
                        if (h > 0.6) {
                            ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
                            ctx.fillRect(tx + 6, ty + 6, tw - 12, th - 12);
                        }
                        ctx.strokeStyle = 'rgba(56, 130, 185, 0.18)';
                        ctx.lineWidth = 1.2;
                        ctx.strokeRect(tx, ty, tw, th);
                    }
                }
            } else if (id === 'elf') {
                // Hollow World-Tree warm wood planks & grain stripes
                const plankH = 28;
                const py0 = Math.max(rm.y, Math.floor(viewMinY / plankH) * plankH);
                const py1 = Math.min(rm.y + rm.h, viewMaxY);
                ctx.strokeStyle = 'rgba(30, 20, 12, 0.26)';
                ctx.lineWidth = 1.5;
                for (let py = py0; py < py1; py += plankH) {
                    ctx.beginPath();
                    ctx.moveTo(Math.max(rm.x, viewMinX), py);
                    ctx.lineTo(Math.min(rm.x + rm.w, viewMaxX), py);
                    ctx.stroke();
                }
                // Subtle moss carpet border inside rooms
                ctx.strokeStyle = 'rgba(74, 222, 128, 0.16)';
                ctx.lineWidth = 8;
                ctx.strokeRect(rm.x + 4, rm.y + 4, rm.w - 8, rm.h - 8);
            } else if (id === 'magma') {
                // Dark jagged basalt tiles + glowing ember mortar lines
                for (let ty = ty0; ty < ty1; ty += tileSize) {
                    for (let tx = tx0; tx < tx1; tx += tileSize) {
                        const tw = Math.min(tileSize, rm.x + rm.w - tx);
                        const th = Math.min(tileSize, rm.y + rm.h - ty);
                        const h = hash2D(Math.round(tx), Math.round(ty));
                        if (h > 0.55) {
                            ctx.fillStyle = 'rgba(255, 255, 255, 0.035)';
                            ctx.fillRect(tx + 4, ty + 4, tw - 8, th - 8);
                        }
                        ctx.strokeStyle = h > 0.8 ? 'rgba(249, 115, 22, 0.28)' : 'rgba(15, 10, 14, 0.45)';
                        ctx.lineWidth = 1.6;
                        ctx.strokeRect(tx, ty, tw, th);
                    }
                }
            }
        }

        // 3. Boss Chamber Ceremonial Floor Markings
        if (world.bossRoom) {
            const br = world.bossRoom;
            if (br.x + br.w >= viewMinX && br.x <= viewMaxX && br.y + br.h >= viewMinY && br.y <= viewMaxY) {
                drawBossChamberMarkings(ctx, id, br, time);
            }
        }

        // 4. Dungeon Perimeter Walls (skip interior pillars — those are Y-sorted! Skip magma `lava_void`!)
        const walls = world.walls || [];
        for (let i = 0; i < walls.length; i++) {
            const w = walls[i];
            if (w.style === 'lava_void') continue; // Lava lake shines through!
            if (
                w.style === 'sandstone_pillar' ||
                w.style === 'ice_pillar' ||
                w.style === 'bark_pillar' ||
                w.style === 'obsidian_pillar'
            ) {
                continue; // Drawn in Y-sorted layer so players can walk behind pillars!
            }
            if (w.x + w.w < viewMinX || w.x > viewMaxX || w.y + w.h < viewMinY || w.y > viewMaxY) {
                continue;
            }
            drawDungeonWallBlock(ctx, w, theme, id);
        }

        // 5. Hazards (Ice patches, Lava geysers — base & active plumes!)
        const runtimeHazards = (state && state.hazards) ? buildIdLookup(state.hazards) : null;
        const hazards = world.hazards || [];
        for (let i = 0; i < hazards.length; i++) {
            const h = hazards[i];
            if (h.type === 'lava_void') continue;
            const hr = h.r || 60;
            if (h.x + hr + 40 < viewMinX || h.x - hr - 40 > viewMaxX || h.y + hr + 40 < viewMinY || h.y - hr - 40 > viewMaxY) {
                continue;
            }
            const live = runtimeHazards ? runtimeHazards[h.id] : null;
            if (h.type === 'ice_patch') {
                drawIcePatch(ctx, h.x, h.y, hr, time);
            } else if (h.type === 'lava_geyser') {
                drawLavaGeyser(ctx, h, live, time);
            }
        }
    }

    function drawAnimatedLavaLake(ctx, viewMinX, viewMaxX, viewMinY, viewMaxY, time) {
        // Deep molten magma base
        ctx.fillStyle = '#8a1a07';
        ctx.fillRect(viewMinX - 20, viewMinY - 20, (viewMaxX - viewMinX) + 40, (viewMaxY - viewMinY) + 40);

        // Viewport-culled glowing lava convection cells
        const cell = 120;
        const gx0 = Math.floor(viewMinX / cell) - 1;
        const gx1 = Math.ceil(viewMaxX / cell) + 1;
        const gy0 = Math.floor(viewMinY / cell) - 1;
        const gy1 = Math.ceil(viewMaxY / cell) + 1;

        for (let gy = gy0; gy <= gy1; gy++) {
            for (let gx = gx0; gx <= gx1; gx++) {
                const wave = Math.sin(time * 1.45 + gx * 0.85 + gy * 0.65)
                    + 0.5 * Math.cos(time * 0.95 - gx * 0.55 + gy * 0.9);
                const wx = gx * cell;
                const wy = gy * cell;
                if (wave > 0.15) {
                    const pad = 10 + (1 - Math.min(1, wave * 0.6)) * 18;
                    fillRoundRect(ctx, wx + pad, wy + pad, cell - pad * 2, cell - pad * 2, 24, '#c2310a');
                }
                if (wave > 0.72) {
                    const pad2 = 24;
                    fillRoundRect(ctx, wx + pad2, wy + pad2, cell - pad2 * 2, cell - pad2 * 2, 20, '#f97316');
                }
                if (wave > 1.18) {
                    const pad3 = 40;
                    fillRoundRect(ctx, wx + pad3, wy + pad3, cell - pad3 * 2, cell - pad3 * 2, 14, '#fde047');
                }
            }
        }
    }

    function drawBossChamberMarkings(ctx, id, br, time) {
        const cx = br.centerX != null ? br.centerX : (br.x + br.w * 0.5);
        const cy = br.centerY != null ? br.centerY : (br.y + br.h * 0.5);
        const r = Math.min(br.w, br.h) * 0.28;
        const pulse = 0.5 + 0.25 * Math.sin(time * 2.2);

        ctx.save();
        if (id === 'desert') {
            // Ancient gilded warlord arena ring
            ctx.strokeStyle = 'rgba(217, 119, 6, 0.45)';
            ctx.lineWidth = 6;
            ctx.beginPath();
            ctx.arc(cx, cy, r, 0, Math.PI * 2);
            ctx.stroke();
            ctx.strokeStyle = 'rgba(251, 191, 36, 0.35)';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(cx, cy, r * 0.68, 0, Math.PI * 2);
            ctx.stroke();
            // 8 directional temple notches
            for (let i = 0; i < 8; i++) {
                const a = (i / 8) * Math.PI * 2;
                ctx.beginPath();
                ctx.moveTo(cx + Math.cos(a) * r * 0.68, cy + Math.sin(a) * r * 0.68);
                ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
                ctx.stroke();
            }
        } else if (id === 'elf') {
            // Radiant emerald sanctuary circle around the Emerald Heart of the Tree
            ctx.strokeStyle = 'rgba(52, 211, 153, ' + (0.28 + pulse * 0.2).toFixed(2) + ')';
            ctx.lineWidth = 5;
            ctx.beginPath();
            ctx.arc(cx, cy, r * 0.95, 0, Math.PI * 2);
            ctx.stroke();
            ctx.strokeStyle = 'rgba(167, 243, 208, 0.35)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(cx, cy, r * 0.56, 0, Math.PI * 2);
            ctx.stroke();
        } else if (id === 'magma') {
            // Glowing obsidian crucible volcanic sigil
            ctx.strokeStyle = 'rgba(249, 115, 22, ' + (0.35 + pulse * 0.25).toFixed(2) + ')';
            ctx.lineWidth = 5;
            ctx.beginPath();
            ctx.arc(cx, cy, r * 0.78, 0, Math.PI * 2);
            ctx.stroke();
            ctx.save();
            ctx.translate(cx, cy);
            ctx.rotate(Math.PI * 0.25);
            ctx.strokeRect(-r * 0.48, -r * 0.48, r * 0.96, r * 0.96);
            ctx.restore();
        } else if (id === 'snow') {
            // Faint glacial arena crest in cavern center
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.arc(cx, cy, 180, 0, Math.PI * 2);
            ctx.stroke();
        }
        ctx.restore();
    }

    function drawDungeonWallBlock(ctx, w, theme, dungeonId) {
        const faceColor = theme.wallColor || '#5c4632';
        const topColor = theme.wallTopColor || '#8c6b4a';
        const faceH = Math.min(20, w.h * 0.35);

        // Floor shadow drop
        ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
        ctx.fillRect(w.x + 6, w.y + 8, w.w, w.h);

        // Southern front wall face
        ctx.fillStyle = faceColor;
        ctx.fillRect(w.x, w.y, w.w, w.h);

        // Raised top surface
        ctx.fillStyle = topColor;
        ctx.fillRect(w.x, w.y, w.w, Math.max(4, w.h - faceH));

        // Theme-specific crisp geometric details
        if (dungeonId === 'desert') {
            ctx.strokeStyle = 'rgba(72, 42, 16, 0.45)';
            ctx.lineWidth = 1.5;
            for (let bx = w.x + 40; bx < w.x + w.w; bx += 40) {
                ctx.beginPath();
                ctx.moveTo(bx, w.y);
                ctx.lineTo(bx, w.y + w.h - faceH);
                ctx.stroke();
            }
        } else if (dungeonId === 'snow') {
            // Crisp glossy ice facet streak on top
            ctx.fillStyle = 'rgba(224, 242, 254, 0.32)';
            ctx.fillRect(w.x + 6, w.y + 6, Math.max(0, w.w - 12), Math.max(0, (w.h - faceH) * 0.35));
        } else if (dungeonId === 'elf') {
            // Lush mossy green blocks along bark wall top
            ctx.fillStyle = '#4ade80';
            ctx.save();
            ctx.globalAlpha = 0.24;
            ctx.fillRect(w.x + 5, w.y + 5, Math.max(0, w.w - 10), Math.max(0, w.h - faceH - 8));
            ctx.restore();
        }

        ctx.strokeStyle = 'rgba(15, 23, 42, 0.65)';
        ctx.lineWidth = 2;
        ctx.strokeRect(w.x, w.y, w.w, w.h);
    }

    function drawDungeonPillar(ctx, p, theme, dungeonId, time) {
        const faceH = Math.min(24, p.h * 0.36);

        ctx.save();
        // Ground shadow
        fillRoundRect(ctx, p.x + 8, p.y + 10, p.w, p.h, 6, 'rgba(0, 0, 0, 0.28)');

        if (dungeonId === 'magma' || p.style === 'obsidian_pillar') {
            // Glowing basalt rune pillar!
            fillRoundRect(ctx, p.x, p.y - 10, p.w, p.h + 10, 6, '#1c1720');
            fillRoundRect(ctx, p.x + 4, p.y - 6, p.w - 8, p.h - faceH, 4, '#2f2736');
            strokeRoundRect(ctx, p.x, p.y - 10, p.w, p.h + 10, 6, '#0f0c12', 2.4);

            // Pulsing glowing orange basalt rune glyph on top & front
            const glow = 0.6 + 0.35 * Math.sin(time * 3 + (p.x + p.y) * 0.02);
            ctx.save();
            ctx.globalAlpha = glow;
            ctx.strokeStyle = '#f97316';
            ctx.lineWidth = 3;
            const cx = p.x + p.w * 0.5;
            const cy = p.y + (p.h - faceH) * 0.5 - 4;
            ctx.strokeRect(cx - 14, cy - 14, 28, 28);
            ctx.fillStyle = '#fde047';
            ctx.fillRect(cx - 5, cy - 5, 10, 10);
            ctx.restore();
        } else if (dungeonId === 'snow' || p.style === 'ice_pillar') {
            // Faceted crystal ice pillar
            fillRoundRect(ctx, p.x, p.y - 12, p.w, p.h + 12, 8, '#3b6d91');
            fillRoundRect(ctx, p.x + 5, p.y - 8, p.w - 10, p.h - faceH + 2, 6, '#7cc4eb');
            fillRoundRect(ctx, p.x + 12, p.y - 2, (p.w - 24) * 0.55, (p.h - faceH) * 0.5, 4, '#e0f2fe');
            strokeRoundRect(ctx, p.x, p.y - 12, p.w, p.h + 12, 8, '#1e3a5f', 2.2);
        } else if (dungeonId === 'elf' || p.style === 'bark_pillar') {
            // Ancient mossy bark pillar
            fillRoundRect(ctx, p.x, p.y - 10, p.w, p.h + 10, 10, '#4a3222');
            fillRoundRect(ctx, p.x + 4, p.y - 10, p.w - 8, p.h - faceH + 4, 8, '#2d6a36');
            fillRoundRect(ctx, p.x + 12, p.y - 4, p.w - 24, (p.h - faceH) * 0.5, 6, '#4ade80');
            strokeRoundRect(ctx, p.x, p.y - 10, p.w, p.h + 10, 10, '#1a2e1a', 2.2);
        } else {
            // Sandstone temple pillar
            fillRoundRect(ctx, p.x, p.y - 10, p.w, p.h + 10, 5, '#8c6239');
            fillRoundRect(ctx, p.x + 4, p.y - 6, p.w - 8, p.h - faceH, 4, '#c4965a');
            strokeRoundRect(ctx, p.x + 12, p.y + 4, p.w - 24, Math.max(8, p.h - faceH - 18), 3, '#8c6239', 2);
            strokeRoundRect(ctx, p.x, p.y - 10, p.w, p.h + 10, 5, '#4a3119', 2.2);
        }

        ctx.restore();
    }

    function drawIcePatch(ctx, x, y, r, time) {
        ctx.save();
        ctx.translate(x, y);

        // Translucent shimmering ice disc
        ctx.fillStyle = 'rgba(125, 211, 252, 0.34)';
        ctx.beginPath();
        ctx.ellipse(0, 0, r, r * 0.84, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = 'rgba(224, 242, 254, 0.65)';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        // Glossy diagonal specular ice streaks
        const shimmer = 0.25 + 0.18 * Math.sin(time * 2.4 + x * 0.01);
        ctx.strokeStyle = 'rgba(255, 255, 255, ' + shimmer.toFixed(2) + ')';
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-r * 0.45, -r * 0.15);
        ctx.lineTo(-r * 0.05, -r * 0.48);
        ctx.moveTo(-r * 0.12, r * 0.32);
        ctx.lineTo(r * 0.42, -r * 0.15);
        ctx.stroke();

        ctx.restore();
    }

    function drawLavaGeyser(ctx, h, live, time) {
        const r = h.r || 58;
        const period = h.period || 4.5;
        const activeDur = h.activeDuration || 1.2;
        const warnDur = 1.15;
        const cycle = ((time + (h.phaseOffset || 0)) % period + period) % period;

        let isActive = false;
        let isWarning = false;
        let warnProgress = 0;

        if (live && (live.active !== undefined || live.state !== undefined)) {
            isActive = Boolean(live.active || live.state === 'active' || live.state === 'erupting');
            isWarning = Boolean(!isActive && (live.warning || live.state === 'warning' || live.state === 'telegraph'));
            warnProgress = live.warnProgress != null ? live.warnProgress : (isWarning ? (0.5 + 0.5 * Math.sin(time * 12)) : 0);
        } else {
            const activeStart = period - activeDur;
            const warnStart = activeStart - warnDur;
            if (cycle >= activeStart) {
                isActive = true;
            } else if (cycle >= warnStart) {
                isWarning = true;
                warnProgress = (cycle - warnStart) / warnDur;
            }
        }

        ctx.save();
        ctx.translate(h.x, h.y);

        // Dark scorched crater vent base
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.58, 0, Math.PI * 2);
        ctx.fillStyle = '#1c1215';
        ctx.fill();
        ctx.strokeStyle = '#4a2016';
        ctx.lineWidth = 3;
        ctx.stroke();

        // Inner magma vent cracks
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.28, 0, Math.PI * 2);
        ctx.fillStyle = isActive ? '#fde047' : (isWarning ? '#f97316' : '#7c2d12');
        ctx.fill();

        if (isWarning) {
            // Unmistakable telegraphed pulsing orange warning ring!
            const pulse = 0.65 + 0.35 * Math.sin(time * 18);
            ctx.fillStyle = 'rgba(249, 115, 22, ' + (0.16 + warnProgress * 0.24).toFixed(2) + ')';
            ctx.beginPath();
            ctx.arc(0, 0, r, 0, Math.PI * 2);
            ctx.fill();

            // Expanding fill ring showing exact eruption timing
            ctx.strokeStyle = '#fb923c';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(0, 0, Math.max(8, r * warnProgress), 0, Math.PI * 2);
            ctx.stroke();

            // Crisp outer danger boundary ring
            ctx.strokeStyle = pulse > 0.8 ? '#fde047' : '#f97316';
            ctx.lineWidth = 3.5;
            ctx.beginPath();
            ctx.arc(0, 0, r, 0, Math.PI * 2);
            ctx.stroke();
        } else if (isActive) {
            // Bright erupting lava plume!
            const burst = 1 + 0.1 * Math.sin(time * 24);
            drawSoftGlow(ctx, 0, 0, r * 1.25 * burst, '#f97316', 0.65);

            ctx.fillStyle = 'rgba(239, 68, 68, 0.72)';
            ctx.beginPath();
            ctx.arc(0, 0, r * burst, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = '#f97316';
            ctx.beginPath();
            ctx.arc(0, 0, r * 0.72 * burst, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = '#fde047';
            ctx.beginPath();
            ctx.arc(0, 0, r * 0.42 * burst, 0, Math.PI * 2);
            ctx.fill();

            // Rising geometric vertical magma column & sparks
            for (let i = 0; i < 4; i++) {
                const ph = (time * 4.5 + i * 0.25) % 1;
                const sx = Math.sin(i * 2.3 + time * 8) * (r * 0.35);
                const sy = -ph * 78;
                const sz = (1 - ph) * 18 + 5;
                ctx.fillStyle = ph < 0.45 ? '#fef08a' : '#f97316';
                ctx.fillRect(sx - sz * 0.5, sy - sz * 0.5, sz, sz);
            }
        } else {
            // Calm vent ring indicator
            ctx.strokeStyle = 'rgba(249, 115, 22, 0.22)';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(0, 0, r, 0, Math.PI * 2);
            ctx.stroke();
        }

        ctx.restore();
    }

    function drawBreakablePot(ctx, pot, hitFlash) {
        const v = pot.variant || 'clay';
        let body = '#b85c38';
        let shade = '#7d3920';
        let band = '#eab308';

        if (v === 'ice') {
            body = '#7dd3fc';
            shade = '#0284c7';
            band = '#e0f2fe';
        } else if (v === 'bark') {
            body = '#5c4028';
            shade = '#3b2616';
            band = '#34d399';
        } else if (v === 'obsidian') {
            body = '#3b2c4a';
            shade = '#1e1626';
            band = '#f97316';
        }

        ctx.save();
        ctx.translate(pot.x, pot.y);
        if (hitFlash > 0) {
            ctx.scale(1 + hitFlash * 0.16, 1 - hitFlash * 0.12);
        }

        // Ground shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
        ctx.beginPath();
        ctx.ellipse(0, 10, 15, 6, 0, 0, Math.PI * 2);
        ctx.fill();

        // Rounded pot belly
        ctx.beginPath();
        ctx.arc(0, 0, 14, 0, Math.PI * 2);
        ctx.fillStyle = body;
        ctx.fill();
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Shaded crescent right side
        ctx.beginPath();
        ctx.arc(3, 1, 11, -0.7, 1.4);
        ctx.fillStyle = shade;
        ctx.fill();

        // Decorative geometric band
        ctx.fillStyle = band;
        ctx.fillRect(-12, -2, 24, 4);

        // Pot neck & rim
        fillRoundRect(ctx, -8, -16, 16, 6, 3, body);
        strokeRoundRect(ctx, -8, -16, 16, 6, 3, '#0f172a', 1.6);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(-5, -14.5, 10, 2.5);

        if (hitFlash > 0) {
            ctx.globalAlpha = 0.85;
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(0, -1, 15, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.restore();
    }

    // =========================================================================
    // 7. AMBIENT PROPS (GROUND PROPS & Y-SORTED TALL PROPS)
    // =========================================================================

    function drawGroundProp(ctx, p, time) {
        const s = p.scale || 1;
        const phase = p.phase || 0;
        ctx.save();
        ctx.translate(p.x, p.y);

        switch (p.type) {
            case 'flowerbed': {
                fillRoundRect(ctx, -28 * s, -14 * s, 56 * s, 28 * s, 6, '#5c3c22');
                fillRoundRect(ctx, -24 * s, -10 * s, 48 * s, 20 * s, 4, '#3d2817');
                const cols = ['#f43f5e', '#fbbf24', '#c084fc', '#38bdf8', '#fb7185'];
                for (let i = 0; i < 5; i++) {
                    const fx = (-16 + i * 8) * s;
                    const fy = ((i % 2 === 0 ? -3 : 4)) * s;
                    ctx.fillStyle = '#22c55e';
                    ctx.beginPath();
                    ctx.arc(fx, fy + 2 * s, 4.5 * s, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.fillStyle = cols[i];
                    ctx.beginPath();
                    ctx.arc(fx, fy, 3.6 * s, 0, Math.PI * 2);
                    ctx.fill();
                }
                break;
            }
            case 'flower': {
                const sway = Math.sin(time * 2.4 + phase) * 1.5;
                ctx.fillStyle = '#16a34a';
                ctx.beginPath();
                ctx.arc(0, 2, 5 * s, 0, Math.PI * 2);
                ctx.fill();
                const col = phase > 4 ? '#f472b6' : (phase > 2 ? '#facc15' : '#60a5fa');
                ctx.fillStyle = col;
                ctx.beginPath();
                ctx.arc(sway, -1, 4.2 * s, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#fef9c3';
                ctx.beginPath();
                ctx.arc(sway, -1, 1.8 * s, 0, Math.PI * 2);
                ctx.fill();
                break;
            }
            case 'sand_ripple':
            case 'sand_pile': {
                ctx.fillStyle = 'rgba(180, 128, 52, 0.42)';
                fillRoundRect(ctx, -20 * s, -5 * s, 40 * s, 10 * s, 5, 'rgba(180, 128, 52, 0.42)');
                fillRoundRect(ctx, -12 * s, 4 * s, 26 * s, 6 * s, 3, 'rgba(245, 210, 130, 0.35)');
                break;
            }
            case 'snowdrift': {
                ctx.fillStyle = 'rgba(255, 255, 255, 0.58)';
                ctx.beginPath();
                ctx.ellipse(0, 0, 22 * s, 10 * s, 0, 0, Math.PI * 2);
                ctx.fill();
                break;
            }
            case 'cracked_tile':
            case 'sandstone_rubble': {
                ctx.strokeStyle = 'rgba(72, 46, 20, 0.48)';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(-12 * s, -6 * s);
                ctx.lineTo(0, 2 * s);
                ctx.lineTo(13 * s, -4 * s);
                ctx.moveTo(0, 2 * s);
                ctx.lineTo(4 * s, 11 * s);
                ctx.stroke();
                break;
            }
            case 'ash_pile': {
                ctx.fillStyle = 'rgba(28, 25, 23, 0.65)';
                ctx.beginPath();
                ctx.ellipse(0, 0, 18 * s, 9 * s, 0, 0, Math.PI * 2);
                ctx.fill();
                break;
            }
            case 'ember_crack':
            case 'magma_crack': {
                const pulse = 0.55 + 0.35 * Math.sin(time * 3 + phase);
                ctx.strokeStyle = 'rgba(249, 115, 22, ' + pulse.toFixed(2) + ')';
                ctx.lineWidth = 3 * s;
                ctx.beginPath();
                ctx.moveTo(-18 * s, -5 * s);
                ctx.lineTo(-4 * s, 4 * s);
                ctx.lineTo(16 * s, -4 * s);
                ctx.stroke();
                ctx.strokeStyle = '#fde047';
                ctx.lineWidth = 1.2 * s;
                ctx.stroke();
                break;
            }
            case 'basalt_rune': {
                const glow = 0.45 + 0.35 * Math.sin(time * 2.5 + phase);
                ctx.strokeStyle = 'rgba(249, 115, 22, ' + glow.toFixed(2) + ')';
                ctx.lineWidth = 2.2;
                ctx.strokeRect(-11 * s, -11 * s, 22 * s, 22 * s);
                ctx.rotate(Math.PI * 0.25);
                ctx.strokeRect(-8 * s, -8 * s, 16 * s, 16 * s);
                break;
            }
            case 'lava_bubble': {
                const cyc = (time * 0.7 + phase) % 1;
                const br = (4 + cyc * 16) * s;
                ctx.strokeStyle = 'rgba(253, 224, 71, ' + ((1 - cyc) * 0.85).toFixed(2) + ')';
                ctx.lineWidth = 2.5;
                ctx.beginPath();
                ctx.arc(0, 0, br, 0, Math.PI * 2);
                ctx.stroke();
                break;
            }
            case 'frozen_rift': {
                // Swirling blue Frozen Rift wave spawner!
                const r = 34 * s;
                drawSoftGlow(ctx, 0, 0, r * 1.35, '#38bdf8', 0.45);
                ctx.fillStyle = '#0c4a6e';
                ctx.beginPath();
                ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
                ctx.fill();

                ctx.save();
                ctx.rotate(time * 2.2 + phase);
                ctx.strokeStyle = '#38bdf8';
                ctx.lineWidth = 4.5;
                for (let i = 0; i < 3; i++) {
                    const a = (i / 3) * Math.PI * 2;
                    ctx.beginPath();
                    ctx.arc(0, 0, r * 0.76, a, a + 1.2);
                    ctx.stroke();
                }
                ctx.restore();

                ctx.save();
                ctx.rotate(-time * 3.1 - phase);
                ctx.strokeStyle = '#e0f2fe';
                ctx.lineWidth = 3;
                ctx.strokeRect(-r * 0.34, -r * 0.34, r * 0.68, r * 0.68);
                ctx.restore();
                break;
            }
            case 'firefly_cluster': {
                for (let i = 0; i < 4; i++) {
                    const a = time * 1.4 + phase + i * 1.6;
                    const fx = Math.cos(a) * 16 * s;
                    const fy = Math.sin(a * 1.3) * 12 * s;
                    drawSoftGlow(ctx, fx, fy, 7, '#6ee7b7', 0.55);
                    ctx.fillStyle = '#ecfdf5';
                    ctx.fillRect(fx - 1.5, fy - 1.5, 3, 3);
                }
                break;
            }
            default:
                break;
        }
        ctx.restore();
    }

    function drawTallProp(ctx, p, time) {
        const s = p.scale || 1;
        const phase = p.phase || 0;

        if (p.type === 'town_tree') {
            drawBlockyTree(ctx, p.x, p.y, 'town_tree', s, phase, time, 0, 0, false, null);
            return;
        }

        ctx.save();
        ctx.translate(p.x, p.y);

        switch (p.type) {
            case 'grass_tuft': {
                const sway = Math.sin(time * 2.3 + phase) * 2.8 * s;
                ctx.fillStyle = '#256b2b';
                ctx.fillRect(-10 * s + sway * 0.5, -14 * s, 5 * s, 14 * s);
                ctx.fillStyle = '#3ca343';
                ctx.fillRect(-3 * s + sway, -20 * s, 6 * s, 20 * s);
                ctx.fillStyle = '#5ac958';
                ctx.fillRect(5 * s + sway * 0.8, -15 * s, 5 * s, 15 * s);
                break;
            }
            case 'bush':
            case 'dry_bush': {
                const sway = Math.sin(time * 2.0 + phase) * 2.0 * s;
                const isDry = p.type === 'dry_bush';
                ctx.fillStyle = 'rgba(0,0,0,0.18)';
                ctx.beginPath();
                ctx.ellipse(0, 4 * s, 22 * s, 8 * s, 0, 0, Math.PI * 2);
                ctx.fill();

                // 3-tone blocky bush
                ctx.fillStyle = isDry ? '#785a32' : '#1e5e27';
                ctx.fillRect(-20 * s + sway * 0.4, -18 * s, 40 * s, 20 * s);
                ctx.fillStyle = isDry ? '#9c7844' : '#2f8c3a';
                ctx.fillRect(-16 * s + sway * 0.7, -26 * s, 32 * s, 20 * s);
                ctx.fillStyle = isDry ? '#b8945c' : '#56bd53';
                ctx.fillRect(-10 * s + sway, -30 * s, 20 * s, 14 * s);
                if (!isDry) {
                    ctx.fillStyle = '#f43f5e';
                    ctx.fillRect(-7 * s + sway, -18 * s, 4 * s, 4 * s);
                    ctx.fillRect(6 * s + sway, -22 * s, 4 * s, 4 * s);
                }
                break;
            }
            case 'boulder':
            case 'sand_boulder':
            case 'frozen_boulder':
            case 'moss_rock':
            case 'basalt_rock': {
                const colMap = {
                    boulder: ['#78716c', '#57534e', '#a8a29e'],
                    sand_boulder: ['#b5894c', '#876230', '#d9b173'],
                    frozen_boulder: ['#8fb8d6', '#5e8aa8', '#d8f0ff'],
                    moss_rock: ['#5c6659', '#3f473d', '#4ade80'],
                    basalt_rock: ['#362d32', '#1f191c', '#574a52']
                };
                const c = colMap[p.type] || colMap.boulder;
                ctx.fillStyle = 'rgba(0,0,0,0.22)';
                ctx.beginPath();
                ctx.ellipse(0, 5 * s, 22 * s, 9 * s, 0, 0, Math.PI * 2);
                ctx.fill();

                ctx.beginPath();
                ctx.moveTo(-20 * s, 4 * s);
                ctx.lineTo(-16 * s, -16 * s);
                ctx.lineTo(-2 * s, -24 * s);
                ctx.lineTo(15 * s, -18 * s);
                ctx.lineTo(21 * s, 3 * s);
                ctx.closePath();
                ctx.fillStyle = c[0];
                ctx.fill();
                ctx.strokeStyle = '#1e293b';
                ctx.lineWidth = 1.8;
                ctx.stroke();

                ctx.beginPath();
                ctx.moveTo(2 * s, -22 * s);
                ctx.lineTo(15 * s, -18 * s);
                ctx.lineTo(21 * s, 3 * s);
                ctx.lineTo(0, 4 * s);
                ctx.closePath();
                ctx.fillStyle = c[1];
                ctx.fill();

                // Top moss / highlight cap
                fillRoundRect(ctx, -11 * s, -21 * s, 16 * s, 7 * s, 3, c[2]);
                break;
            }
            case 'cactus': {
                ctx.fillStyle = 'rgba(0,0,0,0.2)';
                ctx.beginPath();
                ctx.ellipse(0, 4 * s, 14 * s, 6 * s, 0, 0, Math.PI * 2);
                ctx.fill();

                // Main blocky saguaro column
                fillRoundRect(ctx, -7 * s, -44 * s, 14 * s, 46 * s, 4, '#2f7a38');
                ctx.fillStyle = '#1f5425';
                ctx.fillRect(2 * s, -42 * s, 5 * s, 44 * s);
                // Left arm
                fillRoundRect(ctx, -19 * s, -32 * s, 12 * s, 7 * s, 3, '#2f7a38');
                fillRoundRect(ctx, -19 * s, -40 * s, 7 * s, 14 * s, 3, '#3b9445');
                // Right arm
                fillRoundRect(ctx, 7 * s, -24 * s, 12 * s, 7 * s, 3, '#1f5425');
                fillRoundRect(ctx, 12 * s, -34 * s, 7 * s, 16 * s, 3, '#2f7a38');
                break;
            }
            case 'ice_shard':
            case 'ice_crystal':
            case 'icicle_cluster':
            case 'emerald_crystal': {
                const isEm = p.type === 'emerald_crystal';
                const cMain = isEm ? '#10b981' : '#38bdf8';
                const cHi = isEm ? '#a7f3d0' : '#e0f2fe';
                drawSoftGlow(ctx, 0, -18 * s, 26 * s, cMain, 0.35 + 0.1 * Math.sin(time * 2.5 + phase));

                const shards = [[-10, 0, -14, -26, -2, -4], [-4, 2, 1, -38, 9, 2], [4, 2, 15, -24, 12, 2]];
                for (let i = 0; i < shards.length; i++) {
                    const sh = shards[i];
                    ctx.beginPath();
                    ctx.moveTo(sh[0] * s, sh[1] * s);
                    ctx.lineTo(sh[2] * s, sh[3] * s);
                    ctx.lineTo(sh[4] * s, sh[5] * s);
                    ctx.closePath();
                    ctx.fillStyle = cMain;
                    ctx.fill();
                    ctx.strokeStyle = '#0f172a';
                    ctx.lineWidth = 1.4;
                    ctx.stroke();
                    ctx.beginPath();
                    ctx.moveTo(sh[0] * s, sh[1] * s);
                    ctx.lineTo(sh[2] * s, sh[3] * s);
                    ctx.strokeStyle = cHi;
                    ctx.lineWidth = 1.6;
                    ctx.stroke();
                }
                break;
            }
            case 'glowing_mushroom': {
                drawSoftGlow(ctx, 0, -12 * s, 20 * s, '#34d399', 0.34);
                ctx.fillStyle = '#d1fae5';
                ctx.fillRect(-3 * s, -12 * s, 6 * s, 14 * s);
                ctx.beginPath();
                ctx.arc(0, -12 * s, 12 * s, Math.PI, 0);
                ctx.closePath();
                ctx.fillStyle = '#10b981';
                ctx.fill();
                ctx.fillStyle = '#a7f3d0';
                ctx.beginPath();
                ctx.arc(-4 * s, -17 * s, 2.4 * s, 0, Math.PI * 2);
                ctx.arc(4 * s, -15 * s, 2 * s, 0, Math.PI * 2);
                ctx.fill();
                break;
            }
            case 'fern':
            case 'hanging_vine': {
                const sway = Math.sin(time * 2.1 + phase) * 3.5 * s;
                ctx.fillStyle = '#15803d';
                ctx.fillRect(-14 * s + sway * 0.5, -14 * s, 12 * s, 10 * s);
                ctx.fillRect(2 * s + sway * 0.5, -14 * s, 12 * s, 10 * s);
                ctx.fillStyle = '#22c55e';
                ctx.fillRect(-8 * s + sway, -24 * s, 16 * s, 14 * s);
                break;
            }
            case 'town_lantern':
            case 'desert_torch':
            case 'frost_lantern':
            case 'firefly_lantern':
            case 'ember_brazier': {
                const flicker = 0.85 + 0.15 * Math.sin(time * 11 + phase * 3);
                const glowCol = p.type === 'frost_lantern' ? '#38bdf8'
                    : p.type === 'firefly_lantern' ? '#4ade80'
                    : '#f59e0b';
                const coreCol = p.type === 'frost_lantern' ? '#e0f2fe'
                    : p.type === 'firefly_lantern' ? '#ecfdf5'
                    : '#fef08a';

                // Warm light pool
                drawSoftGlow(ctx, 0, -28 * s, 44 * s * flicker, glowCol, 0.34);

                // Post / brazier stand
                ctx.fillStyle = '#334155';
                ctx.fillRect(-3.5 * s, -34 * s, 7 * s, 36 * s);
                ctx.fillStyle = '#1e293b';
                ctx.fillRect(-7 * s, -3 * s, 14 * s, 5 * s);

                // Lantern housing / flame
                fillRoundRect(ctx, -7 * s, -44 * s, 14 * s, 14 * s, 3, glowCol);
                strokeRoundRect(ctx, -7 * s, -44 * s, 14 * s, 14 * s, 3, '#1e293b', 1.6);
                ctx.fillStyle = coreCol;
                ctx.fillRect(-3.5 * s, -40.5 * s, 7 * s, 7 * s);
                break;
            }
            case 'ancient_banner': {
                const sway = Math.sin(time * 2.5 + phase) * 3;
                ctx.fillStyle = '#78350f';
                ctx.fillRect(-16 * s, -44 * s, 32 * s, 5 * s);
                ctx.beginPath();
                ctx.moveTo(-12 * s, -39 * s);
                ctx.lineTo(12 * s, -39 * s);
                ctx.lineTo(12 * s + sway, -6 * s);
                ctx.lineTo(sway, -14 * s);
                ctx.lineTo(-12 * s + sway, -6 * s);
                ctx.closePath();
                ctx.fillStyle = '#b91c1c';
                ctx.fill();
                ctx.strokeStyle = '#fbbf24';
                ctx.lineWidth = 2;
                ctx.stroke();
                break;
            }
            case 'root_arch': {
                ctx.strokeStyle = '#4a3222';
                ctx.lineWidth = 8 * s;
                ctx.lineCap = 'round';
                ctx.beginPath();
                ctx.arc(0, 0, 22 * s, Math.PI, 0);
                ctx.stroke();
                break;
            }
            case 'magma_vent': {
                drawSoftGlow(ctx, 0, -6 * s, 24 * s, '#f97316', 0.32 + 0.12 * Math.sin(time * 4 + phase));
                ctx.beginPath();
                ctx.moveTo(-18 * s, 4 * s);
                ctx.lineTo(-9 * s, -16 * s);
                ctx.lineTo(9 * s, -16 * s);
                ctx.lineTo(18 * s, 4 * s);
                ctx.closePath();
                ctx.fillStyle = '#291f22';
                ctx.fill();
                ctx.fillStyle = '#f97316';
                ctx.beginPath();
                ctx.ellipse(0, -15 * s, 8 * s, 3.5 * s, 0, 0, Math.PI * 2);
                ctx.fill();
                break;
            }
            case 'emerald_heart_tree': {
                // Radiant pulsing Emerald Heart of the Tree centerpiece in Boss Sanctuary!
                const pulse = 1 + 0.09 * Math.sin(time * 2.6);
                drawSoftGlow(ctx, 0, -34, 115 * pulse, '#10b981', 0.45);
                drawSoftGlow(ctx, 0, -34, 62 * pulse, '#6ee7b7', 0.6);

                // Ancient twisting root base
                ctx.fillStyle = 'rgba(0,0,0,0.32)';
                ctx.beginPath();
                ctx.ellipse(0, 12, 64, 24, 0, 0, Math.PI * 2);
                ctx.fill();

                ctx.fillStyle = '#4a3222';
                ctx.fillRect(-30, -58, 60, 68);
                ctx.fillStyle = '#2e1d13';
                ctx.fillRect(8, -58, 22, 68);
                // Spreading root flares
                ctx.fillStyle = '#4a3222';
                ctx.fillRect(-52, -14, 26, 20);
                ctx.fillRect(26, -14, 26, 20);

                // Layered emerald canopy crown
                const sway = Math.sin(time * 1.6) * 4;
                ctx.fillStyle = '#065f46';
                ctx.fillRect(-72 + sway * 0.5, -112, 144, 58);
                ctx.fillStyle = '#10b981';
                ctx.fillRect(-58 + sway * 0.8, -134, 116, 52);
                ctx.fillStyle = '#6ee7b7';
                ctx.fillRect(-38 + sway, -148, 76, 32);

                // Pulsing crystalline Emerald Heart embedded in the trunk!
                ctx.save();
                ctx.translate(0, -32);
                ctx.scale(pulse, pulse);
                ctx.beginPath();
                ctx.moveTo(0, -24);
                ctx.lineTo(18, 0);
                ctx.lineTo(0, 24);
                ctx.lineTo(-18, 0);
                ctx.closePath();
                ctx.fillStyle = '#34d399';
                ctx.fill();
                ctx.strokeStyle = '#ecfdf5';
                ctx.lineWidth = 2.5;
                ctx.stroke();

                ctx.beginPath();
                ctx.moveTo(0, -12);
                ctx.lineTo(8, 0);
                ctx.lineTo(0, 12);
                ctx.lineTo(-8, 0);
                ctx.closePath();
                ctx.fillStyle = '#ffffff';
                ctx.fill();
                ctx.restore();

                // Orbiting emerald leaves/motes
                for (let i = 0; i < 6; i++) {
                    const a = time * 1.5 + (i / 6) * Math.PI * 2;
                    const ox = Math.cos(a) * 68;
                    const oy = -42 + Math.sin(a) * 32;
                    ctx.fillStyle = i % 2 === 0 ? '#6ee7b7' : '#34d399';
                    ctx.fillRect(ox - 4, oy - 4, 8, 8);
                }
                break;
            }
            default:
                break;
        }
        ctx.restore();
    }

    // =========================================================================
    // 8. PLAYERS (ARMOR, RUNES, ENCHANTS, SWING TRAIL, DASH I-FRAMES)
    // =========================================================================

    function updatePlayerMeta(p, time, dt) {
        const key = p.id != null ? String(p.id) : 'local';
        let meta = _playerMeta.get(key);
        const wAngle = p.weaponAngle != null ? p.weaponAngle : (p.aimAngle != null ? p.aimAngle : (p.angle || 0));

        if (!meta) {
            meta = {
                prevX: p.x,
                prevY: p.y,
                walkPhase: p.walkPhase || 0,
                angleHistory: [{ a: wAngle, t: time }],
                afterimages: [],
                lastAfterimageTime: 0,
                lastSeen: time
            };
            _playerMeta.set(key, meta);
        }

        const dx = p.x - meta.prevX;
        const dy = p.y - meta.prevY;
        const moved = Math.hypot(dx, dy);
        if (p.walkPhase != null) {
            meta.walkPhase = p.walkPhase;
        } else if (moved > 0.35) {
            meta.walkPhase += moved * 0.14;
        }

        meta.prevX = p.x;
        meta.prevY = p.y;
        meta.lastSeen = time;

        // Track weapon angular history for smooth translucent swing trail
        const hist = meta.angleHistory;
        const lastH = hist[hist.length - 1];
        if (!lastH || Math.abs(angleDiff(lastH.a, wAngle)) > 0.03 || time - lastH.t > 0.03) {
            hist.push({ a: wAngle, t: time });
            if (hist.length > 7) hist.shift();
        }

        // Record dash afterimage ghosts while dashing / i-frames active
        const isDashing = Boolean(
            p.isDashing ||
            (p.dashTimer && p.dashTimer > 0) ||
            (p.iFrameTimer && p.iFrameTimer > 0) ||
            (p.iframeTimer && p.iframeTimer > 0)
        );
        if (isDashing && time - meta.lastAfterimageTime >= 0.035) {
            meta.afterimages.push({
                x: p.x,
                y: p.y,
                r: p.r || 20,
                t: time
            });
            meta.lastAfterimageTime = time;
            if (meta.afterimages.length > 6) meta.afterimages.shift();
        }
        // Expire old afterimages (> 0.28s)
        while (meta.afterimages.length > 0 && time - meta.afterimages[0].t > 0.28) {
            meta.afterimages.shift();
        }

        return meta;
    }

    function resolvePlayerEquipment(p, isLocal, profile) {
        const GD = getGD();
        const src = (isLocal && profile) ? profile : p;

        // Determine active slot: weapon vs pickaxe vs axe
        const slot = p.activeSlot != null ? p.activeSlot : (src.activeSlot != null ? src.activeSlot : 0);
        const toolMode = p.activeTool || src.activeTool || null;
        let isTool = false;
        let itemDef = null;

        if (slot === 'pickaxe' || slot === 1 || toolMode === 'pickaxe') {
            isTool = true;
            const rawP = p.pickaxe || src.pickaxe || 'wood_pickaxe';
            const pid = typeof rawP === 'object' ? rawP.id : rawP;
            itemDef = (GD && GD.TOOLS && GD.TOOLS[pid]) || (typeof rawP === 'object' ? rawP : null);
        } else if (slot === 'axe' || slot === 2 || toolMode === 'axe') {
            isTool = true;
            const rawA = p.axe || src.axe || 'wood_axe';
            const aid = typeof rawA === 'object' ? rawA.id : rawA;
            itemDef = (GD && GD.TOOLS && GD.TOOLS[aid]) || (typeof rawA === 'object' ? rawA : null);
        } else {
            const rawW = p.weapon || src.weapon || 'basic_sword';
            const wid = typeof rawW === 'object' ? rawW.id : rawW;
            itemDef = (GD && GD.WEAPONS && GD.WEAPONS[wid]) || (typeof rawW === 'object' ? rawW : null);
        }

        const rawArmor = p.armor || src.armor || 'none';
        const armorId = typeof rawArmor === 'object' ? rawArmor.id : rawArmor;
        const armorDef = (GD && GD.ARMORS && GD.ARMORS[armorId]) || null;

        const enchId = p.enchantment || p.weaponEnchantment || p.weaponEnchant || src.enchantment || src.weaponEnchantment || src.weaponEnchant || null;
        const enchDef = (!isTool && enchId && GD && GD.ENCHANTMENTS) ? GD.ENCHANTMENTS[enchId] : null;

        const aEnchId = p.armorEnchantment || p.armorEnchant || src.armorEnchantment || src.armorEnchant || null;
        const aEnchDef = (aEnchId && GD && GD.ARMOR_ENCHANTMENTS) ? GD.ARMOR_ENCHANTMENTS[aEnchId] : null;

        // Combine socketed runes
        const runeIds = [];
        const addRunes = function (arr) {
            if (!Array.isArray(arr)) return;
            for (let i = 0; i < arr.length; i++) {
                if (arr[i]) runeIds.push(arr[i]);
            }
        };
        addRunes(p.weaponRunes || src.weaponRunes);
        addRunes(p.armorRunes || src.armorRunes);
        if (runeIds.length === 0) addRunes(p.runes || src.runes);

        return {
            itemDef: itemDef,
            isTool: isTool,
            armorDef: armorDef,
            enchantColor: enchDef ? enchDef.color : null,
            armorEnchantColor: aEnchDef ? aEnchDef.color : null,
            runeIds: runeIds
        };
    }

    function drawPlayer(ctx, p, isLocal, profile, time, dt) {
        if (p.dead || p.alive === false) return;
        const GD = getGD();
        const meta = updatePlayerMeta(p, time, dt);
        const eq = resolvePlayerEquipment(p, isLocal, profile);

        const r = p.r || 20;
        const aimAngle = p.aimAngle != null ? p.aimAngle : (p.facingAngle != null ? p.facingAngle : (p.weaponAngle || 0));
        const weaponAngle = p.weaponAngle != null ? p.weaponAngle : aimAngle;
        const hitFlash = p.hitFlash || 0;
        const hasIFrames = Boolean(
            p.isDashing ||
            (p.dashTimer && p.dashTimer > 0) ||
            (p.iFrameTimer && p.iFrameTimer > 0) ||
            (p.iframeTimer && p.iframeTimer > 0) ||
            (p.invulnTimer && p.invulnTimer > 0)
        );

        // 1. Dash afterimage ghosts (fading cyan silhouettes behind player)
        const trails = (Array.isArray(p.dashTrail) && p.dashTrail.length > 0) ? p.dashTrail : meta.afterimages;
        for (let i = 0; i < trails.length; i++) {
            const g = trails[i];
            const age = g.t != null ? (time - g.t) / 0.28 : (1 - (i + 1) / (trails.length + 1));
            const alpha = clamp(1 - age, 0, 1) * 0.42;
            if (alpha <= 0.02) continue;
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.fillStyle = '#38bdf8';
            ctx.beginPath();
            ctx.arc(g.x, g.y, (g.r || r) * (0.85 + 0.15 * (1 - age)), 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#e0f2fe';
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.restore();
        }

        const bounceY = -Math.abs(Math.sin(meta.walkPhase)) * 3.4;

        ctx.save();
        ctx.translate(p.x, p.y);

        // 2. Ground shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
        ctx.beginPath();
        ctx.ellipse(0, r * 0.55, r * 0.96, r * 0.44, 0, 0, Math.PI * 2);
        ctx.fill();

        // 3. Armor Enchantment subtle aura & sparks
        if (eq.armorEnchantColor) {
            drawSoftGlow(ctx, 0, bounceY, r + 13, eq.armorEnchantColor, 0.32 + 0.1 * Math.sin(time * 4));
            ctx.strokeStyle = eq.armorEnchantColor;
            ctx.save();
            ctx.globalAlpha = 0.52;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(0, bounceY, r + 7, time * 2, time * 2 + Math.PI * 1.2);
            ctx.stroke();
            ctx.restore();
        }

        // 4. Translucent Swing Motion Arc Trail (rendered behind weapon for crispness)
        const reach = (eq.itemDef && eq.itemDef.reach) || 66;
        const hist = meta.angleHistory;
        let sweepStart = weaponAngle;
        let sweepEnd = weaponAngle;
        let sweepDelta = 0;
        let trailAge = 0;

        if (hist.length >= 2) {
            const oldest = hist[0];
            const newest = hist[hist.length - 1];
            sweepDelta = angleDiff(oldest.a, newest.a);
            sweepStart = oldest.a;
            sweepEnd = newest.a;
            trailAge = time - oldest.t;
        }
        if (Math.abs(sweepDelta) <= 0.14 && Math.abs(p.swingVel || 0) > 2.4) {
            sweepDelta = clamp((p.swingVel || 0) * 0.085, -1.45, 1.45);
            sweepEnd = weaponAngle;
            sweepStart = weaponAngle - sweepDelta;
            trailAge = 0;
        }
        if (Math.abs(sweepDelta) > 0.14 && trailAge < 0.22) {
            const trailAlpha = clamp(Math.abs(sweepDelta) * 0.42, 0.12, 0.46) * clamp(1 - trailAge / 0.22, 0.15, 1);
            const outerR = Math.min(165, reach + 8);
            const innerR = Math.max(24, outerR * 0.52);
            const ccw = sweepDelta < 0;
            ctx.save();
            ctx.translate(0, bounceY);
            ctx.globalAlpha = trailAlpha;
            ctx.beginPath();
            ctx.arc(0, 0, outerR, sweepStart, sweepEnd, ccw);
            ctx.arc(0, 0, innerR, sweepEnd, sweepStart, !ccw);
            ctx.closePath();
            ctx.fillStyle = eq.enchantColor || '#e2e8f0';
            ctx.fill();
            ctx.restore();
        }

        ctx.translate(0, bounceY);

        // Squash & stretch when hit or dashing
        if (hitFlash > 0) {
            ctx.scale(1 + hitFlash * 0.18, 1 - hitFlash * 0.14);
        } else if (hasIFrames) {
            ctx.scale(1.06, 0.94);
        }

        // 5. Held Weapon / Tool (placed at extended hand pivot)
        const handDist = r * 0.88;
        const handX = Math.cos(weaponAngle) * handDist;
        const handY = Math.sin(weaponAngle) * handDist;
        drawWeaponGraphic(ctx, handX, handY, weaponAngle, reach - 6, eq.itemDef, eq.isTool, eq.enchantColor);

        // 6. Player Body Circle + Armor Trim & Pauldrons
        const bodyFill = p.color || (isLocal ? '#ffe0bd' : '#fed7aa');
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fillStyle = bodyFill;
        ctx.fill();
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2.6;
        ctx.stroke();

        // Armor ring + shoulder pauldrons
        if (eq.armorDef && eq.armorDef.id !== 'none') {
            const ac = eq.armorDef.color || '#94a3b8';
            ctx.beginPath();
            ctx.arc(0, 0, r - 3.2, 0, Math.PI * 2);
            ctx.strokeStyle = ac;
            ctx.lineWidth = 4.2;
            ctx.stroke();

            // Shoulder pauldrons perpendicular to facing angle
            const perpX = -Math.sin(aimAngle);
            const perpY = Math.cos(aimAngle);
            for (let side = -1; side <= 1; side += 2) {
                const sx = perpX * side * (r * 0.82);
                const sy = perpY * side * (r * 0.82);
                ctx.beginPath();
                ctx.arc(sx, sy, 6.2, 0, Math.PI * 2);
                ctx.fillStyle = ac;
                ctx.fill();
                ctx.strokeStyle = '#0f172a';
                ctx.lineWidth = 1.6;
                ctx.stroke();
            }

            // Tier 4-5 ornate crest gem
            if (eq.armorDef.tier >= 4) {
                ctx.fillStyle = eq.armorDef.id === 'dragon_armor' ? '#fbbf24' : '#ffffff';
                ctx.beginPath();
                ctx.arc(-Math.cos(aimAngle) * 7, -Math.sin(aimAngle) * 7, 3.2, 0, Math.PI * 2);
                ctx.fill();
            }
        }

        // 7. Facing Eyes
        const fx = Math.cos(aimAngle);
        const fy = Math.sin(aimAngle);
        const px = -fy;
        const py = fx;
        for (let s = -1; s <= 1; s += 2) {
            const ex = fx * 7.5 + px * s * 5.6;
            const ey = fy * 7.5 + py * s * 5.6;
            ctx.fillStyle = '#0f172a';
            ctx.beginPath();
            ctx.arc(ex, ey, 3.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(ex - 0.8, ey - 0.9, 1.1, 0, Math.PI * 2);
            ctx.fill();
        }

        // 8. Circular Hands (main hand on grip, off-hand balanced on side)
        const offAngle = weaponAngle - 1.15;
        const offX = Math.cos(offAngle) * (r * 0.88);
        const offY = Math.sin(offAngle) * (r * 0.88);

        for (let hIdx = 0; hIdx < 2; hIdx++) {
            const hx = hIdx === 0 ? handX : offX;
            const hy = hIdx === 0 ? handY : offY;
            ctx.beginPath();
            ctx.arc(hx, hy, 5.6, 0, Math.PI * 2);
            ctx.fillStyle = bodyFill;
            ctx.fill();
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 1.8;
            ctx.stroke();
        }

        // 9. Orbiting Mini Rune Gems (socketed runes!)
        if (eq.runeIds.length > 0 && GD && GD.RUNES) {
            const count = eq.runeIds.length;
            for (let i = 0; i < count; i++) {
                const rDef = GD.RUNES[eq.runeIds[i]];
                if (!rDef) continue;
                const a = time * 2.2 + (i / count) * Math.PI * 2;
                const rx = Math.cos(a) * (r + 12);
                const ry = Math.sin(a) * (r + 12);
                ctx.save();
                ctx.translate(rx, ry);
                ctx.rotate(a + Math.PI * 0.25);
                ctx.fillStyle = rDef.color || '#38bdf8';
                ctx.fillRect(-3.8, -3.8, 7.6, 7.6);
                ctx.strokeStyle = '#ffffff';
                ctx.lineWidth = 1;
                ctx.strokeRect(-3.8, -3.8, 7.6, 7.6);
                ctx.restore();
            }
        }

        // 10. Dash Invulnerability Glowing Shield Ring
        if (hasIFrames) {
            ctx.save();
            drawSoftGlow(ctx, 0, 0, r + 15, '#38bdf8', 0.45);
            ctx.strokeStyle = '#e0f2fe';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(0, 0, r + 8, 0, Math.PI * 2);
            ctx.stroke();

            ctx.rotate(time * 9);
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 3.5;
            for (let i = 0; i < 3; i++) {
                const a = (i / 3) * Math.PI * 2;
                ctx.beginPath();
                ctx.arc(0, 0, r + 12, a, a + 1.1);
                ctx.stroke();
            }
            ctx.restore();
        }

        // 11. Juicy White Hit Flash Silhouette
        if (hitFlash > 0) {
            ctx.save();
            ctx.globalAlpha = Math.min(0.85, hitFlash * 0.9);
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(0, 0, r + 1, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        ctx.restore();

        // 12. Overhead Nameplate & Compact Health Bar (always on teammates, or damaged local)
        const name = p.name || (isLocal ? 'You' : 'Adventurer');
        const hp = p.hp != null ? p.hp : 100;
        const maxHp = p.maxHp || 100;
        const showBar = !isLocal || hp < maxHp - 0.5;

        ctx.save();
        ctx.font = '700 11.5px Inter, Segoe UI, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.lineWidth = 3.2;
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.88)';
        const labelY = p.y - r - (showBar ? 19 : 11);
        ctx.strokeText(name, p.x, labelY);
        ctx.fillStyle = isLocal ? '#bbf7d0' : '#bae6fd';
        ctx.fillText(name, p.x, labelY);

        if (showBar) {
            drawMiniBar(ctx, p.x, p.y - r - 15, 42, 5.5, hp / maxHp, isLocal ? '#4ade80' : '#38bdf8');
        }
        ctx.restore();
    }

    // =========================================================================
    // 9. ENEMIES, SUMMONS & ALL 4 GIANT DUNGEON BOSSES
    // =========================================================================

    function drawEnemy(ctx, e, time) {
        if (e.dead || e.alive === false || (e.hp != null && e.hp <= 0)) return;
        const GD = getGD();
        const type = e.type || e.enemyType || 'slime';
        const def = (GD && GD.ENEMIES && GD.ENEMIES[type]) || {};

        const r = e.r || e.size || def.size || 20;
        const isBoss = Boolean(e.isBoss || def.isBoss);
        const isAlly = Boolean(e.isAlly || def.isAlly);
        const hitFlash = e.hitFlash || 0;
        const angle = e.angle != null ? e.angle : (e.facing != null ? e.facing : (e.weaponAngle || 0));
        const phase = e.animPhase != null ? e.animPhase : ((e.id ? String(e.id).length * 1.3 : 0) + (e.x * 0.01));
        const col = e.color || def.color || '#4ade80';
        const acc = e.accentColor || def.accentColor || '#166534';

        ctx.save();
        ctx.translate(e.x, e.y);

        // Attack telegraph ring if enemy is winding up a heavy strike
        if (e.windup > 0 || e.telegraph) {
            const pulse = 0.5 + 0.5 * Math.sin(time * 18);
            ctx.fillStyle = 'rgba(239, 68, 68, 0.22)';
            ctx.beginPath();
            ctx.arc(0, 0, r * 1.65, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = pulse > 0.5 ? '#ef4444' : '#fca5a5';
            ctx.lineWidth = 2.5;
            ctx.stroke();
        }

        // Ally subtle friendly ring
        if (isAlly) {
            ctx.strokeStyle = 'rgba(74, 222, 128, 0.75)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.ellipse(0, r * 0.45, r * 1.15, r * 0.52, 0, 0, Math.PI * 2);
            ctx.stroke();
        }

        // Boss menacing aura halo
        if (isBoss) {
            drawSoftGlow(ctx, 0, 0, r * 1.55, acc, 0.34 + 0.1 * Math.sin(time * 3));
        }

        // Ground shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
        ctx.beginPath();
        ctx.ellipse(0, r * 0.58, r * 0.95, r * 0.42, 0, 0, Math.PI * 2);
        ctx.fill();

        // Squash & stretch on hit flash!
        let sx = 1;
        let sy = 1;
        if (hitFlash > 0) {
            sx = 1 + hitFlash * 0.22;
            sy = 1 - hitFlash * 0.16;
        }
        ctx.scale(sx, sy);

        // Draw bespoke silhouette per enemy type
        if (type === 'slime' || type === 'king_slime' || type === 'ally_slime') {
            const bounce = Math.sin(time * 5.2 + phase);
            const bSqX = 1 - bounce * 0.12;
            const bSqY = 1 + bounce * 0.14;
            const hopY = bounce > 0 ? -bounce * 6 : 0;

            ctx.save();
            ctx.translate(0, hopY);
            ctx.scale(bSqX, bSqY);

            // Bouncy semi-dome slime silhouette
            ctx.beginPath();
            ctx.arc(0, 2, r, Math.PI, 0);
            ctx.quadraticCurveTo(r, r * 0.65, 0, r * 0.65);
            ctx.quadraticCurveTo(-r, r * 0.65, -r, 2);
            ctx.closePath();
            ctx.fillStyle = col;
            ctx.fill();
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 2.4;
            ctx.stroke();

            // Glossy inner highlight arc
            ctx.fillStyle = 'rgba(255, 255, 255, 0.38)';
            ctx.beginPath();
            ctx.ellipse(-r * 0.32, -r * 0.34, r * 0.26, r * 0.14, -0.5, 0, Math.PI * 2);
            ctx.fill();

            // Cute dark eyes
            drawFacingEyes(ctx, angle, r * 0.32, r * 0.28, r * 0.14, '#0f172a', '#ffffff');

            // Crowned King Slime!
            if (type === 'king_slime') {
                drawGoldCrown(ctx, 0, -r - 2, r * 0.56);
            }
            ctx.restore();
        } else if (type === 'ghost') {
            // Translucent Frost Wraith
            const hover = Math.sin(time * 3.6 + phase) * 5;
            ctx.save();
            ctx.translate(0, hover);
            ctx.globalAlpha *= 0.8;

            drawSoftGlow(ctx, 0, 0, r * 1.4, '#38bdf8', 0.4);
            ctx.beginPath();
            ctx.arc(0, -2, r, Math.PI, 0);
            ctx.lineTo(r, r * 0.68);
            ctx.lineTo(r * 0.5, r * 0.35);
            ctx.lineTo(0, r * 0.78);
            ctx.lineTo(-r * 0.5, r * 0.35);
            ctx.lineTo(-r, r * 0.68);
            ctx.closePath();
            ctx.fillStyle = col;
            ctx.fill();
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 2;
            ctx.stroke();

            drawFacingEyes(ctx, angle, r * 0.34, r * 0.28, r * 0.16, '#0284c7', '#e0f2fe');
            ctx.restore();
        } else if (type === 'snowman') {
            // Classic 2-circle Snowman with carrot nose!
            const waddle = Math.sin(time * 5 + phase) * 2.5;
            ctx.save();
            ctx.translate(0, waddle * 0.5);

            // Stick arms
            ctx.strokeStyle = '#6b4226';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(-r * 0.8, 0); ctx.lineTo(-r * 1.35, -r * 0.35);
            ctx.moveTo(r * 0.8, 0);  ctx.lineTo(r * 1.35, -r * 0.35);
            ctx.stroke();

            // Lower torso circle
            ctx.beginPath();
            ctx.arc(0, 4, r * 0.92, 0, Math.PI * 2);
            ctx.fillStyle = '#f8fafc';
            ctx.fill();
            ctx.strokeStyle = '#64748b';
            ctx.lineWidth = 2.2;
            ctx.stroke();

            // Upper head circle
            ctx.beginPath();
            ctx.arc(0, -r * 0.58, r * 0.66, 0, Math.PI * 2);
            ctx.fillStyle = '#ffffff';
            ctx.fill();
            ctx.stroke();

            // Coal eyes + orange triangular carrot nose!
            const fx = Math.cos(angle);
            const fy = Math.sin(angle);
            ctx.fillStyle = '#0f172a';
            ctx.beginPath();
            ctx.arc(fx * 5 - fy * 4, -r * 0.58 + fy * 4 + fx * 4, 2.3, 0, Math.PI * 2);
            ctx.arc(fx * 5 + fy * 4, -r * 0.58 + fy * 4 - fx * 4, 2.3, 0, Math.PI * 2);
            ctx.fill();

            // Orange carrot nose pointing in aim direction
            ctx.save();
            ctx.translate(0, -r * 0.55);
            ctx.rotate(angle);
            ctx.beginPath();
            ctx.moveTo(4, -3.2);
            ctx.lineTo(17, 0);
            ctx.lineTo(4, 3.2);
            ctx.closePath();
            ctx.fillStyle = '#f97316';
            ctx.fill();
            ctx.strokeStyle = '#9a3412';
            ctx.lineWidth = 1.1;
            ctx.stroke();
            ctx.restore();

            ctx.restore();
        } else if (type === 'rock_person' || type === 'rock_giant') {
            // Fissured angular polygonal stone construct!
            const isGiant = type === 'rock_giant';
            if (def.weapon && GD && GD.WEAPONS[def.weapon]) {
                const wAng = e.weaponAngle != null ? e.weaponAngle : angle;
                drawWeaponGraphic(ctx, Math.cos(wAng) * r * 0.85, Math.sin(wAng) * r * 0.85, wAng, isGiant ? 88 : 54, GD.WEAPONS[def.weapon], false, null);
            }

            ctx.beginPath();
            const sides = 7;
            for (let i = 0; i < sides; i++) {
                const a = (i / sides) * Math.PI * 2 + 0.2;
                const rr = r * (i % 2 === 0 ? 1.04 : 0.9);
                const vx = Math.cos(a) * rr;
                const vy = Math.sin(a) * rr;
                if (i === 0) ctx.moveTo(vx, vy);
                else ctx.lineTo(vx, vy);
            }
            ctx.closePath();
            ctx.fillStyle = col;
            ctx.fill();
            ctx.strokeStyle = '#1c1917';
            ctx.lineWidth = isGiant ? 3.2 : 2.4;
            ctx.stroke();

            // Geometric stone fissure cracks
            ctx.strokeStyle = '#292524';
            ctx.lineWidth = isGiant ? 2.6 : 1.8;
            ctx.beginPath();
            ctx.moveTo(-r * 0.55, -r * 0.35);
            ctx.lineTo(-r * 0.1, -r * 0.05);
            ctx.lineTo(r * 0.35, -r * 0.45);
            ctx.moveTo(-r * 0.1, -r * 0.05);
            ctx.lineTo(r * 0.15, r * 0.55);
            ctx.stroke();

            // Glowing amber golem eyes
            drawFacingEyes(ctx, angle, r * 0.34, r * 0.3, r * 0.14, '#f59e0b', '#fef08a');
        } else if (type === 'molten_monster' || type === 'boss_magma') {
            // Molten Fiend (6 orbiting magma rocks) & Gabe, Lord of the Moltens (12 orbiting magma orbs!)
            const isGabe = type === 'boss_magma';
            const orbCount = isGabe ? 12 : 6;
            const orbDist = r + (isGabe ? 26 : 16);

            // Orbiting magma rocks / orbs
            for (let i = 0; i < orbCount; i++) {
                const ring = isGabe && i >= 6 ? 1 : 0;
                const spd = ring === 0 ? 1.8 : -1.35;
                const d = ring === 0 ? orbDist : orbDist + 16;
                const a = time * spd + (i / (isGabe ? 6 : orbCount)) * Math.PI * 2 + ring * 0.5;
                const ox = Math.cos(a) * d;
                const oy = Math.sin(a) * d;
                const or = isGabe ? (ring === 0 ? 9.5 : 7) : 6.2;

                ctx.fillStyle = '#f97316';
                ctx.beginPath();
                ctx.arc(ox, oy, or, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#fde047';
                ctx.beginPath();
                ctx.arc(ox, oy, or * 0.48, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = '#450a0a';
                ctx.lineWidth = 1.4;
                ctx.beginPath();
                ctx.arc(ox, oy, or, 0, Math.PI * 2);
                ctx.stroke();
            }

            // Fiery magma body
            ctx.beginPath();
            ctx.arc(0, 0, r, 0, Math.PI * 2);
            ctx.fillStyle = col;
            ctx.fill();
            ctx.strokeStyle = '#290d07';
            ctx.lineWidth = isGabe ? 3.8 : 2.6;
            ctx.stroke();

            // Dark volcanic obsidian crust plates
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = isGabe ? 3 : 2;
            ctx.beginPath();
            ctx.arc(0, 0, r * 0.72, 0.4, 2.3);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(0, 0, r * 0.72, 3.6, 5.4);
            ctx.stroke();

            if (isGabe) {
                // Volcanic jagged crown spikes
                ctx.fillStyle = '#1c1917';
                ctx.strokeStyle = '#f97316';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(-24, -r + 6);
                ctx.lineTo(-16, -r - 20);
                ctx.lineTo(-4, -r - 4);
                ctx.lineTo(0, -r - 26);
                ctx.lineTo(4, -r - 4);
                ctx.lineTo(16, -r - 20);
                ctx.lineTo(24, -r + 6);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
            }

            drawFacingEyes(ctx, angle, r * 0.36, r * 0.3, r * 0.16, '#fef08a', '#ffffff');
        } else if (type === 'yeti' || type === 'boss_snow') {
            // Tundra Yeti & Timothy, Leader of the Yetis!
            const isTim = type === 'boss_snow';
            const walkB = Math.sin(time * 4.5 + phase) * 3;
            ctx.save();
            ctx.translate(0, walkB);

            // Broad furry yeti shoulder puffs
            const perpX = -Math.sin(angle);
            const perpY = Math.cos(angle);
            for (let s = -1; s <= 1; s += 2) {
                ctx.beginPath();
                ctx.arc(perpX * s * r * 0.78, perpY * s * r * 0.78, r * 0.42, 0, Math.PI * 2);
                ctx.fillStyle = '#e2e8f0';
                ctx.fill();
                ctx.strokeStyle = '#334155';
                ctx.lineWidth = 2;
                ctx.stroke();
            }

            // Main body circle
            ctx.beginPath();
            ctx.arc(0, 0, r, 0, Math.PI * 2);
            ctx.fillStyle = col;
            ctx.fill();
            ctx.strokeStyle = '#1e3a5f';
            ctx.lineWidth = isTim ? 3.5 : 2.6;
            ctx.stroke();

            // Icy curved horns (bigger & crystalline on Timothy!)
            ctx.fillStyle = isTim ? '#38bdf8' : '#7dd3fc';
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 2;
            for (let s = -1; s <= 1; s += 2) {
                ctx.beginPath();
                ctx.moveTo(s * r * 0.45, -r * 0.62);
                ctx.lineTo(s * r * (isTim ? 1.12 : 0.92), -r * (isTim ? 1.22 : 1.02));
                ctx.lineTo(s * r * 0.18, -r * 0.85);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
            }

            // Ice crown gem on Timothy
            if (isTim) {
                drawStar(ctx, 0, -r * 0.72, 12, 5, 4, '#e0f2fe', '#0284c7');
            }

            drawFacingEyes(ctx, angle, r * 0.36, r * 0.28, r * 0.14, '#0284c7', '#e0f2fe');
            ctx.restore();
        } else if (type === 'boss_elf') {
            // Sylvara, Guardian of the Heart — Glowing emerald Tree Guardian with orbiting leaves!
            const wAng = e.weaponAngle != null ? e.weaponAngle : angle;
            if (GD && GD.WEAPONS && GD.WEAPONS.elder_halberd) {
                drawWeaponGraphic(ctx, Math.cos(wAng) * r * 0.85, Math.sin(wAng) * r * 0.85, wAng, 132, GD.WEAPONS.elder_halberd, false, '#34d399');
            }

            // Orbiting glowing emerald leaves
            for (let i = 0; i < 8; i++) {
                const a = time * 1.9 + (i / 8) * Math.PI * 2;
                const lx = Math.cos(a) * (r + 22);
                const ly = Math.sin(a) * (r + 22);
                ctx.save();
                ctx.translate(lx, ly);
                ctx.rotate(a + Math.PI * 0.5);
                ctx.beginPath();
                ctx.ellipse(0, 0, 9, 4.5, 0, 0, Math.PI * 2);
                ctx.fillStyle = i % 2 === 0 ? '#34d399' : '#a7f3d0';
                ctx.fill();
                ctx.strokeStyle = '#064e3b';
                ctx.lineWidth = 1.2;
                ctx.stroke();
                ctx.restore();
            }

            // Bark-armored ancient guardian body
            ctx.beginPath();
            ctx.arc(0, 0, r, 0, Math.PI * 2);
            ctx.fillStyle = col;
            ctx.fill();
            ctx.strokeStyle = '#064e3b';
            ctx.lineWidth = 3.5;
            ctx.stroke();

            // Glowing emerald spirit trim
            ctx.beginPath();
            ctx.arc(0, 0, r - 6, 0, Math.PI * 2);
            ctx.strokeStyle = '#34d399';
            ctx.lineWidth = 3.5;
            ctx.stroke();

            // Leafy antler crest
            ctx.strokeStyle = '#4ade80';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.moveTo(-16, -r + 6); ctx.lineTo(-28, -r - 18); ctx.lineTo(-16, -r - 24);
            ctx.moveTo(16, -r + 6);  ctx.lineTo(28, -r - 18);  ctx.lineTo(16, -r - 24);
            ctx.stroke();

            drawFacingEyes(ctx, angle, r * 0.36, r * 0.28, r * 0.15, '#6ee7b7', '#ffffff');
        } else if (type === 'elf_archer') {
            // Elven Archer with curved wooden bow!
            ctx.save();
            ctx.rotate(angle);
            // Drawn bow in front
            ctx.strokeStyle = '#854d0e';
            ctx.lineWidth = 3.5;
            ctx.beginPath();
            ctx.arc(r * 0.55, 0, r * 0.95, -1.05, 1.05);
            ctx.stroke();
            // Bowstring
            ctx.strokeStyle = '#e2e8f0';
            ctx.lineWidth = 1.3;
            ctx.beginPath();
            ctx.moveTo(r * 0.55 + Math.cos(-1.05) * r * 0.95, Math.sin(-1.05) * r * 0.95);
            ctx.lineTo(r * 0.55, 0);
            ctx.lineTo(r * 0.55 + Math.cos(1.05) * r * 0.95, Math.sin(1.05) * r * 0.95);
            ctx.stroke();
            // Nocked glowing emerald arrow
            ctx.strokeStyle = '#34d399';
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.moveTo(r * 0.55, 0);
            ctx.lineTo(r * 1.75, 0);
            ctx.stroke();
            ctx.restore();

            // Pointed elven ears
            drawPointedEars(ctx, angle, r, '#86efac');

            ctx.beginPath();
            ctx.arc(0, 0, r, 0, Math.PI * 2);
            ctx.fillStyle = col;
            ctx.fill();
            ctx.strokeStyle = '#064e3b';
            ctx.lineWidth = 2.2;
            ctx.stroke();

            drawFacingEyes(ctx, angle, r * 0.36, r * 0.28, r * 0.14, '#fef08a', '#ffffff');
        } else {
            // Goblins, Orcs, Goblin Brute, Charlie (boss_desert), Elven Bladewarden, Obsidian Troll!
            const wAng = e.weaponAngle != null ? e.weaponAngle : angle;
            const wId = e.weapon || def.weapon;
            if (wId && GD && GD.WEAPONS && GD.WEAPONS[wId]) {
                const wDef = GD.WEAPONS[wId];
                const wLen = isBoss ? (wDef.reach || 110) : Math.min(wDef.reach || 64, r * 3.1);
                drawWeaponGraphic(ctx, Math.cos(wAng) * r * 0.85, Math.sin(wAng) * r * 0.85, wAng, wLen, wDef, false, isBoss ? '#fbbf24' : null);
            }

            // Pointed ears for goblins, Charlie, elf_warrior
            if (type === 'goblin' || type === 'ally_goblin' || type === 'goblin_brute' || type === 'boss_desert' || type === 'elf_warrior') {
                drawPointedEars(ctx, angle, r, col);
            }

            // Main body circle
            ctx.beginPath();
            ctx.arc(0, 0, r, 0, Math.PI * 2);
            ctx.fillStyle = col;
            ctx.fill();
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = isBoss ? 3.5 : 2.4;
            ctx.stroke();

            // Armor / accent rim for Orcs, Brutes, Bladewardens, Trolls, Charlie
            if (type !== 'goblin' && type !== 'ally_goblin') {
                ctx.beginPath();
                ctx.arc(0, 0, r - 4, 0, Math.PI * 2);
                ctx.strokeStyle = acc;
                ctx.lineWidth = isBoss ? 4.5 : 3;
                ctx.stroke();
            }

            // Tusks for Orcs & Trolls
            if (type === 'orc' || type === 'troll' || type === 'goblin_brute') {
                ctx.save();
                ctx.rotate(angle);
                ctx.fillStyle = '#f8fafc';
                ctx.beginPath();
                ctx.moveTo(r * 0.65, -7); ctx.lineTo(r * 1.05, -4); ctx.lineTo(r * 0.65, -2);
                ctx.moveTo(r * 0.65, 7);  ctx.lineTo(r * 1.05, 4);  ctx.lineTo(r * 0.65, 2);
                ctx.fill();
                ctx.restore();
            }

            // Charlie's iconic golden crown!
            if (type === 'boss_desert') {
                drawGoldCrown(ctx, 0, -r - 2, r * 0.62);
            }

            const eyeCol = (type === 'troll') ? '#f97316' : (type === 'elf_warrior' ? '#a7f3d0' : '#0f172a');
            drawFacingEyes(ctx, angle, r * 0.38, r * 0.28, r * 0.14, eyeCol, '#fef08a');
        }

        // Status Effects Visuals (Chilled, Burning, Stunned)
        if (e.slowTimer > 0 || e.chilled) {
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(0, 0, r + 4, 0, Math.PI * 2);
            ctx.stroke();
        }
        if (e.burnTimer > 0 || e.burning) {
            for (let i = 0; i < 3; i++) {
                const ph = (time * 3.5 + i * 0.33) % 1;
                const fx = Math.sin(time * 7 + i * 2) * r * 0.65;
                const fy = -ph * r * 1.3;
                ctx.fillStyle = ph < 0.5 ? '#fde047' : '#f97316';
                ctx.fillRect(fx - 3, fy - 3, 6, 6);
            }
        }
        if (e.stunTimer > 0) {
            for (let i = 0; i < 3; i++) {
                const a = time * 5 + (i / 3) * Math.PI * 2;
                drawStar(ctx, Math.cos(a) * r * 0.6, -r - 8 + Math.sin(a) * 4, 5, 2.2, 4, '#facc15', '#854d0e');
            }
        }

        // Juicy bright white hit flash overlay!
        if (hitFlash > 0) {
            ctx.save();
            ctx.globalAlpha = Math.min(0.85, hitFlash * 0.9);
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(0, 0, r + 2, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        ctx.restore();

        // Overhead Enemy Name & HP Bar
        const hp = e.hp != null ? e.hp : 1;
        const maxHp = e.maxHp || def.hp || 1;
        if (isBoss) {
            ctx.save();
            ctx.font = '800 13px Inter, Segoe UI, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'bottom';
            ctx.lineWidth = 4;
            ctx.strokeStyle = 'rgba(15, 23, 42, 0.92)';
            const bName = e.name || def.name || 'Dungeon Boss';
            ctx.strokeText(bName, e.x, e.y - r - 24);
            ctx.fillStyle = '#fde047';
            ctx.fillText(bName, e.x, e.y - r - 24);
            drawMiniBar(ctx, e.x, e.y - r - 20, Math.max(96, r * 2.1), 8.5, hp / maxHp, '#ef4444');
            ctx.restore();
        } else if (hp < maxHp - 0.5 || isAlly) {
            drawMiniBar(ctx, e.x, e.y - r - 12, Math.max(36, r * 1.8), 5.5, hp / maxHp, isAlly ? '#4ade80' : '#ef4444');
        }
    }

    function drawFacingEyes(ctx, angle, fwdDist, sideDist, eyeR, fill, glint) {
        const fx = Math.cos(angle);
        const fy = Math.sin(angle);
        const px = -fy;
        const py = fx;
        const er = Math.max(2.2, eyeR);
        for (let s = -1; s <= 1; s += 2) {
            const ex = fx * fwdDist + px * s * sideDist;
            const ey = fy * fwdDist + py * s * sideDist;
            ctx.fillStyle = fill;
            ctx.beginPath();
            ctx.arc(ex, ey, er, 0, Math.PI * 2);
            ctx.fill();
            if (glint) {
                ctx.fillStyle = glint;
                ctx.beginPath();
                ctx.arc(ex - er * 0.25, ey - er * 0.25, er * 0.36, 0, Math.PI * 2);
                ctx.fill();
            }
        }
    }

    function drawPointedEars(ctx, angle, r, color) {
        ctx.save();
        ctx.rotate(angle);
        ctx.fillStyle = color;
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.8;
        for (let s = -1; s <= 1; s += 2) {
            ctx.beginPath();
            ctx.moveTo(-4, s * (r - 2));
            ctx.lineTo(-10, s * (r + 10));
            ctx.lineTo(5, s * (r - 3));
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
        }
        ctx.restore();
    }

    function drawGoldCrown(ctx, x, y, width) {
        const hw = width * 0.5;
        const h = width * 0.52;
        ctx.save();
        ctx.translate(x, y);
        ctx.beginPath();
        ctx.moveTo(-hw, 0);
        ctx.lineTo(-hw * 1.08, -h);
        ctx.lineTo(-hw * 0.38, -h * 0.42);
        ctx.lineTo(0, -h * 1.18);
        ctx.lineTo(hw * 0.38, -h * 0.42);
        ctx.lineTo(hw * 1.08, -h);
        ctx.lineTo(hw, 0);
        ctx.closePath();
        ctx.fillStyle = '#fbbf24';
        ctx.fill();
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 2;
        ctx.stroke();
        // Ruby center gem
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(0, -h * 0.3, Math.max(2.5, width * 0.09), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    // =========================================================================
    // 10. PROJECTILES, GROUND LOOT DROPS, PARTICLES, LIGHTNING & DAMAGE TEXT
    // =========================================================================

    function drawProjectile(ctx, proj, time) {
        const GD = getGD();
        const type = proj.spellId || proj.type || 'mana_pellet';
        const spellDef = (GD && GD.SPELLS && GD.SPELLS[type]) || null;
        const r = proj.size || proj.r || (spellDef && spellDef.size) || 9;
        const col = proj.color || (spellDef && spellDef.color) || '#60a5fa';
        const sec = proj.secondaryColor || (spellDef && spellDef.secondaryColor) || '#ffffff';
        const ang = proj.angle != null ? proj.angle : Math.atan2(proj.vy || 0, proj.vx || 1);

        ctx.save();
        ctx.translate(proj.x, proj.y);

        if (type === 'hollow_purple') {
            // Massive Hollow Purple imaginary mass sphere!
            const pulse = 1 + 0.08 * Math.sin(time * 16);
            drawSoftGlow(ctx, 0, 0, r * 1.55 * pulse, '#9333ea', 0.55);

            // Opposing red & blue orbiting rings
            ctx.save();
            ctx.rotate(time * 5);
            ctx.strokeStyle = '#ef4444';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.arc(0, 0, r * 1.12, 0, Math.PI * 1.2);
            ctx.stroke();
            ctx.strokeStyle = '#3b82f6';
            ctx.beginPath();
            ctx.arc(0, 0, r * 1.12, Math.PI, Math.PI * 2.2);
            ctx.stroke();
            ctx.restore();

            ctx.beginPath();
            ctx.arc(0, 0, r * pulse, 0, Math.PI * 2);
            ctx.fillStyle = '#9333ea';
            ctx.fill();
            ctx.beginPath();
            ctx.arc(0, 0, r * 0.68, 0, Math.PI * 2);
            ctx.fillStyle = '#e879f9';
            ctx.fill();
            ctx.beginPath();
            ctx.arc(0, 0, r * 0.36, 0, Math.PI * 2);
            ctx.fillStyle = '#ffffff';
            ctx.fill();
        } else if (type === 'blue_vortex') {
            // Swirling azure singularity!
            drawSoftGlow(ctx, 0, 0, r * 1.7, '#2563eb', 0.45);
            ctx.save();
            ctx.rotate(-time * 7);
            ctx.strokeStyle = '#60a5fa';
            ctx.lineWidth = 4;
            for (let i = 0; i < 4; i++) {
                const a = (i / 4) * Math.PI * 2;
                ctx.beginPath();
                ctx.arc(0, 0, r * 1.05, a, a + 1.0);
                ctx.stroke();
            }
            ctx.restore();
            ctx.beginPath();
            ctx.arc(0, 0, r * 0.68, 0, Math.PI * 2);
            ctx.fillStyle = '#1d4ed8';
            ctx.fill();
            ctx.beginPath();
            ctx.arc(0, 0, r * 0.35, 0, Math.PI * 2);
            ctx.fillStyle = '#dbeafe';
            ctx.fill();
        } else if (type === 'red_orb') {
            // Crimson Orb: Red
            const pulse = 1 + 0.1 * Math.sin(time * 18);
            drawSoftGlow(ctx, 0, 0, r * 1.65 * pulse, '#dc2626', 0.52);
            ctx.beginPath();
            ctx.arc(0, 0, r * pulse, 0, Math.PI * 2);
            ctx.fillStyle = '#dc2626';
            ctx.fill();
            ctx.strokeStyle = '#fca5a5';
            ctx.lineWidth = 3;
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(0, 0, r * 0.46, 0, Math.PI * 2);
            ctx.fillStyle = '#ffffff';
            ctx.fill();
        } else if (type === 'fireball' || type === 'magma_ball' || type === 'magma_orb' || type === 'minigun_2' || type === 'minigun_3') {
            ctx.rotate(ang);
            drawSoftGlow(ctx, 0, 0, r * 1.45, '#f97316', 0.42);
            // Flame tail triangles
            ctx.beginPath();
            ctx.moveTo(0, -r * 0.78);
            ctx.lineTo(-r * 1.9, 0);
            ctx.lineTo(0, r * 0.78);
            ctx.closePath();
            ctx.fillStyle = '#ef4444';
            ctx.fill();

            ctx.beginPath();
            ctx.arc(0, 0, r, 0, Math.PI * 2);
            ctx.fillStyle = '#f97316';
            ctx.fill();
            ctx.beginPath();
            ctx.arc(r * 0.15, 0, r * 0.56, 0, Math.PI * 2);
            ctx.fillStyle = '#fde047';
            ctx.fill();
        } else if (type === 'frost_bolt') {
            ctx.rotate(ang);
            drawSoftGlow(ctx, 0, 0, r * 1.4, '#38bdf8', 0.36);
            ctx.beginPath();
            ctx.moveTo(r * 1.6, 0);
            ctx.lineTo(-r * 0.4, -r * 0.75);
            ctx.lineTo(-r * 1.3, 0);
            ctx.lineTo(-r * 0.4, r * 0.75);
            ctx.closePath();
            ctx.fillStyle = '#38bdf8';
            ctx.fill();
            ctx.strokeStyle = '#e0f2fe';
            ctx.lineWidth = 1.6;
            ctx.stroke();
        } else if (type === 'snowball' || type === 'ice_snowball') {
            ctx.beginPath();
            ctx.arc(0, 0, r, 0, Math.PI * 2);
            ctx.fillStyle = '#f8fafc';
            ctx.fill();
            ctx.strokeStyle = '#7dd3fc';
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(-r * 0.28, -r * 0.28, r * 0.32, 0, Math.PI * 2);
            ctx.fill();
        } else if (type === 'emerald_arrow') {
            ctx.rotate(ang);
            ctx.strokeStyle = '#854d0e';
            ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.moveTo(-14, 0);
            ctx.lineTo(10, 0);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(15, 0);
            ctx.lineTo(5, -5.5);
            ctx.lineTo(5, 5.5);
            ctx.closePath();
            ctx.fillStyle = '#34d399';
            ctx.fill();
            // Fletching
            ctx.strokeStyle = '#bbf7d0';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(-10, 0); ctx.lineTo(-15, -4);
            ctx.moveTo(-10, 0); ctx.lineTo(-15, 4);
            ctx.stroke();
        } else if (type === 'goblin_dagger') {
            ctx.rotate(time * 16 + (proj.id ? String(proj.id).length : 0));
            ctx.fillStyle = '#cbd5e1';
            ctx.beginPath();
            ctx.moveTo(12, 0);
            ctx.lineTo(-4, -4);
            ctx.lineTo(-4, 4);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 1.4;
            ctx.stroke();
            ctx.fillStyle = '#78350f';
            ctx.fillRect(-10, -2, 6, 4);
        } else {
            // Mana Pellet, Mana Bullet, Minigun I, Emerald Wisp, generic arcane bolts
            ctx.rotate(ang);
            drawSoftGlow(ctx, 0, 0, r * 1.45, col, 0.38);
            const elongated = type === 'mana_bullet' || type === 'minigun_1';
            ctx.beginPath();
            ctx.ellipse(0, 0, elongated ? r * 1.5 : r, elongated ? r * 0.72 : r, 0, 0, Math.PI * 2);
            ctx.fillStyle = col;
            ctx.fill();
            ctx.beginPath();
            ctx.ellipse(r * 0.15, 0, elongated ? r * 0.85 : r * 0.5, elongated ? r * 0.35 : r * 0.5, 0, 0, Math.PI * 2);
            ctx.fillStyle = sec;
            ctx.fill();
        }

        ctx.restore();
    }

    function drawLootDrop(ctx, drop, time) {
        const GD = getGD();
        const phase = drop.bobPhase != null ? drop.bobPhase : ((drop.x + drop.y) * 0.05);
        const bob = Math.sin(time * 3.8 + phase) * 4;

        let name = drop.name || '';
        let color = drop.color || '#fbbf24';
        let shape = 'orb';

        if (drop.gold || drop.itemType === 'gold') {
            name = (drop.gold || drop.qty || 1) + 'g';
            color = '#facc15';
            shape = 'coin';
        } else if (GD && drop.itemId) {
            const def = GD.getItemDef(drop.itemType || 'material', drop.itemId) ||
                GD.MATERIALS[drop.itemId] ||
                GD.RUNES[drop.itemId] ||
                GD.CONSUMABLES[drop.itemId];
            if (def) {
                name = name || def.name;
                color = drop.color || def.color || color;
                shape = def.iconShape || (drop.itemType === 'rune' ? 'rune' : 'orb');
            }
        }
        if (drop.qty && drop.qty > 1 && drop.itemType !== 'gold' && !drop.gold) {
            name = name + ' x' + drop.qty;
        }

        ctx.save();
        ctx.translate(drop.x, drop.y);

        // Ground shadow & soft loot beam halo
        ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
        ctx.beginPath();
        ctx.ellipse(0, 10, 11, 4.5, 0, 0, Math.PI * 2);
        ctx.fill();
        drawSoftGlow(ctx, 0, bob, 18, color, 0.38);

        ctx.translate(0, bob);

        // Geometric item icon
        if (shape === 'log') {
            fillRoundRect(ctx, -9, -5, 18, 10, 3, color);
            strokeRoundRect(ctx, -9, -5, 18, 10, 3, '#29170b', 1.6);
            ctx.fillStyle = '#e6c595';
            ctx.beginPath();
            ctx.arc(7, 0, 4, 0, Math.PI * 2);
            ctx.fill();
        } else if (shape === 'crystal' || shape === 'shard' || shape === 'rune') {
            ctx.beginPath();
            ctx.moveTo(0, -10);
            ctx.lineTo(7, 0);
            ctx.lineTo(0, 10);
            ctx.lineTo(-7, 0);
            ctx.closePath();
            ctx.fillStyle = color;
            ctx.fill();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 1.5;
            ctx.stroke();
        } else if (shape === 'ingot' || shape === 'ore') {
            ctx.beginPath();
            ctx.moveTo(-9, 5);
            ctx.lineTo(-6, -6);
            ctx.lineTo(6, -6);
            ctx.lineTo(9, 5);
            ctx.closePath();
            ctx.fillStyle = color;
            ctx.fill();
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 1.6;
            ctx.stroke();
            ctx.fillStyle = 'rgba(255,255,255,0.45)';
            ctx.fillRect(-4, -4, 6, 3);
        } else if (shape === 'crown') {
            drawGoldCrown(ctx, 0, 5, 16);
        } else if (shape === 'coin') {
            ctx.beginPath();
            ctx.arc(0, 0, 7.5, 0, Math.PI * 2);
            ctx.fillStyle = '#facc15';
            ctx.fill();
            ctx.strokeStyle = '#854d0e';
            ctx.lineWidth = 1.6;
            ctx.stroke();
            ctx.fillStyle = '#fef9c3';
            ctx.fillRect(-1.5, -4, 3, 8);
        } else {
            ctx.beginPath();
            ctx.arc(0, 0, 8, 0, Math.PI * 2);
            ctx.fillStyle = color;
            ctx.fill();
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 1.6;
            ctx.stroke();
            ctx.fillStyle = 'rgba(255,255,255,0.5)';
            ctx.beginPath();
            ctx.arc(-2.5, -2.5, 2.4, 0, Math.PI * 2);
            ctx.fill();
        }

        // Crisp readable item label below loot
        if (name) {
            ctx.font = '700 10.5px Inter, Segoe UI, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'top';
            ctx.lineWidth = 3;
            ctx.strokeStyle = 'rgba(15, 23, 42, 0.9)';
            ctx.strokeText(name, 0, 12 - bob);
            ctx.fillStyle = '#f8fafc';
            ctx.fillText(name, 0, 12 - bob);
        }

        ctx.restore();
    }

    function drawParticlesAndEffects(ctx, state, viewMinX, viewMaxX, viewMinY, viewMaxY) {
        if (!state) return;

        // 1. Expanding shockwave rings (state.shockwaves / state.rings / state.effects)
        const ringLists = [state.shockwaves, state.rings, state.effects];
        for (let rli = 0; rli < ringLists.length; rli++) {
            const list = ringLists[rli];
            if (!Array.isArray(list)) continue;
            for (let i = 0; i < list.length; i++) {
                const ef = list[i];
                if (!ef) continue;
                const life = ef.life != null ? ef.life : 0.3;
                const maxLife = ef.maxLife || 0.5;
                const prog = clamp(1 - life / maxLife, 0, 1);

                if (ef.type === 'lightning' || ef.points) {
                    drawLightningArc(ctx, ef, clamp(life / maxLife, 0, 1));
                    continue;
                }

                const maxR = ef.maxRadius || ef.radius || ef.size || 120;
                const curR = ef.r != null ? ef.r : lerp(ef.startRadius || 12, maxR, prog);
                if (ef.x + curR < viewMinX || ef.x - curR > viewMaxX || ef.y + curR < viewMinY || ef.y - curR > viewMaxY) {
                    continue;
                }

                const alpha = clamp(1 - prog, 0, 1);
                ctx.save();
                ctx.globalAlpha = alpha * 0.25;
                ctx.fillStyle = ef.color || '#38bdf8';
                ctx.beginPath();
                ctx.arc(ef.x, ef.y, curR, 0, Math.PI * 2);
                ctx.fill();

                ctx.globalAlpha = alpha * 0.88;
                ctx.strokeStyle = ef.color || '#38bdf8';
                ctx.lineWidth = Math.max(2, (ef.lineWidth || 6) * (1 - prog * 0.65));
                ctx.beginPath();
                ctx.arc(ef.x, ef.y, curR, 0, Math.PI * 2);
                ctx.stroke();
                ctx.restore();
            }
        }

        // 2. Chain Lightning Polylines (state.lightnings)
        if (Array.isArray(state.lightnings)) {
            for (let i = 0; i < state.lightnings.length; i++) {
                const bolt = state.lightnings[i];
                if (!bolt) continue;
                const alpha = bolt.maxLife ? clamp((bolt.life || 0) / bolt.maxLife, 0, 1) : 0.9;
                drawLightningArc(ctx, bolt, alpha);
            }
        }

        // 3. Geometric Particles (squares, circles, rings, sparks, lines)
        const particles = state.particles;
        if (Array.isArray(particles)) {
            for (let i = 0; i < particles.length; i++) {
                const pt = particles[i];
                if (!pt) continue;
                if (pt.x < viewMinX - 80 || pt.x > viewMaxX + 80 || pt.y < viewMinY - 80 || pt.y > viewMaxY + 80) {
                    continue;
                }

                const lifeRatio = pt.maxLife ? clamp((pt.life || 0) / pt.maxLife, 0, 1) : (pt.alpha != null ? pt.alpha : 1);
                if (lifeRatio <= 0.01) continue;

                const sz = pt.size || pt.r || 5;
                const shape = pt.shape || 'square';

                ctx.save();
                ctx.globalAlpha = (pt.alpha != null ? pt.alpha : 1) * lifeRatio;

                if (shape === 'ring') {
                    const maxR = pt.maxRadius || sz * 6;
                    const rr = lerp(sz, maxR, 1 - lifeRatio);
                    ctx.strokeStyle = pt.color || '#ffffff';
                    ctx.lineWidth = Math.max(1.5, 4 * lifeRatio);
                    ctx.beginPath();
                    ctx.arc(pt.x, pt.y, rr, 0, Math.PI * 2);
                    ctx.stroke();
                } else if (shape === 'line' && pt.x2 != null && pt.y2 != null) {
                    ctx.strokeStyle = pt.color || '#fde047';
                    ctx.lineWidth = Math.max(1.5, sz);
                    ctx.beginPath();
                    ctx.moveTo(pt.x, pt.y);
                    ctx.lineTo(pt.x2, pt.y2);
                    ctx.stroke();
                } else if (shape === 'circle') {
                    ctx.fillStyle = pt.color || '#ffffff';
                    ctx.beginPath();
                    ctx.arc(pt.x, pt.y, sz * (0.45 + 0.55 * lifeRatio), 0, Math.PI * 2);
                    ctx.fill();
                } else {
                    ctx.translate(pt.x, pt.y);
                    if (pt.rotation) ctx.rotate(pt.rotation);
                    const s2 = sz * (0.45 + 0.55 * lifeRatio);
                    ctx.fillStyle = pt.color || '#ffffff';
                    ctx.fillRect(-s2 * 0.5, -s2 * 0.5, s2, s2);
                }

                ctx.restore();
            }
        }
    }

    function drawLightningArc(ctx, bolt, alpha) {
        const pts = bolt.points;
        if (!Array.isArray(pts) || pts.length < 2) {
            if (bolt.x1 != null && bolt.x2 != null) {
                // Synthesize jagged lightning polyline between (x1,y1) and (x2,y2)
                const segs = 5;
                ctx.save();
                ctx.globalAlpha = alpha;
                ctx.beginPath();
                ctx.moveTo(bolt.x1, bolt.y1);
                for (let s = 1; s < segs; s++) {
                    const f = s / segs;
                    const jx = (hash2D(s * 17, Math.floor(bolt.x1)) - 0.5) * 26;
                    const jy = (hash2D(s * 31, Math.floor(bolt.y2)) - 0.5) * 26;
                    ctx.lineTo(lerp(bolt.x1, bolt.x2, f) + jx, lerp(bolt.y1, bolt.y2, f) + jy);
                }
                ctx.lineTo(bolt.x2, bolt.y2);
                ctx.strokeStyle = bolt.color || '#facc15';
                ctx.lineWidth = (bolt.width || 5);
                ctx.stroke();
                ctx.strokeStyle = '#ffffff';
                ctx.lineWidth = 2;
                ctx.stroke();
                ctx.restore();
            }
            return;
        }

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i++) {
            ctx.lineTo(pts[i].x, pts[i].y);
        }
        ctx.strokeStyle = bolt.color || '#facc15';
        ctx.lineWidth = bolt.width || 5.5;
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
    }

    function drawFloatingTexts(ctx, state, viewMinX, viewMaxX, viewMinY, viewMaxY) {
        if (!state) return;
        const lists = [state.floatingTexts, state.damageNumbers];
        for (let li = 0; li < lists.length; li++) {
            const arr = lists[li];
            if (!Array.isArray(arr)) continue;

            for (let i = 0; i < arr.length; i++) {
                const ft = arr[i];
                if (!ft || !ft.text) continue;
                if (ft.x < viewMinX - 80 || ft.x > viewMaxX + 80 || ft.y < viewMinY - 80 || ft.y > viewMaxY + 80) {
                    continue;
                }

                const maxLife = ft.maxLife || 0.9;
                const life = ft.life != null ? ft.life : maxLife * 0.5;
                const age = clamp(1 - life / maxLife, 0, 1);
                const alpha = age > 0.65 ? clamp(1 - (age - 0.65) / 0.35, 0, 1) : 1;

                // Juicy pop-in overshoot scale!
                let popScale = ft.scale || 1;
                if (age < 0.16) {
                    popScale *= lerp(0.55, 1.32, age / 0.16);
                } else if (age < 0.32) {
                    popScale *= lerp(1.32, 1.0, (age - 0.16) / 0.16);
                }

                const isCrit = Boolean(ft.crit || ft.isCrit);
                const fontSize = Math.round((ft.size || (isCrit ? 19 : 14)) * popScale);

                ctx.save();
                ctx.globalAlpha = alpha;
                ctx.font = (isCrit ? '900 ' : '800 ') + fontSize + 'px Inter, Segoe UI, sans-serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.lineWidth = isCrit ? 4.2 : 3.2;
                ctx.strokeStyle = 'rgba(15, 23, 42, 0.92)';
                const txt = String(ft.text);
                ctx.strokeText(txt, ft.x, ft.y);
                ctx.fillStyle = ft.color || (isCrit ? '#fbbf24' : '#ffffff');
                ctx.fillText(txt, ft.x, ft.y);
                ctx.restore();
            }
        }
    }

    // =========================================================================
    // 11. LIGHTWEIGHT AMBIENT BIOME / DUNGEON PARTICLES (CAMERA-WRAPPED)
    // =========================================================================

    function drawAmbientParticles(ctx, width, height, camera, zoneId, localPlayer, time) {
        let mode = zoneId;
        if (!mode || mode === 'overworld') {
            const GD = getGD();
            const px = localPlayer ? localPlayer.x : (camera.x || 0);
            const py = localPlayer ? localPlayer.y : (camera.y || 0);
            mode = (GD && GD.getBiomeAt) ? GD.getBiomeAt(px, py) : 'grasslands';
        }

        const camX = camera.x || 0;
        const camY = camera.y || 0;
        const count = mode === 'snow' ? 38 : (mode === 'magma' ? 34 : 26);

        ctx.save();
        for (let i = 0; i < count; i++) {
            const s = AMBIENT_SEEDS[i];
            let sx, sy;

            if (mode === 'snow') {
                // Drifting falling snow flecks
                sx = (((s.rx * width - camX * 0.6 + Math.sin(time * 1.2 + s.phase) * 28 + time * 18 * s.spd) % width) + width) % width;
                sy = (((s.ry * height - camY * 0.6 + time * 42 * s.spd) % height) + height) % height;
                ctx.globalAlpha = 0.62;
                ctx.fillStyle = '#ffffff';
                ctx.beginPath();
                ctx.arc(sx, sy, s.size * 0.65, 0, Math.PI * 2);
                ctx.fill();
            } else if (mode === 'desert') {
                // Horizontal drifting warm sand motes
                sx = (((s.rx * width - camX * 0.5 + time * 55 * s.spd) % width) + width) % width;
                sy = (((s.ry * height - camY * 0.5 + Math.sin(time * 1.6 + s.phase) * 14) % height) + height) % height;
                ctx.globalAlpha = 0.36;
                ctx.fillStyle = '#fde68a';
                ctx.fillRect(sx, sy, s.size * 1.4, s.size * 0.6);
            } else if (mode === 'elf') {
                // Glowing bobbing emerald forest fireflies
                sx = (((s.rx * width - camX * 0.65 + Math.sin(time * 0.9 + s.phase) * 34) % width) + width) % width;
                sy = (((s.ry * height - camY * 0.65 + Math.cos(time * 1.1 + s.phase) * 26) % height) + height) % height;
                const blink = 0.25 + 0.65 * (0.5 + 0.5 * Math.sin(time * 2.8 + s.phase * 2));
                ctx.globalAlpha = blink * 0.45;
                ctx.fillStyle = '#34d399';
                ctx.beginPath();
                ctx.arc(sx, sy, s.size * 1.6, 0, Math.PI * 2);
                ctx.fill();
                ctx.globalAlpha = blink;
                ctx.fillStyle = '#ecfdf5';
                ctx.fillRect(sx - 1.5, sy - 1.5, 3, 3);
            } else if (mode === 'magma') {
                // Rising glowing volcanic embers
                sx = (((s.rx * width - camX * 0.6 + Math.sin(time * 2.1 + s.phase) * 24) % width) + width) % width;
                sy = (((s.ry * height - camY * 0.6 - time * 46 * s.spd) % height) + height) % height;
                const glow = 0.45 + 0.5 * Math.sin(time * 5 + s.phase);
                ctx.globalAlpha = glow * 0.85;
                ctx.fillStyle = i % 2 === 0 ? '#f97316' : '#fde047';
                ctx.fillRect(sx, sy, s.size * 0.85, s.size * 0.85);
            } else {
                // Gentle sunlit floating petals / pollen in Town & Grasslands
                sx = (((s.rx * width - camX * 0.5 + time * 14 * s.spd + Math.sin(time + s.phase) * 18) % width) + width) % width;
                sy = (((s.ry * height - camY * 0.5 + time * 10 * s.spd) % height) + height) % height;
                ctx.globalAlpha = 0.34;
                ctx.fillStyle = mode === 'town' ? '#fef3c7' : '#dcfce7';
                ctx.beginPath();
                ctx.arc(sx, sy, s.size * 0.55, 0, Math.PI * 2);
                ctx.fill();
            }
        }
        ctx.restore();
    }

    // =========================================================================
    // 12. MAIN WORLD RENDER PIPELINE (Y-SORTED + BEHIND-PROP TRANSPARENCY)
    // =========================================================================

    function renderWorld(ctx, width, height, camera, state, world, localPlayer, profile, time) {
        const now = (time != null && isFinite(time)) ? time : (typeof performance !== 'undefined' ? performance.now() * 0.001 : Date.now() * 0.001);
        const dt = _lastTime > 0 ? clamp(now - _lastTime, 0.001, 0.05) : 0.016;
        _lastTime = now;
        _frameCounter++;

        // Periodic lightweight stale-entry cleanup so Maps never grow unbounded
        if (_frameCounter % 180 === 0) {
            _playerMeta.forEach(function (meta, key) {
                if (now - meta.lastSeen > 5) _playerMeta.delete(key);
            });
            if (_fadeAlpha.size > 160) _fadeAlpha.clear();
        }

        const cam = camera || { x: 0, y: 0, zoom: 1 };
        const zoom = cam.zoom || 1;
        const camX = (cam.x || 0) + (cam.shakeX || 0);
        const camY = (cam.y || 0) + (cam.shakeY || 0);

        const halfW = (width * 0.5) / zoom;
        const halfH = (height * 0.5) / zoom;
        const cullPad = 240;
        const viewMinX = camX - halfW - cullPad;
        const viewMaxX = camX + halfW + cullPad;
        const viewMinY = camY - halfH - cullPad;
        const viewMaxY = camY + halfH + cullPad;

        const isDungeon = Boolean(world && (world.rooms || (world.id && world.id !== 'overworld')));
        const zoneId = isDungeon ? (world.id || (state && state.zone) || 'desert') : 'overworld';

        // Clear screen safely
        ctx.save();
        ctx.fillStyle = (isDungeon && world.theme && world.theme.bgColor) || '#111827';
        ctx.fillRect(0, 0, width, height);

        // Apply world camera transform
        ctx.translate(width * 0.5, height * 0.5);
        if (zoom !== 1) ctx.scale(zoom, zoom);
        ctx.translate(-camX, -camY);

        // ---------------------------------------------------------------------
        // PASS 1: Terrain / Dungeon Ground, Roads, Walls & Ground Hazards
        // ---------------------------------------------------------------------
        if (isDungeon) {
            drawDungeonGroundAndWalls(ctx, world, state, viewMinX, viewMaxX, viewMinY, viewMaxY, now);
        } else {
            drawOverworldGround(ctx, world, viewMinX, viewMaxX, viewMinY, viewMaxY, now);
        }

        // ---------------------------------------------------------------------
        // PASS 2: Flat Ground-Hugging Props & Animated Portals
        // ---------------------------------------------------------------------
        const props = (world && world.props) || [];
        for (let i = 0; i < props.length; i++) {
            const p = props[i];
            if (!GROUND_PROP_TYPES.has(p.type)) continue;
            if (p.x < viewMinX || p.x > viewMaxX || p.y < viewMinY || p.y > viewMaxY) continue;
            drawGroundProp(ctx, p, now);
        }

        // Overworld Dungeon Portals or Dungeon Exit Portal
        if (!isDungeon && world && Array.isArray(world.portals)) {
            for (let i = 0; i < world.portals.length; i++) {
                const pt = world.portals[i];
                if (pt.x < viewMinX || pt.x > viewMaxX || pt.y < viewMinY || pt.y > viewMaxY) continue;
                drawSwirlingPortal(ctx, pt, localPlayer, now, false);
            }
        } else if (isDungeon && world && world.exitPortal) {
            const ep = world.exitPortal;
            if (ep.x >= viewMinX && ep.x <= viewMaxX && ep.y >= viewMinY && ep.y <= viewMaxY) {
                drawSwirlingPortal(ctx, ep, localPlayer, now, true);
            }
        }

        // ---------------------------------------------------------------------
        // PASS 3: Collect All Y-Sorted Renderables (Viewport Culled!)
        // ---------------------------------------------------------------------
        _renderQueue.length = 0;

        // 3a. Town Buildings & Signposts & NPCs (Overworld only)
        if (!isDungeon) {
            const buildings = (world && world.buildings) || [];
            for (let i = 0; i < buildings.length; i++) {
                const b = buildings[i];
                if (b.x + b.w < viewMinX || b.x > viewMaxX || b.y + b.h < viewMinY || b.y > viewMaxY) continue;
                const sortY = b.y + b.h;
                const occluded = isPlayerBehindBox(localPlayer, sortY, b.x - 10, b.x + b.w + 10, b.y - 10, b.y + b.h - 14);
                const alpha = getFadeAlpha('bld_' + b.id, occluded, dt);
                _renderQueue.push({ kind: 'building', sortY: sortY, data: b, alpha: alpha });
            }

            const signposts = (world && world.signposts) || [];
            for (let i = 0; i < signposts.length; i++) {
                const sg = signposts[i];
                if (sg.x < viewMinX || sg.x > viewMaxX || sg.y < viewMinY || sg.y > viewMaxY) continue;
                _renderQueue.push({ kind: 'signpost', sortY: sg.y, data: sg, alpha: 1 });
            }

            const GD = getGD();
            const npcs = (GD && GD.TOWN_NPCS) || [];
            for (let i = 0; i < npcs.length; i++) {
                const npc = npcs[i];
                if (npc.x < viewMinX || npc.x > viewMaxX || npc.y < viewMinY || npc.y > viewMaxY) continue;
                _renderQueue.push({ kind: 'npc', sortY: npc.y, data: npc, idx: i, alpha: 1 });
            }

            // 3b. Gatherable Resource Nodes (Trees & Ore Veins)
            const liveNodesRaw = state && (state.resourceNodes || state.nodes);
            const liveNodesMap = liveNodesRaw ? buildIdLookup(liveNodesRaw) : null;
            const baseNodes = (world && world.resourceNodes) || (Array.isArray(liveNodesRaw) ? liveNodesRaw : []);
            const GDNodes = GD && GD.RESOURCE_NODE_TYPES;

            for (let i = 0; i < baseNodes.length; i++) {
                const node = baseNodes[i];
                if (node.x < viewMinX || node.x > viewMaxX || node.y < viewMinY || node.y > viewMaxY) continue;
                const live = liveNodesMap ? getLookupEntry(liveNodesMap, node.id) : null;
                const depleted = Boolean(
                    (live && (live.depleted || (live.hp != null && live.hp <= 0))) ||
                    node.depleted ||
                    (node.hp != null && node.hp <= 0)
                );
                const def = GDNodes && GDNodes[node.type];
                const maxHp = (live && live.maxHp) || node.maxHp || (def && def.maxHp) || 100;
                const hp = (live && live.hp != null) ? live.hp : (node.hp != null ? node.hp : maxHp);
                const hitFlash = (live && live.hitFlash) || node.hitFlash || 0;
                const shakeTimer = (live && live.shakeTimer) || node.shakeTimer || hitFlash || 0;
                const isTree = node.kind === 'tree' || (def && def.kind === 'tree');

                let alpha = 1;
                if (isTree && !depleted) {
                    const occ = isPlayerBehindBox(localPlayer, node.y, node.x - 56, node.x + 56, node.y - 134, node.y - 4);
                    alpha = getFadeAlpha('node_' + node.id, occ, dt);
                } else if (!isTree && !depleted) {
                    const occ = isPlayerBehindBox(localPlayer, node.y, node.x - 28, node.x + 28, node.y - 42, node.y - 4);
                    alpha = getFadeAlpha('node_' + node.id, occ, dt);
                }

                _renderQueue.push({
                    kind: isTree ? 'tree_node' : 'ore_node',
                    sortY: node.y,
                    data: node,
                    depleted: depleted,
                    hpRatio: maxHp > 0 ? hp / maxHp : 1,
                    hitFlash: hitFlash,
                    shakeTimer: shakeTimer,
                    phase: (i * 1.13) % (Math.PI * 2),
                    alpha: alpha
                });
            }
        } else {
            // 3c. Dungeon Interior Pillars & Breakable Pots
            const walls = (world && world.walls) || [];
            for (let i = 0; i < walls.length; i++) {
                const w = walls[i];
                if (
                    w.style !== 'sandstone_pillar' &&
                    w.style !== 'ice_pillar' &&
                    w.style !== 'bark_pillar' &&
                    w.style !== 'obsidian_pillar'
                ) {
                    continue;
                }
                if (w.x + w.w < viewMinX || w.x > viewMaxX || w.y + w.h < viewMinY || w.y > viewMaxY) continue;
                const sortY = w.y + w.h;
                const occ = isPlayerBehindBox(localPlayer, sortY, w.x - 4, w.x + w.w + 4, w.y - 16, w.y + w.h - 10);
                const alpha = getFadeAlpha(zoneId + '_pil_' + i, occ, dt);
                _renderQueue.push({ kind: 'pillar', sortY: sortY, data: w, alpha: alpha });
            }

            // Breakable Dungeon Pots
            const livePots = state && state.pots;
            const livePotsIsArr = Array.isArray(livePots);
            const livePotsMap = livePots && !livePotsIsArr ? livePots : null;
            const potSource = livePotsIsArr ? livePots : ((world && world.pots) || []);

            for (let i = 0; i < potSource.length; i++) {
                const pot = potSource[i];
                if (!pot || pot.x == null || pot.y == null) continue;
                const live = livePotsMap ? getLookupEntry(livePotsMap, pot.id) : null;
                if (pot.broken || (pot.hp != null && pot.hp <= 0) || (live && (live.broken || (live.hp != null && live.hp <= 0)))) {
                    continue;
                }
                if (pot.x < viewMinX || pot.x > viewMaxX || pot.y < viewMinY || pot.y > viewMaxY) continue;
                _renderQueue.push({
                    kind: 'pot',
                    sortY: pot.y,
                    data: pot,
                    hitFlash: (live && live.hitFlash) || pot.hitFlash || 0,
                    alpha: 1
                });
            }
        }

        // 3d. Tall Decorative Props (trees, rocks, bushes, grass tufts, lanterns, crystals, emerald heart tree!)
        for (let i = 0; i < props.length; i++) {
            const p = props[i];
            if (GROUND_PROP_TYPES.has(p.type)) continue;
            if (p.x < viewMinX || p.x > viewMaxX || p.y < viewMinY || p.y > viewMaxY) continue;

            const s = p.scale || 1;
            let occW = 24 * s;
            let occH = 34 * s;
            if (p.type === 'town_tree') {
                occW = 56 * s;
                occH = 132 * s;
            } else if (p.type === 'emerald_heart_tree') {
                occW = 78;
                occH = 152;
            } else if (p.type === 'cactus' || p.type === 'town_lantern' || p.type === 'desert_torch') {
                occW = 20 * s;
                occH = 48 * s;
            } else if (p.type === 'bush' || p.type === 'dry_bush' || p.type === 'boulder' || p.type === 'sand_boulder' || p.type === 'frozen_boulder' || p.type === 'moss_rock' || p.type === 'basalt_rock') {
                occW = 24 * s;
                occH = 32 * s;
            } else if (p.type === 'grass_tuft' || p.type === 'fern') {
                occW = 16 * s;
                occH = 26 * s;
            }

            const occ = isPlayerBehindBox(localPlayer, p.y, p.x - occW, p.x + occW, p.y - occH, p.y - 2);
            const alpha = getFadeAlpha(zoneId + '_prop_' + i, occ, dt);
            _renderQueue.push({ kind: 'prop', sortY: p.y, data: p, alpha: alpha });
        }

        // 3e. Ground Loot Drops
        const drops = state && (state.drops || state.loot);
        forEachEntry(drops, function (drop) {
            if (drop.x < viewMinX || drop.x > viewMaxX || drop.y < viewMinY || drop.y > viewMaxY) return;
            _renderQueue.push({ kind: 'drop', sortY: drop.y, data: drop, alpha: 1 });
        });

        // 3f. Enemies, Summons & Bosses
        const enemies = state && state.enemies;
        forEachEntry(enemies, function (en) {
            if (en.dead || en.alive === false || (en.hp != null && en.hp <= 0)) return;
            if (en.zone && state.zone && en.zone !== state.zone) return;
            if (en.x < viewMinX || en.x > viewMaxX || en.y < viewMinY || en.y > viewMaxY) return;
            _renderQueue.push({ kind: 'enemy', sortY: en.y, data: en, alpha: 1 });
        });

        // 3g. Players (Local + Teammates)
        let localAdded = false;
        const localId = localPlayer && localPlayer.id != null ? String(localPlayer.id) : null;
        const players = state && state.players;
        forEachEntry(players, function (pl) {
            if (pl.dead || pl.alive === false) return;
            if (pl.zone && state.zone && pl.zone !== state.zone) return;
            const isLoc = Boolean(
                localPlayer && (pl === localPlayer || (localId !== null && String(pl.id) === localId))
            );
            const target = isLoc ? localPlayer : pl;
            if (isLoc) localAdded = true;
            if (target.x < viewMinX || target.x > viewMaxX || target.y < viewMinY || target.y > viewMaxY) return;
            _renderQueue.push({ kind: 'player', sortY: target.y, data: target, isLocal: isLoc, alpha: 1 });
        });
        if (localPlayer && !localAdded && !localPlayer.dead && localPlayer.alive !== false) {
            _renderQueue.push({ kind: 'player', sortY: localPlayer.y, data: localPlayer, isLocal: true, alpha: 1 });
        }

        // Sort strictly by ground base `sortY`
        _renderQueue.sort(function (a, b) {
            return a.sortY - b.sortY;
        });

        // Render sorted queue with smooth behind-prop transparency
        const dungeonTheme = (world && world.theme) || {};
        for (let i = 0; i < _renderQueue.length; i++) {
            const item = _renderQueue[i];
            const needsAlpha = item.alpha < 0.995;
            if (needsAlpha) {
                ctx.save();
                ctx.globalAlpha *= item.alpha;
            }

            switch (item.kind) {
                case 'building':
                    drawTownBuilding(ctx, item.data, now);
                    break;
                case 'signpost':
                    drawSignpost(ctx, item.data);
                    break;
                case 'npc':
                    drawTownNpc(ctx, item.data, item.idx, localPlayer, now);
                    break;
                case 'tree_node': {
                    const shk = item.shakeTimer > 0 ? Math.sin(item.shakeTimer * 52) * 5.5 * Math.min(1, item.shakeTimer * 4) : 0;
                    drawBlockyTree(ctx, item.data.x, item.data.y, item.data.type, 1.0, item.phase, now, shk, item.hitFlash, item.depleted, item.hpRatio);
                    break;
                }
                case 'ore_node': {
                    const shk = item.shakeTimer > 0 ? Math.sin(item.shakeTimer * 52) * 5 * Math.min(1, item.shakeTimer * 4) : 0;
                    drawOreVein(ctx, item.data.x, item.data.y, item.data.type, 1.0, item.phase, now, shk, item.hitFlash, item.depleted, item.hpRatio);
                    break;
                }
                case 'pillar':
                    drawDungeonPillar(ctx, item.data, dungeonTheme, zoneId, now);
                    break;
                case 'pot':
                    drawBreakablePot(ctx, item.data, item.hitFlash);
                    break;
                case 'prop':
                    drawTallProp(ctx, item.data, now);
                    break;
                case 'drop':
                    drawLootDrop(ctx, item.data, now);
                    break;
                case 'enemy':
                    drawEnemy(ctx, item.data, now);
                    break;
                case 'player':
                    drawPlayer(ctx, item.data, item.isLocal, profile, now, dt);
                    break;
                default:
                    break;
            }

            if (needsAlpha) {
                ctx.restore();
            }
        }

        // ---------------------------------------------------------------------
        // PASS 4: Projectiles, Particles, Shockwaves, Chain Lightning & Damage Numbers
        // ---------------------------------------------------------------------
        const projectiles = state && state.projectiles;
        forEachEntry(projectiles, function (proj) {
            if (proj.x < viewMinX || proj.x > viewMaxX || proj.y < viewMinY || proj.y > viewMaxY) return;
            drawProjectile(ctx, proj, now);
        });

        drawParticlesAndEffects(ctx, state, viewMinX, viewMaxX, viewMinY, viewMaxY);
        drawFloatingTexts(ctx, state, viewMinX, viewMaxX, viewMinY, viewMaxY);

        ctx.restore();

        // ---------------------------------------------------------------------
        // PASS 5: Screen-Space Lightweight Ambient Biome Particles
        // ---------------------------------------------------------------------
        drawAmbientParticles(ctx, width, height, cam, zoneId, localPlayer, now);
    }

    // =========================================================================
    // 13. TOP-RIGHT MINIMAP RENDERER
    // =========================================================================

    function getDungeonBounds(world) {
        if (_cachedDungeonBoundsRef === world && _cachedDungeonBounds) {
            return _cachedDungeonBounds;
        }
        let minX = Infinity;
        let minY = Infinity;
        let maxX = -Infinity;
        let maxY = -Infinity;

        const rooms = (world && world.rooms) || [];
        for (let i = 0; i < rooms.length; i++) {
            const r = rooms[i];
            if (r.x < minX) minX = r.x;
            if (r.y < minY) minY = r.y;
            if (r.x + r.w > maxX) maxX = r.x + r.w;
            if (r.y + r.h > maxY) maxY = r.y + r.h;
        }
        if (!isFinite(minX)) {
            minX = -1500; maxX = 1500; minY = -1500; maxY = 1500;
        }
        const pad = 260;
        _cachedDungeonBounds = {
            minX: minX - pad,
            maxX: maxX + pad,
            minY: minY - pad,
            maxY: maxY + pad,
            w: (maxX - minX) + pad * 2,
            h: (maxY - minY) + pad * 2
        };
        _cachedDungeonBoundsRef = world;
        return _cachedDungeonBounds;
    }

    /**
     * Draws compact top-right minimap for Overworld OR active Dungeon.
     *
     * @param {CanvasRenderingContext2D} ctx
     * @param {number} width
     * @param {number} height
     * @param {object} state
     * @param {object} world
     * @param {object} localPlayer
     */
    function drawMinimap(ctx, width, height, state, world, localPlayer) {
        const GD = getGD();
        const size = Math.min(170, Math.max(132, Math.floor(Math.min(width, height) * 0.2)));
        const margin = 16;
        const mx = width - size - margin;
        const my = margin;
        const radius = 14;
        const isDungeon = Boolean(world && (world.rooms || (world.id && world.id !== 'overworld')));

        ctx.save();

        // Outer frame & backdrop
        fillRoundRect(ctx, mx - 3, my - 3, size + 6, size + 24, radius + 2, 'rgba(15, 23, 42, 0.84)');
        strokeRoundRect(ctx, mx - 3, my - 3, size + 6, size + 24, radius + 2, 'rgba(148, 163, 184, 0.32)', 1.5);

        // Clip map interior to rounded square
        ctx.save();
        roundRectPath(ctx, mx, my, size, size, radius - 2);
        ctx.clip();

        let toMapX, toMapY, mapScale;

        if (!isDungeon) {
            const worldSpan = 13600; // -6800..6800
            mapScale = size / worldSpan;
            toMapX = function (wx) { return mx + (wx + 6800) * mapScale; };
            toMapY = function (wy) { return my + (wy + 6800) * mapScale; };

            const cx = mx + size * 0.5;
            const cy = my + size * 0.5;

            // 4 Outer Biome Wedges
            ctx.fillStyle = '#1f5c28'; // North: Elf
            ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(mx, my); ctx.lineTo(mx + size, my); ctx.closePath(); ctx.fill();
            ctx.fillStyle = '#5c2618'; // South: Magma
            ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(mx, my + size); ctx.lineTo(mx + size, my + size); ctx.closePath(); ctx.fill();
            ctx.fillStyle = '#c49043'; // West: Desert
            ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(mx, my); ctx.lineTo(mx, my + size); ctx.closePath(); ctx.fill();
            ctx.fillStyle = '#bfd4e8'; // East: Snow
            ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(mx + size, my); ctx.lineTo(mx + size, my + size); ctx.closePath(); ctx.fill();

            // Central Grasslands square (-2200..2200)
            ctx.fillStyle = '#3b9142';
            ctx.fillRect(toMapX(-2200), toMapY(-2200), 4400 * mapScale, 4400 * mapScale);

            // 4 Cardinal Trails
            ctx.strokeStyle = 'rgba(255, 248, 220, 0.48)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(toMapX(-5800), cy); ctx.lineTo(toMapX(5800), cy);
            ctx.moveTo(cx, toMapY(-5800)); ctx.lineTo(cx, toMapY(5800));
            ctx.stroke();

            // Havenbrook Town box (-1050..1050, -850..850)
            ctx.fillStyle = '#cbb896';
            ctx.fillRect(toMapX(-1050), toMapY(-850), 2100 * mapScale, 1700 * mapScale);
            ctx.strokeStyle = '#64748b';
            ctx.lineWidth = 1;
            ctx.strokeRect(toMapX(-1050), toMapY(-850), 2100 * mapScale, 1700 * mapScale);

            // Central Fountain blue dot
            ctx.fillStyle = '#38bdf8';
            ctx.beginPath();
            ctx.arc(cx, cy, 2.2, 0, Math.PI * 2);
            ctx.fill();

            // 4 Dungeon Portals
            const portals = (world && world.portals) || [];
            for (let i = 0; i < portals.length; i++) {
                const p = portals[i];
                const px = toMapX(p.x);
                const py = toMapY(p.y);
                ctx.fillStyle = p.color || '#a855f7';
                ctx.beginPath();
                ctx.arc(px, py, 4.4, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = '#ffffff';
                ctx.lineWidth = 1.2;
                ctx.stroke();
            }
        } else {
            // Dungeon Minimap (auto-fit rooms, highlight Boss Room, Exit Portal & Rifts)
            const b = getDungeonBounds(world);
            const innerPad = 10;
            const avail = size - innerPad * 2;
            mapScale = Math.min(avail / b.w, avail / b.h);
            const ox = mx + (size - b.w * mapScale) * 0.5 - b.minX * mapScale;
            const oy = my + (size - b.h * mapScale) * 0.5 - b.minY * mapScale;
            toMapX = function (wx) { return ox + wx * mapScale; };
            toMapY = function (wy) { return oy + wy * mapScale; };

            // Dungeon void backdrop (molten tint for Magma)
            ctx.fillStyle = world.id === 'magma' ? '#4a1207' : ((world.theme && world.theme.bgColor) || '#0f172a');
            ctx.fillRect(mx, my, size, size);

            const rooms = world.rooms || [];
            const floorCol = (world.theme && world.theme.floorColor) || '#94a3b8';
            for (let i = 0; i < rooms.length; i++) {
                const rm = rooms[i];
                let col = floorCol;
                if (rm.kind === 'boss' || rm.kind === 'heart') col = '#f59e0b';
                else if (rm.kind === 'start') col = '#38bdf8';
                else if (rm.kind === 'treasure') col = '#fde047';
                ctx.fillStyle = col;
                ctx.fillRect(toMapX(rm.x), toMapY(rm.y), Math.max(2, rm.w * mapScale), Math.max(2, rm.h * mapScale));
            }

            // Boss room crisp red outline
            if (world.bossRoom && world.id !== 'snow') {
                const br = world.bossRoom;
                ctx.strokeStyle = '#ef4444';
                ctx.lineWidth = 1.6;
                ctx.strokeRect(toMapX(br.x), toMapY(br.y), br.w * mapScale, br.h * mapScale);
            }

            // Snow Frozen Rifts
            if (Array.isArray(world.waveSpawners)) {
                ctx.fillStyle = '#38bdf8';
                for (let i = 0; i < world.waveSpawners.length; i++) {
                    const ws = world.waveSpawners[i];
                    ctx.beginPath();
                    ctx.arc(toMapX(ws.x), toMapY(ws.y), 3, 0, Math.PI * 2);
                    ctx.fill();
                }
            }

            // Exit Portal
            if (world.exitPortal) {
                ctx.fillStyle = '#e0f2fe';
                ctx.beginPath();
                ctx.arc(toMapX(world.exitPortal.x), toMapY(world.exitPortal.y), 3.8, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = '#0284c7';
                ctx.lineWidth = 1.2;
                ctx.stroke();
            }
        }

        // Bosses & Mini-Bosses -> Bright Red Star!
        const enemies = state && state.enemies;
        forEachEntry(enemies, function (en) {
            if (en.dead || en.alive === false || (en.hp != null && en.hp <= 0)) return;
            if (en.zone && state.zone && en.zone !== state.zone) return;
            const eType = en.type || en.enemyType;
            const eDef = GD && GD.ENEMIES && GD.ENEMIES[eType];
            const isBoss = Boolean(en.isBoss || (eDef && eDef.isBoss) || eType === 'king_slime' || eType === 'rock_giant');
            if (!isBoss) return;
            const ex = toMapX(en.x);
            const ey = toMapY(en.y);
            drawStar(ctx, ex, ey, 6.2, 2.8, 5, '#ef4444', '#fef2f2');
        });

        // Teammates -> Crisp Blue Dots
        const localId = localPlayer && localPlayer.id != null ? String(localPlayer.id) : null;
        const players = state && state.players;
        forEachEntry(players, function (pl) {
            if (pl.dead || pl.alive === false) return;
            if (pl.zone && state.zone && pl.zone !== state.zone) return;
            if (localPlayer && (pl === localPlayer || (localId !== null && String(pl.id) === localId))) return;
            const px = toMapX(pl.x);
            const py = toMapY(pl.y);
            ctx.fillStyle = '#38bdf8';
            ctx.beginPath();
            ctx.arc(px, py, 3.6, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 1;
            ctx.stroke();
        });

        // Local Player -> Bright Green Dot + White Directional Arrow!
        if (localPlayer) {
            const lx = clamp(toMapX(localPlayer.x), mx + 5, mx + size - 5);
            const ly = clamp(toMapY(localPlayer.y), my + 5, my + size - 5);
            const dir = localPlayer.aimAngle != null ? localPlayer.aimAngle
                : (localPlayer.facingAngle != null ? localPlayer.facingAngle : (localPlayer.weaponAngle || 0));

            // Direction indicator triangle
            ctx.save();
            ctx.translate(lx, ly);
            ctx.rotate(dir);
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.moveTo(9, 0);
            ctx.lineTo(3, -3.5);
            ctx.lineTo(3, 3.5);
            ctx.closePath();
            ctx.fill();
            ctx.restore();

            ctx.fillStyle = '#22c55e';
            ctx.beginPath();
            ctx.arc(lx, ly, 4.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 1.3;
            ctx.stroke();
        }

        ctx.restore(); // End clip

        // Inner minimap border
        strokeRoundRect(ctx, mx, my, size, size, radius - 2, 'rgba(255, 255, 255, 0.16)', 1);

        // Compact zone label directly below minimap inside frame
        let zoneLabel = 'Overworld';
        if (isDungeon) {
            zoneLabel = world.name || (GD && GD.DUNGEONS && GD.DUNGEONS[world.id] && GD.DUNGEONS[world.id].name) || 'Dungeon';
        } else if (localPlayer && GD && GD.getBiomeAt && GD.BIOMES) {
            const bId = GD.getBiomeAt(localPlayer.x, localPlayer.y);
            zoneLabel = (GD.BIOMES[bId] && GD.BIOMES[bId].label) || 'Overworld';
        }

        ctx.font = '700 11px Inter, Segoe UI, sans-serif';
        ctx.fillStyle = '#e2e8f0';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(zoneLabel, mx + size * 0.5, my + size + 11);

        ctx.restore();
    }

    // =========================================================================
    // PUBLIC API
    // =========================================================================

    global.WorldRenderer = {
        renderWorld: renderWorld,
        drawWeaponGraphic: drawWeaponGraphic,
        drawMinimap: drawMinimap
    };

})(typeof window !== 'undefined' ? window : globalThis);
