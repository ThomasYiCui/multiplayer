/**
 * Authoritative Lobby World Simulation for Multiplayer Adventure Game.
 *
 * Features:
 * - Zero-lag event-driven combat (melee hits, dashes, spells, gathering, pot breaking)
 * - Full derived stat computation (level, armor, craftEffects, weapon/armor enchants, 2+2 runes, skill tree)
 * - 4 distinct lazy-instantiated resettable dungeons (Desert, 4-Wave Snow Cavern, Elf World-Tree, Magma Caldera)
 * - 25 Hz O(N) simulation loop with Spatial Hash Grid (cellSize = 200)
 * - Economy, crafting, equipment, consumables, quests, and atomic player-to-player trading
 */
'use strict';

const GameData = require('../docs/shared/gameData.js');
const DungeonGen = require('../docs/shared/dungeonGen.js');

const WORLD_CFG = GameData.WORLD_CONFIG;
const DUNGEON_ID_SET = new Set(['desert', 'snow', 'elf', 'magma']);

// Enemy & Boss projectile definitions
const ENEMY_PROJECTILES = {
    frost_bolt: { speed: 410, size: 9, range: 520, color: '#38bdf8', secondaryColor: '#e0f2fe', slowPct: 0.25, slowDuration: 2.0 },
    snowball: { speed: 365, size: 10, range: 490, color: '#f8fafc', secondaryColor: '#7dd3fc', slowPct: 0.20, slowDuration: 1.8 },
    ice_snowball: { speed: 420, size: 13, range: 740, color: '#bae6fd', secondaryColor: '#0284c7', slowPct: 0.30, slowDuration: 2.2 },
    emerald_arrow: { speed: 540, size: 8, range: 620, color: '#34d399', secondaryColor: '#fef08a' },
    emerald_wisp: { speed: 395, size: 13, range: 760, color: '#10b981', secondaryColor: '#a7f3d0' },
    magma_ball: { speed: 385, size: 12, range: 550, color: '#f97316', secondaryColor: '#fde047', burnDps: 12, burnDuration: 3.0 },
    magma_orb: { speed: 375, size: 16, range: 820, color: '#ea580c', secondaryColor: '#fef08a', burnDps: 16, burnDuration: 3.5 },
    goblin_dagger: { speed: 465, size: 9, range: 640, color: '#fbbf24', secondaryColor: '#f1f5f9' }
};

function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
}

function randInt(min, max) {
    return Math.floor(min + Math.random() * (max - min + 1));
}

function distSq(ax, ay, bx, by) {
    const dx = ax - bx;
    const dy = ay - by;
    return dx * dx + dy * dy;
}

function cloneJson(obj) {
    return JSON.parse(JSON.stringify(obj));
}

// =========================================================================
// 1. SPATIAL HASH GRID (O(1) INSERT, O(K) RADIUS QUERY — ZERO O(N^2))
// =========================================================================

class SpatialHashGrid {
    constructor(cellSize = 200) {
        this.cellSize = cellSize;
        this.invCellSize = 1 / cellSize;
        this.buckets = new Map();
    }

    _key(cx, cy) {
        return (cx + 32768) * 65536 + (cy + 32768);
    }

    clear() {
        this.buckets.clear();
    }

    insert(entity) {
        const cx = Math.floor(entity.x * this.invCellSize);
        const cy = Math.floor(entity.y * this.invCellSize);
        const key = this._key(cx, cy);
        let bucket = this.buckets.get(key);
        if (!bucket) {
            bucket = [];
            this.buckets.set(key, bucket);
        }
        bucket.push(entity);
    }

    queryRadius(x, y, radius, out = []) {
        const minCx = Math.floor((x - radius) * this.invCellSize);
        const maxCx = Math.floor((x + radius) * this.invCellSize);
        const minCy = Math.floor((y - radius) * this.invCellSize);
        const maxCy = Math.floor((y + radius) * this.invCellSize);
        const rSq = radius * radius;

        for (let cy = minCy; cy <= maxCy; cy++) {
            for (let cx = minCx; cx <= maxCx; cx++) {
                const bucket = this.buckets.get(this._key(cx, cy));
                if (!bucket) continue;
                for (let i = 0; i < bucket.length; i++) {
                    const ent = bucket[i];
                    const dx = ent.x - x;
                    const dy = ent.y - y;
                    if (dx * dx + dy * dy <= rSq) {
                        out.push(ent);
                    }
                }
            }
        }
        return out;
    }

    queryNearest(x, y, radius, predicate) {
        const minCx = Math.floor((x - radius) * this.invCellSize);
        const maxCx = Math.floor((x + radius) * this.invCellSize);
        const minCy = Math.floor((y - radius) * this.invCellSize);
        const maxCy = Math.floor((y + radius) * this.invCellSize);
        let best = null;
        let bestDistSq = radius * radius;

        for (let cy = minCy; cy <= maxCy; cy++) {
            for (let cx = minCx; cx <= maxCx; cx++) {
                const bucket = this.buckets.get(this._key(cx, cy));
                if (!bucket) continue;
                for (let i = 0; i < bucket.length; i++) {
                    const ent = bucket[i];
                    if (predicate && !predicate(ent)) continue;
                    const dx = ent.x - x;
                    const dy = ent.y - y;
                    const d2 = dx * dx + dy * dy;
                    if (d2 <= bestDistSq) {
                        bestDistSq = d2;
                        best = ent;
                    }
                }
            }
        }
        return best;
    }
}

// =========================================================================
// 2. PROFILE DEFAULTS, SANITIZATION & DERIVED STATS ENGINE
// =========================================================================

function createDefaultProfile() {
    const def = GameData.DEFAULT_PLAYER_LOADOUT;
    return {
        level: 1,
        exp: 0,
        gold: 50,
        skillPoints: 1,
        skills: {},
        weapon: def.weapon,
        armor: def.armor,
        pickaxe: def.pickaxe,
        axe: def.axe,
        enchantment: null,
        armorEnchantment: null,
        weaponRunes: [null, null],
        armorRunes: [null, null],
        runes: [],
        equippedSpells: def.equippedSpells.slice(0, 4),
        ownedWeapons: def.ownedWeapons.slice(),
        ownedTools: def.ownedTools.slice(),
        ownedArmors: def.ownedArmors.slice(),
        ownedSpells: def.ownedSpells.slice(),
        ownedRunes: [],
        ownedEnchantments: [],
        ownedArmorEnchantments: [],
        materials: {},
        consumables: Object.assign({}, def.consumables),
        quests: {
            active: {},
            completed: []
        },
        dungeonsCleared: {}
    };
}

function uniqueValidIds(list, table, required = []) {
    const set = new Set();
    for (let i = 0; i < required.length; i++) {
        if (table[required[i]]) set.add(required[i]);
    }
    if (Array.isArray(list)) {
        for (let i = 0; i < list.length; i++) {
            const id = list[i];
            if (typeof id === 'string' && table[id]) set.add(id);
        }
    }
    return Array.from(set);
}

function syncCombinedRunes(profile) {
    const combined = [];
    const seen = new Set();
    const sources = [profile.weaponRunes, profile.armorRunes];
    for (let s = 0; s < sources.length; s++) {
        const arr = sources[s];
        if (!Array.isArray(arr)) continue;
        for (let i = 0; i < arr.length; i++) {
            const r = arr[i];
            if (r && GameData.RUNES[r] && !seen.has(r)) {
                seen.add(r);
                combined.push(r);
            }
        }
    }
    profile.runes = combined;
}

function sanitizeProfile(raw) {
    const p = createDefaultProfile();
    if (!raw || typeof raw !== 'object') {
        syncCombinedRunes(p);
        return p;
    }

    p.level = clamp(Math.floor(Number(raw.level) || 1), 1, 100);
    p.exp = Math.max(0, Math.floor(Number(raw.exp) || 0));
    p.gold = clamp(Math.floor(Number(raw.gold ?? 50)), 0, 99999999);
    p.skillPoints = clamp(Math.floor(Number(raw.skillPoints ?? 1)), 0, 200);

    // Skills
    if (raw.skills && typeof raw.skills === 'object') {
        for (const [skillId, lvl] of Object.entries(raw.skills)) {
            const def = GameData.SKILL_TREE_BY_ID[skillId];
            if (def) {
                const cleanLvl = clamp(Math.floor(Number(lvl) || 0), 0, def.maxLvl);
                if (cleanLvl > 0) p.skills[skillId] = cleanLvl;
            }
        }
    }

    // Owned inventories
    p.ownedWeapons = uniqueValidIds(raw.ownedWeapons, GameData.WEAPONS, ['basic_sword']);
    p.ownedTools = uniqueValidIds(raw.ownedTools, GameData.TOOLS, ['wood_pickaxe', 'wood_axe']);
    p.ownedArmors = uniqueValidIds(raw.ownedArmors, GameData.ARMORS, ['none']);
    p.ownedSpells = uniqueValidIds(raw.ownedSpells, GameData.SPELLS, ['mana_pellet', 'mana_bullet', 'heal']);
    p.ownedRunes = uniqueValidIds(raw.ownedRunes, GameData.RUNES, []);
    p.ownedEnchantments = uniqueValidIds(raw.ownedEnchantments, GameData.ENCHANTMENTS, []);
    p.ownedArmorEnchantments = uniqueValidIds(raw.ownedArmorEnchantments, GameData.ARMOR_ENCHANTMENTS, []);

    // Equipped gear
    p.weapon = (raw.weapon && p.ownedWeapons.includes(raw.weapon)) ? raw.weapon : 'basic_sword';
    p.armor = (raw.armor && p.ownedArmors.includes(raw.armor)) ? raw.armor : 'none';
    p.pickaxe = (raw.pickaxe && p.ownedTools.includes(raw.pickaxe) && GameData.TOOLS[raw.pickaxe].toolType === 'pickaxe')
        ? raw.pickaxe
        : 'wood_pickaxe';
    p.axe = (raw.axe && p.ownedTools.includes(raw.axe) && GameData.TOOLS[raw.axe].toolType === 'axe')
        ? raw.axe
        : 'wood_axe';

    p.enchantment = (raw.enchantment && p.ownedEnchantments.includes(raw.enchantment)) ? raw.enchantment : null;
    p.armorEnchantment = (raw.armorEnchantment && p.ownedArmorEnchantments.includes(raw.armorEnchantment))
        ? raw.armorEnchantment
        : null;

    // 2 Weapon Rune slots + 2 Armor Rune slots (with migration from legacy raw.runes)
    const usedRunes = new Set();
    const wRunes = [null, null];
    const aRunes = [null, null];

    if (Array.isArray(raw.weaponRunes) || Array.isArray(raw.armorRunes)) {
        if (Array.isArray(raw.weaponRunes)) {
            for (let i = 0; i < 2; i++) {
                const r = raw.weaponRunes[i];
                if (r && p.ownedRunes.includes(r) && !usedRunes.has(r)) {
                    wRunes[i] = r;
                    usedRunes.add(r);
                }
            }
        }
        if (Array.isArray(raw.armorRunes)) {
            for (let i = 0; i < 2; i++) {
                const r = raw.armorRunes[i];
                if (r && p.ownedRunes.includes(r) && !usedRunes.has(r)) {
                    aRunes[i] = r;
                    usedRunes.add(r);
                }
            }
        }
    } else if (Array.isArray(raw.runes)) {
        let idx = 0;
        for (let i = 0; i < raw.runes.length && idx < 4; i++) {
            const r = raw.runes[i];
            if (r && p.ownedRunes.includes(r) && !usedRunes.has(r)) {
                usedRunes.add(r);
                if (idx < 2) wRunes[idx] = r;
                else aRunes[idx - 2] = r;
                idx++;
            }
        }
    }
    p.weaponRunes = wRunes;
    p.armorRunes = aRunes;
    syncCombinedRunes(p);

    // 4 Equipped spell slots
    if (Array.isArray(raw.equippedSpells)) {
        const slots = [null, null, null, null];
        const seenSpells = new Set();
        for (let i = 0; i < 4; i++) {
            const s = raw.equippedSpells[i];
            if (s && p.ownedSpells.includes(s) && !seenSpells.has(s)) {
                slots[i] = s;
                seenSpells.add(s);
            }
        }
        p.equippedSpells = slots;
    }

    // Materials
    p.materials = {};
    if (raw.materials && typeof raw.materials === 'object') {
        for (const [matId, qty] of Object.entries(raw.materials)) {
            if (GameData.MATERIALS[matId]) {
                const n = clamp(Math.floor(Number(qty) || 0), 0, 99999);
                if (n > 0) p.materials[matId] = n;
            }
        }
    }

    // Consumables
    if (raw.consumables && typeof raw.consumables === 'object') {
        p.consumables = {};
        for (const [conId, qty] of Object.entries(raw.consumables)) {
            if (GameData.CONSUMABLES[conId]) {
                const n = clamp(Math.floor(Number(qty) || 0), 0, 999);
                if (n > 0) p.consumables[conId] = n;
            }
        }
    }

    // Quests
    p.quests = { active: {}, completed: [] };
    if (raw.quests && typeof raw.quests === 'object') {
        if (Array.isArray(raw.quests.completed)) {
            const doneSet = new Set();
            for (const qid of raw.quests.completed) {
                if (GameData.QUESTS_BY_ID[qid]) doneSet.add(qid);
            }
            p.quests.completed = Array.from(doneSet);
        }
        if (raw.quests.active && typeof raw.quests.active === 'object') {
            for (const [qid, qState] of Object.entries(raw.quests.active)) {
                const def = GameData.QUESTS_BY_ID[qid];
                if (!def || p.quests.completed.includes(qid)) continue;
                const progress = clamp(Math.floor(Number(qState?.progress) || 0), 0, def.targetCount);
                p.quests.active[qid] = {
                    id: qid,
                    progress,
                    targetCount: def.targetCount,
                    completed: progress >= def.targetCount
                };
            }
        }
    }

    // Dungeons cleared counts
    if (raw.dungeonsCleared && typeof raw.dungeonsCleared === 'object') {
        for (const [did, cnt] of Object.entries(raw.dungeonsCleared)) {
            if (DUNGEON_ID_SET.has(did)) {
                p.dungeonsCleared[did] = Math.max(0, Math.floor(Number(cnt) || 0));
            }
        }
    }

    return p;
}

/**
 * Computes all derived combat, defense, mobility, magic, and gathering stats
 * cleanly from a player's RPG profile.
 * @param {object} profile
 * @returns {object}
 */
