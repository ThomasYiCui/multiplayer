const { GameServer } = require('./GameServer');

const server = new GameServer({
    port: process.env.PORT || 3000
});

// =========================================================
// EXACT ADVENTURE GAME 1.0 CONSTANTS (NPCS, WALLS, DUNGEONS)
// =========================================================

// Server runs at 50 Hz; original client setInterval(draw, 1) runs ~100-150 Hz.
// Scaling tick velocity/cooldowns by SIM_SCALE keeps pacing identical across all PCs.
const SIM_SCALE = 2.0;

const BASE_WALLS = [
    { x: -230, y: -640, w: 1000, h: 70 },
    { x: -230, y: -605, w: 60, h: 530 },
    { x: -230, y: 145, w: 60, h: 505 },
    { x: 770, y: -655, w: 60, h: 1315 },
    { x: -230, y: 650, w: 1059, h: 80 },
    { x: 50, y: -380, w: 200, h: 130 },
    { x: 300, y: -380, w: 200, h: 130 },
    { x: 50, y: -80, w: 200, h: 130 },
    { x: 300, y: -80, w: 200, h: 130 }
];

const CORRIDOR_DUNGEON_WALLS = [
    { x: -3400, y: -800, w: 1520, h: 160 },
    { x: -3400, y: 800, w: 1600, h: 160 },
    { x: -3480, y: -800, w: 160, h: 1720 },
    { x: -1880, y: -800, w: 160, h: 730 },
    { x: -1880, y: 100, w: 160, h: 800 },
    { x: -400, y: -400, w: 800, h: 160 },
    { x: -400, y: 400, w: 800, h: 160 },
    { x: 400, y: -400, w: 160, h: 880 },
    { x: -480, y: -400, w: 160, h: 330 },
    { x: -480, y: 100, w: 160, h: 480 },
    { x: -1880, y: -230, w: 1400, h: 160 },
    { x: -1880, y: 100, w: 1400, h: 160 }
];

const NPC_DEFS = {
    'Guard': { hp: 100, dmgWay: 'hit', dmg: 20, size: 15, reload: 20, spd: 1.5, range: 500, atkRange: 50, exp: 0, weight: 0.95, knockBack: 2, gems: 0, blockChance: 0 },
    'Slime Lv. 1': { hp: 40, dmgWay: 'hit', dmg: 10, size: 15, reload: 50, spd: 4.8, range: 500, atkRange: 50, exp: 20, weight: 0.95, jumpCool: 100, jumpReset: 180, knockBack: 3, gems: 22, blockChance: 0 },
    'Slime Lv. 2': { hp: 220, dmgWay: 'hit', dmg: 40, size: 25, reload: 25, spd: 9.6, range: 1000, atkRange: 90, exp: 26, weight: 0.94, jumpCool: 80, jumpReset: 170, knockBack: 6, gems: 30, blockChance: 1 },
    'Slime Lv. 3': { hp: 1040, dmgWay: 'hit', dmg: 280, size: 20, reload: 25, spd: 9.6, range: 1000, atkRange: 80, exp: 40, weight: 0.94, jumpCool: 80, jumpReset: 160, knockBack: 6, gems: 40, blockChance: 2 },
    'Slime Lv. 4': { hp: 5340, dmgWay: 'hit', dmg: 780, size: 25, reload: 25, spd: 9.6, range: 1000, atkRange: 120, exp: 50, weight: 0.94, jumpCool: 80, jumpReset: 75, knockBack: 6, gems: 60, blockChance: 2 },
    'Slime Lv. 5': { hp: 20340, dmgWay: 'hit', dmg: 5880, size: 70, reload: 25, spd: 13.8, range: 1000, atkRange: 200, exp: 60, weight: 0.94, jumpCool: 80, jumpReset: 175, knockBack: 6, gems: 250, blockChance: 2 },
    'KingSlime Lv. 1': { hp: 1000, dmgWay: 'hit', dmg: 100, size: 35, reload: 40, spd: 14.4, range: 1200, atkRange: 100, exp: 100, weight: 0.93, jumpCool: 80, jumpReset: 280, knockBack: 12, gems: 169, blockChance: 3 },
    'Rock Giant Lv. 1': { hp: 1500, dmgWay: 'hit', dmg: 300, size: 60, reload: 320, spd: 4, range: 1000, atkRange: 160, exp: 610, weight: 0.98, knockBack: 20, gems: 223, blockChance: 50 },
    'Rock Person Lv. 1': { hp: 1400, dmgWay: 'hit', dmg: 350, size: 30, reload: 80, spd: 2, range: 1000, atkRange: 140, exp: 610, weight: 0.98, knockBack: 10, gems: 202, blockChance: 25 },
    'ghost': { hp: 28000, dmgWay: 'hit', dmg: 1480, size: 25, reload: 15, spd: 4.8, range: 900, atkRange: 50, exp: 301, weight: 0.99, knockBack: 6, gems: 428, blockChance: 10 },
    'Goblin': { hp: 400, dmgWay: 'hit', dmg: 100, size: 20, reload: 30, spd: 2.2, range: 700, atkRange: 50, exp: 105, weight: 0.99, knockBack: 6, gems: 415, blockChance: 15 },
    'GoblinBoss': { hp: 36000, dmgWay: 'hit', dmg: 100, size: 40, reload: 100, spd: 3.2, range: 700, atkRange: 90, exp: 1000, weight: 0.99, knockBack: 15, gems: 1342, blockChance: 30 },
    'Orc': { hp: 2500, dmgWay: 'hit', dmg: 600, size: 25, reload: 40, spd: 3, range: 500, atkRange: 70, exp: 600, weight: 0.99, knockBack: 9, gems: 1530, blockChance: 30 },
    'Yeti': { hp: 9000, dmgWay: 'hit', dmg: 9000, size: 30, reload: 130, spd: 1.3, range: 190, atkRange: 70, exp: 1200, weight: 0.99, knockBack: 9, gems: 1612, blockChance: 5 },
    'Snowman': { hp: 6000, dmgWay: 'shoot', dmg: 'snowball', size: 20, reload: 80, spd: 1.3, range: 1900, atkRange: 150, exp: 2000, weight: 0.99, knockBack: 9, gems: 1900, blockChance: 1, accuracy: 0.1 },
    'Elf': { hp: 14000, dmgWay: 'shoot', dmg: 'elf arrow', size: 25, reload: 60, spd: 2, range: 1800, atkRange: 150, exp: 4000, weight: 0.9, knockBack: 9, gems: 8012, blockChance: 1, accuracy: 0.01 },
    'Elf Warrior': { hp: 100000, dmgWay: 'hit', dmg: 120000, size: 25, reload: 140, spd: 2, range: 1800, atkRange: 200, exp: 5000, weight: 0.9, knockBack: 13, gems: 9925, blockChance: 1 },
    'Molten Monster': { hp: 7000000, dmgWay: 'hit', dmg: 200000, size: 40, reload: 120, spd: 3, range: 1800, atkRange: 100, exp: 10000, weight: 0.3, knockBack: 5, gems: 6012, blockChance: 90 },
    'Dungeon Goblin': { hp: 2100, dmgWay: 'hit', dmg: 300, size: 20, reload: 25, spd: 1.5, range: 700, atkRange: 50, exp: 706, weight: 0.98, knockBack: 9, gems: 506, blockChance: 20 },
    'Dungeon Goblin Boss': { hp: 100000, dmgWay: 'hit', dmg: 968, size: 40, reload: 25, spd: 2.3, range: 800, atkRange: 200, exp: 1030, weight: 0.98, knockBack: 9, gems: 1323, blockChance: 70 },
    'Dungeon Yeti': { hp: 10000, dmgWay: 'hit', dmg: 9000, size: 40, reload: 130, spd: 1.3, range: 1900, atkRange: 70, exp: 1500, weight: 0.99, knockBack: 9, gems: 2120, blockChance: 90 },
    'Dungeon Yeti Boss': { hp: 800000, dmgWay: 'hit', dmg: 100000, size: 65, reload: 100, spd: 3, range: 1900, atkRange: 201, exp: 2000, weight: 0.99, knockBack: 18, gems: 3120, blockChance: 90 },
    'Dungeon Snowman': { hp: 4800, dmgWay: 'shoot', dmg: 'snowball2', size: 25, reload: 40, spd: 1.3, range: 1900, atkRange: 60, exp: 1500, weight: 0.99, knockBack: 9, gems: 2210, blockChance: 30, accuracy: 0.1 },
    'Dungeon Elf': { hp: 1000000, dmgWay: 'shoot', dmg: 'elf arrow', size: 35, reload: 1000, spd: 2, range: 1800, atkRange: 150, exp: 2000, weight: 0.9, knockBack: 9, gems: 4012, blockChance: 1, accuracy: 0.01 },
    'Dungeon Elf Warrior': { hp: 1500000, dmgWay: 'hit', dmg: 500000, size: 30, reload: 140, spd: 2, range: 1800, atkRange: 200, exp: 10000, weight: 0.9, knockBack: 13, gems: 8925, blockChance: 1 },
    'Dungeon Elf Boss': { hp: 15000000, dmgWay: 'hit', dmg: 800000, size: 60, reload: 50, spd: 4, range: 1800, atkRange: 250, exp: 60000, weight: 0.1, knockBack: 10, gems: 60120, blockChance: 90 },
    'Dungeon Molten Monster': { hp: 1500000, dmgWay: 'hit', dmg: 1000000, size: 40, reload: 120, spd: 3, range: 1800, atkRange: 250, exp: 20000, weight: 0.3, knockBack: 5, gems: 10012, blockChance: 90 },
    'Dungeon Molten Boss': { hp: 30000000, dmgWay: 'hit', dmg: 16000000, size: 60, reload: 200, spd: 4, range: 900, atkRange: 200, exp: 100000, weight: 0, knockBack: 10, gems: 20120, blockChance: 90 }
};

