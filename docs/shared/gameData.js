/**
 * Multiplayer Adventure Game — Shared Single Source of Truth (GameData)
 *
 * UMD module:
 *  - Node.js: const GameData = require('../docs/shared/gameData.js');
 *  - Browser: window.GameData
 *
 * Combines the best of v1 & v2 Adventure Game with resource gathering,
 * crafting, runes, weapon enchantments, expanded town shops, dungeons,
 * radial skill tree, and balanced multiplayer progression.
 */
(function (root, factory) {
    if (typeof module === 'object' && module.exports) {
        module.exports = factory();
    } else {
        root.GameData = factory();
    }
}(typeof globalThis !== 'undefined' ? globalThis : (typeof self !== 'undefined' ? self : this), function () {
    'use strict';

    // =========================================================
    // 1. WORLD & PLAYER PHYSICS CONFIGURATION
    // =========================================================

    const WORLD_CONFIG = {
        TOWN_BOUNDS: { minX: -1050, maxX: 1050, minY: -850, maxY: 850 },
        TOWN_SQUARE_BOUNDS: { minX: -220, maxX: 220, minY: -180, maxY: 180 },
        TOWN_GATE_WIDTH: 220,
        OVERWORLD_LIMIT: 6800,
        DUNGEON_ARENA_RADIUS: 950,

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

        MAX_RUNE_SLOTS: 3,
        MAX_EQUIPPED_SPELLS: 4,
        RESPAWN_POS: { x: 0, y: 0 },

        EXP_BASE: 100,
        EXP_GROWTH: 1.28
    };

    // =========================================================
    // 2. BIOMES & PORTALS
    // =========================================================

    const BIOMES = {
        town: {
            id: 'town',
            label: 'Havenbrook Town',
            tier: 0,
            safeZone: true,
            bounds: { minX: -1050, maxX: 1050, minY: -850, maxY: 850 },
            colors: {
                ground: '#b8a586',
                accent: '#948266',
                ambient: '#fff3c4'
            },
            groundColor: '#b8a586',
            accentColor: '#948266',
            ambientColor: '#fff3c4',
            portal: null
        },
        grasslands: {
            id: 'grasslands',
            label: 'Emerald Grasslands',
            tier: 1,
            safeZone: false,
            bounds: { minX: -2200, maxX: 2200, minY: -2200, maxY: 2200 },
            colors: {
                ground: '#3c9142',
                accent: '#2e7634',
                ambient: '#a7f3a0'
            },
            groundColor: '#3c9142',
            accentColor: '#2e7634',
            ambientColor: '#a7f3a0',
            portal: null
        },
        desert: {
            id: 'desert',
            label: 'Sunscorched Desert',
            tier: 2,
            safeZone: false,
            bounds: { minX: -6400, maxX: -2200, minY: -2600, maxY: 2600 },
            colors: {
                ground: '#d6a354',
                accent: '#be8838',
                ambient: '#fde68a'
            },
            groundColor: '#d6a354',
            accentColor: '#be8838',
            ambientColor: '#fde68a',
            portal: { x: -5800, y: 0, dungeonId: 'desert', label: 'Desert Ruins' }
        },
        snow: {
            id: 'snow',
            label: 'Frostpeak Tundra',
            tier: 3,
            safeZone: false,
            bounds: { minX: 2200, maxX: 6400, minY: -2600, maxY: 2600 },
            colors: {
                ground: '#d8e4ef',
                accent: '#b4cbe0',
                ambient: '#ffffff'
            },
            groundColor: '#d8e4ef',
            accentColor: '#b4cbe0',
            ambientColor: '#ffffff',
            portal: { x: 5800, y: 0, dungeonId: 'snow', label: 'Frost Cavern' }
        },
        elf: {
            id: 'elf',
            label: 'Whispering Elven Woods',
            tier: 4,
            safeZone: false,
            bounds: { minX: -2600, maxX: 2600, minY: -6400, maxY: -2200 },
            colors: {
                ground: '#226b2d',
                accent: '#185121',
                ambient: '#6ee7b7'
            },
            groundColor: '#226b2d',
            accentColor: '#185121',
            ambientColor: '#6ee7b7',
            portal: { x: 0, y: -5800, dungeonId: 'elf', label: 'Great Elder Tree' }
        },
        magma: {
            id: 'magma',
            label: 'Volcanic Badlands',
            tier: 5,
            safeZone: false,
            bounds: { minX: -2600, maxX: 2600, minY: 2200, maxY: 6400 },
            colors: {
                ground: '#4a251c',
                accent: '#7c2d12',
                ambient: '#fb923c'
            },
            groundColor: '#4a251c',
            accentColor: '#7c2d12',
            ambientColor: '#fb923c',
            portal: { x: 0, y: 5800, dungeonId: 'magma', label: 'Obsidian Caldera' }
        }
    };

    /**
     * Returns true if world coordinate (x, y) is inside Havenbrook Town.
     * @param {number} x
     * @param {number} y
     * @returns {boolean}
     */
    function isInTown(x, y) {
        const b = WORLD_CONFIG.TOWN_BOUNDS;
        return x >= b.minX && x <= b.maxX && y >= b.minY && y <= b.maxY;
    }

    /**
     * Resolves the biome id at overworld coordinate (x, y) in O(1).
     * @param {number} x
     * @param {number} y
     * @returns {'town'|'grasslands'|'desert'|'snow'|'elf'|'magma'}
     */
    function getBiomeAt(x, y) {
        if (isInTown(x, y)) return 'town';
        const g = BIOMES.grasslands.bounds;
        if (x >= g.minX && x <= g.maxX && y >= g.minY && y <= g.maxY) {
            return 'grasslands';
        }
        if (Math.abs(x) >= Math.abs(y)) {
            return x < 0 ? 'desert' : 'snow';
        }
        return y < 0 ? 'elf' : 'magma';
    }

    // =========================================================
    // 3. MATERIALS (WOOD, ORES, ENEMY DROPS, BOSS RELICS)
    // =========================================================

    const MATERIALS = {
        // Wood
        oak_wood: {
            id: 'oak_wood',
            name: 'Oak Wood',
            category: 'wood',
            sellPrice: 8,
            buyPrice: 20,
            color: '#8b5a2b',
            iconShape: 'log',
            desc: 'Sturdy timber harvested from Grasslands oak trees.'
        },
        sand_wood: {
            id: 'sand_wood',
            name: 'Desert Palm Wood',
            category: 'wood',
            sellPrice: 18,
            buyPrice: 45,
            color: '#c49a52',
            iconShape: 'log',
            desc: 'Sun-hardened wood gathered across the Sunscorched Desert.'
        },
        frost_wood: {
            id: 'frost_wood',
            name: 'Frostpine Timber',
            category: 'wood',
            sellPrice: 34,
            buyPrice: 85,
            color: '#7fa8c9',
            iconShape: 'log',
            desc: 'Dense, frost-kissed pine felled in the Tundra.'
        },
        elder_wood: {
            id: 'elder_wood',
            name: 'Elder Heartwood',
            category: 'wood',
            sellPrice: 60,
            buyPrice: 150,
            color: '#2f855a',
            iconShape: 'log',
            desc: 'Ancient luminous wood resonant with elven magic.'
        },
        cinder_wood: {
            id: 'cinder_wood',
            name: 'Cinderbark Wood',
            category: 'wood',
            sellPrice: 95,
            buyPrice: 240,
            color: '#7c2d12',
            iconShape: 'log',
            desc: 'Heat-forged timber that smolders without burning to ash.'
        },

        // Ores (Copper in Plains -> Iron + Coal/Steel in Desert -> Special Biome Ores)
        copper_ore: {
            id: 'copper_ore',
            name: 'Copper Ore',
            category: 'ore',
            sellPrice: 10,
            buyPrice: 24,
            color: '#d97736',
            iconShape: 'ore',
            desc: 'Conductive reddish ore mined in the Grasslands where Slimes roam.'
        },
        iron_ore: {
            id: 'iron_ore',
            name: 'Iron Ore',
            category: 'ore',
            sellPrice: 16,
            buyPrice: 38,
            color: '#9ca3af',
            iconShape: 'ore',
            desc: 'Sturdy iron ore mined from Sunscorched Desert cliffs.'
        },
        coal_ore: {
            id: 'coal_ore',
            name: 'Desert Coal',
            category: 'ore',
            sellPrice: 14,
            buyPrice: 34,
            color: '#374151',
            iconShape: 'ore',
            desc: 'Dense carbon fuel smelted with Iron Ore to forge Tempered Steel.'
        },
        steel_ingot: {
            id: 'steel_ingot',
            name: 'Tempered Steel',
            category: 'ore',
            sellPrice: 42,
            buyPrice: 105,
            color: '#cbd5e1',
            iconShape: 'ingot',
            desc: 'Refined Desert Steel forged from Iron Ore and Desert Coal.'
        },
        gold_ore: {
            id: 'gold_ore',
            name: 'Gold Ore',
            category: 'ore',
            sellPrice: 28,
            buyPrice: 70,
            color: '#f59e0b',
            iconShape: 'ore',
            desc: 'Glistening gold ore unearthed in desert canyons and tundra peaks.'
        },
        frost_crystal: {
            id: 'frost_crystal',
            name: 'Frostium Crystal',
            category: 'ore',
            sellPrice: 50,
            buyPrice: 125,
            color: '#38bdf8',
            iconShape: 'crystal',
            desc: 'Glacial Frostium ore from the Snow Tundra — grants Permafrost chills when forged.'
        },
        mithril_ore: {
            id: 'mithril_ore',
            name: 'Sylvanite Mithril',
            category: 'ore',
            sellPrice: 84,
            buyPrice: 210,
            color: '#34d399',
            iconShape: 'ore',
            desc: 'Living elven Mithril from the Ancient Forest — grants mana & vitality siphon.'
        },
        obsidian_shard: {
            id: 'obsidian_shard',
            name: 'Ignisite Obsidian',
            category: 'ore',
            sellPrice: 135,
            buyPrice: 330,
            color: '#9333ea',
            iconShape: 'shard',
            desc: 'Volcanic Ignisite glass from the Magma Wastes — burns foes with Molten Core.'
        },

        // Enemy Drops
        slime_gel: {
            id: 'slime_gel',
            name: 'Slime Gel',
            category: 'drop',
            sellPrice: 10,
            buyPrice: 28,
            color: '#4ade80',
            iconShape: 'blob',
            desc: 'Elastic alchemical gel prized for potions and bindings.'
        },
        goblin_fang: {
            id: 'goblin_fang',
            name: 'Goblin Fang',
            category: 'drop',
            sellPrice: 22,
            color: '#e5e7eb',
            iconShape: 'fang',
            desc: 'Jagged trophy fang dropped by goblin raiders.'
        },
        stone_core: {
            id: 'stone_core',
            name: 'Stone Core',
            category: 'drop',
            sellPrice: 38,
            color: '#78716c',
            iconShape: 'orb',
            desc: 'Heavy kinetic core taken from desert stone constructs.'
        },
        frost_essence: {
            id: 'frost_essence',
            name: 'Frost Essence',
            category: 'drop',
            sellPrice: 52,
            color: '#7dd3fc',
            iconShape: 'essence',
            desc: 'Condensed winter vapor left behind by tundra spirits.'
        },
        yeti_fur: {
            id: 'yeti_fur',
            name: 'Yeti Fur',
            category: 'drop',
            sellPrice: 65,
            color: '#e2e8f0',
            iconShape: 'pelt',
            desc: 'Thick insulated pelt capable of shrugging off heavy blows.'
        },
        elven_silk: {
            id: 'elven_silk',
            name: 'Elven Silk',
            category: 'drop',
            sellPrice: 90,
            color: '#6ee7b7',
            iconShape: 'cloth',
            desc: 'Mana-woven silk used in masterwork grips and robes.'
        },
        magma_core: {
            id: 'magma_core',
            name: 'Magma Core',
            category: 'drop',
            sellPrice: 140,
            color: '#f97316',
            iconShape: 'orb',
            desc: 'Pulsing sphere of liquid fire from volcanic monsters.'
        },

        // Boss Relics
        goblin_crown: {
            id: 'goblin_crown',
            name: 'Goblin War Crown',
            category: 'relic',
            sellPrice: 350,
            color: '#fbbf24',
            iconShape: 'crown',
            desc: 'Trophy crown of Charlie, Leader of the Goblins.'
        },
        yeti_heart: {
            id: 'yeti_heart',
            name: 'Frozen Yeti Heart',
            category: 'relic',
            sellPrice: 650,
            color: '#38bdf8',
            iconShape: 'heart',
            desc: 'Perpetually freezing heart of Timothy, Leader of the Yetis.'
        },
        spirit_seed: {
            id: 'spirit_seed',
            name: 'Heartwood Spirit Seed',
            category: 'relic',
            sellPrice: 1100,
            color: '#10b981',
            iconShape: 'seed',
            desc: 'Living emerald seed left by Sylvara, Guardian of the Heart.'
        },
        molten_heart: {
            id: 'molten_heart',
            name: 'Molten Sovereign Heart',
            category: 'relic',
            sellPrice: 2000,
            color: '#ef4444',
            iconShape: 'heart',
            desc: 'Incandescent core of Gabe, Lord of the Moltens.'
        }
    };

    // =========================================================
    // 4. WEAPONS (SMOOTH MOUSE-SWING MELEE COMBAT)
    // =========================================================

    const WEAPONS = {
        basic_sword: {
            id: 'basic_sword',
            name: 'Basic Sword',
            kind: 'sword',
            tier: 1,
            dmg: 14,
            swingMult: 1.0,
            kb: 180,
            turnSpd: 11.0,
            reach: 64,
            width: 10,
            hitCircles: 3,
            cost: 0,
            color: '#8b5a2b',
            bladeColor: '#cbd5e1',
            desc: 'A dependable starter blade for new adventurers.'
        },
        copper_sword: {
            id: 'copper_sword',
            name: 'Copper Saber',
            kind: 'sword',
            tier: 1,
            dmg: 20,
            swingMult: 1.15,
            kb: 200,
            turnSpd: 13.0,
            reach: 76,
            width: 10,
            hitCircles: 4,
            cost: 150,
            color: '#9a3412',
            bladeColor: '#ea8c4a',
            craftEffect: { name: 'Conductive', desc: '+12% Swing & Move Speed', type: 'conductive', swingPct: 0.12, speedPct: 0.08 },
            desc: 'Plains Copper blade — Conductive edge boosts swing & movement speed.'
        },
        long_sword: {
            id: 'long_sword',
            name: 'Steel Longsword',
            kind: 'sword',
            tier: 2,
            dmg: 30,
            swingMult: 1.18,
            kb: 260,
            turnSpd: 10.6,
            reach: 86,
            width: 11,
            hitCircles: 4,
            cost: 340,
            color: '#475569',
            bladeColor: '#e2e8f0',
            craftEffect: { name: 'Tempered Steel', desc: '+15% Armor Pierce & +20% Knockback', type: 'tempered', armorPierce: 0.15, kbPct: 0.20 },
            desc: 'Desert-forged Steel blade that cleaves straight through enemy armor.'
        },
        iron_spear: {
            id: 'iron_spear',
            name: 'Iron Spear',
            kind: 'spear',
            tier: 2,
            dmg: 28,
            swingMult: 1.15,
            kb: 240,
            turnSpd: 9.2,
            reach: 110,
            width: 9,
            hitCircles: 5,
            cost: 450,
            color: '#78350f',
            bladeColor: '#cbd5e1',
            desc: 'Long polearm that keeps charging monsters safely at bay.'
        },
        katana: {
            id: 'katana',
            name: 'Swift Katana',
            kind: 'katana',
            tier: 2,
            dmg: 32,
            swingMult: 1.35,
            kb: 170,
            turnSpd: 15.0,
            reach: 90,
            width: 8,
            hitCircles: 4,
            cost: 650,
            color: '#1e293b',
            bladeColor: '#f1f5f9',
            desc: 'Lightning-fast curved steel that rewards rapid flick swings.'
        },
        great_sword: {
            id: 'great_sword',
            name: 'Steel Greatsword',
            kind: 'greatsword',
            tier: 2,
            dmg: 48,
            swingMult: 1.28,
            kb: 380,
            turnSpd: 7.2,
            reach: 108,
            width: 16,
            hitCircles: 5,
            cost: 780,
            color: '#334155',
            bladeColor: '#cbd5e1',
            craftEffect: { name: 'Tempered Steel', desc: '+18% Armor Pierce & +25% Knockback', type: 'tempered', armorPierce: 0.18, kbPct: 0.25 },
            desc: 'Heavy Tempered Steel cleaver built to smash crowds aside.'
        },
        war_mace: {
            id: 'war_mace',
            name: 'Crushing Mace',
            kind: 'mace',
            tier: 2,
            dmg: 52,
            swingMult: 1.32,
            kb: 450,
            turnSpd: 6.6,
            reach: 82,
            width: 19,
            hitCircles: 4,
            cost: 880,
            color: '#57534e',
            bladeColor: '#a8a29e',
            craftEffect: { name: 'Tempered Impact', desc: '+20% Armor Pierce & Heavy Stagger', type: 'tempered', armorPierce: 0.20, kbPct: 0.22 },
            desc: 'Spiked steel bludgeon delivering devastating impact and knockback.'
        },
        penetrator: {
            id: 'penetrator',
            name: 'Sandstone Lance',
            kind: 'spear',
            tier: 3,
            dmg: 66,
            swingMult: 1.28,
            kb: 340,
            turnSpd: 9.2,
            reach: 132,
            width: 11,
            hitCircles: 6,
            cost: 1600,
            color: '#b45309',
            bladeColor: '#fcd34d',
            craftEffect: { name: 'Tempered Steel', desc: '+20% Armor Pierce & Bonus Gold on Kill', type: 'tempered', armorPierce: 0.20, goldPct: 0.15 },
            desc: 'The famed Penetrator lance — gilded desert steel with immense reach.'
        },
        frost_katana: {
            id: 'frost_katana',
            name: 'Frostium Katana',
            kind: 'katana',
            tier: 3,
            dmg: 80,
            swingMult: 1.48,
            kb: 250,
            turnSpd: 16.0,
            reach: 104,
            width: 9,
            hitCircles: 5,
            cost: 2400,
            color: '#0369a1',
            bladeColor: '#bae6fd',
            craftEffect: { name: 'Permafrost', desc: 'Hits chill enemies (-30% speed for 2.5s)', type: 'permafrost', slowPct: 0.30, slowDuration: 2.5 },
            desc: 'Frostium crystal blade that freezes foes in blinding whirl slashes.'
        },
        dagmor: {
            id: 'dagmor',
            name: 'Sylvanite Dagmor',
            kind: 'sword',
            tier: 4,
            dmg: 112,
            swingMult: 1.42,
            kb: 380,
            turnSpd: 11.8,
            reach: 118,
            width: 14,
            hitCircles: 5,
            cost: 4200,
            color: '#065f46',
            bladeColor: '#6ee7b7',
            craftEffect: { name: 'Living Bark', desc: 'Restores +6 Mana & +3 HP on hit', type: 'living_bark', manaOnHit: 6, healOnHit: 3 },
            desc: 'Sylvanite-forged warblade humming with living forest mana.'
        },
        elder_halberd: {
            id: 'elder_halberd',
            name: 'Heartwood Spear',
            kind: 'spear',
            tier: 4,
            dmg: 138,
            swingMult: 1.38,
            kb: 420,
            turnSpd: 9.8,
            reach: 146,
            width: 14,
            hitCircles: 6,
            cost: 6500,
            color: '#14532d',
            bladeColor: '#34d399',
            craftEffect: { name: 'Living Bark', desc: '+8 Mana on hit & +10% Move Speed', type: 'living_bark', manaOnHit: 8, speedPct: 0.10 },
            desc: 'Sylvanite-headed elven halberd that dominates entire battlefields.'
        },
        dragon_slayer: {
            id: 'dragon_slayer',
            name: 'Ignisite Dragon Slayer',
            kind: 'greatsword',
            tier: 5,
            dmg: 215,
            swingMult: 1.58,
            kb: 580,
            turnSpd: 7.6,
            reach: 158,
            width: 22,
            hitCircles: 7,
            cost: 12000,
            color: '#18181b',
            bladeColor: '#f97316',
            craftEffect: { name: 'Molten Core', desc: 'Ignites foes (18 DPS burn) + fiery shockwave', type: 'molten_core', burnDps: 18, burnDuration: 3.5 },
            desc: 'Colossal Ignisite greatsword forged to cleave bosses in volcanic fury.'
        }
    };

    // =========================================================
    // 5. GATHERING TOOLS (PICKAXES & AXES)
    // =========================================================

    const TOOLS = {
        // Pickaxes (Tier 1..5)
        wood_pickaxe: {
            id: 'wood_pickaxe',
            name: 'Wooden Pickaxe',
            toolType: 'pickaxe',
            tier: 1,
            power: 12,
            swingSpd: 1.0,
            reach: 66,
            dmg: 8,
            cost: 0,
            color: '#9a6b3e',
            desc: 'Basic starter pickaxe for mining Plains Copper Veins.'
        },
        copper_pickaxe: {
            id: 'copper_pickaxe',
            name: 'Copper Pickaxe',
            toolType: 'pickaxe',
            tier: 2,
            power: 20,
            swingSpd: 1.12,
            reach: 68,
            dmg: 12,
            cost: 140,
            color: '#d97736',
            desc: 'Conductive Plains Copper pickaxe capable of mining Desert Iron & Coal.'
        },
        iron_pickaxe: {
            id: 'iron_pickaxe',
            name: 'Steel Pickaxe',
            toolType: 'pickaxe',
            tier: 3,
            power: 34,
            swingSpd: 1.2,
            reach: 72,
            dmg: 18,
            cost: 360,
            color: '#cbd5e1',
            desc: 'Tempered Steel pickaxe that fractures Desert Gold & Tundra Frostium.'
        },
        gold_pickaxe: {
            id: 'gold_pickaxe',
            name: 'Frostium Pickaxe',
            toolType: 'pickaxe',
            tier: 4,
            power: 54,
            swingSpd: 1.3,
            reach: 76,
            dmg: 26,
            cost: 1100,
            color: '#38bdf8',
            desc: 'Crystalline Frostium pickaxe strong enough to mine Sylvanite Mithril.'
        },
        mithril_pickaxe: {
            id: 'mithril_pickaxe',
            name: 'Sylvanite Pickaxe',
            toolType: 'pickaxe',
            tier: 5,
            power: 80,
            swingSpd: 1.4,
            reach: 80,
            dmg: 38,
            cost: 2400,
            color: '#34d399',
            desc: 'Elven Sylvanite pickaxe that shatters volcanic Ignisite Obsidian.'
        },
        obsidian_pickaxe: {
            id: 'obsidian_pickaxe',
            name: 'Ignisite Pickaxe',
            toolType: 'pickaxe',
            tier: 5,
            power: 115,
            swingSpd: 1.5,
            reach: 84,
            dmg: 54,
            cost: 4600,
            color: '#9333ea',
            desc: 'Masterwork Ignisite pickaxe that cleaves every ore vein effortlessly.'
        },

        // Axes (Tier 1..5)
        wood_axe: {
            id: 'wood_axe',
            name: 'Wooden Axe',
            toolType: 'axe',
            tier: 1,
            power: 12,
            swingSpd: 1.0,
            reach: 66,
            dmg: 10,
            cost: 0,
            color: '#9a6b3e',
            desc: 'Basic starter hatchet for chopping Grasslands Oak Trees.'
        },
        copper_axe: {
            id: 'copper_axe',
            name: 'Copper Axe',
            toolType: 'axe',
            tier: 2,
            power: 20,
            swingSpd: 1.12,
            reach: 68,
            dmg: 14,
            cost: 140,
            color: '#d97736',
            desc: 'Plains Copper hatchet capable of felling Desert Palm Trees.'
        },
        iron_axe: {
            id: 'iron_axe',
            name: 'Steel Axe',
            toolType: 'axe',
            tier: 3,
            power: 34,
            swingSpd: 1.2,
            reach: 72,
            dmg: 21,
            cost: 360,
            color: '#cbd5e1',
            desc: 'Tempered Steel axe that bites cleanly through Tundra Frost Pines.'
        },
        gold_axe: {
            id: 'gold_axe',
            name: 'Frostium Axe',
            toolType: 'axe',
            tier: 4,
            power: 54,
            swingSpd: 1.3,
            reach: 76,
            dmg: 30,
            cost: 1100,
            color: '#38bdf8',
            desc: 'Frostium-edged axe strong enough to harvest Ancient Elder Trees.'
        },
        mithril_axe: {
            id: 'mithril_axe',
            name: 'Sylvanite Axe',
            toolType: 'axe',
            tier: 5,
            power: 80,
            swingSpd: 1.4,
            reach: 80,
            dmg: 44,
            cost: 2400,
            color: '#34d399',
            desc: 'Razor-edged Sylvanite axe able to fell volcanic Cinderbark Trees.'
        },
        obsidian_axe: {
            id: 'obsidian_axe',
            name: 'Ignisite Axe',
            toolType: 'axe',
            tier: 5,
            power: 115,
            swingSpd: 1.5,
            reach: 84,
            dmg: 60,
            cost: 4600,
            color: '#9333ea',
            desc: 'Heat-tempered volcanic axe that fells any tree in moments.'
        }
    };

    // =========================================================
    // 6. ARMORS
    // =========================================================

    const ARMORS = {
        none: {
            id: 'none',
            name: 'Cloth Tunic',
            tier: 0,
            defense: 0,
            maxHpBonus: 0,
            cost: 0,
            color: '#9ca3af',
            desc: 'Simple traveler tunic offering freedom of movement, but no armor.'
        },
        leather_armor: {
            id: 'leather_armor',
            name: 'Leather Armor',
            tier: 1,
            defense: 4,
            maxHpBonus: 30,
            cost: 140,
            color: '#92400e',
            desc: 'Supple cured leather for early Grasslands skirmishes.'
        },
        bronze_armor: {
            id: 'bronze_armor',
            name: 'Copper Mail',
            tier: 1,
            defense: 9,
            maxHpBonus: 75,
            cost: 340,
            color: '#d97736',
            craftEffect: { name: 'Conductive', desc: '+10% Move Speed & +15% Stamina Regen', type: 'conductive', speedPct: 0.10, staminaRegenPct: 0.15 },
            desc: 'Plains Copper mail — Conductive rings keep you light on your feet.'
        },
        iron_armor: {
            id: 'iron_armor',
            name: 'Steel Plate',
            tier: 2,
            defense: 18,
            maxHpBonus: 145,
            cost: 880,
            color: '#cbd5e1',
            craftEffect: { name: 'Tempered Steel', desc: '+25% Knockback Resistance & +6% DR', type: 'tempered', kbResist: 0.25, dmgReductionPct: 0.06 },
            desc: 'Desert Tempered Steel plate built to stand firm against heavy blows.'
        },
        gold_armor: {
            id: 'gold_armor',
            name: 'Frostium Guard',
            tier: 3,
            defense: 26,
            maxHpBonus: 230,
            cost: 1850,
            color: '#38bdf8',
            craftEffect: { name: 'Permafrost Aura', desc: 'Melee attackers are chilled (-30% speed)', type: 'permafrost', retaliateSlowPct: 0.30 },
            desc: 'Frostium-plated armor that freezes anyone daring to strike you.'
        },
        mithril_armor: {
            id: 'mithril_armor',
            name: 'Sylvanite Mail',
            tier: 4,
            defense: 38,
            maxHpBonus: 360,
            cost: 3700,
            color: '#34d399',
            craftEffect: { name: 'Living Bark', desc: '+40% HP & Mana Regeneration', type: 'living_bark', hpRegenPct: 0.40, manaRegenPct: 0.40 },
            desc: 'Elven Sylvanite weave that continually mends body and spirit.'
        },
        obsidian_armor: {
            id: 'obsidian_armor',
            name: 'Ignisite Plate',
            tier: 5,
            defense: 54,
            maxHpBonus: 540,
            cost: 6900,
            color: '#7e22ce',
            craftEffect: { name: 'Molten Core', desc: 'Reflects 22% melee damage as fire thorns', type: 'molten_core', thornsPct: 0.22 },
            desc: 'Dark Ignisite battleplate radiating scorching retaliatory flames.'
        },
        dragon_armor: {
            id: 'dragon_armor',
            name: 'Dragonscale Armor',
            tier: 5,
            defense: 74,
            maxHpBonus: 820,
            cost: 13000,
            color: '#dc2626',
            craftEffect: { name: 'Sovereign Core', desc: '+28% Flame Thorns & +20% All Damage', type: 'molten_core', thornsPct: 0.28, dmgPct: 0.20 },
            desc: 'Legendary endgame battleplate radiating sovereign volcanic might.'
        }
    };

    // =========================================================
    // 7. RUNES (3 EQUIPPABLE PLAYER SLOTS)
    // =========================================================

    const RUNES = {
        rune_vitality: {
            id: 'rune_vitality',
            name: 'Rune of Vitality',
            cost: 550,
            color: '#ef4444',
            symbol: '♥',
            desc: '+35% Max HP and +50% HP Regeneration.',
            stats: { maxHpPct: 0.35, hpRegenPct: 0.50 }
        },
        rune_haste: {
            id: 'rune_haste',
            name: 'Rune of Haste',
            cost: 650,
            color: '#38bdf8',
            symbol: '⚡',
            desc: '+18% Move Speed and -20% Dash Cooldown.',
            stats: { moveSpeedPct: 0.18, dashCdPct: -0.20 }
        },
        rune_arcana: {
            id: 'rune_arcana',
            name: 'Rune of Arcana',
            cost: 600,
            color: '#818cf8',
            symbol: '✦',
            desc: '+40% Max Mana and +45% Mana Regeneration.',
            stats: { maxManaPct: 0.40, manaRegenPct: 0.45 }
        },
        rune_cleaving: {
            id: 'rune_cleaving',
            name: 'Rune of Cleaving',
            cost: 800,
            color: '#f97316',
            symbol: '⚔',
            desc: '+25% Melee Damage and +25% Knockback.',
            stats: { meleeDmgPct: 0.25, knockbackPct: 0.25 }
        },
        rune_iron_skin: {
            id: 'rune_iron_skin',
            name: 'Rune of Iron Skin',
            cost: 750,
            color: '#94a3b8',
            symbol: '◈',
            desc: '+18% Damage Reduction from all incoming attacks.',
            stats: { dmgReductionPct: 0.18 }
        },
        rune_gathering: {
            id: 'rune_gathering',
            name: 'Rune of Gathering',
            cost: 500,
            color: '#4ade80',
            symbol: '❖',
            desc: '+50% Gathering Power and +1 Bonus Resource per node.',
            stats: { gatherPowerPct: 0.50, bonusGatherDrop: 1 }
        },
        rune_fortune: {
            id: 'rune_fortune',
            name: 'Rune of Fortune',
            cost: 900,
            color: '#fbbf24',
            symbol: '★',
            desc: '+35% Gold earned and +35% Loot Drop Luck.',
            stats: { goldPct: 0.35, dropLuckPct: 0.35 }
        }
    };

    // =========================================================
    // 8. WEAPON ENCHANTMENTS
    // =========================================================

    const ENCHANTMENTS = {
        ench_flame: {
            id: 'ench_flame',
            name: 'Flame Aspect',
            cost: 900,
            color: '#f97316',
            desc: 'Ignites enemies on hit for burning DoT and ember sparks.',
            effect: {
                type: 'burn',
                dotDps: 14,
                duration: 3.5,
                particleColor: '#fb923c'
            }
        },
        ench_frost: {
            id: 'ench_frost',
            name: 'Frostbite',
            cost: 950,
            color: '#38bdf8',
            desc: 'Chills targets, slowing them by 35% with icy shards.',
            effect: {
                type: 'slow',
                slowPct: 0.35,
                duration: 3.0,
                bonusDmgPct: 0.08,
                particleColor: '#7dd3fc'
            }
        },
        ench_swift: {
            id: 'ench_swift',
            name: 'Quicksilver',
            cost: 1100,
            color: '#e2e8f0',
            desc: '+30% weapon turn & swing speed for razor-fast combos.',
            effect: {
                type: 'swift',
                turnSpdPct: 0.30,
                swingMultPct: 0.15,
                particleColor: '#f8fafc'
            }
        },
        ench_vampiric: {
            id: 'ench_vampiric',
            name: 'Vampiric Edge',
            cost: 1400,
            color: '#dc2626',
            desc: 'Siphons life, healing you for 8% of melee damage dealt.',
            effect: {
                type: 'lifesteal',
                lifestealPct: 0.08,
                particleColor: '#f87171'
            }
        },
        ench_shock: {
            id: 'ench_shock',
            name: 'Stormcaller',
            cost: 1650,
            color: '#facc15',
            desc: 'Heavy swings unleash a chain lightning arc to nearby foes.',
            effect: {
                type: 'chain_lightning',
                chainCount: 2,
                chainRange: 190,
                chainDmgPct: 0.45,
                minSwingRatio: 0.6,
                particleColor: '#fde047'
            }
        },
        ench_crushing: {
            id: 'ench_crushing',
            name: 'Titan Crushing',
            cost: 1850,
            color: '#a855f7',
            desc: '+30% melee damage with bonus stun and heavy knockback.',
            effect: {
                type: 'crushing',
                dmgPct: 0.30,
                kbPct: 0.35,
                stunDuration: 0.45,
                particleColor: '#c084fc'
            }
        }
    };

    // =========================================================
    // 8B. ARMOR ENCHANTMENTS (BUILD CUSTOMIZATION)
    // =========================================================

    const ARMOR_ENCHANTMENTS = {
        aench_thorns: {
            id: 'aench_thorns',
            name: 'Thornmail Ward',
            cost: 850,
            color: '#84cc16',
            desc: 'Reflects 25% of incoming melee damage back at attackers.',
            effect: { type: 'thorns', thornsPct: 0.25 }
        },
        aench_aegis: {
            id: 'aench_aegis',
            name: 'Arcane Aegis',
            cost: 1100,
            color: '#38bdf8',
            desc: '+22% Max HP & +12% Damage Reduction from all sources.',
            effect: { type: 'aegis', maxHpPct: 0.22, dmgReductionPct: 0.12 }
        },
        aench_featherstep: {
            id: 'aench_featherstep',
            name: 'Featherstep',
            cost: 950,
            color: '#e2e8f0',
            desc: '+16% Movement Speed & -25% Dash Stamina Cost.',
            effect: { type: 'featherstep', moveSpeedPct: 0.16, dashStaminaPct: -0.25 }
        },
        aench_bloodbound: {
            id: 'aench_bloodbound',
            name: 'Bloodbound',
            cost: 1250,
            color: '#ef4444',
            desc: '+15% Max HP and +6 HP/s continuous vitality regeneration.',
            effect: { type: 'bloodbound', maxHpPct: 0.15, hpRegenFlat: 6 }
        },
        aench_manaweave: {
            id: 'aench_manaweave',
            name: 'Manaweave',
            cost: 1200,
            color: '#818cf8',
            desc: '+35% Max Mana and -18% Spell Mana Cost.',
            effect: { type: 'manaweave', maxManaPct: 0.35, manaCostPct: -0.18 }
        },
        aench_molten_ward: {
            id: 'aench_molten_ward',
            name: 'Molten Ward',
            cost: 1650,
            color: '#f97316',
            desc: 'Ignites melee attackers for 14 DPS burn & +10 Armor.',
            effect: { type: 'molten_ward', retaliateBurnDps: 14, armorFlat: 10 }
        }
    };

    // =========================================================
    // 9. CONSUMABLES
    // =========================================================

    const CONSUMABLES = {
        bandage: {
            id: 'bandage',
            name: 'Field Bandage',
            cost: 25,
            color: '#f1f5f9',
            healPct: 0.25,
            cooldown: 4.0,
            desc: 'Quick linen wrap that restores 25% of Max HP.'
        },
        health_potion: {
            id: 'health_potion',
            name: 'Health Potion',
            cost: 75,
            color: '#ef4444',
            healPct: 0.55,
            cooldown: 6.0,
            desc: 'Crimson draught that restores 55% of Max HP.'
        },
        mana_potion: {
            id: 'mana_potion',
            name: 'Mana Potion',
            cost: 65,
            color: '#3b82f6',
            manaPct: 0.50,
            cooldown: 5.0,
            desc: 'Sapphire tonic that restores 50% of Max Mana.'
        },
        elixir: {
            id: 'elixir',
            name: 'Grand Elixir',
            cost: 160,
            color: '#a855f7',
            healPct: 0.45,
            manaPct: 0.45,
            cooldown: 8.0,
            desc: 'Potent alchemical blend restoring 45% HP and 45% Mana.'
        }
    };

    // =========================================================
    // 10. SPELLS (V1 + V2 CLASSICS & ULTIMATES)
    // =========================================================

    const SPELLS = {
        mana_pellet: {
            id: 'mana_pellet',
            name: 'Mana Pellet',
            category: 'arcane',
            cost: 0,
            manaCost: 6,
            cooldown: 0.24,
            dmg: 16,
            spd: 560,
            size: 8,
            range: 520,
            pierce: 0,
            kb: 90,
            color: '#60a5fa',
            secondaryColor: '#dbeafe',
            desc: 'Swift low-cost arcane bolt — ideal starter ranged spell.'
        },
        mana_bullet: {
            id: 'mana_bullet',
            name: 'Mana Bullet',
            category: 'arcane',
            cost: 0,
            manaCost: 14,
            cooldown: 0.55,
            dmg: 26,
            spd: 760,
            size: 11,
            range: 700,
            pierce: 3,
            kb: 140,
            color: '#38bdf8',
            secondaryColor: '#e0f2fe',
            desc: 'High-velocity lance of pure mana that pierces through foes.'
        },
        heal: {
            id: 'heal',
            name: 'Healing Pulse',
            category: 'support',
            cost: 0,
            manaCost: 24,
            cooldown: 4.5,
            dmg: 0,
            spd: 0,
            size: 160,
            range: 160,
            pierce: 99,
            kb: 0,
            color: '#4ade80',
            secondaryColor: '#bbf7d0',
            desc: 'Emits a soothing emerald pulse that heals you and nearby allies.',
            effect: { type: 'party_heal', healAmount: 38, healPct: 0.22, radius: 160 }
        },
        fireball: {
            id: 'fireball',
            name: 'Fireball',
            category: 'fire',
            cost: 350,
            manaCost: 22,
            cooldown: 1.1,
            dmg: 52,
            spd: 490,
            size: 18,
            range: 640,
            pierce: 0,
            kb: 260,
            color: '#f97316',
            secondaryColor: '#fde047',
            desc: 'Launches an explosive sphere of fire that scorches nearby enemies.',
            effect: { type: 'explode_burn', explosionRadius: 95, burnDps: 14, burnDuration: 3.5 }
        },
        summon_goblin: {
            id: 'summon_goblin',
            name: 'Summon Goblin',
            category: 'summon',
            cost: 480,
            manaCost: 34,
            cooldown: 7.0,
            dmg: 20,
            spd: 0,
            size: 18,
            range: 90,
            pierce: 0,
            kb: 0,
            color: '#65a30d',
            secondaryColor: '#bef264',
            desc: 'Conjures a loyal Goblin swordsman to fight beside you.',
            effect: { type: 'summon', enemyId: 'ally_goblin', count: 1, maxActive: 3, duration: 35 }
        },
        ring_of_slimes: {
            id: 'ring_of_slimes',
            name: 'Ring of Slimes',
            category: 'summon',
            cost: 420,
            manaCost: 30,
            cooldown: 6.0,
            dmg: 14,
            spd: 0,
            size: 16,
            range: 80,
            pierce: 0,
            kb: 0,
            color: '#22c55e',
            secondaryColor: '#86efac',
            desc: 'Summons 2 bouncy allied Slimes that hound nearby monsters.',
            effect: { type: 'summon', enemyId: 'ally_slime', count: 2, maxActive: 4, duration: 30 }
        },
        minigun_1: {
            id: 'minigun_1',
            name: 'Arcane Minigun I',
            category: 'arcane',
            cost: 700,
            manaCost: 5,
            cooldown: 0.13,
            dmg: 15,
            spd: 680,
            size: 7,
            range: 560,
            pierce: 0,
            kb: 60,
            color: '#60a5fa',
            secondaryColor: '#93c5fd',
            desc: 'Rapid-fire arcane stream for relentless single-target pressure.',
            effect: { type: 'spread', spreadRad: 0.08, projectiles: 1 }
        },
        minigun_2: {
            id: 'minigun_2',
            name: 'Ember Minigun II',
            category: 'fire',
            cost: 1600,
            manaCost: 7,
            cooldown: 0.10,
            dmg: 24,
            spd: 760,
            size: 8,
            range: 620,
            pierce: 1,
            kb: 80,
            color: '#fb923c',
            secondaryColor: '#fef08a',
            desc: 'Blazing high-cadence barrage with piercing scorching rounds.',
            effect: { type: 'spread', spreadRad: 0.10, projectiles: 1, burnDps: 8, burnDuration: 2.0 }
        },
        minigun_3: {
            id: 'minigun_3',
            name: 'Solar Minigun III',
            category: 'fire',
            cost: 3400,
            manaCost: 9,
            cooldown: 0.08,
            dmg: 38,
            spd: 840,
            size: 9,
            range: 680,
            pierce: 2,
            kb: 110,
            color: '#ef4444',
            secondaryColor: '#fde047',
            desc: 'Twin-stream solar vulcan unleashing an incandescent hailstorm.',
            effect: { type: 'spread', spreadRad: 0.12, projectiles: 2, burnDps: 12, burnDuration: 2.5 }
        },
        mana_burst: {
            id: 'mana_burst',
            name: 'Mana Burst',
            category: 'arcane',
            cost: 950,
            manaCost: 30,
            cooldown: 2.8,
            dmg: 64,
            spd: 0,
            size: 185,
            range: 185,
            pierce: 99,
            kb: 480,
            color: '#38bdf8',
            secondaryColor: '#fde047',
            desc: 'Radial arcane shockwave and lightning nova that blasts foes back.',
            effect: { type: 'nova', radius: 185, lightningBolts: 6 }
        },
        frost_nova: {
            id: 'frost_nova',
            name: 'Frost Nova',
            category: 'arcane',
            cost: 1150,
            manaCost: 28,
            cooldown: 3.2,
            dmg: 56,
            spd: 0,
            size: 210,
            range: 210,
            pierce: 99,
            kb: 220,
            color: '#0ea5e9',
            secondaryColor: '#e0f2fe',
            desc: 'Erupts a ring of glacial frost, heavily slowing all enemies caught inside.',
            effect: { type: 'frost_nova', radius: 210, slowPct: 0.50, slowDuration: 3.5 }
        },
        red_orb: {
            id: 'red_orb',
            name: 'Crimson Orb: Red',
            category: 'ultimate',
            cost: 3800,
            manaCost: 52,
            cooldown: 4.5,
            dmg: 165,
            spd: 580,
            size: 28,
            range: 780,
            pierce: 1,
            kb: 620,
            color: '#dc2626',
            secondaryColor: '#fca5a5',
            desc: 'Ultimate crimson sphere that detonates in a massive repulsive shockwave.',
            effect: { type: 'explode', explosionRadius: 165, knockbackOut: 620 }
        },
        blue_vortex: {
            id: 'blue_vortex',
            name: 'Gravity Vortex: Blue',
            category: 'ultimate',
            cost: 4200,
            manaCost: 55,
            cooldown: 5.5,
            dmg: 38,
            spd: 260,
            size: 32,
            range: 640,
            pierce: 99,
            kb: -360,
            color: '#2563eb',
            secondaryColor: '#93c5fd',
            desc: 'Ultimate azure singularity that drags enemies inward while crushing them.',
            effect: { type: 'vortex', pullRadius: 230, pullForce: 460, duration: 3.2, tickInterval: 0.25 }
        },
        hollow_purple: {
            id: 'hollow_purple',
            name: 'Hollow Purple',
            category: 'ultimate',
            cost: 9500,
            manaCost: 85,
            cooldown: 8.0,
            dmg: 340,
            spd: 460,
            size: 54,
            range: 1150,
            pierce: 99,
            kb: 520,
            color: '#9333ea',
            secondaryColor: '#f5d0fe',
            desc: 'Imaginary mass obliterating everything in its colossal piercing path.',
            effect: { type: 'hollow_purple', trailDamage: 70, screenShake: 12 }
        }
    };

    // =========================================================
    // 11. CRAFTING RECIPES
    // =========================================================

    const CRAFTING_RECIPES = [
        // Smelting
        {
            id: 'craft_steel_ingot',
            outputType: 'material',
            outputId: 'steel_ingot',
            outputQty: 2,
            category: 'materials',
            materials: { iron_ore: 2, coal_ore: 2 },
            goldCost: 10
        },

        // Pickaxes
        {
            id: 'craft_copper_pickaxe',
            outputType: 'tool',
            outputId: 'copper_pickaxe',
            outputQty: 1,
            category: 'tools',
            materials: { oak_wood: 4, copper_ore: 6 },
            goldCost: 30
        },
        {
            id: 'craft_iron_pickaxe',
            outputType: 'tool',
            outputId: 'iron_pickaxe',
            outputQty: 1,
            category: 'tools',
            materials: { sand_wood: 5, steel_ingot: 5 },
            goldCost: 90
        },
        {
            id: 'craft_gold_pickaxe',
            outputType: 'tool',
            outputId: 'gold_pickaxe',
            outputQty: 1,
            category: 'tools',
            materials: { frost_wood: 6, frost_crystal: 8, gold_ore: 4 },
            goldCost: 260
        },
        {
            id: 'craft_mithril_pickaxe',
            outputType: 'tool',
            outputId: 'mithril_pickaxe',
            outputQty: 1,
            category: 'tools',
            materials: { elder_wood: 8, mithril_ore: 10, frost_crystal: 4 },
            goldCost: 520
        },
        {
            id: 'craft_obsidian_pickaxe',
            outputType: 'tool',
            outputId: 'obsidian_pickaxe',
            outputQty: 1,
            category: 'tools',
            materials: { cinder_wood: 10, obsidian_shard: 12, magma_core: 3 },
            goldCost: 1100
        },

        // Axes
        {
            id: 'craft_copper_axe',
            outputType: 'tool',
            outputId: 'copper_axe',
            outputQty: 1,
            category: 'tools',
            materials: { oak_wood: 4, copper_ore: 6 },
            goldCost: 30
        },
        {
            id: 'craft_iron_axe',
            outputType: 'tool',
            outputId: 'iron_axe',
            outputQty: 1,
            category: 'tools',
            materials: { sand_wood: 5, steel_ingot: 5 },
            goldCost: 90
        },
        {
            id: 'craft_gold_axe',
            outputType: 'tool',
            outputId: 'gold_axe',
            outputQty: 1,
            category: 'tools',
            materials: { frost_wood: 6, frost_crystal: 8, gold_ore: 4 },
            goldCost: 260
        },
        {
            id: 'craft_mithril_axe',
            outputType: 'tool',
            outputId: 'mithril_axe',
            outputQty: 1,
            category: 'tools',
            materials: { elder_wood: 8, mithril_ore: 10, frost_wood: 4 },
            goldCost: 520
        },
        {
            id: 'craft_obsidian_axe',
            outputType: 'tool',
            outputId: 'obsidian_axe',
            outputQty: 1,
            category: 'tools',
            materials: { cinder_wood: 10, obsidian_shard: 12, magma_core: 3 },
            goldCost: 1100
        },

        // Weapons
        {
            id: 'craft_copper_sword',
            outputType: 'weapon',
            outputId: 'copper_sword',
            outputQty: 1,
            category: 'weapons',
            materials: { oak_wood: 4, copper_ore: 6, slime_gel: 2 },
            goldCost: 35
        },
        {
            id: 'craft_long_sword',
            outputType: 'weapon',
            outputId: 'long_sword',
            outputQty: 1,
            category: 'weapons',
            materials: { sand_wood: 4, steel_ingot: 4 },
            goldCost: 85
        },
        {
            id: 'craft_iron_spear',
            outputType: 'weapon',
            outputId: 'iron_spear',
            outputQty: 1,
            category: 'weapons',
            materials: { oak_wood: 8, iron_ore: 8, goblin_fang: 3 },
            goldCost: 110
        },
        {
            id: 'craft_katana',
            outputType: 'weapon',
            outputId: 'katana',
            outputQty: 1,
            category: 'weapons',
            materials: { sand_wood: 6, steel_ingot: 6, slime_gel: 5 },
            goldCost: 180
        },
        {
            id: 'craft_great_sword',
            outputType: 'weapon',
            outputId: 'great_sword',
            outputQty: 1,
            category: 'weapons',
            materials: { sand_wood: 6, steel_ingot: 8, stone_core: 3 },
            goldCost: 220
        },
        {
            id: 'craft_war_mace',
            outputType: 'weapon',
            outputId: 'war_mace',
            outputQty: 1,
            category: 'weapons',
            materials: { sand_wood: 8, steel_ingot: 7, stone_core: 5 },
            goldCost: 260
        },
        {
            id: 'craft_penetrator',
            outputType: 'weapon',
            outputId: 'penetrator',
            outputQty: 1,
            category: 'weapons',
            materials: { sand_wood: 10, steel_ingot: 8, gold_ore: 8, goblin_crown: 1 },
            goldCost: 450
        },
        {
            id: 'craft_frost_katana',
            outputType: 'weapon',
            outputId: 'frost_katana',
            outputQty: 1,
            category: 'weapons',
            materials: { frost_wood: 10, frost_crystal: 12, frost_essence: 8, yeti_heart: 1 },
            goldCost: 700
        },
        {
            id: 'craft_dagmor',
            outputType: 'weapon',
            outputId: 'dagmor',
            outputQty: 1,
            category: 'weapons',
            materials: { elder_wood: 10, mithril_ore: 14, elven_silk: 6, yeti_heart: 1 },
            goldCost: 1200
        },
        {
            id: 'craft_elder_halberd',
            outputType: 'weapon',
            outputId: 'elder_halberd',
            outputQty: 1,
            category: 'weapons',
            materials: { elder_wood: 16, mithril_ore: 16, elven_silk: 10, spirit_seed: 1 },
            goldCost: 1800
        },
        {
            id: 'craft_dragon_slayer',
            outputType: 'weapon',
            outputId: 'dragon_slayer',
            outputQty: 1,
            category: 'weapons',
            materials: { cinder_wood: 18, obsidian_shard: 22, magma_core: 10, molten_heart: 1, spirit_seed: 1 },
            goldCost: 3500
        },

        // Armors
        {
            id: 'craft_bronze_armor',
            outputType: 'armor',
            outputId: 'bronze_armor',
            outputQty: 1,
            category: 'armor',
            materials: { copper_ore: 10, oak_wood: 4, slime_gel: 5 },
            goldCost: 85
        },
        {
            id: 'craft_iron_armor',
            outputType: 'armor',
            outputId: 'iron_armor',
            outputQty: 1,
            category: 'armor',
            materials: { steel_ingot: 10, stone_core: 4, goblin_fang: 4 },
            goldCost: 220
        },
        {
            id: 'craft_gold_armor',
            outputType: 'armor',
            outputId: 'gold_armor',
            outputQty: 1,
            category: 'armor',
            materials: { frost_crystal: 12, gold_ore: 8, yeti_fur: 5 },
            goldCost: 480
        },
        {
            id: 'craft_mithril_armor',
            outputType: 'armor',
            outputId: 'mithril_armor',
            outputQty: 1,
            category: 'armor',
            materials: { mithril_ore: 18, yeti_fur: 8, elven_silk: 6 },
            goldCost: 1050
        },
        {
            id: 'craft_obsidian_armor',
            outputType: 'armor',
            outputId: 'obsidian_armor',
            outputQty: 1,
            category: 'armor',
            materials: { obsidian_shard: 20, magma_core: 8, cinder_wood: 10 },
            goldCost: 2100
        },
        {
            id: 'craft_dragon_armor',
            outputType: 'armor',
            outputId: 'dragon_armor',
            outputQty: 1,
            category: 'armor',
            materials: { obsidian_shard: 24, magma_core: 12, molten_heart: 1, yeti_heart: 1 },
            goldCost: 4000
        },

        // Potions & Runes
        {
            id: 'craft_health_potion',
            outputType: 'consumable',
            outputId: 'health_potion',
            outputQty: 2,
            category: 'potions',
            materials: { slime_gel: 4, oak_wood: 2 },
            goldCost: 20
        },
        {
            id: 'craft_mana_potion',
            outputType: 'consumable',
            outputId: 'mana_potion',
            outputQty: 2,
            category: 'potions',
            materials: { slime_gel: 2, copper_ore: 3 },
            goldCost: 20
        },
        {
            id: 'craft_elixir',
            outputType: 'consumable',
            outputId: 'elixir',
            outputQty: 2,
            category: 'potions',
            materials: { frost_essence: 3, elven_silk: 2, slime_gel: 4 },
            goldCost: 60
        },
        {
            id: 'craft_rune_gathering',
            outputType: 'rune',
            outputId: 'rune_gathering',
            outputQty: 1,
            category: 'runes',
            materials: { oak_wood: 10, copper_ore: 10, iron_ore: 4 },
            goldCost: 120
        },
        {
            id: 'craft_rune_cleaving',
            outputType: 'rune',
            outputId: 'rune_cleaving',
            outputQty: 1,
            category: 'runes',
            materials: { goblin_fang: 8, stone_core: 4, steel_ingot: 4 },
            goldCost: 220
        }
    ];

    // =========================================================
    // 12. RESOURCE NODE TYPES (TREES & ORE VEINS)
    // =========================================================

    const RESOURCE_NODE_TYPES = {
        // Trees (chop with Axe)
        oak_tree: {
            id: 'oak_tree',
            name: 'Oak Tree',
            kind: 'tree',
            biome: 'grasslands',
            minTier: 1,
            maxHp: 45,
            radius: 28,
            respawnSec: 22,
            dropId: 'oak_wood',
            minQty: 2,
            maxQty: 4,
            color: '#2d6a32',
            accentColor: '#6d4c2f'
        },
        sand_tree: {
            id: 'sand_tree',
            name: 'Desert Palm',
            kind: 'tree',
            biome: 'desert',
            minTier: 2,
            maxHp: 85,
            radius: 26,
            respawnSec: 28,
            dropId: 'sand_wood',
            minQty: 2,
            maxQty: 4,
            color: '#6b8e3f',
            accentColor: '#b08448'
        },
        frost_pine: {
            id: 'frost_pine',
            name: 'Frost Pine',
            kind: 'tree',
            biome: 'snow',
            minTier: 3,
            maxHp: 140,
            radius: 30,
            respawnSec: 34,
            dropId: 'frost_wood',
            minQty: 2,
            maxQty: 4,
            color: '#4d8299',
            accentColor: '#dbeafe'
        },
        elder_tree: {
            id: 'elder_tree',
            name: 'Elder Tree',
            kind: 'tree',
            biome: 'elf',
            minTier: 4,
            maxHp: 220,
            radius: 34,
            respawnSec: 42,
            dropId: 'elder_wood',
            minQty: 2,
            maxQty: 5,
            color: '#15803d',
            accentColor: '#6ee7b7'
        },
        cinder_tree: {
            id: 'cinder_tree',
            name: 'Cinderbark Tree',
            kind: 'tree',
            biome: 'magma',
            minTier: 5,
            maxHp: 340,
            radius: 32,
            respawnSec: 50,
            dropId: 'cinder_wood',
            minQty: 2,
            maxQty: 5,
            color: '#7f1d1d',
            accentColor: '#f97316'
        },

        // Ore Veins (mine with Pickaxe: Copper in Plains -> Iron & Coal in Desert -> Special Biome Ores)
        copper_vein: {
            id: 'copper_vein',
            name: 'Copper Vein',
            kind: 'ore',
            biome: 'grasslands',
            minTier: 1,
            maxHp: 48,
            radius: 24,
            respawnSec: 22,
            dropId: 'copper_ore',
            minQty: 2,
            maxQty: 4,
            color: '#785a46',
            accentColor: '#ea8c4a'
        },
        iron_vein: {
            id: 'iron_vein',
            name: 'Iron Vein',
            kind: 'ore',
            biome: 'desert',
            minTier: 2,
            maxHp: 78,
            radius: 25,
            respawnSec: 26,
            dropId: 'iron_ore',
            minQty: 2,
            maxQty: 4,
            color: '#64748b',
            accentColor: '#cbd5e1'
        },
        coal_vein: {
            id: 'coal_vein',
            name: 'Desert Coal Vein',
            kind: 'ore',
            biome: 'desert',
            minTier: 2,
            maxHp: 70,
            radius: 24,
            respawnSec: 26,
            dropId: 'coal_ore',
            minQty: 2,
            maxQty: 4,
            color: '#44403c',
            accentColor: '#1f2937'
        },
        gold_vein: {
            id: 'gold_vein',
            name: 'Gold Vein',
            kind: 'ore',
            biome: 'desert',
            minTier: 2,
            maxHp: 100,
            radius: 25,
            respawnSec: 32,
            dropId: 'gold_ore',
            minQty: 2,
            maxQty: 4,
            color: '#78716c',
            accentColor: '#fbbf24'
        },
        frost_crystal_vein: {
            id: 'frost_crystal_vein',
            name: 'Frostium Crystal Vein',
            kind: 'ore',
            biome: 'snow',
            minTier: 3,
            maxHp: 155,
            radius: 26,
            respawnSec: 36,
            dropId: 'frost_crystal',
            minQty: 2,
            maxQty: 4,
            color: '#0369a1',
            accentColor: '#7dd3fc'
        },
        mithril_vein: {
            id: 'mithril_vein',
            name: 'Sylvanite Mithril Vein',
            kind: 'ore',
            biome: 'elf',
            minTier: 4,
            maxHp: 240,
            radius: 27,
            respawnSec: 44,
            dropId: 'mithril_ore',
            minQty: 2,
            maxQty: 5,
            color: '#1e3a3a',
            accentColor: '#34d399'
        },
        obsidian_vein: {
            id: 'obsidian_vein',
            name: 'Ignisite Obsidian Vein',
            kind: 'ore',
            biome: 'magma',
            minTier: 5,
            maxHp: 360,
            radius: 29,
            respawnSec: 52,
            dropId: 'obsidian_shard',
            minQty: 2,
            maxQty: 5,
            color: '#27272a',
            accentColor: '#c084fc'
        }
    };

    // =========================================================
    // 13. ENEMIES, SUMMONS & DUNGEON BOSSES
    // =========================================================

    const ENEMIES = {
        // Grasslands
        slime: {
            id: 'slime',
            name: 'Slime',
            isBoss: false,
            biome: 'grasslands',
            hp: 45,
            dmg: 9,
            speed: 120,
            size: 18,
            armor: 0,
            kbResist: 0.0,
            attackType: 'bounce',
            attackRange: 26,
            aggroRange: 300,
            attackCd: 1.2,
            exp: 18,
            gold: 12,
            color: '#4ade80',
            accentColor: '#166534',
            drops: [
                { id: 'slime_gel', chance: 0.75, min: 1, max: 2 }
            ]
        },
        king_slime: {
            id: 'king_slime',
            name: 'King Slime',
            isBoss: false,
            biome: 'grasslands',
            hp: 220,
            dmg: 20,
            speed: 105,
            size: 36,
            armor: 3,
            kbResist: 0.5,
            attackType: 'bounce',
            attackRange: 44,
            aggroRange: 380,
            attackCd: 1.4,
            exp: 95,
            gold: 75,
            color: '#22c55e',
            accentColor: '#fbbf24',
            drops: [
                { id: 'slime_gel', chance: 1.0, min: 3, max: 6 }
            ],
            runeDrops: [{ id: 'rune_vitality', chance: 0.35 }]
        },
        goblin: {
            id: 'goblin',
            name: 'Goblin',
            isBoss: false,
            biome: 'grasslands',
            hp: 70,
            dmg: 14,
            speed: 155,
            size: 17,
            armor: 1,
            kbResist: 0.1,
            attackType: 'melee',
            attackRange: 46,
            aggroRange: 340,
            attackCd: 1.0,
            exp: 30,
            gold: 22,
            color: '#65a30d',
            accentColor: '#365314',
            weapon: 'basic_sword',
            drops: [
                { id: 'goblin_fang', chance: 0.65, min: 1, max: 2 }
            ]
        },

        // Desert
        orc: {
            id: 'orc',
            name: 'Desert Orc',
            isBoss: false,
            biome: 'desert',
            hp: 155,
            dmg: 24,
            speed: 135,
            size: 24,
            armor: 4,
            kbResist: 0.3,
            attackType: 'melee',
            attackRange: 58,
            aggroRange: 360,
            attackCd: 1.25,
            exp: 65,
            gold: 48,
            color: '#4d7c0f',
            accentColor: '#78350f',
            weapon: 'great_sword',
            drops: [
                { id: 'goblin_fang', chance: 0.75, min: 1, max: 3 },
                { id: 'gold_ore', chance: 0.25, min: 1, max: 2 }
            ]
        },
        rock_person: {
            id: 'rock_person',
            name: 'Rock Person',
            isBoss: false,
            biome: 'desert',
            hp: 190,
            dmg: 26,
            speed: 95,
            size: 24,
            armor: 8,
            kbResist: 0.55,
            attackType: 'melee',
            attackRange: 46,
            aggroRange: 320,
            attackCd: 1.5,
            exp: 72,
            gold: 52,
            color: '#78716c',
            accentColor: '#a8a29e',
            drops: [
                { id: 'stone_core', chance: 0.7, min: 1, max: 2 }
            ]
        },
        rock_giant: {
            id: 'rock_giant',
            name: 'Rock Giant',
            isBoss: false,
            biome: 'desert',
            hp: 420,
            dmg: 44,
            speed: 78,
            size: 40,
            armor: 14,
            kbResist: 0.8,
            attackType: 'melee',
            attackRange: 68,
            aggroRange: 380,
            attackCd: 1.9,
            exp: 165,
            gold: 130,
            color: '#57534e',
            accentColor: '#d6d3d1',
            weapon: 'war_mace',
            drops: [
                { id: 'stone_core', chance: 1.0, min: 2, max: 4 },
                { id: 'gold_ore', chance: 0.5, min: 1, max: 3 }
            ],
            runeDrops: [{ id: 'rune_iron_skin', chance: 0.30 }]
        },
        goblin_brute: {
            id: 'goblin_brute',
            name: 'Goblin Brute',
            isBoss: false,
            biome: 'desert',
            hp: 240,
            dmg: 32,
            speed: 130,
            size: 27,
            armor: 6,
            kbResist: 0.45,
            attackType: 'melee',
            attackRange: 64,
            aggroRange: 370,
            attackCd: 1.35,
            exp: 95,
            gold: 72,
            color: '#3f6212',
            accentColor: '#b45309',
            weapon: 'war_mace',
            drops: [
                { id: 'goblin_fang', chance: 0.85, min: 2, max: 4 }
            ]
        },

        // Snow
        ghost: {
            id: 'ghost',
            name: 'Frost Wraith',
            isBoss: false,
            biome: 'snow',
            hp: 220,
            dmg: 34,
            speed: 165,
            size: 20,
            armor: 4,
            kbResist: 0.25,
            attackType: 'ranged',
            attackRange: 320,
            aggroRange: 420,
            attackCd: 1.55,
            exp: 120,
            gold: 95,
            color: '#e0f2fe',
            accentColor: '#38bdf8',
            projectileType: 'frost_bolt',
            drops: [
                { id: 'frost_essence', chance: 0.75, min: 1, max: 2 }
            ]
        },
        snowman: {
            id: 'snowman',
            name: 'Frost Snowman',
            isBoss: false,
            biome: 'snow',
            hp: 260,
            dmg: 32,
            speed: 110,
            size: 24,
            armor: 6,
            kbResist: 0.35,
            attackType: 'ranged',
            attackRange: 340,
            aggroRange: 400,
            attackCd: 1.4,
            exp: 130,
            gold: 105,
            color: '#f8fafc',
            accentColor: '#fb923c',
            projectileType: 'snowball',
            drops: [
                { id: 'frost_essence', chance: 0.65, min: 1, max: 3 }
            ]
        },
        yeti: {
            id: 'yeti',
            name: 'Tundra Yeti',
            isBoss: false,
            biome: 'snow',
            hp: 440,
            dmg: 52,
            speed: 130,
            size: 32,
            armor: 12,
            kbResist: 0.65,
            attackType: 'melee',
            attackRange: 62,
            aggroRange: 390,
            attackCd: 1.45,
            exp: 210,
            gold: 175,
            color: '#cbd5e1',
            accentColor: '#38bdf8',
            drops: [
                { id: 'yeti_fur', chance: 0.8, min: 1, max: 3 },
                { id: 'frost_crystal', chance: 0.35, min: 1, max: 2 }
            ],
            runeDrops: [{ id: 'rune_haste', chance: 0.12 }]
        },

        // Elf
        elf_archer: {
            id: 'elf_archer',
            name: 'Elven Archer',
            isBoss: false,
            biome: 'elf',
            hp: 360,
            dmg: 54,
            speed: 175,
            size: 19,
            armor: 10,
            kbResist: 0.2,
            attackType: 'ranged',
            attackRange: 400,
            aggroRange: 460,
            attackCd: 1.25,
            exp: 240,
            gold: 210,
            color: '#10b981',
            accentColor: '#fef08a',
            projectileType: 'emerald_arrow',
            drops: [
                { id: 'elven_silk', chance: 0.7, min: 1, max: 2 }
            ]
        },
        elf_warrior: {
            id: 'elf_warrior',
            name: 'Elven Bladewarden',
            isBoss: false,
            biome: 'elf',
            hp: 540,
            dmg: 68,
            speed: 185,
            size: 22,
            armor: 16,
            kbResist: 0.4,
            attackType: 'melee',
            attackRange: 72,
            aggroRange: 420,
            attackCd: 1.05,
            exp: 310,
            gold: 260,
            color: '#059669',
            accentColor: '#6ee7b7',
            weapon: 'katana',
            drops: [
                { id: 'elven_silk', chance: 0.85, min: 1, max: 3 },
                { id: 'mithril_ore', chance: 0.3, min: 1, max: 2 }
            ],
            runeDrops: [{ id: 'rune_arcana', chance: 0.14 }]
        },

        // Magma
        molten_monster: {
            id: 'molten_monster',
            name: 'Molten Fiend',
            isBoss: false,
            biome: 'magma',
            hp: 720,
            dmg: 84,
            speed: 145,
            size: 28,
            armor: 22,
            kbResist: 0.6,
            attackType: 'ranged',
            attackRange: 340,
            aggroRange: 440,
            attackCd: 1.5,
            exp: 420,
            gold: 350,
            color: '#ea580c',
            accentColor: '#fde047',
            projectileType: 'magma_ball',
            drops: [
                { id: 'magma_core', chance: 0.75, min: 1, max: 2 }
            ]
        },
        troll: {
            id: 'troll',
            name: 'Obsidian Troll',
            isBoss: false,
            biome: 'magma',
            hp: 1050,
            dmg: 105,
            speed: 120,
            size: 36,
            armor: 28,
            kbResist: 0.8,
            attackType: 'melee',
            attackRange: 78,
            aggroRange: 420,
            attackCd: 1.65,
            exp: 540,
            gold: 460,
            color: '#44403c',
            accentColor: '#f97316',
            weapon: 'war_mace',
            drops: [
                { id: 'magma_core', chance: 0.85, min: 1, max: 3 },
                { id: 'obsidian_shard', chance: 0.45, min: 1, max: 2 }
            ]
        },

        // Player Summons
        ally_goblin: {
            id: 'ally_goblin',
            name: 'Allied Goblin',
            isBoss: false,
            isAlly: true,
            biome: 'summon',
            hp: 110,
            dmg: 22,
            speed: 185,
            size: 16,
            armor: 2,
            kbResist: 0.15,
            attackType: 'melee',
            attackRange: 46,
            aggroRange: 380,
            attackCd: 0.85,
            exp: 0,
            gold: 0,
            color: '#84cc16',
            accentColor: '#fef08a',
            weapon: 'basic_sword',
            drops: []
        },
        ally_slime: {
            id: 'ally_slime',
            name: 'Allied Slime',
            isBoss: false,
            isAlly: true,
            biome: 'summon',
            hp: 75,
            dmg: 16,
            speed: 165,
            size: 15,
            armor: 1,
            kbResist: 0.0,
            attackType: 'bounce',
            attackRange: 26,
            aggroRange: 360,
            attackCd: 0.9,
            exp: 0,
            gold: 0,
            color: '#34d399',
            accentColor: '#a7f3d0',
            drops: []
        },

        // 4 Named Dungeon Bosses
        boss_desert: {
            id: 'boss_desert',
            name: 'Charlie, Leader of the Goblins',
            isBoss: true,
            biome: 'desert',
            dungeonId: 'desert',
            hp: 1600,
            dmg: 48,
            speed: 148,
            size: 42,
            armor: 10,
            kbResist: 0.85,
            attackType: 'boss_goblin',
            attackRange: 95,
            aggroRange: 900,
            attackCd: 1.3,
            exp: 600,
            gold: 550,
            color: '#3f6212',
            accentColor: '#fbbf24',
            weapon: 'penetrator',
            projectileType: 'goblin_dagger',
            drops: [
                { id: 'goblin_crown', chance: 1.0, min: 1, max: 1 },
                { id: 'goblin_fang', chance: 1.0, min: 4, max: 7 },
                { id: 'iron_ore', chance: 1.0, min: 4, max: 7 },
                { id: 'steel_ingot', chance: 1.0, min: 2, max: 4 }
            ],
            runeDrops: [{ id: 'rune_cleaving', chance: 0.85 }, { id: 'rune_fortune', chance: 0.35 }]
        },
        boss_snow: {
            id: 'boss_snow',
            name: 'Timothy, Leader of the Yetis',
            isBoss: true,
            biome: 'snow',
            dungeonId: 'snow',
            hp: 3200,
            dmg: 68,
            speed: 138,
            size: 48,
            armor: 16,
            kbResist: 0.9,
            attackType: 'boss_yeti',
            attackRange: 440,
            aggroRange: 950,
            attackCd: 1.4,
            exp: 1300,
            gold: 1200,
            color: '#e2e8f0',
            accentColor: '#38bdf8',
            projectileType: 'ice_snowball',
            drops: [
                { id: 'yeti_heart', chance: 1.0, min: 1, max: 1 },
                { id: 'yeti_fur', chance: 1.0, min: 4, max: 7 },
                { id: 'frost_crystal', chance: 1.0, min: 4, max: 7 }
            ],
            runeDrops: [{ id: 'rune_haste', chance: 0.85 }, { id: 'rune_iron_skin', chance: 0.45 }]
        },
        boss_elf: {
            id: 'boss_elf',
            name: 'Sylvara, Guardian of the Heart',
            isBoss: true,
            biome: 'elf',
            dungeonId: 'elf',
            hp: 5600,
            dmg: 92,
            speed: 160,
            size: 46,
            armor: 22,
            kbResist: 0.9,
            attackType: 'boss_tree',
            attackRange: 480,
            aggroRange: 1000,
            attackCd: 1.35,
            exp: 2400,
            gold: 2300,
            color: '#065f46',
            accentColor: '#34d399',
            weapon: 'elder_halberd',
            projectileType: 'emerald_wisp',
            drops: [
                { id: 'spirit_seed', chance: 1.0, min: 1, max: 1 },
                { id: 'elven_silk', chance: 1.0, min: 5, max: 8 },
                { id: 'mithril_ore', chance: 1.0, min: 4, max: 8 }
            ],
            runeDrops: [{ id: 'rune_arcana', chance: 0.90 }, { id: 'rune_gathering', chance: 0.50 }]
        },
        boss_magma: {
            id: 'boss_magma',
            name: 'Gabe, Lord of the Moltens',
            isBoss: true,
            biome: 'magma',
            dungeonId: 'magma',
            hp: 9500,
            dmg: 130,
            speed: 145,
            size: 56,
            armor: 30,
            kbResist: 0.95,
            attackType: 'boss_magma',
            attackRange: 520,
            aggroRange: 1050,
            attackCd: 1.45,
            exp: 5000,
            gold: 4800,
            color: '#9a3412',
            accentColor: '#fde047',
            projectileType: 'magma_orb',
            drops: [
                { id: 'molten_heart', chance: 1.0, min: 1, max: 1 },
                { id: 'magma_core', chance: 1.0, min: 6, max: 10 },
                { id: 'obsidian_shard', chance: 1.0, min: 5, max: 9 }
            ],
            runeDrops: [{ id: 'rune_fortune', chance: 1.0 }, { id: 'rune_vitality', chance: 0.65 }]
        }
    };

    // =========================================================
    // DUNGEON DEFINITIONS (LINKS PORTALS, WAVES & BOSSES)
    // =========================================================

    const DUNGEONS = {
        desert: {
            id: 'desert',
            name: 'Desert Ruins',
            biome: 'desert',
            bossId: 'boss_desert',
            recommendedLevel: 5,
            arenaRadius: 860,
            groundColor: '#b58441',
            wallColor: '#785020',
            portalPos: { x: -5800, y: 0 },
            minionPool: ['goblin', 'orc', 'goblin_brute']
        },
        snow: {
            id: 'snow',
            name: 'Frost Cavern',
            biome: 'snow',
            bossId: 'boss_snow',
            recommendedLevel: 10,
            arenaRadius: 900,
            groundColor: '#b9d2e6',
            wallColor: '#4b6c88',
            portalPos: { x: 5800, y: 0 },
            minionPool: ['snowman', 'ghost', 'yeti']
        },
        elf: {
            id: 'elf',
            name: 'Great Elder Tree',
            biome: 'elf',
            bossId: 'boss_elf',
            recommendedLevel: 15,
            arenaRadius: 940,
            groundColor: '#1b5526',
            wallColor: '#0e3315',
            portalPos: { x: 0, y: -5800 },
            minionPool: ['elf_archer', 'elf_warrior']
        },
        magma: {
            id: 'magma',
            name: 'Obsidian Caldera',
            biome: 'magma',
            bossId: 'boss_magma',
            recommendedLevel: 20,
            arenaRadius: 980,
            groundColor: '#3a1a14',
            wallColor: '#1f0c09',
            portalPos: { x: 0, y: 5800 },
            minionPool: ['molten_monster', 'troll']
        }
    };

    // =========================================================
    // 14. TOWN NPCS & SHOPS (1:1 ALIGNED WITH dungeonGen TOWN_BUILDINGS)
    // =========================================================

    const TOWN_NPCS = [
        {
            id: 'bob_guard',
            name: 'Captain Bob',
            role: 'Quest Master',
            shopType: 'quests',
            x: -610,
            y: -370,
            color: '#3b82f6',
            accentColor: '#e2e8f0',
            building: {
                x: -720,
                y: -560,
                w: 220,
                h: 150,
                roofColor: '#41658a',
                wallColor: '#cfc3ae',
                sign: 'QUEST HALL'
            },
            greeting: 'Welcome to Havenbrook! Complete bounties for Gold, EXP, and rare Runes.',
            items: []
        },
        {
            id: 'bliskana_blacksmith',
            name: 'Bliskana',
            role: 'Weapons & Forge',
            shopType: 'weapons_craft',
            x: -270,
            y: -370,
            color: '#dc2626',
            accentColor: '#94a3b8',
            building: {
                x: -380,
                y: -560,
                w: 220,
                h: 150,
                roofColor: '#7c3a27',
                wallColor: '#9c8f82',
                sign: 'BLACKSMITH'
            },
            greeting: 'Bring Copper, Steel, or biome ores to forge weapons with special perks!',
            items: [
                'copper_sword',
                'long_sword',
                'iron_spear',
                'katana',
                'great_sword',
                'war_mace',
                'penetrator',
                'frost_katana',
                'dagmor',
                'elder_halberd',
                'dragon_slayer'
            ]
        },
        {
            id: 'tormund_toolsmith',
            name: 'Tormund',
            role: 'Pickaxes & Axes',
            shopType: 'tools_craft',
            x: 290,
            y: -370,
            color: '#b45309',
            accentColor: '#fcd34d',
            building: {
                x: 180,
                y: -560,
                w: 220,
                h: 150,
                roofColor: '#6b4d34',
                wallColor: '#c2b299',
                sign: 'TOOLSMITH'
            },
            greeting: 'Mine Copper in the Plains, Iron & Coal in the Desert — upgrade your tools here!',
            items: [
                'copper_pickaxe',
                'iron_pickaxe',
                'gold_pickaxe',
                'mithril_pickaxe',
                'obsidian_pickaxe',
                'copper_axe',
                'iron_axe',
                'gold_axe',
                'mithril_axe',
                'obsidian_axe'
            ]
        },
        {
            id: 'zeminia_arcanist',
            name: 'Zeminia',
            role: 'Spells & Enchantments',
            shopType: 'spells_enchant',
            x: 630,
            y: -370,
            color: '#7c3aed',
            accentColor: '#ddd6fe',
            building: {
                x: 520,
                y: -560,
                w: 220,
                h: 150,
                roofColor: '#5b3a8a',
                wallColor: '#c6bfd9',
                sign: 'ARCANE TOWER'
            },
            greeting: 'Master spells and enchant BOTH your Weapon and Armor to shape your build!',
            items: [
                'fireball',
                'ring_of_slimes',
                'summon_goblin',
                'minigun_1',
                'mana_burst',
                'frost_nova',
                'minigun_2',
                'minigun_3',
                'red_orb',
                'blue_vortex',
                'hollow_purple'
            ],
            enchantments: [
                'ench_flame',
                'ench_frost',
                'ench_swift',
                'ench_vampiric',
                'ench_shock',
                'ench_crushing'
            ],
            armorEnchantments: [
                'aench_thorns',
                'aench_aegis',
                'aench_featherstep',
                'aench_bloodbound',
                'aench_manaweave',
                'aench_molten_ward'
            ]
        },
        {
            id: 'lyra_runekeeper',
            name: 'Lyra',
            role: 'Runekeeper',
            shopType: 'runes',
            x: -610,
            y: 530,
            color: '#0d9488',
            accentColor: '#99f6e4',
            building: {
                x: -720,
                y: 340,
                w: 220,
                h: 150,
                roofColor: '#286666',
                wallColor: '#b9cccc',
                sign: 'RUNE SANCTUM'
            },
            greeting: 'Socket Runes into your Weapon (2 slots) & Armor (2 slots) for synergistic builds!',
            items: [
                'rune_vitality',
                'rune_haste',
                'rune_arcana',
                'rune_cleaving',
                'rune_iron_skin',
                'rune_gathering',
                'rune_fortune'
            ]
        },
        {
            id: 'orin_trader',
            name: 'Orin',
            role: 'Ores, Wood, Armor & Potions',
            shopType: 'general',
            x: 290,
            y: 530,
            color: '#16a34a',
            accentColor: '#fde68a',
            building: {
                x: 180,
                y: 340,
                w: 220,
                h: 150,
                roofColor: '#7a5a32',
                wallColor: '#d0c0a5',
                sign: 'ORE & SUPPLIES'
            },
            greeting: 'Potions, special-ore Armor, and raw Ores & Timber — stock up before diving!',
            items: [
                'bandage',
                'health_potion',
                'mana_potion',
                'elixir',
                'leather_armor',
                'bronze_armor',
                'iron_armor',
                'gold_armor',
                'mithril_armor',
                'obsidian_armor',
                'dragon_armor',
                'oak_wood',
                'sand_wood',
                'frost_wood',
                'elder_wood',
                'cinder_wood',
                'copper_ore',
                'iron_ore',
                'coal_ore',
                'steel_ingot',
                'gold_ore',
                'frost_crystal',
                'mithril_ore',
                'obsidian_shard'
            ]
        },
        {
            id: 'milo_merchant',
            name: 'Milo',
            role: 'Gold Exchange Merchant',
            shopType: 'sell',
            x: 630,
            y: 530,
            color: '#eab308',
            accentColor: '#fef9c3',
            building: {
                x: 520,
                y: 340,
                w: 220,
                h: 150,
                roofColor: '#8c6922',
                wallColor: '#ded0b4',
                sign: 'GOLD EXCHANGE'
            },
            greeting: 'Monster drops, Copper, Steel, or Boss Relics? Sell them to me for instant Gold!',
            items: []
        }
    ];

    // =========================================================
    // 15. QUESTS (PROGRESSION + RUNE REWARDS)
    // =========================================================

    const QUESTS = [
        {
            id: 'q_slimes',
            title: 'Slime Cleanup',
            desc: 'Defeat 6 Slimes roaming the Emerald Grasslands just outside Havenbrook.',
            objectiveType: 'kill',
            targetId: 'slime',
            targetCount: 6,
            rewardGold: 140,
            rewardExp: 100,
            rewardMat: { id: 'copper_ore', qty: 6 }
        },
        {
            id: 'q_gather_resources',
            title: 'Plains Copper Mining',
            desc: 'Equip your Pickaxe (key 2) and mine 8 Copper Ore in the Grasslands.',
            objectiveType: 'gather',
            targetId: 'copper_ore',
            targetCount: 8,
            rewardGold: 200,
            rewardExp: 140,
            rewardMat: { id: 'oak_wood', qty: 6 },
            rewardRune: 'rune_gathering'
        },
        {
            id: 'q_goblins',
            title: 'Goblin Raiders',
            desc: 'Slay 8 Goblins patrolling the outer Grasslands and Desert edge.',
            objectiveType: 'kill',
            targetId: 'goblin',
            targetCount: 8,
            rewardGold: 340,
            rewardExp: 260,
            rewardMat: { id: 'steel_ingot', qty: 4 },
            rewardRune: 'rune_vitality'
        },
        {
            id: 'q_desert_dungeon',
            title: 'Scourge of the Desert',
            desc: 'Journey West to the Desert Ruins portal and defeat Charlie, Leader of the Goblins.',
            objectiveType: 'dungeon',
            targetId: 'desert',
            targetCount: 1,
            rewardGold: 850,
            rewardExp: 680,
            rewardMat: { id: 'steel_ingot', qty: 8 },
            rewardRune: 'rune_cleaving'
        },
        {
            id: 'q_snow_dungeon',
            title: 'Heart of the Glacier',
            desc: 'Head East to the Frost Cavern portal and defeat Timothy, Leader of the Yetis.',
            objectiveType: 'dungeon',
            targetId: 'snow',
            targetCount: 1,
            rewardGold: 1650,
            rewardExp: 1450,
            rewardMat: { id: 'frost_crystal', qty: 10 },
            rewardRune: 'rune_haste'
        },
        {
            id: 'q_elf_dungeon',
            title: 'Song of the Elder Tree',
            desc: 'Venture North into the Great Elder Tree and conquer Sylvara, Guardian of the Heart.',
            objectiveType: 'dungeon',
            targetId: 'elf',
            targetCount: 1,
            rewardGold: 2900,
            rewardExp: 2700,
            rewardMat: { id: 'mithril_ore', qty: 10 },
            rewardRune: 'rune_arcana'
        },
        {
            id: 'q_magma_dungeon',
            title: 'Lord of the Caldera',
            desc: 'March South to the Obsidian Caldera and overthrow Gabe, Lord of the Moltens.',
            objectiveType: 'dungeon',
            targetId: 'magma',
            targetCount: 1,
            rewardGold: 5500,
            rewardExp: 5200,
            rewardMat: { id: 'obsidian_shard', qty: 12 },
            rewardRune: 'rune_fortune'
        }
    ];

    // =========================================================
    // 16. RADIAL SKILL TREE (17 NODES — CORE + 4 BRANCHES)
    // =========================================================
    // North: Power | South: Health | West: Mobility | East: Mana

    const SKILL_TREE = [
        // Center Origin
        {
            id: 'core_awakening',
            name: 'Awakening',
            branch: 'core',
            x: 0,
            y: 0,
            parentId: null,
            maxLvl: 1,
            cost: 1,
            color: '#fbbf24',
            desc: '+10% Max HP, Max Mana, Melee Damage & +5% Speed. Unlocks all 4 branches.',
            effect: { maxHpPct: 0.10, maxManaPct: 0.10, meleeDmgPct: 0.10, moveSpeedPct: 0.05 }
        },

        // North Branch — Power
        {
            id: 'pwr_strength',
            name: 'Brutal Might',
            branch: 'power',
            x: 0,
            y: -110,
            parentId: 'core_awakening',
            maxLvl: 5,
            cost: 1,
            color: '#ef4444',
            desc: '+8% Melee & Spell Damage per level.',
            effect: { dmgPct: 0.08 }
        },
        {
            id: 'pwr_swing',
            name: 'Swift Blade',
            branch: 'power',
            x: -85,
            y: -210,
            parentId: 'pwr_strength',
            maxLvl: 4,
            cost: 1,
            color: '#f87171',
            desc: '+10% Weapon Turn Speed & +6% Swing Velocity Damage per level.',
            effect: { turnSpdPct: 0.10, swingMultPct: 0.06 }
        },
        {
            id: 'pwr_crit',
            name: 'Precision Strike',
            branch: 'power',
            x: 85,
            y: -210,
            parentId: 'pwr_strength',
            maxLvl: 4,
            cost: 2,
            color: '#fb923c',
            desc: '+6% Critical Hit Chance (1.75x damage) per level.',
            effect: { critChance: 0.06 }
        },
        {
            id: 'pwr_executioner',
            name: 'Titan Force',
            branch: 'power',
            x: 0,
            y: -320,
            parentId: 'pwr_strength',
            maxLvl: 3,
            cost: 2,
            color: '#dc2626',
            desc: '+15% Melee Damage & +15% Knockback per level.',
            effect: { meleeDmgPct: 0.15, knockbackPct: 0.15 }
        },

        // South Branch — Health
        {
            id: 'hp_vitality',
            name: 'Iron Vitality',
            branch: 'health',
            x: 0,
            y: 110,
            parentId: 'core_awakening',
            maxLvl: 5,
            cost: 1,
            color: '#22c55e',
            desc: '+25 Max HP per level.',
            effect: { maxHpFlat: 25 }
        },
        {
            id: 'hp_regen',
            name: 'Trolls Blood',
            branch: 'health',
            x: -85,
            y: 210,
            parentId: 'hp_vitality',
            maxLvl: 4,
            cost: 1,
            color: '#4ade80',
            desc: '+2.5 HP/sec natural regeneration per level.',
            effect: { hpRegenFlat: 2.5 }
        },
        {
            id: 'hp_armor',
            name: 'Stone Skin',
            branch: 'health',
            x: 85,
            y: 210,
            parentId: 'hp_vitality',
            maxLvl: 4,
            cost: 2,
            color: '#86efac',
            desc: '+4 Flat Armor & +3% Damage Reduction per level.',
            effect: { armorFlat: 4, dmgReductionPct: 0.03 }
        },
        {
            id: 'hp_juggernaut',
            name: 'Juggernaut',
            branch: 'health',
            x: 0,
            y: 320,
            parentId: 'hp_vitality',
            maxLvl: 3,
            cost: 2,
            color: '#15803d',
            desc: '+15% Max HP & +15% Knockback Resistance per level.',
            effect: { maxHpPct: 0.15, kbResist: 0.15 }
        },

        // West Branch — Mobility
        {
            id: 'mob_fleet',
            name: 'Fleet Footed',
            branch: 'mobility',
            x: -110,
            y: 0,
            parentId: 'core_awakening',
            maxLvl: 5,
            cost: 1,
            color: '#38bdf8',
            desc: '+5% Movement Speed per level.',
            effect: { moveSpeedPct: 0.05 }
        },
        {
            id: 'mob_stamina',
            name: 'Endless Stamina',
            branch: 'mobility',
            x: -210,
            y: -85,
            parentId: 'mob_fleet',
            maxLvl: 4,
            cost: 1,
            color: '#7dd3fc',
            desc: '+20 Max Stamina & +15% Stamina Regen per level.',
            effect: { maxStaminaFlat: 20, staminaRegenPct: 0.15 }
        },
        {
            id: 'mob_dash',
            name: 'Phantom Dash',
            branch: 'mobility',
            x: -210,
            y: 85,
            parentId: 'mob_fleet',
            maxLvl: 4,
            cost: 2,
            color: '#0ea5e9',
            desc: '-10% Dash Cooldown & +0.04s Dash Invulnerability per level.',
            effect: { dashCdPct: -0.10, dashIframeFlat: 0.04 }
        },
        {
            id: 'mob_gather',
            name: 'Harvesters Pace',
            branch: 'mobility',
            x: -320,
            y: 0,
            parentId: 'mob_fleet',
            maxLvl: 3,
            cost: 2,
            color: '#0284c7',
            desc: '+25% Gathering Power & +12% Gold Find per level.',
            effect: { gatherPowerPct: 0.25, goldPct: 0.12 }
        },

        // East Branch — Mana
        {
            id: 'mana_pool',
            name: 'Deep Well',
            branch: 'mana',
            x: 110,
            y: 0,
            parentId: 'core_awakening',
            maxLvl: 5,
            cost: 1,
            color: '#a855f7',
            desc: '+25 Max Mana per level.',
            effect: { maxManaFlat: 25 }
        },
        {
            id: 'mana_flow',
            name: 'Arcane Flow',
            branch: 'mana',
            x: 210,
            y: -85,
            parentId: 'mana_pool',
            maxLvl: 4,
            cost: 1,
            color: '#c084fc',
            desc: '+20% Mana Regeneration per level.',
            effect: { manaRegenPct: 0.20 }
        },
        {
            id: 'mana_power',
            name: 'Spell Mastery',
            branch: 'mana',
            x: 210,
            y: 85,
            parentId: 'mana_pool',
            maxLvl: 4,
            cost: 2,
            color: '#818cf8',
            desc: '+12% Spell Damage & -6% Spell Mana Cost per level.',
            effect: { spellDmgPct: 0.12, manaCostPct: -0.06 }
        },
        {
            id: 'mana_archmage',
            name: 'Archmage',
            branch: 'mana',
            x: 320,
            y: 0,
            parentId: 'mana_pool',
            maxLvl: 3,
            cost: 2,
            color: '#7e22ce',
            desc: '-10% Spell Cooldowns & +15% Spell Damage per level.',
            effect: { spellCdPct: -0.10, spellDmgPct: 0.15 }
        }
    ];

    // =========================================================
    // INDEX MAPS & UTILITY HELPERS (O(1) LOOKUPS)
    // =========================================================

    function indexById(list) {
        const map = Object.create(null);
        for (let i = 0; i < list.length; i += 1) {
            map[list[i].id] = list[i];
        }
        return map;
    }

    const RECIPES_BY_ID = indexById(CRAFTING_RECIPES);
    const NPCS_BY_ID = indexById(TOWN_NPCS);
    const QUESTS_BY_ID = indexById(QUESTS);
    const SKILL_TREE_BY_ID = indexById(SKILL_TREE);

    const DEFAULT_PLAYER_LOADOUT = {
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

    /**
     * Experience required to advance from `level` to `level + 1`.
     * @param {number} level
     * @returns {number}
     */
    function getExpForLevel(level) {
        const lvl = Math.max(1, Math.floor(level || 1));
        return Math.floor(WORLD_CONFIG.EXP_BASE * Math.pow(WORLD_CONFIG.EXP_GROWTH, lvl - 1));
    }

    /**
     * Unified O(1) lookup for any item definition by type and id.
     * @param {'weapon'|'tool'|'armor'|'rune'|'enchantment'|'armor_enchantment'|'consumable'|'spell'|'material'} type
     * @param {string} id
     * @returns {object|null}
     */
    function getItemDef(type, id) {
        switch (type) {
            case 'weapon': return WEAPONS[id] || null;
            case 'tool': return TOOLS[id] || null;
            case 'armor': return ARMORS[id] || null;
            case 'rune': return RUNES[id] || null;
            case 'enchantment': return ENCHANTMENTS[id] || null;
            case 'armor_enchantment': return ARMOR_ENCHANTMENTS[id] || null;
            case 'consumable': return CONSUMABLES[id] || null;
            case 'spell': return SPELLS[id] || null;
            case 'material': return MATERIALS[id] || null;
            default: return null;
        }
    }

    return {
        WORLD_CONFIG,
        BIOMES,
        DUNGEONS,
        MATERIALS,
        WEAPONS,
        TOOLS,
        ARMORS,
        RUNES,
        ENCHANTMENTS,
        ARMOR_ENCHANTMENTS,
        CONSUMABLES,
        SPELLS,
        CRAFTING_RECIPES,
        RESOURCE_NODE_TYPES,
        ENEMIES,
        TOWN_NPCS,
        QUESTS,
        SKILL_TREE,

        // O(1) lookup indexes & defaults
        RECIPES_BY_ID,
        NPCS_BY_ID,
        QUESTS_BY_ID,
        SKILL_TREE_BY_ID,
        DEFAULT_PLAYER_LOADOUT,

        // Helpers
        getBiomeAt,
        isInTown,
        getExpForLevel,
        getItemDef
    };
}));