function computeDerivedStats(profile) {
    const lvl = Math.max(1, Math.floor(profile.level || 1));
    const weapon = GameData.WEAPONS[profile.weapon] || GameData.WEAPONS.basic_sword;
    const armor = GameData.ARMORS[profile.armor] || GameData.ARMORS.none;

    // Base level scaling
    const baseHp = WORLD_CFG.PLAYER_BASE_HP + (lvl - 1) * 14;
    const baseMana = WORLD_CFG.PLAYER_BASE_MANA + (lvl - 1) * 8;
    const baseStamina = WORLD_CFG.PLAYER_BASE_STAMINA + (lvl - 1) * 3;
    const levelDmgMult = 1 + (lvl - 1) * 0.04;

    let maxHpFlat = armor.maxHpBonus || 0;
    let maxHpPct = 0;
    let maxManaFlat = 0;
    let maxManaPct = 0;
    let maxStaminaFlat = 0;

    let defense = armor.defense || 0;
    let dmgReductionPct = 0;
    let kbResist = 0;

    let dmgPct = 0;
    let meleeDmgPct = 0;
    let spellDmgPct = 0;
    let swingMultPct = 0;
    let turnSpdPct = 0;
    let knockbackPct = 0;
    let critChance = 0.05;
    let armorPierce = 0;

    let moveSpeedPct = 0;
    let hpRegenFlat = 0;
    let hpRegenPct = 0;
    let manaRegenPct = 0;
    let staminaRegenPct = 0;

    let dashCdPct = 0;
    let dashStaminaPct = 0;
    let dashIframeFlat = 0;
    let manaCostPct = 0;
    let spellCdPct = 0;

    let gatherPowerPct = 0;
    let bonusGatherDrop = 0;
    let goldPct = 0;
    let dropLuckPct = 0;

    // On-hit & reactive proc fields
    let burnDps = 0;
    let burnDuration = 0;
    let slowPct = 0;
    let slowDuration = 0;
    let lifestealPct = 0;
    let manaOnHit = 0;
    let healOnHit = 0;
    let chainLightning = null;
    let stunDuration = 0;
    let moltenShockwave = false;

    let thornsPct = 0;
    let retaliateSlowPct = 0;
    let retaliateBurnDps = 0;

    // 1. Armor craftEffect
    if (armor.craftEffect) {
        const ce = armor.craftEffect;
        if (ce.speedPct) moveSpeedPct += ce.speedPct;
        if (ce.staminaRegenPct) staminaRegenPct += ce.staminaRegenPct;
        if (ce.kbResist) kbResist += ce.kbResist;
        if (ce.dmgReductionPct) dmgReductionPct += ce.dmgReductionPct;
        if (ce.retaliateSlowPct) retaliateSlowPct = Math.max(retaliateSlowPct, ce.retaliateSlowPct);
        if (ce.hpRegenPct) hpRegenPct += ce.hpRegenPct;
        if (ce.manaRegenPct) manaRegenPct += ce.manaRegenPct;
        if (ce.thornsPct) thornsPct += ce.thornsPct;
        if (ce.dmgPct) dmgPct += ce.dmgPct;
    }

    // 2. Weapon craftEffect
    if (weapon.craftEffect) {
        const ce = weapon.craftEffect;
        if (ce.swingPct) swingMultPct += ce.swingPct;
        if (ce.speedPct) moveSpeedPct += ce.speedPct;
        if (ce.armorPierce) armorPierce += ce.armorPierce;
        if (ce.kbPct) knockbackPct += ce.kbPct;
        if (ce.goldPct) goldPct += ce.goldPct;
        if (ce.slowPct) {
            slowPct = Math.max(slowPct, ce.slowPct);
            slowDuration = Math.max(slowDuration, ce.slowDuration || 2.5);
        }
        if (ce.manaOnHit) manaOnHit += ce.manaOnHit;
        if (ce.healOnHit) healOnHit += ce.healOnHit;
        if (ce.burnDps) {
            burnDps = Math.max(burnDps, ce.burnDps);
            burnDuration = Math.max(burnDuration, ce.burnDuration || 3.5);
        }
        if (ce.type === 'molten_core') {
            moltenShockwave = true;
        }
    }

    // 3. Weapon Runes (2 slots) & Armor Runes (2 slots)
    const seenRunes = new Set();
    const runeArrays = [];
    if (Array.isArray(profile.weaponRunes)) runeArrays.push(profile.weaponRunes);
    if (Array.isArray(profile.armorRunes)) runeArrays.push(profile.armorRunes);
    if (runeArrays.length === 0 && Array.isArray(profile.runes)) runeArrays.push(profile.runes);

    for (let a = 0; a < runeArrays.length; a++) {
        const arr = runeArrays[a];
        for (let i = 0; i < arr.length; i++) {
            const runeId = arr[i];
            if (!runeId || seenRunes.has(runeId)) continue;
            const runeDef = GameData.RUNES[runeId];
            if (!runeDef || !runeDef.stats) continue;
            seenRunes.add(runeId);
            const rs = runeDef.stats;
            if (rs.maxHpPct) maxHpPct += rs.maxHpPct;
            if (rs.hpRegenPct) hpRegenPct += rs.hpRegenPct;
            if (rs.moveSpeedPct) moveSpeedPct += rs.moveSpeedPct;
            if (rs.dashCdPct) dashCdPct += rs.dashCdPct;
            if (rs.maxManaPct) maxManaPct += rs.maxManaPct;
            if (rs.manaRegenPct) manaRegenPct += rs.manaRegenPct;
            if (rs.meleeDmgPct) meleeDmgPct += rs.meleeDmgPct;
            if (rs.knockbackPct) knockbackPct += rs.knockbackPct;
            if (rs.dmgReductionPct) dmgReductionPct += rs.dmgReductionPct;
            if (rs.gatherPowerPct) gatherPowerPct += rs.gatherPowerPct;
            if (rs.bonusGatherDrop) bonusGatherDrop += rs.bonusGatherDrop;
            if (rs.goldPct) goldPct += rs.goldPct;
            if (rs.dropLuckPct) dropLuckPct += rs.dropLuckPct;
        }
    }

    // 4. Weapon Enchantment
    const wEnch = profile.enchantment ? GameData.ENCHANTMENTS[profile.enchantment] : null;
    if (wEnch && wEnch.effect) {
        const ef = wEnch.effect;
        if (ef.type === 'burn') {
            burnDps = Math.max(burnDps, ef.dotDps || 14);
            burnDuration = Math.max(burnDuration, ef.duration || 3.5);
        } else if (ef.type === 'slow') {
            slowPct = Math.max(slowPct, ef.slowPct || 0.35);
            slowDuration = Math.max(slowDuration, ef.duration || 3.0);
            if (ef.bonusDmgPct) meleeDmgPct += ef.bonusDmgPct;
        } else if (ef.type === 'swift') {
            if (ef.turnSpdPct) turnSpdPct += ef.turnSpdPct;
            if (ef.swingMultPct) swingMultPct += ef.swingMultPct;
        } else if (ef.type === 'lifesteal') {
            lifestealPct += (ef.lifestealPct || 0.08);
        } else if (ef.type === 'chain_lightning') {
            chainLightning = {
                chainCount: ef.chainCount || 2,
                chainRange: ef.chainRange || 190,
                chainDmgPct: ef.chainDmgPct || 0.45,
                minSwingRatio: ef.minSwingRatio || 0.6
            };
        } else if (ef.type === 'crushing') {
            if (ef.dmgPct) meleeDmgPct += ef.dmgPct;
            if (ef.kbPct) knockbackPct += ef.kbPct;
            if (ef.stunDuration) stunDuration = Math.max(stunDuration, ef.stunDuration);
        }
    }

    // 5. Armor Enchantment
    const aEnch = profile.armorEnchantment ? GameData.ARMOR_ENCHANTMENTS[profile.armorEnchantment] : null;
    if (aEnch && aEnch.effect) {
        const ef = aEnch.effect;
        if (ef.thornsPct) thornsPct += ef.thornsPct;
        if (ef.maxHpPct) maxHpPct += ef.maxHpPct;
        if (ef.dmgReductionPct) dmgReductionPct += ef.dmgReductionPct;
        if (ef.moveSpeedPct) moveSpeedPct += ef.moveSpeedPct;
        if (ef.dashStaminaPct) dashStaminaPct += ef.dashStaminaPct;
        if (ef.hpRegenFlat) hpRegenFlat += ef.hpRegenFlat;
        if (ef.maxManaPct) maxManaPct += ef.maxManaPct;
        if (ef.manaCostPct) manaCostPct += ef.manaCostPct;
        if (ef.retaliateBurnDps) retaliateBurnDps = Math.max(retaliateBurnDps, ef.retaliateBurnDps);
        if (ef.armorFlat) defense += ef.armorFlat;
    }

    // 6. Skill Tree
    if (profile.skills && typeof profile.skills === 'object') {
        for (const [skillId, rawLvl] of Object.entries(profile.skills)) {
            const skillDef = GameData.SKILL_TREE_BY_ID[skillId];
            if (!skillDef || !skillDef.effect) continue;
            const sLvl = clamp(Math.floor(Number(rawLvl) || 0), 0, skillDef.maxLvl);
            if (sLvl <= 0) continue;
            const ef = skillDef.effect;
            if (ef.maxHpPct) maxHpPct += ef.maxHpPct * sLvl;
            if (ef.maxHpFlat) maxHpFlat += ef.maxHpFlat * sLvl;
            if (ef.hpRegenFlat) hpRegenFlat += ef.hpRegenFlat * sLvl;
            if (ef.armorFlat) defense += ef.armorFlat * sLvl;
            if (ef.dmgReductionPct) dmgReductionPct += ef.dmgReductionPct * sLvl;
            if (ef.kbResist) kbResist += ef.kbResist * sLvl;
            if (ef.maxManaPct) maxManaPct += ef.maxManaPct * sLvl;
            if (ef.maxManaFlat) maxManaFlat += ef.maxManaFlat * sLvl;
            if (ef.manaRegenPct) manaRegenPct += ef.manaRegenPct * sLvl;
            if (ef.spellDmgPct) spellDmgPct += ef.spellDmgPct * sLvl;
            if (ef.manaCostPct) manaCostPct += ef.manaCostPct * sLvl;
            if (ef.spellCdPct) spellCdPct += ef.spellCdPct * sLvl;
            if (ef.dmgPct) dmgPct += ef.dmgPct * sLvl;
            if (ef.meleeDmgPct) meleeDmgPct += ef.meleeDmgPct * sLvl;
            if (ef.turnSpdPct) turnSpdPct += ef.turnSpdPct * sLvl;
            if (ef.swingMultPct) swingMultPct += ef.swingMultPct * sLvl;
            if (ef.critChance) critChance += ef.critChance * sLvl;
            if (ef.knockbackPct) knockbackPct += ef.knockbackPct * sLvl;
            if (ef.moveSpeedPct) moveSpeedPct += ef.moveSpeedPct * sLvl;
            if (ef.maxStaminaFlat) maxStaminaFlat += ef.maxStaminaFlat * sLvl;
            if (ef.staminaRegenPct) staminaRegenPct += ef.staminaRegenPct * sLvl;
            if (ef.dashCdPct) dashCdPct += ef.dashCdPct * sLvl;
            if (ef.dashIframeFlat) dashIframeFlat += ef.dashIframeFlat * sLvl;
            if (ef.gatherPowerPct) gatherPowerPct += ef.gatherPowerPct * sLvl;
            if (ef.goldPct) goldPct += ef.goldPct * sLvl;
        }
    }

    return {
        maxHp: Math.max(50, Math.round((baseHp + maxHpFlat) * (1 + maxHpPct))),
        maxMana: Math.max(40, Math.round((baseMana + maxManaFlat) * (1 + maxManaPct))),
        maxStamina: Math.max(50, Math.round(baseStamina + maxStaminaFlat)),
        speed: Math.round(WORLD_CFG.PLAYER_BASE_SPEED * (1 + moveSpeedPct)),
        defense: Math.round(defense),
        dmgReduction: clamp(dmgReductionPct, 0, 0.72),
        kbResist: clamp(kbResist, 0, 0.90),

        meleeDmgMult: Number((levelDmgMult * (1 + dmgPct + meleeDmgPct)).toFixed(4)),
        spellDmgMult: Number((levelDmgMult * (1 + dmgPct + spellDmgPct)).toFixed(4)),
        swingMult: Number(((weapon.swingMult || 1) * (1 + swingMultPct)).toFixed(4)),
        turnSpd: Number(((weapon.turnSpd || 10) * (1 + turnSpdPct)).toFixed(3)),
        knockbackMult: Number((1 + knockbackPct).toFixed(4)),
        critChance: clamp(critChance, 0, 0.75),
        critMult: 1.75,
        armorPierce: clamp(armorPierce, 0, 0.75),

        hpRegen: Number(((WORLD_CFG.PLAYER_HP_REGEN + hpRegenFlat) * (1 + hpRegenPct)).toFixed(3)),
        manaRegen: Number((WORLD_CFG.PLAYER_MANA_REGEN * (1 + manaRegenPct)).toFixed(3)),
        staminaRegen: Number((WORLD_CFG.PLAYER_STAMINA_REGEN * (1 + staminaRegenPct)).toFixed(3)),

        dashCd: Number(Math.max(0.28, WORLD_CFG.DASH_COOLDOWN * (1 + dashCdPct)).toFixed(3)),
        dashStaminaCost: Math.max(8, Math.round(WORLD_CFG.DASH_STAMINA_COST * (1 + dashStaminaPct))),
        dashIframeDuration: Number((WORLD_CFG.DASH_IFRAME_DURATION + dashIframeFlat).toFixed(3)),
        manaCostMult: Number(Math.max(0.35, 1 + manaCostPct).toFixed(4)),
        spellCdMult: Number(Math.max(0.35, 1 + spellCdPct).toFixed(4)),

        gatherPowerMult: Number((1 + gatherPowerPct).toFixed(4)),
        bonusGatherDrop,
        goldMult: Number((1 + goldPct).toFixed(4)),
        dropLuckMult: Number((1 + dropLuckPct).toFixed(4)),

        // Procs & status effects
        burnDps,
        burnDuration,
        slowPct,
        slowDuration,
        lifestealPct,
        manaOnHit,
        healOnHit,
        chainLightning,
        stunDuration,
        moltenShockwave,
        thornsPct,
        retaliateSlowPct,
        retaliateBurnDps
    };
}

// =========================================================================
// 3. LOBBY WORLD CLASS (PER-LOBBY AUTHORITATIVE RPG SIMULATION)
// =========================================================================

class LobbyWorld {
    constructor(lobbyId, options = {}) {
        this.lobbyId = lobbyId;
        this.worldSeed = (options.worldSeed != null
            ? options.worldSeed
            : (Math.floor(Math.random() * 0x7fffffff) + 1)) >>> 0;

        this.onEvent = typeof options.onEvent === 'function' ? options.onEvent : (() => {});
        this.onClientPacket = typeof options.onClientPacket === 'function' ? options.onClientPacket : (() => {});

        this.worldTime = 0;
        this._nextEnemyId = 1;
        this._nextProjId = 1;
        this._nextDropId = 1;
        this._nextTradeId = 1;
        this._dungeonResetCounts = { desert: 0, snow: 0, elf: 0, magma: 0 };

        this.players = new Map(); // clientId -> RuntimePlayer
        this.trades = new Map();  // tradeId -> TradeSession

        // Reusable Spatial Hash Grids (cellSize = 200)
        this._enemyGrid = new SpatialHashGrid(200);
        this._playerGrid = new SpatialHashGrid(200);
        this._queryScratch = [];

        // Generate deterministic overworld
        this.overworldLayout = DungeonGen.generateOverworld(this.worldSeed);
        this.zones = new Map();
        this._initOverworldZone();
    }

    // ---------------------------------------------------------------------
    // ZONE INITIALIZATION & LAZY DUNGEON INSTANCING
    // ---------------------------------------------------------------------

    _initOverworldZone() {
        const resourceNodes = new Map();
        const nodes = this.overworldLayout.resourceNodes;
        for (let i = 0; i < nodes.length; i++) {
            const n = nodes[i];
            const def = GameData.RESOURCE_NODE_TYPES[n.type];
            const maxHp = def ? def.maxHp : 50;
            resourceNodes.set(n.id, {
                id: n.id,
                type: n.type,
                kind: n.kind,
                biome: n.biome,
                x: n.x,
                y: n.y,
                r: n.r,
                hp: maxHp,
                maxHp,
                depleted: false,
                respawnTimer: 0
            });
        }

        const biomeSpawners = this.overworldLayout.biomeSpawns.map((sp) => ({
            id: sp.id,
            biome: sp.biome,
            enemyType: sp.enemyType,
            x: sp.x,
            y: sp.y,
            radius: sp.radius || 220,
            enemyId: null,
            respawnTimer: 0
        }));

        const zone = {
            id: 'overworld',
            isDungeon: false,
            seed: this.worldSeed,
            layout: this.overworldLayout,
            walls: this.overworldLayout.walls,
            fountain: this.overworldLayout.fountain,
            enemies: new Map(),
            projectiles: new Map(),
            drops: new Map(),
            resourceNodes,
            biomeSpawners,
            pots: new Map(),
            hazards: [],
            elapsed: 0,
            cleared: false,
            spawnerTickAcc: 0
        };

        this.zones.set('overworld', zone);

        // Initial overworld monster population
        for (let i = 0; i < biomeSpawners.length; i++) {
            this._spawnFromBiomeAnchor(zone, biomeSpawners[i]);
        }
    }

    _spawnFromBiomeAnchor(zone, spawner) {
        let type = spawner.enemyType;
        // Occasional exciting overworld elite spawns
        if (spawner.biome === 'grasslands' && type === 'slime' && Math.random() < 0.08) {
            type = 'king_slime';
        } else if (spawner.biome === 'desert' && type === 'rock_person' && Math.random() < 0.12) {
            type = 'rock_giant';
        } else if (spawner.biome === 'desert' && type === 'goblin' && Math.random() < 0.25) {
            type = 'goblin_brute';
        } else if (spawner.biome === 'magma' && Math.random() < 0.28) {
            type = 'troll';
        }

        const angle = Math.random() * Math.PI * 2;
        const dist = Math.random() * Math.min(110, spawner.radius * 0.5);
        const sx = spawner.x + Math.cos(angle) * dist;
        const sy = spawner.y + Math.sin(angle) * dist;
        if (GameData.isInTown(sx, sy)) return null;

        const enemy = this._spawnEnemy(zone, type, sx, sy, { spawnerId: spawner.id });
        if (enemy) {
            spawner.enemyId = enemy.id;
            spawner.respawnTimer = 0;
        }
        return enemy;
    }

    ensureDungeon(dungeonId, forceReset = false) {
        if (!DUNGEON_ID_SET.has(dungeonId)) return null;
        const existing = this.zones.get(dungeonId);
        if (existing && !forceReset) {
            return existing;
        }

        if (forceReset) {
            this._dungeonResetCounts[dungeonId] = (this._dungeonResetCounts[dungeonId] || 0) + 1;
        }
        const resetCount = this._dungeonResetCounts[dungeonId] || 0;
        const dungeonSeed = ((this.worldSeed + resetCount * 7919 + dungeonId.charCodeAt(0) * 131) >>> 0);
        const layout = DungeonGen.generateDungeon(dungeonId, dungeonSeed);

        const pots = new Map();
        if (Array.isArray(layout.pots)) {
            for (let i = 0; i < layout.pots.length; i++) {
                const pt = layout.pots[i];
                pots.set(pt.id, {
                    id: pt.id,
                    x: pt.x,
                    y: pt.y,
                    variant: pt.variant || 'clay',
                    hp: pt.hp || 20,
                    maxHp: pt.hp || 20,
                    broken: false
                });
            }
        }

        const zone = {
            id: dungeonId,
            isDungeon: true,
            seed: dungeonSeed,
            layout,
            walls: layout.walls,
            fountain: null,
            enemies: new Map(),
            projectiles: new Map(),
            drops: new Map(),
            resourceNodes: new Map(),
            biomeSpawners: [],
            pots,
            hazards: layout.hazards || [],
            elapsed: 0,
            cleared: false,
            bossDefeated: false,
            emptyClearTimer: 0,
            // Snow 4-wave state
            waveIndex: -1,
            waveState: 'idle', // 'idle' | 'active' | 'countdown' | 'cleared'
            waveCountdown: 0,
            waveTotal: Array.isArray(layout.waves) ? layout.waves.length : 0,
            waveLabel: ''
        };

        this.zones.set(dungeonId, zone);

        // Populate non-wave dungeons immediately (Desert, Elf, Magma)
        if (dungeonId !== 'snow') {
            if (Array.isArray(layout.enemySpawns)) {
                for (let i = 0; i < layout.enemySpawns.length; i++) {
                    const sp = layout.enemySpawns[i];
                    this._spawnEnemy(zone, sp.enemyType, sp.x, sp.y);
                }
            }
            if (layout.bossSpawn) {
                this._spawnEnemy(zone, layout.bossSpawn.enemyType, layout.bossSpawn.x, layout.bossSpawn.y);
            }
        }

        return zone;
    }

    _spawnEnemy(zone, enemyType, x, y, opts = {}) {
        const def = GameData.ENEMIES[enemyType];
        if (!def) return null;

        const id = `e_${this._nextEnemyId++}`;
        const enemy = {
            id,
            type: def.id,
            name: def.name,
            isBoss: Boolean(def.isBoss),
            isAlly: Boolean(def.isAlly || opts.isAlly),
            ownerId: opts.ownerId || null,
            lifeTimer: opts.duration != null ? opts.duration : null,
            spawnerId: opts.spawnerId || null,

            x,
            y,
            homeX: x,
            homeY: y,
            vx: 0,
            vy: 0,
            angle: 0,
            r: def.size,
            size: def.size,

            hp: def.hp,
            maxHp: def.hp,
            dmg: def.dmg,
            speed: def.speed,
            armor: def.armor || 0,
            kbResist: def.kbResist || 0,

            attackType: def.attackType,
            attackRange: def.attackRange || 50,
            aggroRange: def.aggroRange || 340,
            attackCdBase: def.attackCd || 1.2,
            attackCd: Math.random() * 0.4,
            specialCd: 2.5,
            specialCd2: 4.5,
            bounceTimer: Math.random() * 0.6,
            chargeTimer: 0,
            chargeAngle: 0,
            spiralAngle: 0,
            phase: 1,
            summonedAdds: false,
            attackingTimer: 0,

            // Status effects
            burnDps: 0,
            burnTimer: 0,
            burnTickAcc: 0,
            burnSourceId: null,
            slowPct: 0,
            slowTimer: 0,
            stunTimer: 0,

            lastHitBy: null,
            contributors: new Set()
        };

        zone.enemies.set(id, enemy);
        return enemy;
    }

    _startSnowWave(zone, waveIdx) {
        const waves = zone.layout.waves;
        if (!Array.isArray(waves) || waveIdx < 0 || waveIdx >= waves.length) return;

        const wave = waves[waveIdx];
        zone.waveIndex = waveIdx;
        zone.waveState = 'active';
        zone.waveCountdown = 0;
        zone.waveLabel = wave.label || `Wave ${wave.wave}`;

        if (Array.isArray(wave.enemies)) {
            for (let i = 0; i < wave.enemies.length; i++) {
                const entry = wave.enemies[i];
                this._spawnEnemy(zone, entry.enemyType, entry.x, entry.y);
            }
        }

        this.onEvent(zone.id, {
            type: 'combat_fx',
            kind: 'wave_banner',
            dungeonId: zone.id,
            wave: wave.wave,
            totalWaves: waves.length,
            label: zone.waveLabel,
            isBossWave: Boolean(wave.isBossWave),
            incoming: false
        });
    }

    // ---------------------------------------------------------------------
    // PLAYER LIFECYCLE
    // ---------------------------------------------------------------------

    addPlayer(clientId, info = {}) {
        const profile = sanitizeProfile(info.saveData || null);
        const stats = computeDerivedStats(profile);

        // Spawn cleanly in Town Plaza south of the fountain (fountain is at 0,0 r=54)
        const angle = (this.players.size * 1.1) % (Math.PI * 2);
        const spawnX = Math.round(Math.cos(angle) * 45);
        const spawnY = Math.round(115 + Math.sin(angle) * 28);

        const player = {
            id: clientId,
            name: info.name || `Hero_${String(clientId).slice(0, 4)}`,
            color: info.color || '#38bdf8',
            zone: 'overworld',
            x: spawnX,
            y: spawnY,
            r: WORLD_CFG.PLAYER_SIZE,
            vx: 0,
            vy: 0,
            inputDx: 0,
            inputDy: 0,
            angle: 0,
            swingAngle: 0,
            swingSpeed: 0,
            activeTool: 'weapon', // 'weapon' | 'pickaxe' | 'axe'

            hp: stats.maxHp,
            mana: stats.maxMana,
            stamina: stats.maxStamina,
            dead: false,

            dashTimer: 0,
            dashCooldown: 0,
            dashAngle: 0,
            invulnTimer: 1.0,
            hurtTimer: 0,
            geyserTickCd: 0,
            consumableCooldown: 0,
            spellCooldowns: Object.create(null),

            // Status effects on player
            burnDps: 0,
            burnTimer: 0,
            burnTickAcc: 0,
            slowPct: 0,
            slowTimer: 0,

            // Rate-limit tracking per target
            lastHitMap: new Map(),
            lastClientPosTime: 0,

            profile,
            stats
        };

        this.players.set(clientId, player);
        return player;
    }

    removePlayer(clientId) {
        const player = this.players.get(clientId);
        if (!player) return null;

        // Cancel any active or pending trade involving this player
        this.cancelTrade(clientId, null, 'Player left the game.');

        // Despawn this player's allied summons in all zones
        for (const zone of this.zones.values()) {
            for (const [eid, enemy] of zone.enemies) {
                if (enemy.isAlly && enemy.ownerId === clientId) {
                    zone.enemies.delete(eid);
                }
            }
        }

        const exported = cloneJson(player.profile);
        this.players.delete(clientId);
        return exported;
    }

    getPlayer(clientId) {
        return this.players.get(clientId) || null;
    }