const SLIME_TYPES = new Set([
    'Slime Lv. 1', 'Slime Lv. 2', 'Slime Lv. 3', 'Slime Lv. 4', 'Slime Lv. 5', 'KingSlime Lv. 1'
]);

const DUNGEON_REWARDS = {
    'Desert Dungeon': { gems: 50000, exp: 1000, exitX: -18550, exitY: 0 },
    'Snow Dungeon': { gems: 150000, exp: 15000, exitX: 16550, exitY: 0 },
    'Elf Dungeon': { gems: 250000, exp: 15000, exitX: 0, exitY: -19550 },
    'Molten Dungeon': { gems: 200000, exp: 30000, exitX: 0, exitY: 17550 }
};

const DESERT_LAYOUTS = [
    [0, 1, 1, 3, 2, 3, -1],
    [3, 3, 3, 2, 2, 2, -1]
];

const OVERWORLD_SPAWNS = [
    { type: 'Slime Lv. 1', cap: 10, minX: -2000, maxX: -400, minY: -750, maxY: 750, minUpgrades: 0 },
    { type: 'Goblin', cap: 10, minX: -6300, maxX: -5400, minY: -1000, maxY: 1000, minUpgrades: 0 },
    { type: 'ghost', cap: 5, minX: 3000, maxX: 9600, minY: -1500, maxY: 1500, minUpgrades: 0 },
    { type: 'Rock Person Lv. 1', cap: 2, minX: -15500, maxX: -10600, minY: -1500, maxY: 1500, minUpgrades: 0 },
    { type: 'Orc', cap: 6, minX: -10500, maxX: -7600, minY: -500, maxY: 500, minUpgrades: 0 },
    { type: 'Yeti', cap: 5, minX: 2500, maxX: 15600, minY: -1500, maxY: 1500, minUpgrades: 0 },
    { type: 'Snowman', cap: 7, minX: 2500, maxX: 15600, minY: -1500, maxY: 1500, minUpgrades: 0 },
    { type: 'Elf', cap: 8, minX: -2000, maxX: 2000, minY: -11000, maxY: -10000, minUpgrades: 0 },
    { type: 'Elf Warrior', cap: 7, minX: -2000, maxX: 2000, minY: -12000, maxY: -11000, minUpgrades: 0 },
    { type: 'Molten Monster', cap: 20, minX: -2000, maxX: 2000, minY: 10000, maxY: 15000, minUpgrades: 0 },
    { type: 'KingSlime Lv. 1', cap: 2, minX: -1500, maxX: -900, minY: -600, maxY: 600, minUpgrades: 11, boss: true },
    { type: 'GoblinBoss', cap: 2, minX: -10350, maxX: -9550, minY: -100, maxY: 100, minUpgrades: 20, boss: true },
    { type: 'Rock Giant Lv. 1', cap: 2, minX: -10950, maxX: -9050, minY: -100, maxY: 100, minUpgrades: 30, boss: true }
];

// =========================================================
// SHARED WORLD STATE (SINGLE SERVER — NO LOBBIES)
// =========================================================

const players = new Map();       // clientId -> player snapshot
const overworldNpcs = new Map(); // npcId -> npc state
const worldNodes = new Map();    // nodeId -> resource node (trees, rocks, ores)
const dungeons = {
    'Desert Dungeon': { active: false, layout: DESERT_LAYOUTS[0], npcs: new Map() },
    'Snow Dungeon': { active: false, layout: DESERT_LAYOUTS[0], npcs: new Map() },
    'Elf Dungeon': { active: false, layout: DESERT_LAYOUTS[0], npcs: new Map() },
    'Molten Dungeon': { active: false, layout: DESERT_LAYOUTS[0], npcs: new Map() }
};

function createSeededRng(seed) {
    let s = seed >>> 0;
    return function () {
        s = (s * 1664525 + 1013904223) >>> 0;
        return s / 4294967296;
    };
}

function isBlockedWorldSpawn(x, y) {
    if (x > -380 && x < 920 && y > -860 && y < 860) return true;
    const portals = [
        [-18550, 0],
        [16550, 0],
        [0, -19550],
        [0, 17550]
    ];
    for (let i = 0; i < portals.length; i += 1) {
        if (Math.hypot(x - portals[i][0], y - portals[i][1]) < 420) return true;
    }
    return false;
}

