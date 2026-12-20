const { GameServer } = require('./GameServer');
const { buildDungeonLayout, createBossAttackPattern } = require('../docs/dungeons');
const { WORLD_GROUP_SPAWNS, POI_WALLS } = require('../docs/pois');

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

const OVERWORLD_WALLS = BASE_WALLS.concat(POI_WALLS || []);

const NPC_DEFS = {
    // Tier 1: Plains
    'Guard':                  { hp: 450,     dmgWay: 'hit',   dmg: 28,             size: 16, reload: 28,  spd: 1.5,  range: 280, atkRange: 72,  exp: 0,      weight: 0.95, knockBack: 2,  gems: 0,     blockChance: 0,  aiStyle: 'strafe_melee', weapon: 'Long Sword' },
    'Slime Lv. 1':            { hp: 120,     dmgWay: 'hit',   dmg: 14,             size: 16, reload: 55,  spd: 4.6,  range: 220, atkRange: 48,  exp: 28,     weight: 0.95, jumpCool: 100, jumpReset: 160, knockBack: 3,  gems: 12,    blockChance: 0,  aiStyle: 'slime' },
    'Slime Lv. 2':            { hp: 380,     dmgWay: 'hit',   dmg: 34,             size: 24, reload: 35,  spd: 7.5,  range: 250, atkRange: 76,  exp: 55,     weight: 0.94, jumpCool: 85,  jumpReset: 150, knockBack: 5,  gems: 24,    blockChance: 1,  aiStyle: 'slime' },
    'Slime Lv. 3':            { hp: 950,     dmgWay: 'hit',   dmg: 75,             size: 24, reload: 30,  spd: 8.2,  range: 260, atkRange: 80,  exp: 110,    weight: 0.94, jumpCool: 80,  jumpReset: 145, knockBack: 6,  gems: 55,    blockChance: 2,  aiStyle: 'slime' },
    'Slime Lv. 4':            { hp: 6500,    dmgWay: 'hit',   dmg: 260,            size: 28, reload: 28,  spd: 8.6,  range: 280, atkRange: 96,  exp: 420,    weight: 0.94, jumpCool: 75,  jumpReset: 110, knockBack: 6,  gems: 190,   blockChance: 2,  aiStyle: 'slime' },
    'Slime Lv. 5':            { hp: 45000,   dmgWay: 'hit',   dmg: 1100,           size: 52, reload: 28,  spd: 10.2, range: 300, atkRange: 145, exp: 1600,   weight: 0.94, jumpCool: 90,  jumpReset: 155, knockBack: 8,  gems: 700,   blockChance: 3,  aiStyle: 'slime' },
    'Wolf':                   { hp: 280,     dmgWay: 'hit',   dmg: 26,             size: 17, reload: 42,  spd: 2.75, range: 260, atkRange: 48,  exp: 42,     weight: 0.94, knockBack: 4,  gems: 20,    blockChance: 3,  aiStyle: 'pack_hunter' },
    'Alpha Wolf':             { hp: 850,     dmgWay: 'hit',   dmg: 58,             size: 24, reload: 38,  spd: 2.95, range: 290, atkRange: 62,  exp: 130,    weight: 0.93, knockBack: 7,  gems: 65,    blockChance: 6,  aiStyle: 'pack_hunter' },
    'KingSlime Lv. 1':        { hp: 1000,    dmgWay: 'hit',   dmg: 65,             size: 36, reload: 45,  spd: 10.5, range: 300, atkRange: 96,  exp: 190,    weight: 0.93, jumpCool: 90,  jumpReset: 210, knockBack: 9,  gems: 120,   blockChance: 3,  aiStyle: 'slime' },

    // Tier 2: Desert, Camps & Desert Dungeon
    'Goblin':                 { hp: 1400,    dmgWay: 'hit',   dmg: 95,             size: 20, reload: 42,  spd: 2.1,  range: 280, atkRange: 84,  exp: 150,    weight: 0.96, knockBack: 5,  gems: 55,    blockChance: 8,  aiStyle: 'strafe_melee', weapon: 'Iron Sword' },
    'Goblin Archer':          { hp: 1200,    dmgWay: 'shoot', dmg: 'goblin arrow', size: 19, reload: 92,  spd: 1.9,  range: 340, atkRange: 300, exp: 165,    weight: 0.95, knockBack: 4,  gems: 62,    blockChance: 5,  accuracy: 0.08, aiStyle: 'archer' },
    'Goblin Shaman':          { hp: 1600,    dmgWay: 'shoot', dmg: 'shaman bolt',  size: 20, reload: 98,  spd: 1.65, range: 340, atkRange: 320, exp: 195,    weight: 0.95, knockBack: 4,  gems: 78,    blockChance: 6,  accuracy: 0.06, aiStyle: 'healer_caster', healAmt: 420, healCool: 260 },
    'Raider':                 { hp: 2800,    dmgWay: 'hit',   dmg: 165,            size: 22, reload: 44,  spd: 2.35, range: 300, atkRange: 96,  exp: 260,    weight: 0.95, knockBack: 7,  gems: 110,   blockChance: 12, aiStyle: 'strafe_melee', weapon: 'Steel Greatsword' },
    'Orc':                    { hp: 4500,    dmgWay: 'hit',   dmg: 235,            size: 25, reload: 50,  spd: 2.35, range: 300, atkRange: 102, exp: 360,    weight: 0.96, knockBack: 8,  gems: 155,   blockChance: 12, aiStyle: 'strafe_melee', weapon: 'Penatrator' },
    'Rock Person Lv. 1':      { hp: 8000,    dmgWay: 'hit',   dmg: 340,            size: 30, reload: 65,  spd: 1.7,  range: 310, atkRange: 88,  exp: 520,    weight: 0.92, knockBack: 10, gems: 220,   blockChance: 15, aiStyle: 'golem' },
    'GoblinBoss':             { hp: 18000,   dmgWay: 'hit',   dmg: 540,            size: 38, reload: 55,  spd: 2.5,  range: 360, atkRange: 112, exp: 1400,   weight: 0.94, knockBack: 11, gems: 650,   blockChance: 18, aiStyle: 'strafe_melee', weapon: 'Dagmor' },
    'Rock Giant Lv. 1':       { hp: 28000,   dmgWay: 'hit',   dmg: 760,            size: 54, reload: 85,  spd: 1.9,  range: 360, atkRange: 125, exp: 2100,   weight: 0.90, knockBack: 14, gems: 950,   blockChance: 22, aiStyle: 'golem' },
    'Dungeon Goblin':         { hp: 6500,    dmgWay: 'hit',   dmg: 320,            size: 20, reload: 42,  spd: 1.95, range: 360, atkRange: 84,  exp: 450,    weight: 0.96, knockBack: 6,  gems: 160,   blockChance: 10, aiStyle: 'strafe_melee', weapon: 'Iron Sword' },
    'Dungeon Goblin Archer':  { hp: 5800,    dmgWay: 'shoot', dmg: 'goblin arrow', size: 19, reload: 90,  spd: 1.9,  range: 420, atkRange: 300, exp: 460,    weight: 0.95, knockBack: 4,  gems: 170,   blockChance: 6,  accuracy: 0.07, aiStyle: 'archer' },
    'Dungeon Goblin Shaman':  { hp: 7200,    dmgWay: 'shoot', dmg: 'shaman bolt',  size: 20, reload: 96,  spd: 1.65, range: 420, atkRange: 320, exp: 520,    weight: 0.95, knockBack: 4,  gems: 200,   blockChance: 8,  accuracy: 0.06, aiStyle: 'healer_caster', healAmt: 1800, healCool: 260 },
    'Dungeon Raider':         { hp: 11500,   dmgWay: 'hit',   dmg: 440,            size: 22, reload: 44,  spd: 2.35, range: 380, atkRange: 96,  exp: 680,    weight: 0.95, knockBack: 7,  gems: 240,   blockChance: 12, aiStyle: 'strafe_melee', weapon: 'Steel Greatsword' },
    'Dungeon Orc':            { hp: 15000,   dmgWay: 'hit',   dmg: 520,            size: 25, reload: 50,  spd: 2.35, range: 380, atkRange: 102, exp: 820,    weight: 0.96, knockBack: 8,  gems: 290,   blockChance: 14, aiStyle: 'strafe_melee', weapon: 'Penatrator' },
    'Dungeon Goblin Boss':    { hp: 48000,   dmgWay: 'hit',   dmg: 880,            size: 46, reload: 52,  spd: 2.2,  range: 520, atkRange: 105, exp: 4500,   weight: 0.94, knockBack: 12, gems: 2200,  blockChance: 20, aiStyle: 'boss' },

    // Tier 3: Snow & Snow Cavern
    'ghost':                  { hp: 52000,   dmgWay: 'hit',   dmg: 1100,           size: 24, reload: 32,  spd: 2.9,  range: 320, atkRange: 56,  exp: 1800,   weight: 0.96, knockBack: 5,  gems: 650,   blockChance: 8,  aiStyle: 'pack_hunter' },
    'Frost Wolf':             { hp: 56000,   dmgWay: 'hit',   dmg: 1250,           size: 22, reload: 38,  spd: 3.1,  range: 320, atkRange: 58,  exp: 2000,   weight: 0.93, knockBack: 7,  gems: 720,   blockChance: 6,  aiStyle: 'pack_hunter' },
    'Snowman':                { hp: 62000,   dmgWay: 'shoot', dmg: 'snowball',     size: 22, reload: 82,  spd: 1.4,  range: 380, atkRange: 280, exp: 2200,   weight: 0.95, knockBack: 7,  gems: 800,   blockChance: 5,  accuracy: 0.09, aiStyle: 'archer' },
    'Frost Mage':             { hp: 70000,   dmgWay: 'shoot', dmg: 'frost bolt',   size: 23, reload: 94,  spd: 1.7,  range: 380, atkRange: 340, exp: 2600,   weight: 0.94, knockBack: 6,  gems: 960,   blockChance: 8,  accuracy: 0.06, aiStyle: 'healer_caster', healAmt: 16000, healCool: 260 },
    'Yeti':                   { hp: 95000,   dmgWay: 'hit',   dmg: 1850,           size: 32, reload: 65,  spd: 1.8,  range: 330, atkRange: 78,  exp: 3200,   weight: 0.94, knockBack: 9,  gems: 1150,  blockChance: 12, aiStyle: 'yeti_smash' },
    'Dungeon Snowman':        { hp: 78000,   dmgWay: 'shoot', dmg: 'snowball2',    size: 24, reload: 74,  spd: 1.4,  range: 480, atkRange: 280, exp: 2800,   weight: 0.95, knockBack: 8,  gems: 1050,  blockChance: 8,  accuracy: 0.08, aiStyle: 'archer' },
    'Dungeon Yeti':           { hp: 115000,  dmgWay: 'hit',   dmg: 2100,           size: 36, reload: 62,  spd: 1.9,  range: 460, atkRange: 84,  exp: 3800,   weight: 0.94, knockBack: 10, gems: 1400,  blockChance: 14, aiStyle: 'yeti_smash' },
    'Dungeon Yeti Boss':      { hp: 195000,  dmgWay: 'hit',   dmg: 3200,           size: 62, reload: 65,  spd: 2.2,  range: 600, atkRange: 135, exp: 14000,  weight: 0.90, knockBack: 15, gems: 6500,  blockChance: 20, aiStyle: 'boss' },

    // Tier 4: Elf Forest & Heart of the Tree
    'Forest Beetle':          { hp: 210000,  dmgWay: 'hit',   dmg: 3600,           size: 19, reload: 40,  spd: 2.9,  range: 310, atkRange: 52,  exp: 5200,   weight: 0.94, knockBack: 6,  gems: 1800,  blockChance: 8,  aiStyle: 'pack_hunter' },
    'Treant':                 { hp: 340000,  dmgWay: 'hit',   dmg: 5200,           size: 38, reload: 72,  spd: 1.65, range: 320, atkRange: 105, exp: 7800,   weight: 0.90, knockBack: 12, gems: 2700,  blockChance: 16, aiStyle: 'golem' },
    'Forest Druid':           { hp: 260000,  dmgWay: 'shoot', dmg: 'spirit orb',   size: 24, reload: 88,  spd: 1.9,  range: 380, atkRange: 360, exp: 6800,   weight: 0.93, knockBack: 8,  gems: 2400,  blockChance: 9,  accuracy: 0.05, aiStyle: 'healer_caster', healAmt: 65000, healCool: 250 },
    'Elf':                    { hp: 240000,  dmgWay: 'shoot', dmg: 'elf arrow',    size: 24, reload: 84,  spd: 2.0,  range: 390, atkRange: 340, exp: 6200,   weight: 0.93, knockBack: 8,  gems: 2200,  blockChance: 6,  accuracy: 0.05, aiStyle: 'archer' },
    'Elf Warrior':            { hp: 320000,  dmgWay: 'hit',   dmg: 5000,           size: 26, reload: 48,  spd: 2.3,  range: 350, atkRange: 108, exp: 7600,   weight: 0.93, knockBack: 10, gems: 2600,  blockChance: 14, aiStyle: 'strafe_melee', weapon: 'Mythril Katana' },
    'Elf Mystic':             { hp: 280000,  dmgWay: 'shoot', dmg: 'spirit orb',   size: 24, reload: 88,  spd: 1.95, range: 390, atkRange: 360, exp: 7000,   weight: 0.93, knockBack: 8,  gems: 2500,  blockChance: 9,  accuracy: 0.05, aiStyle: 'healer_caster', healAmt: 72000, healCool: 250 },
    'Dungeon Elf':            { hp: 290000,  dmgWay: 'shoot', dmg: 'elf arrow',    size: 26, reload: 84,  spd: 1.9,  range: 480, atkRange: 340, exp: 7200,   weight: 0.93, knockBack: 8,  gems: 2500,  blockChance: 8,  accuracy: 0.05, aiStyle: 'archer' },
    'Dungeon Elf Warrior':    { hp: 390000,  dmgWay: 'hit',   dmg: 5800,           size: 28, reload: 48,  spd: 2.3,  range: 460, atkRange: 112, exp: 9000,   weight: 0.93, knockBack: 11, gems: 3100,  blockChance: 15, aiStyle: 'strafe_melee', weapon: 'Mythril Katana' },
    'Dungeon Elf Boss':       { hp: 750000,  dmgWay: 'hit',   dmg: 8800,           size: 60, reload: 58,  spd: 2.3,  range: 600, atkRange: 140, exp: 42000,  weight: 0.86, knockBack: 14, gems: 18000, blockChance: 22, aiStyle: 'boss' },

    // Tier 5: Molten Lands & Volcanic Caldera
    'Molten Monster':         { hp: 950000,  dmgWay: 'hit',   dmg: 13500,          size: 38, reload: 64,  spd: 2.4,  range: 360, atkRange: 104, exp: 20000,  weight: 0.88, knockBack: 10, gems: 7200,  blockChance: 22, aiStyle: 'yeti_smash' },
    'Dungeon Molten Monster': { hp: 1250000, dmgWay: 'hit',   dmg: 16500,          size: 40, reload: 62,  spd: 2.4,  range: 460, atkRange: 112, exp: 26000,  weight: 0.88, knockBack: 11, gems: 9500,  blockChance: 24, aiStyle: 'yeti_smash' },
    'Dungeon Molten Boss':    { hp: 2800000, dmgWay: 'hit',   dmg: 26000,          size: 64, reload: 68,  spd: 2.4,  range: 650, atkRange: 148, exp: 120000, weight: 0.86, knockBack: 16, gems: 52000, blockChance: 26, aiStyle: 'boss' },
    'Soldier':                { hp: 800,     dmgWay: 'shoot', dmg: 'arrow',        size: 22, reload: 70,  spd: 2.0,  range: 320, atkRange: 260, exp: 0,      weight: 0.95, knockBack: 5,  gems: 0,     blockChance: 15, aiStyle: 'archer' }
};