    exportPlayerProfile(clientId) {
        const p = this.players.get(clientId);
        return p ? cloneJson(p.profile) : null;
    }

    updatePlayerIdentity(clientId, name, color) {
        const p = this.players.get(clientId);
        if (!p) return;
        if (name) p.name = name;
        if (color) p.color = color;
    }

    getZonePlayerIds(zoneId) {
        const ids = [];
        for (const p of this.players.values()) {
            if (p.zone === zoneId) ids.push(p.id);
        }
        return ids;
    }

    getActiveZoneIds() {
        const set = new Set();
        for (const p of this.players.values()) {
            set.add(p.zone);
        }
        return Array.from(set);
    }

    _sendProfileSync(player) {
        this.onClientPacket(player.id, {
            type: 'profile_update',
            profile: cloneJson(player.profile),
            stats: Object.assign({}, player.stats),
            hp: Math.round(player.hp),
            mana: Math.round(player.mana),
            stamina: Math.round(player.stamina)
        });
    }

    _sendToast(clientId, text, tone = 'info') {
        this.onClientPacket(clientId, {
            type: 'toast',
            text,
            tone
        });
    }

    _recomputeStats(player, healDelta = false) {
        const oldMaxHp = player.stats ? player.stats.maxHp : WORLD_CFG.PLAYER_BASE_HP;
        const oldMaxMana = player.stats ? player.stats.maxMana : WORLD_CFG.PLAYER_BASE_MANA;
        player.stats = computeDerivedStats(player.profile);
        if (healDelta && player.stats.maxHp > oldMaxHp) {
            player.hp += (player.stats.maxHp - oldMaxHp);
        }
        if (healDelta && player.stats.maxMana > oldMaxMana) {
            player.mana += (player.stats.maxMana - oldMaxMana);
        }
        player.hp = clamp(player.hp, 0, player.stats.maxHp);
        player.mana = clamp(player.mana, 0, player.stats.maxMana);
        player.stamina = clamp(player.stamina, 0, player.stats.maxStamina);
    }

    // ---------------------------------------------------------------------
    // MOVEMENT, TOOL MODE & DUNGEON PORTALS
    // ---------------------------------------------------------------------

    handlePlayerMove(clientId, msg) {
        const p = this.players.get(clientId);
        if (!p || p.dead) return;
        const zone = this.zones.get(p.zone);
        if (!zone) return;

        const rawAngle = (typeof msg.angle === 'number' && Number.isFinite(msg.angle))
            ? msg.angle
            : ((typeof msg.r === 'number' && Number.isFinite(msg.r)) ? msg.r : msg.aimAngle);
        if (typeof rawAngle === 'number' && Number.isFinite(rawAngle)) {
            p.angle = rawAngle;
            p.swingAngle = rawAngle;
        }
        if (typeof msg.swingAngle === 'number' && Number.isFinite(msg.swingAngle)) {
            p.swingAngle = msg.swingAngle;
        }
        const rawSwingSpd = msg.swingSpeed ?? msg.swingVel;
        if (typeof rawSwingSpd === 'number' && Number.isFinite(rawSwingSpd)) {
            p.swingSpeed = rawSwingSpd;
        }
        const toolMode = msg.activeTool || msg.activeSlot;
        if (toolMode === 'weapon' || toolMode === 'pickaxe' || toolMode === 'axe') {
            p.activeTool = toolMode;
        }

        if (typeof msg.x === 'number' && typeof msg.y === 'number' && Number.isFinite(msg.x) && Number.isFinite(msg.y)) {
            const now = Date.now();
            const dtSec = p.lastClientPosTime > 0 ? clamp((now - p.lastClientPosTime) / 1000, 0.016, 0.5) : 0.1;
            p.lastClientPosTime = now;

            // Generous anti-teleport speed ceiling (allows dash + lag spikes smoothly)
            const maxSpeed = Math.max(p.stats.speed, WORLD_CFG.DASH_SPEED) * 1.85;
            const maxStep = Math.max(140, maxSpeed * dtSec + 90);
            const dx = msg.x - p.x;
            const dy = msg.y - p.y;
            const dist = Math.hypot(dx, dy);

            if (dist <= maxStep) {
                p.x = msg.x;
                p.y = msg.y;
            } else if (dist < 1400) {
                const scale = maxStep / dist;
                p.x += dx * scale;
                p.y += dy * scale;
            }

            if (p.zone === 'overworld') {
                const lim = WORLD_CFG.OVERWORLD_LIMIT - 40;
                p.x = clamp(p.x, -lim, lim);
                p.y = clamp(p.y, -lim, lim);
            }
            DungeonGen.resolveCircleWalls(p, zone.walls, zone.fountain);

            if (typeof msg.vx === 'number' && Number.isFinite(msg.vx)) p.vx = msg.vx;
            if (typeof msg.vy === 'number' && Number.isFinite(msg.vy)) p.vy = msg.vy;
            p.inputDx = 0;
            p.inputDy = 0;
        } else if (typeof msg.dx === 'number' || typeof msg.dy === 'number') {
            p.inputDx = clamp(Number(msg.dx) || 0, -1, 1);
            p.inputDy = clamp(Number(msg.dy) || 0, -1, 1);
        }
    }

    handleSetToolMode(clientId, msg) {
        const p = this.players.get(clientId);
        if (!p) return;
        const mode = msg.mode || msg.activeTool;
        if (mode === 'weapon' || mode === 'pickaxe' || mode === 'axe') {
            p.activeTool = mode;
        }
    }

    handleEnterDungeon(clientId, msg) {
        const p = this.players.get(clientId);
        if (!p || p.dead) return;
        const dungeonId = msg.dungeonId || msg.zone;
        if (!DUNGEON_ID_SET.has(dungeonId)) {
            this._sendToast(clientId, 'Unknown dungeon portal.', 'error');
            return;
        }
        if (p.zone === dungeonId) return;

        // If dungeon was already cleared and empty, generate a fresh instance
        const existing = this.zones.get(dungeonId);
        const shouldReset = existing && existing.cleared && this.getZonePlayerIds(dungeonId).length === 0;
        const zone = this.ensureDungeon(dungeonId, shouldReset);
        if (!zone) return;

        const spread = (this.getZonePlayerIds(dungeonId).length % 5) * 18;
        p.zone = dungeonId;
        p.x = zone.layout.spawn.x + Math.cos(spread) * 20;
        p.y = zone.layout.spawn.y + Math.sin(spread) * 20;
        p.vx = 0;
        p.vy = 0;
        p.invulnTimer = Math.max(p.invulnTimer, 1.2);
        p.lastClientPosTime = Date.now();
        DungeonGen.resolveCircleWalls(p, zone.walls, null);

        // Snow Cavern starts Wave 1 immediately when first player enters!
        if (dungeonId === 'snow' && zone.waveState === 'idle' && !zone.cleared) {
            this._startSnowWave(zone, 0);
        }

        this.onClientPacket(clientId, {
            type: 'zone_changed',
            zone: dungeonId,
            dungeonId,
            dungeonSeed: zone.seed,
            worldSeed: this.worldSeed,
            dungeonName: zone.layout.name,
            spawn: { x: Math.round(p.x), y: Math.round(p.y) },
            cleared: zone.cleared,
            snapshot: this.getZoneSnapshot(dungeonId)
        });
    }

    handleExitDungeon(clientId) {
        const p = this.players.get(clientId);
        if (!p || p.zone === 'overworld') return;

        const prevDungeon = p.zone;
        const dungeonDef = GameData.DUNGEONS[prevDungeon];
        let exitX = 0;
        let exitY = 120;
        if (dungeonDef && dungeonDef.portalPos) {
            // Place player safely 140px toward town from the portal
            const px = dungeonDef.portalPos.x;
            const py = dungeonDef.portalPos.y;
            const len = Math.hypot(px, py) || 1;
            exitX = Math.round(px - (px / len) * 140);
            exitY = Math.round(py - (py / len) * 140);
        }

        p.zone = 'overworld';
        p.x = exitX;
        p.y = exitY;
        p.vx = 0;
        p.vy = 0;
        p.invulnTimer = Math.max(p.invulnTimer, 1.0);
        p.lastClientPosTime = Date.now();

        this.onClientPacket(clientId, {
            type: 'zone_changed',
            zone: 'overworld',
            worldSeed: this.worldSeed,
            spawn: { x: p.x, y: p.y },
            snapshot: this.getZoneSnapshot('overworld')
        });
    }

    handleResetDungeon(clientId, msg) {
        const p = this.players.get(clientId);
        if (!p) return;
        const dungeonId = msg.dungeonId || (p.zone !== 'overworld' ? p.zone : null);
        if (!DUNGEON_ID_SET.has(dungeonId)) {
            this._sendToast(clientId, 'Invalid dungeon to reset.', 'error');
            return;
        }

        const existing = this.zones.get(dungeonId);
        const insideIds = this.getZonePlayerIds(dungeonId);
        if (existing && !existing.cleared && insideIds.length > 0) {
            this._sendToast(clientId, 'Clear the dungeon or leave first before resetting!', 'warn');
            return;
        }

        const freshZone = this.ensureDungeon(dungeonId, true);
        // Reposition anyone currently inside to the fresh spawn
        for (let i = 0; i < insideIds.length; i++) {
            const member = this.players.get(insideIds[i]);
            if (!member) continue;
            member.x = freshZone.layout.spawn.x + (i % 3) * 18;
            member.y = freshZone.layout.spawn.y;
            member.invulnTimer = Math.max(member.invulnTimer, 1.2);
            member.lastClientPosTime = Date.now();
            this.onClientPacket(member.id, {
                type: 'zone_changed',
                zone: dungeonId,
                dungeonId,
                dungeonSeed: freshZone.seed,
                worldSeed: this.worldSeed,
                dungeonName: freshZone.layout.name,
                spawn: { x: Math.round(member.x), y: Math.round(member.y) },
                cleared: false,
                snapshot: this.getZoneSnapshot(dungeonId)
            });
        }

        if (dungeonId === 'snow' && insideIds.length > 0) {
            this._startSnowWave(freshZone, 0);
        }

        this.onEvent('*', {
            type: 'toast',
            text: `${freshZone.layout.name} has been reset!`,
            tone: 'info'
        });
    }

    handleRespawn(clientId) {
        const p = this.players.get(clientId);
        if (!p) return;
        this._respawnPlayerInTown(p);
    }

    _respawnPlayerInTown(player) {
        const wasDungeon = player.zone !== 'overworld';
        player.zone = 'overworld';
        player.dead = false;
        player.x = 0;
        player.y = 115;
        player.vx = 0;
        player.vy = 0;
        player.hp = player.stats.maxHp;
        player.mana = player.stats.maxMana;
        player.stamina = player.stats.maxStamina;
        player.burnTimer = 0;
        player.slowTimer = 0;
        player.invulnTimer = 2.0;
        player.lastClientPosTime = Date.now();

        if (wasDungeon) {
            this.onClientPacket(player.id, {
                type: 'zone_changed',
                zone: 'overworld',
                worldSeed: this.worldSeed,
                spawn: { x: player.x, y: player.y },
                snapshot: this.getZoneSnapshot('overworld')
            });
        }
        this._sendProfileSync(player);
    }

    // ---------------------------------------------------------------------
    // ZERO-LAG EVENT-DRIVEN COMBAT: DASH, MELEE, GATHERING, POTS, SPELLS
    // ---------------------------------------------------------------------

    handleDash(clientId, msg = {}) {
        const p = this.players.get(clientId);
        if (!p || p.dead) return;
        if (p.dashCooldown > 0) return;

        const cost = p.stats.dashStaminaCost;
        if (p.stamina < cost) return;

        let angle = p.angle;
        const dx = Number(msg.dx) || 0;
        const dy = Number(msg.dy) || 0;
        if (dx !== 0 || dy !== 0) {
            angle = Math.atan2(dy, dx);
        } else if (typeof msg.aimAngle === 'number' && Number.isFinite(msg.aimAngle)) {
            angle = msg.aimAngle;
        } else if (typeof msg.angle === 'number' && Number.isFinite(msg.angle)) {
            angle = msg.angle;
        }

        p.stamina = Math.max(0, p.stamina - cost);
        p.dashCooldown = p.stats.dashCd;
        p.dashTimer = WORLD_CFG.DASH_DURATION;
        p.invulnTimer = Math.max(p.invulnTimer, p.stats.dashIframeDuration);
        p.dashAngle = angle;

        // ZERO-LAG broadcast of dash FX!
        this.onEvent(p.zone, {
            type: 'player_dash_fx',
            playerId: clientId,
            x: Math.round(p.x),
            y: Math.round(p.y),
            angle: Number(angle.toFixed(3)),
            duration: WORLD_CFG.DASH_DURATION,
            iframeDuration: p.stats.dashIframeDuration,
            color: p.color
        });
    }

    _checkTargetCooldown(player, key, cooldownMs) {
        const now = Date.now();
        const prev = player.lastHitMap.get(key) || 0;
        if (now - prev < cooldownMs) return false;
        player.lastHitMap.set(key, now);
        if (player.lastHitMap.size > 64) {
            for (const [k, ts] of player.lastHitMap) {
                if (now - ts > 3000) player.lastHitMap.delete(k);
            }
        }
        return true;
    }

    _getActiveCombatItem(player, toolOverride) {
        const mode = toolOverride || player.activeTool || 'weapon';
        if (mode === 'pickaxe') {
            const tool = GameData.TOOLS[player.profile.pickaxe] || GameData.TOOLS.wood_pickaxe;
            return { mode: 'pickaxe', item: tool, reach: tool.reach || 68, isWeapon: false };
        }
        if (mode === 'axe') {
            const tool = GameData.TOOLS[player.profile.axe] || GameData.TOOLS.wood_axe;
            return { mode: 'axe', item: tool, reach: tool.reach || 68, isWeapon: false };
        }
        const weapon = GameData.WEAPONS[player.profile.weapon] || GameData.WEAPONS.basic_sword;
        return { mode: 'weapon', item: weapon, reach: weapon.reach || 64, isWeapon: true };
    }

    handleMeleeHit(clientId, msg = {}) {
        const p = this.players.get(clientId);
        if (!p || p.dead) return;

        // Support unified routing if client passes nodeId / potId / targetKind through melee_hit
        const kind = msg.targetKind || msg.targetType;
        if (kind === 'node' || kind === 'resource' || msg.nodeId) {
            return this.handleGatherHit(clientId, {
                nodeId: msg.nodeId || msg.targetId,
                activeTool: msg.activeTool || msg.activeSlot
            });
        }
        if (kind === 'pot' || msg.potId) {
            return this.handlePotHit(clientId, {
                potId: msg.potId || msg.targetId,
                activeTool: msg.activeTool || msg.activeSlot
            });
        }

        const zone = this.zones.get(p.zone);
        if (!zone) return;

        const targetId = msg.targetId || msg.enemyId;
        const enemy = zone.enemies.get(targetId);
        if (!enemy || enemy.hp <= 0 || enemy.isAlly) return;

        if (!this._checkTargetCooldown(p, `e:${enemy.id}`, 125)) return;

        const active = this._getActiveCombatItem(p, msg.activeTool || msg.activeSlot);
        // Generous ping tolerance: reach + targetSize + 75px
        const maxDist = active.reach + enemy.size + 75;
        const dx = enemy.x - p.x;
        const dy = enemy.y - p.y;
        const dist = Math.hypot(dx, dy);
        if (dist > maxDist) return;

        // Normalize swing speed (accepts either normalized 0..1.8 ratio OR raw angular rad/s)
        let rawSwing = Number(msg.swingRatio ?? msg.swingPower ?? msg.swingSpeed ?? 0.75);
        if (!Number.isFinite(rawSwing) || rawSwing <= 0) rawSwing = 0.75;
        const normSwing = rawSwing > 2.5 ? clamp(rawSwing / 10, 0.35, 1.65) : clamp(rawSwing, 0.3, 1.65);

        const stats = p.stats;
        const baseDmg = active.item.dmg || 10;
        const swingBonus = 0.65 + 0.55 * normSwing * (active.isWeapon ? stats.swingMult : 1.0);
        let rawDmg = baseDmg * swingBonus * stats.meleeDmgMult;

        // Critical strike roll
        const isCrit = Math.random() < stats.critChance;
        if (isCrit) rawDmg *= stats.critMult;

        // Armor mitigation with Tempered Steel armor pierce
        const effectiveArmor = (enemy.armor || 0) * (1 - (active.isWeapon ? stats.armorPierce : 0));
        const finalDmg = Math.max(Math.ceil(rawDmg * 0.25), Math.round(rawDmg - effectiveArmor));

        enemy.hp -= finalDmg;
        enemy.lastHitBy = clientId;
        enemy.contributors.add(clientId);

        // Knockback
        const hitAngle = dist > 0.001 ? Math.atan2(dy, dx) : p.angle;
        const kbBase = (active.item.kb || 150) * (active.isWeapon ? stats.knockbackMult : 0.75);
        const kbForce = kbBase * (1 - (enemy.kbResist || 0));
        enemy.vx += Math.cos(hitAngle) * kbForce;
        enemy.vy += Math.sin(hitAngle) * kbForce;

        // Apply Weapon Craft Effects & Enchantments on hit
        const procs = [];
        let chainTargets = null;

        if (active.isWeapon) {
            if (stats.burnDps > 0) {
                enemy.burnDps = Math.max(enemy.burnDps, stats.burnDps);
                enemy.burnTimer = Math.max(enemy.burnTimer, stats.burnDuration || 3.5);
                enemy.burnSourceId = clientId;
                procs.push('burn');
            }
            if (stats.slowPct > 0) {
                enemy.slowPct = Math.max(enemy.slowPct, stats.slowPct);
                enemy.slowTimer = Math.max(enemy.slowTimer, stats.slowDuration || 2.5);
                procs.push('slow');
            }
            if (stats.lifestealPct > 0) {
                const heal = Math.max(1, Math.round(finalDmg * stats.lifestealPct));
                p.hp = Math.min(stats.maxHp, p.hp + heal);
                procs.push('lifesteal');
            }
            if (stats.manaOnHit > 0) {
                p.mana = Math.min(stats.maxMana, p.mana + stats.manaOnHit);
                procs.push('mana_hit');
            }
            if (stats.healOnHit > 0) {
                p.hp = Math.min(stats.maxHp, p.hp + stats.healOnHit);
            }
            if (stats.stunDuration > 0) {
                enemy.stunTimer = Math.max(enemy.stunTimer, stats.stunDuration);
                procs.push('stun');
            }

            // Stormcaller Chain Lightning (`ench_shock`)
            if (stats.chainLightning && normSwing >= stats.chainLightning.minSwingRatio) {
                const cl = stats.chainLightning;
                const nearby = [];
                this._populateEnemyGridForZone(zone);
                this._enemyGrid.queryRadius(enemy.x, enemy.y, cl.chainRange, nearby);

                chainTargets = [];
                for (let i = 0; i < nearby.length && chainTargets.length < cl.chainCount; i++) {
                    const other = nearby[i];
                    if (other.id === enemy.id || other.isAlly || other.hp <= 0) continue;
                    const chainDmg = Math.max(1, Math.round(finalDmg * cl.chainDmgPct));
                    other.hp -= chainDmg;
                    other.lastHitBy = clientId;
                    other.contributors.add(clientId);
                    chainTargets.push({ id: other.id, x: Math.round(other.x), y: Math.round(other.y), dmg: chainDmg });
                    if (other.hp <= 0) {
                        this._handleEnemyDeath(zone, other, clientId);
                    }
                }
                if (chainTargets.length > 0) procs.push('chain_lightning');
            }

            // Ignisite Dragon Slayer fiery shockwave on heavy swing
            if (stats.moltenShockwave && normSwing >= 0.9) {
                const splash = [];
                this._populateEnemyGridForZone(zone);
                this._enemyGrid.queryRadius(enemy.x, enemy.y, 125, splash);
                for (let i = 0; i < splash.length; i++) {
                    const other = splash[i];
                    if (other.id === enemy.id || other.isAlly || other.hp <= 0) continue;
                    const sDmg = Math.max(1, Math.round(finalDmg * 0.35));
                    other.hp -= sDmg;
                    other.burnDps = Math.max(other.burnDps, stats.burnDps);
                    other.burnTimer = Math.max(other.burnTimer, 3.0);
                    other.burnSourceId = clientId;
                    other.contributors.add(clientId);
                    if (other.hp <= 0) {
                        this._handleEnemyDeath(zone, other, clientId);
                    }
                }
                procs.push('molten_shockwave');
            }
        }

        const killed = enemy.hp <= 0;

        // ZERO-LAG combat FX broadcast!
        this.onEvent(p.zone, {
            type: 'combat_fx',
            kind: 'melee_hit',
            attackerId: clientId,
            targetId: enemy.id,
            x: Math.round(enemy.x),
            y: Math.round(enemy.y),
            dmg: finalDmg,
            isCrit,
            killed,
            angle: Number(hitAngle.toFixed(3)),
            enchant: active.isWeapon ? p.profile.enchantment : null,
            craftEffect: (active.isWeapon && active.item.craftEffect) ? active.item.craftEffect.type : null,
            procs,
            chainTargets
        });

        if (killed) {
            this._handleEnemyDeath(zone, enemy, clientId);
        }
    }