function generateServerWorldNodes() {
    worldNodes.clear();
    const rng = createSeededRng(133742);
    const placedList = [];
    let idNum = 1;

    function addRegion(count, minX, maxX, minY, maxY, spec) {
        let attempts = 0;
        let placed = 0;
        while (placed < count && attempts < count * 8) {
            attempts += 1;
            const x = Math.round(minX + rng() * (maxX - minX));
            const y = Math.round(minY + rng() * (maxY - minY));
            if (isBlockedWorldSpawn(x, y)) continue;
            let overlap = false;
            for (let i = 0; i < placedList.length; i += 1) {
                if (Math.hypot(x - placedList[i].x, y - placedList[i].y) < 165) {
                    overlap = true;
                    break;
                }
            }
            if (overlap) continue;
            const node = {
                id: `wn_${idNum++}`,
                kind: spec.kind,
                category: spec.category,
                x,
                y,
                size: spec.size + Math.round((rng() - 0.5) * 6),
                hp: spec.hp,
                maxHp: spec.hp,
                dropItem: spec.dropItem,
                dropQty: spec.dropQty,
                seed: Math.round(rng() * 1000) / 10,
                depleted: false,
                respawnAt: 0,
                damagedBy: new Set(),
                lastHitByPlayer: new Map()
            };
            worldNodes.set(node.id, node);
            placedList.push(node);
            placed += 1;
        }
    }

    // Plains — Oak Trees, Stone Rocks, Copper Ore
    addRegion(42, -3800, 2200, -2800, 2800, { kind: 'Oak Tree', category: 'tree', size: 26, hp: 70, dropItem: 'Wood', dropQty: 3 });
    addRegion(20, -3500, 2000, -2400, 2400, { kind: 'Stone Rock', category: 'rock', size: 28, hp: 80, dropItem: 'Stone', dropQty: 3 });
    addRegion(26, -3400, 1800, -2000, 2000, { kind: 'Copper Ore', category: 'ore', size: 28, hp: 90, dropItem: 'Copper Ore', dropQty: 3 });

    // Desert — Desert Trees, Sandstone, Iron Ore & Coal
    addRegion(28, -17500, -4900, -3200, 3200, { kind: 'Desert Tree', category: 'tree', size: 24, hp: 85, dropItem: 'Wood', dropQty: 3 });
    addRegion(24, -17500, -4900, -3200, 3200, { kind: 'Sandstone Rock', category: 'rock', size: 30, hp: 100, dropItem: 'Stone', dropQty: 4 });
    addRegion(28, -17500, -5000, -3000, 3000, { kind: 'Iron Ore', category: 'ore', size: 30, hp: 140, dropItem: 'Iron Ore', dropQty: 3 });
    addRegion(20, -16500, -5000, -3000, 3000, { kind: 'Coal Ore', category: 'ore', size: 28, hp: 110, dropItem: 'Coal', dropQty: 3 });

    // Snow — Pine Trees, Frost Rocks, Frostium Ore
    addRegion(36, 3000, 16000, -3200, 3200, { kind: 'Pine Tree', category: 'tree', size: 27, hp: 110, dropItem: 'Wood', dropQty: 4 });
    addRegion(20, 3000, 16000, -3000, 3000, { kind: 'Frost Rock', category: 'rock', size: 30, hp: 130, dropItem: 'Stone', dropQty: 4 });
    addRegion(26, 3200, 16000, -3000, 3000, { kind: 'Frostium Ore', category: 'ore', size: 30, hp: 200, dropItem: 'Frostium Ore', dropQty: 3 });

    // Forest — Tall Elf Trees, Stone Rocks, Mythril Ore
    addRegion(44, -3800, 5000, -18500, -9300, { kind: 'Elf Tree', category: 'tree', size: 30, hp: 130, dropItem: 'Wood', dropQty: 5 });
    addRegion(18, -3500, 4500, -18500, -9500, { kind: 'Stone Rock', category: 'rock', size: 30, hp: 150, dropItem: 'Stone', dropQty: 4 });
    addRegion(24, -3500, 4500, -18500, -9500, { kind: 'Mythril Ore', category: 'ore', size: 30, hp: 260, dropItem: 'Mythril Ore', dropQty: 3 });

    // Molten — Charred Trees, Obsidian Rocks, Magma Ore
    addRegion(24, -3600, 4600, 9400, 17000, { kind: 'Charred Tree', category: 'tree', size: 27, hp: 150, dropItem: 'Wood', dropQty: 4 });
    addRegion(22, -3600, 4600, 9400, 17000, { kind: 'Obsidian Rock', category: 'rock', size: 32, hp: 220, dropItem: 'Stone', dropQty: 5 });
    addRegion(26, -3600, 4600, 9400, 17000, { kind: 'Magma Ore', category: 'ore', size: 32, hp: 320, dropItem: 'Magma Ore', dropQty: 3 });
}

function serializeNode(n) {
    return {
        id: n.id,
        kind: n.kind,
        category: n.category,
        x: n.x,
        y: n.y,
        size: n.size,
        hp: Math.round(n.hp),
        maxHp: n.maxHp,
        dropItem: n.dropItem,
        dropQty: n.dropQty,
        seed: n.seed,
        depleted: n.depleted
    };
}

function getNearbySerializedNodes(px, py) {
    const list = [];
    for (const n of worldNodes.values()) {
        if (n.depleted) continue;
        if (Math.hypot(n.x - px, n.y - py) <= 2800) {
            list.push(serializeNode(n));
        }
    }
    return list;
}

generateServerWorldNodes();

let nextNpcId = 1;
let nextMessageId = 1;
let serverTick = 0;

function rand(min, max) {
    return min + Math.random() * (max - min);
}

function dist(x1, y1, x2, y2) {
    return Math.hypot(x1 - x2, y1 - y2);
}

function getNpcMapForScene(sceneName) {
    if (sceneName === 'adventure') return overworldNpcs;
    if (dungeons[sceneName]) return dungeons[sceneName].npcs;
    return null;
}

function createNpc(sceneName, x, y, type, team = 'enemy', extra = {}) {
    const def = NPC_DEFS[type];
    if (!def) return null;

    const id = `n_${nextNpcId++}`;
    const npc = {
        id,
        scene: sceneName,
        x,
        y,
        spawnX: x,
        spawnY: y,
        spawnRoom: extra.spawnRoom !== undefined ? extra.spawnRoom : -1,
        aX: 0,
        aY: 0,
        vx: 0,
        vy: 0,
        type,
        team,
        ownerId: extra.ownerId || null,
        hp: def.hp,
        maxHp: def.hp,
        dmgWay: def.dmgWay,
        dmg: def.dmg,
        size: def.size,
        reload: def.reload,
        lastAttack: Math.floor(Math.random() * 20),
        daggerR: 100,
        spd: def.spd,
        range: def.range,
        atkRange: def.atkRange,
        exp: team === 'enemy' ? def.exp : 0,
        gems: team === 'enemy' ? def.gems : 0,
        weight: def.weight,
        knockBack: def.knockBack,
        blockChance: def.blockChance,
        accuracy: def.accuracy || 0.05,
        jumpCool: def.jumpCool ? Math.floor(rand(20, def.jumpCool)) : 0,
        jumpReset: def.jumpReset || 160,
        r: 0,
        rChange: rand(-0.5, 0.5),
        closestX: x,
        closestY: y,
        effects: [],
        damagedBy: new Set(),
        ttl: team === 'ally' ? 50 * 90 : null // Summoned allied slimes last 90s
    };

    const map = getNpcMapForScene(sceneName);
    if (map) map.set(id, npc);
    return npc;
}

