/**
 * Multiplayer Adventure Game — Client Combat, Movement, FX & Save Engine
 *
 * Browser module exposing `window.CombatEngine` (with UMD CommonJS fallback for testing).
 * Depends on `window.GameData` (`docs/shared/gameData.js`) and `window.DungeonGen` (`docs/shared/dungeonGen.js`).
 *
 * Responsibilities:
 *  - Ultra-responsive local WASD/Arrow movement, wall/fountain collision & boundary clamping
 *  - Upgraded WASD-directional Dash (Shift) with invulnerability frames, afterimages & forward fallback
 *  - Pure-radian mouse-swing weapon/tool physics with click-swing assist & blade trail ring buffer
 *  - Zero-lag optimistic hit detection (enemies, dungeon pots, overworld trees & ore veins)
 *  - 25 Hz throttled position sync + instant dash/melee_hit packet emission
 *  - Framerate-independent exponential smoothing for remote players, enemies & projectiles
 *  - Fixed-cap swap-pop FX pools (particles, floating texts, dash afterimages, lightning arcs, shockwaves)
 *  - 1:1 client stat derivation mirroring server formulas
 *  - Versioned `SaveManager` backed by safe `localStorage` JSON serialization
 */
(function (root, factory) {
    if (typeof module === 'object' && module.exports) {
        module.exports = factory(root);
    } else {
        root.CombatEngine = factory(root);
    }
}(typeof globalThis !== 'undefined' ? globalThis : (typeof self !== 'undefined' ? self : this), function (root) {
    'use strict';

    // =========================================================================
    // CONSTANTS & POOL CAPS
    // =========================================================================

    const CONSTANTS = Object.freeze({
        MAX_PARTICLES: 450,
        MAX_FLOATING_TEXTS: 120,
        MAX_AFTERIMAGES: 40,
        MAX_LIGHTNING_ARCS: 24,
        MAX_SHOCKWAVES: 24,
        WEAPON_TRAIL_MAX: 8,
        WEAPON_TRAIL_MAX_AGE: 0.16,
        SWING_HISTORY_MAX: 8,
        SYNC_RATE_HZ: 25,
        SYNC_INTERVAL: 1 / 25,
        INTERP_RATE: 16,
        ANGLE_INTERP_RATE: 18,
        SNAP_DISTANCE: 260,
        SNAP_DISTANCE_SQ: 260 * 260,
        LOCAL_SNAP_DISTANCE_SQ: 340 * 340,
        AFTERIMAGE_INTERVAL: 0.035,
        REMOTE_AFTERIMAGE_INTERVAL: 0.045,
        BASE_HIT_COOLDOWN: 0.22,
        MIN_SWING_SPEED: 2.5,
        CLICK_SWING_DURATION: 0.22,
        DASH_BUFFER_WINDOW: 0.10,
        LOCAL_HIT_DEDUP_WINDOW: 0.45,
        SAVE_SCHEMA_VERSION: 'v2_mp_adv',
        DEFAULT_SAVE_KEY: 'mp_adventure_profile_v2_mp_adv'
    });

    const TWO_PI = Math.PI * 2;

    // Reusable zero-allocation scratch structures
    const _colliderScratch = { x: 0, y: 0, r: 20 };
    const _bladeCircles = [];
    for (let i = 0; i < 8; i++) {
        _bladeCircles.push({ x: 0, y: 0 });
    }
    const _seenIds = new Set();

    // =========================================================================
    // DEPENDENCY ACCESSORS & MATH HELPERS
    // =========================================================================

    function getGameData() {
        return root.GameData || (typeof window !== 'undefined' ? window.GameData : null) || null;
    }

    function getDungeonGen() {
        return root.DungeonGen || (typeof window !== 'undefined' ? window.DungeonGen : null) || null;
    }

    function getWorldConfig() {
        const gd = getGameData();
        return (gd && gd.WORLD_CONFIG) ? gd.WORLD_CONFIG : {
            TOWN_BOUNDS: { minX: -1050, maxX: 1050, minY: -850, maxY: 850 },
            OVERWORLD_LIMIT: 6800,
            PLAYER_SIZE: 20,
            PLAYER_BASE_SPEED: 240,
            PLAYER_BASE_HP: 120,
            PLAYER_BASE_MANA: 100,
            PLAYER_BASE_STAMINA: 100,
            PLAYER_HP_REGEN: 2.5,
            TOWN_HP_REGEN_MULT: 5,
            PLAYER_MANA_REGEN: 8,
            PLAYER_STAMINA_REGEN: 22,
            DASH_DURATION: 0.26,
            DASH_IFRAME_DURATION: 0.36,
            DASH_SPEED: 760,
            DASH_STAMINA_COST: 25,
            DASH_COOLDOWN: 0.9,
            RESPAWN_POS: { x: 0, y: 0 }
        };
    }

    function normalizeAngle(angle) {
        let a = (angle + Math.PI) % TWO_PI;
        if (a < 0) a += TWO_PI;
        return a - Math.PI;
    }

    function clamp(v, lo, hi) {
        return v < lo ? lo : (v > hi ? hi : v);
    }

    function distSq(ax, ay, bx, by) {
        const dx = ax - bx;
        const dy = ay - by;
        return dx * dx + dy * dy;
    }

    function readKey(keys, names) {
        if (!keys) return false;
        for (let i = 0; i < names.length; i++) {
            if (keys[names[i]]) return true;
        }
        return false;
    }

    function sendPacketSafe(server, packet) {
        if (!server) return false;
        if (server.connected === false) return false;
        if (typeof server.send_packet === 'function') {
            return server.send_packet(packet);
        }
        if (typeof server.sendPacket === 'function') {
            return server.sendPacket(packet);
        }
        if (typeof server.send === 'function') {
            return server.send(packet);
        }
        return false;
    }

    // =========================================================================
    // 1. STATE FACTORY
    // =========================================================================

    function createCombatState() {
        const cfg = getWorldConfig();
        const radius = cfg.PLAYER_SIZE || 20;

        return {
            player: {
                x: cfg.RESPAWN_POS ? cfg.RESPAWN_POS.x : 0,
                y: cfg.RESPAWN_POS ? cfg.RESPAWN_POS.y : 0,
                vx: 0,
                vy: 0,
                radius: radius,
                r: 0,                  // Current weapon/facing angle in RADIANS
                aimAngle: 0,           // Target cursor angle in RADIANS
                swingVel: 0,           // Signed angular velocity (rad/s)
                swingSpeed: 0,         // Absolute angular velocity (rad/s)
                swingHistory: [],      // Recent swing samples (ring-capped at 8)
                activeSlot: 'weapon',  // 'weapon' | 'pickaxe' | 'axe'
                dashTimer: 0,
                invulnTimer: 0,
                dashCd: 0,
                dashMaxCd: cfg.DASH_COOLDOWN || 0.9,
                dashDirX: 1,
                dashDirY: 0,
                afterimageAccum: 0,
                walkPhase: 0,
                hitFlash: 0,
                hurtCooldown: 0,
                clickSwingTimer: 0,
                clickSwingDir: 1,
                hp: cfg.PLAYER_BASE_HP || 120,
                maxHp: cfg.PLAYER_BASE_HP || 120,
                mana: cfg.PLAYER_BASE_MANA || 100,
                maxMana: cfg.PLAYER_BASE_MANA || 100,
                stamina: cfg.PLAYER_BASE_STAMINA || 100,
                maxStamina: cfg.PLAYER_BASE_STAMINA || 100,
                dead: false,
                biome: 'town',
                onIce: false
            },

            // Entity interpolation & world sync containers
            remotePlayers: new Map(),
            enemies: new Map(),
            projectiles: [],
            drops: [],
            brokenPots: new Set(),
            depletedNodes: new Map(),
            nodeFx: new Map(),

            // Zone / dungeon metadata
            zone: 'overworld',
            dungeonId: null,
            dungeonCleared: false,
            waveInfo: null,
            worldTime: 0,

            // Fixed-cap FX pools (maintained via O(1) swap-pop)
            particles: [],
            floatingTexts: [],
            dashAfterimages: [],
            lightningArcs: [],
            shockwaves: [],

            // Ring buffer of last 8 blade tip world positions for swing arc trails
            weaponTrail: [],

            // Camera shake state
            screenShake: { x: 0, y: 0, intensity: 0 },

            // Per-target local melee cooldown map (targetId -> remaining seconds)
            hitCooldowns: new Map(),

            // Internal tracking & network throttle state
            syncTimer: 0,
            lastSyncSlot: 'weapon',
            simTime: 0,
            _lastDashInput: false,
            _lastClickInput: false,
            _dashBufferTimer: 0,
            _dashPredictLock: 0,
            _wrongToolTipCd: 0,
            _recentLocalHits: new Map(),
            _projectileMap: new Map(),
            _dropMap: new Map()
        };
    }

    /**
     * Cleanly resets zone-scoped entities & FX when entering/leaving a dungeon.
     */
    function resetZoneState(state, spawnPos, zone, dungeonId) {
        if (!state) return;
        state.zone = zone || 'overworld';
        state.dungeonId = dungeonId || null;
        state.dungeonCleared = false;
        state.waveInfo = null;

        state.remotePlayers.clear();
        state.enemies.clear();
        state.projectiles.length = 0;
        state._projectileMap.clear();
        state.drops.length = 0;
        state._dropMap.clear();
        state.brokenPots.clear();
        state.depletedNodes.clear();
        state.nodeFx.clear();
        state.hitCooldowns.clear();
        state._recentLocalHits.clear();
        state.weaponTrail.length = 0;
        state.dashAfterimages.length = 0;
        state.lightningArcs.length = 0;
        state.shockwaves.length = 0;

        if (spawnPos && Number.isFinite(spawnPos.x) && Number.isFinite(spawnPos.y)) {
            state.player.x = spawnPos.x;
            state.player.y = spawnPos.y;
            state.player.vx = 0;
            state.player.vy = 0;
            state.player.dashTimer = 0;
        }
        state.syncTimer = CONSTANTS.SYNC_INTERVAL;
    }

    // =========================================================================
    // 2. FX SPAWNERS (FIXED-CAP, ZERO SPLICE-SKIP)
    // =========================================================================

    function addScreenShake(state, amount) {
        if (!state || !state.screenShake) return;
        const amt = Number(amount) || 0;
        if (amt <= 0) return;
        state.screenShake.intensity = Math.min(22, Math.max(state.screenShake.intensity, amt));
    }

    function spawnParticles(state, x, y, count, opts) {
        if (!state || !state.particles) return;
        const pool = state.particles;
        const o = opts || {};
        const color = o.color || '#ffffff';
        const altColor = o.altColor || null;
        const speedMin = o.speedMin != null ? o.speedMin : 55;
        const speedMax = o.speedMax != null ? o.speedMax : 190;
        const sizeMin = o.sizeMin != null ? o.sizeMin : 2.2;
        const sizeMax = o.sizeMax != null ? o.sizeMax : 5.2;
        const lifeMin = o.lifeMin != null ? o.lifeMin : 0.22;
        const lifeMax = o.lifeMax != null ? o.lifeMax : 0.52;
        const drag = o.drag != null ? o.drag : 5.5;
        const gravity = o.gravity != null ? o.gravity : 0;
        const shape = o.shape || 'circle';
        const hasDir = o.angle != null;
        const baseAngle = hasDir ? o.angle : 0;
        const spread = o.spread != null ? o.spread : (hasDir ? 0.9 : TWO_PI);

        const n = Math.max(0, Math.min(48, count | 0));
        for (let i = 0; i < n; i++) {
            const ang = hasDir
                ? baseAngle + (Math.random() - 0.5) * spread
                : Math.random() * TWO_PI;
            const spd = speedMin + Math.random() * (speedMax - speedMin);
            const life = lifeMin + Math.random() * (lifeMax - lifeMin);
            const p = {
                x: x + (Math.random() - 0.5) * (o.jitter || 6),
                y: y + (Math.random() - 0.5) * (o.jitter || 6),
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd,
                size: sizeMin + Math.random() * (sizeMax - sizeMin),
                color: (altColor && (i & 1) === 1) ? altColor : color,
                alpha: 1,
                life: life,
                maxLife: life,
                drag: drag,
                gravity: gravity,
                shape: shape
            };
            if (pool.length < CONSTANTS.MAX_PARTICLES) {
                pool.push(p);
            } else {
                // Overwrite a random older slot when saturated to preserve O(1) insertion
                pool[(Math.random() * CONSTANTS.MAX_PARTICLES) | 0] = p;
            }
        }
    }

    function spawnFloatingText(state, x, y, text, color, size, opts) {
        if (!state || !state.floatingTexts || text == null) return;
        const pool = state.floatingTexts;
        const o = opts || {};
        const life = o.life != null ? o.life : 0.85;
        const item = {
            x: x + (Math.random() - 0.5) * (o.jitterX != null ? o.jitterX : 14),
            y: y + (o.offsetY || 0),
            vx: o.vx != null ? o.vx : (Math.random() - 0.5) * 18,
            vy: o.vy != null ? o.vy : -58,
            text: String(text),
            color: color || '#ffffff',
            strokeColor: o.strokeColor || '#0f172a',
            size: size || 16,
            bold: o.bold !== false,
            alpha: 1,
            scale: o.popScale || 1.25,
            life: life,
            maxLife: life
        };

        if (pool.length < CONSTANTS.MAX_FLOATING_TEXTS) {
            pool.push(item);
        } else {
            // Evict shortest remaining life entry in O(1) by scanning a small window or replacing index 0
            let oldestIdx = 0;
            let minLife = pool[0].life;
            for (let i = 1; i < pool.length; i++) {
                if (pool[i].life < minLife) {
                    minLife = pool[i].life;
                    oldestIdx = i;
                }
            }
            pool[oldestIdx] = item;
        }
    }

    function spawnDashAfterimage(state, x, y, r, radius, color, activeSlot) {
        if (!state || !state.dashAfterimages) return;
        const pool = state.dashAfterimages;
        const img = {
            x: x,
            y: y,
            r: r || 0,
            radius: radius || 20,
            color: color || '#38bdf8',
            activeSlot: activeSlot || 'weapon',
            alpha: 0.58,
            initialAlpha: 0.58,
            life: 0.24,
            maxLife: 0.24
        };
        if (pool.length < CONSTANTS.MAX_AFTERIMAGES) {
            pool.push(img);
        } else {
            pool[0] = img;
        }
    }

    function spawnShockwave(state, x, y, maxRadius, color, opts) {
        if (!state || !state.shockwaves) return;
        const pool = state.shockwaves;
        const o = opts || {};
        const life = o.life != null ? o.life : 0.34;
        const ring = {
            x: x,
            y: y,
            radius: o.startRadius != null ? o.startRadius : 12,
            maxRadius: maxRadius || 120,
            color: color || '#38bdf8',
            lineWidth: o.lineWidth != null ? o.lineWidth : 4,
            alpha: 0.9,
            life: life,
            maxLife: life
        };
        if (pool.length < CONSTANTS.MAX_SHOCKWAVES) {
            pool.push(ring);
        } else {
            pool[0] = ring;
        }
    }

    function spawnLightningArc(state, x1, y1, x2, y2, color) {
        if (!state || !state.lightningArcs) return;
        const pool = state.lightningArcs;
        const segments = 5;
        const points = [{ x: x1, y: y1 }];
        const dx = x2 - x1;
        const dy = y2 - y1;
        const len = Math.hypot(dx, dy) || 1;
        const nx = -dy / len;
        const ny = dx / len;

        for (let i = 1; i < segments; i++) {
            const t = i / segments;
            const jitter = (Math.random() - 0.5) * Math.min(34, len * 0.22);
            points.push({
                x: x1 + dx * t + nx * jitter,
                y: y1 + dy * t + ny * jitter
            });
        }
        points.push({ x: x2, y: y2 });

        const arc = {
            points: points,
            color: color || '#fde047',
            alpha: 1,
            life: 0.20,
            maxLife: 0.20
        };
        if (pool.length < CONSTANTS.MAX_LIGHTNING_ARCS) {
            pool.push(arc);
        } else {
            pool[0] = arc;
        }
    }

    // =========================================================================
    // 3. CLIENT STAT DERIVATION (1:1 MIRROR OF SERVER FORMULAS)
    // =========================================================================

    function collectActiveRunes(profile) {
        const result = [];
        if (!profile) return result;

        const wRunes = Array.isArray(profile.weaponRunes) ? profile.weaponRunes : null;
        const aRunes = Array.isArray(profile.armorRunes) ? profile.armorRunes : null;
        const hasSplit = (wRunes && wRunes.length > 0) || (aRunes && aRunes.length > 0);

        if (hasSplit) {
            if (wRunes) {
                for (let i = 0; i < wRunes.length; i++) {
                    if (wRunes[i]) result.push(wRunes[i]);
                }
            }
            if (aRunes) {
                for (let i = 0; i < aRunes.length; i++) {
                    if (aRunes[i]) result.push(aRunes[i]);
                }
            }
        } else if (Array.isArray(profile.runes)) {
            for (let i = 0; i < profile.runes.length; i++) {
                if (profile.runes[i]) result.push(profile.runes[i]);
            }
        }
        return result;
    }

    function computeClientStats(profile) {
        const gd = getGameData();
        const cfg = getWorldConfig();
        const p = profile || {};

        const level = Math.max(1, Math.floor(Number(p.level) || 1));
        const weaponDef = (gd && gd.WEAPONS && gd.WEAPONS[p.weapon]) ||
            (gd && gd.WEAPONS && gd.WEAPONS.basic_sword) || {
                id: 'basic_sword', name: 'Basic Sword', dmg: 14, swingMult: 1.0,
                kb: 180, turnSpd: 11.0, reach: 64, width: 10, hitCircles: 3, bladeColor: '#cbd5e1'
            };
        const armorDef = (gd && gd.ARMORS && gd.ARMORS[p.armor]) ||
            (gd && gd.ARMORS && gd.ARMORS.none) || {
                id: 'none', name: 'Cloth Tunic', defense: 0, maxHpBonus: 0
            };
        const pickaxeDef = (gd && gd.TOOLS && gd.TOOLS[p.pickaxe]) ||
            (gd && gd.TOOLS && gd.TOOLS.wood_pickaxe) || {
                id: 'wood_pickaxe', toolType: 'pickaxe', tier: 1, power: 12, swingSpd: 1.0, reach: 66, dmg: 8, color: '#9a6b3e'
            };
        const axeDef = (gd && gd.TOOLS && gd.TOOLS[p.axe]) ||
            (gd && gd.TOOLS && gd.TOOLS.wood_axe) || {
                id: 'wood_axe', toolType: 'axe', tier: 1, power: 12, swingSpd: 1.0, reach: 66, dmg: 10, color: '#9a6b3e'
            };
        const enchantmentDef = (gd && gd.ENCHANTMENTS && p.enchantment) ? (gd.ENCHANTMENTS[p.enchantment] || null) : null;
        const armorEnchantDef = (gd && gd.ARMOR_ENCHANTMENTS && p.armorEnchantment) ? (gd.ARMOR_ENCHANTMENTS[p.armorEnchantment] || null) : null;

        // Accumulators
        let maxHpFlat = 0;
        let maxHpPct = 0;
        let hpRegenFlat = 0;
        let hpRegenPct = 0;

        let maxManaFlat = 0;
        let maxManaPct = 0;
        let manaRegenPct = 0;
        let manaCostPct = 0;
        let spellCdPct = 0;
        let spellDmgPct = 0;

        let maxStaminaFlat = 0;
        let staminaRegenPct = 0;

        let moveSpeedPct = 0;
        let dashCdPct = 0;
        let dashIframeFlat = 0;
        let dashStaminaPct = 0;

        let armorFlat = 0;
        let dmgReductionPct = 0;
        let kbResist = 0;
        let thornsPct = 0;
        let retaliateSlowPct = 0;
        let retaliateBurnDps = 0;

        let dmgPct = 0;
        let meleeDmgPct = 0;
        let turnSpdPct = 0;
        let swingMultPct = 0;
        let knockbackPct = 0;
        let critChance = 0.05;
        let armorPierce = 0;
        let lifestealPct = 0;
        let manaOnHit = 0;
        let healOnHit = 0;

        let gatherPowerPct = 0;
        let bonusGatherDrop = 0;
        let goldPct = 0;
        let dropLuckPct = 0;

        // 1. Weapon Craft Effect
        if (weaponDef.craftEffect) {
            const ce = weaponDef.craftEffect;
            if (ce.swingPct) {
                turnSpdPct += ce.swingPct;
                swingMultPct += ce.swingPct * 0.5;
            }
            if (ce.speedPct) moveSpeedPct += ce.speedPct;
            if (ce.armorPierce) armorPierce += ce.armorPierce;
            if (ce.kbPct) knockbackPct += ce.kbPct;
            if (ce.goldPct) goldPct += ce.goldPct;
            if (ce.manaOnHit) manaOnHit += ce.manaOnHit;
            if (ce.healOnHit) healOnHit += ce.healOnHit;
        }

        // 2. Armor Craft Effect
        if (armorDef.craftEffect) {
            const ace = armorDef.craftEffect;
            if (ace.speedPct) moveSpeedPct += ace.speedPct;
            if (ace.staminaRegenPct) staminaRegenPct += ace.staminaRegenPct;
            if (ace.kbResist) kbResist += ace.kbResist;
            if (ace.dmgReductionPct) dmgReductionPct += ace.dmgReductionPct;
            if (ace.retaliateSlowPct) retaliateSlowPct = Math.max(retaliateSlowPct, ace.retaliateSlowPct);
            if (ace.hpRegenPct) hpRegenPct += ace.hpRegenPct;
            if (ace.manaRegenPct) manaRegenPct += ace.manaRegenPct;
            if (ace.thornsPct) thornsPct += ace.thornsPct;
            if (ace.dmgPct) dmgPct += ace.dmgPct;
        }

        // 3. Weapon Enchantment
        if (enchantmentDef && enchantmentDef.effect) {
            const ef = enchantmentDef.effect;
            if (ef.turnSpdPct) turnSpdPct += ef.turnSpdPct;
            if (ef.swingMultPct) swingMultPct += ef.swingMultPct;
            if (ef.bonusDmgPct) meleeDmgPct += ef.bonusDmgPct;
            if (ef.dmgPct) meleeDmgPct += ef.dmgPct;
            if (ef.kbPct) knockbackPct += ef.kbPct;
            if (ef.lifestealPct) lifestealPct += ef.lifestealPct;
        }

        // 4. Armor Enchantment
        if (armorEnchantDef && armorEnchantDef.effect) {
            const aef = armorEnchantDef.effect;
            if (aef.thornsPct) thornsPct += aef.thornsPct;
            if (aef.maxHpPct) maxHpPct += aef.maxHpPct;
            if (aef.dmgReductionPct) dmgReductionPct += aef.dmgReductionPct;
            if (aef.moveSpeedPct) moveSpeedPct += aef.moveSpeedPct;
            if (aef.dashStaminaPct) dashStaminaPct += aef.dashStaminaPct;
            if (aef.hpRegenFlat) hpRegenFlat += aef.hpRegenFlat;
            if (aef.maxManaPct) maxManaPct += aef.maxManaPct;
            if (aef.manaCostPct) manaCostPct += aef.manaCostPct;
            if (aef.retaliateBurnDps) retaliateBurnDps += aef.retaliateBurnDps;
            if (aef.armorFlat) armorFlat += aef.armorFlat;
        }

        // 5. Socketed Runes
        if (gd && gd.RUNES) {
            const activeRunes = collectActiveRunes(p);
            for (let i = 0; i < activeRunes.length; i++) {
                const runeDef = gd.RUNES[activeRunes[i]];
                if (!runeDef || !runeDef.stats) continue;
                const s = runeDef.stats;
                if (s.maxHpPct) maxHpPct += s.maxHpPct;
                if (s.hpRegenPct) hpRegenPct += s.hpRegenPct;
                if (s.moveSpeedPct) moveSpeedPct += s.moveSpeedPct;
                if (s.dashCdPct) dashCdPct += s.dashCdPct;
                if (s.maxManaPct) maxManaPct += s.maxManaPct;
                if (s.manaRegenPct) manaRegenPct += s.manaRegenPct;
                if (s.meleeDmgPct) meleeDmgPct += s.meleeDmgPct;
                if (s.knockbackPct) knockbackPct += s.knockbackPct;
                if (s.dmgReductionPct) dmgReductionPct += s.dmgReductionPct;
                if (s.gatherPowerPct) gatherPowerPct += s.gatherPowerPct;
                if (s.bonusGatherDrop) bonusGatherDrop += s.bonusGatherDrop;
                if (s.goldPct) goldPct += s.goldPct;
                if (s.dropLuckPct) dropLuckPct += s.dropLuckPct;
            }
        }

        // 6. Skill Tree Nodes
        if (gd && gd.SKILL_TREE_BY_ID && p.skills && typeof p.skills === 'object') {
            const skillIds = Object.keys(p.skills);
            for (let i = 0; i < skillIds.length; i++) {
                const sid = skillIds[i];
                const lvl = Math.max(0, Math.floor(Number(p.skills[sid]) || 0));
                if (lvl <= 0) continue;
                const node = gd.SKILL_TREE_BY_ID[sid];
                if (!node || !node.effect) continue;
                const clampedLvl = Math.min(lvl, node.maxLvl || lvl);
                const e = node.effect;

                if (e.maxHpPct) maxHpPct += e.maxHpPct * clampedLvl;
                if (e.maxHpFlat) maxHpFlat += e.maxHpFlat * clampedLvl;
                if (e.hpRegenFlat) hpRegenFlat += e.hpRegenFlat * clampedLvl;
                if (e.maxManaPct) maxManaPct += e.maxManaPct * clampedLvl;
                if (e.maxManaFlat) maxManaFlat += e.maxManaFlat * clampedLvl;
                if (e.manaRegenPct) manaRegenPct += e.manaRegenPct * clampedLvl;
                if (e.manaCostPct) manaCostPct += e.manaCostPct * clampedLvl;
                if (e.spellCdPct) spellCdPct += e.spellCdPct * clampedLvl;
                if (e.spellDmgPct) spellDmgPct += e.spellDmgPct * clampedLvl;
                if (e.maxStaminaFlat) maxStaminaFlat += e.maxStaminaFlat * clampedLvl;
                if (e.staminaRegenPct) staminaRegenPct += e.staminaRegenPct * clampedLvl;
                if (e.moveSpeedPct) moveSpeedPct += e.moveSpeedPct * clampedLvl;
                if (e.dashCdPct) dashCdPct += e.dashCdPct * clampedLvl;
                if (e.dashIframeFlat) dashIframeFlat += e.dashIframeFlat * clampedLvl;
                if (e.dmgPct) dmgPct += e.dmgPct * clampedLvl;
                if (e.meleeDmgPct) meleeDmgPct += e.meleeDmgPct * clampedLvl;
                if (e.turnSpdPct) turnSpdPct += e.turnSpdPct * clampedLvl;
                if (e.swingMultPct) swingMultPct += e.swingMultPct * clampedLvl;
                if (e.critChance) critChance += e.critChance * clampedLvl;
                if (e.knockbackPct) knockbackPct += e.knockbackPct * clampedLvl;
                if (e.armorFlat) armorFlat += e.armorFlat * clampedLvl;
                if (e.dmgReductionPct) dmgReductionPct += e.dmgReductionPct * clampedLvl;
                if (e.kbResist) kbResist += e.kbResist * clampedLvl;
                if (e.gatherPowerPct) gatherPowerPct += e.gatherPowerPct * clampedLvl;
                if (e.goldPct) goldPct += e.goldPct * clampedLvl;
            }
        }

        // Level scaling baseline (level 1 = base)
        const lvlAbove1 = level - 1;
        const baseHp = (cfg.PLAYER_BASE_HP || 120) + lvlAbove1 * 12 + (armorDef.maxHpBonus || 0) + maxHpFlat;
        const baseMana = (cfg.PLAYER_BASE_MANA || 100) + lvlAbove1 * 6 + maxManaFlat;
        const baseStamina = (cfg.PLAYER_BASE_STAMINA || 100) + maxStaminaFlat;

        const dashCdMult = Math.max(0.35, 1 + dashCdPct);
        const dashStaminaMult = Math.max(0.4, 1 + dashStaminaPct);
        const gatherPowerMult = 1 + gatherPowerPct;
        const pickaxePower = Math.round((pickaxeDef.power || 12) * gatherPowerMult);
        const axePower = Math.round((axeDef.power || 12) * gatherPowerMult);

        return {
            level: level,
            maxHp: Math.max(1, Math.round(baseHp * (1 + maxHpPct))),
            maxMana: Math.max(1, Math.round(baseMana * (1 + maxManaPct))),
            maxStamina: Math.max(1, Math.round(baseStamina)),
            hpRegen: ((cfg.PLAYER_HP_REGEN || 2.5) + hpRegenFlat) * (1 + hpRegenPct),
            manaRegen: (cfg.PLAYER_MANA_REGEN || 8) * (1 + manaRegenPct),
            staminaRegen: (cfg.PLAYER_STAMINA_REGEN || 22) * (1 + staminaRegenPct),
            moveSpeed: (cfg.PLAYER_BASE_SPEED || 240) * Math.max(0.5, 1 + moveSpeedPct),
            armor: Math.round((armorDef.defense || 0) + armorFlat),
            dmgReduction: clamp(dmgReductionPct, 0, 0.75),
            kbResist: clamp(kbResist, 0, 0.9),
            turnSpd: (weaponDef.turnSpd || 11.0) * Math.max(0.5, 1 + turnSpdPct),
            swingMult: (weaponDef.swingMult || 1.0) * Math.max(0.5, 1 + swingMultPct),
            meleeDmgMult: Math.max(0.25, 1 + dmgPct + meleeDmgPct),
            spellDmgMult: Math.max(0.25, 1 + dmgPct + spellDmgPct),
            manaCostMult: clamp(1 + manaCostPct, 0.35, 2.0),
            spellCdMult: clamp(1 + spellCdPct, 0.35, 2.0),
            knockbackMult: Math.max(0.25, 1 + knockbackPct),
            critChance: clamp(critChance, 0, 0.75),
            armorPierce: clamp(armorPierce, 0, 0.75),
            lifestealPct: clamp(lifestealPct, 0, 0.5),
            thornsPct: clamp(thornsPct, 0, 0.8),
            retaliateSlowPct: retaliateSlowPct,
            retaliateBurnDps: retaliateBurnDps,
            manaOnHit: manaOnHit,
            healOnHit: healOnHit,
            dashCd: Math.max(0.25, (cfg.DASH_COOLDOWN || 0.9) * dashCdMult),
            dashCdMult: dashCdMult,
            dashDuration: cfg.DASH_DURATION || 0.26,
            dashSpeed: cfg.DASH_SPEED || 760,
            dashIframe: (cfg.DASH_IFRAME_DURATION || 0.36) + dashIframeFlat,
            dashIframeBonus: dashIframeFlat,
            dashCost: Math.max(8, Math.round((cfg.DASH_STAMINA_COST || 25) * dashStaminaMult)),
            gatherPower: Math.max(pickaxePower, axePower),
            pickaxePower: pickaxePower,
            axePower: axePower,
            gatherPowerMult: gatherPowerMult,
            bonusGatherDrop: bonusGatherDrop,
            goldMult: 1 + goldPct,
            dropLuckMult: 1 + dropLuckPct,

            // Resolved equipment definitions for convenience
            weaponDef: weaponDef,
            armorDef: armorDef,
            pickaxeDef: pickaxeDef,
            axeDef: axeDef,
            enchantmentDef: enchantmentDef,
            armorEnchantDef: armorEnchantDef
        };
    }

    // =========================================================================
    // 4. LOCAL PLAYER PHYSICS, WASD DASH, SWING & ZERO-LAG HIT DETECTION
    // =========================================================================

    function resolvePlayerWalls(player, world) {
        if (!world || !world.walls) return;
        const dg = getDungeonGen();
        if (!dg || typeof dg.resolveCircleWalls !== 'function') return;

        // Use scratch collider so `player.r` (rotation angle in radians!) is never confused with circle radius
        _colliderScratch.x = player.x;
        _colliderScratch.y = player.y;
        _colliderScratch.r = player.radius || 20;
        dg.resolveCircleWalls(_colliderScratch, world.walls, world.fountain || null);
        player.x = _colliderScratch.x;
        player.y = _colliderScratch.y;
    }

    function clampPlayerToWorld(state, player, world) {
        const cfg = getWorldConfig();
        const pad = (player.radius || 20) + 4;

        if (world && world.worldBounds) {
            const b = world.worldBounds;
            player.x = clamp(player.x, b.minX + pad, b.maxX - pad);
            player.y = clamp(player.y, b.minY + pad, b.maxY - pad);
        } else if (state.zone === 'overworld') {
            const lim = (cfg.OVERWORLD_LIMIT || 6800) - pad;
            player.x = clamp(player.x, -lim, lim);
            player.y = clamp(player.y, -lim, lim);
        }
    }

    function isPlayerOnIce(player, world) {
        if (!world || !Array.isArray(world.hazards) || world.hazards.length === 0) return false;
        const hazards = world.hazards;
        for (let i = 0; i < hazards.length; i++) {
            const h = hazards[i];
            if (h.type === 'ice_patch') {
                const rad = h.r || 100;
                if (distSq(player.x, player.y, h.x, h.y) <= rad * rad) {
                    return true;
                }
            }
        }
        return false;
    }

    function getActiveSwingColor(player, stats) {
        if (player.activeSlot === 'pickaxe') {
            return (stats.pickaxeDef && stats.pickaxeDef.color) || '#cbd5e1';
        }
        if (player.activeSlot === 'axe') {
            return (stats.axeDef && stats.axeDef.color) || '#d97736';
        }
        if (stats.enchantmentDef && stats.enchantmentDef.effect && stats.enchantmentDef.effect.particleColor) {
            return stats.enchantmentDef.effect.particleColor;
        }
        if (stats.enchantmentDef && stats.enchantmentDef.color) {
            return stats.enchantmentDef.color;
        }
        return (stats.weaponDef && stats.weaponDef.bladeColor) || '#e2e8f0';
    }

    function getPotShardColors(variant) {
        switch (variant) {
            case 'ice': return { main: '#7dd3fc', alt: '#e0f2fe' };
            case 'bark': return { main: '#65a30d', alt: '#78350f' };
            case 'obsidian': return { main: '#a855f7', alt: '#f97316' };
            default: return { main: '#d97706', alt: '#92400e' };
        }
    }

    function updateLocalPlayer(state, input, dt, world, profile, derivedStats, server) {
        if (!state || !state.player) return;

        const safeDt = Math.min(Math.max(Number(dt) || 0, 0), 0.05);
        const player = state.player;
        const stats = derivedStats || computeClientStats(profile);
        const inp = input || {};
        const keys = inp.keys || null;
        const blocked = !!(inp.uiBlocking || inp.modalOpen);

        // Keep max vitals synced with derived stats
        player.maxHp = stats.maxHp;
        player.maxMana = stats.maxMana;
        player.maxStamina = stats.maxStamina;
        if (player.hp > player.maxHp) player.hp = player.maxHp;
        if (player.mana > player.maxMana) player.mana = player.maxMana;
        if (player.stamina > player.maxStamina) player.stamina = player.maxStamina;

        // Tick local timers & cooldowns
        if (player.dashCd > 0) player.dashCd = Math.max(0, player.dashCd - safeDt);
        if (player.invulnTimer > 0) player.invulnTimer = Math.max(0, player.invulnTimer - safeDt);
        if (player.hitFlash > 0) player.hitFlash = Math.max(0, player.hitFlash - safeDt);
        if (player.hurtCooldown > 0) player.hurtCooldown = Math.max(0, player.hurtCooldown - safeDt);
        if (player.clickSwingTimer > 0) player.clickSwingTimer = Math.max(0, player.clickSwingTimer - safeDt);
        if (state._dashBufferTimer > 0) state._dashBufferTimer = Math.max(0, state._dashBufferTimer - safeDt);
        if (state._dashPredictLock > 0) state._dashPredictLock = Math.max(0, state._dashPredictLock - safeDt);
        if (state._wrongToolTipCd > 0) state._wrongToolTipCd = Math.max(0, state._wrongToolTipCd - safeDt);

        // Decay per-target melee hit cooldowns
        if (state.hitCooldowns.size > 0) {
            for (const [tid, rem] of state.hitCooldowns) {
                const next = rem - safeDt;
                if (next <= 0) state.hitCooldowns.delete(tid);
                else state.hitCooldowns.set(tid, next);
            }
        }

        // Cleanup old local hit dedup markers
        if (state._recentLocalHits.size > 0) {
            const cutoff = state.simTime - CONSTANTS.LOCAL_HIT_DEDUP_WINDOW;
            for (const [tid, ts] of state._recentLocalHits) {
                if (ts < cutoff) state._recentLocalHits.delete(tid);
            }
        }

        // Slot override if provided by input
        if (inp.activeSlot === 'weapon' || inp.activeSlot === 'pickaxe' || inp.activeSlot === 'axe') {
            player.activeSlot = inp.activeSlot;
        }

        if (player.dead) {
            player.vx = 0;
            player.vy = 0;
            player.dashTimer = 0;
            return;
        }

        // ---------------------------------------------------------------------
        // A. READ MOVEMENT & AIM INPUTS
        // ---------------------------------------------------------------------
        let ix = 0;
        let iy = 0;
        if (!blocked) {
            const up = !!(inp.up || readKey(keys, ['w', 'W', 'KeyW', 'ArrowUp']));
            const down = !!(inp.down || readKey(keys, ['s', 'S', 'KeyS', 'ArrowDown']));
            const left = !!(inp.left || readKey(keys, ['a', 'A', 'KeyA', 'ArrowLeft']));
            const right = !!(inp.right || readKey(keys, ['d', 'D', 'KeyD', 'ArrowRight']));
            ix = (right ? 1 : 0) - (left ? 1 : 0);
            iy = (down ? 1 : 0) - (up ? 1 : 0);
        }

        if (Number.isFinite(inp.mouseWorldX) && Number.isFinite(inp.mouseWorldY)) {
            player.aimAngle = Math.atan2(inp.mouseWorldY - player.y, inp.mouseWorldX - player.x);
        }

        // ---------------------------------------------------------------------
        // B. UPGRADED WASD-DIRECTIONAL DASH (SHIFT)
        // ---------------------------------------------------------------------
        const dashDown = !blocked && !!(
            inp.dash || inp.shift || inp.dashJustPressed ||
            readKey(keys, ['Shift', 'ShiftLeft', 'ShiftRight', 'shift'])
        );
        const dashEdge = !blocked && (!!inp.dashJustPressed || (dashDown && !state._lastDashInput));
        state._lastDashInput = dashDown;

        if (dashEdge) {
            state._dashBufferTimer = CONSTANTS.DASH_BUFFER_WINDOW;
        }

        let dashTriggered = false;
        if (
            state._dashBufferTimer > 0 &&
            player.dashCd <= 0 &&
            player.dashTimer <= 0 &&
            player.stamina >= stats.dashCost
        ) {
            let dx;
            let dy;
            if (ix !== 0 || iy !== 0) {
                const len = Math.hypot(ix, iy);
                dx = ix / len;
                dy = iy / len;
            } else {
                // No movement key held -> dash forward in facing/aim direction!
                dx = Math.cos(player.aimAngle);
                dy = Math.sin(player.aimAngle);
            }

            player.dashDirX = dx;
            player.dashDirY = dy;
            player.dashTimer = stats.dashDuration;
            player.invulnTimer = Math.max(player.invulnTimer, stats.dashIframe);
            player.dashCd = stats.dashCd;
            player.dashMaxCd = stats.dashCd;
            player.stamina = Math.max(0, player.stamina - stats.dashCost);
            player.afterimageAccum = 0;
            state._dashBufferTimer = 0;
            state._dashPredictLock = 0.34;
            dashTriggered = true;

            // Instant juicy dash burst FX
            const backAngle = Math.atan2(-dy, -dx);
            spawnParticles(state, player.x, player.y, 16, {
                color: '#38bdf8',
                altColor: '#f8fafc',
                angle: backAngle,
                spread: 1.35,
                speedMin: 90,
                speedMax: 270,
                sizeMin: 2.5,
                sizeMax: 5.5,
                lifeMin: 0.18,
                lifeMax: 0.38,
                drag: 6
            });
            spawnDashAfterimage(state, player.x, player.y, player.r, player.radius, '#38bdf8', player.activeSlot);
            spawnShockwave(state, player.x, player.y, 44, '#7dd3fc', { startRadius: 10, life: 0.22, lineWidth: 3 });

            // Immediately emit dash packet to server
            sendPacketSafe(server, {
                type: 'dash',
                dx: Number(dx.toFixed(4)),
                dy: Number(dy.toFixed(4)),
                aimAngle: Number(player.aimAngle.toFixed(4)),
                x: Math.round(player.x * 10) / 10,
                y: Math.round(player.y * 10) / 10
            });
        }

        // ---------------------------------------------------------------------
        // C. MOVEMENT + COLLISION + BOUNDARY CLAMPING
        // ---------------------------------------------------------------------
        player.onIce = isPlayerOnIce(player, world);

        if (player.dashTimer > 0) {
            const stepDt = Math.min(safeDt, player.dashTimer);
            player.dashTimer = Math.max(0, player.dashTimer - safeDt);

            const dashSpd = stats.dashSpeed;
            player.vx = player.dashDirX * dashSpd;
            player.vy = player.dashDirY * dashSpd;

            // Substep high-speed dash movement so player never clips/tunnels through walls
            const travel = dashSpd * stepDt;
            const substeps = travel > (player.radius * 0.55) ? 2 : 1;
            const subDt = stepDt / substeps;
            for (let s = 0; s < substeps; s++) {
                player.x += player.vx * subDt;
                player.y += player.vy * subDt;
                resolvePlayerWalls(player, world);
                clampPlayerToWorld(state, player, world);
            }

            // Spawn fading ghost afterimage every 0.035s
            player.afterimageAccum += safeDt;
            while (player.afterimageAccum >= CONSTANTS.AFTERIMAGE_INTERVAL) {
                player.afterimageAccum -= CONSTANTS.AFTERIMAGE_INTERVAL;
                spawnDashAfterimage(state, player.x, player.y, player.r, player.radius, '#38bdf8', player.activeSlot);
                spawnParticles(state, player.x, player.y, 2, {
                    color: '#bae6fd',
                    altColor: '#ffffff',
                    angle: Math.atan2(-player.dashDirY, -player.dashDirX),
                    spread: 0.9,
                    speedMin: 30,
                    speedMax: 95,
                    sizeMin: 1.8,
                    sizeMax: 3.6,
                    lifeMin: 0.14,
                    lifeMax: 0.24
                });
            }
        } else {
            // Normal WASD/Arrow movement with diagonal normalization
            let moveX = ix;
            let moveY = iy;
            if (moveX !== 0 && moveY !== 0) {
                const invSqrt2 = 0.7071067811865476;
                moveX *= invSqrt2;
                moveY *= invSqrt2;
            }

            const targetVx = moveX * stats.moveSpeed * (player.onIce ? 1.12 : 1.0);
            const targetVy = moveY * stats.moveSpeed * (player.onIce ? 1.12 : 1.0);

            if (player.onIce) {
                // Smooth glacial momentum on Snow Cavern ice patches
                const iceLerp = 1 - Math.exp(-3.6 * safeDt);
                player.vx += (targetVx - player.vx) * iceLerp;
                player.vy += (targetVy - player.vy) * iceLerp;
            } else {
                player.vx = targetVx;
                player.vy = targetVy;
            }

            player.x += player.vx * safeDt;
            player.y += player.vy * safeDt;

            resolvePlayerWalls(player, world);
            clampPlayerToWorld(state, player, world);

            // Local stamina regeneration prediction while not dashing
            if (player.stamina < stats.maxStamina) {
                player.stamina = Math.min(stats.maxStamina, player.stamina + stats.staminaRegen * safeDt);
            }
        }

        // Advance walk cycle animation phase
        const actualSpeed = Math.hypot(player.vx, player.vy);
        if (actualSpeed > 8) {
            player.walkPhase = (player.walkPhase + safeDt * (actualSpeed / 26)) % TWO_PI;
        }

        // Update current biome label
        const gd = getGameData();
        if (state.zone === 'overworld' && gd && typeof gd.getBiomeAt === 'function') {
            player.biome = gd.getBiomeAt(player.x, player.y);
        } else if (world && world.id) {
            player.biome = world.id;
        }

        // ---------------------------------------------------------------------
        // D. SMOOTH MOUSE-SWING WEAPON / TOOL PHYSICS (PURE RADIANS)
        // ---------------------------------------------------------------------
        const mouseDown = !blocked && !!(inp.mouseDown || inp.attack);
        const mouseJustPressed = !blocked && (!!inp.mouseJustPressed || !!inp.click || (mouseDown && !state._lastClickInput));
        state._lastClickInput = mouseDown;

        if ((mouseJustPressed || (mouseDown && player.clickSwingTimer <= 0))) {
            player.clickSwingTimer = CONSTANTS.CLICK_SWING_DURATION;
            player.clickSwingDir = -player.clickSwingDir;
        }

        let effectiveTurnSpd = stats.turnSpd;
        let activeReach = stats.weaponDef.reach || 64;
        let activeWidth = stats.weaponDef.width || 10;
        let activeHitCircles = stats.weaponDef.hitCircles || 4;

        if (player.activeSlot === 'pickaxe') {
            effectiveTurnSpd = 10.5 * (stats.pickaxeDef.swingSpd || 1.0);
            activeReach = stats.pickaxeDef.reach || 68;
            activeWidth = 14;
            activeHitCircles = 3;
        } else if (player.activeSlot === 'axe') {
            effectiveTurnSpd = 10.5 * (stats.axeDef.swingSpd || 1.0);
            activeReach = stats.axeDef.reach || 68;
            activeWidth = 15;
            activeHitCircles = 3;
        }

        // Compute target angle (with snappy click-swing arc sweep when clicking/holding)
        let targetAngle = player.aimAngle;
        if (player.clickSwingTimer > 0) {
            const progress = 1 - (player.clickSwingTimer / CONSTANTS.CLICK_SWING_DURATION);
            // Smooth sweep from -0.75 rad to +0.75 rad across aimAngle
            const arcOffset = (progress * 1.5 - 0.75) * player.clickSwingDir;
            targetAngle = normalizeAngle(player.aimAngle + arcOffset);
        }

        const prevR = player.r;
        const angleDiff = normalizeAngle(targetAngle - prevR);
        const turnRate = player.clickSwingTimer > 0 ? Math.max(effectiveTurnSpd, 13.5) : effectiveTurnSpd;
        const maxStep = turnRate * safeDt;
        const step = clamp(angleDiff, -maxStep, maxStep);
        player.r = normalizeAngle(prevR + step);

        const instantVel = safeDt > 1e-5 ? (step / safeDt) : 0;
        const velSmooth = 1 - Math.exp(-26 * safeDt);
        player.swingVel += (instantVel - player.swingVel) * velSmooth;
        player.swingSpeed = Math.abs(player.swingVel);

        // Record swing history ring buffer (max 8)
        player.swingHistory.push({ angle: player.r, vel: player.swingVel, t: state.simTime });
        if (player.swingHistory.length > CONSTANTS.SWING_HISTORY_MAX) {
            player.swingHistory.shift();
        }

        const cosR = Math.cos(player.r);
        const sinR = Math.sin(player.r);
        const startDist = player.radius * 0.72 + 8;
        const endDist = player.radius * 0.52 + activeReach;
        const trailColor = getActiveSwingColor(player, stats);

        // Record crisp blade tip position into weaponTrail ring buffer (max 8) when swinging
        if (player.swingSpeed > 2.0 || player.clickSwingTimer > 0) {
            const tipX = player.x + cosR * endDist;
            const tipY = player.y + sinR * endDist;
            const baseX = player.x + cosR * (startDist + (endDist - startDist) * 0.35);
            const baseY = player.y + sinR * (startDist + (endDist - startDist) * 0.35);
            state.weaponTrail.push({
                x: tipX,
                y: tipY,
                baseX: baseX,
                baseY: baseY,
                angle: player.r,
                speed: player.swingSpeed,
                age: 0,
                color: trailColor,
                slot: player.activeSlot
            });
            if (state.weaponTrail.length > CONSTANTS.WEAPON_TRAIL_MAX) {
                state.weaponTrail.shift();
            }
        }

        // ---------------------------------------------------------------------
        // E. ZERO-LAG OPTIMISTIC MELEE & GATHERING HIT DETECTION
        // ---------------------------------------------------------------------
        const isClickAssist = player.clickSwingTimer > 0 || mouseDown;
        const effectiveSwingSpeed = isClickAssist
            ? Math.max(player.swingSpeed, effectiveTurnSpd * 0.62)
            : player.swingSpeed;

        if (!blocked && effectiveSwingSpeed >= CONSTANTS.MIN_SWING_SPEED) {
            const swingRatio = Math.min(1.65, effectiveSwingSpeed / Math.max(4.5, effectiveTurnSpd));
            const swingPower = Number(clamp(0.55 + swingRatio * 0.85, 0.45, 1.85).toFixed(3));
            const numCircles = Math.min(_bladeCircles.length, Math.max(2, activeHitCircles));
            const bladeHitRadius = activeWidth * 0.85 + 7;

            for (let c = 0; c < numCircles; c++) {
                const frac = numCircles === 1 ? 1 : (c / (numCircles - 1));
                const dist = startDist + (endDist - startDist) * frac;
                _bladeCircles[c].x = player.x + cosR * dist;
                _bladeCircles[c].y = player.y + sinR * dist;
            }

            const broadReach = endDist + bladeHitRadius + 68;
            const broadReachSq = broadReach * broadReach;
            const hitCooldownDur = clamp(
                CONSTANTS.BASE_HIT_COOLDOWN * (11.0 / Math.max(7.0, effectiveTurnSpd)),
                0.17,
                0.24
            );

            // 1) Test against live enemies
            let hitAnyEnemy = false;
            for (const enemy of state.enemies.values()) {
                if (enemy.dead || enemy.hp <= 0 || enemy.isAlly) continue;
                if (state.hitCooldowns.has(enemy.id)) continue;
                if (distSq(player.x, player.y, enemy.x, enemy.y) > broadReachSq) continue;

                const eRad = (enemy.size || 20) + bladeHitRadius;
                const eRadSq = eRad * eRad;
                let hitCircle = null;
                for (let c = 0; c < numCircles; c++) {
                    if (distSq(_bladeCircles[c].x, _bladeCircles[c].y, enemy.x, enemy.y) <= eRadSq) {
                        hitCircle = _bladeCircles[c];
                        break;
                    }
                }
                if (!hitCircle) continue;

                hitAnyEnemy = true;
                state.hitCooldowns.set(enemy.id, hitCooldownDur);
                state._recentLocalHits.set(enemy.id, state.simTime);

                // Compute optimistic local damage preview
                const enemyDef = (gd && gd.ENEMIES && gd.ENEMIES[enemy.type]) || null;
                let rawDmg;
                if (player.activeSlot === 'weapon') {
                    rawDmg = (stats.weaponDef.dmg || 14) * stats.meleeDmgMult * (0.65 + swingPower * 0.45);
                } else {
                    const toolDef = player.activeSlot === 'pickaxe' ? stats.pickaxeDef : stats.axeDef;
                    rawDmg = ((toolDef && toolDef.dmg) || 10) * (0.65 + swingPower * 0.35);
                }
                const effArmor = enemyDef ? (enemyDef.armor || 0) * (1 - stats.armorPierce) : 0;
                const predictedDmg = Math.max(1, Math.round(rawDmg - effArmor * 0.5));

                // Instant 0ms visual feedback on target!
                enemy.hitFlash = 0.14;
                enemy.squash = 0.36;

                const dx = enemy.x - player.x;
                const dy = enemy.y - player.y;
                const d = Math.hypot(dx, dy) || 1;
                const kbResist = enemyDef ? (enemyDef.kbResist || 0) : 0;
                const weaponKb = player.activeSlot === 'weapon' ? (stats.weaponDef.kb || 180) : 120;
                const kbImpulse = clamp((weaponKb * stats.knockbackMult * 0.055) * (1 - kbResist), 4, 24);
                enemy.kbOffsetX = (enemy.kbOffsetX || 0) + (dx / d) * kbImpulse;
                enemy.kbOffsetY = (enemy.kbOffsetY || 0) + (dy / d) * kbImpulse;

                spawnParticles(state, hitCircle.x, hitCircle.y, 10, {
                    color: trailColor,
                    altColor: '#fef08a',
                    angle: Math.atan2(dy, dx),
                    spread: 1.25,
                    speedMin: 80,
                    speedMax: 240,
                    sizeMin: 2.2,
                    sizeMax: 4.8,
                    lifeMin: 0.18,
                    lifeMax: 0.38
                });
                spawnFloatingText(
                    state,
                    enemy.x,
                    enemy.y - (enemy.size || 20) - 8,
                    '-' + predictedDmg,
                    '#ffffff',
                    16
                );
                addScreenShake(state, clamp(2.8 + swingPower * 2.2, 3, 7));

                // Emit immediate authoritative hit claim
                sendPacketSafe(server, {
                    type: 'melee_hit',
                    targetId: enemy.id,
                    targetKind: 'enemy',
                    swingPower: swingPower,
                    angle: Number(player.r.toFixed(4)),
                    hitX: Math.round(hitCircle.x),
                    hitY: Math.round(hitCircle.y),
                    activeSlot: player.activeSlot
                });
            }

            // 2) Test against intact dungeon pots
            if (world && Array.isArray(world.pots) && world.pots.length > 0) {
                const pots = world.pots;
                for (let i = 0; i < pots.length; i++) {
                    const pot = pots[i];
                    if (state.brokenPots.has(pot.id)) continue;
                    if (state.hitCooldowns.has(pot.id)) continue;
                    if (distSq(player.x, player.y, pot.x, pot.y) > broadReachSq) continue;

                    const pRad = (pot.r || 18) + bladeHitRadius;
                    const pRadSq = pRad * pRad;
                    let hitCircle = null;
                    for (let c = 0; c < numCircles; c++) {
                        if (distSq(_bladeCircles[c].x, _bladeCircles[c].y, pot.x, pot.y) <= pRadSq) {
                            hitCircle = _bladeCircles[c];
                            break;
                        }
                    }
                    if (!hitCircle) continue;

                    state.hitCooldowns.set(pot.id, 0.24);
                    state._recentLocalHits.set(pot.id, state.simTime);

                    // Instant shard burst & pot shake
                    const shardCols = getPotShardColors(pot.variant);
                    state.nodeFx.set(pot.id, { hitFlash: 0.14, shake: 1.0 });
                    spawnParticles(state, pot.x, pot.y, 12, {
                        color: shardCols.main,
                        altColor: shardCols.alt,
                        speedMin: 70,
                        speedMax: 210,
                        sizeMin: 2.5,
                        sizeMax: 5.5,
                        lifeMin: 0.24,
                        lifeMax: 0.48,
                        shape: 'square'
                    });
                    addScreenShake(state, 3.2);

                    sendPacketSafe(server, {
                        type: 'melee_hit',
                        targetId: pot.id,
                        targetKind: 'pot',
                        swingPower: swingPower,
                        angle: Number(player.r.toFixed(4)),
                        hitX: Math.round(hitCircle.x),
                        hitY: Math.round(hitCircle.y),
                        activeSlot: player.activeSlot
                    });
                }
            }

            // 3) Test against non-depleted overworld resource nodes (trees & ore veins)
            if (world && Array.isArray(world.resourceNodes) && world.resourceNodes.length > 0) {
                const nodes = world.resourceNodes;
                const nodeTypes = (gd && gd.RESOURCE_NODE_TYPES) || null;

                for (let i = 0; i < nodes.length; i++) {
                    const node = nodes[i];
                    if (state.depletedNodes.has(node.id)) continue;
                    if (state.hitCooldowns.has(node.id)) continue;
                    if (distSq(player.x, player.y, node.x, node.y) > broadReachSq) continue;

                    const isOre = node.kind === 'ore';
                    const idealSlot = isOre ? 'pickaxe' : 'axe';
                    const usingIdealTool = player.activeSlot === idealSlot;

                    // Don't accidentally ping trees/rocks while swinging a weapon in combat unless player explicitly clicked
                    if (!usingIdealTool && (!mouseJustPressed || hitAnyEnemy)) continue;

                    const nRad = (node.r || 28) + bladeHitRadius;
                    const nRadSq = nRad * nRad;
                    let hitCircle = null;
                    for (let c = 0; c < numCircles; c++) {
                        if (distSq(_bladeCircles[c].x, _bladeCircles[c].y, node.x, node.y) <= nRadSq) {
                            hitCircle = _bladeCircles[c];
                            break;
                        }
                    }
                    if (!hitCircle) continue;

                    const nodeDef = nodeTypes ? nodeTypes[node.type] : null;

                    if (!usingIdealTool) {
                        if (state._wrongToolTipCd <= 0) {
                            state._wrongToolTipCd = 1.1;
                            spawnFloatingText(
                                state,
                                node.x,
                                node.y - (node.r || 28) - 10,
                                isOre ? 'Use Pickaxe [2]' : 'Use Axe [3]',
                                '#fbbf24',
                                14
                            );
                        }
                        state.hitCooldowns.set(node.id, 0.35);
                        continue;
                    }

                    const toolDef = isOre ? stats.pickaxeDef : stats.axeDef;
                    const minTier = (nodeDef && nodeDef.minTier) || 1;
                    if ((toolDef.tier || 1) < minTier) {
                        state.hitCooldowns.set(node.id, 0.45);
                        spawnParticles(state, hitCircle.x, hitCircle.y, 6, {
                            color: '#cbd5e1',
                            altColor: '#94a3b8',
                            speedMin: 60,
                            speedMax: 150,
                            sizeMin: 2,
                            sizeMax: 3.5,
                            lifeMin: 0.16,
                            lifeMax: 0.30
                        });
                        spawnFloatingText(
                            state,
                            node.x,
                            node.y - (node.r || 28) - 10,
                            'Need Tier ' + minTier + (isOre ? ' Pickaxe!' : ' Axe!'),
                            '#fbbf24',
                            15
                        );
                        addScreenShake(state, 2.2);
                        continue;
                    }

                    state.hitCooldowns.set(node.id, 0.24);
                    state._recentLocalHits.set(node.id, state.simTime);

                    const basePower = isOre ? stats.pickaxePower : stats.axePower;
                    const predictedGatherDmg = Math.max(1, Math.round(basePower * (0.75 + swingPower * 0.3)));

                    // Instant 0ms visual feedback (ore sparks / wood chips + node shake + dmg popup)
                    const prevFx = state.nodeFx.get(node.id);
                    const maxNodeHp = (nodeDef && nodeDef.maxHp) || 50;
                    const estHp = prevFx && prevFx.hp != null ? Math.max(0, prevFx.hp - predictedGatherDmg) : Math.max(0, maxNodeHp - predictedGatherDmg);
                    state.nodeFx.set(node.id, {
                        hitFlash: 0.14,
                        shake: 1.0,
                        hp: estHp,
                        maxHp: maxNodeHp
                    });

                    const mainColor = (nodeDef && nodeDef.accentColor) || (isOre ? '#fbbf24' : '#8b5a2b');
                    const altColor = isOre ? '#fef08a' : ((nodeDef && nodeDef.color) || '#4ade80');
                    spawnParticles(state, hitCircle.x, hitCircle.y, 10, {
                        color: mainColor,
                        altColor: altColor,
                        angle: Math.atan2(node.y - player.y, node.x - player.x) + Math.PI,
                        spread: 1.8,
                        speedMin: 65,
                        speedMax: 195,
                        sizeMin: 2.2,
                        sizeMax: 5.0,
                        lifeMin: 0.20,
                        lifeMax: 0.44,
                        shape: isOre ? 'diamond' : 'square'
                    });
                    spawnFloatingText(
                        state,
                        node.x,
                        node.y - (node.r || 28) - 8,
                        '-' + predictedGatherDmg,
                        mainColor,
                        15
                    );
                    addScreenShake(state, 3.0);

                    sendPacketSafe(server, {
                        type: 'melee_hit',
                        targetId: node.id,
                        targetKind: 'resource',
                        swingPower: swingPower,
                        angle: Number(player.r.toFixed(4)),
                        hitX: Math.round(hitCircle.x),
                        hitY: Math.round(hitCircle.y),
                        activeSlot: player.activeSlot
                    });
                }
            }
        }

        // ---------------------------------------------------------------------
        // F. THROTTLED POSITION SYNC (25 HZ, IMMEDIATE ON DASH OR SLOT CHANGE)
        // ---------------------------------------------------------------------
        state.syncTimer += safeDt;
        const slotChanged = player.activeSlot !== state.lastSyncSlot;

        if (dashTriggered || slotChanged || state.syncTimer >= CONSTANTS.SYNC_INTERVAL) {
            state.syncTimer = 0;
            state.lastSyncSlot = player.activeSlot;
            sendPacketSafe(server, {
                type: 'player_move',
                x: Math.round(player.x * 10) / 10,
                y: Math.round(player.y * 10) / 10,
                vx: Math.round(player.vx),
                vy: Math.round(player.vy),
                r: Number(player.r.toFixed(4)),
                aimAngle: Number(player.aimAngle.toFixed(4)),
                swingVel: Number(player.swingVel.toFixed(2)),
                activeSlot: player.activeSlot,
                isDashing: player.dashTimer > 0,
                invuln: player.invulnTimer > 0
            });
        }
    }

    // =========================================================================
    // 5. WORLD SNAPSHOT RECONCILIATION (O(N), SMOOTH INTERPOLATION)
    // =========================================================================

    function applyWorldSnapshot(state, snapshot, localClientId) {
        if (!state || !snapshot) return;
        const gd = getGameData();

        if (snapshot.worldTime != null) state.worldTime = Number(snapshot.worldTime) || 0;
        else if (snapshot.time != null) state.worldTime = Number(snapshot.time) || 0;

        if (snapshot.zone != null) state.zone = snapshot.zone;
        if (snapshot.dungeonId !== undefined) state.dungeonId = snapshot.dungeonId;
        if (snapshot.dungeonCleared !== undefined) state.dungeonCleared = !!snapshot.dungeonCleared;
        if (snapshot.waveInfo !== undefined) state.waveInfo = snapshot.waveInfo;
        else if (snapshot.wave !== undefined) state.waveInfo = snapshot.wave;

        // 1) Reconcile Players (local vitals + remote interpolation map)
        if (snapshot.players) {
            const list = Array.isArray(snapshot.players) ? snapshot.players : Object.values(snapshot.players);
            _seenIds.clear();

            for (let i = 0; i < list.length; i++) {
                const p = list[i];
                if (!p || p.id == null) continue;

                if (p.id === localClientId) {
                    const lp = state.player;
                    const prevHp = lp.hp;
                    const wasDead = lp.dead;

                    if (p.maxHp != null) lp.maxHp = p.maxHp;
                    if (p.hp != null) lp.hp = p.hp;
                    if (p.maxMana != null) lp.maxMana = p.maxMana;
                    if (p.mana != null) lp.mana = p.mana;
                    if (p.maxStamina != null) lp.maxStamina = p.maxStamina;
                    if (p.stamina != null) {
                        // Avoid rubber-banding stamina bar up during brief post-dash prediction lock
                        if (state._dashPredictLock <= 0 || p.stamina < lp.stamina) {
                            lp.stamina = p.stamina;
                        }
                    }
                    if (p.dead !== undefined) lp.dead = !!p.dead;
                    const justRespawned = wasDead && !lp.dead;

                    // Trigger hurt feedback if authoritative HP dropped cleanly
                    if (p.hp != null && prevHp - p.hp >= 1 && lp.hurtCooldown <= 0 && !lp.dead) {
                        const dmgTaken = Math.round(prevHp - p.hp);
                        lp.hitFlash = 0.20;
                        lp.hurtCooldown = 0.14;
                        addScreenShake(state, clamp(3.5 + dmgTaken * 0.08, 4, 10));
                        spawnFloatingText(state, lp.x, lp.y - lp.radius - 10, '-' + dmgTaken, '#ef4444', 17);
                        spawnParticles(state, lp.x, lp.y, 10, {
                            color: '#ef4444',
                            altColor: '#fca5a5',
                            speedMin: 70,
                            speedMax: 190,
                            sizeMin: 2.5,
                            sizeMax: 5
                        });
                    }

                    // Only snap local player position on explicit teleport/respawn or huge desync
                    if (Number.isFinite(p.x) && Number.isFinite(p.y)) {
                        const forceSnap = !!(justRespawned || p.teleported || p.forceTeleport || snapshot.forceTeleport);
                        if (forceSnap || distSq(lp.x, lp.y, p.x, p.y) > CONSTANTS.LOCAL_SNAP_DISTANCE_SQ) {
                            lp.x = p.x;
                            lp.y = p.y;
                            lp.vx = 0;
                            lp.vy = 0;
                            if (justRespawned) {
                                spawnShockwave(state, lp.x, lp.y, 90, '#4ade80', { life: 0.4, lineWidth: 4 });
                            }
                        }
                    }
                    continue;
                }

                _seenIds.add(p.id);
                const existing = state.remotePlayers.get(p.id);
                const px = Number.isFinite(p.x) ? p.x : 0;
                const py = Number.isFinite(p.y) ? p.y : 0;
                const pr = Number.isFinite(p.r) ? p.r : (Number.isFinite(p.angle) ? p.angle : 0);

                if (existing) {
                    existing.targetX = px;
                    existing.targetY = py;
                    existing.targetR = pr;
                    if (distSq(existing.x, existing.y, px, py) > CONSTANTS.SNAP_DISTANCE_SQ) {
                        existing.x = px;
                        existing.y = py;
                        existing.r = pr;
                    }
                    existing.vx = Number.isFinite(p.vx) ? p.vx : existing.vx;
                    existing.vy = Number.isFinite(p.vy) ? p.vy : existing.vy;
                    if (p.name != null) existing.name = p.name;
                    if (p.color != null) existing.color = p.color;
                    if (p.hp != null) existing.hp = p.hp;
                    if (p.maxHp != null) existing.maxHp = p.maxHp;
                    if (p.level != null) existing.level = p.level;
                    if (p.activeSlot != null) existing.activeSlot = p.activeSlot;
                    if (p.weapon != null) existing.weapon = p.weapon;
                    if (p.armor != null) existing.armor = p.armor;
                    if (p.pickaxe != null) existing.pickaxe = p.pickaxe;
                    if (p.axe != null) existing.axe = p.axe;
                    if (p.enchantment !== undefined) existing.enchantment = p.enchantment;
                    if (p.armorEnchantment !== undefined) existing.armorEnchantment = p.armorEnchantment;
                    if (p.isDashing !== undefined) existing.isDashing = !!p.isDashing;
                    if (p.invuln !== undefined) existing.invuln = !!p.invuln;
                    if (p.dead !== undefined) existing.dead = !!p.dead;
                    if (p.zone != null) existing.zone = p.zone;
                } else {
                    state.remotePlayers.set(p.id, {
                        id: p.id,
                        name: p.name || 'Adventurer',
                        color: p.color || '#38bdf8',
                        x: px,
                        y: py,
                        targetX: px,
                        targetY: py,
                        vx: Number.isFinite(p.vx) ? p.vx : 0,
                        vy: Number.isFinite(p.vy) ? p.vy : 0,
                        r: pr,
                        targetR: pr,
                        radius: p.radius || 20,
                        hp: p.hp != null ? p.hp : 120,
                        maxHp: p.maxHp != null ? p.maxHp : 120,
                        level: p.level || 1,
                        activeSlot: p.activeSlot || 'weapon',
                        weapon: p.weapon || 'basic_sword',
                        armor: p.armor || 'none',
                        pickaxe: p.pickaxe || 'wood_pickaxe',
                        axe: p.axe || 'wood_axe',
                        enchantment: p.enchantment || null,
                        armorEnchantment: p.armorEnchantment || null,
                        isDashing: !!p.isDashing,
                        invuln: !!p.invuln,
                        dead: !!p.dead,
                        zone: p.zone || state.zone,
                        walkPhase: 0,
                        hitFlash: 0,
                        squash: 0,
                        kbOffsetX: 0,
                        kbOffsetY: 0,
                        _afterimageAccum: 0
                    });
                }
            }

            for (const id of state.remotePlayers.keys()) {
                if (!_seenIds.has(id)) state.remotePlayers.delete(id);
            }
        }

        // 2) Reconcile Enemies (preserving active hitFlash / squash / kbOffset!)
        if (snapshot.enemies) {
            const list = Array.isArray(snapshot.enemies) ? snapshot.enemies : Object.values(snapshot.enemies);
            _seenIds.clear();

            for (let i = 0; i < list.length; i++) {
                const e = list[i];
                if (!e || e.id == null) continue;
                _seenIds.add(e.id);

                const ex = Number.isFinite(e.x) ? e.x : 0;
                const ey = Number.isFinite(e.y) ? e.y : 0;
                const er = Number.isFinite(e.r) ? e.r : (Number.isFinite(e.angle) ? e.angle : 0);
                const existing = state.enemies.get(e.id);

                if (existing) {
                    existing.targetX = ex;
                    existing.targetY = ey;
                    existing.targetR = er;
                    if (distSq(existing.x, existing.y, ex, ey) > CONSTANTS.SNAP_DISTANCE_SQ) {
                        existing.x = ex;
                        existing.y = ey;
                        existing.r = er;
                    }
                    existing.vx = Number.isFinite(e.vx) ? e.vx : existing.vx;
                    existing.vy = Number.isFinite(e.vy) ? e.vy : existing.vy;
                    if (e.hp != null) existing.hp = e.hp;
                    if (e.maxHp != null) existing.maxHp = e.maxHp;
                    if (e.state != null) existing.state = e.state;
                    if (e.dead !== undefined) existing.dead = !!e.dead;
                    if (e.slowTimer != null) existing.slowTimer = e.slowTimer;
                    if (e.burnTimer != null) existing.burnTimer = e.burnTimer;
                    if (e.stunTimer != null) existing.stunTimer = e.stunTimer;
                    if (e.attackAnim != null) existing.attackAnim = e.attackAnim;
                    if (e.size != null) existing.size = e.size;
                } else {
                    const def = (gd && gd.ENEMIES && gd.ENEMIES[e.type]) || null;
                    state.enemies.set(e.id, {
                        id: e.id,
                        type: e.type || 'slime',
                        name: e.name || (def && def.name) || 'Monster',
                        isBoss: e.isBoss !== undefined ? !!e.isBoss : !!(def && def.isBoss),
                        isAlly: e.isAlly !== undefined ? !!e.isAlly : !!(def && def.isAlly),
                        ownerId: e.ownerId || null,
                        x: ex,
                        y: ey,
                        targetX: ex,
                        targetY: ey,
                        vx: Number.isFinite(e.vx) ? e.vx : 0,
                        vy: Number.isFinite(e.vy) ? e.vy : 0,
                        r: er,
                        targetR: er,
                        size: e.size || (def && def.size) || 20,
                        hp: e.hp != null ? e.hp : ((def && def.hp) || 50),
                        maxHp: e.maxHp != null ? e.maxHp : ((def && def.hp) || 50),
                        color: e.color || (def && def.color) || '#4ade80',
                        accentColor: e.accentColor || (def && def.accentColor) || '#166534',
                        weapon: e.weapon || (def && def.weapon) || null,
                        state: e.state || 'idle',
                        dead: !!e.dead,
                        hitFlash: 0,
                        squash: 0,
                        bouncePhase: Math.random() * TWO_PI,
                        kbOffsetX: 0,
                        kbOffsetY: 0,
                        slowTimer: e.slowTimer || 0,
                        burnTimer: e.burnTimer || 0,
                        stunTimer: e.stunTimer || 0,
                        attackAnim: e.attackAnim || 0
                    });
                }
            }

            for (const id of state.enemies.keys()) {
                if (!_seenIds.has(id)) state.enemies.delete(id);
            }
        }

        // 3) Reconcile Projectiles (O(1) map lookup + smooth extrapolation)
        if (Array.isArray(snapshot.projectiles)) {
            const list = snapshot.projectiles;
            const pMap = state._projectileMap;
            _seenIds.clear();
            state.projectiles.length = 0;

            for (let i = 0; i < list.length; i++) {
                const pr = list[i];
                if (!pr) continue;
                const pid = pr.id != null ? pr.id : ('p_' + i);
                _seenIds.add(pid);

                const px = Number.isFinite(pr.x) ? pr.x : 0;
                const py = Number.isFinite(pr.y) ? pr.y : 0;
                const existing = pMap.get(pid);

                if (existing) {
                    existing.targetX = px;
                    existing.targetY = py;
                    if (distSq(existing.x, existing.y, px, py) > CONSTANTS.SNAP_DISTANCE_SQ) {
                        existing.x = px;
                        existing.y = py;
                    }
                    existing.vx = Number.isFinite(pr.vx) ? pr.vx : existing.vx;
                    existing.vy = Number.isFinite(pr.vy) ? pr.vy : existing.vy;
                    if (pr.r != null) existing.r = pr.r;
                    if (pr.size != null) existing.size = pr.size;
                    if (pr.radius != null) existing.radius = pr.radius;
                    if (pr.color != null) existing.color = pr.color;
                    if (pr.secondaryColor != null) existing.secondaryColor = pr.secondaryColor;
                    if (pr.spellId != null) existing.spellId = pr.spellId;
                    if (pr.type != null) existing.type = pr.type;
                    if (pr.isEnemy !== undefined) existing.isEnemy = !!pr.isEnemy;
                    if (pr.ownerId !== undefined) existing.ownerId = pr.ownerId;
                    state.projectiles.push(existing);
                } else {
                    const spellDef = (gd && gd.SPELLS && pr.spellId) ? gd.SPELLS[pr.spellId] : null;
                    const created = {
                        id: pid,
                        x: px,
                        y: py,
                        targetX: px,
                        targetY: py,
                        vx: Number.isFinite(pr.vx) ? pr.vx : 0,
                        vy: Number.isFinite(pr.vy) ? pr.vy : 0,
                        r: Number.isFinite(pr.r) ? pr.r : Math.atan2(pr.vy || 0, pr.vx || 1),
                        size: pr.size || pr.radius || (spellDef && spellDef.size) || 10,
                        radius: pr.radius || pr.size || (spellDef && spellDef.size) || 10,
                        color: pr.color || (spellDef && spellDef.color) || (pr.isEnemy ? '#f97316' : '#60a5fa'),
                        secondaryColor: pr.secondaryColor || (spellDef && spellDef.secondaryColor) || '#ffffff',
                        spellId: pr.spellId || pr.type || null,
                        type: pr.type || pr.spellId || 'bolt',
                        isEnemy: !!pr.isEnemy,
                        ownerId: pr.ownerId || null,
                        age: 0
                    };
                    pMap.set(pid, created);
                    state.projectiles.push(created);
                }
            }

            for (const id of pMap.keys()) {
                if (!_seenIds.has(id)) pMap.delete(id);
            }
        }

        // 4) Reconcile Loot Drops (preserving smooth bobPhase per drop id)
        if (Array.isArray(snapshot.drops)) {
            const list = snapshot.drops;
            const dMap = state._dropMap;
            _seenIds.clear();
            state.drops.length = 0;

            for (let i = 0; i < list.length; i++) {
                const d = list[i];
                if (!d) continue;
                const did = d.id != null ? d.id : ('d_' + i);
                _seenIds.add(did);

                const existing = dMap.get(did);
                if (existing) {
                    existing.x = Number.isFinite(d.x) ? d.x : existing.x;
                    existing.y = Number.isFinite(d.y) ? d.y : existing.y;
                    if (d.qty != null) existing.qty = d.qty;
                    if (d.amount != null) existing.amount = d.amount;
                    state.drops.push(existing);
                } else {
                    const created = Object.assign({}, d, {
                        id: did,
                        bobPhase: Math.random() * TWO_PI
                    });
                    dMap.set(did, created);
                    state.drops.push(created);
                }
            }

            for (const id of dMap.keys()) {
                if (!_seenIds.has(id)) dMap.delete(id);
            }
        }

        // 5) Reconcile Broken Pots Set
        if (snapshot.brokenPots) {
            state.brokenPots.clear();
            if (Array.isArray(snapshot.brokenPots)) {
                for (let i = 0; i < snapshot.brokenPots.length; i++) {
                    const pid = snapshot.brokenPots[i];
                    state.brokenPots.add(pid);
                    state.nodeFx.delete(pid);
                }
            } else if (snapshot.brokenPots instanceof Set) {
                for (const pid of snapshot.brokenPots) {
                    state.brokenPots.add(pid);
                    state.nodeFx.delete(pid);
                }
            }
        }

        // 6) Reconcile Depleted Resource Nodes Map
        if (snapshot.depletedNodes) {
            state.depletedNodes.clear();
            if (Array.isArray(snapshot.depletedNodes)) {
                for (let i = 0; i < snapshot.depletedNodes.length; i++) {
                    const entry = snapshot.depletedNodes[i];
                    if (typeof entry === 'string') {
                        state.depletedNodes.set(entry, { depleted: true });
                        state.nodeFx.delete(entry);
                    } else if (entry && entry.id != null) {
                        state.depletedNodes.set(entry.id, entry);
                        state.nodeFx.delete(entry.id);
                    }
                }
            } else if (typeof snapshot.depletedNodes === 'object') {
                const keys = Object.keys(snapshot.depletedNodes);
                for (let i = 0; i < keys.length; i++) {
                    const nid = keys[i];
                    const val = snapshot.depletedNodes[nid];
                    state.depletedNodes.set(nid, typeof val === 'object' && val !== null ? val : { respawnAt: val });
                    state.nodeFx.delete(nid);
                }
            }
        }
    }

    // =========================================================================
    // 6. SERVER COMBAT FX PACKET HANDLER (DEDUPED + ENCHANT / CRIT / KILL JUICE)
    // =========================================================================

    function applyCombatFx(state, fx, localClientId) {
        if (!state || !fx) return;

        const kind = fx.kind || fx.fxType || fx.event || 'hit';
        const attackerId = fx.attackerId || fx.playerId || fx.casterId || null;
        const isLocalAttacker = !!(localClientId && attackerId === localClientId);
        const targetId = fx.targetId || fx.enemyId || fx.nodeId || fx.potId || null;
        const x = Number.isFinite(fx.x) ? fx.x : (Number.isFinite(fx.hitX) ? fx.hitX : state.player.x);
        const y = Number.isFinite(fx.y) ? fx.y : (Number.isFinite(fx.hitY) ? fx.hitY : state.player.y);
        const dmg = fx.dmg != null ? Math.round(fx.dmg) : (fx.damage != null ? Math.round(fx.damage) : 0);

        // --- LEVEL UP CELEBRATION ---
        if (kind === 'level_up') {
            const lx = (isLocalAttacker || !Number.isFinite(fx.x)) ? state.player.x : fx.x;
            const ly = (isLocalAttacker || !Number.isFinite(fx.y)) ? state.player.y : fx.y;
            const lvl = fx.level != null ? fx.level : '';
            spawnShockwave(state, lx, ly, 160, '#fbbf24', { startRadius: 16, life: 0.55, lineWidth: 5 });
            spawnShockwave(state, lx, ly, 115, '#38bdf8', { startRadius: 10, life: 0.42, lineWidth: 3 });
            spawnParticles(state, lx, ly, 36, {
                color: '#fbbf24',
                altColor: '#38bdf8',
                speedMin: 90,
                speedMax: 300,
                sizeMin: 3,
                sizeMax: 6.5,
                lifeMin: 0.45,
                lifeMax: 0.95,
                drag: 3.5,
                shape: 'diamond'
            });
            spawnFloatingText(state, lx, ly - 44, 'LEVEL UP!' + (lvl ? ' Lv.' + lvl : ''), '#fde047', 24, {
                life: 1.5,
                vy: -42,
                popScale: 1.45
            });
            if (isLocalAttacker) addScreenShake(state, 9);
            return;
        }

        // --- DUNGEON CLEAR / BOSS DEFEATED / QUEST COMPLETE ---
        if (kind === 'dungeon_clear' || kind === 'quest_complete') {
            const label = fx.label || fx.text || (kind === 'dungeon_clear' ? 'DUNGEON CLEARED!' : 'QUEST COMPLETE!');
            spawnShockwave(state, state.player.x, state.player.y, 190, '#4ade80', { life: 0.65, lineWidth: 5 });
            spawnParticles(state, state.player.x, state.player.y, 34, {
                color: '#fbbf24',
                altColor: '#4ade80',
                speedMin: 100,
                speedMax: 320,
                sizeMin: 3,
                sizeMax: 6,
                lifeMin: 0.5,
                lifeMax: 1.0,
                drag: 3.2
            });
            spawnFloatingText(state, state.player.x, state.player.y - 52, label, '#4ade80', 22, {
                life: 1.7,
                vy: -36,
                popScale: 1.4
            });
            addScreenShake(state, 8);
            return;
        }

        // --- POT SHATTER ---
        if (kind === 'pot_break' || kind === 'pot_shatter' || fx.targetKind === 'pot') {
            if (targetId) {
                state.brokenPots.add(targetId);
                state.nodeFx.delete(targetId);
            }
            const shardCols = getPotShardColors(fx.variant);
            spawnParticles(state, x, y, 18, {
                color: shardCols.main,
                altColor: shardCols.alt,
                speedMin: 75,
                speedMax: 240,
                sizeMin: 2.8,
                sizeMax: 6.0,
                lifeMin: 0.28,
                lifeMax: 0.58,
                shape: 'square'
            });
            if (fx.gold && fx.gold > 0) {
                spawnFloatingText(state, x, y - 18, '+' + Math.round(fx.gold) + 'g', '#fbbf24', 16);
            }
            if (isLocalAttacker) addScreenShake(state, 4.2);
            return;
        }

        // --- RESOURCE HARVEST / NODE DEPLETED ---
        if (kind === 'resource_harvest' || kind === 'node_depleted' || kind === 'gather' || fx.targetKind === 'resource') {
            const depleted = !!(fx.depleted || kind === 'resource_harvest' || kind === 'node_depleted');
            if (depleted && targetId) {
                state.depletedNodes.set(targetId, { respawnAt: fx.respawnAt || 0, depleted: true });
                state.nodeFx.delete(targetId);
            } else if (targetId) {
                state.nodeFx.set(targetId, {
                    hitFlash: 0.14,
                    shake: 1.0,
                    hp: fx.hp,
                    maxHp: fx.maxHp
                });
            }

            const matColor = fx.color || '#4ade80';
            if (depleted) {
                spawnParticles(state, x, y, 22, {
                    color: matColor,
                    altColor: '#fef08a',
                    speedMin: 75,
                    speedMax: 230,
                    sizeMin: 3.0,
                    sizeMax: 6.2,
                    lifeMin: 0.30,
                    lifeMax: 0.65,
                    shape: 'diamond'
                });
                const label = fx.itemName
                    ? ('+' + (fx.qty || 1) + ' ' + fx.itemName)
                    : (fx.text || 'Harvested!');
                spawnFloatingText(state, x, y - 24, label, matColor, 17, { life: 1.15, vy: -52 });
                if (isLocalAttacker) addScreenShake(state, 4.5);
            } else if (!isLocalAttacker) {
                spawnParticles(state, x, y, 8, {
                    color: matColor,
                    speedMin: 60,
                    speedMax: 165,
                    sizeMin: 2.2,
                    sizeMax: 4.5,
                    lifeMin: 0.18,
                    lifeMax: 0.36
                });
                if (dmg > 0) {
                    spawnFloatingText(state, x, y - 20, '-' + dmg, matColor, 14);
                }
            }
            return;
        }

        // --- REMOTE DASH ---
        if (kind === 'dash') {
            if (!isLocalAttacker) {
                const backAng = Math.atan2(-(fx.dy || 0), -(fx.dx || 1));
                spawnParticles(state, x, y, 12, {
                    color: '#38bdf8',
                    altColor: '#ffffff',
                    angle: backAng,
                    spread: 1.2,
                    speedMin: 70,
                    speedMax: 210,
                    sizeMin: 2.2,
                    sizeMax: 4.5,
                    lifeMin: 0.16,
                    lifeMax: 0.32
                });
                spawnDashAfterimage(state, x, y, fx.aimAngle || 0, 20, '#38bdf8', 'weapon');
            }
            return;
        }

        // --- SPELL AOE / HEAL / NOVA / EXPLOSION ---
        if (
            kind === 'explosion' || kind === 'nova' || kind === 'frost_nova' ||
            kind === 'mana_burst' || kind === 'heal' || kind === 'party_heal' ||
            kind === 'hollow_purple' || kind === 'spell_fx'
        ) {
            const rad = fx.radius || 140;
            const col = fx.color || (kind === 'heal' || kind === 'party_heal' ? '#4ade80' : (kind === 'frost_nova' ? '#38bdf8' : '#f97316'));
            const alt = fx.secondaryColor || '#fef08a';
            spawnShockwave(state, x, y, rad, col, { startRadius: 14, life: 0.38, lineWidth: 5 });
            spawnParticles(state, x, y, kind === 'hollow_purple' ? 28 : 20, {
                color: col,
                altColor: alt,
                speedMin: 70,
                speedMax: Math.min(340, rad * 1.9),
                sizeMin: 2.5,
                sizeMax: 6.0,
                lifeMin: 0.25,
                lifeMax: 0.58
            });
            if (kind === 'mana_burst') {
                for (let b = 0; b < 6; b++) {
                    const ang = (b / 6) * TWO_PI + Math.random() * 0.35;
                    spawnLightningArc(state, x, y, x + Math.cos(ang) * rad * 0.9, y + Math.sin(ang) * rad * 0.9, '#fde047');
                }
            }
            if ((kind === 'heal' || kind === 'party_heal') && fx.healAmount > 0) {
                spawnFloatingText(state, x, y - 28, '+' + Math.round(fx.healAmount) + ' HP', '#4ade80', 17);
            }
            if (distSq(x, y, state.player.x, state.player.y) < 550 * 550) {
                addScreenShake(state, fx.screenShake || (kind === 'hollow_purple' ? 11 : (kind === 'heal' ? 0 : 5.5)));
            }
            return;
        }

        // --- PICKUP / LOOT ---
        if (kind === 'pickup' || kind === 'drop_pickup') {
            const text = fx.text || (fx.gold ? '+' + Math.round(fx.gold) + 'g' : (fx.itemName ? '+' + (fx.qty || 1) + ' ' + fx.itemName : ''));
            if (text) {
                spawnFloatingText(state, x, y - 16, text, fx.color || '#fbbf24', 15, { life: 0.95, vy: -48 });
            }
            spawnParticles(state, x, y, 8, {
                color: fx.color || '#fbbf24',
                altColor: '#ffffff',
                speedMin: 40,
                speedMax: 120,
                sizeMin: 2,
                sizeMax: 3.8,
                lifeMin: 0.2,
                lifeMax: 0.38
            });
            return;
        }

        // --- ENEMY HIT / KILL / CRIT / ENCHANTMENT PROCS ---
        const enemy = targetId ? state.enemies.get(targetId) : null;
        const tx = enemy ? enemy.x : x;
        const ty = enemy ? enemy.y : y;
        const tSize = enemy ? (enemy.size || 20) : 20;

        const isCrit = !!fx.crit;
        const isKilled = !!(fx.killed || kind === 'kill' || kind === 'enemy_kill');
        const isMelee = fx.source === 'melee' || kind === 'melee_hit' || kind === 'hit';
        const recentLocalHit = !!(
            isLocalAttacker &&
            isMelee &&
            targetId &&
            state._recentLocalHits.has(targetId)
        );

        // If attacked by someone else (or by a spell / DoT / thorns), apply flash, knockback nudge & base damage number!
        if (!recentLocalHit) {
            if (enemy) {
                enemy.hitFlash = 0.14;
                enemy.squash = Math.max(enemy.squash, 0.34);
                if (Number.isFinite(fx.kbX) || Number.isFinite(fx.kbY)) {
                    enemy.kbOffsetX = clamp((enemy.kbOffsetX || 0) + (fx.kbX || 0) * 0.05, -26, 26);
                    enemy.kbOffsetY = clamp((enemy.kbOffsetY || 0) + (fx.kbY || 0) * 0.05, -26, 26);
                }
            }
            if (dmg > 0 && !isCrit) {
                const dmgColor = fx.color || (fx.source === 'burn' ? '#fb923c' : (fx.source === 'spell' ? '#93c5fd' : '#ffffff'));
                spawnFloatingText(state, tx, ty - tSize - 8, '-' + dmg, dmgColor, fx.source === 'burn' ? 13 : 16);
            }
            spawnParticles(state, tx, ty, 8, {
                color: fx.color || '#fef08a',
                altColor: '#ffffff',
                speedMin: 65,
                speedMax: 185,
                sizeMin: 2,
                sizeMax: 4.5,
                lifeMin: 0.18,
                lifeMax: 0.38
            });
        }

        // Special CRIT celebration (even for local attacker!)
        if (isCrit) {
            spawnFloatingText(state, tx, ty - tSize - 22, 'CRIT! -' + (dmg || '!'), '#fbbf24', 21, {
                life: 1.05,
                vy: -72,
                popScale: 1.45,
                strokeColor: '#7c2d12'
            });
            spawnParticles(state, tx, ty, 16, {
                color: '#fde047',
                altColor: '#f97316',
                speedMin: 110,
                speedMax: 290,
                sizeMin: 2.5,
                sizeMax: 5.5,
                lifeMin: 0.22,
                lifeMax: 0.46,
                shape: 'diamond'
            });
            if (isLocalAttacker) addScreenShake(state, 7.5);
        }

        // Special ENCHANTMENT / CRAFT EFFECT PROCS (always rendered!)
        const proc = fx.enchantProc || fx.proc || null;
        if (proc) {
            const procType = typeof proc === 'string' ? proc : proc.type;
            if (procType === 'burn' || procType === 'molten_core') {
                if (enemy) enemy.burnTimer = Math.max(enemy.burnTimer, 3.0);
                spawnParticles(state, tx, ty, 14, {
                    color: '#f97316',
                    altColor: '#fde047',
                    speedMin: 60,
                    speedMax: 200,
                    sizeMin: 2.5,
                    sizeMax: 5.5,
                    lifeMin: 0.24,
                    lifeMax: 0.52
                });
                spawnFloatingText(state, tx, ty - tSize - 26, 'BURN!', '#fb923c', 13, { life: 0.75, vy: -50 });
            } else if (procType === 'slow' || procType === 'frost' || procType === 'permafrost') {
                if (enemy) enemy.slowTimer = Math.max(enemy.slowTimer, 2.8);
                spawnParticles(state, tx, ty, 14, {
                    color: '#38bdf8',
                    altColor: '#e0f2fe',
                    speedMin: 65,
                    speedMax: 210,
                    sizeMin: 2.5,
                    sizeMax: 5.2,
                    lifeMin: 0.24,
                    lifeMax: 0.52,
                    shape: 'diamond'
                });
                spawnFloatingText(state, tx, ty - tSize - 26, 'CHILL!', '#7dd3fc', 13, { life: 0.75, vy: -50 });
            } else if (procType === 'chain_lightning' || procType === 'shock') {
                const targets = (typeof proc === 'object' && Array.isArray(proc.targets)) ? proc.targets : (fx.chainTargets || []);
                let prevX = tx;
                let prevY = ty;
                for (let t = 0; t < targets.length; t++) {
                    const ct = targets[t];
                    if (ct && Number.isFinite(ct.x) && Number.isFinite(ct.y)) {
                        spawnLightningArc(state, prevX, prevY, ct.x, ct.y, '#fde047');
                        spawnParticles(state, ct.x, ct.y, 8, {
                            color: '#fde047',
                            altColor: '#ffffff',
                            speedMin: 70,
                            speedMax: 190
                        });
                        if (ct.dmg) {
                            spawnFloatingText(state, ct.x, ct.y - 22, '-' + Math.round(ct.dmg), '#fde047', 15);
                        }
                        prevX = ct.x;
                        prevY = ct.y;
                    }
                }
                if (targets.length === 0) {
                    spawnLightningArc(state, tx - 26, ty - 28, tx + 26, ty + 18, '#fde047');
                }
                spawnFloatingText(state, tx, ty - tSize - 28, 'ZAP!', '#fde047', 14, { life: 0.75 });
                if (isLocalAttacker) addScreenShake(state, 5.5);
            } else if (procType === 'lifesteal' || procType === 'vampiric') {
                const healAmt = (typeof proc === 'object' && proc.amount) || fx.lifestealAmount || 0;
                spawnParticles(state, tx, ty, 10, {
                    color: '#ef4444',
                    altColor: '#fca5a5',
                    speedMin: 50,
                    speedMax: 140
                });
                if (isLocalAttacker && healAmt > 0) {
                    spawnFloatingText(state, state.player.x, state.player.y - 28, '+' + Math.round(healAmt) + ' HP', '#4ade80', 14);
                }
            } else if (procType === 'crushing' || procType === 'stun') {
                if (enemy) enemy.stunTimer = Math.max(enemy.stunTimer, 0.45);
                spawnShockwave(state, tx, ty, 58, '#c084fc', { startRadius: 8, life: 0.26, lineWidth: 3 });
                spawnFloatingText(state, tx, ty - tSize - 26, 'STUN!', '#c084fc', 14, { life: 0.75 });
                if (isLocalAttacker) addScreenShake(state, 6.2);
            } else if (procType === 'living_bark') {
                spawnParticles(state, tx, ty, 8, { color: '#34d399', altColor: '#a7f3d0', speedMin: 40, speedMax: 130 });
            }
        }

        // Special KILL burst (always rendered!)
        if (isKilled) {
            const isBoss = !!(fx.isBoss || (enemy && enemy.isBoss));
            const deathCol = (enemy && enemy.color) || fx.enemyColor || '#f97316';
            const accentCol = (enemy && enemy.accentColor) || '#fef08a';
            spawnParticles(state, tx, ty, isBoss ? 44 : 22, {
                color: deathCol,
                altColor: accentCol,
                speedMin: 70,
                speedMax: isBoss ? 340 : 230,
                sizeMin: isBoss ? 3.5 : 2.5,
                sizeMax: isBoss ? 7.5 : 5.5,
                lifeMin: 0.30,
                lifeMax: isBoss ? 0.95 : 0.62,
                drag: 3.8
            });
            if (isBoss) {
                spawnShockwave(state, tx, ty, 220, '#fbbf24', { startRadius: 20, life: 0.6, lineWidth: 6 });
                spawnFloatingText(state, tx, ty - tSize - 30, 'BOSS DEFEATED!', '#fbbf24', 24, {
                    life: 1.6,
                    vy: -38,
                    popScale: 1.45
                });
                addScreenShake(state, 14);
            } else if (isLocalAttacker) {
                addScreenShake(state, 5.2);
            }

            if (fx.gold && fx.gold > 0) {
                spawnFloatingText(state, tx + 10, ty - tSize - 10, '+' + Math.round(fx.gold) + 'g', '#fbbf24', 15, {
                    life: 1.05,
                    vy: -48
                });
            }
            if (fx.exp && fx.exp > 0) {
                spawnFloatingText(state, tx - 10, ty - tSize - 24, '+' + Math.round(fx.exp) + ' XP', '#a78bfa', 14, {
                    life: 1.05,
                    vy: -42
                });
            }
        }
    }

    // =========================================================================
    // 7. VISUAL INTERPOLATION & POOL DECAY (60-240HZ FRAMERATE INDEPENDENT)
    // =========================================================================

    function stepVisuals(state, dt) {
        if (!state) return;

        const safeDt = Math.min(Math.max(Number(dt) || 0, 0), 0.05);
        state.simTime += safeDt;

        const posAlpha = 1 - Math.exp(-CONSTANTS.INTERP_RATE * safeDt);
        const angAlpha = 1 - Math.exp(-CONSTANTS.ANGLE_INTERP_RATE * safeDt);
        const kbDecay = Math.exp(-14 * safeDt);
        const squashDecay = Math.exp(-12 * safeDt);

        // 1) Interpolate Remote Players
        for (const rp of state.remotePlayers.values()) {
            const prevX = rp.x;
            const prevY = rp.y;
            rp.x += (rp.targetX - rp.x) * posAlpha;
            rp.y += (rp.targetY - rp.y) * posAlpha;
            rp.r = normalizeAngle(rp.r + normalizeAngle(rp.targetR - rp.r) * angAlpha);

            const moveDist = Math.hypot(rp.x - prevX, rp.y - prevY);
            if (moveDist > 0.3) {
                rp.walkPhase = (rp.walkPhase + moveDist * 0.045) % TWO_PI;
            }

            if (rp.hitFlash > 0) rp.hitFlash = Math.max(0, rp.hitFlash - safeDt);
            if (rp.squash > 0.005) rp.squash *= squashDecay; else rp.squash = 0;
            if (Math.abs(rp.kbOffsetX) > 0.1) rp.kbOffsetX *= kbDecay; else rp.kbOffsetX = 0;
            if (Math.abs(rp.kbOffsetY) > 0.1) rp.kbOffsetY *= kbDecay; else rp.kbOffsetY = 0;

            if (rp.isDashing) {
                rp._afterimageAccum = (rp._afterimageAccum || 0) + safeDt;
                if (rp._afterimageAccum >= CONSTANTS.REMOTE_AFTERIMAGE_INTERVAL) {
                    rp._afterimageAccum = 0;
                    spawnDashAfterimage(state, rp.x, rp.y, rp.r, rp.radius || 20, rp.color || '#38bdf8', rp.activeSlot);
                }
            }
        }

        // 2) Interpolate Enemies & Decay Hit / Squash / Knockback / Status Visuals
        for (const enemy of state.enemies.values()) {
            const prevX = enemy.x;
            const prevY = enemy.y;
            enemy.x += (enemy.targetX - enemy.x) * posAlpha;
            enemy.y += (enemy.targetY - enemy.y) * posAlpha;
            enemy.r = normalizeAngle(enemy.r + normalizeAngle(enemy.targetR - enemy.r) * angAlpha);

            const spd = safeDt > 1e-5 ? Math.hypot(enemy.x - prevX, enemy.y - prevY) / safeDt : 0;
            enemy.bouncePhase = (enemy.bouncePhase + safeDt * (spd > 15 ? 7.5 : 3.2)) % TWO_PI;

            if (enemy.hitFlash > 0) enemy.hitFlash = Math.max(0, enemy.hitFlash - safeDt);
            if (enemy.squash > 0.005) enemy.squash *= squashDecay; else enemy.squash = 0;
            if (Math.abs(enemy.kbOffsetX) > 0.1) enemy.kbOffsetX *= kbDecay; else enemy.kbOffsetX = 0;
            if (Math.abs(enemy.kbOffsetY) > 0.1) enemy.kbOffsetY *= kbDecay; else enemy.kbOffsetY = 0;

            if (enemy.slowTimer > 0) enemy.slowTimer = Math.max(0, enemy.slowTimer - safeDt);
            if (enemy.stunTimer > 0) enemy.stunTimer = Math.max(0, enemy.stunTimer - safeDt);
            if (enemy.attackAnim > 0) enemy.attackAnim = Math.max(0, enemy.attackAnim - safeDt);
            if (enemy.burnTimer > 0) {
                enemy.burnTimer = Math.max(0, enemy.burnTimer - safeDt);
                if (Math.random() < safeDt * 7) {
                    spawnParticles(state, enemy.x, enemy.y - (enemy.size || 18) * 0.3, 1, {
                        color: '#f97316',
                        altColor: '#fde047',
                        speedMin: 18,
                        speedMax: 55,
                        sizeMin: 2,
                        sizeMax: 4,
                        lifeMin: 0.2,
                        lifeMax: 0.4,
                        gravity: -80
                    });
                }
            }
        }

        // 3) Smoothly Extrapolate & Interpolate Projectiles
        const projs = state.projectiles;
        for (let i = 0; i < projs.length; i++) {
            const pr = projs[i];
            pr.age = (pr.age || 0) + safeDt;
            pr.targetX += (pr.vx || 0) * safeDt;
            pr.targetY += (pr.vy || 0) * safeDt;
            pr.x += (pr.targetX - pr.x) * posAlpha;
            pr.y += (pr.targetY - pr.y) * posAlpha;

            // Subtle spell trails for dramatic projectiles
            if (
                (pr.spellId === 'fireball' || pr.spellId === 'red_orb' ||
                 pr.spellId === 'blue_vortex' || pr.spellId === 'hollow_purple' ||
                 pr.type === 'magma_ball' || pr.type === 'magma_orb') &&
                Math.random() < safeDt * 24
            ) {
                spawnParticles(state, pr.x, pr.y, 1, {
                    color: pr.color || '#f97316',
                    altColor: pr.secondaryColor || '#fde047',
                    speedMin: 15,
                    speedMax: 65,
                    sizeMin: 2.2,
                    sizeMax: pr.spellId === 'hollow_purple' ? 7.5 : 4.8,
                    lifeMin: 0.16,
                    lifeMax: 0.34,
                    jitter: (pr.radius || 12) * 0.5
                });
            }
        }

        // 4) Animate Loot Drop Bobbing
        const drops = state.drops;
        for (let i = 0; i < drops.length; i++) {
            drops[i].bobPhase = ((drops[i].bobPhase || 0) + safeDt * 3.4) % TWO_PI;
        }

        // 5) Decay Local Resource Node / Pot Shake & Flash
        if (state.nodeFx.size > 0) {
            for (const [id, nfx] of state.nodeFx) {
                nfx.hitFlash = Math.max(0, (nfx.hitFlash || 0) - safeDt);
                nfx.shake = (nfx.shake || 0) * squashDecay;
                if (nfx.shake < 0.01) nfx.shake = 0;
                if (nfx.hitFlash <= 0 && nfx.shake <= 0) {
                    state.nodeFx.delete(id);
                }
            }
        }

        // 6) Age & Prune Weapon Trail Ring Buffer (<= 8 points, preserve order)
        const trail = state.weaponTrail;
        let writeIdx = 0;
        for (let i = 0; i < trail.length; i++) {
            const pt = trail[i];
            pt.age += safeDt;
            if (pt.age < CONSTANTS.WEAPON_TRAIL_MAX_AGE) {
                trail[writeIdx++] = pt;
            }
        }
        trail.length = writeIdx;

        // 7) Decay Screen Shake
        const shake = state.screenShake;
        if (shake.intensity > 0.12) {
            shake.intensity = Math.max(0, shake.intensity * Math.exp(-11 * safeDt) - safeDt * 5);
            shake.x = (Math.random() * 2 - 1) * shake.intensity;
            shake.y = (Math.random() * 2 - 1) * shake.intensity;
        } else {
            shake.intensity = 0;
            shake.x = 0;
            shake.y = 0;
        }

        // 8) Step Particles Pool (Backward O(1) Swap-Pop — Zero Splice-Skip!)
        const particles = state.particles;
        for (let i = particles.length - 1; i >= 0; i--) {
            const p = particles[i];
            p.life -= safeDt;
            if (p.life <= 0) {
                const last = particles.length - 1;
                if (i !== last) particles[i] = particles[last];
                particles.pop();
                continue;
            }
            p.x += p.vx * safeDt;
            p.y += p.vy * safeDt;
            if (p.drag) {
                const d = Math.exp(-p.drag * safeDt);
                p.vx *= d;
                p.vy *= d;
            }
            if (p.gravity) p.vy += p.gravity * safeDt;
            p.alpha = p.life / p.maxLife;
        }

        // 9) Step Floating Texts Pool (Backward O(1) Swap-Pop)
        const texts = state.floatingTexts;
        const textDrag = Math.exp(-3.4 * safeDt);
        const scaleLerp = 1 - Math.exp(-14 * safeDt);
        for (let i = texts.length - 1; i >= 0; i--) {
            const ft = texts[i];
            ft.life -= safeDt;
            if (ft.life <= 0) {
                const last = texts.length - 1;
                if (i !== last) texts[i] = texts[last];
                texts.pop();
                continue;
            }
            ft.x += ft.vx * safeDt;
            ft.y += ft.vy * safeDt;
            ft.vx *= textDrag;
            ft.vy *= textDrag;
            ft.scale += (1.0 - ft.scale) * scaleLerp;
            const frac = ft.life / ft.maxLife;
            ft.alpha = frac < 0.35 ? (frac / 0.35) : 1;
        }

        // 10) Step Dash Afterimages Pool (Backward O(1) Swap-Pop)
        const ghosts = state.dashAfterimages;
        for (let i = ghosts.length - 1; i >= 0; i--) {
            const g = ghosts[i];
            g.life -= safeDt;
            if (g.life <= 0) {
                const last = ghosts.length - 1;
                if (i !== last) ghosts[i] = ghosts[last];
                ghosts.pop();
                continue;
            }
            g.alpha = (g.life / g.maxLife) * (g.initialAlpha || 0.58);
        }

        // 11) Step Lightning Arcs Pool (Backward O(1) Swap-Pop)
        const arcs = state.lightningArcs;
        for (let i = arcs.length - 1; i >= 0; i--) {
            const a = arcs[i];
            a.life -= safeDt;
            if (a.life <= 0) {
                const last = arcs.length - 1;
                if (i !== last) arcs[i] = arcs[last];
                arcs.pop();
                continue;
            }
            a.alpha = a.life / a.maxLife;
        }

        // 12) Step Shockwaves Pool (Backward O(1) Swap-Pop)
        const waves = state.shockwaves;
        const waveLerp = 1 - Math.exp(-10 * safeDt);
        for (let i = waves.length - 1; i >= 0; i--) {
            const w = waves[i];
            w.life -= safeDt;
            if (w.life <= 0) {
                const last = waves.length - 1;
                if (i !== last) waves[i] = waves[last];
                waves.pop();
                continue;
            }
            w.radius += (w.maxRadius - w.radius) * waveLerp;
            w.alpha = (w.life / w.maxLife) * 0.9;
        }
    }

    // =========================================================================
    // 8. SAVE MANAGER (VERSIONED SAFE LOCALSTORAGE PERSISTENCE)
    // =========================================================================

    function getStorageSafe() {
        try {
            if (typeof window !== 'undefined' && window.localStorage) {
                return window.localStorage;
            }
            if (typeof localStorage !== 'undefined' && localStorage) {
                return localStorage;
            }
        } catch (_err) {
            return null;
        }
        return null;
    }

    function createDefaultProfile(name) {
        const gd = getGameData();
        const def = (gd && gd.DEFAULT_PLAYER_LOADOUT) ? gd.DEFAULT_PLAYER_LOADOUT : {
            weapon: 'basic_sword',
            armor: 'none',
            pickaxe: 'wood_pickaxe',
            axe: 'wood_axe',
            enchantment: null,
            armorEnchantment: null,
            weaponRunes: [],
            armorRunes: [],
            runes: [],
            equippedSpells: ['mana_pellet', 'mana_bullet', 'heal', null],
            ownedWeapons: ['basic_sword'],
            ownedTools: ['wood_pickaxe', 'wood_axe'],
            ownedArmors: ['none'],
            ownedSpells: ['mana_pellet', 'mana_bullet', 'heal'],
            ownedRunes: [],
            ownedEnchantments: [],
            ownedArmorEnchantments: [],
            consumables: { bandage: 3, health_potion: 1 }
        };

        return {
            name: (typeof name === 'string' && name.trim()) ? name.trim().slice(0, 20) : 'Adventurer',
            level: 1,
            exp: 0,
            gold: 50,
            skillPoints: 1,
            weapon: def.weapon,
            armor: def.armor,
            pickaxe: def.pickaxe,
            axe: def.axe,
            enchantment: def.enchantment,
            armorEnchantment: def.armorEnchantment,
            weaponRunes: def.weaponRunes.slice(),
            armorRunes: def.armorRunes.slice(),
            runes: def.runes.slice(),
            equippedSpells: def.equippedSpells.slice(),
            ownedWeapons: def.ownedWeapons.slice(),
            ownedTools: def.ownedTools.slice(),
            ownedArmors: def.ownedArmors.slice(),
            ownedSpells: def.ownedSpells.slice(),
            ownedRunes: def.ownedRunes.slice(),
            ownedEnchantments: def.ownedEnchantments.slice(),
            ownedArmorEnchantments: def.ownedArmorEnchantments.slice(),
            consumables: Object.assign({}, def.consumables),
            materials: {},
            skills: {},
            quests: {},
            completedQuests: [],
            clearedDungeons: []
        };
    }

    function sanitizeProfile(raw) {
        if (!raw || typeof raw !== 'object') return null;
        const base = createDefaultProfile(raw.name);
        const merged = Object.assign({}, base, raw);

        merged.level = Math.max(1, Math.floor(Number(merged.level) || 1));
        merged.exp = Math.max(0, Math.floor(Number(merged.exp) || 0));
        merged.gold = Math.max(0, Math.floor(Number(merged.gold) || 0));
        merged.skillPoints = Math.max(0, Math.floor(Number(merged.skillPoints) || 0));

        if (!Array.isArray(merged.weaponRunes)) merged.weaponRunes = [];
        if (!Array.isArray(merged.armorRunes)) merged.armorRunes = [];
        if (!Array.isArray(merged.runes)) merged.runes = [];
        if (!Array.isArray(merged.equippedSpells)) merged.equippedSpells = base.equippedSpells;
        if (!Array.isArray(merged.ownedWeapons) || merged.ownedWeapons.length === 0) merged.ownedWeapons = base.ownedWeapons;
        if (!Array.isArray(merged.ownedTools) || merged.ownedTools.length === 0) merged.ownedTools = base.ownedTools;
        if (!Array.isArray(merged.ownedArmors) || merged.ownedArmors.length === 0) merged.ownedArmors = base.ownedArmors;
        if (!Array.isArray(merged.ownedSpells) || merged.ownedSpells.length === 0) merged.ownedSpells = base.ownedSpells;
        if (!Array.isArray(merged.ownedRunes)) merged.ownedRunes = [];
        if (!Array.isArray(merged.ownedEnchantments)) merged.ownedEnchantments = [];
        if (!Array.isArray(merged.ownedArmorEnchantments)) merged.ownedArmorEnchantments = [];
        if (!merged.consumables || typeof merged.consumables !== 'object') merged.consumables = base.consumables;
        if (!merged.materials || typeof merged.materials !== 'object') merged.materials = {};
        if (!merged.skills || typeof merged.skills !== 'object') merged.skills = {};
        if (!merged.quests || typeof merged.quests !== 'object') merged.quests = {};
        if (!Array.isArray(merged.completedQuests)) merged.completedQuests = [];
        if (!Array.isArray(merged.clearedDungeons)) merged.clearedDungeons = [];

        return merged;
    }

    const SaveManager = {
        SCHEMA_VERSION: CONSTANTS.SAVE_SCHEMA_VERSION,
        DEFAULT_KEY: CONSTANTS.DEFAULT_SAVE_KEY,

        /**
         * Saves a player profile to localStorage with schema version `v2_mp_adv`.
         * Supports both `saveLocal(key, profile)` and `saveLocal(profile)`.
         */
        saveLocal: function saveLocal(keyOrProfile, maybeProfile) {
            const storage = getStorageSafe();
            if (!storage) return false;

            let storageKey = CONSTANTS.DEFAULT_SAVE_KEY;
            let profile = maybeProfile;
            if (maybeProfile === undefined && keyOrProfile && typeof keyOrProfile === 'object') {
                profile = keyOrProfile;
            } else if (typeof keyOrProfile === 'string' && keyOrProfile.trim()) {
                storageKey = keyOrProfile.trim();
            }

            if (!profile || typeof profile !== 'object') return false;

            try {
                const envelope = {
                    version: CONSTANTS.SAVE_SCHEMA_VERSION,
                    savedAt: Date.now(),
                    profile: sanitizeProfile(profile)
                };
                storage.setItem(storageKey, JSON.stringify(envelope));
                return true;
            } catch (_err) {
                return false;
            }
        },

        /**
         * Loads and validates a saved player profile from localStorage.
         * Returns the sanitized profile object, or `null` if none exists or corrupted.
         */
        loadLocal: function loadLocal(key) {
            const storage = getStorageSafe();
            if (!storage) return null;

            const storageKey = (typeof key === 'string' && key.trim()) ? key.trim() : CONSTANTS.DEFAULT_SAVE_KEY;
            try {
                const rawStr = storage.getItem(storageKey);
                if (!rawStr) return null;
                const parsed = JSON.parse(rawStr);
                if (!parsed || typeof parsed !== 'object') return null;

                if (parsed.version === CONSTANTS.SAVE_SCHEMA_VERSION && parsed.profile && typeof parsed.profile === 'object') {
                    return sanitizeProfile(parsed.profile);
                }

                // Graceful migration if a legacy unwrapped profile object was stored under this key
                if (parsed.weapon || parsed.level != null || parsed.gold != null) {
                    return sanitizeProfile(parsed);
                }

                return null;
            } catch (_err) {
                return null;
            }
        },

        /**
         * Removes saved profile data for the given key from localStorage.
         */
        clearLocal: function clearLocal(key) {
            const storage = getStorageSafe();
            if (!storage) return false;
            const storageKey = (typeof key === 'string' && key.trim()) ? key.trim() : CONSTANTS.DEFAULT_SAVE_KEY;
            try {
                storage.removeItem(storageKey);
                return true;
            } catch (_err) {
                return false;
            }
        },

        hasLocal: function hasLocal(key) {
            const storage = getStorageSafe();
            if (!storage) return false;
            const storageKey = (typeof key === 'string' && key.trim()) ? key.trim() : CONSTANTS.DEFAULT_SAVE_KEY;
            try {
                return storage.getItem(storageKey) !== null;
            } catch (_err) {
                return false;
            }
        },

        createDefaultProfile: createDefaultProfile
    };

    // =========================================================================
    // PUBLIC API (`window.CombatEngine`)
    // =========================================================================

    return {
        CONSTANTS: CONSTANTS,
        createCombatState: createCombatState,
        resetZoneState: resetZoneState,
        updateLocalPlayer: updateLocalPlayer,
        applyWorldSnapshot: applyWorldSnapshot,
        applyCombatFx: applyCombatFx,
        stepVisuals: stepVisuals,
        computeClientStats: computeClientStats,
        SaveManager: SaveManager,

        // FX & math utilities exposed for renderer / game / UI
        spawnParticles: spawnParticles,
        spawnFloatingText: spawnFloatingText,
        spawnDashAfterimage: spawnDashAfterimage,
        spawnShockwave: spawnShockwave,
        spawnLightningArc: spawnLightningArc,
        addScreenShake: addScreenShake,
        normalizeAngle: normalizeAngle
    };
}));