    handleGatherHit(clientId, msg = {}) {
        const p = this.players.get(clientId);
        if (!p || p.dead || p.zone !== 'overworld') return;

        const zone = this.zones.get('overworld');
        const nodeId = msg.nodeId || msg.targetId;
        const node = zone.resourceNodes.get(nodeId);
        if (!node || node.depleted) return;

        if (!this._checkTargetCooldown(p, `n:${node.id}`, 150)) return;

        const nodeDef = GameData.RESOURCE_NODE_TYPES[node.type];
        if (!nodeDef) return;

        const active = this._getActiveCombatItem(p, msg.activeTool);
        const maxDist = active.reach + node.r + 75;
        if (Math.hypot(node.x - p.x, node.y - p.y) > maxDist) return;

        const isOre = node.kind === 'ore';
        const expectedMode = isOre ? 'pickaxe' : 'axe';
        const matchingToolId = isOre ? p.profile.pickaxe : p.profile.axe;
        const matchingTool = GameData.TOOLS[matchingToolId] || (isOre ? GameData.TOOLS.wood_pickaxe : GameData.TOOLS.wood_axe);
        const usingMatchingTool = active.mode === expectedMode;

        // Tool tier check
        const effectiveTier = usingMatchingTool ? active.item.tier : matchingTool.tier;
        if (effectiveTier < nodeDef.minTier) {
            const neededLabel = isOre ? 'Pickaxe' : 'Axe';
            this._sendToast(
                clientId,
                `Requires a Tier ${nodeDef.minTier} ${neededLabel} to gather ${nodeDef.name}!`,
                'warn'
            );
            this.onEvent(p.zone, {
                type: 'combat_fx',
                kind: 'gather_blocked',
                playerId: clientId,
                nodeId: node.id,
                x: node.x,
                y: node.y
            });
            return;
        }

        // Matching tool deals full tool.power * gatherPowerMult; weapon/wrong tool deals 35%
        const rawPower = matchingTool.power * p.stats.gatherPowerMult;
        const gatherDmg = Math.max(2, Math.round(usingMatchingTool ? rawPower : rawPower * 0.35));

        node.hp -= gatherDmg;
        const depleted = node.hp <= 0;

        this.onEvent(p.zone, {
            type: 'combat_fx',
            kind: 'gather_hit',
            playerId: clientId,
            nodeId: node.id,
            nodeType: node.type,
            x: node.x,
            y: node.y,
            dmg: gatherDmg,
            hp: Math.max(0, node.hp),
            maxHp: node.maxHp,
            depleted,
            matchedTool: usingMatchingTool,
            color: nodeDef.accentColor
        });

        if (depleted) {
            node.hp = 0;
            node.depleted = true;
            node.respawnTimer = nodeDef.respawnSec || 25;

            const qty = randInt(nodeDef.minQty, nodeDef.maxQty) + (p.stats.bonusGatherDrop || 0);
            const dropId = nodeDef.dropId;
            p.profile.materials[dropId] = (p.profile.materials[dropId] || 0) + qty;

            const gatherExp = 6 * nodeDef.minTier;
            this._grantExpAndGold(p, gatherExp, 0);
            this._advanceQuest(p, 'gather', dropId, qty);

            const matDef = GameData.MATERIALS[dropId];
            this.onEvent(p.zone, {
                type: 'combat_fx',
                kind: 'gather_complete',
                playerId: clientId,
                nodeId: node.id,
                x: node.x,
                y: node.y,
                itemId: dropId,
                itemName: matDef ? matDef.name : dropId,
                qty,
                color: matDef ? matDef.color : nodeDef.accentColor
            });
            this._sendProfileSync(p);
        }
    }

    handlePotHit(clientId, msg = {}) {
        const p = this.players.get(clientId);
        if (!p || p.dead) return;
        const zone = this.zones.get(p.zone);
        if (!zone || !zone.pots || zone.pots.size === 0) return;

        const potId = msg.potId || msg.targetId;
        const pot = zone.pots.get(potId);
        if (!pot || pot.broken) return;

        const active = this._getActiveCombatItem(p, msg.activeTool);
        if (Math.hypot(pot.x - p.x, pot.y - p.y) > active.reach + 28 + 75) return;

        this._shatterPot(zone, pot, clientId);
    }

    _shatterPot(zone, pot, breakerId) {
        if (pot.broken) return;
        pot.broken = true;
        pot.hp = 0;

        this.onEvent(zone.id, {
            type: 'combat_fx',
            kind: 'pot_break',
            playerId: breakerId,
            potId: pot.id,
            variant: pot.variant,
            x: pot.x,
            y: pot.y
        });

        // Roll pot rewards: Gold, Healing Orb, or Biome Material
        const roll = Math.random();
        const tierMult = zone.id === 'magma' ? 4 : (zone.id === 'elf' ? 3 : (zone.id === 'snow' ? 2 : 1));
        if (roll < 0.45) {
            this._spawnDrop(zone, 'gold', 'gold', randInt(12, 28) * tierMult, pot.x, pot.y);
        } else if (roll < 0.72) {
            this._spawnDrop(zone, 'health_orb', 'health_orb', 1, pot.x, pot.y);
        } else {
            const matByZone = {
                desert: ['iron_ore', 'coal_ore', 'goblin_fang', 'gold_ore'],
                snow: ['frost_crystal', 'frost_essence', 'yeti_fur'],
                elf: ['mithril_ore', 'elven_silk', 'elder_wood'],
                magma: ['obsidian_shard', 'magma_core', 'cinder_wood']
            };
            const pool = matByZone[zone.id] || ['copper_ore'];
            const matId = pool[Math.floor(Math.random() * pool.length)];
            this._spawnDrop(zone, 'material', matId, randInt(1, 2), pot.x, pot.y);
        }
    }

    handleCastSpell(clientId, msg = {}) {
        const p = this.players.get(clientId);
        if (!p || p.dead) return;
        const zone = this.zones.get(p.zone);
        if (!zone) return;

        let spellId = msg.spellId;
        if (!spellId && msg.slot != null) {
            const slotIdx = clamp(Math.floor(Number(msg.slot)), 0, 3);
            spellId = p.profile.equippedSpells[slotIdx];
        }
        if (!spellId) return;

        const spell = GameData.SPELLS[spellId];
        if (!spell) return;
        if (!p.profile.ownedSpells.includes(spellId)) return;

        const cdRemaining = p.spellCooldowns[spellId] || 0;
        if (cdRemaining > 0.02) return;

        const manaCost = Math.max(1, Math.round(spell.manaCost * p.stats.manaCostMult));
        if (p.mana < manaCost) return;

        p.mana -= manaCost;
        p.spellCooldowns[spellId] = spell.cooldown * p.stats.spellCdMult;

        const angle = (typeof msg.angle === 'number' && Number.isFinite(msg.angle)) ? msg.angle : p.angle;
        const ef = spell.effect || null;

        // 1. Party Healing Pulse
        if (ef && ef.type === 'party_heal') {
            const radius = ef.radius || 160;
            const healed = [];
            for (const other of this.players.values()) {
                if (other.zone !== p.zone || other.dead) continue;
                if (Math.hypot(other.x - p.x, other.y - p.y) <= radius) {
                    const amt = Math.round((ef.healAmount || 35) + other.stats.maxHp * (ef.healPct || 0.2));
                    other.hp = Math.min(other.stats.maxHp, other.hp + amt);
                    healed.push({ id: other.id, amount: amt });
                }
            }
            this.onEvent(p.zone, {
                type: 'combat_fx',
                kind: 'spell_heal',
                spellId,
                casterId: clientId,
                x: Math.round(p.x),
                y: Math.round(p.y),
                radius,
                color: spell.color,
                healed
            });
            return;
        }

        // 2. Allied Summon Spells
        if (ef && ef.type === 'summon') {
            const maxActive = ef.maxActive || 3;
            const existingAllies = [];
            for (const e of zone.enemies.values()) {
                if (e.isAlly && e.ownerId === clientId && e.type === ef.enemyId) {
                    existingAllies.push(e);
                }
            }
            const count = ef.count || 1;
            while (existingAllies.length + count > maxActive && existingAllies.length > 0) {
                const oldest = existingAllies.shift();
                zone.enemies.delete(oldest.id);
            }
            for (let i = 0; i < count; i++) {
                const a = angle + (i - (count - 1) / 2) * 0.8;
                const sx = p.x + Math.cos(a) * 52;
                const sy = p.y + Math.sin(a) * 52;
                const ally = this._spawnEnemy(zone, ef.enemyId, sx, sy, {
                    isAlly: true,
                    ownerId: clientId,
                    duration: ef.duration || 30
                });
                if (ally) {
                    ally.dmg = Math.round(ally.dmg * p.stats.spellDmgMult);
                    DungeonGen.resolveCircleWalls(ally, zone.walls, zone.fountain);
                }
            }
            this.onEvent(p.zone, {
                type: 'combat_fx',
                kind: 'spell_summon',
                spellId,
                casterId: clientId,
                x: Math.round(p.x),
                y: Math.round(p.y),
                color: spell.color
            });
            return;
        }

        // 3. Instant AoE Nova Spells (Mana Burst, Frost Nova)
        if (ef && (ef.type === 'nova' || ef.type === 'frost_nova')) {
            const radius = ef.radius || spell.range || 185;
            this._populateEnemyGridForZone(zone);
            const hitList = this._enemyGrid.queryRadius(p.x, p.y, radius + 30, []);
            const targets = [];

            for (let i = 0; i < hitList.length; i++) {
                const enemy = hitList[i];
                if (enemy.isAlly || enemy.hp <= 0) continue;
                const dist = Math.hypot(enemy.x - p.x, enemy.y - p.y);
                if (dist > radius + enemy.size) continue;

                const dmg = Math.max(1, Math.round(spell.dmg * p.stats.spellDmgMult));
                enemy.hp -= dmg;
                enemy.lastHitBy = clientId;
                enemy.contributors.add(clientId);

                const pushAng = dist > 0.001 ? Math.atan2(enemy.y - p.y, enemy.x - p.x) : 0;
                const kb = (spell.kb || 250) * (1 - (enemy.kbResist || 0));
                enemy.vx += Math.cos(pushAng) * kb;
                enemy.vy += Math.sin(pushAng) * kb;

                if (ef.type === 'frost_nova') {
                    enemy.slowPct = Math.max(enemy.slowPct, ef.slowPct || 0.50);
                    enemy.slowTimer = Math.max(enemy.slowTimer, ef.slowDuration || 3.5);
                }

                targets.push({ id: enemy.id, x: Math.round(enemy.x), y: Math.round(enemy.y), dmg });
                if (enemy.hp <= 0) {
                    this._handleEnemyDeath(zone, enemy, clientId);
                }
            }

            this.onEvent(p.zone, {
                type: 'combat_fx',
                kind: 'spell_nova',
                spellId,
                casterId: clientId,
                x: Math.round(p.x),
                y: Math.round(p.y),
                radius,
                color: spell.color,
                secondaryColor: spell.secondaryColor,
                targets
            });
            return;
        }

        // 4. Projectile Spells (Mana Pellet/Bullet, Fireball, Miniguns, Red Orb, Blue Vortex, Hollow Purple)
        const numProj = (ef && ef.projectiles) ? ef.projectiles : 1;
        const spreadRad = (ef && ef.spreadRad) ? ef.spreadRad : 0;
        const baseDmg = Math.max(1, Math.round(spell.dmg * p.stats.spellDmgMult));

        for (let i = 0; i < numProj; i++) {
            const offset = numProj > 1
                ? ((i / (numProj - 1)) - 0.5) * spreadRad * 1.6
                : (spreadRad > 0 ? (Math.random() - 0.5) * spreadRad : 0);
            const a = angle + offset;
            const projId = `pr_${this._nextProjId++}`;
            const startDist = p.r + spell.size * 0.5 + 4;

            zone.projectiles.set(projId, {
                id: projId,
                kind: spellId,
                ownerType: 'player',
                ownerId: clientId,
                x: p.x + Math.cos(a) * startDist,
                y: p.y + Math.sin(a) * startDist,
                vx: Math.cos(a) * spell.spd,
                vy: Math.sin(a) * spell.spd,
                speed: spell.spd,
                size: spell.size,
                dmg: baseDmg,
                kb: spell.kb || 100,
                pierce: spell.pierce || 0,
                range: spell.range || 600,
                traveled: 0,
                lifeTimer: (ef && ef.type === 'vortex') ? (ef.duration || 3.2) : 5.0,
                tickAcc: 0,
                color: spell.color,
                secondaryColor: spell.secondaryColor,
                effect: ef,
                hitIds: new Set()
            });
        }

        this.onEvent(p.zone, {
            type: 'combat_fx',
            kind: 'spell_cast',
            spellId,
            casterId: clientId,
            x: Math.round(p.x),
            y: Math.round(p.y),
            angle: Number(angle.toFixed(3)),
            color: spell.color
        });
    }

    // ---------------------------------------------------------------------
    // DAMAGE TO PLAYER, ENEMY DEATH, DROPS, XP & QUEST PROGRESSION
    // ---------------------------------------------------------------------

    _damagePlayer(zone, player, rawDmg, attacker, kbAngle, kbForce, status = null) {
        if (!player || player.dead) return;

        // 1. FIRST CHECK: Dash Invulnerability blocks 100% of damage & knockback!
        if (player.invulnTimer > 0) {
            return;
        }
        // Safe zone inside Havenbrook Town
        if (zone.id === 'overworld' && GameData.isInTown(player.x, player.y)) {
            return;
        }
        if (player.hurtTimer > 0) return;

        const stats = player.stats;
        const afterDef = Math.max(rawDmg * 0.18, rawDmg - stats.defense * 0.65);
        const finalDmg = Math.max(1, Math.round(afterDef * (1 - stats.dmgReduction)));

        player.hp -= finalDmg;
        player.hurtTimer = 0.24;

        // Knockback reduced by kbResist
        if (kbForce > 0) {
            const effKb = kbForce * (1 - stats.kbResist);
            player.x += Math.cos(kbAngle) * effKb * 0.08;
            player.y += Math.sin(kbAngle) * effKb * 0.08;
            DungeonGen.resolveCircleWalls(player, zone.walls, zone.fountain);
        }

        // Incoming status effects (e.g. frost slow or fire burn)
        if (status) {
            if (status.slowPct) {
                player.slowPct = Math.max(player.slowPct, status.slowPct);
                player.slowTimer = Math.max(player.slowTimer, status.slowDuration || 2.0);
            }
            if (status.burnDps) {
                player.burnDps = Math.max(player.burnDps, status.burnDps);
                player.burnTimer = Math.max(player.burnTimer, status.burnDuration || 3.0);
            }
        }

        // Reactive Armor Enchantments & Craft Effects (Thorns, Permafrost, Molten Ward)
        if (attacker && attacker.hp > 0 && !attacker.isAlly) {
            if (stats.thornsPct > 0) {
                const thornsDmg = Math.max(1, Math.round(rawDmg * stats.thornsPct));
                attacker.hp -= thornsDmg;
                attacker.lastHitBy = player.id;
                attacker.contributors.add(player.id);
                this.onEvent(zone.id, {
                    type: 'combat_fx',
                    kind: 'thorns_hit',
                    targetId: attacker.id,
                    x: Math.round(attacker.x),
                    y: Math.round(attacker.y),
                    dmg: thornsDmg
                });
            }
            if (stats.retaliateSlowPct > 0) {
                attacker.slowPct = Math.max(attacker.slowPct, stats.retaliateSlowPct);
                attacker.slowTimer = Math.max(attacker.slowTimer, 2.5);
            }
            if (stats.retaliateBurnDps > 0) {
                attacker.burnDps = Math.max(attacker.burnDps, stats.retaliateBurnDps);
                attacker.burnTimer = Math.max(attacker.burnTimer, 3.0);
                attacker.burnSourceId = player.id;
            }
            if (attacker.hp <= 0) {
                this._handleEnemyDeath(zone, attacker, player.id);
            }
        }

        this.onEvent(zone.id, {
            type: 'combat_fx',
            kind: 'player_hurt',
            playerId: player.id,
            x: Math.round(player.x),
            y: Math.round(player.y),
            dmg: finalDmg,
            hp: Math.max(0, Math.round(player.hp)),
            maxHp: stats.maxHp
        });

        if (player.hp <= 0) {
            this.onEvent(zone.id, {
                type: 'combat_fx',
                kind: 'player_died',
                playerId: player.id,
                playerName: player.name,
                x: Math.round(player.x),
                y: Math.round(player.y)
            });
            this._sendToast(player.id, 'You were defeated and returned to Havenbrook Town!', 'error');
            this._respawnPlayerInTown(player);
        }
    }

    _handleEnemyDeath(zone, enemy, killerId) {
        if (!zone.enemies.has(enemy.id)) return;
        zone.enemies.delete(enemy.id);

        if (enemy.isAlly) return;

        // Schedule overworld spawner respawn
        if (enemy.spawnerId && zone.biomeSpawners) {
            for (let i = 0; i < zone.biomeSpawners.length; i++) {
                const sp = zone.biomeSpawners[i];
                if (sp.id === enemy.spawnerId) {
                    sp.enemyId = null;
                    sp.respawnTimer = 16 + Math.random() * 8;
                    break;
                }
            }
        }

        const def = GameData.ENEMIES[enemy.type];
        if (!def) return;

        // Collect all co-op beneficiaries (contributors + nearby zone players for bosses)
        const beneficiaries = new Set(enemy.contributors);
        if (killerId && this.players.has(killerId)) beneficiaries.add(killerId);
        if (enemy.isBoss) {
            for (const p of this.players.values()) {
                if (p.zone === zone.id) beneficiaries.add(p.id);
            }
        }

        const killer = this.players.get(killerId);
        const luckMult = killer ? killer.stats.dropLuckMult : 1.0;

        for (const pid of beneficiaries) {
            const p = this.players.get(pid);
            if (!p) continue;
            const goldReward = Math.round((def.gold || 0) * p.stats.goldMult);
            this._grantExpAndGold(p, def.exp || 0, goldReward);
            this._advanceQuest(p, 'kill', enemy.type, 1);

            if (enemy.isBoss && zone.isDungeon) {
                this._advanceQuest(p, 'dungeon', zone.id, 1);
                p.profile.dungeonsCleared[zone.id] = (p.profile.dungeonsCleared[zone.id] || 0) + 1;
                // Guarantee Boss Relic directly to each co-op participant in the dungeon!
                if (Array.isArray(def.drops)) {
                    for (let d = 0; d < def.drops.length; d++) {
                        const dropSpec = def.drops[d];
                        const matDef = GameData.MATERIALS[dropSpec.id];
                        if (matDef && matDef.category === 'relic') {
                            p.profile.materials[dropSpec.id] = (p.profile.materials[dropSpec.id] || 0) + 1;
                        }
                    }
                }
            }
            this._sendProfileSync(p);
        }

        // Spawn ground drops (materials, bonus gold pile, rune drops)
        if (Array.isArray(def.drops)) {
            for (let i = 0; i < def.drops.length; i++) {
                const d = def.drops[i];
                const matDef = GameData.MATERIALS[d.id];
                // Boss relics were already awarded directly to every participant; still drop extra loot!
                if (enemy.isBoss && matDef && matDef.category === 'relic') {
                    this._spawnDrop(zone, 'material', d.id, 1, enemy.x, enemy.y);
                    continue;
                }
                const chance = Math.min(1.0, (d.chance || 0.5) * luckMult);
                if (Math.random() <= chance) {
                    const qty = randInt(d.min || 1, d.max || 1);
                    this._spawnDrop(zone, 'material', d.id, qty, enemy.x, enemy.y);
                }
            }
        }

        if (Array.isArray(def.runeDrops)) {
            for (let i = 0; i < def.runeDrops.length; i++) {
                const rd = def.runeDrops[i];
                const chance = Math.min(1.0, (rd.chance || 0.2) * luckMult);
                if (Math.random() <= chance) {
                    this._spawnDrop(zone, 'rune', rd.id, 1, enemy.x, enemy.y);
                }
            }
        }

        // Bonus gold coins burst on ground for bosses & elites
        if (enemy.isBoss) {
            const coinPiles = 4;
            const pileVal = Math.max(40, Math.round((def.gold || 200) * 0.25));
            for (let c = 0; c < coinPiles; c++) {
                this._spawnDrop(zone, 'gold', 'gold', pileVal, enemy.x, enemy.y);
            }
        }

        // Boss Victory handling
        if (enemy.isBoss && zone.isDungeon) {
            zone.cleared = true;
            zone.bossDefeated = true;
            if (zone.id === 'snow') {
                zone.waveState = 'cleared';
            }

            this.onEvent(zone.id, {
                type: 'combat_fx',
                kind: 'boss_victory',
                bossId: def.id,
                bossName: def.name,
                dungeonId: zone.id,
                dungeonName: zone.layout.name,
                x: Math.round(enemy.x),
                y: Math.round(enemy.y)
            });

            this.onEvent('*', {
                type: 'toast',
                text: `Victory! ${def.name} has been defeated in ${zone.layout.name}!`,
                tone: 'success'
            });
        }
    }