function serializeNpc(n) {
    return {
        id: n.id,
        type: n.type,
        team: n.team,
        x: Math.round(n.x * 10) / 10,
        y: Math.round(n.y * 10) / 10,
        aX: Math.round(n.aX * 100) / 100,
        aY: Math.round(n.aY * 100) / 100,
        vx: Math.round((n.vx || 0) * 100) / 100,
        vy: Math.round((n.vy || 0) * 100) / 100,
        r: Math.round(n.r * 1000) / 1000,
        rChange: Math.round(n.rChange * 1000) / 1000,
        hp: Math.round(n.hp * 10) / 10,
        maxHp: n.maxHp,
        spawnRoom: n.spawnRoom
    };
}

// Tick-rate-invariant continuous-time exponential damping (100 Hz canonical ref units).
// Identical formula runs on every client so knockback trajectories match to sub-pixel precision.
function stepVelocityAnalytical(ent, stepUnits) {
    if (stepUnits <= 0) return;
    const w = ent.weight !== undefined ? ent.weight : 0.95;
    if (Math.abs(ent.aX) < 0.001 && Math.abs(ent.aY) < 0.001) {
        ent.aX = 0;
        ent.aY = 0;
        return;
    }
    if (w <= 0.001) {
        ent.aX = 0;
        ent.aY = 0;
        return;
    }
    if (w >= 0.9999) {
        ent.x += ent.aX * stepUnits;
        ent.y += ent.aY * stepUnits;
        return;
    }
    const damp = Math.pow(w, stepUnits);
    const factor = (1 - damp) / (-Math.log(w));
    ent.x += ent.aX * factor;
    ent.y += ent.aY * factor;
    ent.aX *= damp;
    ent.aY *= damp;
}

function getAllPlayersList() {
    return Array.from(players.values());
}

function getNearbySerializedNpcs(sceneName, px, py) {
    const map = getNpcMapForScene(sceneName);
    if (!map) return [];
    const list = [];
    const isDungeon = sceneName !== 'adventure';
    for (const n of map.values()) {
        if (isDungeon || dist(n.x, n.y, px, py) <= 2600) {
            list.push(serializeNpc(n));
        }
    }
    return list;
}

function broadcastToScene(sceneName, packet, excludeId = null) {
    for (const [cid, p] of players.entries()) {
        if (cid === excludeId) continue;
        if (p.scene !== sceneName) continue;
        const client = server.get_client(cid);
        if (client) client.send_packet(packet);
    }
}

function maintainOverworldSpawns() {
    const counts = {};
    for (const n of overworldNpcs.values()) {
        if (n.team !== 'enemy') continue;
        counts[n.type] = (counts[n.type] || 0) + 1;
    }

    let maxPlayerUpgrades = 1;
    for (const p of players.values()) {
        if (p.upgrades > maxPlayerUpgrades) maxPlayerUpgrades = p.upgrades;
    }

    for (let i = 0; i < OVERWORLD_SPAWNS.length; i += 1) {
        const cfg = OVERWORLD_SPAWNS[i];
        if (cfg.boss && serverTick % 120 !== 0) continue;
        if (maxPlayerUpgrades < cfg.minUpgrades) continue;
        const current = counts[cfg.type] || 0;
        for (let k = current; k < cfg.cap; k += 1) {
            createNpc('adventure', rand(cfg.minX, cfg.maxX), rand(cfg.minY, cfg.maxY), cfg.type, 'enemy');
        }
    }
}

function populateDungeon(dungeonName) {
    const d = dungeons[dungeonName];
    if (!d) return;
    d.npcs.clear();
    d.active = true;

    if (dungeonName === 'Desert Dungeon') {
        d.layout = DESERT_LAYOUTS[Math.floor(Math.random() * DESERT_LAYOUTS.length)];
        let sx = 0;
        let sy = 0;
        for (let i = 0; i < d.layout.length; i += 1) {
            if (d.layout[i] === 0) sy -= 800;
            else if (d.layout[i] === 1) sx -= 800;
            else if (d.layout[i] === 2) sx += 800;
            else if (d.layout[i] === 3) sy += 800;

            if (i === 0) {
                createNpc(dungeonName, sx + 50, sy + 50, 'Dungeon Goblin', 'enemy', { spawnRoom: i });
                createNpc(dungeonName, sx - 50, sy - 50, 'Dungeon Goblin', 'enemy', { spawnRoom: i });
            } else if (i === 1) {
                createNpc(dungeonName, sx + 50, sy - 50, 'Dungeon Goblin', 'enemy', { spawnRoom: i });
                createNpc(dungeonName, sx - 50, sy - 50, 'Dungeon Goblin', 'enemy', { spawnRoom: i });
                createNpc(dungeonName, sx, sy + 50, 'Dungeon Goblin', 'enemy', { spawnRoom: i });
            } else if (i === 2) {
                createNpc(dungeonName, sx + 50, sy + 50, 'Dungeon Goblin', 'enemy', { spawnRoom: i });
                createNpc(dungeonName, sx - 50, sy - 50, 'Dungeon Goblin', 'enemy', { spawnRoom: i });
                createNpc(dungeonName, sx - 50, sy + 50, 'Dungeon Goblin', 'enemy', { spawnRoom: i });
                createNpc(dungeonName, sx + 50, sy - 50, 'Dungeon Goblin', 'enemy', { spawnRoom: i });
            } else if (i === 3) {
                createNpc(dungeonName, sx + 50, sy - 50, 'Dungeon Goblin', 'enemy', { spawnRoom: i });
                createNpc(dungeonName, sx - 50, sy - 50, 'Dungeon Goblin', 'enemy', { spawnRoom: i });
                createNpc(dungeonName, sx, sy + 50, 'Dungeon Goblin', 'enemy', { spawnRoom: i });
            } else if (i === 4) {
                createNpc(dungeonName, sx + 50, sy + 50, 'Dungeon Goblin', 'enemy', { spawnRoom: i });
                createNpc(dungeonName, sx - 50, sy - 50, 'Dungeon Goblin', 'enemy', { spawnRoom: i });
                createNpc(dungeonName, sx - 50, sy + 50, 'Dungeon Goblin', 'enemy', { spawnRoom: i });
                createNpc(dungeonName, sx + 50, sy - 50, 'Dungeon Goblin', 'enemy', { spawnRoom: i });
            } else if (i === 5) {
                createNpc(dungeonName, sx + 100, sy + 100, 'Dungeon Goblin', 'enemy', { spawnRoom: i });
                createNpc(dungeonName, sx - 100, sy - 100, 'Dungeon Goblin', 'enemy', { spawnRoom: i });
                createNpc(dungeonName, sx - 100, sy + 100, 'Dungeon Goblin', 'enemy', { spawnRoom: i });
                createNpc(dungeonName, sx + 50, sy - 50, 'Dungeon Goblin', 'enemy', { spawnRoom: i });
                createNpc(dungeonName, sx, sy, 'Dungeon Goblin Boss', 'enemy', { spawnRoom: i });
            }
        }
        return;
    }

    // Snow, Elf, and Molten Dungeons share the 3-chamber arena (-3400..480)
    const spec = {
        'Snow Dungeon': { melee: 'Dungeon Yeti', ranged: 'Dungeon Snowman', boss: 'Dungeon Yeti Boss' },
        'Elf Dungeon': { melee: 'Dungeon Elf Warrior', ranged: 'Dungeon Elf', boss: 'Dungeon Elf Boss' },
        'Molten Dungeon': { melee: 'Dungeon Molten Monster', ranged: 'Dungeon Molten Monster', boss: 'Dungeon Molten Boss' }
    }[dungeonName];

    if (!spec) return;

    // Hallway vanguard
    createNpc(dungeonName, -850, -30, spec.melee, 'enemy');
    createNpc(dungeonName, -950, 30, spec.melee, 'enemy');
    createNpc(dungeonName, -1350, 0, spec.ranged, 'enemy');
    createNpc(dungeonName, -1550, -30, spec.melee, 'enemy');
    createNpc(dungeonName, -1600, 30, spec.ranged, 'enemy');

    // Boss chamber
    createNpc(dungeonName, -2250, -250, spec.melee, 'enemy');
    createNpc(dungeonName, -2250, 250, spec.melee, 'enemy');
    createNpc(dungeonName, -2500, -350, spec.ranged, 'enemy');
    createNpc(dungeonName, -2500, 350, spec.ranged, 'enemy');
    createNpc(dungeonName, -2800, -200, spec.melee, 'enemy');
    createNpc(dungeonName, -2800, 200, spec.melee, 'enemy');
    createNpc(dungeonName, -2950, 0, spec.boss, 'enemy');
}