const SLIME_TYPES = new Set([
    'Slime Lv. 1', 'Slime Lv. 2', 'Slime Lv. 3', 'Slime Lv. 4', 'Slime Lv. 5', 'KingSlime Lv. 1'
]);

const DUNGEON_REWARDS = {
    'Desert Dungeon': { gems: 4000,   exp: 5000,   exitX: -18550, exitY: 0 },
    'Snow Dungeon':   { gems: 18000,  exp: 22000,  exitX: 16550,  exitY: 0 },
    'Elf Dungeon':    { gems: 65000,  exp: 75000,  exitX: 0,      exitY: -19550 },
    'Molten Dungeon': { gems: 180000, exp: 220000, exitX: 0,      exitY: 17550 }
};

const RESPAWN_COOLDOWN_MS = 24000;

const OVERWORLD_SPAWNS = [
    { id: 'ow_slimes',        type: 'Slime Lv. 1',       cap: 8,  minX: -2200,  maxX: -800,   minY: -800,   maxY: 800,    minUpgrades: 0 },
    { id: 'ow_goblins',       type: 'Goblin',            cap: 9,  minX: -7800,  maxX: -5600,  minY: -1200,  maxY: 1200,   minUpgrades: 0 },
    { id: 'ow_orcs',          type: 'Orc',               cap: 6,  minX: -11800, maxX: -8400,  minY: -900,   maxY: 900,    minUpgrades: 0 },
    { id: 'ow_rock_people',   type: 'Rock Person Lv. 1', cap: 3,  minX: -16500, maxX: -11500, minY: -1600,  maxY: 1600,   minUpgrades: 0 },
    { id: 'ow_ghosts',        type: 'ghost',             cap: 5,  minX: 3400,   maxX: 9600,   minY: -1500,  maxY: 1500,   minUpgrades: 0 },
    { id: 'ow_yetis',         type: 'Yeti',              cap: 5,  minX: 4200,   maxX: 15600,  minY: -1600,  maxY: 1600,   minUpgrades: 0 },
    { id: 'ow_snowmen',       type: 'Snowman',           cap: 7,  minX: 3600,   maxX: 15600,  minY: -1600,  maxY: 1600,   minUpgrades: 0 },
    { id: 'ow_forest_beetle', type: 'Forest Beetle',     cap: 6,  minX: -3200,  maxX: 3600,   minY: -13000, maxY: -9600,  minUpgrades: 0 },
    { id: 'ow_treants',       type: 'Treant',            cap: 4,  minX: -3000,  maxX: 3800,   minY: -16500, maxY: -11500, minUpgrades: 0 },
    { id: 'ow_forest_druids', type: 'Forest Druid',      cap: 4,  minX: -2600,  maxX: 3400,   minY: -17500, maxY: -12000, minUpgrades: 0 },
    { id: 'ow_elves',         type: 'Elf',               cap: 6,  minX: -2600,  maxX: 2800,   minY: -14500, maxY: -10200, minUpgrades: 0 },
    { id: 'ow_elf_warriors',  type: 'Elf Warrior',       cap: 6,  minX: -2600,  maxX: 2800,   minY: -18000, maxY: -13500, minUpgrades: 0 },
    { id: 'ow_molten',        type: 'Molten Monster',    cap: 14, minX: -2400,  maxX: 2400,   minY: 10000,  maxY: 15800,  minUpgrades: 0 },
    { id: 'ow_king_slime',    type: 'KingSlime Lv. 1',   cap: 2,  minX: -1800,  maxX: -1100,  minY: -600,   maxY: 600,    minUpgrades: 5,  boss: true },
    { id: 'ow_goblin_boss',   type: 'GoblinBoss',        cap: 2,  minX: -10500, maxX: -9400,  minY: -300,   maxY: 300,    minUpgrades: 10, boss: true },
    { id: 'ow_rock_giant',    type: 'Rock Giant Lv. 1',  cap: 2,  minX: -14200, maxX: -11800, minY: -400,   maxY: 400,    minUpgrades: 15, boss: true }
];