    _spawnDrop(zone, kind, itemId, qty, x, y) {
        // Cap ground drops per zone to prevent clutter
        if (zone.drops.size >= 140) {
            const firstKey = zone.drops.keys().next().value;
            if (firstKey) zone.drops.delete(firstKey);
        }

        const angle = Math.random() * Math.PI * 2;
        const spread = 18 + Math.random() * 34;
        const dropId = `dr_${this._nextDropId++}`;
        let color = '#fbbf24';
        let name = 'Gold';

        if (kind === 'material') {
            const def = GameData.MATERIALS[itemId];
            if (def) { color = def.color; name = def.name; }
        } else if (kind === 'rune') {
            const def = GameData.RUNES[itemId];
            if (def) { color = def.color; name = def.name; }
        } else if (kind === 'health_orb') {
            color = '#4ade80';
            name = 'Healing Orb';
        }

        const drop = {
            id: dropId,
            kind,
            itemId,
            qty,
            name,
            color,
            x: Math.round(x + Math.cos(angle) * spread),
            y: Math.round(y + Math.sin(angle) * spread),
            r: 12,
            ttl: 90
        };
        DungeonGen.resolveCircleWalls(drop, zone.walls, zone.fountain);
        zone.drops.set(dropId, drop);
        return drop;
    }

    _grantExpAndGold(player, expGain, goldGain) {
        if (goldGain > 0) {
            player.profile.gold = Math.min(99999999, player.profile.gold + goldGain);
        }
        if (expGain <= 0) return;

        player.profile.exp += expGain;
        let leveledUp = false;
        while (player.profile.level < 100) {
            const needed = GameData.getExpForLevel(player.profile.level);
            if (player.profile.exp < needed) break;
            player.profile.exp -= needed;
            player.profile.level += 1;
            player.profile.skillPoints += 1;
            leveledUp = true;
        }

        if (leveledUp) {
            this._recomputeStats(player, false);
            player.hp = player.stats.maxHp;
            player.mana = player.stats.maxMana;
            player.stamina = player.stats.maxStamina;
            this.onEvent(player.zone, {
                type: 'combat_fx',
                kind: 'level_up',
                playerId: player.id,
                playerName: player.name,
                level: player.profile.level,
                x: Math.round(player.x),
                y: Math.round(player.y)
            });
            this._sendToast(player.id, `Level Up! You reached Level ${player.profile.level} (+1 Skill Point)!`, 'success');
        }
    }

    _advanceQuest(player, objectiveType, targetId, amount) {
        const active = player.profile.quests && player.profile.quests.active;
        if (!active) return;

        for (const [qid, qState] of Object.entries(active)) {
            if (qState.completed) continue;
            const def = GameData.QUESTS_BY_ID[qid];
            if (!def) continue;
            if (def.objectiveType === objectiveType && def.targetId === targetId) {
                qState.progress = Math.min(def.targetCount, qState.progress + amount);
                if (qState.progress >= def.targetCount) {
                    qState.completed = true;
                    this._sendToast(player.id, `Quest Complete: "${def.title}" — Return to Captain Bob to claim!`, 'success');
                }
            }
        }
    }

    // ---------------------------------------------------------------------
    // 25 HZ SIMULATION LOOP
    // ---------------------------------------------------------------------

    _populateEnemyGridForZone(zone) {
        this._enemyGrid.clear();
        for (const enemy of zone.enemies.values()) {
            if (enemy.hp > 0) this._enemyGrid.insert(enemy);
        }
    }

    step(dt) {
        const clampedDt = Math.min(dt, 0.1);
        this.worldTime += clampedDt;

        // Tick overworld resource node respawns even when everyone is inside a dungeon
        const overworld = this.zones.get('overworld');
        if (overworld) {
            for (const node of overworld.resourceNodes.values()) {
                if (node.depleted) {
                    node.respawnTimer -= clampedDt;
                    if (node.respawnTimer <= 0) {
                        node.depleted = false;
                        node.respawnTimer = 0;
                        node.hp = node.maxHp;
                    }
                }
            }
        }

        // Partition players by zone in O(P)
        const zonePlayers = new Map();
        for (const p of this.players.values()) {
            let list = zonePlayers.get(p.zone);
            if (!list) {
                list = [];
                zonePlayers.set(p.zone, list);
            }
            list.push(p);
        }

        // Step each zone
        for (const [zoneId, zone] of this.zones) {
            const playersInZone = zonePlayers.get(zoneId) || [];

            if (playersInZone.length === 0) {
                // Auto-clear empty finished dungeons after 5s so next run is fresh
                if (zone.isDungeon && zone.cleared) {
                    zone.emptyClearTimer = (zone.emptyClearTimer || 0) + clampedDt;
                    if (zone.emptyClearTimer >= 5.0) {
                        this.zones.delete(zoneId);
                    }
                }
                continue;
            }

            zone.emptyClearTimer = 0;
            zone.elapsed += clampedDt;

            this._stepZonePlayers(zone, playersInZone, clampedDt);
            this._stepZoneHazards(zone, playersInZone, clampedDt);
            this._stepZoneEnemies(zone, playersInZone, clampedDt);
            this._stepZoneProjectiles(zone, playersInZone, clampedDt);
            this._stepZoneDrops(zone, playersInZone, clampedDt);

            if (zoneId === 'overworld') {
                this._stepOverworldSpawners(zone, clampedDt);
            } else if (zoneId === 'snow') {
                this._stepSnowWaves(zone, clampedDt);
            }
        }
    }

    _stepZonePlayers(zone, playersInZone, dt) {
        this._playerGrid.clear();

        for (let i = 0; i < playersInZone.length; i++) {
            const p = playersInZone[i];
            if (p.dead) continue;

            if (p.dashTimer > 0) p.dashTimer = Math.max(0, p.dashTimer - dt);
            if (p.dashCooldown > 0) p.dashCooldown = Math.max(0, p.dashCooldown - dt);
            if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
            if (p.hurtTimer > 0) p.hurtTimer = Math.max(0, p.hurtTimer - dt);
            if (p.geyserTickCd > 0) p.geyserTickCd = Math.max(0, p.geyserTickCd - dt);
            if (p.consumableCooldown > 0) p.consumableCooldown = Math.max(0, p.consumableCooldown - dt);

            for (const sid of Object.keys(p.spellCooldowns)) {
                p.spellCooldowns[sid] -= dt;
                if (p.spellCooldowns[sid] <= 0) delete p.spellCooldowns[sid];
            }

            if (p.slowTimer > 0) {
                p.slowTimer = Math.max(0, p.slowTimer - dt);
                if (p.slowTimer <= 0) p.slowPct = 0;
            }

            // Directional server-side fallback movement (when client sends dx/dy instead of x/y)
            if (p.inputDx !== 0 || p.inputDy !== 0) {
                const len = Math.hypot(p.inputDx, p.inputDy) || 1;
                const slowMult = p.slowTimer > 0 ? (1 - p.slowPct) : 1;
                const spd = p.dashTimer > 0 ? WORLD_CFG.DASH_SPEED : p.stats.speed * slowMult;
                p.x += (p.inputDx / len) * spd * dt;
                p.y += (p.inputDy / len) * spd * dt;
                if (zone.id === 'overworld') {
                    const lim = WORLD_CFG.OVERWORLD_LIMIT - 40;
                    p.x = clamp(p.x, -lim, lim);
                    p.y = clamp(p.y, -lim, lim);
                }
                DungeonGen.resolveCircleWalls(p, zone.walls, zone.fountain);
            }

            // Player burn DoT (e.g. from magma hazards or Gabe)
            if (p.burnTimer > 0) {
                p.burnTimer = Math.max(0, p.burnTimer - dt);
                p.burnTickAcc += dt;
                if (p.burnTickAcc >= 0.5) {
                    p.burnTickAcc -= 0.5;
                    if (p.invulnTimer <= 0 && !(zone.id === 'overworld' && GameData.isInTown(p.x, p.y))) {
                        const burnDmg = Math.max(1, Math.round(p.burnDps * 0.5 * (1 - p.stats.dmgReduction)));
                        p.hp -= burnDmg;
                        if (p.hp <= 0) {
                            this._sendToast(p.id, 'You succumbed to volcanic flames and returned to Town!', 'error');
                            this._respawnPlayerInTown(p);
                            continue;
                        }
                    }
                }
            }

            // HP, Mana, Stamina regen (5x HP regen inside Havenbrook Town!)
            const inTown = zone.id === 'overworld' && GameData.isInTown(p.x, p.y);
            const hpRegenMult = inTown ? WORLD_CFG.TOWN_HP_REGEN_MULT : 1;
            p.hp = Math.min(p.stats.maxHp, p.hp + p.stats.hpRegen * hpRegenMult * dt);
            p.mana = Math.min(p.stats.maxMana, p.mana + p.stats.manaRegen * dt);
            p.stamina = Math.min(p.stats.maxStamina, p.stamina + p.stats.staminaRegen * dt);

            this._playerGrid.insert(p);
        }
    }

    _stepZoneHazards(zone, playersInZone, dt) {
        if (!zone.hazards || zone.hazards.length === 0) return;
        for (let i = 0; i < zone.hazards.length; i++) {
            const h = zone.hazards[i];
            if (h.type !== 'lava_geyser') continue;

            const phase = (zone.elapsed + (h.phaseOffset || 0)) % (h.period || 4.5);
            const active = phase < (h.activeDuration || 1.2);
            if (!active) continue;

            const hitR = (h.r || 58) + WORLD_CFG.PLAYER_SIZE * 0.8;
            const hitRSq = hitR * hitR;

            for (let j = 0; j < playersInZone.length; j++) {
                const p = playersInZone[j];
                if (p.dead || p.invulnTimer > 0 || p.geyserTickCd > 0) continue;
                if (distSq(p.x, p.y, h.x, h.y) <= hitRSq) {
                    p.geyserTickCd = 0.45;
                    const pushAng = Math.atan2(p.y - h.y, p.x - h.x);
                    this._damagePlayer(zone, p, 45, null, pushAng, 160, { burnDps: 14, burnDuration: 2.5 });
                }
            }
        }
    }

    _stepZoneEnemies(zone, playersInZone, dt) {
        this._populateEnemyGridForZone(zone);

        const enemiesList = Array.from(zone.enemies.values());
        for (let i = 0; i < enemiesList.length; i++) {
            const e = enemiesList[i];
            if (!zone.enemies.has(e.id) || e.hp <= 0) continue;

            // Summon lifetime expiration
            if (e.isAlly && e.lifeTimer != null) {
                e.lifeTimer -= dt;
                if (e.lifeTimer <= 0) {
                    zone.enemies.delete(e.id);
                    continue;
                }
            }

            if (e.attackCd > 0) e.attackCd -= dt;
            if (e.specialCd > 0) e.specialCd -= dt;
            if (e.specialCd2 > 0) e.specialCd2 -= dt;
            if (e.attackingTimer > 0) e.attackingTimer = Math.max(0, e.attackingTimer - dt);

            if (e.slowTimer > 0) {
                e.slowTimer = Math.max(0, e.slowTimer - dt);
                if (e.slowTimer <= 0) e.slowPct = 0;
            }

            // Burn DoT tick (every 0.5s)
            if (e.burnTimer > 0) {
                e.burnTimer = Math.max(0, e.burnTimer - dt);
                e.burnTickAcc += dt;
                if (e.burnTickAcc >= 0.5) {
                    e.burnTickAcc -= 0.5;
                    const tickDmg = Math.max(1, Math.round(e.burnDps * 0.5));
                    e.hp -= tickDmg;
                    if (e.burnSourceId) e.contributors.add(e.burnSourceId);
                    this.onEvent(zone.id, {
                        type: 'combat_fx',
                        kind: 'burn_tick',
                        targetId: e.id,
                        x: Math.round(e.x),
                        y: Math.round(e.y),
                        dmg: tickDmg
                    });
                    if (e.hp <= 0) {
                        this._handleEnemyDeath(zone, e, e.burnSourceId || e.lastHitBy);
                        continue;
                    }
                }
            }

            // Velocity decay (knockback physics)
            if (Math.abs(e.vx) > 1 || Math.abs(e.vy) > 1) {
                e.x += e.vx * dt;
                e.y += e.vy * dt;
                const damp = Math.exp(-8.5 * dt);
                e.vx *= damp;
                e.vy *= damp;
            }

            // Stunned enemies cannot act
            if (e.stunTimer > 0) {
                e.stunTimer = Math.max(0, e.stunTimer - dt);
                DungeonGen.resolveCircleWalls(e, zone.walls, zone.fountain);
                continue;
            }

            const speedMult = e.slowTimer > 0 ? (1 - e.slowPct) : 1;

            // ALLIED SUMMON AI
            if (e.isAlly) {
                this._stepAllyAI(zone, e, speedMult, dt);
                DungeonGen.resolveCircleWalls(e, zone.walls, zone.fountain);
                continue;
            }

            // HOSTILE ENEMY AI: find nearest alive non-town player via Spatial Hash Grid
            const target = this._playerGrid.queryNearest(
                e.x,
                e.y,
                e.aggroRange,
                (p) => !p.dead && !(zone.id === 'overworld' && GameData.isInTown(p.x, p.y))
            );

            if (!target) {
                // Return gently toward home anchor if pulled far away
                const homeDist = Math.hypot(e.homeX - e.x, e.homeY - e.y);
                if (homeDist > 120) {
                    const ang = Math.atan2(e.homeY - e.y, e.homeX - e.x);
                    e.x += Math.cos(ang) * e.speed * 0.55 * speedMult * dt;
                    e.y += Math.sin(ang) * e.speed * 0.55 * speedMult * dt;
                    e.angle = ang;
                }
                DungeonGen.resolveCircleWalls(e, zone.walls, zone.fountain);
                continue;
            }

            const dx = target.x - e.x;
            const dy = target.y - e.y;
            const dist = Math.hypot(dx, dy) || 0.001;
            const angToTarget = Math.atan2(dy, dx);
            e.angle = angToTarget;

            if (e.isBoss) {
                this._stepBossAI(zone, e, target, dist, angToTarget, speedMult, dt);
            } else if (e.attackType === 'bounce') {
                this._stepBounceAI(zone, e, target, dist, angToTarget, speedMult, dt);
            } else if (e.attackType === 'ranged') {
                this._stepRangedAI(zone, e, target, dist, angToTarget, speedMult, dt);
            } else {
                this._stepMeleeAI(zone, e, target, dist, angToTarget, speedMult, dt);
            }

            // Keep overworld monsters out of Havenbrook Town
            if (zone.id === 'overworld' && GameData.isInTown(e.x, e.y)) {
                const tb = WORLD_CFG.TOWN_BOUNDS;
                const dL = Math.abs(e.x - tb.minX);
                const dR = Math.abs(tb.maxX - e.x);
                const dT = Math.abs(e.y - tb.minY);
                const dB = Math.abs(tb.maxY - e.y);
                const minEdge = Math.min(dL, dR, dT, dB);
                if (minEdge === dL) e.x = tb.minX - 24;
                else if (minEdge === dR) e.x = tb.maxX + 24;
                else if (minEdge === dT) e.y = tb.minY - 24;
                else e.y = tb.maxY + 24;
            }

            DungeonGen.resolveCircleWalls(e, zone.walls, zone.fountain);
        }
    }

    _stepAllyAI(zone, ally, speedMult, dt) {
        const foe = this._enemyGrid.queryNearest(
            ally.x,
            ally.y,
            ally.aggroRange,
            (other) => !other.isAlly && other.hp > 0
        );

        if (foe) {
            const dx = foe.x - ally.x;
            const dy = foe.y - ally.y;
            const dist = Math.hypot(dx, dy) || 0.001;
            const ang = Math.atan2(dy, dx);
            ally.angle = ang;

            if (dist > ally.attackRange * 0.85) {
                ally.x += Math.cos(ang) * ally.speed * speedMult * dt;
                ally.y += Math.sin(ang) * ally.speed * speedMult * dt;
            }
            if (dist <= ally.attackRange + foe.size && ally.attackCd <= 0) {
                ally.attackCd = ally.attackCdBase;
                ally.attackingTimer = 0.25;
                foe.hp -= ally.dmg;
                foe.lastHitBy = ally.ownerId;
                if (ally.ownerId) foe.contributors.add(ally.ownerId);
                foe.vx += Math.cos(ang) * 140 * (1 - (foe.kbResist || 0));
                foe.vy += Math.sin(ang) * 140 * (1 - (foe.kbResist || 0));
                this.onEvent(zone.id, {
                    type: 'combat_fx',
                    kind: 'ally_hit',
                    allyId: ally.id,
                    targetId: foe.id,
                    x: Math.round(foe.x),
                    y: Math.round(foe.y),
                    dmg: ally.dmg
                });
                if (foe.hp <= 0) {
                    this._handleEnemyDeath(zone, foe, ally.ownerId);
                }
            }
            return;
        }

        // Follow owner when idle
        const owner = ally.ownerId ? this.players.get(ally.ownerId) : null;
        if (owner && owner.zone === zone.id) {
            const dist = Math.hypot(owner.x - ally.x, owner.y - ally.y);
            if (dist > 85) {
                const ang = Math.atan2(owner.y - ally.y, owner.x - ally.x);
                ally.x += Math.cos(ang) * ally.speed * speedMult * dt;
                ally.y += Math.sin(ang) * ally.speed * speedMult * dt;
                ally.angle = ang;
            }
        }
    }

    _stepBounceAI(zone, e, target, dist, ang, speedMult, dt) {
        e.bounceTimer -= dt;
        if (e.bounceTimer <= 0) {
            e.bounceTimer = 0.72 + Math.random() * 0.35;
            const hopSpd = e.speed * 2.1 * speedMult;
            e.vx += Math.cos(ang) * hopSpd;
            e.vy += Math.sin(ang) * hopSpd;
        }
        if (dist <= e.attackRange + target.r && e.attackCd <= 0) {
            e.attackCd = e.attackCdBase;
            e.attackingTimer = 0.25;
            this._damagePlayer(zone, target, e.dmg, e, ang, 190);
        }
    }

    _stepMeleeAI(zone, e, target, dist, ang, speedMult, dt) {
        if (dist > e.attackRange * 0.75) {
            e.x += Math.cos(ang) * e.speed * speedMult * dt;
            e.y += Math.sin(ang) * e.speed * speedMult * dt;
        }
        if (dist <= e.attackRange + target.r && e.attackCd <= 0) {
            e.attackCd = e.attackCdBase;
            e.attackingTimer = 0.28;
            this._damagePlayer(zone, target, e.dmg, e, ang, 230);
        }
    }