function cleanupEmptyDungeons() {
    for (const [dName, d] of Object.entries(dungeons)) {
        if (!d.active) continue;
        let hasPlayers = false;
        for (const p of players.values()) {
            if (p.scene === dName) {
                hasPlayers = true;
                break;
            }
        }
        if (!hasPlayers) {
            d.active = false;
            d.npcs.clear();
        }
    }
}

function collideNpcWithWalls(n, walls) {
    for (let i = 0; i < walls.length; i += 1) {
        const w = walls[i];
        const cx = Math.max(w.x, Math.min(n.x, w.x + w.w));
        const cy = Math.max(w.y, Math.min(n.y, w.y + w.h));
        const dx = n.x - cx;
        const dy = n.y - cy;
        const d2 = dx * dx + dy * dy;
        if (d2 < n.size * n.size) {
            if (d2 > 0.0001) {
                const d = Math.sqrt(d2);
                const nx = dx / d;
                const ny = dy / d;
                const push = n.size - d;
                n.x += nx * push;
                n.y += ny * push;
                const dot = n.aX * nx + n.aY * ny;
                if (dot < 0) {
                    n.aX -= dot * nx;
                    n.aY -= dot * ny;
                }
            } else {
                const leftPen = (n.x - w.x) + n.size;
                const rightPen = (w.x + w.w - n.x) + n.size;
                const topPen = (n.y - w.y) + n.size;
                const botPen = (w.y + w.h - n.y) + n.size;
                const minP = Math.min(leftPen, rightPen, topPen, botPen);
                if (minP === leftPen) { n.x = w.x - n.size; if (n.aX > 0) n.aX = 0; }
                else if (minP === rightPen) { n.x = w.x + w.w + n.size; if (n.aX < 0) n.aX = 0; }
                else if (minP === topPen) { n.y = w.y - n.size; if (n.aY > 0) n.aY = 0; }
                else { n.y = w.y + w.h + n.size; if (n.aY < 0) n.aY = 0; }
            }
        }
    }
}

function handleNpcDeath(n, killerId) {
    const map = getNpcMapForScene(n.scene);
    if (!map || !map.has(n.id)) return;
    map.delete(n.id);

    const participants = Array.from(n.damagedBy);
    if (killerId && !participants.includes(killerId)) {
        participants.push(killerId);
    }

    broadcastToScene(n.scene, {
        type: 'enemy_died',
        id: n.id,
        scene: n.scene,
        npcType: n.type,
        team: n.team,
        gems: n.gems,
        exp: n.exp,
        killerId: killerId || null,
        participants
    });

    // Check if a dungeon was just cleared
    if (n.scene !== 'adventure' && dungeons[n.scene] && n.team === 'enemy') {
        let remainingEnemies = 0;
        for (const other of map.values()) {
            if (other.team === 'enemy') remainingEnemies += 1;
        }
        if (remainingEnemies === 0) {
            const reward = DUNGEON_REWARDS[n.scene];
            const dName = n.scene;
            dungeons[dName].active = false;
            dungeons[dName].npcs.clear();
            broadcastToScene(dName, {
                type: 'dungeon_cleared',
                dungeon: dName,
                gems: reward.gems,
                exp: reward.exp,
                exitX: reward.exitX,
                exitY: reward.exitY
            });
            for (const p of players.values()) {
                if (p.scene === dName) {
                    p.scene = 'adventure';
                    p.x = reward.exitX;
                    p.y = reward.exitY;
                }
            }
        }
    }
}