// =========================================================
// SHARED WORLD STATE (SINGLE SERVER — NO LOBBIES)
// =========================================================

const players = new Map();        // clientId -> player snapshot
const overworldNpcs = new Map();  // npcId -> npc state
const worldNodes = new Map();     // nodeId -> resource node (trees, rocks, ores)
const groupRespawnAt = new Map(); // groupId -> timestamp (ms)
const groupHadAlive = new Set();
const spawnCooldownAt = new Map();// spawnKey -> timestamp (ms)
const spawnHadAlive = new Set();
const dungeons = {
    'Desert Dungeon': { active: false, seed: 101, layoutObj: null, waveIndex: 0, bossRoomLocked: false, npcs: new Map() },
    'Snow Dungeon':   { active: false, seed: 202, layoutObj: null, waveIndex: 0, bossRoomLocked: false, npcs: new Map() },
    'Elf Dungeon':    { active: false, seed: 303, layoutObj: null, waveIndex: 0, bossRoomLocked: false, npcs: new Map() },
    'Molten Dungeon': { active: false, seed: 404, layoutObj: null, waveIndex: 0, bossRoomLocked: false, npcs: new Map() }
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
        const minSpacing = spec.spacing || 165;
        let attempts = 0;
        let placed = 0;
        while (placed < count && attempts < count * 8) {
            attempts += 1;
            const x = Math.round(minX + rng() * (maxX - minX));
            const y = Math.round(minY + rng() * (maxY - minY));
            if (isBlockedWorldSpawn(x, y)) continue;
            let overlap = false;
            for (let i = 0; i < placedList.length; i += 1) {
                if (Math.hypot(x - placedList[i].x, y - placedList[i].y) < minSpacing) {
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

    // Elf Forest — Dense Ancient Canopy of Tall Elf Trees, Stone Rocks, Mythril Ore
    addRegion(120, -4200, 6200, -19000, -9200, { kind: 'Elf Tree', category: 'tree', size: 31, hp: 130, dropItem: 'Wood', dropQty: 5, spacing: 130 });
    addRegion(45, -3000, 3600, -18200, -9600, { kind: 'Elf Tree', category: 'tree', size: 33, hp: 145, dropItem: 'Wood', dropQty: 5, spacing: 120 });
    addRegion(22, -3500, 4500, -18500, -9500, { kind: 'Stone Rock', category: 'rock', size: 30, hp: 150, dropItem: 'Stone', dropQty: 4 });
    addRegion(28, -3500, 4500, -18500, -9500, { kind: 'Mythril Ore', category: 'ore', size: 30, hp: 260, dropItem: 'Mythril Ore', dropQty: 3 });

    // Molten — Charred Trees, Obsidian Rocks, Magma Ore
    addRegion(24, -3600, 4600, 9400, 17000, { kind: 'Charred Tree', category: 'tree', size: 27, hp: 150, dropItem: 'Wood', dropQty: 4 });
    addRegion(22, -3600, 4600, 9400, 17000, { kind: 'Obsidian Rock', category: 'rock', size: 32, hp: 220, dropItem: 'Stone', dropQty: 5 });
    addRegion(26, -3600, 4600, 9400, 17000, { kind: 'Magma Ore', category: 'ore', size: 32, hp: 320, dropItem: 'Magma Ore', dropQty: 3 });
}

const generateWorldNodes = generateServerWorldNodes;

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

function isDungeonBossType(type) {
    return type === 'Dungeon Goblin Boss' ||
        type === 'Dungeon Yeti Boss' ||
        type === 'Dungeon Elf Boss' ||
        type === 'Dungeon Molten Boss';
}

function isInsideBossRoom(px, py, br, margin = 0) {
    if (!br) return true;
    return px >= br.x + margin &&
        px <= br.x + br.w - margin &&
        py >= br.y + margin &&
        py <= br.y + br.h - margin;
}

function getEffectiveAggroRange(baseRange, p) {
    const ad = (p && typeof p.aggroDelta === 'number' && Number.isFinite(p.aggroDelta)) ? p.aggroDelta : 0;
    if (Math.abs(ad) <= 2.5) {
        return Math.max(70, baseRange * (1 + ad));
    }
    return Math.max(70, baseRange + ad);
}

function getThreatPerceivedDist(d, p) {
    const ad = (p && typeof p.aggroDelta === 'number' && Number.isFinite(p.aggroDelta)) ? p.aggroDelta : 0;
    const norm = Math.abs(ad) <= 2.5 ? ad : (ad / 250);
    const mult = 1 + Math.max(-0.6, Math.min(1.5, norm));
    return d / Math.max(0.35, mult);
}

function createNpc(sceneName, x, y, type, team = 'enemy', extra = {}) {
    const def = NPC_DEFS[type];
    if (!def) return null;

    const id = `n_${nextNpcId++}`;
    const baseLeash = extra.leashRadius || 560;
    const npc = {
        id,
        scene: sceneName,
        x,
        y,
        spawnX: x,
        spawnY: y,
        spawnRoom: extra.spawnRoom !== undefined ? extra.spawnRoom : -1,
        spawnKey: extra.spawnKey || null,
        leashRadius: baseLeash,
        baseLeashRadius: baseLeash,
        leashing: false,
        provokedBy: null,
        provokedUntil: 0,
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
        aiStyle: def.aiStyle || 'bruiser',
        weapon: def.weapon || null,
        healAmt: def.healAmt || 0,
        healCoolMax: def.healCool || 250,
        healCool: Math.floor(Math.random() * 80),
        strafeDir: extra.strafeDir || (Math.random() < 0.5 ? -1 : 1),
        strafeTimer: 110 + Math.random() * 140,
        flankAngle: extra.flankAngle !== undefined ? extra.flankAngle : ((Math.random() - 0.5) * 1.4),
        pounceCool: 70 + Math.random() * 60,
        golemSlamCool: 140 + Math.random() * 90,
        golemPhase: Math.random() < 0.5 ? 0 : 1,
        smashCool: 150 + Math.random() * 90,
        swingOff: 0,
        swingTimer: 0,
        swingSide: 1,
        bowCharge: 0,
        groupId: extra.groupId || null,
        jumpCool: def.jumpCool ? Math.floor(rand(20, def.jumpCool)) : 0,
        jumpReset: def.jumpReset || 160,
        r: 0,
        rChange: rand(-0.5, 0.5),
        closestX: x,
        closestY: y,
        effects: [],
        damagedBy: new Set(),
        markedUntil: 0,
        markBonus: 0,
        actionLockUntil: 0,
        nextBossAttackAt: Date.now() + 1800,
        bossPatternIdx: 0,
        pendingDash: null,
        pendingVolley: null,
        ttl: team === 'ally' ? 50 * 90 : null // Summoned allied slimes last 90s
    };

    const map = getNpcMapForScene(sceneName);
    if (map) map.set(id, npc);
    return npc;
}

function serializeNpc(n) {
    const out = {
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
    if (n.swingOff && Math.abs(n.swingOff) > 0.02) out.sw = Math.round(n.swingOff * 100) / 100;
    if (n.bowCharge && n.bowCharge > 0.02) out.bc = Math.round(n.bowCharge * 100) / 100;
    if (n.markedUntil && n.markedUntil > Date.now()) {
        out.marked = true;
        out.markBonus = Math.round((n.markBonus || 0.25) * 100) / 100;
    }
    return out;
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

function pickSafeOverworldPoint(minX, maxX, minY, maxY) {
    for (let attempt = 0; attempt < 8; attempt += 1) {
        const x = rand(minX, maxX);
        const y = rand(minY, maxY);
        if (isBlockedWorldSpawn(x, y)) continue;
        let nearPlayer = false;
        for (const p of players.values()) {
            if (p.scene === 'adventure' && dist(x, y, p.x, p.y) < 300) {
                nearPlayer = true;
                break;
            }
        }
        if (!nearPlayer) return { x, y };
    }
    return { x: rand(minX, maxX), y: rand(minY, maxY) };
}

function maintainOverworldSpawns() {
    const now = Date.now();
    const spawnCounts = {};
    const groupCounts = {};
    for (const n of overworldNpcs.values()) {
        if (n.team !== 'enemy') continue;
        if (n.spawnKey) spawnCounts[n.spawnKey] = (spawnCounts[n.spawnKey] || 0) + 1;
        if (n.groupId) groupCounts[n.groupId] = (groupCounts[n.groupId] || 0) + 1;
    }

    let maxPlayerUpgrades = 1;
    for (const p of players.values()) {
        if (p.upgrades > maxPlayerUpgrades) maxPlayerUpgrades = p.upgrades;
    }

    for (let i = 0; i < OVERWORLD_SPAWNS.length; i += 1) {
        const cfg = OVERWORLD_SPAWNS[i];
        const key = cfg.id || cfg.type;
        if (cfg.boss && serverTick % 120 !== 0) continue;
        if (maxPlayerUpgrades < cfg.minUpgrades) continue;

        const current = spawnCounts[key] || 0;
        if (current > 0) {
            spawnHadAlive.add(key);
            // If partially depleted, wait until cooldown expires before topping up
            const cdUntil = spawnCooldownAt.get(key) || 0;
            if (current >= cfg.cap || now < cdUntil) continue;
        } else if (spawnHadAlive.has(key)) {
            // Spawn bucket just emptied — wait 24s before spawning a fresh wave
            if (!spawnCooldownAt.has(key)) {
                spawnCooldownAt.set(key, now + RESPAWN_COOLDOWN_MS);
                continue;
            }
            if (now < spawnCooldownAt.get(key)) continue;
        }

        spawnCooldownAt.delete(key);
        if (cfg.type === 'Goblin' && current === 0) {
            // Spaced roaming Goblin warbands instead of lonely singles!
            const warbands = Math.max(1, Math.floor(cfg.cap / 3));
            for (let wb = 0; wb < warbands; wb += 1) {
                const pt = pickSafeOverworldPoint(cfg.minX, cfg.maxX, cfg.minY, cfg.maxY);
                createNpc('adventure', pt.x, pt.y, 'Goblin', 'enemy', { spawnKey: key, strafeDir: 1 });
                createNpc('adventure', pt.x + rand(-95, 95), pt.y + rand(-95, 95), 'Goblin', 'enemy', { spawnKey: key, strafeDir: -1 });
                createNpc('adventure', pt.x + rand(-115, 115), pt.y + rand(-115, 115), 'Goblin Archer', 'enemy', { spawnKey: key });
            }
            spawnHadAlive.add(key);
            continue;
        }
        for (let k = current; k < cfg.cap; k += 1) {
            const pt = pickSafeOverworldPoint(cfg.minX, cfg.maxX, cfg.minY, cfg.maxY);
            const flank = ((k % 2 === 0 ? 1 : -1) * (0.45 + (k % 3) * 0.25));
            createNpc('adventure', pt.x, pt.y, cfg.type, 'enemy', {
                spawnKey: key,
                flankAngle: flank,
                strafeDir: k % 2 === 0 ? 1 : -1
            });
        }
        spawnHadAlive.add(key);
    }

    // Coordinated POI Camps & Wolf Packs (wait 24s after wipe before refilling cleanly!)
    if (Array.isArray(WORLD_GROUP_SPAWNS)) {
        for (let gi = 0; gi < WORLD_GROUP_SPAWNS.length; gi += 1) {
            const grp = WORLD_GROUP_SPAWNS[gi];
            const alive = groupCounts[grp.id] || 0;
            if (alive > 0) {
                groupHadAlive.add(grp.id);
                groupRespawnAt.delete(grp.id);
                continue;
            }
            if (groupHadAlive.has(grp.id)) {
                if (!groupRespawnAt.has(grp.id)) {
                    groupRespawnAt.set(grp.id, now + RESPAWN_COOLDOWN_MS);
                    continue;
                }
                if (now < groupRespawnAt.get(grp.id)) continue;
            }

            groupRespawnAt.delete(grp.id);
            for (let mi = 0; mi < grp.members.length; mi += 1) {
                const ang = (mi / grp.members.length) * Math.PI * 2 + rand(-0.3, 0.3);
                const rad = rand(45, grp.spread);
                const flank = ((mi % 2 === 0 ? 1 : -1) * (0.5 + (mi % 3) * 0.22));
                createNpc(
                    'adventure',
                    grp.x + Math.cos(ang) * rad,
                    grp.y + Math.sin(ang) * rad,
                    grp.members[mi],
                    'enemy',
                    {
                        groupId: grp.id,
                        flankAngle: flank,
                        strafeDir: mi % 2 === 0 ? 1 : -1
                    }
                );
            }
            groupHadAlive.add(grp.id);
        }
    }
}

function populateDungeon(dungeonName) {
    const d = dungeons[dungeonName];
    if (!d) return;
    d.npcs.clear();
    d.active = true;
    d.seed = Math.floor(Math.random() * 900000) + 1000;
    d.layoutObj = buildDungeonLayout(dungeonName, d.seed);
    d.waveIndex = 0;
    d.bossRoomLocked = false;

    const list = d.layoutObj.encounters || [];
    for (let i = 0; i < list.length; i += 1) {
        const enc = list[i];
        createNpc(dungeonName, enc.x, enc.y, enc.type, 'enemy', {
            spawnRoom: enc.roomIdx !== undefined ? enc.roomIdx : 0,
            flankAngle: ((i % 2 === 0 ? 1 : -1) * (0.45 + (i % 3) * 0.22)),
            strafeDir: i % 2 === 0 ? 1 : -1
        });
    }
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
            d.layoutObj = null;
            d.waveIndex = 0;
            d.bossRoomLocked = false;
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

    // Trigger 24s overworld respawn cooldowns when a group/spawn loses members or empties
    if (n.scene === 'adventure' && n.team === 'enemy') {
        const nowDeath = Date.now();
        if (n.spawnKey) {
            spawnHadAlive.add(n.spawnKey);
            spawnCooldownAt.set(n.spawnKey, nowDeath + RESPAWN_COOLDOWN_MS);
        }
        if (n.groupId) {
            groupHadAlive.add(n.groupId);
            let remainingInGroup = 0;
            for (const other of overworldNpcs.values()) {
                if (other.team === 'enemy' && other.groupId === n.groupId) {
                    remainingInGroup += 1;
                    break;
                }
            }
            if (remainingInGroup === 0) {
                groupRespawnAt.set(n.groupId, nowDeath + RESPAWN_COOLDOWN_MS);
            }
        }
    }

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

    // Check Snow Dungeon wave progression OR dungeon clear
    if (n.scene !== 'adventure' && dungeons[n.scene] && n.team === 'enemy') {
        let remainingEnemies = 0;
        for (const other of map.values()) {
            if (other.team === 'enemy') remainingEnemies += 1;
        }
        if (remainingEnemies === 0) {
            const dName = n.scene;
            const d = dungeons[dName];
            if (d.layoutObj && Array.isArray(d.layoutObj.waves) && d.waveIndex + 1 < d.layoutObj.waves.length) {
                d.waveIndex += 1;
                const nextWave = d.layoutObj.waves[d.waveIndex];
                for (let wi = 0; wi < nextWave.length; wi += 1) {
                    createNpc(dName, nextWave[wi].x, nextWave[wi].y, nextWave[wi].type, 'enemy');
                }
                broadcastToScene(dName, {
                    type: 'dungeon_wave',
                    dungeon: dName,
                    waveCurrent: d.waveIndex + 1,
                    waveTotal: d.layoutObj.waves.length,
                    npcs: getNearbySerializedNpcs(dName, 0, 0)
                });
                return;
            }

            const reward = DUNGEON_REWARDS[dName];
            d.active = false;
            d.npcs.clear();
            d.layoutObj = null;
            d.waveIndex = 0;
            d.bossRoomLocked = false;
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
    const dObj = sceneName !== 'adventure' ? dungeons[sceneName] : null;
    const baseWalls = sceneName === 'adventure'
        ? OVERWORLD_WALLS
        : ((dObj && dObj.layoutObj) ? dObj.layoutObj.walls : []);
    const walls = (dObj && dObj.bossRoomLocked && dObj.layoutObj && Array.isArray(dObj.layoutObj.bossDoorWalls))
        ? baseWalls.concat(dObj.layoutObj.bossDoorWalls)
        : baseWalls;
    const nowMs = Date.now();

    // Dungeon Boss Room Activation & Lock (Desert / Elf / Molten boss rooms)
    if (dObj && dObj.layoutObj && dObj.layoutObj.bossRoom && !dObj.layoutObj.waves && !dObj.bossRoomLocked) {
        const br = dObj.layoutObj.bossRoom;
        let hasBossNpc = false;
        for (let bi = 0; bi < list.length; bi += 1) {
            if (list[bi] && isDungeonBossType(list[bi].type)) {
                hasBossNpc = true;
                break;
            }
        }
        if (hasBossNpc) {
            for (let pIdx = 0; pIdx < scenePlayers.length; pIdx += 1) {
                const p = scenePlayers[pIdx];
                if (p.hp <= 0) continue;
                if (isInsideBossRoom(p.x, p.y, br, 16)) {
                    dObj.bossRoomLocked = true;
                    for (let bi = 0; bi < list.length; bi += 1) {
                        if (list[bi] && isDungeonBossType(list[bi].type)) {
                            list[bi].nextBossAttackAt = nowMs + 1100;
                        }
                    }
                    broadcastToScene(sceneName, {
                        type: 'boss_room_lock',
                        dungeon: sceneName
                    });
                    break;
                }
            }
        }
    }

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

        // Only simulate active AI if ANY player in this scene is within 2400px
        let nearestAnyPlayerDist = Infinity;
        for (let pIdx = 0; pIdx < scenePlayers.length; pIdx += 1) {
            const p = scenePlayers[pIdx];
            if (p.hp <= 0) continue;
            const d = dist(n.x, n.y, p.x, p.y);
            if (d < nearestAnyPlayerDist) nearestAnyPlayerDist = d;
        }

        if (sceneName === 'adventure' && nearestAnyPlayerDist > 2400) {
            n.vx = 0;
            n.vy = 0;
            continue;
        }

        // Exact continuous-time velocity & exponential damping (100% identical to client)
        stepVelocityAnalytical(n, su);
        n.vx = 0;
        n.vy = 0;

        // Boss Room Activation Gate: boss stays dormant inside bossRoom until a player enters & locks it
        const isDungeonBoss = isDungeonBossType(n.type);
        if (isDungeonBoss && dObj && dObj.layoutObj && dObj.layoutObj.bossRoom && !dObj.layoutObj.waves && !dObj.bossRoomLocked) {
            n.lastAttack -= su;
            if (walls.length > 0) collideNpcWithWalls(n, walls);
            continue;
        }

        // Overworld Smart Leashing: drop target, walk back home, regenerate gently
        if (sceneName === 'adventure' && n.team === 'enemy') {
            const homeDist = dist(n.x, n.y, n.spawnX, n.spawnY);
            const maxLeash = n.leashRadius || 560;
            if (homeDist > maxLeash) {
                n.leashing = true;
                n.provokedBy = null;
                n.provokedUntil = 0;
            }
            if (n.leashing) {
                const backAng = Math.atan2(n.spawnY - n.y, n.spawnX - n.x);
                n.r = backAng;
                const retSpd = SLIME_TYPES.has(n.type) ? Math.min(3.4, n.spd * 0.55) : Math.max(n.spd * 1.15, 2.4);
                n.vx = Math.cos(backAng) * retSpd;
                n.vy = Math.sin(backAng) * retSpd;
                n.x += n.vx * su;
                n.y += n.vy * su;
                n.hp = Math.min(n.maxHp, n.hp + n.maxHp * 0.0008 * su);
                n.bowCharge = 0;
                if (n.swingOff) n.swingOff *= 0.8;
                if (homeDist < 65) {
                    n.leashing = false;
                    n.leashRadius = n.baseLeashRadius || 560;
                }
                n.lastAttack -= su;
                if (walls.length > 0) collideNpcWithWalls(n, walls);
                continue;
            }
        }

        // Find best visible player (respecting p.invisible, p.aggroDelta, and anti-cheese provocation!)
        if (n.provokedBy && nowMs >= (n.provokedUntil || 0)) {
            n.provokedBy = null;
        }
        let nearestPlayer = null;
        let nearestPlayerDist = Infinity;
        let bestPlayerScore = Infinity;
        for (let pIdx = 0; pIdx < scenePlayers.length; pIdx += 1) {
            const p = scenePlayers[pIdx];
            if (p.hp <= 0 || p.invisible) {
                if (n.provokedBy === p.id) n.provokedBy = null;
                continue;
            }
            const d = dist(n.x, n.y, p.x, p.y);
            let effRange = getEffectiveAggroRange(n.range, p);
            if (n.provokedBy === p.id && nowMs < (n.provokedUntil || 0)) {
                effRange = Math.max(effRange, n.leashRadius || 560);
            }
            if (d < effRange) {
                const score = getThreatPerceivedDist(d, p);
                if (score < bestPlayerScore) {
                    bestPlayerScore = score;
                    nearestPlayerDist = d;
                    nearestPlayer = p;
                }
            }
        }

        // Find target (best visible player or opposing team NPC within range)
        let target = null;
        let targetDist = n.range;
        let targetScore = n.range;
        if (n.team === 'enemy' && nearestPlayer) {
            target = { x: nearestPlayer.x, y: nearestPlayer.y, size: 20, isPlayer: true, playerRef: nearestPlayer };
            targetDist = nearestPlayerDist;
            targetScore = bestPlayerScore;
        }
        for (let j = 0; j < list.length; j += 1) {
            const other = list[j];
            if (other === n || other.team === n.team || other.hp <= 0 || !npcMap.has(other.id)) continue;
            const d = dist(n.x, n.y, other.x, other.y);
            if (d < n.range && d < targetScore) {
                target = { x: other.x, y: other.y, size: other.size, npcRef: other };
                targetDist = d;
                targetScore = d;
            }
        }

        if (Math.random() < 0.004) {
            n.rChange = rand(-0.5, 0.5);
        }

        if (target) {
            const aimA = Math.atan2(target.y - n.y, target.x - n.x);
            let actionLocked = nowMs < (n.actionLockUntil || 0);
            if (!actionLocked) {
                n.r = aimA;
            }
            if (serverTick % 45 === 0) {
                n.closestX = target.x + rand(-n.size - target.size - 60, n.size + target.size + 60);
                n.closestY = target.y + rand(-n.size - target.size - 60, n.size + target.size + 60);
            } else if (targetDist < n.range * 0.5) {
                n.closestX = target.x;
                n.closestY = target.y;
            }

            n.strafeTimer = (n.strafeTimer || 120) - su;
            if (n.strafeTimer <= 0) {
                n.strafeDir = -(n.strafeDir || 1);
                n.strafeTimer = 110 + Math.random() * 140;
            }

            // Synced Choreographed Boss Attacks (Unique Red Line/Circle/Rect Telegraphs!)
            if (isDungeonBoss) {
                if (n.pendingDash && nowMs >= n.pendingDash.at) {
                    n.aX = n.pendingDash.aX;
                    n.aY = n.pendingDash.aY;
                    n.pendingDash = null;
                }
                if (n.pendingVolley && nowMs >= n.pendingVolley.at) {
                    const vp = n.pendingVolley;
                    for (let k = 0; k < vp.count; k += 1) {
                        const a = vp.baseAngle + (k / vp.count) * Math.PI * 2;
                        broadcastToScene(sceneName, {
                            type: 'enemy_projectile',
                            scene: sceneName,
                            x: Math.round(n.x * 10) / 10,
                            y: Math.round(n.y * 10) / 10,
                            r: Math.round(a * 1000) / 1000,
                            projType: vp.projType,
                            team: 'enemy'
                        });
                    }
                    n.pendingVolley = null;
                }
                if (nearestPlayer && nearestPlayerDist < 1100 && nowMs >= (n.nextBossAttackAt || 0)) {
                    const nearbyTargets = scenePlayers.filter(p => p.hp > 0 && !p.invisible && dist(n.x, n.y, p.x, p.y) < 1200);
                    if (nearbyTargets.length > 0) {
                        const plan = createBossAttackPattern(n, nearbyTargets, n.bossPatternIdx++, nowMs);
                        let maxDur = 0;
                        if (plan.telegraphs && plan.telegraphs.length > 0) {
                            for (let ti = 0; ti < plan.telegraphs.length; ti += 1) {
                                const dMs = Number(plan.telegraphs[ti].durationMs) || 0;
                                if (dMs > maxDur) maxDur = dMs;
                            }
                            broadcastToScene(sceneName, {
                                type: 'boss_telegraph',
                                scene: sceneName,
                                bossId: n.id,
                                telegraphs: plan.telegraphs
                            });
                        }
                        if (maxDur > 0) {
                            n.actionLockUntil = nowMs + maxDur + 250;
                            actionLocked = true;
                        }
                        if (plan.dashPlan) {
                            n.pendingDash = { at: nowMs + plan.dashPlan.delayMs, aX: plan.dashPlan.aX, aY: plan.dashPlan.aY };
                        }
                        if (plan.volleyPlan) {
                            n.pendingVolley = {
                                at: nowMs + plan.volleyPlan.delayMs,
                                count: plan.volleyPlan.count,
                                projType: plan.volleyPlan.projType,
                                baseAngle: plan.volleyPlan.baseAngle
                            };
                        }
                        const cd = n.hp < n.maxHp * 0.5 ? 2350 : 2950;
                        n.nextBossAttackAt = nowMs + cd;
                    }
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

            // TACTICAL AI MOVEMENT & ACTIONS (Strafing, Weapon Swings, Bow Draw, Healers, Pack Flanking, Golem & Yeti Slams!)
            if (SLIME_TYPES.has(n.type)) {
                n.jumpCool -= su;
                if (n.jumpCool <= 0) {
                    if (n.closestX < n.x || Math.random() < 0.1) n.aX -= n.spd + rand(-0.1, 0.1);
                    else if (n.closestX > n.x || Math.random() < 0.1) n.aX += n.spd + rand(-0.1, 0.1);
                    if (n.closestY < n.y || Math.random() < 0.1) n.aY -= n.spd + rand(-0.1, 0.1);
                    else if (n.closestY > n.y || Math.random() < 0.1) n.aY += n.spd + rand(-0.1, 0.1);
                    n.jumpCool = n.jumpReset + rand(-10, 10);
                }
            } else if (n.aiStyle === 'strafe_melee') {
                // Weapon swing windup -> active slash arc -> recovery synced via `sw`!
                if (n.swingTimer > 0) {
                    n.swingTimer -= su;
                    const prog = 1 - Math.max(0, n.swingTimer) / 36;
                    if (prog < 0.35) n.swingOff = -n.swingSide * (prog / 0.35) * 1.15;
                    else if (prog < 0.72) n.swingOff = n.swingSide * (-1.15 + ((prog - 0.35) / 0.37) * 2.35);
                    else n.swingOff = n.swingSide * 1.2 * (1 - (prog - 0.72) / 0.28);
                    if (n.swingTimer <= 0) n.swingOff = 0;
                } else if (targetDist < n.atkRange + 26 && n.lastAttack <= 0) {
                    n.swingTimer = 36;
                    n.swingSide = -(n.swingSide || 1);
                    n.lastAttack = n.reload + 24;
                }
                let moveA = aimA;
                if (targetDist < 320 && targetDist > 68) moveA = aimA + n.strafeDir * 0.62;
                else if (targetDist <= 68) moveA = aimA + n.strafeDir * 1.35;
                n.vx = Math.cos(moveA) * n.spd;
                n.vy = Math.sin(moveA) * n.spd;
                n.x += n.vx * su;
                n.y += n.vy * su;
            } else if (n.aiStyle === 'pack_hunter') {
                // Wolves & Forest Beetles flank on distinct angular offsets & pounce!
                n.pounceCool = (n.pounceCool || 80) - su;
                const flankA = aimA + (targetDist > 125 ? (n.flankAngle || 0) : 0);
                n.vx = Math.cos(flankA) * n.spd;
                n.vy = Math.sin(flankA) * n.spd;
                n.x += n.vx * su;
                n.y += n.vy * su;
                if (targetDist < 210 && targetDist > 75 && n.pounceCool <= 0) {
                    n.aX += Math.cos(aimA) * 11;
                    n.aY += Math.sin(aimA) * 11;
                    n.pounceCool = 150 + Math.random() * 80;
                }
            } else if (n.aiStyle === 'golem') {
                // Golems & Treants: heavy Ground Slam & Jump Slam telegraphs!
                if (!actionLocked) {
                    n.golemSlamCool = (n.golemSlamCool || 160) - su;
                    if (n.golemSlamCool <= 0 && targetDist < 390) {
                        const style = n.type === 'Treant' ? 'root' : 'sand';
                        if (targetDist < 175 || ((n.golemPhase % 2 === 0) && targetDist < 225)) {
                            // Local Ground Slam telegraph
                            const dur = 860;
                            broadcastToScene(sceneName, {
                                type: 'boss_telegraph',
                                scene: sceneName,
                                bossId: n.id,
                                telegraphs: [{
                                    shape: 'circle',
                                    x: Math.round(n.x),
                                    y: Math.round(n.y),
                                    radius: Math.round(n.size * 3.1),
                                    durationMs: dur,
                                    dmg: Math.round(n.dmg * 1.45),
                                    kb: n.knockBack + 4,
                                    style,
                                    bossId: n.id,
                                    createdAt: nowMs
                                }]
                            });
                            n.actionLockUntil = nowMs + dur + 160;
                            actionLocked = true;
                        } else {
                            // Jump Slam leap toward target + landing circle telegraph!
                            const dur = 780;
                            const leapDist = Math.min(targetDist, 230);
                            const landX = Math.round(n.x + Math.cos(aimA) * leapDist);
                            const landY = Math.round(n.y + Math.sin(aimA) * leapDist);
                            n.aX = Math.cos(aimA) * 15;
                            n.aY = Math.sin(aimA) * 15;
                            broadcastToScene(sceneName, {
                                type: 'boss_telegraph',
                                scene: sceneName,
                                bossId: n.id,
                                telegraphs: [{
                                    shape: 'circle',
                                    x: landX,
                                    y: landY,
                                    radius: Math.round(n.size * 2.8),
                                    durationMs: dur,
                                    dmg: Math.round(n.dmg * 1.35),
                                    kb: n.knockBack + 5,
                                    style,
                                    bossId: n.id,
                                    createdAt: nowMs
                                }]
                            });
                            n.actionLockUntil = nowMs + dur + 100;
                            actionLocked = true;
                        }
                        n.golemPhase = (n.golemPhase || 0) + 1;
                        n.golemSlamCool = 250 + Math.random() * 110;
                    }
                }
                if (!actionLocked) {
                    n.vx = Math.cos(aimA + n.rChange * 0.2) * n.spd;
                    n.vy = Math.sin(aimA + n.rChange * 0.2) * n.spd;
                    n.x += n.vx * su;
                    n.y += n.vy * su;
                }
            } else if (n.aiStyle === 'yeti_smash') {
                // Yetis & Molten Monsters: relentless bruisers with periodic ground smash telegraphs!
                if (!actionLocked) {
                    n.smashCool = (n.smashCool || 170) - su;
                    if (n.smashCool <= 0 && targetDist < 195) {
                        const dur = 780;
                        const style = n.type.indexOf('Molten') !== -1 ? 'magma' : 'ice';
                        broadcastToScene(sceneName, {
                            type: 'boss_telegraph',
                            scene: sceneName,
                            bossId: n.id,
                            telegraphs: [{
                                shape: 'circle',
                                x: Math.round(n.x),
                                y: Math.round(n.y),
                                radius: Math.round(n.size * 2.8),
                                durationMs: dur,
                                dmg: Math.round(n.dmg * 1.35),
                                kb: n.knockBack + 4,
                                style,
                                bossId: n.id,
                                createdAt: nowMs
                            }]
                        });
                        n.actionLockUntil = nowMs + dur + 120;
                        actionLocked = true;
                        n.smashCool = 260 + Math.random() * 120;
                    }
                }
                if (!actionLocked) {
                    n.vx = Math.cos(aimA + n.rChange * 0.25) * n.spd;
                    n.vy = Math.sin(aimA + n.rChange * 0.25) * n.spd;
                    n.x += n.vx * su;
                    n.y += n.vy * su;
                }
            } else if (n.aiStyle === 'archer') {
                // Kite & strafe laterally while visibly charging bow (`bc`: 0 -> 1)!
                const shootMax = Math.max(n.atkRange || 300, n.range * 0.96, n.provokedBy ? 440 : 0);
                let moveA = aimA + n.strafeDir * (Math.PI / 2);
                let sc = 0.72;
                if (targetDist > Math.min(310, shootMax * 0.85)) { moveA = aimA + n.strafeDir * 0.3; sc = 1.0; }
                else if (targetDist < 170) { moveA = aimA + Math.PI + n.strafeDir * 0.45; sc = 0.85; }
                n.vx = Math.cos(moveA) * n.spd * sc;
                n.vy = Math.sin(moveA) * n.spd * sc;
                n.x += n.vx * su;
                n.y += n.vy * su;
                if (n.lastAttack <= 0 && targetDist < shootMax) {
                    n.bowCharge = Math.min(1, (n.bowCharge || 0) + su / 58);
                    if (n.bowCharge >= 1) {
                        const shootR = aimA + rand(-n.accuracy, n.accuracy);
                        broadcastToScene(sceneName, {
                            type: 'enemy_projectile',
                            scene: sceneName,
                            x: Math.round(n.x * 10) / 10,
                            y: Math.round(n.y * 10) / 10,
                            r: Math.round(shootR * 1000) / 1000,
                            projType: n.dmg,
                            team: n.team
                        });
                        n.bowCharge = 0;
                        n.lastAttack = n.reload;
                    }
                } else {
                    n.bowCharge = Math.max(0, (n.bowCharge || 0) - su * 0.04);
                }
            } else if (n.aiStyle === 'healer_caster') {
                // Backline caster: heals wounded nearby allies with synced `npc_heal` pulse or casts bolts!
                const castMax = Math.max(n.atkRange || 320, n.range * 0.96, n.provokedBy ? 460 : 0);
                let moveA = aimA + n.strafeDir * (Math.PI / 2);
                let sc = 0.7;
                if (targetDist > Math.min(330, castMax * 0.85)) { moveA = aimA + n.strafeDir * 0.35; sc = 1.0; }
                else if (targetDist < 190) { moveA = aimA + Math.PI + n.strafeDir * 0.4; sc = 0.85; }
                n.vx = Math.cos(moveA) * n.spd * sc;
                n.vy = Math.sin(moveA) * n.spd * sc;
                n.x += n.vx * su;
                n.y += n.vy * su;

                n.healCool = (n.healCool || 0) - su;
                let woundedAlly = null;
                if (n.healCool <= 0 && n.healAmt > 0) {
                    for (let hi = 0; hi < list.length; hi += 1) {
                        const cand = list[hi];
                        if (cand && cand.team === n.team && cand.hp > 0 && cand.hp < cand.maxHp * 0.78 && dist(n.x, n.y, cand.x, cand.y) < 480) {
                            woundedAlly = cand;
                            break;
                        }
                    }
                }
                if (woundedAlly) {
                    n.bowCharge = Math.min(1, (n.bowCharge || 0) + su / 52);
                    if (n.bowCharge >= 1) {
                        for (let hi = 0; hi < list.length; hi += 1) {
                            const a = list[hi];
                            if (a && a.team === n.team && a.hp > 0 && dist(n.x, n.y, a.x, a.y) < 480) {
                                a.hp = Math.min(a.maxHp, a.hp + n.healAmt);
                            }
                        }
                        broadcastToScene(sceneName, {
                            type: 'npc_heal',
                            scene: sceneName,
                            x: Math.round(n.x * 10) / 10,
                            y: Math.round(n.y * 10) / 10,
                            radius: 480
                        });
                        n.bowCharge = 0;
                        n.healCool = n.healCoolMax || 250;
                        n.lastAttack = Math.max(n.lastAttack, 45);
                    }
                } else if (n.lastAttack <= 0 && targetDist < castMax) {
                    n.bowCharge = Math.min(1, (n.bowCharge || 0) + su / 55);
                    if (n.bowCharge >= 1) {
                        const castR = aimA + rand(-n.accuracy, n.accuracy);
                        broadcastToScene(sceneName, {
                            type: 'enemy_projectile',
                            scene: sceneName,
                            x: Math.round(n.x * 10) / 10,
                            y: Math.round(n.y * 10) / 10,
                            r: Math.round(castR * 1000) / 1000,
                            projType: n.dmg,
                            team: n.team
                        });
                        n.bowCharge = 0;
                        n.lastAttack = n.reload;
                    }
                } else {
                    n.bowCharge = Math.max(0, (n.bowCharge || 0) - su * 0.04);
                }
            } else {
                // Bruisers / Bosses (Bosses stand still while actionLocked during telegraph attacks!)
                if (!actionLocked) {
                    n.vx = Math.cos(n.r + n.rChange * 0.4) * n.spd;
                    n.vy = Math.sin(n.r + n.rChange * 0.4) * n.spd;
                    n.x += n.vx * su;
                    n.y += n.vy * su;
                }
            }
        } else {
            n.bowCharge = Math.max(0, (n.bowCharge || 0) - su * 0.05);
            if (n.swingOff) n.swingOff *= 0.85;
            if (SLIME_TYPES.has(n.type)) {
                n.jumpCool -= su;
                if (n.jumpCool <= 0) {
                    n.aX += rand(-n.spd * 0.4, n.spd * 0.4);
                    n.aY += rand(-n.spd * 0.4, n.spd * 0.4);
                    n.jumpCool = n.jumpReset + rand(-10, 10);
                }
            }
        }

        n.lastAttack -= su;
        if (walls.length > 0) collideNpcWithWalls(n, walls);
        if (isDungeonBoss && dObj && dObj.bossRoomLocked && dObj.layoutObj && dObj.layoutObj.bossRoom) {
            const br = dObj.layoutObj.bossRoom;
            const pad = n.size + 4;
            if (n.x < br.x + pad) { n.x = br.x + pad; if (n.aX < 0) n.aX = 0; }
            if (n.x > br.x + br.w - pad) { n.x = br.x + br.w - pad; if (n.aX > 0) n.aX = 0; }
            if (n.y < br.y + pad) { n.y = br.y + pad; if (n.aY < 0) n.aY = 0; }
            if (n.y > br.y + br.h - pad) { n.y = br.y + br.h - pad; if (n.aY > 0) n.aY = 0; }
        }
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
        artifact: null,
        attacking: true,
        invuln: false,
        invisible: false,
        aggroDelta: 0,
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

const activeTrades = new Map(); // tradeId -> { id, aId, bId, aOffer, bOffer, aReady, bReady }

function findTradeForPlayer(clientId) {
    for (const tr of activeTrades.values()) {
        if (tr.aId === clientId || tr.bId === clientId) return tr;
    }
    return null;
}

function cancelTradeForPlayer(clientId, reason) {
    const tr = findTradeForPlayer(clientId);
    if (!tr) return;
    activeTrades.delete(tr.id);
    const ca = server.get_client(tr.aId);
    const cb = server.get_client(tr.bId);
    if (ca) ca.send_packet({ type: 'trade_cancel', reason: reason || 'Trade cancelled' });
    if (cb) cb.send_packet({ type: 'trade_cancel', reason: reason || 'Trade cancelled' });
}

server.on_disconnect((client) => {
    cancelTradeForPlayer(client.id, 'Partner disconnected');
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
        if (json.artifact === null) p.artifact = null;
        else if (typeof json.artifact === 'string') p.artifact = json.artifact.slice(0, 40);
        if (typeof json.attacking === 'boolean') p.attacking = json.attacking;
        if (typeof json.invuln === 'boolean') p.invuln = json.invuln;
        if (typeof json.invisible === 'boolean') p.invisible = json.invisible;
        if (typeof json.aggroDelta === 'number' && Number.isFinite(json.aggroDelta)) {
            p.aggroDelta = Math.max(-500, Math.min(500, json.aggroDelta));
        }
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

        if (!dungeons[dName].active || dungeons[dName].npcs.size === 0 || !dungeons[dName].layoutObj) {
            populateDungeon(dName);
        }
        const d = dungeons[dName];
        const sp = d.layoutObj.spawn || { x: 0, y: 0 };
        p.scene = dName;
        p.x = sp.x;
        p.y = sp.y;

        client.send_packet({
            type: 'dungeon_state',
            dungeon: dName,
            seed: d.seed,
            spawn: sp,
            waveCurrent: d.waveIndex + 1,
            waveTotal: d.layoutObj.waves ? d.layoutObj.waves.length : 1,
            bossRoomLocked: Boolean(d.bossRoomLocked),
            npcs: getNearbySerializedNpcs(dName, sp.x, sp.y)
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
        const nowHit = Date.now();

        // Accept marked / markBonus cleanly for Hunter/Rogue team mark synergy
        if (json.marked) {
            const markDur = (typeof json.marked === 'number' && Number.isFinite(json.marked) && json.marked > 50)
                ? Math.min(15000, json.marked)
                : 5000;
            n.markedUntil = Math.max(n.markedUntil || 0, nowHit + markDur);
            if (typeof json.markBonus === 'number' && Number.isFinite(json.markBonus) && json.markBonus > 0) {
                const normBonus = json.markBonus > 1 ? Math.min(1.0, json.markBonus - 1) : Math.min(1.0, json.markBonus);
                n.markBonus = Math.max(n.markBonus || 0, normBonus);
            } else if (!n.markBonus) {
                n.markBonus = 0.25;
            }
        } else if (typeof json.markBonus === 'number' && Number.isFinite(json.markBonus) && json.markBonus > 0) {
            const normBonus = json.markBonus > 1 ? Math.min(1.0, json.markBonus - 1) : Math.min(1.0, json.markBonus);
            n.markBonus = Math.max(n.markBonus || 0, normBonus);
            n.markedUntil = Math.max(n.markedUntil || 0, nowHit + 5000);
        }

        // Anti-cheese ranged leash expansion: ranged attackers (>200px) extend enemy leash so they get chased!
        if (attacker && sceneName === 'adventure') {
            const hitDist = dist(attacker.x, attacker.y, n.x, n.y);
            if (hitDist > 200) {
                n.leashRadius = Math.min(1400, (n.leashRadius || 560) + 180);
            }
            if (!attacker.invisible) {
                n.provokedBy = client.id;
                n.provokedUntil = nowHit + 6000;
                if (n.leashing && dist(n.x, n.y, n.spawnX, n.spawnY) < (n.leashRadius || 560)) {
                    n.leashing = false;
                }
            }
        }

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
                marked: Boolean(n.markedUntil && n.markedUntil > nowHit),
                markBonus: (n.markedUntil && n.markedUntil > nowHit) ? (n.markBonus || 0.25) : 0,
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

    if (json.type === 'chat' || json.type === 'chat_msg') {
        const text = typeof json.text === 'string' ? json.text.trim().slice(0, 140) : '';
        if (!text) return;
        server.broadcast({
            type: 'chat_msg',
            id: `msg_${nextMessageId++}`,
            senderId: client.id,
            senderName: client.name,
            senderColor: client.color,
            text,
            isEmote: Boolean(json.isEmote),
            timestamp: Date.now()
        });
        return;
    }

    // 7. Player-to-Player Co-op Trading (supports direct social.js packets: trade_invite/open/update/complete/cancel)
    if (json.type === 'trade_invite' || json.type === 'trade_open' || json.type === 'trade_update' || json.type === 'trade_complete' || json.type === 'trade_cancel') {
        const targetId = json.targetId;
        const targetClient = targetId ? server.get_client(targetId) : null;
        if (json.type === 'trade_invite') {
            if (!targetClient || targetId === client.id) return;
            if (findTradeForPlayer(client.id) || findTradeForPlayer(targetId)) {
                client.send_packet({ type: 'trade_cancel', fromId: targetId, reason: 'Already trading' });
                return;
            }
            targetClient.send_packet({ type: 'trade_invite', fromId: client.id, fromName: client.name });
            return;
        }
        if (json.type === 'trade_open') {
            if (!targetClient || targetId === client.id) return;
            if (!findTradeForPlayer(client.id)) {
                const tid = `tr_${Date.now()}_${Math.floor(Math.random() * 9999)}`;
                activeTrades.set(tid, { id: tid, aId: targetId, bId: client.id, aOffer: { gems: 0, items: [] }, bOffer: { gems: 0, items: [] }, aReady: false, bReady: false });
            }
            targetClient.send_packet({ type: 'trade_open', fromId: client.id, fromName: client.name });
            return;
        }
        if (json.type === 'trade_cancel') {
            const tr = findTradeForPlayer(client.id);
            if (tr) activeTrades.delete(tr.id);
            if (targetClient) {
                targetClient.send_packet({ type: 'trade_cancel', fromId: client.id, reason: String(json.reason || `${client.name} cancelled`).slice(0, 60) });
            }
            return;
        }
        if (json.type === 'trade_update') {
            const tr = findTradeForPlayer(client.id);
            const cleanGems = Math.max(0, Math.min(10000000, Math.floor(Number(json.offer && json.offer.gems) || 0)));
            const rawItems = (json.offer && Array.isArray(json.offer.items)) ? json.offer.items.slice(0, 6) : [];
            const cleanItems = rawItems.map(it => ({
                id: String(it.id || '').slice(0, 40),
                qty: Math.max(1, Math.min(999, Math.floor(Number(it.qty) || 1))),
                rune: it.rune ? String(it.rune).slice(0, 40) : undefined
            })).filter(it => it.id);
            const cleanOffer = { gems: cleanGems, items: cleanItems };
            if (tr) {
                const isA = tr.aId === client.id;
                if (isA) { tr.aOffer = cleanOffer; tr.aReady = Boolean(json.ready); }
                else { tr.bOffer = cleanOffer; tr.bReady = Boolean(json.ready); }
            }
            if (targetClient) {
                targetClient.send_packet({ type: 'trade_update', fromId: client.id, fromName: client.name, offer: cleanOffer, ready: Boolean(json.ready) });
            }
            return;
        }
        if (json.type === 'trade_complete') {
            const tr = findTradeForPlayer(client.id);
            if (tr) activeTrades.delete(tr.id);
            if (targetClient) {
                targetClient.send_packet({ type: 'trade_complete', fromId: client.id, fromName: client.name, offer: json.offer || (tr ? (tr.aId === client.id ? tr.aOffer : tr.bOffer) : undefined) });
            }
            return;
        }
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