    _stepRangedAI(zone, e, target, dist, ang, speedMult, dt) {
        const preferredMin = e.attackRange * 0.45;
        const preferredMax = e.attackRange * 0.85;
        if (dist > preferredMax) {
            e.x += Math.cos(ang) * e.speed * speedMult * dt;
            e.y += Math.sin(ang) * e.speed * speedMult * dt;
        } else if (dist < preferredMin) {
            // Kite backward
            e.x -= Math.cos(ang) * e.speed * 0.75 * speedMult * dt;
            e.y -= Math.sin(ang) * e.speed * 0.75 * speedMult * dt;
        }

        if (dist <= e.attackRange + 50 && e.attackCd <= 0) {
            e.attackCd = e.attackCdBase;
            e.attackingTimer = 0.25;
            const def = GameData.ENEMIES[e.type];
            const projType = (def && def.projectileType) || 'frost_bolt';
            this._spawnEnemyProjectile(zone, e, projType, ang, e.dmg);
        }
    }

    _spawnEnemyProjectile(zone, enemy, projType, angle, dmg) {
        const cfg = ENEMY_PROJECTILES[projType] || ENEMY_PROJECTILES.frost_bolt;
        const id = `pr_${this._nextProjId++}`;
        const startDist = enemy.size + cfg.size + 4;
        zone.projectiles.set(id, {
            id,
            kind: projType,
            ownerType: 'enemy',
            ownerId: enemy.id,
            x: enemy.x + Math.cos(angle) * startDist,
            y: enemy.y + Math.sin(angle) * startDist,
            vx: Math.cos(angle) * cfg.speed,
            vy: Math.sin(angle) * cfg.speed,
            speed: cfg.speed,
            size: cfg.size,
            dmg,
            kb: 180,
            pierce: 0,
            range: cfg.range,
            traveled: 0,
            lifeTimer: 4.5,
            color: cfg.color,
            secondaryColor: cfg.secondaryColor,
            status: (cfg.slowPct || cfg.burnDps) ? {
                slowPct: cfg.slowPct || 0,
                slowDuration: cfg.slowDuration || 0,
                burnDps: cfg.burnDps || 0,
                burnDuration: cfg.burnDuration || 0
            } : null,
            hitIds: new Set()
        });
    }

    _stepBossAI(zone, e, target, dist, ang, speedMult, dt) {
        const hpRatio = e.hp / e.maxHp;
        if (hpRatio <= 0.5 && e.phase === 1) {
            e.phase = 2;
            this.onEvent(zone.id, {
                type: 'combat_fx',
                kind: 'boss_phase',
                bossId: e.id,
                bossName: e.name,
                phase: 2,
                x: Math.round(e.x),
                y: Math.round(e.y)
            });
        }

        // 1. CHARLIE, LEADER OF THE GOBLINS (Desert)
        if (e.attackType === 'boss_goblin') {
            // Summon 3 Goblins at 50% HP
            if (e.phase === 2 && !e.summonedAdds) {
                e.summonedAdds = true;
                for (let k = 0; k < 3; k++) {
                    const a = (k / 3) * Math.PI * 2;
                    const add = this._spawnEnemy(zone, 'goblin', e.x + Math.cos(a) * 90, e.y + Math.sin(a) * 90);
                    if (add) DungeonGen.resolveCircleWalls(add, zone.walls, null);
                }
                this.onEvent(zone.id, {
                    type: 'combat_fx',
                    kind: 'boss_ability',
                    bossName: e.name,
                    text: 'Charlie summons Goblin Raiders!',
                    x: Math.round(e.x),
                    y: Math.round(e.y),
                    color: '#fbbf24'
                });
            }

            // Active charge dash
            if (e.chargeTimer > 0) {
                e.chargeTimer -= dt;
                e.x += Math.cos(e.chargeAngle) * e.speed * 2.75 * speedMult * dt;
                e.y += Math.sin(e.chargeAngle) * e.speed * 2.75 * speedMult * dt;
                if (dist <= e.size + target.r + 18 && e.attackCd <= 0) {
                    e.attackCd = 0.55;
                    this._damagePlayer(zone, target, Math.round(e.dmg * 1.15), e, e.chargeAngle, 340);
                }
                return;
            }

            // Trigger melee charge every 4.2s (3.2s in phase 2)
            if (e.specialCd2 <= 0 && dist > 110) {
                e.specialCd2 = e.phase === 2 ? 3.2 : 4.2;
                e.chargeTimer = 0.58;
                e.chargeAngle = ang;
                this.onEvent(zone.id, {
                    type: 'combat_fx',
                    kind: 'boss_charge',
                    enemyId: e.id,
                    x: Math.round(e.x),
                    y: Math.round(e.y),
                    angle: Number(ang.toFixed(3)),
                    color: '#fbbf24'
                });
                return;
            }

            // Whirlwind dagger volley
            if (e.specialCd <= 0) {
                e.specialCd = e.phase === 2 ? 2.5 : 3.4;
                const count = e.phase === 2 ? 12 : 8;
                for (let k = 0; k < count; k++) {
                    const a = e.spiralAngle + (k / count) * Math.PI * 2;
                    this._spawnEnemyProjectile(zone, e, 'goblin_dagger', a, Math.round(e.dmg * 0.72));
                }
                e.spiralAngle += 0.35;
            }

            this._stepMeleeAI(zone, e, target, dist, ang, speedMult, dt);
            return;
        }

        // 2. TIMOTHY, LEADER OF THE YETIS (Snow)
        if (e.attackType === 'boss_yeti') {
            // Chase moderately
            if (dist > 150) {
                e.x += Math.cos(ang) * e.speed * speedMult * dt;
                e.y += Math.sin(ang) * e.speed * speedMult * dt;
            }

            // Spiral snowball ring
            if (e.specialCd <= 0) {
                e.specialCd = e.phase === 2 ? 2.2 : 3.2;
                const count = e.phase === 2 ? 14 : 10;
                for (let k = 0; k < count; k++) {
                    const a = e.spiralAngle + (k / count) * Math.PI * 2;
                    this._spawnEnemyProjectile(zone, e, 'ice_snowball', a, Math.round(e.dmg * 0.78));
                }
                e.spiralAngle += 0.42;
            }

            // Aimed snowball barrage
            if (e.specialCd2 <= 0) {
                e.specialCd2 = e.phase === 2 ? 1.8 : 2.6;
                const shots = e.phase === 2 ? 5 : 3;
                const spread = 0.22;
                for (let k = 0; k < shots; k++) {
                    const a = ang + (k - (shots - 1) / 2) * spread;
                    this._spawnEnemyProjectile(zone, e, 'ice_snowball', a, Math.round(e.dmg * 0.85));
                }
            }

            // Heavy close melee smash
            if (dist <= e.size + target.r + 28 && e.attackCd <= 0) {
                e.attackCd = e.attackCdBase;
                e.attackingTimer = 0.3;
                this._damagePlayer(zone, target, e.dmg, e, ang, 350, { slowPct: 0.30, slowDuration: 2.0 });
            }
            return;
        }

        // 3. SYLVARA, GUARDIAN OF THE HEART (Elf)
        if (e.attackType === 'boss_tree') {
            // Graceful movement
            if (dist > 260) {
                e.x += Math.cos(ang) * e.speed * speedMult * dt;
                e.y += Math.sin(ang) * e.speed * speedMult * dt;
            } else if (dist < 120) {
                e.x -= Math.cos(ang) * e.speed * 0.55 * speedMult * dt;
                e.y -= Math.sin(ang) * e.speed * 0.55 * speedMult * dt;
            }

            // Emerald wisp aimed volley
            if (e.specialCd <= 0) {
                e.specialCd = e.phase === 2 ? 1.7 : 2.3;
                const count = e.phase === 2 ? 7 : 5;
                for (let k = 0; k < count; k++) {
                    const a = ang + (k - (count - 1) / 2) * 0.19;
                    this._spawnEnemyProjectile(zone, e, 'emerald_wisp', a, Math.round(e.dmg * 0.78));
                }
            }

            // Root shockwave ring + radial wisps
            if (e.specialCd2 <= 0) {
                e.specialCd2 = e.phase === 2 ? 3.4 : 4.6;
                const ringRadius = 240;
                this.onEvent(zone.id, {
                    type: 'combat_fx',
                    kind: 'shockwave',
                    enemyId: e.id,
                    x: Math.round(e.x),
                    y: Math.round(e.y),
                    radius: ringRadius,
                    color: '#34d399'
                });
                const victims = this._playerGrid.queryRadius(e.x, e.y, ringRadius, []);
                for (let v = 0; v < victims.length; v++) {
                    const vp = victims[v];
                    const pAng = Math.atan2(vp.y - e.y, vp.x - e.x);
                    this._damagePlayer(zone, vp, Math.round(e.dmg * 0.95), e, pAng, 300, { slowPct: 0.35, slowDuration: 2.2 });
                }
                const ringCount = e.phase === 2 ? 12 : 8;
                for (let k = 0; k < ringCount; k++) {
                    const a = e.spiralAngle + (k / ringCount) * Math.PI * 2;
                    this._spawnEnemyProjectile(zone, e, 'emerald_wisp', a, Math.round(e.dmg * 0.65));
                }
                e.spiralAngle += 0.3;
            }

            if (dist <= e.size + target.r + 40 && e.attackCd <= 0) {
                e.attackCd = e.attackCdBase;
                e.attackingTimer = 0.28;
                this._damagePlayer(zone, target, e.dmg, e, ang, 280);
            }
            return;
        }

        // 4. GABE, LORD OF THE MOLTENS (Magma)
        if (e.attackType === 'boss_magma') {
            if (e.phase === 2 && !e.summonedAdds) {
                e.summonedAdds = true;
                for (let k = 0; k < 2; k++) {
                    const a = k * Math.PI;
                    const add = this._spawnEnemy(zone, 'molten_monster', e.x + Math.cos(a) * 110, e.y + Math.sin(a) * 110);
                    if (add) DungeonGen.resolveCircleWalls(add, zone.walls, null);
                }
                this.onEvent(zone.id, {
                    type: 'combat_fx',
                    kind: 'boss_ability',
                    bossName: e.name,
                    text: 'Gabe ignites the Obsidian Caldera!',
                    x: Math.round(e.x),
                    y: Math.round(e.y),
                    color: '#f97316'
                });
            }

            if (dist > 170) {
                e.x += Math.cos(ang) * e.speed * speedMult * dt;
                e.y += Math.sin(ang) * e.speed * speedMult * dt;
            }

            // Radial magma orb salvo + aimed 3-orb fire volley
            if (e.specialCd <= 0) {
                e.specialCd = e.phase === 2 ? 2.1 : 3.0;
                const radialCount = e.phase === 2 ? 16 : 12;
                for (let k = 0; k < radialCount; k++) {
                    const a = e.spiralAngle + (k / radialCount) * Math.PI * 2;
                    this._spawnEnemyProjectile(zone, e, 'magma_orb', a, Math.round(e.dmg * 0.72));
                }
                for (let s = -1; s <= 1; s++) {
                    this._spawnEnemyProjectile(zone, e, 'magma_orb', ang + s * 0.22, Math.round(e.dmg * 0.85));
                }
                e.spiralAngle += 0.28;
            }

            // Fiery Crucible Shockwave
            if (e.specialCd2 <= 0) {
                e.specialCd2 = e.phase === 2 ? 3.5 : 4.8;
                const waveRadius = 280;
                this.onEvent(zone.id, {
                    type: 'combat_fx',
                    kind: 'shockwave',
                    enemyId: e.id,
                    x: Math.round(e.x),
                    y: Math.round(e.y),
                    radius: waveRadius,
                    color: '#f97316'
                });
                const victims = this._playerGrid.queryRadius(e.x, e.y, waveRadius, []);
                for (let v = 0; v < victims.length; v++) {
                    const vp = victims[v];
                    const pAng = Math.atan2(vp.y - e.y, vp.x - e.x);
                    this._damagePlayer(zone, vp, Math.round(e.dmg * 1.05), e, pAng, 380, { burnDps: 18, burnDuration: 3.5 });
                }
            }

            if (dist <= e.size + target.r + 36 && e.attackCd <= 0) {
                e.attackCd = e.attackCdBase;
                e.attackingTimer = 0.3;
                this._damagePlayer(zone, target, e.dmg, e, ang, 360, { burnDps: 16, burnDuration: 3.0 });
            }
        }
    }

    _stepZoneProjectiles(zone, playersInZone, dt) {
        if (zone.projectiles.size === 0) return;

        // Refresh enemy spatial hash before projectile hit detection
        this._populateEnemyGridForZone(zone);

        const toRemove = [];
        for (const [id, proj] of zone.projectiles) {
            proj.x += proj.vx * dt;
            proj.y += proj.vy * dt;
            proj.traveled += proj.speed * dt;
            proj.lifeTimer -= dt;

            const ef = proj.effect || null;
            const isHollowPurple = ef && ef.type === 'hollow_purple';
            const isVortex = ef && ef.type === 'vortex';

            // Gravity Vortex: Blue continuously drags enemies in and ticks damage
            if (isVortex && proj.ownerType === 'player') {
                const pullR = ef.pullRadius || 230;
                const pullForce = ef.pullForce || 460;
                const near = this._enemyGrid.queryRadius(proj.x, proj.y, pullR, []);
                proj.tickAcc += dt;
                const doTickDmg = proj.tickAcc >= (ef.tickInterval || 0.25);
                if (doTickDmg) proj.tickAcc = 0;

                for (let k = 0; k < near.length; k++) {
                    const en = near[k];
                    if (en.isAlly || en.hp <= 0) continue;
                    const dx = proj.x - en.x;
                    const dy = proj.y - en.y;
                    const d = Math.hypot(dx, dy) || 1;
                    const pull = pullForce * (1 - (en.kbResist || 0) * 0.5) * dt;
                    en.x += (dx / d) * pull;
                    en.y += (dy / d) * pull;
                    DungeonGen.resolveCircleWalls(en, zone.walls, zone.fountain);

                    if (doTickDmg) {
                        en.hp -= proj.dmg;
                        en.lastHitBy = proj.ownerId;
                        en.contributors.add(proj.ownerId);
                        if (en.hp <= 0) {
                            this._handleEnemyDeath(zone, en, proj.ownerId);
                        }
                    }
                }
                if (proj.lifeTimer <= 0 || proj.traveled >= proj.range) {
                    toRemove.push(id);
                }
                continue;
            }

            // Wall collision (Hollow Purple cleaves straight through interior pillars/walls)
            const hitWall = !isHollowPurple && !DungeonGen.isPointClearOfWalls(proj.x, proj.y, proj.size * 0.45, zone.walls);
            if (hitWall || proj.traveled >= proj.range || proj.lifeTimer <= 0) {
                if (hitWall && ef && (ef.type === 'explode_burn' || ef.type === 'explode')) {
                    this._triggerProjectileExplosion(zone, proj);
                }
                toRemove.push(id);
                continue;
            }

            // Player Projectile -> Hostile Enemies & Dungeon Pots
            if (proj.ownerType === 'player') {
                // Check dungeon pots
                if (zone.pots && zone.pots.size > 0) {
                    for (const pot of zone.pots.values()) {
                        if (pot.broken) continue;
                        if (distSq(proj.x, proj.y, pot.x, pot.y) <= (proj.size + 20) * (proj.size + 20)) {
                            this._shatterPot(zone, pot, proj.ownerId);
                        }
                    }
                }

                const hits = this._enemyGrid.queryRadius(proj.x, proj.y, proj.size + 60, []);
                let consumed = false;

                for (let k = 0; k < hits.length; k++) {
                    const enemy = hits[k];
                    if (enemy.isAlly || enemy.hp <= 0) continue;
                    if (proj.hitIds.has(enemy.id)) continue;

                    const hitDist = proj.size + enemy.size;
                    if (distSq(proj.x, proj.y, enemy.x, enemy.y) > hitDist * hitDist) continue;

                    proj.hitIds.add(enemy.id);
                    enemy.hp -= proj.dmg;
                    enemy.lastHitBy = proj.ownerId;
                    enemy.contributors.add(proj.ownerId);

                    const ang = Math.atan2(proj.vy, proj.vx);
                    const kb = (proj.kb || 100) * (1 - (enemy.kbResist || 0));
                    enemy.vx += Math.cos(ang) * kb;
                    enemy.vy += Math.sin(ang) * kb;

                    if (ef && ef.burnDps) {
                        enemy.burnDps = Math.max(enemy.burnDps, ef.burnDps);
                        enemy.burnTimer = Math.max(enemy.burnTimer, ef.burnDuration || 3.0);
                        enemy.burnSourceId = proj.ownerId;
                    }

                    this.onEvent(zone.id, {
                        type: 'combat_fx',
                        kind: 'spell_hit',
                        spellId: proj.kind,
                        targetId: enemy.id,
                        x: Math.round(enemy.x),
                        y: Math.round(enemy.y),
                        dmg: proj.dmg,
                        color: proj.color
                    });

                    if (ef && (ef.type === 'explode_burn' || ef.type === 'explode')) {
                        this._triggerProjectileExplosion(zone, proj, enemy.id);
                    }

                    if (enemy.hp <= 0) {
                        this._handleEnemyDeath(zone, enemy, proj.ownerId);
                    }

                    if (proj.pierce > 0) {
                        proj.pierce -= 1;
                    } else {
                        consumed = true;
                        break;
                    }
                }

                if (consumed) toRemove.push(id);
            } else {
                // Enemy Projectile -> Players (respecting Dash invulnerability!)
                const nearPlayers = this._playerGrid.queryRadius(proj.x, proj.y, proj.size + WORLD_CFG.PLAYER_SIZE + 8, []);
                for (let k = 0; k < nearPlayers.length; k++) {
                    const p = nearPlayers[k];
                    if (p.dead) continue;
                    const hitDist = proj.size + p.r;
                    if (distSq(proj.x, proj.y, p.x, p.y) > hitDist * hitDist) continue;

                    // Dashing players pass straight through projectiles untouched!
                    if (p.invulnTimer > 0) continue;

                    const ang = Math.atan2(proj.vy, proj.vx);
                    const attacker = zone.enemies.get(proj.ownerId) || null;
                    this._damagePlayer(zone, p, proj.dmg, attacker, ang, proj.kb || 160, proj.status);
                    toRemove.push(id);
                    break;
                }
            }
        }

        for (let i = 0; i < toRemove.length; i++) {
            zone.projectiles.delete(toRemove[i]);
        }
    }

    _triggerProjectileExplosion(zone, proj, excludeEnemyId = null) {
        const ef = proj.effect || {};
        const radius = ef.explosionRadius || 100;
        const splash = this._enemyGrid.queryRadius(proj.x, proj.y, radius + 35, []);

        for (let i = 0; i < splash.length; i++) {
            const en = splash[i];
            if (en.isAlly || en.hp <= 0 || en.id === excludeEnemyId) continue;
            if (Math.hypot(en.x - proj.x, en.y - proj.y) > radius + en.size) continue;

            const splashDmg = Math.max(1, Math.round(proj.dmg * 0.72));
            en.hp -= splashDmg;
            en.lastHitBy = proj.ownerId;
            en.contributors.add(proj.ownerId);

            const pushAng = Math.atan2(en.y - proj.y, en.x - proj.x);
            const kb = (ef.knockbackOut || proj.kb || 220) * (1 - (en.kbResist || 0));
            en.vx += Math.cos(pushAng) * kb;
            en.vy += Math.sin(pushAng) * kb;

            if (ef.burnDps) {
                en.burnDps = Math.max(en.burnDps, ef.burnDps);
                en.burnTimer = Math.max(en.burnTimer, ef.burnDuration || 3.5);
                en.burnSourceId = proj.ownerId;
            }
            if (en.hp <= 0) {
                this._handleEnemyDeath(zone, en, proj.ownerId);
            }
        }

        this.onEvent(zone.id, {
            type: 'combat_fx',
            kind: 'explosion',
            spellId: proj.kind,
            x: Math.round(proj.x),
            y: Math.round(proj.y),
            radius,
            color: proj.color,
            secondaryColor: proj.secondaryColor
        });
    }