function stepSceneNpcs(sceneName, npcMap, scenePlayers, stepUnits) {
    if (scenePlayers.length === 0 || npcMap.size === 0) return;
    const su = stepUnits || SIM_SCALE;

    const list = Array.from(npcMap.values());
    const walls = sceneName === 'adventure'
        ? BASE_WALLS
        : (sceneName === 'Desert Dungeon' ? [] : CORRIDOR_DUNGEON_WALLS);

    for (let i = 0; i < list.length; i += 1) {
        const n = list[i];
        if (!npcMap.has(n.id)) continue;

        if (n.ttl !== null) {
            n.ttl -= 1;
            if (n.ttl <= 0) {
                npcMap.delete(n.id);
                broadcastToScene(sceneName, {
                    type: 'enemy_died',
                    id: n.id,
                    scene: sceneName,
                    npcType: n.type,
                    team: n.team,
                    gems: 0,
                    exp: 0,
                    killerId: null,
                    participants: []
                });
                continue;
            }
        }

        // Apply status effects (fire, decay, lightningS)
        for (let eIdx = n.effects.length - 1; eIdx >= 0; eIdx -= 1) {
            const eff = n.effects[eIdx];
            n.hp -= (eff.dps || 0) * su;
            eff.ticks -= su;
            if (eff.ticks <= 0) n.effects.splice(eIdx, 1);
        }
        if (n.hp <= 0) {
            handleNpcDeath(n, n.lastEffectAttacker || null);
            continue;
        }

        // Only simulate active AI if a player in this scene is within 2400px
        let nearestPlayer = null;
        let nearestPlayerDist = Infinity;
        for (let pIdx = 0; pIdx < scenePlayers.length; pIdx += 1) {
            const p = scenePlayers[pIdx];
            if (p.hp <= 0) continue;
            const d = dist(n.x, n.y, p.x, p.y);
            if (d < nearestPlayerDist) {
                nearestPlayerDist = d;
                nearestPlayer = p;
            }
        }

        if (sceneName === 'adventure' && nearestPlayerDist > 2400) {
            n.vx = 0;
            n.vy = 0;
            continue;
        }

        // Exact continuous-time velocity & exponential damping (100% identical to client)
        stepVelocityAnalytical(n, su);
        n.vx = 0;
        n.vy = 0;

        // Find target (nearest player or opposing team NPC within range)
        let target = null;
        let targetDist = n.range;
        if (n.team === 'enemy' && nearestPlayer && nearestPlayerDist < targetDist) {
            target = { x: nearestPlayer.x, y: nearestPlayer.y, size: 20, isPlayer: true };
            targetDist = nearestPlayerDist;
        }
        for (let j = 0; j < list.length; j += 1) {
            const other = list[j];
            if (other === n || other.team === n.team || other.hp <= 0 || !npcMap.has(other.id)) continue;
            const d = dist(n.x, n.y, other.x, other.y);
            if (d < targetDist) {
                target = { x: other.x, y: other.y, size: other.size, npcRef: other };
                targetDist = d;
            }
        }

        if (Math.random() < 0.004) {
            n.rChange = rand(-0.5, 0.5);
        }

        if (target) {
            n.r = Math.atan2(target.y - n.y, target.x - n.x);
            if (serverTick % 45 === 0) {
                n.closestX = target.x + rand(-n.size - target.size - 60, n.size + target.size + 60);
                n.closestY = target.y + rand(-n.size - target.size - 60, n.size + target.size + 60);
            } else if (targetDist < n.range * 0.5) {
                n.closestX = target.x;
                n.closestY = target.y;
            }

            // Ranged NPC attacks broadcast real projectiles to everyone in the scene
            if (n.dmgWay === 'shoot' && n.lastAttack <= 0) {
                const shootR = Math.atan2(target.y - n.y, target.x - n.x) + rand(-n.accuracy, n.accuracy);
                broadcastToScene(sceneName, {
                    type: 'enemy_projectile',
                    scene: sceneName,
                    x: Math.round(n.x * 10) / 10,
                    y: Math.round(n.y * 10) / 10,
                    r: Math.round(shootR * 1000) / 1000,
                    projType: n.dmg,
                    team: n.team
                });
                n.lastAttack = n.reload;
            }

            // Boss special attacks (exact original Dungeon Yeti Boss & Dungeon Elf Boss)
            if (n.type === 'Dungeon Yeti Boss') {
                const cycle = (serverTick * 2) % 2880;
                if (cycle <= 360 && serverTick % 5 === 0) {
                    broadcastToScene(sceneName, {
                        type: 'enemy_projectile',
                        scene: sceneName,
                        x: Math.round(n.x * 10) / 10,
                        y: Math.round(n.y * 10) / 10,
                        r: Math.round((cycle * (Math.PI / 180)) * 1000) / 1000,
                        projType: 'snowball2',
                        team: 'enemy'
                    });
                } else if (cycle > 1440 && cycle < 1540 && serverTick % 3 === 0) {
                    const shootR = Math.atan2(target.y - n.y, target.x - n.x);
                    broadcastToScene(sceneName, {
                        type: 'enemy_projectile',
                        scene: sceneName,
                        x: Math.round(n.x * 10) / 10,
                        y: Math.round(n.y * 10) / 10,
                        r: Math.round(shootR * 1000) / 1000,
                        projType: 'snowball',
                        team: 'enemy'
                    });
                }
            } else if (n.type === 'Dungeon Elf Boss') {
                n.daggerR -= SIM_SCALE;
                if (n.daggerR <= 0) {
                    const shootR = Math.atan2(target.y - n.y, target.x - n.x) + rand(-0.1, 0.1);
                    broadcastToScene(sceneName, {
                        type: 'enemy_projectile',
                        scene: sceneName,
                        x: Math.round(n.x * 10) / 10,
                        y: Math.round(n.y * 10) / 10,
                        r: Math.round(shootR * 1000) / 1000,
                        projType: 'fireBall 1',
                        team: 'enemy'
                    });
                    n.daggerR = 100;
                }
            }

            // NPC-vs-NPC melee combat (allied slimes vs enemies)
            if (target.npcRef && n.dmgWay === 'hit' && n.lastAttack <= 0 && targetDist < n.atkRange) {
                const other = target.npcRef;
                other.hp -= n.dmg;
                const ang = Math.atan2(n.y - other.y, n.x - other.x);
                other.aX = -Math.cos(ang) * n.knockBack;
                other.aY = -Math.sin(ang) * n.knockBack;
                n.lastAttack = n.reload;
                if (n.ownerId) other.damagedBy.add(n.ownerId);
                if (other.hp <= 0) {
                    handleNpcDeath(other, n.ownerId);
                }
            }

            // Movement: Slime jump vs continuous chase
            if (SLIME_TYPES.has(n.type)) {
                n.jumpCool -= su;
                if (n.jumpCool <= 0) {
                    if (n.closestX < n.x || Math.random() < 0.1) n.aX -= n.spd + rand(-0.1, 0.1);
                    else if (n.closestX > n.x || Math.random() < 0.1) n.aX += n.spd + rand(-0.1, 0.1);
                    if (n.closestY < n.y || Math.random() < 0.1) n.aY -= n.spd + rand(-0.1, 0.1);
                    else if (n.closestY > n.y || Math.random() < 0.1) n.aY += n.spd + rand(-0.1, 0.1);
                    n.jumpCool = n.jumpReset + rand(-10, 10);
                }
            } else {
                n.vx = Math.cos(n.r + n.rChange) * n.spd;
                n.vy = Math.sin(n.r + n.rChange) * n.spd;
                n.x += n.vx * su;
                n.y += n.vy * su;
            }
        } else if (SLIME_TYPES.has(n.type)) {
            n.jumpCool -= su;
            if (n.jumpCool <= 0) {
                n.aX += rand(-n.spd * 0.4, n.spd * 0.4);
                n.aY += rand(-n.spd * 0.4, n.spd * 0.4);
                n.jumpCool = n.jumpReset + rand(-10, 10);
            }
        }

        n.lastAttack -= su;
        if (walls.length > 0) collideNpcWithWalls(n, walls);
    }

    // Soft NPC-vs-NPC separation
    const alive = Array.from(npcMap.values());
    for (let i = 0; i < alive.length; i += 1) {
        const a = alive[i];
        for (let j = i + 1; j < alive.length; j += 1) {
            const b = alive[j];
            const minD = a.size + b.size;
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            if (Math.abs(dx) < minD && Math.abs(dy) < minD) {
                const d = Math.hypot(dx, dy);
                if (d < minD && d > 0.001) {
                    b.x += dx / 15;
                    b.y += dy / 15;
                    a.x -= dx / 15;
                    a.y -= dy / 15;
                }
            }
        }
    }
}

