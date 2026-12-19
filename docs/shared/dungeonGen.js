/**
 * Deterministic Overworld & Procedural Dungeon Generator
 * UMD module: exports `window.DungeonGen` in browsers and `module.exports` in Node.js.
 *
 * Uses `mulberry32(seed)` so server and every client reconstruct bit-for-bit
 * identical world geometry, colliders, resource nodes, props, and dungeons
 * from a single integer seed.
 */
(function (root, factory) {
    if (typeof module === 'object' && module.exports) {
        module.exports = factory();
    } else {
        root.DungeonGen = factory();
    }
}(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    // =========================================================================
    // 1. DETERMINISTIC PRNG & MATH HELPERS
    // =========================================================================

    function mulberry32(seed) {
        let a = (seed == null ? 1337 : seed) >>> 0;
        return function nextRand() {
            a = (a + 0x6D2B79F5) | 0;
            let t = Math.imul(a ^ (a >>> 15), 1 | a);
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }

    function deriveSeed(baseSeed, saltStr) {
        let h = ((baseSeed == null ? 1337 : baseSeed) >>> 0) ^ 0x811c9dc5;
        for (let i = 0; i < saltStr.length; i++) {
            h ^= saltStr.charCodeAt(i);
            h = Math.imul(h, 0x01000193);
        }
        return h >>> 0;
    }

    function randRange(rng, min, max) {
        return min + rng() * (max - min);
    }

    function randInt(rng, min, max) {
        return Math.floor(min + rng() * (max - min + 1));
    }

    function pick(rng, list) {
        return list[Math.floor(rng() * list.length)];
    }

    function clamp(v, lo, hi) {
        return v < lo ? lo : (v > hi ? hi : v);
    }

    function distSq(ax, ay, bx, by) {
        const dx = ax - bx;
        const dy = ay - by;
        return dx * dx + dy * dy;
    }

    // =========================================================================
    // 2. COLLISION HELPERS (ZERO-ALLOCATION CIRCLE VS AABB / CIRCLE)
    // =========================================================================

    function resolveCircleRect(entity, r, rect) {
        const rx = rect.x;
        const ry = rect.y;
        const rw = rect.w;
        const rh = rect.h;
        const ex = entity.x;
        const ey = entity.y;

        if (ex + r <= rx || ex - r >= rx + rw || ey + r <= ry || ey - r >= ry + rh) {
            return false;
        }

        let cx = ex;
        if (cx < rx) cx = rx;
        else if (cx > rx + rw) cx = rx + rw;

        let cy = ey;
        if (cy < ry) cy = ry;
        else if (cy > ry + rh) cy = ry + rh;

        const dx = ex - cx;
        const dy = ey - cy;
        const dSq = dx * dx + dy * dy;

        if (dSq >= r * r) {
            return false;
        }

        if (dSq > 1e-9) {
            const dist = Math.sqrt(dSq);
            const overlap = r - dist;
            entity.x += (dx / dist) * overlap;
            entity.y += (dy / dist) * overlap;
            return true;
        }

        // Entity center is strictly inside the AABB: push out along nearest edge
        const leftPen = (ex - rx) + r;
        const rightPen = (rx + rw - ex) + r;
        const topPen = (ey - ry) + r;
        const bottomPen = (ry + rh - ey) + r;

        let minPen = leftPen;
        let pushX = -leftPen;
        let pushY = 0;

        if (rightPen < minPen) {
            minPen = rightPen;
            pushX = rightPen;
            pushY = 0;
        }
        if (topPen < minPen) {
            minPen = topPen;
            pushX = 0;
            pushY = -topPen;
        }
        if (bottomPen < minPen) {
            minPen = bottomPen;
            pushX = 0;
            pushY = bottomPen;
        }

        entity.x += pushX;
        entity.y += pushY;
        return true;
    }

    function resolveCircleCircle(entity, circle) {
        if (!entity || !circle) return false;
        const er = entity.r != null ? entity.r : (entity.radius != null ? entity.radius : 18);
        const cr = circle.r != null ? circle.r : (circle.radius != null ? circle.radius : 0);
        const minDist = er + cr;
        const dx = entity.x - circle.x;
        const dy = entity.y - circle.y;
        const dSq = dx * dx + dy * dy;

        if (dSq >= minDist * minDist) {
            return false;
        }

        if (dSq > 1e-9) {
            const dist = Math.sqrt(dSq);
            const overlap = minDist - dist;
            entity.x += (dx / dist) * overlap;
            entity.y += (dy / dist) * overlap;
        } else {
            entity.x += minDist;
        }
        return true;
    }

    /**
     * Pushes a circular entity `{ x, y, r }` (or `{ x, y, radius }`) cleanly out of
     * an array of AABB walls `{ x, y, w, h }` (and optional circular obstacles `{ x, y, r }`).
     * Performs up to 2 passes to avoid corner jitter with zero heap allocations.
     */
    function resolveCircleWalls(entity, walls, extraCircle) {
        if (!entity || !walls) return false;
        const r = entity.r != null ? entity.r : (entity.radius != null ? entity.radius : 18);
        let collidedAny = false;
        const len = walls.length;

        for (let pass = 0; pass < 2; pass++) {
            let hitThisPass = false;
            for (let i = 0; i < len; i++) {
                const w = walls[i];
                if (w.w !== undefined) {
                    if (resolveCircleRect(entity, r, w)) {
                        hitThisPass = true;
                        collidedAny = true;
                    }
                } else if (w.r !== undefined) {
                    if (resolveCircleCircle(entity, w)) {
                        hitThisPass = true;
                        collidedAny = true;
                    }
                }
            }
            if (extraCircle && resolveCircleCircle(entity, extraCircle)) {
                hitThisPass = true;
                collidedAny = true;
            }
            if (!hitThisPass) break;
        }
        return collidedAny;
    }

    function isPointClearOfWalls(x, y, margin, walls) {
        for (let i = 0; i < walls.length; i++) {
            const w = walls[i];
            if (w.w !== undefined) {
                if (
                    x + margin > w.x &&
                    x - margin < w.x + w.w &&
                    y + margin > w.y &&
                    y - margin < w.y + w.h
                ) {
                    return false;
                }
            } else if (w.r !== undefined) {
                const md = margin + w.r;
                if (distSq(x, y, w.x, w.y) < md * md) {
                    return false;
                }
            }
        }
        return true;
    }

    // =========================================================================
    // 3. SHARED CONSTANTS: TOWN & OVERWORLD CONFIG
    // =========================================================================

    const TOWN_BOUNDS = Object.freeze({
        minX: -1050,
        maxX: 1050,
        minY: -850,
        maxY: 850
    });

    const TOWN_WALL_THICKNESS = 48;
    const TOWN_GATE_HALF = 110; // 220px clear gate opening

    const TOWN_BUILDINGS = Object.freeze([
        Object.freeze({
            id: 'bob_guard',
            name: 'Guard Barracks',
            npcId: 'bob_guard',
            x: -720,
            y: -560,
            w: 220,
            h: 150,
            npcX: -610,
            npcY: -370,
            roofColor: '#41658a',
            wallColor: '#cfc3ae',
            accentColor: '#60a5fa',
            icon: 'shield'
        }),
        Object.freeze({
            id: 'bliskana_blacksmith',
            name: 'Blacksmith & Forge',
            npcId: 'bliskana_blacksmith',
            x: -380,
            y: -560,
            w: 220,
            h: 150,
            npcX: -270,
            npcY: -370,
            roofColor: '#7c3a27',
            wallColor: '#9c8f82',
            accentColor: '#f97316',
            icon: 'anvil'
        }),
        Object.freeze({
            id: 'tormund_toolsmith',
            name: 'Toolsmith',
            subtitle: 'Pickaxes & Axes',
            npcId: 'tormund_toolsmith',
            x: 180,
            y: -560,
            w: 220,
            h: 150,
            npcX: 290,
            npcY: -370,
            roofColor: '#6b4d34',
            wallColor: '#c2b299',
            accentColor: '#eab308',
            icon: 'pickaxe'
        }),
        Object.freeze({
            id: 'zeminia_arcanist',
            name: 'Arcane & Enchantments',
            npcId: 'zeminia_arcanist',
            x: 520,
            y: -560,
            w: 220,
            h: 150,
            npcX: 630,
            npcY: -370,
            roofColor: '#5b3a8a',
            wallColor: '#c6bfd9',
            accentColor: '#c084fc',
            icon: 'crystal'
        }),
        Object.freeze({
            id: 'lyra_runekeeper',
            name: 'Rune Sanctum',
            npcId: 'lyra_runekeeper',
            x: -720,
            y: 340,
            w: 220,
            h: 150,
            npcX: -610,
            npcY: 530,
            roofColor: '#286666',
            wallColor: '#b9cccc',
            accentColor: '#2dd4bf',
            icon: 'rune'
        }),
        Object.freeze({
            id: 'orin_trader',
            name: 'Ore & Supply Depot',
            npcId: 'orin_trader',
            x: 180,
            y: 340,
            w: 220,
            h: 150,
            npcX: 290,
            npcY: 530,
            roofColor: '#7a5a32',
            wallColor: '#d0c0a5',
            accentColor: '#f59e0b',
            icon: 'crate'
        }),
        Object.freeze({
            id: 'milo_merchant',
            name: 'Gold Merchant Exchange',
            npcId: 'milo_merchant',
            x: 520,
            y: 340,
            w: 220,
            h: 150,
            npcX: 630,
            npcY: 530,
            roofColor: '#8c6922',
            wallColor: '#ded0b4',
            accentColor: '#facc15',
            icon: 'coin'
        })
    ]);

    const DUNGEON_IDS = Object.freeze(['desert', 'snow', 'elf', 'magma']);

    function getBiomeAt(x, y) {
        if (
            x >= TOWN_BOUNDS.minX &&
            x <= TOWN_BOUNDS.maxX &&
            y >= TOWN_BOUNDS.minY &&
            y <= TOWN_BOUNDS.maxY
        ) {
            return 'town';
        }
        const ax = Math.abs(x);
        const ay = Math.abs(y);
        if (ax < 2200 && ay < 2200) {
            return 'grasslands';
        }
        if (ax >= ay) {
            return x < 0 ? 'desert' : 'snow';
        }
        return y < 0 ? 'elf' : 'magma';
    }

    // =========================================================================
    // 4. OVERWORLD GENERATOR
    // =========================================================================

    function buildTownWalls() {
        const minX = TOWN_BOUNDS.minX;
        const maxX = TOWN_BOUNDS.maxX;
        const minY = TOWN_BOUNDS.minY;
        const maxY = TOWN_BOUNDS.maxY;
        const t = TOWN_WALL_THICKNESS;
        const g = TOWN_GATE_HALF;

        const walls = [
            // West perimeter wall (x = -1050..-1002), open gate y = -110..110
            { x: minX, y: minY, w: t, h: -g - minY, style: 'town_wall' },
            { x: minX, y: g, w: t, h: maxY - g, style: 'town_wall' },

            // East perimeter wall (x = 1002..1050), open gate y = -110..110
            { x: maxX - t, y: minY, w: t, h: -g - minY, style: 'town_wall' },
            { x: maxX - t, y: g, w: t, h: maxY - g, style: 'town_wall' },

            // North perimeter wall (y = -850..-802), open gate x = -110..110
            { x: minX + t, y: minY, w: -g - (minX + t), h: t, style: 'town_wall' },
            { x: g, y: minY, w: (maxX - t) - g, h: t, style: 'town_wall' },

            // South perimeter wall (y = 802..850), open gate x = -110..110
            { x: minX + t, y: maxY - t, w: -g - (minX + t), h: t, style: 'town_wall' },
            { x: g, y: maxY - t, w: (maxX - t) - g, h: t, style: 'town_wall' }
        ];

        // Add all 7 shop building AABB colliders
        for (let i = 0; i < TOWN_BUILDINGS.length; i++) {
            const b = TOWN_BUILDINGS[i];
            walls.push({
                x: b.x,
                y: b.y,
                w: b.w,
                h: b.h,
                style: 'building',
                buildingId: b.id
            });
        }

        return walls;
    }

    function buildTownRoads() {
        return [
            // Central Town Plaza (-240..240, -180..180)
            { x: -240, y: -180, w: 480, h: 360, style: 'plaza' },

            // Four grand cobblestone gate avenues (180px stone pavement inside 220px gates)
            { x: -1350, y: -90, w: 1110, h: 180, style: 'cobble' },   // West avenue -> Desert
            { x: 240, y: -90, w: 1110, h: 180, style: 'cobble' },     // East avenue -> Snow
            { x: -90, y: -1150, w: 180, h: 970, style: 'cobble' },    // North avenue -> Elf Forest
            { x: -90, y: 180, w: 180, h: 970, style: 'cobble' },      // South avenue -> Magma Wastes

            // Shopfront stone walkways connecting the 7 buildings cleanly to avenues
            { x: -740, y: -405, w: 650, h: 80, style: 'walkway' },    // NW row (Bob + Bliskana)
            { x: 90, y: -405, w: 670, h: 80, style: 'walkway' },      // NE row (Tormund + Zeminia)
            { x: -740, y: 495, w: 650, h: 80, style: 'walkway' },     // SW row (Lyra + Town Park)
            { x: 90, y: 495, w: 670, h: 80, style: 'walkway' },       // SE row (Orin + Milo)

            // Outer trail extensions pointing players toward each biome portal
            { x: -5660, y: -55, w: 4310, h: 110, style: 'dirt_trail', biome: 'desert' },
            { x: 1350, y: -55, w: 4310, h: 110, style: 'dirt_trail', biome: 'snow' },
            { x: -55, y: -5660, w: 110, h: 4510, style: 'dirt_trail', biome: 'elf' },
            { x: -55, y: 1150, w: 110, h: 4510, style: 'dirt_trail', biome: 'magma' }
        ];
    }

    function buildOverworldPortals() {
        return [
            {
                id: 'portal_desert',
                dungeonId: 'desert',
                name: 'Sandstone Ruins',
                x: -5800,
                y: 0,
                r: 64,
                biome: 'desert',
                color: '#f59e0b',
                glowColor: '#fde68a'
            },
            {
                id: 'portal_snow',
                dungeonId: 'snow',
                name: 'Frozen Cavern',
                x: 5800,
                y: 0,
                r: 64,
                biome: 'snow',
                color: '#38bdf8',
                glowColor: '#bae6fd'
            },
            {
                id: 'portal_elf',
                dungeonId: 'elf',
                name: 'World-Tree Hollow',
                x: 0,
                y: -5800,
                r: 64,
                biome: 'elf',
                color: '#22c55e',
                glowColor: '#bbf7d0'
            },
            {
                id: 'portal_magma',
                dungeonId: 'magma',
                name: 'Obsidian Caldera',
                x: 0,
                y: 5800,
                r: 64,
                biome: 'magma',
                color: '#ef4444',
                glowColor: '#fca5a5'
            }
        ];
    }

    function buildTownSignposts() {
        return [
            {
                id: 'sign_west',
                x: -1165,
                y: -140,
                direction: 'west',
                biome: 'desert',
                label: '← Western Desert',
                sublabel: 'Sandstone Ruins Dungeon'
            },
            {
                id: 'sign_east',
                x: 1165,
                y: -140,
                direction: 'east',
                biome: 'snow',
                label: 'Frozen Peaks →',
                sublabel: 'Icy Cavern Dungeon'
            },
            {
                id: 'sign_north',
                x: 145,
                y: -965,
                direction: 'north',
                biome: 'elf',
                label: '↑ Ancient Elf Forest',
                sublabel: 'World-Tree Dungeon'
            },
            {
                id: 'sign_south',
                x: 145,
                y: 965,
                direction: 'south',
                biome: 'magma',
                label: '↓ Magma Wastes',
                sublabel: 'Obsidian Caldera Dungeon'
            }
        ];
    }

    function isNearTownOrPortalOrRoad(x, y, portals, townPad, portalPad, roadPad) {
        if (
            x > TOWN_BOUNDS.minX - townPad &&
            x < TOWN_BOUNDS.maxX + townPad &&
            y > TOWN_BOUNDS.minY - townPad &&
            y < TOWN_BOUNDS.maxY + townPad
        ) {
            return true;
        }
        const pSq = portalPad * portalPad;
        for (let i = 0; i < portals.length; i++) {
            if (distSq(x, y, portals[i].x, portals[i].y) < pSq) {
                return true;
            }
        }
        // Keep the 4 main cardinal trails clear of resource trees/ores
        if (roadPad > 0) {
            if (Math.abs(y) < roadPad && Math.abs(x) < 5950) return true;
            if (Math.abs(x) < roadPad && Math.abs(y) < 5950) return true;
        }
        return false;
    }

    function sampleBiomePoint(rng, biome) {
        if (biome === 'grasslands') {
            // Safe ring outside Town (-1050..1050, -850..850) and strictly inside ±2050
            for (let tries = 0; tries < 40; tries++) {
                const x = randRange(rng, -2020, 2020);
                const y = randRange(rng, -1950, 1950);
                if (
                    x < TOWN_BOUNDS.minX - 220 ||
                    x > TOWN_BOUNDS.maxX + 220 ||
                    y < TOWN_BOUNDS.minY - 220 ||
                    y > TOWN_BOUNDS.maxY + 220
                ) {
                    return { x, y };
                }
            }
            return { x: -1600, y: 1400 };
        }

        if (biome === 'desert') {
            const x = randRange(rng, -6400, -2450);
            const maxY = Math.min(3400, Math.abs(x) * 0.78);
            const y = randRange(rng, -maxY, maxY);
            return { x, y };
        }

        if (biome === 'snow') {
            const x = randRange(rng, 2450, 6400);
            const maxY = Math.min(3400, Math.abs(x) * 0.78);
            const y = randRange(rng, -maxY, maxY);
            return { x, y };
        }

        if (biome === 'elf') {
            const y = randRange(rng, -6400, -2450);
            const maxX = Math.min(3400, Math.abs(y) * 0.78);
            const x = randRange(rng, -maxX, maxX);
            return { x, y };
        }

        // 'magma'
        const y = randRange(rng, 2450, 6400);
        const maxX = Math.min(3400, Math.abs(y) * 0.78);
        const x = randRange(rng, -maxX, maxX);
        return { x, y };
    }

    function generateOverworld(seed) {
        const safeSeed = (seed == null ? 42 : seed) >>> 0;
        const rng = mulberry32(deriveSeed(safeSeed, 'overworld'));

        const walls = buildTownWalls();
        const buildings = TOWN_BUILDINGS.map(function (b) {
            return Object.assign({}, b);
        });
        const roads = buildTownRoads();
        const fountain = { x: 0, y: 0, r: 54 };
        const portals = buildOverworldPortals();
        const signposts = buildTownSignposts();

        // ---------------------------------------------------------------------
        // 1. Gatherable Resource Nodes (~112 well-spaced across all 5 biomes)
        // ---------------------------------------------------------------------
        const resourcePlan = [
            // Grasslands (Plains with Slimes -> Oak Trees & Copper Veins!)
            { biome: 'grasslands', type: 'oak_tree', kind: 'tree', count: 14 },
            { biome: 'grasslands', type: 'copper_vein', kind: 'ore', count: 12 },
            // Desert (Iron + Desert Coal for Steel recipes + Gold)
            { biome: 'desert', type: 'sand_tree', kind: 'tree', count: 8 },
            { biome: 'desert', type: 'iron_vein', kind: 'ore', count: 9 },
            { biome: 'desert', type: 'coal_vein', kind: 'ore', count: 7 },
            { biome: 'desert', type: 'gold_vein', kind: 'ore', count: 6 },
            // Snow (Frost Pines + Frostium Crystal + Gold)
            { biome: 'snow', type: 'frost_pine', kind: 'tree', count: 8 },
            { biome: 'snow', type: 'gold_vein', kind: 'ore', count: 6 },
            { biome: 'snow', type: 'frost_crystal_vein', kind: 'ore', count: 10 },
            // Elf Forest (Elder Trees + Sylvanite Mithril)
            { biome: 'elf', type: 'elder_tree', kind: 'tree', count: 11 },
            { biome: 'elf', type: 'mithril_vein', kind: 'ore', count: 10 },
            // Magma Wastes (Cinderbark Trees + Ignisite Obsidian)
            { biome: 'magma', type: 'cinder_tree', kind: 'tree', count: 10 },
            { biome: 'magma', type: 'obsidian_vein', kind: 'ore', count: 10 }
        ];

        const resourceNodes = [];
        const minNodeSpacingSq = 255 * 255;

        for (let p = 0; p < resourcePlan.length; p++) {
            const spec = resourcePlan[p];
            for (let n = 0; n < spec.count; n++) {
                let placed = null;
                for (let attempt = 0; attempt < 90; attempt++) {
                    const pt = sampleBiomePoint(rng, spec.biome);
                    if (isNearTownOrPortalOrRoad(pt.x, pt.y, portals, 220, 270, 125)) {
                        continue;
                    }
                    let tooClose = false;
                    for (let j = 0; j < resourceNodes.length; j++) {
                        if (distSq(pt.x, pt.y, resourceNodes[j].x, resourceNodes[j].y) < minNodeSpacingSq) {
                            tooClose = true;
                            break;
                        }
                    }
                    if (!tooClose) {
                        placed = pt;
                        break;
                    }
                }
                if (placed) {
                    resourceNodes.push({
                        id: 'res_' + resourceNodes.length,
                        type: spec.type,
                        kind: spec.kind,
                        biome: spec.biome,
                        x: Math.round(placed.x),
                        y: Math.round(placed.y),
                        r: spec.kind === 'tree' ? 30 : 26
                    });
                }
            }
        }

        // ---------------------------------------------------------------------
        // 2. Decorative Town & Outdoor Ambient Props
        // ---------------------------------------------------------------------
        const props = [];

        // Town plaza corner lanterns & avenue lanterns
        const lanternCoords = [
            // Plaza corners
            [-215, -155], [215, -155], [-215, 155], [215, 155],
            // Gate flanking lanterns (inside & outside all 4 gates)
            [-955, -125], [-955, 125], [955, -125], [955, 125],
            [-125, -755], [125, -755], [-125, 755], [125, 755],
            [-1100, -125], [-1100, 125], [1100, -125], [1100, 125],
            [-125, -900], [125, -900], [-125, 900], [125, 900],
            // Avenue lamps
            [-550, -118], [-550, 118], [550, -118], [550, 118],
            [-118, -460], [118, -460], [-118, 460], [118, 460]
        ];
        for (let i = 0; i < lanternCoords.length; i++) {
            props.push({
                x: lanternCoords[i][0],
                y: lanternCoords[i][1],
                type: 'town_lantern',
                scale: 1,
                biome: 'town',
                phase: Number((i * 0.73).toFixed(2))
            });
        }

        // Decorative town trees & flowerbeds (park in SW quadrant + courtyard corners)
        const townGreenery = [
            // Cozy SW Town Park (between Lyra and South Avenue)
            { x: -350, y: 310, type: 'town_tree', scale: 1.15 },
            { x: -220, y: 400, type: 'town_tree', scale: 1.05 },
            { x: -340, y: 430, type: 'flowerbed', scale: 1.2 },
            { x: -245, y: 295, type: 'flowerbed', scale: 1.1 },
            { x: -310, y: 635, type: 'flowerbed', scale: 1.15 },
            // Perimeter inner gardens (well clear of walls, buildings & NPCs)
            { x: -890, y: -670, type: 'town_tree', scale: 1.2 },
            { x: -880, y: -320, type: 'flowerbed', scale: 1.05 },
            { x: 890, y: -670, type: 'town_tree', scale: 1.2 },
            { x: 880, y: -320, type: 'flowerbed', scale: 1.05 },
            { x: -890, y: 670, type: 'town_tree', scale: 1.2 },
            { x: -880, y: 260, type: 'flowerbed', scale: 1.05 },
            { x: 890, y: 670, type: 'town_tree', scale: 1.2 },
            { x: 880, y: 260, type: 'flowerbed', scale: 1.05 },
            // Neat courtyard beds north & south of central plaza
            { x: -450, y: -240, type: 'flowerbed', scale: 1.0 },
            { x: 450, y: -240, type: 'flowerbed', scale: 1.0 },
            { x: -450, y: 230, type: 'flowerbed', scale: 1.0 },
            { x: 450, y: 230, type: 'flowerbed', scale: 1.0 },
            { x: -860, y: -500, type: 'town_tree', scale: 1.0 },
            { x: 860, y: -500, type: 'town_tree', scale: 1.0 },
            { x: -860, y: 450, type: 'town_tree', scale: 1.0 },
            { x: 860, y: 450, type: 'town_tree', scale: 1.0 }
        ];
        for (let i = 0; i < townGreenery.length; i++) {
            const g = townGreenery[i];
            props.push({
                x: g.x,
                y: g.y,
                type: g.type,
                scale: g.scale,
                biome: 'town',
                phase: Number((rng() * Math.PI * 2).toFixed(2))
            });
        }

        // Outdoor decorative props per biome
        const outdoorPropSpecs = [
            { biome: 'grasslands', types: ['grass_tuft', 'flower', 'boulder', 'bush'], count: 75 },
            { biome: 'desert', types: ['cactus', 'sand_boulder', 'dry_bush', 'sand_ripple'], count: 70 },
            { biome: 'snow', types: ['snowdrift', 'ice_shard', 'frozen_boulder'], count: 70 },
            { biome: 'elf', types: ['glowing_mushroom', 'fern', 'moss_rock', 'firefly_cluster'], count: 75 },
            { biome: 'magma', types: ['magma_vent', 'basalt_rock', 'ash_pile', 'ember_crack'], count: 70 }
        ];

        for (let s = 0; s < outdoorPropSpecs.length; s++) {
            const spec = outdoorPropSpecs[s];
            for (let i = 0; i < spec.count; i++) {
                const pt = sampleBiomePoint(rng, spec.biome);
                if (isNearTownOrPortalOrRoad(pt.x, pt.y, portals, 120, 150, 95)) {
                    continue;
                }
                props.push({
                    x: Math.round(pt.x),
                    y: Math.round(pt.y),
                    type: pick(rng, spec.types),
                    scale: Number(randRange(rng, 0.75, 1.35).toFixed(2)),
                    biome: spec.biome,
                    phase: Number((rng() * Math.PI * 2).toFixed(2))
                });
            }
        }

        // ---------------------------------------------------------------------
        // 3. Outdoor Biome Enemy Spawn Anchors
        // ---------------------------------------------------------------------
        const biomeSpawnPlan = [
            { biome: 'grasslands', enemyTypes: ['slime', 'goblin'], count: 10, radius: 220 },
            { biome: 'desert', enemyTypes: ['goblin', 'orc', 'rock_person'], count: 12, radius: 260 },
            { biome: 'snow', enemyTypes: ['snowman', 'ghost', 'yeti'], count: 12, radius: 260 },
            { biome: 'elf', enemyTypes: ['elf_archer', 'elf_warrior'], count: 12, radius: 260 },
            { biome: 'magma', enemyTypes: ['molten_monster'], count: 12, radius: 260 }
        ];

        const biomeSpawns = [];
        const minSpawnGapSq = 380 * 380;

        for (let b = 0; b < biomeSpawnPlan.length; b++) {
            const spec = biomeSpawnPlan[b];
            for (let i = 0; i < spec.count; i++) {
                let placed = null;
                for (let attempt = 0; attempt < 60; attempt++) {
                    const pt = sampleBiomePoint(rng, spec.biome);
                    if (isNearTownOrPortalOrRoad(pt.x, pt.y, portals, 320, 280, 140)) {
                        continue;
                    }
                    let tooClose = false;
                    for (let j = 0; j < biomeSpawns.length; j++) {
                        if (distSq(pt.x, pt.y, biomeSpawns[j].x, biomeSpawns[j].y) < minSpawnGapSq) {
                            tooClose = true;
                            break;
                        }
                    }
                    if (!tooClose) {
                        placed = pt;
                        break;
                    }
                }
                if (placed) {
                    biomeSpawns.push({
                        id: 'spawn_' + spec.biome + '_' + i,
                        biome: spec.biome,
                        enemyType: spec.enemyTypes[i % spec.enemyTypes.length],
                        x: Math.round(placed.x),
                        y: Math.round(placed.y),
                        radius: spec.radius
                    });
                }
            }
        }

        return {
            seed: safeSeed,
            townBounds: Object.assign({}, TOWN_BOUNDS),
            worldBounds: { minX: -6800, maxX: 6800, minY: -6800, maxY: 6800 },
            walls: walls,
            buildings: buildings,
            roads: roads,
            fountain: fountain,
            portals: portals,
            props: props,
            resourceNodes: resourceNodes,
            signposts: signposts,
            biomeSpawns: biomeSpawns
        };
    }

    // =========================================================================
    // 5. TILE GRID BUILDER FOR AIRTIGHT PROCEDURAL DUNGEONS
    // =========================================================================

    function createTileGrid(cols, rows, tileSize, originX, originY) {
        const total = cols * rows;
        // 0 = solid void, 1 = walkable floor, 2 = interior solid pillar
        const cells = new Uint8Array(total);
        const roomIds = new Int16Array(total);
        roomIds.fill(-1);

        function inBounds(gx, gy) {
            return gx >= 0 && gx < cols && gy >= 0 && gy < rows;
        }

        function idx(gx, gy) {
            return gy * cols + gx;
        }

        function carveRect(gx, gy, gw, gh, roomId) {
            const x0 = clamp(Math.floor(gx), 1, cols - 2);
            const y0 = clamp(Math.floor(gy), 1, rows - 2);
            const x1 = clamp(Math.floor(gx + gw) - 1, 1, cols - 2);
            const y1 = clamp(Math.floor(gy + gh) - 1, 1, rows - 2);
            for (let y = y0; y <= y1; y++) {
                const rowOff = y * cols;
                for (let x = x0; x <= x1; x++) {
                    cells[rowOff + x] = 1;
                    if (roomId !== undefined && roomIds[rowOff + x] === -1) {
                        roomIds[rowOff + x] = roomId;
                    }
                }
            }
            return {
                gx: x0,
                gy: y0,
                gw: Math.max(0, x1 - x0 + 1),
                gh: Math.max(0, y1 - y0 + 1)
            };
        }

        function setPillar(gx, gy, gw, gh) {
            const x0 = clamp(Math.floor(gx), 2, cols - 3);
            const y0 = clamp(Math.floor(gy), 2, rows - 3);
            const x1 = clamp(Math.floor(gx + gw) - 1, 2, cols - 3);
            const y1 = clamp(Math.floor(gy + gh) - 1, 2, cols - 3);
            for (let y = y0; y <= y1; y++) {
                const rowOff = y * cols;
                for (let x = x0; x <= x1; x++) {
                    if (cells[rowOff + x] === 1) {
                        cells[rowOff + x] = 2;
                    }
                }
            }
        }

        function isWalkable(gx, gy) {
            if (!inBounds(gx, gy)) return false;
            return cells[idx(gx, gy)] === 1;
        }

        function hasAdjacentWalkable8(gx, gy) {
            for (let dy = -1; dy <= 1; dy++) {
                const ny = gy + dy;
                if (ny < 0 || ny >= rows) continue;
                const rowOff = ny * cols;
                for (let dx = -1; dx <= 1; dx++) {
                    if (dx === 0 && dy === 0) continue;
                    const nx = gx + dx;
                    if (nx < 0 || nx >= cols) continue;
                    const c = cells[rowOff + nx];
                    if (c === 1 || c === 2) return true;
                }
            }
            return false;
        }

        function hasAdjacentWall4(gx, gy) {
            if (!isWalkable(gx, gy)) return false;
            return (
                !isWalkable(gx - 1, gy) ||
                !isWalkable(gx + 1, gy) ||
                !isWalkable(gx, gy - 1) ||
                !isWalkable(gx, gy + 1)
            );
        }

        function toWorldRect(gx, gy, gw, gh) {
            return {
                x: originX + gx * tileSize,
                y: originY + gy * tileSize,
                w: gw * tileSize,
                h: gh * tileSize
            };
        }

        function toWorldCenter(gx, gy) {
            return {
                x: originX + (gx + 0.5) * tileSize,
                y: originY + (gy + 0.5) * tileSize
            };
        }

        function worldToTile(wx, wy) {
            return {
                gx: Math.floor((wx - originX) / tileSize),
                gy: Math.floor((wy - originY) / tileSize)
            };
        }

        /**
         * Greedy maximal rectangle merging over a binary mask (Uint8Array) of size cols*rows.
         */
        function mergeMaskToRects(mask, extraProps) {
            const visited = new Uint8Array(total);
            const rects = [];

            for (let y = 0; y < rows; y++) {
                const rowOff = y * cols;
                for (let x = 0; x < cols; x++) {
                    if (!mask[rowOff + x] || visited[rowOff + x]) continue;

                    // Expand maximal width on current row
                    let w = 1;
                    while (x + w < cols && mask[rowOff + x + w] && !visited[rowOff + x + w]) {
                        w++;
                    }

                    // Expand maximal height matching exact [x..x+w-1] span
                    let h = 1;
                    outer: while (y + h < rows) {
                        const nextRow = (y + h) * cols;
                        for (let k = 0; k < w; k++) {
                            if (!mask[nextRow + x + k] || visited[nextRow + x + k]) {
                                break outer;
                            }
                        }
                        h++;
                    }

                    // Mark merged rect visited
                    for (let dy = 0; dy < h; dy++) {
                        const rOff = (y + dy) * cols;
                        for (let dx = 0; dx < w; dx++) {
                            visited[rOff + x + dx] = 1;
                        }
                    }

                    const rect = {
                        x: originX + x * tileSize,
                        y: originY + y * tileSize,
                        w: w * tileSize,
                        h: h * tileSize
                    };
                    if (extraProps) {
                        const keys = Object.keys(extraProps);
                        for (let ki = 0; ki < keys.length; ki++) {
                            rect[keys[ki]] = extraProps[keys[ki]];
                        }
                    }
                    rects.push(rect);
                }
            }
            return rects;
        }

        /**
         * Generates airtight 8-connected boundary walls + distinct interior pillar AABBs,
         * greedy-merged into minimal seam-free rectangles.
         */
        function buildWalls(wallStyle, pillarStyle) {
            const borderMask = new Uint8Array(total);
            const pillarMask = new Uint8Array(total);

            for (let y = 0; y < rows; y++) {
                const rowOff = y * cols;
                for (let x = 0; x < cols; x++) {
                    const c = cells[rowOff + x];
                    if (c === 0 && hasAdjacentWalkable8(x, y)) {
                        borderMask[rowOff + x] = 1;
                    } else if (c === 2) {
                        pillarMask[rowOff + x] = 1;
                    }
                }
            }

            const borderWalls = mergeMaskToRects(borderMask, { style: wallStyle || 'wall' });
            const pillarWalls = mergeMaskToRects(pillarMask, { style: pillarStyle || 'pillar' });
            return {
                walls: borderWalls.concat(pillarWalls),
                borderWalls: borderWalls,
                pillarWalls: pillarWalls
            };
        }

        /**
         * Builds non-overlapping merged walkable floor rectangles matching a predicate or all floor tiles
         * (including under interior pillars so pillars sit cleanly on floor tiles).
         */
        function buildMergedFloorRects(roomMetaList) {
            const visited = new Uint8Array(total);
            const floorRects = [];

            for (let y = 0; y < rows; y++) {
                const rowOff = y * cols;
                for (let x = 0; x < cols; x++) {
                    const c = cells[rowOff + x];
                    if ((c !== 1 && c !== 2) || visited[rowOff + x]) continue;
                    const rid = roomIds[rowOff + x];

                    let w = 1;
                    while (
                        x + w < cols &&
                        (cells[rowOff + x + w] === 1 || cells[rowOff + x + w] === 2) &&
                        !visited[rowOff + x + w] &&
                        roomIds[rowOff + x + w] === rid
                    ) {
                        w++;
                    }

                    let h = 1;
                    outer: while (y + h < rows) {
                        const nextRow = (y + h) * cols;
                        for (let k = 0; k < w; k++) {
                            const nc = cells[nextRow + x + k];
                            if ((nc !== 1 && nc !== 2) || visited[nextRow + x + k] || roomIds[nextRow + x + k] !== rid) {
                                break outer;
                            }
                        }
                        h++;
                    }

                    for (let dy = 0; dy < h; dy++) {
                        const rOff = (y + dy) * cols;
                        for (let dx = 0; dx < w; dx++) {
                            visited[rOff + x + dx] = 1;
                        }
                    }

                    const meta = (rid >= 0 && roomMetaList[rid]) ? roomMetaList[rid] : { id: 'room_' + floorRects.length, kind: 'combat' };
                    const entry = {
                        id: meta.id + '_' + floorRects.length,
                        x: originX + x * tileSize,
                        y: originY + y * tileSize,
                        w: w * tileSize,
                        h: h * tileSize,
                        kind: meta.kind
                    };
                    if (meta.waveTrigger) entry.waveTrigger = true;
                    floorRects.push(entry);
                }
            }
            return floorRects;
        }

        function carveCorridorL(ax, ay, bx, by, width, horizontalFirst, roomId) {
            const half = Math.floor(width / 2);
            const rects = [];
            if (horizontalFirst) {
                const xMin = Math.min(ax, bx) - half;
                const xMax = Math.max(ax, bx) + (width - half - 1);
                rects.push(carveRect(xMin, ay - half, xMax - xMin + 1, width, roomId));

                const yMin = Math.min(ay, by) - half;
                const yMax = Math.max(ay, by) + (width - half - 1);
                rects.push(carveRect(bx - half, yMin, width, yMax - yMin + 1, roomId));
            } else {
                const yMin = Math.min(ay, by) - half;
                const yMax = Math.max(ay, by) + (width - half - 1);
                rects.push(carveRect(ax - half, yMin, width, yMax - yMin + 1, roomId));

                const xMin = Math.min(ax, bx) - half;
                const xMax = Math.max(ax, bx) + (width - half - 1);
                rects.push(carveRect(xMin, by - half, xMax - xMin + 1, width, roomId));
            }
            return rects;
        }

        function findNearestWalkable(gx, gy) {
            if (isWalkable(gx, gy)) return { gx: gx, gy: gy };
            for (let rad = 1; rad < Math.max(cols, rows); rad++) {
                for (let dy = -rad; dy <= rad; dy++) {
                    for (let dx = -rad; dx <= rad; dx++) {
                        if (Math.abs(dx) !== rad && Math.abs(dy) !== rad) continue;
                        if (isWalkable(gx + dx, gy + dy)) {
                            return { gx: gx + dx, gy: gy + dy };
                        }
                    }
                }
            }
            return null;
        }

        return {
            cols: cols,
            rows: rows,
            tileSize: tileSize,
            originX: originX,
            originY: originY,
            cells: cells,
            roomIds: roomIds,
            inBounds: inBounds,
            carveRect: carveRect,
            carveCorridorL: carveCorridorL,
            setPillar: setPillar,
            isWalkable: isWalkable,
            hasAdjacentWall4: hasAdjacentWall4,
            toWorldRect: toWorldRect,
            toWorldCenter: toWorldCenter,
            worldToTile: worldToTile,
            buildWalls: buildWalls,
            buildMergedFloorRects: buildMergedFloorRects,
            findNearestWalkable: findNearestWalkable
        };
    }

    // =========================================================================
    // 6. DUNGEON 1: DESERT — SANDSTONE CORRIDOR MAZE + BOSS ROOM
    // =========================================================================

    function generateDesertDungeon(seed) {
        const rng = mulberry32(deriveSeed(seed, 'dungeon_desert'));
        const tileSize = 120;
        const cols = 54;
        const rows = 34;
        const originX = -Math.floor((cols * tileSize) / 2);
        const originY = -Math.floor((rows * tileSize) / 2);

        const grid = createTileGrid(cols, rows, tileSize, originX, originY);
        const rooms = [];
        const logicalRooms = [];

        function addRoom(id, gx, gy, gw, gh, kind) {
            const rid = logicalRooms.length;
            const carved = grid.carveRect(gx, gy, gw, gh, rid);
            const wr = grid.toWorldRect(carved.gx, carved.gy, carved.gw, carved.gh);
            const roomObj = {
                id: id,
                x: wr.x,
                y: wr.y,
                w: wr.w,
                h: wr.h,
                kind: kind,
                gx: carved.gx,
                gy: carved.gy,
                gw: carved.gw,
                gh: carved.gh,
                cx: carved.gx + Math.floor(carved.gw / 2),
                cy: carved.gy + Math.floor(carved.gh / 2)
            };
            logicalRooms.push(roomObj);
            rooms.push({ id: id, x: wr.x, y: wr.y, w: wr.w, h: wr.h, kind: kind });
            return roomObj;
        }

        function connectRooms(roomA, roomB, horizFirst, corrId) {
            const rid = logicalRooms.length;
            const carvedLegs = grid.carveCorridorL(roomA.cx, roomA.cy, roomB.cx, roomB.cy, 2, horizFirst, rid);
            for (let i = 0; i < carvedLegs.length; i++) {
                const c = carvedLegs[i];
                const wr = grid.toWorldRect(c.gx, c.gy, c.gw, c.gh);
                rooms.push({
                    id: corrId + '_' + i,
                    x: wr.x,
                    y: wr.y,
                    w: wr.w,
                    h: wr.h,
                    kind: 'corridor'
                });
            }
        }

        // Seed-driven vertical zigzag signs so each seed feels fresh!
        const flip = rng() < 0.5 ? 1 : -1;
        const midY = 16;

        // 1. Start Room (West)
        const startY = clamp(midY + flip * randInt(rng, 2, 4), 5, rows - 10);
        const rStart = addRoom('desert_start', 3, startY, 5, 5, 'start');

        // 2. Antechamber (Combat 1)
        const c1Y = clamp(midY - flip * randInt(rng, 4, 7), 4, rows - 10);
        const rCombat1 = addRoom('desert_hall_1', 12, c1Y, 6, 5, 'combat');

        // 3. Sunken Hall (Combat 2)
        const c2Y = clamp(midY + flip * randInt(rng, 4, 7), 4, rows - 11);
        const rCombat2 = addRoom('desert_hall_2', 22, c2Y, 7, 6, 'combat');

        // 4. Side Treasure Reliquary branching off opposite vertical side
        const treasY = flip > 0 ? clamp(midY - randInt(rng, 10, 12), 3, 7) : clamp(midY + randInt(rng, 7, 9), rows - 9, rows - 7);
        const rTreasure = addRoom('desert_treasure', 24, treasY, 4, 4, 'treasure');

        // 5. Guarded Crossing (Combat 3)
        const c3Y = clamp(midY - flip * randInt(rng, 3, 6), 5, rows - 11);
        const rCombat3 = addRoom('desert_hall_3', 32, c3Y, 6, 6, 'combat');

        // 6. Optional secondary side chamber (gives 6-7 total chambers!)
        let rExtra = null;
        if (rng() < 0.7) {
            const extraY = flip > 0 ? clamp(c3Y + 9, 4, rows - 7) : clamp(c3Y - 7, 3, rows - 7);
            if (Math.abs(extraY - c3Y) >= 7) {
                rExtra = addRoom('desert_crypt', 33, extraY, 5, 4, 'combat');
            }
        }

        // 7. Grand Boss Chamber (10x8 tiles = 1200x960)
        const bossY = clamp(midY - 4 + randInt(rng, -2, 2), 4, rows - 11);
        const rBoss = addRoom('desert_boss', 42, bossY, 10, 8, 'boss');

        // Carve wide 240px (2-tile) L-corridors with turns connecting all rooms
        connectRooms(rStart, rCombat1, true, 'corr_start_1');
        connectRooms(rCombat1, rCombat2, false, 'corr_1_2');
        connectRooms(rCombat1, rTreasure, true, 'corr_1_treas');
        connectRooms(rCombat2, rCombat3, true, 'corr_2_3');
        if (rExtra) {
            connectRooms(rCombat3, rExtra, false, 'corr_3_extra');
        }
        connectRooms(rCombat3, rBoss, false, 'corr_3_boss');

        // Interior sandstone pillars (only in wide rooms, keeping >= 2-tile walk lanes!)
        // Sunken Hall (7x6) -> 2 symmetric pillars
        grid.setPillar(rCombat2.gx + 2, rCombat2.gy + 2, 1, 1);
        grid.setPillar(rCombat2.gx + 4, rCombat2.gy + 3, 1, 1);

        // Guarded Crossing (6x6) -> 2 diagonal pillars
        grid.setPillar(rCombat3.gx + 2, rCombat3.gy + 2, 1, 1);
        grid.setPillar(rCombat3.gx + 3, rCombat3.gy + 3, 1, 1);

        // Grand Boss Chamber (10x8) -> 4 symmetric corner-inset pillars
        grid.setPillar(rBoss.gx + 2, rBoss.gy + 2, 1, 1);
        grid.setPillar(rBoss.gx + 7, rBoss.gy + 2, 1, 1);
        grid.setPillar(rBoss.gx + 2, rBoss.gy + 5, 1, 1);
        grid.setPillar(rBoss.gx + 7, rBoss.gy + 5, 1, 1);

        const wallRes = grid.buildWalls('sandstone_wall', 'sandstone_pillar');
        const walls = wallRes.walls;

        // Spawn & Exit Portal in Start Room
        const spawnCenter = grid.toWorldCenter(rStart.cx, rStart.cy);
        const spawn = { x: spawnCenter.x + 30, y: spawnCenter.y };
        const exitPortal = {
            x: rStart.x + tileSize * 1.1,
            y: spawnCenter.y,
            r: 52
        };

        const bossRoom = {
            x: rBoss.x,
            y: rBoss.y,
            w: rBoss.w,
            h: rBoss.h,
            centerX: rBoss.x + rBoss.w / 2,
            centerY: rBoss.y + rBoss.h / 2
        };

        const bossSpawn = {
            x: bossRoom.centerX + 90,
            y: bossRoom.centerY,
            enemyType: 'boss_desert'
        };

        // Populate Enemies in Combat & Treasure Rooms (never Start Room)
        const enemySpawns = [];
        const combatPlans = [
            { room: rCombat1, types: ['goblin', 'goblin', 'goblin', 'orc'] },
            { room: rCombat2, types: ['goblin', 'orc', 'orc', 'rock_person', 'goblin'] },
            { room: rTreasure, types: ['rock_person', 'orc'] },
            { room: rCombat3, types: ['orc', 'rock_person', 'rock_person', 'goblin', 'orc'] }
        ];
        if (rExtra) {
            combatPlans.push({ room: rExtra, types: ['goblin', 'orc', 'rock_person'] });
        }

        for (let p = 0; p < combatPlans.length; p++) {
            const plan = combatPlans[p];
            const rm = plan.room;
            for (let i = 0; i < plan.types.length; i++) {
                let placed = null;
                for (let tries = 0; tries < 40; tries++) {
                    const ex = randRange(rng, rm.x + 75, rm.x + rm.w - 75);
                    const ey = randRange(rng, rm.y + 75, rm.y + rm.h - 75);
                    if (!isPointClearOfWalls(ex, ey, 42, walls)) continue;
                    let overlap = false;
                    for (let k = 0; k < enemySpawns.length; k++) {
                        if (distSq(ex, ey, enemySpawns[k].x, enemySpawns[k].y) < 90 * 90) {
                            overlap = true;
                            break;
                        }
                    }
                    if (!overlap) {
                        placed = { x: Math.round(ex), y: Math.round(ey) };
                        break;
                    }
                }
                if (placed) {
                    enemySpawns.push({
                        x: placed.x,
                        y: placed.y,
                        enemyType: plan.types[i],
                        roomId: rm.id
                    });
                }
            }
        }

        // Terracotta Pots along room walls & packed into the Treasure Reliquary
        const pots = [];
        function addPotNear(px, py) {
            if (!isPointClearOfWalls(px, py, 28, walls)) return;
            if (distSq(px, py, spawn.x, spawn.y) < 110 * 110) return;
            if (distSq(px, py, exitPortal.x, exitPortal.y) < 110 * 110) return;
            if (distSq(px, py, bossSpawn.x, bossSpawn.y) < 150 * 150) return;
            for (let i = 0; i < pots.length; i++) {
                if (distSq(px, py, pots[i].x, pots[i].y) < 55 * 55) return;
            }
            pots.push({
                id: 'pot_desert_' + pots.length,
                x: Math.round(px),
                y: Math.round(py),
                variant: 'clay',
                hp: 20
            });
        }

        const potRooms = [rCombat1, rCombat2, rCombat3, rBoss];
        if (rExtra) potRooms.push(rExtra);

        // Treasure alcove gets a cluster of 6 terracotta pots!
        for (let i = 0; i < 6; i++) {
            const ang = (i / 6) * Math.PI * 2;
            const px = rTreasure.x + rTreasure.w / 2 + Math.cos(ang) * (rTreasure.w * 0.32);
            const py = rTreasure.y + rTreasure.h / 2 + Math.sin(ang) * (rTreasure.h * 0.32);
            addPotNear(px, py);
        }

        for (let r = 0; r < potRooms.length; r++) {
            const rm = potRooms[r];
            const count = rm.kind === 'boss' ? 4 : 3;
            for (let i = 0; i < count; i++) {
                const side = (i + r) % 4;
                let px = rm.x + rm.w * 0.5;
                let py = rm.y + rm.h * 0.5;
                if (side === 0) { px = randRange(rng, rm.x + 55, rm.x + rm.w - 55); py = rm.y + 44; }
                else if (side === 1) { px = randRange(rng, rm.x + 55, rm.x + rm.w - 55); py = rm.y + rm.h - 44; }
                else if (side === 2) { px = rm.x + 44; py = randRange(rng, rm.y + 55, rm.y + rm.h - 55); }
                else { px = rm.x + rm.w - 44; py = randRange(rng, rm.y + 55, rm.y + rm.h - 55); }
                addPotNear(px, py);
            }
        }

        // Flickering desert torches & sandstone floor props
        const props = [];
        for (let r = 0; r < logicalRooms.length; r++) {
            const rm = logicalRooms[r];
            const corners = [
                [rm.x + 42, rm.y + 42],
                [rm.x + rm.w - 42, rm.y + 42],
                [rm.x + 42, rm.y + rm.h - 42],
                [rm.x + rm.w - 42, rm.y + rm.h - 42]
            ];
            for (let c = 0; c < corners.length; c++) {
                if (isPointClearOfWalls(corners[c][0], corners[c][1], 24, walls)) {
                    props.push({
                        x: Math.round(corners[c][0]),
                        y: Math.round(corners[c][1]),
                        type: 'desert_torch',
                        scale: rm.kind === 'boss' ? 1.25 : 1.0,
                        phase: Number((rng() * Math.PI * 2).toFixed(2))
                    });
                }
            }
            // Ambient cracks & sand drifts
            const extraProps = rm.kind === 'boss' ? 8 : 4;
            for (let k = 0; k < extraProps; k++) {
                const px = randRange(rng, rm.x + 65, rm.x + rm.w - 65);
                const py = randRange(rng, rm.y + 65, rm.y + rm.h - 65);
                if (isPointClearOfWalls(px, py, 26, walls)) {
                    props.push({
                        x: Math.round(px),
                        y: Math.round(py),
                        type: pick(rng, ['sand_pile', 'cracked_tile', 'sandstone_rubble']),
                        scale: Number(randRange(rng, 0.8, 1.3).toFixed(2)),
                        phase: Number((rng() * Math.PI * 2).toFixed(2))
                    });
                }
            }
        }

        // Boss chamber ceremonial banners
        props.push({ x: bossRoom.centerX - 180, y: bossRoom.y + 52, type: 'ancient_banner', scale: 1.2, phase: 0 });
        props.push({ x: bossRoom.centerX + 180, y: bossRoom.y + 52, type: 'ancient_banner', scale: 1.2, phase: 1.5 });

        return {
            id: 'desert',
            seed: seed >>> 0,
            name: 'Sandstone Ruins',
            tileSize: tileSize,
            theme: {
                floorColor: '#d9b578',
                wallColor: '#8c6239',
                wallTopColor: '#b8874e',
                accentColor: '#f59e0b',
                ambientParticle: 'sand_mote',
                bgColor: '#3b2612'
            },
            spawn: spawn,
            exitPortal: exitPortal,
            bossRoom: bossRoom,
            rooms: rooms,
            walls: walls,
            hazards: [],
            pots: pots,
            props: props,
            enemySpawns: enemySpawns,
            waves: [],
            waveSpawners: [],
            bossSpawn: bossSpawn
        };
    }

    // =========================================================================
    // 7. DUNGEON 2: SNOW — GIANT ICY CAVERN WAVE ARENA
    // =========================================================================

    function generateSnowDungeon(seed) {
        const rng = mulberry32(deriveSeed(seed, 'dungeon_snow'));
        const tileSize = 100;
        const cols = 26; // 2200px walkable core + 2-tile outer padding on each side
        const rows = 21; // 1700px walkable core + 2-tile outer padding on each side
        const originX = -Math.floor((cols * tileSize) / 2);
        const originY = -Math.floor((rows * tileSize) / 2);

        const grid = createTileGrid(cols, rows, tileSize, originX, originY);
        const centerGx = (cols - 1) / 2;
        const centerGy = (rows - 1) / 2;

        // Carve a sculpted organic rounded cavern (~2200x1700) using smooth angular modulation
        const phaseA = rng() * Math.PI * 2;
        const phaseB = rng() * Math.PI * 2;
        const rxBase = 10.6; // ~2120-2200px wide
        const ryBase = 8.1;  // ~1620-1700px tall

        for (let gy = 1; gy < rows - 1; gy++) {
            for (let gx = 1; gx < cols - 1; gx++) {
                const dx = gx - centerGx;
                const dy = gy - centerGy;
                const ang = Math.atan2(dy, dx);
                // Gentle organic wall undulation (±5%) keeping corners nicely rounded
                const wobble = 1 + 0.045 * Math.sin(ang * 4 + phaseA) + 0.03 * Math.cos(ang * 6 + phaseB);
                const nx = dx / (rxBase * wobble);
                const ny = dy / (ryBase * wobble);
                // Superellipse (p=2.6) gives a wide spacious arena with rounded organic corners
                const d = Math.pow(Math.abs(nx), 2.6) + Math.pow(Math.abs(ny), 2.6);
                if (d <= 1.0) {
                    grid.cells[gy * cols + gx] = 1;
                    grid.roomIds[gy * cols + gx] = 0;
                }
            }
        }

        // Ensure central spawn/exit/boss lanes are guaranteed open
        grid.carveRect(Math.floor(centerGx) - 7, Math.floor(centerGy) - 5, 15, 11, 0);
        grid.carveRect(Math.floor(centerGx) - 2, rows - 5, 5, 3, 0); // Southern entry bay

        // 4 Symmetrical Ice Crystal Pillars (2x2 tiles = 200x200) for kiting & cover
        grid.setPillar(Math.floor(centerGx) - 5, Math.floor(centerGy) - 4, 2, 2);
        grid.setPillar(Math.floor(centerGx) + 4, Math.floor(centerGy) - 4, 2, 2);
        grid.setPillar(Math.floor(centerGx) - 5, Math.floor(centerGy) + 3, 2, 2);
        grid.setPillar(Math.floor(centerGx) + 4, Math.floor(centerGy) + 3, 2, 2);

        const wallRes = grid.buildWalls('ice_wall', 'ice_pillar');
        const walls = wallRes.walls;

        // Build exact-silhouette merged walkable floor rects covering the sculpted cavern
        const rooms = grid.buildMergedFloorRects([
            { id: 'snow_cavern', kind: 'combat', waveTrigger: true }
        ]);

        // Compute cavern bounding box for bossRoom
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        for (let i = 0; i < rooms.length; i++) {
            const r = rooms[i];
            if (r.x < minX) minX = r.x;
            if (r.y < minY) minY = r.y;
            if (r.x + r.w > maxX) maxX = r.x + r.w;
            if (r.y + r.h > maxY) maxY = r.y + r.h;
        }
        const bossRoom = {
            x: minX,
            y: minY,
            w: maxX - minX,
            h: maxY - minY,
            centerX: Math.round((minX + maxX) / 2),
            centerY: Math.round((minY + maxY) / 2)
        };

        // Spawn & Exit Portal in the Southern Entry Bay
        const spawn = { x: 0, y: 550 };
        const exitPortal = { x: 0, y: 690, r: 52 };
        // Guarantee exitPortal has clean wall clearance
        if (!isPointClearOfWalls(exitPortal.x, exitPortal.y, 60, walls)) {
            exitPortal.y = 630;
            spawn.y = 490;
        }

        const bossSpawn = {
            x: 0,
            y: -440,
            enemyType: 'boss_snow'
        };

        // 4 Icy Rift Wave Spawners symmetrically placed around the cavern perimeter
        const rawRifts = [
            { id: 'rift_nw', gx: 5, gy: 4 },
            { id: 'rift_ne', gx: cols - 6, gy: 4 },
            { id: 'rift_sw', gx: 5, gy: rows - 6 },
            { id: 'rift_se', gx: cols - 6, gy: rows - 6 }
        ];
        const waveSpawners = [];
        for (let i = 0; i < rawRifts.length; i++) {
            const rf = rawRifts[i];
            const tile = grid.findNearestWalkable(rf.gx, rf.gy);
            const pt = tile ? grid.toWorldCenter(tile.gx, tile.gy) : { x: 0, y: 0 };
            // Nudge inward slightly if too close to ice walls
            let rx = pt.x;
            let ry = pt.y;
            if (!isPointClearOfWalls(rx, ry, 52, walls)) {
                rx *= 0.85;
                ry *= 0.85;
            }
            waveSpawners.push({
                id: rf.id,
                x: Math.round(rx),
                y: Math.round(ry),
                r: 46
            });
        }

        // Helper to expand a wave spec across the 4 icy rift spawners deterministically
        function buildWave(waveNum, label, isBossWave, spawnSpecs) {
            const expanded = [];
            let cursor = waveNum - 1;
            for (let s = 0; s < spawnSpecs.length; s++) {
                const sp = spawnSpecs[s];
                for (let c = 0; c < sp.count; c++) {
                    if (sp.isBoss) {
                        expanded.push({
                            enemyType: sp.enemyType,
                            x: bossSpawn.x,
                            y: bossSpawn.y,
                            spawnerIndex: -1,
                            isBoss: true
                        });
                    } else {
                        const spIdx = cursor % waveSpawners.length;
                        cursor++;
                        const rift = waveSpawners[spIdx];
                        const jitterAng = (c * 2.1 + waveNum) % (Math.PI * 2);
                        const jx = rift.x + Math.cos(jitterAng) * 28;
                        const jy = rift.y + Math.sin(jitterAng) * 28;
                        expanded.push({
                            enemyType: sp.enemyType,
                            x: Math.round(isPointClearOfWalls(jx, jy, 26, walls) ? jx : rift.x),
                            y: Math.round(isPointClearOfWalls(jx, jy, 26, walls) ? jy : rift.y),
                            spawnerIndex: spIdx,
                            isBoss: false
                        });
                    }
                }
            }
            return {
                wave: waveNum,
                label: label,
                isBossWave: !!isBossWave,
                spawns: spawnSpecs,
                enemies: expanded
            };
        }

        const waves = [
            buildWave(1, 'Wave 1 — Frost Scouting Party', false, [
                { enemyType: 'snowman', count: 6 },
                { enemyType: 'ghost', count: 4 }
            ]),
            buildWave(2, 'Wave 2 — Glacial Rampage', false, [
                { enemyType: 'yeti', count: 6 },
                { enemyType: 'snowman', count: 6 }
            ]),
            buildWave(3, 'Wave 3 — Blizzard Onslaught', false, [
                { enemyType: 'yeti', count: 8 },
                { enemyType: 'ghost', count: 6 },
                { enemyType: 'snowman', count: 4 }
            ]),
            buildWave(4, 'Final Wave — Timothy, Leader of the Yetis', true, [
                { enemyType: 'boss_snow', count: 1, isBoss: true },
                { enemyType: 'snowman', count: 4 }
            ])
        ];

        // Shimmering Ice Floor Patches (hazards)
        const hazards = [];
        const patchCandidates = [
            { x: 0, y: 0, r: 145 },
            { x: -640, y: 0, r: 110 },
            { x: 640, y: 0, r: 110 },
            { x: 0, y: -320, r: 115 },
            { x: -240, y: 260, r: 95 },
            { x: 240, y: 260, r: 95 }
        ];
        for (let i = 0; i < patchCandidates.length; i++) {
            const pc = patchCandidates[i];
            const px = pc.x + Math.round(randRange(rng, -45, 45));
            const py = pc.y + Math.round(randRange(rng, -40, 40));
            if (
                isPointClearOfWalls(px, py, 55, walls) &&
                distSq(px, py, spawn.x, spawn.y) > 170 * 170 &&
                distSq(px, py, exitPortal.x, exitPortal.y) > 170 * 170
            ) {
                hazards.push({
                    id: 'ice_patch_' + hazards.length,
                    type: 'ice_patch',
                    x: px,
                    y: py,
                    r: pc.r
                });
            }
        }

        // Frozen breakable pots arranged cleanly around the cavern perimeter
        const pots = [];
        const perimeterTiles = [];
        for (let gy = 2; gy < rows - 2; gy++) {
            for (let gx = 2; gx < cols - 2; gx++) {
                if (grid.hasAdjacentWall4(gx, gy)) {
                    const wc = grid.toWorldCenter(gx, gy);
                    if (
                        isPointClearOfWalls(wc.x, wc.y, 30, walls) &&
                        distSq(wc.x, wc.y, spawn.x, spawn.y) > 160 * 160 &&
                        distSq(wc.x, wc.y, exitPortal.x, exitPortal.y) > 160 * 160 &&
                        distSq(wc.x, wc.y, bossSpawn.x, bossSpawn.y) > 180 * 180
                    ) {
                        perimeterTiles.push(wc);
                    }
                }
            }
        }
        // Deterministically shuffle perimeter tiles & pick 18 well-spaced spots
        for (let i = perimeterTiles.length - 1; i > 0; i--) {
            const j = Math.floor(rng() * (i + 1));
            const tmp = perimeterTiles[i];
            perimeterTiles[i] = perimeterTiles[j];
            perimeterTiles[j] = tmp;
        }
        for (let i = 0; i < perimeterTiles.length && pots.length < 18; i++) {
            const pt = perimeterTiles[i];
            let tooClose = false;
            for (let k = 0; k < pots.length; k++) {
                if (distSq(pt.x, pt.y, pots[k].x, pots[k].y) < 160 * 160) {
                    tooClose = true;
                    break;
                }
            }
            if (!tooClose) {
                pots.push({
                    id: 'pot_snow_' + pots.length,
                    x: Math.round(pt.x),
                    y: Math.round(pt.y),
                    variant: 'ice',
                    hp: 20
                });
            }
        }

        // Ambient Ice Cavern Props (rifts, snowdrifts, crystals, frost lanterns)
        const props = [];
        for (let i = 0; i < waveSpawners.length; i++) {
            props.push({
                x: waveSpawners[i].x,
                y: waveSpawners[i].y,
                type: 'frozen_rift',
                scale: 1.35,
                phase: Number((i * 1.57).toFixed(2))
            });
        }
        for (let i = 0; i < 36; i++) {
            const px = randRange(rng, bossRoom.x + 80, bossRoom.x + bossRoom.w - 80);
            const py = randRange(rng, bossRoom.y + 80, bossRoom.y + bossRoom.h - 80);
            if (isPointClearOfWalls(px, py, 32, walls)) {
                props.push({
                    x: Math.round(px),
                    y: Math.round(py),
                    type: pick(rng, ['snowdrift', 'ice_crystal', 'frost_lantern', 'icicle_cluster']),
                    scale: Number(randRange(rng, 0.8, 1.35).toFixed(2)),
                    phase: Number((rng() * Math.PI * 2).toFixed(2))
                });
            }
        }

        return {
            id: 'snow',
            seed: seed >>> 0,
            name: 'Frozen Cavern',
            tileSize: tileSize,
            theme: {
                floorColor: '#c9e4f6',
                wallColor: '#3b6485',
                wallTopColor: '#6fa3cc',
                accentColor: '#38bdf8',
                ambientParticle: 'snow_flake',
                bgColor: '#13263a'
            },
            spawn: spawn,
            exitPortal: exitPortal,
            bossRoom: bossRoom,
            rooms: rooms,
            walls: walls,
            hazards: hazards,
            pots: pots,
            props: props,
            enemySpawns: [], // Empty initially: Snow Cavern uses wave combat!
            waves: waves,
            waveSpawners: waveSpawners,
            bossSpawn: bossSpawn
        };
    }

    // =========================================================================
    // 8. DUNGEON 3: ELF — BRANCHING WORLD-TREE DUNGEON -> HEART OF THE TREE
    // =========================================================================

    function generateElfDungeon(seed) {
        const rng = mulberry32(deriveSeed(seed, 'dungeon_elf'));
        const tileSize = 110;
        const cols = 52;
        const rows = 46;
        const originX = -Math.floor((cols * tileSize) / 2);
        const originY = -Math.floor((rows * tileSize) / 2);

        const grid = createTileGrid(cols, rows, tileSize, originX, originY);
        const rooms = [];
        const nodes = [];

        function addTreeNode(id, gx, gy, gw, gh, kind) {
            const rid = nodes.length;
            const c = grid.carveRect(gx, gy, gw, gh, rid);
            const wr = grid.toWorldRect(c.gx, c.gy, c.gw, c.gh);
            const node = {
                id: id,
                kind: kind,
                x: wr.x,
                y: wr.y,
                w: wr.w,
                h: wr.h,
                gx: c.gx,
                gy: c.gy,
                gw: c.gw,
                gh: c.gh,
                cx: c.gx + Math.floor(c.gw / 2),
                cy: c.gy + Math.floor(c.gh / 2)
            };
            nodes.push(node);
            rooms.push({ id: id, x: wr.x, y: wr.y, w: wr.w, h: wr.h, kind: kind });
            return node;
        }

        function addBranch(id, ax, ay, bx, by, width, horizFirst) {
            const rid = nodes.length;
            const legs = grid.carveCorridorL(ax, ay, bx, by, width, horizFirst, rid);
            for (let i = 0; i < legs.length; i++) {
                const c = legs[i];
                const wr = grid.toWorldRect(c.gx, c.gy, c.gw, c.gh);
                rooms.push({
                    id: id + '_' + i,
                    x: wr.x,
                    y: wr.y,
                    w: wr.w,
                    h: wr.h,
                    kind: 'branch'
                });
            }
        }

        // 1. Root Trunk (Bottom-Center, Start)
        const nRoot = addTreeNode('elf_root_trunk', 24, 38, 4, 6, 'start');

        // 2. Great Trunk Junction (Splits into Left, Center, Right Ascending Boughs!)
        const nJunction = addTreeNode('elf_trunk_junction', 22, 29, 8, 5, 'combat');
        addBranch('trunk_stem', nRoot.cx, nRoot.cy, nJunction.cx, nJunction.cy, 3, false);

        // 3. Three Major Mid-Canopy Forks (Left, Center, Right)
        const nLeftFork = addTreeNode('elf_left_fork', 10, 21, 5, 5, 'combat');
        const nCenterFork = addTreeNode('elf_center_fork', 23, 19, 6, 5, 'combat');
        const nRightFork = addTreeNode('elf_right_fork', 37, 21, 5, 5, 'combat');

        addBranch('bough_left', nJunction.gx + 1, nJunction.cy, nLeftFork.cx, nLeftFork.cy, 2, true);
        addBranch('bough_center', nJunction.cx, nJunction.gy + 1, nCenterFork.cx, nCenterFork.cy, 2, false);
        addBranch('bough_right', nJunction.gx + nJunction.gw - 2, nJunction.cy, nRightFork.cx, nRightFork.cy, 2, true);

        // 4. Lower Outer Sub-Branches -> Dead-End Treasure Twigs (gives unmistakable tree canopy!)
        const leftTwigY = randInt(rng, 27, 30);
        const rightTwigY = randInt(rng, 27, 30);
        const nTwigLeft = addTreeNode('elf_twig_sw', 3, leftTwigY, 4, 4, 'treasure');
        const nTwigRight = addTreeNode('elf_twig_se', 45, rightTwigY, 4, 4, 'treasure');

        addBranch('sub_twig_sw', nLeftFork.cx, nLeftFork.cy, nTwigLeft.cx, nTwigLeft.cy, 2, true);
        addBranch('sub_twig_se', nRightFork.cx, nRightFork.cy, nTwigRight.cx, nTwigRight.cy, 2, true);

        // 5. Three Upper Canopy Crown Tips (gx = 10, 26, 42) — ONE randomly hosts the Heart of the Tree!
        const heartChoice = randInt(rng, 0, 2); // 0 = Left Crown, 1 = Center Crown, 2 = Right Crown
        const crownConfigs = [
            { idx: 0, name: 'left', parent: nLeftFork, tipX: 9, heartX: 5 },
            { idx: 1, name: 'center', parent: nCenterFork, tipX: 25, heartX: 21 },
            { idx: 2, name: 'right', parent: nRightFork, tipX: 41, heartX: 37 }
        ];

        let heartNode = null;
        const treasureNodes = [nTwigLeft, nTwigRight];

        for (let i = 0; i < crownConfigs.length; i++) {
            const cfg = crownConfigs[i];
            if (i === heartChoice) {
                // Luminous Heart of the Tree Sanctuary (~990x880 = 9x8 tiles)
                heartNode = addTreeNode('elf_heart_of_tree', cfg.heartX, 3, 9, 8, 'heart');
                addBranch(
                    'bough_to_heart',
                    cfg.parent.cx,
                    cfg.parent.gy + 1,
                    heartNode.cx,
                    heartNode.gy + heartNode.gh - 1,
                    2,
                    false
                );
            } else {
                // Upper Canopy Treasure Alcove (4x4 tiles)
                const alcoveY = randInt(rng, 9, 12);
                const alcove = addTreeNode('elf_canopy_alcove_' + cfg.name, cfg.tipX - 2, alcoveY, 4, 4, 'treasure');
                treasureNodes.push(alcove);
                addBranch(
                    'sub_canopy_' + cfg.name,
                    cfg.parent.cx,
                    cfg.parent.gy + 1,
                    alcove.cx,
                    alcove.cy,
                    2,
                    i === 1 ? false : true
                );
            }
        }

        // Optional mid-canopy side blossom spur off Center Fork (opposite side of Heart for rich exploration!)
        const spurDir = heartChoice === 0 ? 1 : (heartChoice === 2 ? -1 : (rng() < 0.5 ? -1 : 1));
        const spurX = spurDir < 0 ? 17 : 31;
        const nSpur = addTreeNode('elf_canopy_spur', spurX, 14, 3, 3, 'treasure');
        treasureNodes.push(nSpur);
        addBranch('sub_spur_mid', nCenterFork.cx, nCenterFork.cy, nSpur.cx, nSpur.cy, 2, true);

        // Ancient Bark Pillars inside spacious junctions & Heart Sanctuary corners
        grid.setPillar(nJunction.gx + 2, nJunction.gy + 2, 1, 1);
        grid.setPillar(nJunction.gx + 5, nJunction.gy + 2, 1, 1);
        grid.setPillar(heartNode.gx + 2, heartNode.gy + 2, 1, 1);
        grid.setPillar(heartNode.gx + 6, heartNode.gy + 2, 1, 1);
        grid.setPillar(heartNode.gx + 2, heartNode.gy + 5, 1, 1);
        grid.setPillar(heartNode.gx + 6, heartNode.gy + 5, 1, 1);

        const wallRes = grid.buildWalls('bark_wall', 'bark_pillar');
        const walls = wallRes.walls;

        // Spawn & Exit Portal in the Root Trunk (bottom)
        const rootCenter = grid.toWorldCenter(nRoot.cx, nRoot.cy);
        const spawn = { x: rootCenter.x, y: nRoot.y + tileSize * 2.2 };
        const exitPortal = {
            x: rootCenter.x,
            y: nRoot.y + nRoot.h - tileSize * 1.15,
            r: 52
        };

        const bossRoom = {
            x: heartNode.x,
            y: heartNode.y,
            w: heartNode.w,
            h: heartNode.h,
            centerX: Math.round(heartNode.x + heartNode.w / 2),
            centerY: Math.round(heartNode.y + heartNode.h / 2)
        };

        // Sylvara, Guardian of the Heart stands before the luminous Emerald Heart tree
        const bossSpawn = {
            x: bossRoom.centerX,
            y: bossRoom.centerY - 105,
            enemyType: 'boss_elf'
        };

        // Populate Elf Archers & Elf Warriors across trunk junction, bough forks & alcoves
        const enemySpawns = [];
        const elfSpawnPlans = [
            { node: nJunction, types: ['elf_warrior', 'elf_archer', 'elf_warrior', 'elf_archer'] },
            { node: nLeftFork, types: ['elf_archer', 'elf_warrior', 'elf_archer'] },
            { node: nCenterFork, types: ['elf_warrior', 'elf_archer', 'elf_warrior', 'elf_archer'] },
            { node: nRightFork, types: ['elf_archer', 'elf_warrior', 'elf_archer'] }
        ];
        for (let t = 0; t < treasureNodes.length; t++) {
            elfSpawnPlans.push({
                node: treasureNodes[t],
                types: t % 2 === 0 ? ['elf_archer', 'elf_warrior'] : ['elf_warrior']
            });
        }

        for (let p = 0; p < elfSpawnPlans.length; p++) {
            const plan = elfSpawnPlans[p];
            const nd = plan.node;
            for (let i = 0; i < plan.types.length; i++) {
                let placed = null;
                for (let tries = 0; tries < 40; tries++) {
                    const ex = randRange(rng, nd.x + 65, nd.x + nd.w - 65);
                    const ey = randRange(rng, nd.y + 65, nd.y + nd.h - 65);
                    if (!isPointClearOfWalls(ex, ey, 38, walls)) continue;
                    let overlap = false;
                    for (let k = 0; k < enemySpawns.length; k++) {
                        if (distSq(ex, ey, enemySpawns[k].x, enemySpawns[k].y) < 82 * 82) {
                            overlap = true;
                            break;
                        }
                    }
                    if (!overlap) {
                        placed = { x: Math.round(ex), y: Math.round(ey) };
                        break;
                    }
                }
                if (placed) {
                    enemySpawns.push({
                        x: placed.x,
                        y: placed.y,
                        enemyType: plan.types[i],
                        roomId: nd.id
                    });
                }
            }
        }

        // Glowing Bark Pots (abundant in Treasure Alcoves + scattered on branches)
        const pots = [];
        function addBarkPot(px, py) {
            if (!isPointClearOfWalls(px, py, 26, walls)) return;
            if (distSq(px, py, spawn.x, spawn.y) < 110 * 110) return;
            if (distSq(px, py, exitPortal.x, exitPortal.y) < 110 * 110) return;
            if (distSq(px, py, bossSpawn.x, bossSpawn.y) < 140 * 140) return;
            for (let i = 0; i < pots.length; i++) {
                if (distSq(px, py, pots[i].x, pots[i].y) < 52 * 52) return;
            }
            pots.push({
                id: 'pot_elf_' + pots.length,
                x: Math.round(px),
                y: Math.round(py),
                variant: 'bark',
                hp: 20
            });
        }

        // Pack Treasure Alcoves with bark pots + glowing emerald crystals
        const props = [];
        for (let t = 0; t < treasureNodes.length; t++) {
            const nd = treasureNodes[t];
            const potCount = nd.gw >= 4 ? 4 : 2;
            for (let k = 0; k < potCount; k++) {
                const ang = (k / potCount) * Math.PI * 2 + 0.4;
                addBarkPot(
                    nd.x + nd.w / 2 + Math.cos(ang) * (nd.w * 0.28),
                    nd.y + nd.h / 2 + Math.sin(ang) * (nd.h * 0.28)
                );
            }
            props.push({
                x: Math.round(nd.x + nd.w / 2),
                y: Math.round(nd.y + nd.h / 2),
                type: 'emerald_crystal',
                scale: 1.25,
                phase: Number((t * 1.1).toFixed(2))
            });
        }

        // Extra pots along combat forks & Heart edges
        const extraPotNodes = [nJunction, nLeftFork, nCenterFork, nRightFork, heartNode];
        for (let i = 0; i < extraPotNodes.length; i++) {
            const nd = extraPotNodes[i];
            addBarkPot(nd.x + 54, nd.y + 54);
            addBarkPot(nd.x + nd.w - 54, nd.y + 54);
        }

        // Centerpiece Emerald Heart Tree in the Heart of the Tree chamber!
        props.push({
            x: bossRoom.centerX,
            y: bossRoom.centerY,
            type: 'emerald_heart_tree',
            scale: 2.2,
            phase: 0
        });

        // Firefly lanterns, hanging vines & glowing mushrooms throughout the World-Tree
        for (let i = 0; i < nodes.length; i++) {
            const nd = nodes[i];
            const lanternSpots = [
                [nd.x + 48, nd.y + 48],
                [nd.x + nd.w - 48, nd.y + nd.h - 48]
            ];
            for (let l = 0; l < lanternSpots.length; l++) {
                if (isPointClearOfWalls(lanternSpots[l][0], lanternSpots[l][1], 22, walls)) {
                    props.push({
                        x: Math.round(lanternSpots[l][0]),
                        y: Math.round(lanternSpots[l][1]),
                        type: 'firefly_lantern',
                        scale: nd.kind === 'heart' ? 1.3 : 1.0,
                        phase: Number((rng() * Math.PI * 2).toFixed(2))
                    });
                }
            }
            const floraCount = nd.kind === 'heart' ? 8 : 3;
            for (let f = 0; f < floraCount; f++) {
                const fx = randRange(rng, nd.x + 55, nd.x + nd.w - 55);
                const fy = randRange(rng, nd.y + 55, nd.y + nd.h - 55);
                if (isPointClearOfWalls(fx, fy, 24, walls)) {
                    props.push({
                        x: Math.round(fx),
                        y: Math.round(fy),
                        type: pick(rng, ['hanging_vine', 'glowing_mushroom', 'root_arch']),
                        scale: Number(randRange(rng, 0.85, 1.3).toFixed(2)),
                        phase: Number((rng() * Math.PI * 2).toFixed(2))
                    });
                }
            }
        }

        return {
            id: 'elf',
            seed: seed >>> 0,
            name: 'World-Tree Hollow',
            tileSize: tileSize,
            theme: {
                floorColor: '#5c4632',
                wallColor: '#264225',
                wallTopColor: '#3a6b35',
                accentColor: '#4ade80',
                ambientParticle: 'firefly',
                bgColor: '#0e1d12'
            },
            spawn: spawn,
            exitPortal: exitPortal,
            bossRoom: bossRoom,
            rooms: rooms,
            walls: walls,
            hazards: [],
            pots: pots,
            props: props,
            enemySpawns: enemySpawns,
            waves: [],
            waveSpawners: [],
            bossSpawn: bossSpawn
        };
    }

    // =========================================================================
    // 9. DUNGEON 4: MAGMA — OBSIDIAN CALDERA (ISLANDS, BRIDGES & GEYSERS)
    // =========================================================================

    function generateMagmaDungeon(seed) {
        const rng = mulberry32(deriveSeed(seed, 'dungeon_magma'));
        const tileSize = 110;
        const cols = 54;
        const rows = 44;
        const originX = -Math.floor((cols * tileSize) / 2);
        const originY = -Math.floor((rows * tileSize) / 2);

        const grid = createTileGrid(cols, rows, tileSize, originX, originY);
        const roomMetaList = [];
        const mirror = rng() < 0.5 ? 1 : -1;

        function mirrorGx(gx, gw) {
            if (mirror > 0) return gx;
            return cols - gx - gw;
        }

        function registerMeta(id, kind) {
            const rid = roomMetaList.length;
            roomMetaList.push({ id: id, kind: kind });
            return rid;
        }

        /**
         * Carves a jagged obsidian island (core slab + asymmetric volcanic shelf ledges)
         * completely aligned to the 110px tile grid!
         */
        function carveJaggedIsland(id, rawGx, gy, gw, gh, kind) {
            const gx = mirrorGx(rawGx, gw);
            const rid = registerMeta(id, kind);
            const core = grid.carveRect(gx, gy, gw, gh, rid);

            // Carve jagged rocky shelves protruding 1-2 tiles on sides (staying safely inside margins)
            const ledgeTopW = Math.max(2, Math.floor(gw * 0.5));
            const ledgeTopX = gx + randInt(rng, 1, Math.max(1, gw - ledgeTopW - 1));
            grid.carveRect(ledgeTopX, gy - 1, ledgeTopW, 1, rid);

            const ledgeBotW = Math.max(2, Math.floor(gw * 0.5));
            const ledgeBotX = gx + randInt(rng, 1, Math.max(1, gw - ledgeBotW - 1));
            grid.carveRect(ledgeBotX, gy + gh, ledgeBotW, 1, rid);

            const ledgeSideH = Math.max(2, Math.floor(gh * 0.5));
            const ledgeLeftY = gy + randInt(rng, 1, Math.max(1, gh - ledgeSideH - 1));
            grid.carveRect(gx - 1, ledgeLeftY, 1, ledgeSideH, rid);

            const ledgeRightY = gy + randInt(rng, 1, Math.max(1, gh - ledgeSideH - 1));
            grid.carveRect(gx + gw, ledgeRightY, 1, ledgeSideH, rid);

            const wr = grid.toWorldRect(core.gx, core.gy, core.gw, core.gh);
            return {
                id: id,
                rid: rid,
                kind: kind,
                gx: core.gx,
                gy: core.gy,
                gw: core.gw,
                gh: core.gh,
                cx: core.gx + Math.floor(core.gw / 2),
                cy: core.gy + Math.floor(core.gh / 2),
                x: wr.x,
                y: wr.y,
                w: wr.w,
                h: wr.h
            };
        }

        function carveVolcanicBridge(id, islA, islB, horizFirst) {
            const rid = registerMeta(id, 'bridge');
            const legs = grid.carveCorridorL(islA.cx, islA.cy, islB.cx, islB.cy, 2, horizFirst, rid);
            return {
                id: id,
                rid: rid,
                legs: legs,
                midTile: legs.length > 0
                    ? {
                        gx: legs[0].gx + Math.floor(legs[0].gw / 2),
                        gy: legs[0].gy + Math.floor(legs[0].gh / 2)
                    }
                    : { gx: islA.cx, gy: islA.cy }
            };
        }

        // Sequence of 5 Dramatic Jagged Obsidian Islands ascending across the Caldera
        // Island 1: Basalt Landing (Start, Bottom-Left / mirrored Bottom-Right)
        const isl1 = carveJaggedIsland('magma_island_1', 6, 33, 6, 6, 'start');
        // Island 2: Ashen Outpost (Lower-Right / mirrored Lower-Left)
        const isl2 = carveJaggedIsland('magma_island_2', 22, 31, 7, 6, 'island');
        // Island 3: Caldera Crossroads (Mid-Far-Right / mirrored Mid-Far-Left)
        const isl3 = carveJaggedIsland('magma_island_3', 38, 22, 7, 7, 'island');
        // Island 4: Smoldering Spire (Upper-Left / mirrored Upper-Right)
        const isl4 = carveJaggedIsland('magma_island_4', 15, 16, 7, 6, 'island');
        // Island 5: Grand Obsidian Crucible Platform (Summit Boss Arena, 10x9 tiles = 1100x990)
        const isl5 = carveJaggedIsland('magma_crucible_boss', 26, 4, 10, 9, 'boss');

        // Narrow Volcanic Stone Bridges (2 tiles = 220px wide over glowing magma abyss!)
        const br1 = carveVolcanicBridge('magma_bridge_1', isl1, isl2, true);
        const br2 = carveVolcanicBridge('magma_bridge_2', isl2, isl3, true);
        const br3 = carveVolcanicBridge('magma_bridge_3', isl3, isl4, false);
        const br4 = carveVolcanicBridge('magma_bridge_4', isl4, isl5, false);

        // Glowing Basalt Rune Pillars on Islands 2, 3, 4 & Boss Crucible Corners
        grid.setPillar(isl2.gx + 2, isl2.gy + 2, 1, 1);
        grid.setPillar(isl2.gx + 4, isl2.gy + 3, 1, 1);

        grid.setPillar(isl3.gx + 2, isl3.gy + 2, 1, 1);
        grid.setPillar(isl3.gx + 4, isl3.gy + 4, 1, 1);

        grid.setPillar(isl4.gx + 2, isl4.gy + 2, 1, 1);
        grid.setPillar(isl4.gx + 4, isl4.gy + 3, 1, 1);

        grid.setPillar(isl5.gx + 2, isl5.gy + 2, 1, 1);
        grid.setPillar(isl5.gx + 7, isl5.gy + 2, 1, 1);
        grid.setPillar(isl5.gx + 2, isl5.gy + 6, 1, 1);
        grid.setPillar(isl5.gx + 7, isl5.gy + 6, 1, 1);

        // Walls: Non-walkable abyss border tiles get style `'lava_void'`; pillars get `'obsidian_pillar'`
        const wallRes = grid.buildWalls('lava_void', 'obsidian_pillar');
        const walls = wallRes.walls;

        // Exact non-overlapping merged island & bridge floor rects
        const rooms = grid.buildMergedFloorRects(roomMetaList);

        // Spawn & Exit Portal on Island 1 (safe from geysers & monsters)
        const startCenter = grid.toWorldCenter(isl1.cx, isl1.cy);
        const spawn = { x: startCenter.x, y: startCenter.y - 30 };
        const exitPortal = {
            x: startCenter.x,
            y: isl1.y + isl1.h - tileSize * 1.15,
            r: 52
        };

        const bossRoom = {
            x: isl5.x - tileSize,
            y: isl5.y - tileSize,
            w: isl5.w + tileSize * 2,
            h: isl5.h + tileSize * 2,
            centerX: Math.round(isl5.x + isl5.w / 2),
            centerY: Math.round(isl5.y + isl5.h / 2)
        };

        // Gabe, Lord of the Moltens awaits on the Obsidian Crucible Platform
        const bossSpawn = {
            x: bossRoom.centerX,
            y: bossRoom.centerY - 40,
            enemyType: 'boss_magma'
        };

        // ---------------------------------------------------------------------
        // Hazards: Timed Periodic Lava Geysers + Glowing Lava Abyss Borders
        // ---------------------------------------------------------------------
        const hazards = [];
        let geyserIdx = 0;

        function addGeyser(gx, gy) {
            const wc = grid.toWorldCenter(gx, gy);
            if (!isPointClearOfWalls(wc.x, wc.y, 44, walls)) return;
            if (distSq(wc.x, wc.y, spawn.x, spawn.y) < 180 * 180) return;
            if (distSq(wc.x, wc.y, exitPortal.x, exitPortal.y) < 180 * 180) return;
            if (distSq(wc.x, wc.y, bossSpawn.x, bossSpawn.y) < 170 * 170) return;
            for (let i = 0; i < hazards.length; i++) {
                if (hazards[i].type === 'lava_geyser' && distSq(wc.x, wc.y, hazards[i].x, hazards[i].y) < 150 * 150) {
                    return;
                }
            }
            hazards.push({
                id: 'geyser_' + geyserIdx,
                type: 'lava_geyser',
                x: Math.round(wc.x),
                y: Math.round(wc.y),
                r: 58,
                period: 4.5,
                activeDuration: 1.2,
                phaseOffset: Number(((geyserIdx * 1.125) % 4.5).toFixed(2))
            });
            geyserIdx++;
        }

        // Geysers on Islands 2, 3, 4 (avoiding pillar tiles)
        const combatIslands = [isl2, isl3, isl4];
        for (let i = 0; i < combatIslands.length; i++) {
            const isl = combatIslands[i];
            addGeyser(isl.gx + 1, isl.gy + 1);
            addGeyser(isl.gx + isl.gw - 2, isl.gy + 1);
            addGeyser(isl.cx, isl.gy + isl.gh - 2);
        }

        // Bridge approach / mid-bridge geysers (timed dodge challenges!)
        const bridges = [br1, br2, br3, br4];
        for (let i = 0; i < bridges.length; i++) {
            addGeyser(bridges[i].midTile.gx, bridges[i].midTile.gy);
        }

        // Outer Crucible Arena perimeter geysers (keep center boss zone clear)
        addGeyser(isl5.gx + 4, isl5.gy + 1);
        addGeyser(isl5.gx + 5, isl5.gy + isl5.gh - 2);
        addGeyser(isl5.gx + 1, isl5.cy);
        addGeyser(isl5.gx + isl5.gw - 2, isl5.cy);

        // Expose bordering molten lava abyss rects as `'lava_void'` visual hazard zones
        // (Strictly outside walkable island/bridge floors so players never suffer phantom damage)
        for (let i = 0; i < wallRes.borderWalls.length; i++) {
            const bw = wallRes.borderWalls[i];
            hazards.push({
                id: 'lava_void_' + i,
                type: 'lava_void',
                x: bw.x,
                y: bw.y,
                w: bw.w,
                h: bw.h
            });
        }

        // Molten Monster Guards on Islands 2, 3, and 4
        const enemySpawns = [];
        const magmaPlans = [
            { island: isl2, count: 4 },
            { island: isl3, count: 5 },
            { island: isl4, count: 6 }
        ];
        for (let p = 0; p < magmaPlans.length; p++) {
            const isl = magmaPlans[p].island;
            const count = magmaPlans[p].count;
            for (let i = 0; i < count; i++) {
                let placed = null;
                for (let tries = 0; tries < 40; tries++) {
                    const ex = randRange(rng, isl.x + 65, isl.x + isl.w - 65);
                    const ey = randRange(rng, isl.y + 65, isl.y + isl.h - 65);
                    if (!isPointClearOfWalls(ex, ey, 40, walls)) continue;
                    let overlap = false;
                    for (let k = 0; k < enemySpawns.length; k++) {
                        if (distSq(ex, ey, enemySpawns[k].x, enemySpawns[k].y) < 88 * 88) {
                            overlap = true;
                            break;
                        }
                    }
                    if (!overlap) {
                        placed = { x: Math.round(ex), y: Math.round(ey) };
                        break;
                    }
                }
                if (placed) {
                    enemySpawns.push({
                        x: placed.x,
                        y: placed.y,
                        enemyType: 'molten_monster',
                        roomId: isl.id
                    });
                }
            }
        }

        // Obsidian Pots along island ledges
        const pots = [];
        const potIslands = [isl2, isl3, isl4, isl5];
        for (let i = 0; i < potIslands.length; i++) {
            const isl = potIslands[i];
            const spots = [
                [isl.x + 48, isl.y + 48],
                [isl.x + isl.w - 48, isl.y + 48],
                [isl.x + 48, isl.y + isl.h - 48],
                [isl.x + isl.w - 48, isl.y + isl.h - 48]
            ];
            for (let s = 0; s < spots.length; s++) {
                const px = spots[s][0];
                const py = spots[s][1];
                if (
                    isPointClearOfWalls(px, py, 26, walls) &&
                    distSq(px, py, bossSpawn.x, bossSpawn.y) > 150 * 150
                ) {
                    pots.push({
                        id: 'pot_magma_' + pots.length,
                        x: Math.round(px),
                        y: Math.round(py),
                        variant: 'obsidian',
                        hp: 20
                    });
                }
            }
        }

        // Props: Basalt runes, magma cracks, ember braziers, plus bubbling lava in the abyss!
        const props = [];
        const allIslands = [isl1, isl2, isl3, isl4, isl5];
        for (let i = 0; i < allIslands.length; i++) {
            const isl = allIslands[i];
            const count = isl.kind === 'boss' ? 8 : 4;
            for (let k = 0; k < count; k++) {
                const px = randRange(rng, isl.x + 55, isl.x + isl.w - 55);
                const py = randRange(rng, isl.y + 55, isl.y + isl.h - 55);
                if (isPointClearOfWalls(px, py, 24, walls)) {
                    props.push({
                        x: Math.round(px),
                        y: Math.round(py),
                        type: pick(rng, ['basalt_rune', 'magma_crack', 'ember_brazier']),
                        scale: Number(randRange(rng, 0.85, 1.3).toFixed(2)),
                        phase: Number((rng() * Math.PI * 2).toFixed(2))
                    });
                }
            }
        }

        // Decorative lava bubbles floating in the molten lava void surrounding bridges & islands
        for (let i = 0; i < wallRes.borderWalls.length && i < 28; i++) {
            const bw = wallRes.borderWalls[i];
            props.push({
                x: Math.round(bw.x + randRange(rng, 24, Math.max(25, bw.w - 24))),
                y: Math.round(bw.y + randRange(rng, 24, Math.max(25, bw.h - 24))),
                type: 'lava_bubble',
                scale: Number(randRange(rng, 0.75, 1.4).toFixed(2)),
                phase: Number((rng() * Math.PI * 2).toFixed(2))
            });
        }

        return {
            id: 'magma',
            seed: seed >>> 0,
            name: 'Obsidian Caldera',
            tileSize: tileSize,
            theme: {
                floorColor: '#2c2529',
                wallColor: '#b8320a',
                wallTopColor: '#ea580c',
                accentColor: '#f97316',
                ambientParticle: 'ember',
                bgColor: '#3a0d05'
            },
            spawn: spawn,
            exitPortal: exitPortal,
            bossRoom: bossRoom,
            rooms: rooms,
            walls: walls,
            hazards: hazards,
            pots: pots,
            props: props,
            enemySpawns: enemySpawns,
            waves: [],
            waveSpawners: [],
            bossSpawn: bossSpawn
        };
    }

    // =========================================================================
    // 10. UNIFIED DUNGEON DISPATCHER
    // =========================================================================

    function generateDungeon(dungeonId, seed) {
        const safeSeed = (seed == null ? 42 : seed) >>> 0;
        switch (dungeonId) {
            case 'desert':
                return generateDesertDungeon(safeSeed);
            case 'snow':
                return generateSnowDungeon(safeSeed);
            case 'elf':
                return generateElfDungeon(safeSeed);
            case 'magma':
                return generateMagmaDungeon(safeSeed);
            default:
                throw new Error('Unknown dungeonId: ' + dungeonId);
        }
    }

    // =========================================================================
    // PUBLIC API
    // =========================================================================

    return {
        mulberry32: mulberry32,
        resolveCircleWalls: resolveCircleWalls,
        resolveCircleCircle: resolveCircleCircle,
        isPointClearOfWalls: isPointClearOfWalls,
        TOWN_BOUNDS: TOWN_BOUNDS,
        TOWN_BUILDINGS: TOWN_BUILDINGS,
        DUNGEON_IDS: DUNGEON_IDS,
        getBiomeAt: getBiomeAt,
        generateOverworld: generateOverworld,
        generateDungeon: generateDungeon
    };
}));