    _stepZoneDrops(zone, playersInZone, dt) {
        if (zone.drops.size === 0) return;

        const pickupRSq = 55 * 55;
        const toRemove = [];

        for (const [dropId, drop] of zone.drops) {
            drop.ttl -= dt;
            if (drop.ttl <= 0) {
                toRemove.push(dropId);
                continue;
            }

            // Auto-pickup within 55px
            for (let i = 0; i < playersInZone.length; i++) {
                const p = playersInZone[i];
                if (p.dead) continue;
                if (distSq(p.x, p.y, drop.x, drop.y) > pickupRSq) continue;

                let label = drop.name;
                if (drop.kind === 'gold') {
                    const amt = Math.round(drop.qty * p.stats.goldMult);
                    p.profile.gold = Math.min(99999999, p.profile.gold + amt);
                    label = `+${amt} Gold`;
                } else if (drop.kind === 'health_orb') {
                    const heal = Math.round(p.stats.maxHp * 0.28);
                    p.hp = Math.min(p.stats.maxHp, p.hp + heal);
                    label = `+${heal} HP`;
                } else if (drop.kind === 'material') {
                    p.profile.materials[drop.itemId] = (p.profile.materials[drop.itemId] || 0) + drop.qty;
                    this._advanceQuest(p, 'gather', drop.itemId, drop.qty);
                    label = `+${drop.qty} ${drop.name}`;
                } else if (drop.kind === 'rune') {
                    if (!p.profile.ownedRunes.includes(drop.itemId)) {
                        p.profile.ownedRunes.push(drop.itemId);
                        this._autoSlotRuneIfEmpty(p.profile, drop.itemId);
                        this._recomputeStats(p, true);
                        label = `Unlocked ${drop.name}!`;
                    } else {
                        const bonusGold = Math.round((GameData.RUNES[drop.itemId]?.cost || 400) * 0.4);
                        p.profile.gold += bonusGold;
                        label = `Duplicate Rune (+${bonusGold}g)`;
                    }
                }

                this.onEvent(zone.id, {
                    type: 'combat_fx',
                    kind: 'loot_pickup',
                    playerId: p.id,
                    x: drop.x,
                    y: drop.y,
                    label,
                    color: drop.color
                });
                this._sendProfileSync(p);
                toRemove.push(dropId);
                break;
            }
        }

        for (let i = 0; i < toRemove.length; i++) {
            zone.drops.delete(toRemove[i]);
        }
    }

    _stepOverworldSpawners(zone, dt) {
        zone.spawnerTickAcc += dt;
        if (zone.spawnerTickAcc < 1.0) return;
        const stepSec = zone.spawnerTickAcc;
        zone.spawnerTickAcc = 0;

        for (let i = 0; i < zone.biomeSpawners.length; i++) {
            const sp = zone.biomeSpawners[i];
            if (sp.enemyId && zone.enemies.has(sp.enemyId)) continue;
            sp.enemyId = null;
            sp.respawnTimer -= stepSec;
            if (sp.respawnTimer <= 0 && zone.enemies.size < 72) {
                this._spawnFromBiomeAnchor(zone, sp);
            }
        }
    }

    _stepSnowWaves(zone, dt) {
        if (zone.cleared || zone.waveState === 'cleared' || zone.waveState === 'idle') return;

        if (zone.waveState === 'active') {
            let aliveHostiles = 0;
            for (const e of zone.enemies.values()) {
                if (!e.isAlly && e.hp > 0) aliveHostiles++;
            }
            if (aliveHostiles === 0) {
                if (zone.waveIndex + 1 < zone.waveTotal) {
                    zone.waveState = 'countdown';
                    zone.waveCountdown = 2.5;
                    this.onEvent(zone.id, {
                        type: 'combat_fx',
                        kind: 'wave_banner',
                        dungeonId: zone.id,
                        wave: zone.waveIndex + 2,
                        totalWaves: zone.waveTotal,
                        label: `Wave ${zone.waveIndex + 2} incoming...`,
                        incoming: true,
                        countdown: 2.5
                    });
                } else {
                    zone.waveState = 'cleared';
                    zone.cleared = true;
                }
            }
        } else if (zone.waveState === 'countdown') {
            zone.waveCountdown -= dt;
            if (zone.waveCountdown <= 0) {
                this._startSnowWave(zone, zone.waveIndex + 1);
            }
        }
    }

    // ---------------------------------------------------------------------
    // COMPACT PER-ZONE SNAPSHOT (SENT AT 25 HZ)
    // ---------------------------------------------------------------------

    getZoneSnapshot(zoneId) {
        const zone = this.zones.get(zoneId);
        if (!zone) return null;

        const players = [];
        for (const p of this.players.values()) {
            if (p.zone !== zoneId) continue;
            players.push({
                id: p.id,
                name: p.name,
                color: p.color,
                x: Math.round(p.x),
                y: Math.round(p.y),
                angle: Number(p.angle.toFixed(2)),
                swingAngle: Number(p.swingAngle.toFixed(2)),
                hp: Math.round(p.hp),
                maxHp: p.stats.maxHp,
                mana: Math.round(p.mana),
                maxMana: p.stats.maxMana,
                stamina: Math.round(p.stamina),
                maxStamina: p.stats.maxStamina,
                level: p.profile.level,
                weapon: p.profile.weapon,
                armor: p.profile.armor,
                pickaxe: p.profile.pickaxe,
                axe: p.profile.axe,
                activeTool: p.activeTool,
                enchantment: p.profile.enchantment,
                armorEnchantment: p.profile.armorEnchantment,
                dashing: p.dashTimer > 0,
                invuln: p.invulnTimer > 0,
                burning: p.burnTimer > 0,
                slowed: p.slowTimer > 0,
                dead: p.dead
            });
        }

        const enemies = [];
        let aliveHostiles = 0;
        for (const e of zone.enemies.values()) {
            if (!e.isAlly) aliveHostiles++;
            enemies.push({
                id: e.id,
                type: e.type,
                name: e.name,
                x: Math.round(e.x),
                y: Math.round(e.y),
                angle: Number(e.angle.toFixed(2)),
                hp: Math.max(0, Math.round(e.hp)),
                maxHp: e.maxHp,
                size: e.size,
                isBoss: e.isBoss,
                isAlly: e.isAlly,
                ownerId: e.ownerId,
                burning: e.burnTimer > 0,
                slowed: e.slowTimer > 0,
                stunned: e.stunTimer > 0,
                attacking: e.attackingTimer > 0,
                charging: e.chargeTimer > 0,
                phase: e.phase
            });
        }

        const projectiles = [];
        for (const pr of zone.projectiles.values()) {
            projectiles.push({
                id: pr.id,
                kind: pr.kind,
                ownerType: pr.ownerType,
                ownerId: pr.ownerId,
                x: Math.round(pr.x),
                y: Math.round(pr.y),
                vx: Math.round(pr.vx),
                vy: Math.round(pr.vy),
                size: pr.size,
                color: pr.color,
                secondaryColor: pr.secondaryColor
            });
        }

        const drops = [];
        for (const d of zone.drops.values()) {
            drops.push({
                id: d.id,
                kind: d.kind,
                itemId: d.itemId,
                qty: d.qty,
                name: d.name,
                color: d.color,
                x: d.x,
                y: d.y
            });
        }

        const depletedNodes = [];
        const damagedNodes = [];
        if (zone.resourceNodes && zone.resourceNodes.size > 0) {
            for (const n of zone.resourceNodes.values()) {
                if (n.depleted) {
                    depletedNodes.push(n.id);
                } else if (n.hp < n.maxHp) {
                    damagedNodes.push({ id: n.id, hp: Math.round(n.hp), maxHp: n.maxHp });
                }
            }
        }

        const brokenPots = [];
        if (zone.pots && zone.pots.size > 0) {
            for (const pt of zone.pots.values()) {
                if (pt.broken) brokenPots.push(pt.id);
            }
        }

        const waveInfo = zone.id === 'snow'
            ? {
                wave: Math.max(0, zone.waveIndex + 1),
                totalWaves: zone.waveTotal,
                label: zone.waveLabel,
                state: zone.waveState,
                countdown: Number(Math.max(0, zone.waveCountdown).toFixed(1)),
                remaining: aliveHostiles
            }
            : null;

        return {
            zone: zoneId,
            worldTime: Number(this.worldTime.toFixed(2)),
            zoneElapsed: Number(zone.elapsed.toFixed(2)),
            dungeonCleared: Boolean(zone.cleared),
            players,
            enemies,
            projectiles,
            drops,
            depletedNodes,
            damagedNodes,
            brokenPots,
            waveInfo
        };
    }

    // ---------------------------------------------------------------------
    // ECONOMY, CRAFTING, EQUIPMENT, SKILLS, CONSUMABLES & QUESTS
    // ---------------------------------------------------------------------

    _resolveItemTypeAndDef(itemType, itemId) {
        if (itemType) {
            const norm = itemType === 'weaponEnchant' ? 'enchantment'
                : (itemType === 'armorEnchant' || itemType === 'armorEnchantment' ? 'armor_enchantment' : itemType);
            const def = GameData.getItemDef(norm, itemId);
            if (def) return { type: norm, def };
        }
        const order = ['weapon', 'tool', 'armor', 'spell', 'rune', 'enchantment', 'armor_enchantment', 'consumable', 'material'];
        for (let i = 0; i < order.length; i++) {
            const def = GameData.getItemDef(order[i], itemId);
            if (def) return { type: order[i], def };
        }
        return null;
    }

    _autoSlotRuneIfEmpty(profile, runeId) {
        if (profile.weaponRunes.includes(runeId) || profile.armorRunes.includes(runeId)) return;
        for (let i = 0; i < 2; i++) {
            if (!profile.weaponRunes[i]) {
                profile.weaponRunes[i] = runeId;
                syncCombinedRunes(profile);
                return;
            }
        }
        for (let i = 0; i < 2; i++) {
            if (!profile.armorRunes[i]) {
                profile.armorRunes[i] = runeId;
                syncCombinedRunes(profile);
                return;
            }
        }
    }

    handleBuyItem(clientId, msg = {}) {
        const p = this.players.get(clientId);
        if (!p) return;

        const itemId = msg.itemId || msg.id;
        const resolved = this._resolveItemTypeAndDef(msg.itemType || msg.category, itemId);
        if (!resolved) {
            this._sendToast(clientId, 'Item not found.', 'error');
            return;
        }

        const { type, def } = resolved;
        const profile = p.profile;
        const qty = (type === 'consumable' || type === 'material')
            ? clamp(Math.floor(Number(msg.qty) || 1), 1, 99)
            : 1;

        const unitPrice = type === 'material' ? def.buyPrice : def.cost;
        if (typeof unitPrice !== 'number' || unitPrice < 0) {
            this._sendToast(clientId, `${def.name} cannot be purchased directly.`, 'warn');
            return;
        }
        const totalCost = unitPrice * qty;

        if (profile.gold < totalCost) {
            this._sendToast(clientId, `Need ${totalCost} Gold (you have ${profile.gold}).`, 'warn');
            return;
        }

        if (type === 'weapon') {
            if (profile.ownedWeapons.includes(itemId)) {
                this._sendToast(clientId, `You already own ${def.name}.`, 'info');
                return;
            }
            profile.gold -= totalCost;
            profile.ownedWeapons.push(itemId);
            if (msg.autoEquip) profile.weapon = itemId;
        } else if (type === 'tool') {
            if (profile.ownedTools.includes(itemId)) {
                this._sendToast(clientId, `You already own ${def.name}.`, 'info');
                return;
            }
            profile.gold -= totalCost;
            profile.ownedTools.push(itemId);
            // Auto-equip higher tier tool
            const curId = def.toolType === 'pickaxe' ? profile.pickaxe : profile.axe;
            const curTool = GameData.TOOLS[curId];
            if (!curTool || def.tier > curTool.tier) {
                if (def.toolType === 'pickaxe') profile.pickaxe = itemId;
                else profile.axe = itemId;
            }
        } else if (type === 'armor') {
            if (profile.ownedArmors.includes(itemId)) {
                this._sendToast(clientId, `You already own ${def.name}.`, 'info');
                return;
            }
            profile.gold -= totalCost;
            profile.ownedArmors.push(itemId);
            if (profile.armor === 'none' || msg.autoEquip) profile.armor = itemId;
        } else if (type === 'spell') {
            if (profile.ownedSpells.includes(itemId)) {
                this._sendToast(clientId, `You already know ${def.name}.`, 'info');
                return;
            }
            profile.gold -= totalCost;
            profile.ownedSpells.push(itemId);
            const emptySlot = profile.equippedSpells.indexOf(null);
            if (emptySlot !== -1) profile.equippedSpells[emptySlot] = itemId;
        } else if (type === 'rune') {
            if (profile.ownedRunes.includes(itemId)) {
                this._sendToast(clientId, `You already own ${def.name}.`, 'info');
                return;
            }
            profile.gold -= totalCost;
            profile.ownedRunes.push(itemId);
            this._autoSlotRuneIfEmpty(profile, itemId);
        } else if (type === 'enchantment') {
            if (profile.ownedEnchantments.includes(itemId)) {
                this._sendToast(clientId, `You already own ${def.name}.`, 'info');
                return;
            }
            profile.gold -= totalCost;
            profile.ownedEnchantments.push(itemId);
            if (!profile.enchantment) profile.enchantment = itemId;
        } else if (type === 'armor_enchantment') {
            if (profile.ownedArmorEnchantments.includes(itemId)) {
                this._sendToast(clientId, `You already own ${def.name}.`, 'info');
                return;
            }
            profile.gold -= totalCost;
            profile.ownedArmorEnchantments.push(itemId);
            if (!profile.armorEnchantment) profile.armorEnchantment = itemId;
        } else if (type === 'consumable') {
            profile.gold -= totalCost;
            profile.consumables[itemId] = (profile.consumables[itemId] || 0) + qty;
        } else if (type === 'material') {
            profile.gold -= totalCost;
            profile.materials[itemId] = (profile.materials[itemId] || 0) + qty;
        }

        this._recomputeStats(p, true);
        this._sendProfileSync(p);
        this._sendToast(clientId, `Purchased ${qty > 1 ? `${qty}x ` : ''}${def.name}!`, 'success');
    }

    handleSellItem(clientId, msg = {}) {
        const p = this.players.get(clientId);
        if (!p) return;

        const itemId = msg.itemId || msg.id;
        const qtyReq = Math.max(1, Math.floor(Number(msg.qty) || 1));
        const profile = p.profile;

        if (GameData.MATERIALS[itemId]) {
            const owned = profile.materials[itemId] || 0;
            if (owned <= 0) {
                this._sendToast(clientId, 'You do not have any to sell.', 'warn');
                return;
            }
            const sellQty = Math.min(owned, qtyReq);
            const mat = GameData.MATERIALS[itemId];
            const earned = (mat.sellPrice || 1) * sellQty;
            profile.materials[itemId] -= sellQty;
            if (profile.materials[itemId] <= 0) delete profile.materials[itemId];
            profile.gold = Math.min(99999999, profile.gold + earned);

            this._sendProfileSync(p);
            this._sendToast(clientId, `Sold ${sellQty}x ${mat.name} for ${earned} Gold!`, 'success');
            return;
        }

        if (GameData.CONSUMABLES[itemId]) {
            const owned = profile.consumables[itemId] || 0;
            if (owned <= 0) return;
            const sellQty = Math.min(owned, qtyReq);
            const con = GameData.CONSUMABLES[itemId];
            const earned = Math.max(1, Math.floor((con.cost || 10) * 0.5)) * sellQty;
            profile.consumables[itemId] -= sellQty;
            if (profile.consumables[itemId] <= 0) delete profile.consumables[itemId];
            profile.gold = Math.min(99999999, profile.gold + earned);

            this._sendProfileSync(p);
            this._sendToast(clientId, `Sold ${sellQty}x ${con.name} for ${earned} Gold!`, 'success');
            return;
        }

        if (GameData.RUNES[itemId]) {
            const rIdx = profile.ownedRunes.indexOf(itemId);
            if (rIdx < 0) return;
            const rune = GameData.RUNES[itemId];
            profile.ownedRunes.splice(rIdx, 1);
            // Unsocket if equipped
            for (let i = 0; i < 2; i += 1) {
                if (profile.weaponRunes[i] === itemId) profile.weaponRunes[i] = null;
                if (profile.armorRunes[i] === itemId) profile.armorRunes[i] = null;
            }
            syncCombinedRunes(profile);
            const earned = Math.max(10, Math.floor((rune.cost || 200) * 0.5));
            profile.gold = Math.min(99999999, profile.gold + earned);
            this._recomputeStats(p, true);
            this._sendProfileSync(p);
            this._sendToast(clientId, `Sold ${rune.name} for ${earned} Gold!`, 'success');
        }
    }

    handleSellAllLoot(clientId, msg = {}) {
        const p = this.players.get(clientId);
        if (!p) return;

        const profile = p.profile;
        const mode = msg.mode || 'drops'; // 'drops' (monster drops only) | 'all' (all materials)
        const allowedCategories = Array.isArray(msg.categories)
            ? new Set(msg.categories)
            : (mode === 'all' ? new Set(['drop', 'ore', 'wood', 'relic']) : new Set(['drop']));

        let totalGold = 0;
        let totalItems = 0;

        for (const [matId, qty] of Object.entries(profile.materials)) {
            if (qty <= 0) continue;
            const mat = GameData.MATERIALS[matId];
            if (!mat || !allowedCategories.has(mat.category)) continue;
            totalGold += (mat.sellPrice || 1) * qty;
            totalItems += qty;
            delete profile.materials[matId];
        }

        if (totalItems === 0) {
            this._sendToast(clientId, 'No matching loot to sell right now.', 'info');
            return;
        }

        profile.gold = Math.min(99999999, profile.gold + totalGold);
        this._sendProfileSync(p);
        this._sendToast(clientId, `Sold ${totalItems} loot items for ${totalGold} Gold!`, 'success');
    }

    handleCraftItem(clientId, msg = {}) {
        const p = this.players.get(clientId);
        if (!p) return;

        const recipe = GameData.RECIPES_BY_ID[msg.recipeId];
        if (!recipe) {
            this._sendToast(clientId, 'Crafting recipe not found.', 'error');
            return;
        }

        const profile = p.profile;

        // Prevent duplicate crafting of unique gear
        if (recipe.outputType === 'weapon' && profile.ownedWeapons.includes(recipe.outputId)) {
            this._sendToast(clientId, 'You already own this weapon!', 'info');
            return;
        }
        if (recipe.outputType === 'tool' && profile.ownedTools.includes(recipe.outputId)) {
            this._sendToast(clientId, 'You already own this tool!', 'info');
            return;
        }
        if (recipe.outputType === 'armor' && profile.ownedArmors.includes(recipe.outputId)) {
            this._sendToast(clientId, 'You already own this armor!', 'info');
            return;
        }
        if (recipe.outputType === 'rune' && profile.ownedRunes.includes(recipe.outputId)) {
            this._sendToast(clientId, 'You already own this rune!', 'info');
            return;
        }

        if (profile.gold < (recipe.goldCost || 0)) {
            this._sendToast(clientId, `Not enough Gold (requires ${recipe.goldCost}g).`, 'warn');
            return;
        }

        for (const [matId, needQty] of Object.entries(recipe.materials || {})) {
            if ((profile.materials[matId] || 0) < needQty) {
                const mDef = GameData.MATERIALS[matId];
                this._sendToast(clientId, `Missing ${mDef ? mDef.name : matId} (need ${needQty}).`, 'warn');
                return;
            }
        }

        // Deduct gold & materials
        profile.gold -= (recipe.goldCost || 0);
        for (const [matId, needQty] of Object.entries(recipe.materials || {})) {
            profile.materials[matId] -= needQty;
            if (profile.materials[matId] <= 0) delete profile.materials[matId];
        }

        // Grant output
        const qty = recipe.outputQty || 1;
        const outDef = GameData.getItemDef(recipe.outputType, recipe.outputId);

        if (recipe.outputType === 'material') {
            profile.materials[recipe.outputId] = (profile.materials[recipe.outputId] || 0) + qty;
        } else if (recipe.outputType === 'consumable') {
            profile.consumables[recipe.outputId] = (profile.consumables[recipe.outputId] || 0) + qty;
        } else if (recipe.outputType === 'weapon') {
            profile.ownedWeapons.push(recipe.outputId);
            profile.weapon = recipe.outputId;
        } else if (recipe.outputType === 'tool') {
            profile.ownedTools.push(recipe.outputId);
            if (outDef && outDef.toolType === 'pickaxe') profile.pickaxe = recipe.outputId;
            else if (outDef && outDef.toolType === 'axe') profile.axe = recipe.outputId;
        } else if (recipe.outputType === 'armor') {
            profile.ownedArmors.push(recipe.outputId);
            profile.armor = recipe.outputId;
        } else if (recipe.outputType === 'rune') {
            profile.ownedRunes.push(recipe.outputId);
            this._autoSlotRuneIfEmpty(profile, recipe.outputId);
        }

        this._recomputeStats(p, true);
        this._sendProfileSync(p);
        this._sendToast(clientId, `Forged ${qty > 1 ? `${qty}x ` : ''}${outDef ? outDef.name : recipe.outputId}!`, 'success');
    }