// 50 Hz simulation using exact wall-clock dt, 25 Hz spatial-filtered NPC sync per player
let lastSimTickTime = Date.now();
server.set_tick_rate(50, () => {
    serverTick += 1;
    const nowSim = Date.now();
    const dtSec = Math.min(0.05, Math.max(0.005, (nowSim - lastSimTickTime) / 1000));
    lastSimTickTime = nowSim;
    const stepUnits = dtSec * 100;

    if (players.size === 0) return;

    maintainOverworldSpawns();

    // Group players by scene
    const playersByScene = new Map();
    for (const p of players.values()) {
        const s = (p.scene === 'shop' || p.scene === 'enchant' || p.scene === 'swordShop' || p.scene === 'spellbook')
            ? 'adventure'
            : p.scene;
        if (!playersByScene.has(s)) playersByScene.set(s, []);
        playersByScene.get(s).push(p);
    }

    // Step overworld & any active dungeons
    stepSceneNpcs('adventure', overworldNpcs, playersByScene.get('adventure') || [], stepUnits);
    for (const [dName, d] of Object.entries(dungeons)) {
        if (d.active) {
            stepSceneNpcs(dName, d.npcs, playersByScene.get(dName) || [], stepUnits);
        }
    }

    // Respawn depleted trees/rocks/ores once per second
    if (serverTick % 50 === 0) {
        const now = Date.now();
        for (const n of worldNodes.values()) {
            if (n.depleted && n.respawnAt > 0 && now >= n.respawnAt) {
                n.depleted = false;
                n.hp = n.maxHp;
                n.respawnAt = 0;
                n.damagedBy.clear();
                const serialized = serializeNode(n);
                for (const [cid, p] of players.entries()) {
                    if (dungeons[p.scene]) continue;
                    if (Math.hypot(n.x - p.x, n.y - p.y) <= 2800) {
                        const c = server.get_client(cid);
                        if (c) c.send_packet({ type: 'node_respawned', node: serialized });
                    }
                }
            }
        }
    }

    // 25 Hz state sync (every 2 ticks) with per-client hitSeq acknowledgement
    if (serverTick % 2 === 0) {
        for (const [cid, p] of players.entries()) {
            const client = server.get_client(cid);
            if (!client) continue;
            const activeScene = dungeons[p.scene] ? p.scene : 'adventure';
            client.send_packet({
                type: 'npcs_state',
                scene: activeScene,
                ackHitSeq: p.lastHitSeq || 0,
                npcs: getNearbySerializedNpcs(activeScene, p.x, p.y)
            });
        }
    }
});

// =========================================================
// CLIENT LIFECYCLE & ZERO-LAG PACKET HANDLERS
// =========================================================

server.on_connect((client) => {
    const initialPlayer = {
        id: client.id,
        name: client.name,
        color: client.color,
        scene: 'adventure',
        x: 200,
        y: 0,
        r: 0,
        hp: 100,
        maxHp: 100,
        lvl: 1,
        upgrades: 1,
        armor: 'none',
        armorSlots: { helmet: null, chestplate: null, leggings: null },
        weapon: 'Iron Sword',
        attacking: true,
        invuln: false,
        swingDir: 1,
        lastHitSeq: 0,
        _lastNodeSyncX: 200,
        _lastNodeSyncY: 0
    };
    players.set(client.id, initialPlayer);
    maintainOverworldSpawns();

    client.send_packet({
        type: 'world_snapshot',
        selfId: client.id,
        selfName: client.name,
        players: getAllPlayersList(),
        npcs: getNearbySerializedNpcs('adventure', initialPlayer.x, initialPlayer.y),
        nodes: getNearbySerializedNodes(initialPlayer.x, initialPlayer.y)
    });

    client.broadcast({
        type: 'player_joined',
        player: initialPlayer
    });
});

server.on_disconnect((client) => {
    players.delete(client.id);
    cleanupEmptyDungeons();
    server.broadcast({
        type: 'player_left',
        id: client.id
    });
});

server.on_recieve((json, client, reply) => {
    // 1. Zero-lag player state relay
    if (json.type === 'player_state') {
        const p = players.get(client.id);
        if (!p) return;

        if (typeof json.scene === 'string') p.scene = json.scene;
        if (typeof json.x === 'number' && Number.isFinite(json.x)) p.x = json.x;
        if (typeof json.y === 'number' && Number.isFinite(json.y)) p.y = json.y;
        if (typeof json.r === 'number' && Number.isFinite(json.r)) p.r = json.r;
        if (typeof json.hp === 'number' && Number.isFinite(json.hp)) p.hp = json.hp;
        if (typeof json.maxHp === 'number' && Number.isFinite(json.maxHp)) p.maxHp = json.maxHp;
        if (typeof json.lvl === 'number' && Number.isFinite(json.lvl)) p.lvl = json.lvl;
        if (typeof json.upgrades === 'number' && Number.isFinite(json.upgrades)) p.upgrades = json.upgrades;
        if (typeof json.armor === 'string') p.armor = json.armor;
        if (json.armorSlots && typeof json.armorSlots === 'object') {
            p.armorSlots = {
                helmet: typeof json.armorSlots.helmet === 'string' ? json.armorSlots.helmet.slice(0, 32) : null,
                chestplate: typeof json.armorSlots.chestplate === 'string' ? json.armorSlots.chestplate.slice(0, 32) : null,
                leggings: typeof json.armorSlots.leggings === 'string' ? json.armorSlots.leggings.slice(0, 32) : null
            };
        }
        if (typeof json.weapon === 'string') p.weapon = json.weapon;
        if (typeof json.attacking === 'boolean') p.attacking = json.attacking;
        if (typeof json.invuln === 'boolean') p.invuln = json.invuln;
        if (json.swingDir === 1 || json.swingDir === -1) p.swingDir = json.swingDir;
        p.name = client.name;

        // Refresh nearby resource nodes whenever player explores a new region
        if (!dungeons[p.scene] && Math.hypot(p.x - (p._lastNodeSyncX || 0), p.y - (p._lastNodeSyncY || 0)) >= 650) {
            p._lastNodeSyncX = p.x;
            p._lastNodeSyncY = p.y;
            client.send_packet({
                type: 'nodes_state',
                nodes: getNearbySerializedNodes(p.x, p.y)
            });
        }

        client.broadcast({
            type: 'player_state',
            player: p
        });
        return;
    }

    // 2. Shared dungeon entry / exit
    if (json.type === 'enter_dungeon') {
        const p = players.get(client.id);
        const dName = json.dungeon;
        if (!p || !dungeons[dName]) return;

        if (!dungeons[dName].active || dungeons[dName].npcs.size === 0) {
            populateDungeon(dName);
        }
        p.scene = dName;
        p.x = 0;
        p.y = 0;

        client.send_packet({
            type: 'dungeon_state',
            dungeon: dName,
            layout: dungeons[dName].layout,
            npcs: getNearbySerializedNpcs(dName, 0, 0)
        });
        client.broadcast({ type: 'player_state', player: p });
        return;
    }

    if (json.type === 'leave_dungeon') {
        const p = players.get(client.id);
        if (!p) return;
        p.scene = 'adventure';
        if (typeof json.x === 'number' && Number.isFinite(json.x)) p.x = json.x;
        if (typeof json.y === 'number' && Number.isFinite(json.y)) p.y = json.y;
        cleanupEmptyDungeons();

        client.send_packet({
            type: 'npcs_state',
            scene: 'adventure',
            npcs: getNearbySerializedNpcs('adventure', p.x, p.y)
        });
        p._lastNodeSyncX = p.x;
        p._lastNodeSyncY = p.y;
        client.send_packet({
            type: 'nodes_state',
            nodes: getNearbySerializedNodes(p.x, p.y)
        });
        client.broadcast({ type: 'player_state', player: p });
        return;
    }

    // 2b. Zero-lag tree chopping & ore mining sync (with per-player node i-frames)
    if (json.type === 'hit_node') {
        const n = worldNodes.get(json.id);
        if (!n || n.depleted) return;

        const now = Date.now();
        const lastHit = n.lastHitByPlayer.get(client.id) || 0;
        if (now - lastHit < 160) return;

        const rawDmg = Number(json.dmg);
        if (!Number.isFinite(rawDmg) || rawDmg <= 0) return;
        // Cap single hit so no tool one-shots a full node
        const dmg = Math.min(Math.max(10, Math.round(n.maxHp * 0.45)), rawDmg);

        n.lastHitByPlayer.set(client.id, now);
        n.hp -= dmg;
        n.damagedBy.add(client.id);

        if (n.hp <= 0) {
            n.hp = 0;
            n.depleted = true;
            n.respawnAt = now + (n.category === 'ore' ? 40000 : 28000);
            const participants = Array.from(n.damagedBy);
            if (!participants.includes(client.id)) participants.push(client.id);
            n.damagedBy.clear();
            n.lastHitByPlayer.clear();

            broadcastToScene('adventure', {
                type: 'node_destroyed',
                id: n.id,
                x: n.x,
                y: n.y,
                kind: n.kind,
                dropItem: n.dropItem,
                dropQty: n.dropQty,
                killerId: client.id,
                participants
            });
        } else {
            broadcastToScene('adventure', {
                type: 'node_hit',
                id: n.id,
                hp: Math.round(n.hp),
                maxHp: n.maxHp,
                attackerId: client.id
            });
        }
        return;
    }

    // 3. Zero-lag enemy hit validation & immediate broadcast
    if (json.type === 'hit_enemy') {
        const attacker = players.get(client.id);
        const hitSeq = typeof json.hitSeq === 'number' && Number.isFinite(json.hitSeq) ? json.hitSeq : 0;
        if (attacker && hitSeq > (attacker.lastHitSeq || 0)) {
            attacker.lastHitSeq = hitSeq;
        }

        const sceneName = typeof json.scene === 'string' && dungeons[json.scene] ? json.scene : 'adventure';
        const map = getNpcMapForScene(sceneName);
        if (!map) return;
        const n = map.get(json.id);
        if (!n || n.hp <= 0 || n.team === 'ally') return;

        const dmg = Number(json.dmg);
        if (!Number.isFinite(dmg) || dmg <= 0) return;

        const kbX = Number.isFinite(Number(json.kbX)) ? Math.max(-60, Math.min(60, Number(json.kbX))) : 0;
        const kbY = Number.isFinite(Number(json.kbY)) ? Math.max(-60, Math.min(60, Number(json.kbY))) : 0;

        n.hp -= dmg;
        if (kbX !== 0 || kbY !== 0) {
            n.aX = kbX;
            n.aY = kbY;
        }
        n.damagedBy.add(client.id);

        if (Array.isArray(json.effects)) {
            for (let i = 0; i < json.effects.length && n.effects.length < 8; i += 1) {
                const eff = json.effects[i];
                if (Array.isArray(eff) && eff.length >= 3) {
                    n.effects.push({
                        kind: String(eff[0]),
                        ticks: Math.min(1000, Math.max(1, Number(eff[1]) || 20)),
                        dps: Math.min(100000, Math.max(0, Number(eff[2]) || 0))
                    });
                    n.lastEffectAttacker = client.id;
                }
            }
        }

        if (n.hp <= 0) {
            handleNpcDeath(n, client.id);
        } else {
            broadcastToScene(sceneName, {
                type: 'enemy_hit',
                id: n.id,
                scene: sceneName,
                hp: Math.round(n.hp * 10) / 10,
                maxHp: n.maxHp,
                x: Math.round(n.x * 10) / 10,
                y: Math.round(n.y * 10) / 10,
                kbX,
                kbY,
                hitSeq,
                attackerId: client.id
            });
        }
        return;
    }

    // 3b. Mage/Support path AoE heal pulse relay
    if (json.type === 'support_heal') {
        const p = players.get(client.id);
        if (!p) return;
        const sceneName = typeof json.scene === 'string' && dungeons[json.scene] ? json.scene : 'adventure';
        const pct = Math.min(0.6, Math.max(0.05, Number(json.pct) || 0.25));
        const radius = Math.min(450, Math.max(100, Number(json.radius) || 320));
        broadcastToScene(sceneName, {
            type: 'support_heal',
            casterId: client.id,
            casterName: client.name,
            scene: sceneName,
            x: p.x,
            y: p.y,
            radius,
            pct
        }, client.id);
        return;
    }

    // 4. Zero-lag projectile relay (supports single spells & Mana Burst)
    if (json.type === 'spawn_projectile') {
        const sceneName = typeof json.scene === 'string' ? json.scene : 'adventure';
        broadcastToScene(sceneName, {
            type: 'spawn_projectile',
            ownerId: client.id,
            scene: sceneName,
            x: Number(json.x) || 0,
            y: Number(json.y) || 0,
            r: Number(json.r) || 0,
            projType: String(json.projType || 'boltOrb 1'),
            burst: Boolean(json.burst)
        }, client.id);
        return;
    }

    // 5. Ring of Slimes synced allied summons
    if (json.type === 'summon_ally') {
        const sceneName = typeof json.scene === 'string' && dungeons[json.scene] ? json.scene : 'adventure';
        const map = getNpcMapForScene(sceneName);
        if (!map || !Array.isArray(json.summons)) return;

        let allyCount = 0;
        for (const n of map.values()) {
            if (n.team === 'ally') allyCount += 1;
        }

        for (let i = 0; i < json.summons.length && allyCount < 24; i += 1) {
            const s = json.summons[i];
            if (!s || !SLIME_TYPES.has(s.type)) continue;
            createNpc(sceneName, Number(s.x) || 0, Number(s.y) || 0, s.type, 'ally', { ownerId: client.id });
            allyCount += 1;
        }

        const p = players.get(client.id);
        const px = p ? p.x : 0;
        const py = p ? p.y : 0;
        broadcastToScene(sceneName, {
            type: 'npcs_state',
            scene: sceneName,
            npcs: getNearbySerializedNpcs(sceneName, px, py)
        });
        return;
    }

    // 6. Display name update (no lobby — optional quick rename)
    if (json.type === 'set_name') {
        const cleanName = typeof json.name === 'string' ? json.name.trim().slice(0, 20) : '';
        if (!cleanName) return;
        client.name = cleanName;
        const p = players.get(client.id);
        if (p) {
            p.name = cleanName;
            server.broadcast({ type: 'player_state', player: p });
        }
        return;
    }

    if (json.type === 'chat') {
        const text = typeof json.text === 'string' ? json.text.trim().slice(0, 500) : '';
        if (!text) return;
        server.broadcast({
            type: 'chat',
            id: `msg_${nextMessageId++}`,
            senderId: client.id,
            senderName: client.name,
            senderColor: client.color,
            text,
            timestamp: Date.now()
        });
        return;
    }

    if (json.type === 'ping_test') {
        client.send_packet({
            type: 'ping_test_reply',
            original: json,
            serverTime: Date.now()
        });
        return;
    }

    reply({
        type: 'packet_ack',
        received: json,
        serverTime: Date.now()
    });
});

if (require.main === module) {
    server.start();
}

module.exports = { server };