    handleEquipItem(clientId, msg = {}) {
        const p = this.players.get(clientId);
        if (!p) return;

        const profile = p.profile;
        const slotType = msg.slotType || msg.itemType || msg.typeSlot;
        const itemId = msg.itemId === undefined ? null : msg.itemId;
        const slotIdx = msg.slot != null ? Math.floor(Number(msg.slot)) : Math.floor(Number(msg.slotIndex) || 0);

        if (slotType === 'weapon') {
            if (!itemId || !profile.ownedWeapons.includes(itemId)) return;
            profile.weapon = itemId;
            p.activeTool = 'weapon';
        } else if (slotType === 'armor') {
            if (!itemId || !profile.ownedArmors.includes(itemId)) return;
            profile.armor = itemId;
        } else if (slotType === 'pickaxe' || slotType === 'axe' || slotType === 'tool') {
            if (!itemId || !profile.ownedTools.includes(itemId)) return;
            const toolDef = GameData.TOOLS[itemId];
            if (!toolDef) return;
            if (toolDef.toolType === 'pickaxe') profile.pickaxe = itemId;
            else if (toolDef.toolType === 'axe') profile.axe = itemId;
        } else if (slotType === 'activeTool' || slotType === 'toolMode') {
            if (itemId === 'weapon' || itemId === 'pickaxe' || itemId === 'axe') {
                p.activeTool = itemId;
            }
            return;
        } else if (slotType === 'weaponEnchant' || slotType === 'enchantment') {
            if (itemId === null) {
                profile.enchantment = null;
            } else if (profile.ownedEnchantments.includes(itemId)) {
                profile.enchantment = itemId;
            } else {
                return;
            }
        } else if (slotType === 'armorEnchant' || slotType === 'armorEnchantment' || slotType === 'armor_enchantment') {
            if (itemId === null) {
                profile.armorEnchantment = null;
            } else if (profile.ownedArmorEnchantments.includes(itemId)) {
                profile.armorEnchantment = itemId;
            } else {
                return;
            }
        } else if (slotType === 'weaponRune' || slotType === 'armorRune') {
            if (slotIdx < 0 || slotIdx > 1) return;
            const targetArr = slotType === 'weaponRune' ? profile.weaponRunes : profile.armorRunes;
            if (itemId === null) {
                targetArr[slotIdx] = null;
            } else {
                if (!profile.ownedRunes.includes(itemId)) return;
                // Remove from any other weapon/armor rune slot so a rune is never double-counted
                for (let i = 0; i < 2; i++) {
                    if (profile.weaponRunes[i] === itemId) profile.weaponRunes[i] = null;
                    if (profile.armorRunes[i] === itemId) profile.armorRunes[i] = null;
                }
                targetArr[slotIdx] = itemId;
            }
            syncCombinedRunes(profile);
        } else if (slotType === 'spell') {
            if (slotIdx < 0 || slotIdx > 3) return;
            if (itemId === null) {
                profile.equippedSpells[slotIdx] = null;
            } else {
                if (!profile.ownedSpells.includes(itemId)) return;
                const existingIdx = profile.equippedSpells.indexOf(itemId);
                if (existingIdx !== -1 && existingIdx !== slotIdx) {
                    const prev = profile.equippedSpells[slotIdx];
                    profile.equippedSpells[existingIdx] = prev;
                }
                profile.equippedSpells[slotIdx] = itemId;
            }
        } else {
            return;
        }

        this._recomputeStats(p, false);
        this._sendProfileSync(p);
    }

    handleBuySkill(clientId, msg = {}) {
        const p = this.players.get(clientId);
        if (!p) return;

        const skillId = msg.skillId;
        const skill = GameData.SKILL_TREE_BY_ID[skillId];
        if (!skill) {
            this._sendToast(clientId, 'Skill not found.', 'error');
            return;
        }

        const profile = p.profile;
        const currentLvl = profile.skills[skillId] || 0;
        if (currentLvl >= skill.maxLvl) {
            this._sendToast(clientId, `${skill.name} is already maxed!`, 'info');
            return;
        }

        if (skill.parentId && (profile.skills[skill.parentId] || 0) < 1) {
            const parentDef = GameData.SKILL_TREE_BY_ID[skill.parentId];
            this._sendToast(clientId, `Unlock ${parentDef ? parentDef.name : skill.parentId} first!`, 'warn');
            return;
        }

        if (profile.skillPoints < skill.cost) {
            this._sendToast(clientId, `Need ${skill.cost} Skill Point(s).`, 'warn');
            return;
        }

        profile.skillPoints -= skill.cost;
        profile.skills[skillId] = currentLvl + 1;

        this._recomputeStats(p, true);
        this._sendProfileSync(p);
        this._sendToast(clientId, `Upgraded ${skill.name} (Lv. ${currentLvl + 1}/${skill.maxLvl})!`, 'success');
    }

    handleUseConsumable(clientId, msg = {}) {
        const p = this.players.get(clientId);
        if (!p || p.dead) return;
        if (p.consumableCooldown > 0) return;

        const itemId = msg.itemId || msg.consumableId;
        const def = GameData.CONSUMABLES[itemId];
        if (!def) return;

        const owned = p.profile.consumables[itemId] || 0;
        if (owned <= 0) {
            this._sendToast(clientId, `Out of ${def.name}!`, 'warn');
            return;
        }

        p.profile.consumables[itemId] = owned - 1;
        if (p.profile.consumables[itemId] <= 0) delete p.profile.consumables[itemId];
        p.consumableCooldown = def.cooldown || 4.0;

        let healAmount = 0;
        let manaAmount = 0;
        if (def.healPct) {
            healAmount = Math.round(p.stats.maxHp * def.healPct);
            p.hp = Math.min(p.stats.maxHp, p.hp + healAmount);
        }
        if (def.manaPct) {
            manaAmount = Math.round(p.stats.maxMana * def.manaPct);
            p.mana = Math.min(p.stats.maxMana, p.mana + manaAmount);
        }

        this.onEvent(p.zone, {
            type: 'combat_fx',
            kind: 'consumable_use',
            playerId: clientId,
            itemId,
            x: Math.round(p.x),
            y: Math.round(p.y),
            healAmount,
            manaAmount,
            color: def.color
        });
        this._sendProfileSync(p);
    }

    handleAcceptQuest(clientId, msg = {}) {
        const p = this.players.get(clientId);
        if (!p) return;

        const questId = msg.questId;
        const def = GameData.QUESTS_BY_ID[questId];
        if (!def) {
            this._sendToast(clientId, 'Quest not found.', 'error');
            return;
        }

        if (p.profile.quests.completed.includes(questId)) {
            this._sendToast(clientId, 'You already completed this quest!', 'info');
            return;
        }
        if (p.profile.quests.active[questId]) {
            this._sendToast(clientId, 'Quest is already active.', 'info');
            return;
        }

        p.profile.quests.active[questId] = {
            id: questId,
            progress: 0,
            targetCount: def.targetCount,
            completed: false
        };

        this._sendProfileSync(p);
        this._sendToast(clientId, `Accepted Quest: ${def.title}`, 'success');
    }

    handleClaimQuest(clientId, msg = {}) {
        const p = this.players.get(clientId);
        if (!p) return;

        const questId = msg.questId;
        const def = GameData.QUESTS_BY_ID[questId];
        const qState = p.profile.quests.active[questId];
        if (!def || !qState) {
            this._sendToast(clientId, 'Quest is not active.', 'warn');
            return;
        }
        if (qState.progress < def.targetCount) {
            this._sendToast(clientId, `Quest not finished yet (${qState.progress}/${def.targetCount}).`, 'warn');
            return;
        }

        delete p.profile.quests.active[questId];
        if (!p.profile.quests.completed.includes(questId)) {
            p.profile.quests.completed.push(questId);
        }

        this._grantExpAndGold(p, def.rewardExp || 0, def.rewardGold || 0);

        if (def.rewardMat && GameData.MATERIALS[def.rewardMat.id]) {
            const mId = def.rewardMat.id;
            p.profile.materials[mId] = (p.profile.materials[mId] || 0) + (def.rewardMat.qty || 1);
        }

        if (def.rewardRune && GameData.RUNES[def.rewardRune]) {
            if (!p.profile.ownedRunes.includes(def.rewardRune)) {
                p.profile.ownedRunes.push(def.rewardRune);
                this._autoSlotRuneIfEmpty(p.profile, def.rewardRune);
                this._recomputeStats(p, true);
            } else {
                p.profile.gold += 300;
            }
        }

        this._sendProfileSync(p);
        this._sendToast(clientId, `Claimed Quest Rewards for "${def.title}"!`, 'success');
    }

    // ---------------------------------------------------------------------
    // ATOMIC PLAYER-TO-PLAYER TRADE MANAGER
    // ---------------------------------------------------------------------

    _findPlayerTrade(clientId) {
        for (const trade of this.trades.values()) {
            if (trade.aId === clientId || trade.bId === clientId) {
                return trade;
            }
        }
        return null;
    }

    _serializeTrade(trade) {
        const pA = this.players.get(trade.aId);
        const pB = this.players.get(trade.bId);
        return {
            tradeId: trade.id,
            status: trade.status,
            aId: trade.aId,
            aName: pA ? pA.name : 'Unknown',
            bId: trade.bId,
            bName: pB ? pB.name : 'Unknown',
            offers: cloneJson(trade.offers),
            locked: Object.assign({}, trade.locked)
        };
    }

    _sendTradeState(trade) {
        const payload = {
            type: 'trade_state',
            trade: this._serializeTrade(trade)
        };
        this.onClientPacket(trade.aId, payload);
        this.onClientPacket(trade.bId, payload);
    }

    requestTrade(fromId, targetId) {
        const fromP = this.players.get(fromId);
        const targetP = this.players.get(targetId);
        if (!fromP || !targetP || fromId === targetId) {
            this._sendToast(fromId, 'Invalid trade partner.', 'error');
            return;
        }
        if (this._findPlayerTrade(fromId)) {
            this._sendToast(fromId, 'You are already in a trade.', 'warn');
            return;
        }
        if (this._findPlayerTrade(targetId)) {
            this._sendToast(fromId, `${targetP.name} is currently busy in another trade.`, 'warn');
            return;
        }

        const tradeId = `tr_${this._nextTradeId++}`;
        const trade = {
            id: tradeId,
            aId: fromId,
            bId: targetId,
            status: 'pending',
            offers: {
                [fromId]: { gold: 0, materials: {}, consumables: {} },
                [targetId]: { gold: 0, materials: {}, consumables: {} }
            },
            locked: {
                [fromId]: false,
                [targetId]: false
            }
        };

        this.trades.set(tradeId, trade);

        this.onClientPacket(targetId, {
            type: 'trade_request',
            tradeId,
            fromId,
            fromName: fromP.name
        });
        this.onClientPacket(fromId, {
            type: 'trade_pending',
            tradeId,
            targetId,
            targetName: targetP.name
        });
    }

    respondTrade(clientId, tradeId, accept) {
        const trade = tradeId ? this.trades.get(tradeId) : this._findPlayerTrade(clientId);
        if (!trade || trade.status !== 'pending' || trade.bId !== clientId) return;

        if (!accept) {
            this.trades.delete(trade.id);
            const packet = { type: 'trade_cancelled', tradeId: trade.id, reason: 'Trade request declined.' };
            this.onClientPacket(trade.aId, packet);
            this.onClientPacket(trade.bId, packet);
            return;
        }

        trade.status = 'open';
        this._sendTradeState(trade);
    }

    updateTrade(clientId, tradeId, rawOffer = {}) {
        const trade = tradeId ? this.trades.get(tradeId) : this._findPlayerTrade(clientId);
        if (!trade || trade.status !== 'open') return;
        if (trade.aId !== clientId && trade.bId !== clientId) return;

        const player = this.players.get(clientId);
        if (!player) return;

        const profile = player.profile;
        const cleanOffer = { gold: 0, materials: {}, consumables: {}, runes: {} };

        cleanOffer.gold = clamp(Math.floor(Number(rawOffer.gold) || 0), 0, profile.gold);

        if (rawOffer.materials && typeof rawOffer.materials === 'object') {
            for (const [matId, qty] of Object.entries(rawOffer.materials)) {
                if (!GameData.MATERIALS[matId]) continue;
                const maxOwned = profile.materials[matId] || 0;
                const cleanQty = clamp(Math.floor(Number(qty) || 0), 0, maxOwned);
                if (cleanQty > 0) cleanOffer.materials[matId] = cleanQty;
            }
        }

        if (rawOffer.consumables && typeof rawOffer.consumables === 'object') {
            for (const [conId, qty] of Object.entries(rawOffer.consumables)) {
                if (!GameData.CONSUMABLES[conId]) continue;
                const maxOwned = profile.consumables[conId] || 0;
                const cleanQty = clamp(Math.floor(Number(qty) || 0), 0, maxOwned);
                if (cleanQty > 0) cleanOffer.consumables[conId] = cleanQty;
            }
        }

        if (rawOffer.runes && typeof rawOffer.runes === 'object') {
            for (const [runeId, qty] of Object.entries(rawOffer.runes)) {
                if (!GameData.RUNES[runeId]) continue;
                if (Number(qty) > 0 && profile.ownedRunes.includes(runeId)) {
                    cleanOffer.runes[runeId] = 1;
                }
            }
        }

        trade.offers[clientId] = cleanOffer;
        // CRITICAL: Reset BOTH locks on any offer edit!
        trade.locked[trade.aId] = false;
        trade.locked[trade.bId] = false;

        this._sendTradeState(trade);
    }

    _validateOfferOwnership(player, offer) {
        if (!player || !offer) return false;
        const profile = player.profile;
        if (offer.gold < 0 || offer.gold > profile.gold) return false;
        for (const [matId, qty] of Object.entries(offer.materials || {})) {
            if (qty <= 0 || (profile.materials[matId] || 0) < qty) return false;
        }
        for (const [conId, qty] of Object.entries(offer.consumables || {})) {
            if (qty <= 0 || (profile.consumables[conId] || 0) < qty) return false;
        }
        for (const [runeId, qty] of Object.entries(offer.runes || {})) {
            if (qty <= 0 || !profile.ownedRunes.includes(runeId)) return false;
        }
        return true;
    }

    lockTrade(clientId, tradeId, locked = true) {
        const trade = tradeId ? this.trades.get(tradeId) : this._findPlayerTrade(clientId);
        if (!trade || trade.status !== 'open') return;
        if (trade.aId !== clientId && trade.bId !== clientId) return;

        trade.locked[clientId] = Boolean(locked);

        if (trade.locked[trade.aId] && trade.locked[trade.bId]) {
            const pA = this.players.get(trade.aId);
            const pB = this.players.get(trade.bId);
            const offerA = trade.offers[trade.aId];
            const offerB = trade.offers[trade.bId];

            // Atomic validation of BOTH sides right before swap
            if (!this._validateOfferOwnership(pA, offerA) || !this._validateOfferOwnership(pB, offerB)) {
                trade.locked[trade.aId] = false;
                trade.locked[trade.bId] = false;
                this._sendToast(trade.aId, 'Trade failed validation: items or gold changed.', 'error');
                this._sendToast(trade.bId, 'Trade failed validation: items or gold changed.', 'error');
                this._sendTradeState(trade);
                return;
            }

            // Atomic swap
            pA.profile.gold = pA.profile.gold - offerA.gold + offerB.gold;
            pB.profile.gold = pB.profile.gold - offerB.gold + offerA.gold;

            for (const [matId, qty] of Object.entries(offerA.materials || {})) {
                pA.profile.materials[matId] -= qty;
                if (pA.profile.materials[matId] <= 0) delete pA.profile.materials[matId];
                pB.profile.materials[matId] = (pB.profile.materials[matId] || 0) + qty;
            }
            for (const [matId, qty] of Object.entries(offerB.materials || {})) {
                pB.profile.materials[matId] -= qty;
                if (pB.profile.materials[matId] <= 0) delete pB.profile.materials[matId];
                pA.profile.materials[matId] = (pA.profile.materials[matId] || 0) + qty;
            }

            for (const [conId, qty] of Object.entries(offerA.consumables || {})) {
                pA.profile.consumables[conId] -= qty;
                if (pA.profile.consumables[conId] <= 0) delete pA.profile.consumables[conId];
                pB.profile.consumables[conId] = (pB.profile.consumables[conId] || 0) + qty;
            }
            for (const [conId, qty] of Object.entries(offerB.consumables || {})) {
                pB.profile.consumables[conId] -= qty;
                if (pB.profile.consumables[conId] <= 0) delete pB.profile.consumables[conId];
                pA.profile.consumables[conId] = (pA.profile.consumables[conId] || 0) + qty;
            }

            const transferRunes = (fromP, toP, runesObj) => {
                let changed = false;
                for (const runeId of Object.keys(runesObj || {})) {
                    const idx = fromP.profile.ownedRunes.indexOf(runeId);
                    if (idx >= 0) {
                        fromP.profile.ownedRunes.splice(idx, 1);
                        for (let s = 0; s < 2; s += 1) {
                            if (fromP.profile.weaponRunes[s] === runeId) fromP.profile.weaponRunes[s] = null;
                            if (fromP.profile.armorRunes[s] === runeId) fromP.profile.armorRunes[s] = null;
                        }
                        syncCombinedRunes(fromP.profile);
                        if (!toP.profile.ownedRunes.includes(runeId)) {
                            toP.profile.ownedRunes.push(runeId);
                        }
                        changed = true;
                    }
                }
                if (changed) {
                    this._recomputeStats(fromP, true);
                    this._recomputeStats(toP, true);
                }
            };
            transferRunes(pA, pB, offerA.runes);
            transferRunes(pB, pA, offerB.runes);

            this.trades.delete(trade.id);

            this._sendProfileSync(pA);
            this._sendProfileSync(pB);
            const donePacket = { type: 'trade_completed', tradeId: trade.id };
            this.onClientPacket(trade.aId, donePacket);
            this.onClientPacket(trade.bId, donePacket);
            this._sendToast(trade.aId, `Trade with ${pB.name} completed!`, 'success');
            this._sendToast(trade.bId, `Trade with ${pA.name} completed!`, 'success');
            return;
        }

        this._sendTradeState(trade);
    }

    handleRecallTown(clientId) {
        const p = this.players.get(clientId);
        if (!p) return;

        p.zone = 'overworld';
        p.x = 0;
        p.y = 140;
        p.vx = 0;
        p.vy = 0;
        p.dead = false;
        p.hp = p.stats.maxHp;
        p.mana = p.stats.maxMana;
        p.stamina = p.stats.maxStamina;
        p.invulnTimer = Math.max(p.invulnTimer, 1.0);
        p.lastClientPosTime = Date.now();

        this.onClientPacket(clientId, {
            type: 'zone_changed',
            zone: 'overworld',
            worldSeed: this.worldSeed,
            spawn: { x: p.x, y: p.y },
            snapshot: this.getZoneSnapshot('overworld')
        });
        this._sendToast(clientId, 'Recalled to Havenbrook Town.', 'info');
    }

    cancelTrade(clientId, tradeId = null, reason = 'Trade cancelled.') {
        const trade = tradeId ? this.trades.get(tradeId) : this._findPlayerTrade(clientId);
        if (!trade) return;
        if (trade.aId !== clientId && trade.bId !== clientId) return;

        this.trades.delete(trade.id);
        const packet = { type: 'trade_cancelled', tradeId: trade.id, reason };
        this.onClientPacket(trade.aId, packet);
        this.onClientPacket(trade.bId, packet);
    }
}

module.exports = {
    LobbyWorld,
    SpatialHashGrid,
    computeDerivedStats,
    createDefaultProfile,
    sanitizeProfile
};
