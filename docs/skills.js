// =========================================================
// SKILL TREE (4 EXACT PATHS), ACTIVE SKILLS REGISTRY & SKILLS MENU UI
// =========================================================

var selectedSkillId = "rogue_stam";
var selectedSpellId = "Power Slash";
var spellEquipPopupOpen = false;
var skillsListScroll = 0;
var supportHealRings = [];

// ---------------------------------------------------------
// 1. 4-PATH SKILL TREE DEFINITION (EXACT 29 NODES + CORE)
// ---------------------------------------------------------

var SKILL_BRANCH_COLORS = {
    core:  [190, 195, 205],
    dps:   [215, 65, 58],
    rogue: [228, 168, 40],
    mage:  [65, 148, 240],
    tank:  [58, 188, 90]
};

var SKILL_BRANCH_NAMES = {
    core:  "Core",
    dps:   "DPS Path",
    rogue: "Rogue Path",
    mage:  "Mage Path",
    tank:  "Tank Path"
};

var SKILL_TREE_NODES = [
    // Center Origin
    { id: "core", name: "Adventurer", branch: "core", gx: 0, gy: 0, maxRank: 0, cost: 0, parents: [], icon: "star", desc: "Origin of your build. Pick any path." },

    // RIGHT — Rogue Path (8 nodes)
    { id: "rogue_stam",       name: "Max Stamina",    branch: "rogue", gx: 1.10, gy: 0,     maxRank: 5,  cost: 1, parents: ["core"],                              icon: "bolt",    desc: "+20 Max Stamina per rank." },
    { id: "rogue_stam_regen", name: "Stamina Regen",  branch: "rogue", gx: 2.05, gy: -0.90, maxRank: 5,  cost: 1, parents: ["rogue_stam"],                        icon: "regen",   desc: "+1 Stamina/s flat regen per rank." },
    { id: "rogue_dodge",      name: "Dodge Roll",     branch: "rogue", gx: 2.05, gy: 0.90,  maxRank: 1,  cost: 2, parents: ["rogue_stam"],                        icon: "dash",    keystone: true, desc: "Unlocks [Shift] directional dodge roll with brief i-frames." },
    { id: "rogue_spd",        name: "Movement Speed", branch: "rogue", gx: 3.05, gy: -0.90, maxRank: 10, cost: 1, parents: ["rogue_dodge", "rogue_stam_regen"],   icon: "boot",    desc: "+0.1 Movement Speed per rank." },
    { id: "rogue_dodge_cd",   name: "Dodge CD",       branch: "rogue", gx: 3.05, gy: 0.90,  maxRank: 10, cost: 1, parents: ["rogue_dodge"],                       icon: "clock",   desc: "-5% Dodge cooldown per rank." },
    { id: "rogue_silence",    name: "Silence",        branch: "rogue", gx: 4.05, gy: -0.90, maxRank: 5,  cost: 1, parents: ["rogue_spd"],                         icon: "cloak",   desc: "-5 enemy aggro range per rank (min 5)." },
    { id: "rogue_flashstep",  name: "Flashstep",      branch: "rogue", gx: 4.05, gy: 0.90,  maxRank: 1,  cost: 5, parents: ["rogue_dodge_cd"],                    icon: "flash",   capstone: true, desc: "Instant blink dodge with extended i-frames." },
    { id: "rogue_dodge_cost", name: "Dodge Cost",     branch: "rogue", gx: 5.00, gy: 0,     maxRank: 5,  cost: 1, parents: ["rogue_flashstep", "rogue_silence"],  icon: "feather", desc: "-10% Dodge stamina cost per rank." },

    // LEFT — Mage Path (4 nodes)
    { id: "mage_mana",    name: "Max Mana",             branch: "mage", gx: -1.15, gy: 0, maxRank: 5, cost: 1, parents: ["core"],       icon: "drop",  desc: "+20 Max Mana per rank." },
    { id: "mage_regen",   name: "Mana Regen",           branch: "mage", gx: -2.25, gy: 0, maxRank: 5, cost: 1, parents: ["mage_mana"],  icon: "orb",   desc: "+0.5 Mana/s flat regen per rank." },
    { id: "mage_cd",      name: "Global Spell CD",      branch: "mage", gx: -3.35, gy: 0, maxRank: 5, cost: 1, parents: ["mage_regen"], icon: "clock", desc: "-3% Global Spell & Skill cooldown per rank." },
    { id: "mage_potency", name: "Global Spell Potency", branch: "mage", gx: -4.45, gy: 0, maxRank: 5, cost: 1, parents: ["mage_cd"],    icon: "crown", capstone: true, desc: "+10% Global Spell & Skill potency per rank." },

    // BOTTOM — Tank Path (7 nodes)
    { id: "tank_hp",         name: "Max HP",           branch: "tank", gx: 0,     gy: 0.95, maxRank: 5,  cost: 1, parents: ["core"],                           icon: "heart",  desc: "+20 Max HP per rank." },
    { id: "tank_regen",      name: "HP Regen",         branch: "tank", gx: -1.00, gy: 1.80, maxRank: 5,  cost: 1, parents: ["tank_hp"],                        icon: "cross",  desc: "+0.25 HP/s flat regen per rank." },
    { id: "tank_rage",       name: "Rage",             branch: "tank", gx: 1.00,  gy: 1.80, maxRank: 1,  cost: 3, parents: ["tank_hp"],                        icon: "flame",  keystone: true, desc: "<30% HP: +60% DR, +25% DMG, +50% SPD for 10s (60s CD)." },
    { id: "tank_dr",         name: "Damage Reduction", branch: "tank", gx: -1.35, gy: 2.65, maxRank: 10, cost: 1, parents: ["tank_regen"],                     icon: "shield", desc: "+1% Damage Reduction per rank." },
    { id: "tank_adrenaline", name: "Adrenaline",       branch: "tank", gx: 1.15,  gy: 2.85, maxRank: 1,  cost: 5, parents: ["tank_rage"],                      icon: "crown",  capstone: true, desc: "Rage activates <50% HP, 30s CD, 20s duration." },
    { id: "tank_aggro",      name: "Aggro",            branch: "tank", gx: -1.00, gy: 3.50, maxRank: 10, cost: 1, parents: ["tank_dr"],                        icon: "horn",   desc: "+5 enemy aggro range per rank." },
    { id: "tank_stance",     name: "Stance",           branch: "tank", gx: 0,     gy: 4.15, maxRank: 5,  cost: 1, parents: ["tank_adrenaline", "tank_aggro"],  icon: "anchor", desc: "-10% knockback taken per rank." },

    // TOP — DPS Path (10 nodes)
    { id: "dps_global",      name: "Global Damage",   branch: "dps", gx: 0,     gy: -0.95, maxRank: 10, cost: 1, parents: ["core"],                         icon: "sword",     desc: "+5% Global Damage per rank." },
    { id: "dps_crit_dmg",    name: "Crit Damage",     branch: "dps", gx: -1.50, gy: -1.80, maxRank: 5,  cost: 1, parents: ["dps_global"],                   icon: "impact",    desc: "+20% Critical Hit Damage per rank." },
    { id: "dps_melee",       name: "Melee Damage",    branch: "dps", gx: 0,     gy: -1.90, maxRank: 5,  cost: 1, parents: ["dps_global"],                   icon: "blade",     desc: "+5% Melee Damage per rank." },
    { id: "dps_range",       name: "Ranged Damage",   branch: "dps", gx: 1.50,  gy: -1.80, maxRank: 5,  cost: 1, parents: ["dps_global"],                   icon: "arrow",     desc: "+5% Ranged (Bow & Wand) Damage per rank." },
    { id: "dps_crit_chance", name: "Crit Chance",     branch: "dps", gx: -0.85, gy: -2.70, maxRank: 5,  cost: 1, parents: ["dps_crit_dmg", "dps_melee"],    icon: "spark",     desc: "+5% Critical Hit Chance per rank." },
    { id: "dps_status_dur",  name: "Status Duration", branch: "dps", gx: 1.50,  gy: -2.70, maxRank: 5,  cost: 1, parents: ["dps_range"],                    icon: "hourglass", desc: "+10% Status Effect duration per rank." },
    { id: "dps_status_pot",  name: "Status Potency",  branch: "dps", gx: 1.50,  gy: -3.55, maxRank: 5,  cost: 1, parents: ["dps_status_dur"],               icon: "flame",     desc: "+10% Status Effect potency per rank." },
    { id: "dps_lifesteal",   name: "Lifesteal",       branch: "dps", gx: -0.85, gy: -3.55, maxRank: 5,  cost: 1, parents: ["dps_crit_chance"],              icon: "fang",      desc: "+2% Lifesteal on hit per rank." },
    { id: "dps_marker",      name: "Marker",          branch: "dps", gx: -0.85, gy: -4.35, maxRank: 1,  cost: 5, parents: ["dps_lifesteal"],                icon: "target",    capstone: true, desc: "Marks hit foes 5s: +25% DMG from all sources." },
    { id: "dps_deflection",  name: "Deflection",      branch: "dps", gx: 1.50,  gy: -4.35, maxRank: 1,  cost: 5, parents: ["dps_status_pot"],               icon: "parry",     capstone: true, desc: "Parry enemy projectiles with your sword." }
];

var SKILL_NODE_BY_ID = {};
for (var _si = 0; _si < SKILL_TREE_NODES.length; _si++) {
    SKILL_NODE_BY_ID[SKILL_TREE_NODES[_si].id] = SKILL_TREE_NODES[_si];
}

function getSkillRank(p, nodeId) {
    if (nodeId === "core") return 1;
    if (!p || !p.skills) return 0;
    return p.skills[nodeId] || 0;
}

function getTotalSpentSkillPoints(p) {
    if (!p || !p.skills) return 0;
    var total = 0;
    for (var k in p.skills) {
        var rk = p.skills[k] || 0;
        if (rk <= 0) continue;
        var nd = SKILL_NODE_BY_ID[k];
        var unitCost = (nd && nd.cost) ? nd.cost : 1;
        total += rk * unitCost;
    }
    return total;
}

function isSkillParentSatisfied(p, node) {
    if (!node || !node.parents || node.parents.length === 0) return true;
    for (var i = 0; i < node.parents.length; i++) {
        if (getSkillRank(p, node.parents[i]) > 0) return true;
    }
    return false;
}

function canUnlockSkill(p, nodeId) {
    var node = SKILL_NODE_BY_ID[nodeId];
    if (!p || !node || node.maxRank <= 0) return false;
    var cost = node.cost || 1;
    if ((p.skillPoints || 0) < cost) return false;
    if (getSkillRank(p, nodeId) >= node.maxRank) return false;
    return isSkillParentSatisfied(p, node);
}

function getPlayerLevelStatMult(p) {
    var lvl = Math.max(1, (p && p.lvl) || 1);
    return Math.pow(1.03, lvl - 1);
}

function getPlayerSkillBonuses(p) {
    // Rogue Path
    var rogueStam      = getSkillRank(p, "rogue_stam");
    var rogueStamRegen = getSkillRank(p, "rogue_stam_regen");
    var rogueDodge     = getSkillRank(p, "rogue_dodge");
    var rogueSpd       = getSkillRank(p, "rogue_spd");
    var rogueDodgeCd   = getSkillRank(p, "rogue_dodge_cd");
    var rogueSilence   = getSkillRank(p, "rogue_silence");
    var rogueFlashstep = getSkillRank(p, "rogue_flashstep");
    var rogueDodgeCost = getSkillRank(p, "rogue_dodge_cost");

    // Mage Path
    var mageMana    = getSkillRank(p, "mage_mana");
    var mageRegen   = getSkillRank(p, "mage_regen");
    var mageCd      = getSkillRank(p, "mage_cd");
    var magePotency = getSkillRank(p, "mage_potency");

    // Tank Path
    var tankHp         = getSkillRank(p, "tank_hp");
    var tankRegen      = getSkillRank(p, "tank_regen");
    var tankRage       = getSkillRank(p, "tank_rage");
    var tankDr         = getSkillRank(p, "tank_dr");
    var tankAdrenaline = getSkillRank(p, "tank_adrenaline");
    var tankAggro      = getSkillRank(p, "tank_aggro");
    var tankStance     = getSkillRank(p, "tank_stance");

    // DPS Path
    var dpsGlobal     = getSkillRank(p, "dps_global");
    var dpsCritDmg    = getSkillRank(p, "dps_crit_dmg");
    var dpsMelee      = getSkillRank(p, "dps_melee");
    var dpsRange      = getSkillRank(p, "dps_range");
    var dpsCritChance = getSkillRank(p, "dps_crit_chance");
    var dpsStatusDur  = getSkillRank(p, "dps_status_dur");
    var dpsStatusPot  = getSkillRank(p, "dps_status_pot");
    var dpsLifesteal  = getSkillRank(p, "dps_lifesteal");
    var dpsMarker     = getSkillRank(p, "dps_marker");
    var dpsDeflection = getSkillRank(p, "dps_deflection");

    var globalDmgMult     = 1 + dpsGlobal * 0.05;
    var meleeDmgMult      = 1 + dpsMelee * 0.05;
    var rangedDmgMult     = 1 + dpsRange * 0.05;
    var critChance        = Math.min(0.85, dpsCritChance * 0.05);
    var critDmgMult       = 1.5 + dpsCritDmg * 0.20;
    var statusDurMult     = 1 + dpsStatusDur * 0.10;
    var statusPotMult     = 1 + dpsStatusPot * 0.10;
    var lifestealPct      = dpsLifesteal * 0.02;
    var dodgeCooldownMult = Math.max(0.25, 1 - rogueDodgeCd * 0.05);
    var dodgeCostMult     = Math.max(0.25, 1 - rogueDodgeCost * 0.10);
    var spellCooldownMult = Math.max(0.45, 1 - mageCd * 0.03);
    var spellDmgMult      = 1 + magePotency * 0.10;
    var hasFlashstep      = rogueFlashstep > 0;

    return {
        // DPS
        globalDmgMult: globalDmgMult,
        meleeDmgMult: meleeDmgMult,
        rangedDmgMult: rangedDmgMult,
        critChance: critChance,
        critDmgMult: critDmgMult,
        statusDurMult: statusDurMult,
        statusPotMult: statusPotMult,
        lifestealPct: lifestealPct,
        hasMarker: dpsMarker > 0,
        hasDeflection: dpsDeflection > 0,

        // Rogue
        canDodge: rogueDodge > 0,
        hasFlashstep: hasFlashstep,
        dodgeCooldownMult: dodgeCooldownMult,
        dodgeCostMult: dodgeCostMult,
        dodgeCooldown: Math.max(40, Math.round(220 * dodgeCooldownMult)),
        dodgeIframes: hasFlashstep ? 70 : 45,
        bonusSpd: rogueSpd * 0.1,
        bonusStamina: rogueStam * 20,
        flatStaminaRegen: rogueStamRegen * 1.0,
        aggroDelta: tankAggro * 5 - rogueSilence * 5,

        // Mage
        bonusMana: mageMana * 20,
        flatManaRegen: mageRegen * 0.5,
        spellCooldownMult: spellCooldownMult,
        spellDmgMult: spellDmgMult,

        // Tank
        bonusHp: tankHp * 20,
        flatHpRegen: tankRegen * 0.25,
        dmgReduction: Math.min(0.60, tankDr * 0.01),
        kbTakenMult: Math.max(0.25, 1 - tankStance * 0.10),
        hasRage: tankRage > 0,
        hasAdrenaline: tankAdrenaline > 0,

        // Level scaling helper
        levelStatMult: getPlayerLevelStatMult(p),

        // Backward-compatible aliases so no existing caller breaks
        swordDmgMult: globalDmgMult * meleeDmgMult,
        bowDmgMult: globalDmgMult * rangedDmgMult,
        statusPotencyMult: statusPotMult,
        statusDurationMult: statusDurMult,
        rageDrBonus: 0.60,
        rageDmgBonus: 0.25,
        kbMult: 1,
        reachMult: 1,
        healBoostMult: 1,
        bonusDefense: 0,
        canManaBullet: true,
        canSupportHeal: false,
        supportHealPct: 0.30,
        hpRegenMult: 1,
        manaRegenMult: 1,
        staminaRegenMult: 1
    };
}

function savePlayerSkillState(p) {
    if (!p) return;
    try {
        if (typeof localStorage === "undefined") return;
        localStorage.setItem("playerSkills", JSON.stringify(p.skills || {}));
        localStorage.setItem("skillPoints", String(p.skillPoints || 0));
        localStorage.setItem("baseMaxHp", String(p.baseMaxHp || 100));
        localStorage.setItem("baseMaxMana", String(p.baseMaxMana || 100));
        localStorage.setItem("baseMaxStamina", String(p.baseMaxStamina || 100));
        localStorage.setItem("baseSpd", String(p.baseSpd || 1));
        localStorage.setItem("baseHpRegen", String(p.baseHpRegen || 0.01));
        localStorage.setItem("baseManaRegen", String(p.baseManaRegen || 0.015));
        localStorage.setItem("baseStaminaRegen", String(p.baseStaminaRegen || 0.04));
        localStorage.setItem("atkE", p.atkE || "None");
        localStorage.setItem("atkF", p.atkF || "None");
        localStorage.setItem("atkQ", p.atkQ || "None");
        localStorage.setItem("atkC", p.atkC || "None");
        localStorage.setItem("spellInventory", (p.spellInventory || []).join(","));
    } catch (e) {}
}

function recomputePlayerSkillStats(p) {
    if (!p) return;
    var b = getPlayerSkillBonuses(p);
    var rb = typeof getPlayerRuneBonuses === "function" ? getPlayerRuneBonuses(p) : null;
    var bf = typeof getPlayerBuffBonuses === "function" ? getPlayerBuffBonuses(p) : null;
    var artPassive = typeof getPlayerArtifactPassive === "function" ? getPlayerArtifactPassive(p) : null;

    var cls = (p.starterClass && typeof STARTER_CLASSES !== "undefined" && STARTER_CLASSES[p.starterClass]) ? STARTER_CLASSES[p.starterClass] : null;
    var clsHp   = cls ? (cls.bonusHp || 0) : 0;
    var clsMana = cls ? (cls.bonusMana || 0) : 0;
    var clsStam = cls ? (cls.bonusStamina || 0) : 0;
    var clsSpd  = cls ? (cls.bonusSpd || 0) : 0;

    var prevMaxHp   = p.maxHp || 100;
    var prevMaxMana = p.maxMana || 100;
    var prevMaxStam = p.maxStamina || 100;

    // 3%-per-level exponential stat scaling
    var lvl = Math.max(1, p.lvl || 1);
    var lvlMult = Math.pow(1.03, lvl - 1);
    p.levelStatMult = lvlMult;

    var baseHp   = (lvl === 1 && p.baseMaxHp > 100) ? p.baseMaxHp : 100;
    var baseMana = (lvl === 1 && p.baseMaxMana > 100) ? p.baseMaxMana : 100;
    var baseStam = (lvl === 1 && p.baseMaxStamina > 100) ? p.baseMaxStamina : 100;

    p.maxHp      = Math.round((baseHp + clsHp + b.bonusHp + (rb ? rb.bonusHp : 0)) * lvlMult);
    p.maxMana    = Math.round((baseMana + clsMana + b.bonusMana) * lvlMult);
    p.maxStamina = Math.round((baseStam + clsStam + b.bonusStamina) * lvlMult);

    // Speed (base + class + rogue skill + Shadow Cloak + runes + buffs)
    var shadowSpd = artPassive === "shadow" ? 0.25 : 0;
    var baseSpd = 1 + clsSpd + b.bonusSpd + shadowSpd + (rb ? rb.bonusSpd : 0) + (bf ? bf.bonusSpd : 0);
    var spdMult = (bf && bf.spdMult) ? bf.spdMult : 1;
    p.spd = Math.min(8, baseSpd * spdMult);

    // STRICTLY FLAT REGEN (HP-per-second / 100 per 100Hz tick — NEVER percentage of maxHp!)
    var baseFlatHpPerSec   = 1.0;
    var baseFlatManaPerSec = 1.5;
    var baseFlatStamPerSec = 4.0;
    var totemHp   = artPassive === "regen" ? 2.0 : 0;
    var totemMana = artPassive === "regen" ? 1.5 : 0;

    var hpPerSec   = (baseFlatHpPerSec + b.flatHpRegen + totemHp) * (rb ? rb.hpRegenMult : 1) * (bf ? bf.hpRegenMult : 1);
    var manaPerSec = (baseFlatManaPerSec + b.flatManaRegen + totemMana) * (bf ? bf.manaRegenMult : 1);
    var stamPerSec = (baseFlatStamPerSec + b.flatStaminaRegen) * (rb ? rb.staminaRegenMult : 1) * (bf ? bf.staminaRegenMult : 1);

    p.hpRegen      = hpPerSec / 100;
    p.manaRegen    = manaPerSec / 100;
    p.staminaRegen = stamPerSec / 100;

    if (p.maxHp > prevMaxHp) p.hp = Math.min(p.maxHp, (p.hp || 0) + (p.maxHp - prevMaxHp));
    else p.hp = Math.min(p.maxHp, p.hp || 0);
    if (p.maxMana > prevMaxMana) p.mana = Math.min(p.maxMana, (p.mana || 0) + (p.maxMana - prevMaxMana));
    else p.mana = Math.min(p.maxMana, p.mana || 0);
    if (p.maxStamina > prevMaxStam) p.stamina = Math.min(p.maxStamina, (p.stamina || 0) + (p.maxStamina - prevMaxStam));
    else p.stamina = Math.min(p.maxStamina, p.stamina || 0);
}

function unlockSkillNode(p, nodeId) {
    if (!canUnlockSkill(p, nodeId)) return false;
    var node = SKILL_NODE_BY_ID[nodeId];
    var cost = (node && node.cost) ? node.cost : 1;
    if (!p.skills) p.skills = {};
    var prevRank = p.skills[nodeId] || 0;
    p.skills[nodeId] = prevRank + 1;
    p.skillPoints = Math.max(0, (p.skillPoints || 0) - cost);

    if (typeof syncPlayerDerivedStats === "function") {
        syncPlayerDerivedStats(p);
    } else {
        recomputePlayerSkillStats(p);
    }
    savePlayerSkillState(p);
    if (typeof GameSFX !== "undefined" && GameSFX && typeof GameSFX.playUpgrade === "function") {
        GameSFX.playUpgrade();
    }
    return true;
}

function resetSkillTree(p) {
    if (!p) return;
    var spent = getTotalSpentSkillPoints(p);
    if (spent <= 0) return;
    p.skills = {};
    p.skillPoints = (p.skillPoints || 0) + spent;
    if (typeof syncPlayerDerivedStats === "function") {
        syncPlayerDerivedStats(p);
    } else {
        recomputePlayerSkillStats(p);
    }
    savePlayerSkillState(p);
    if (typeof GameSFX !== "undefined" && GameSFX && typeof GameSFX.playUpgrade === "function") {
        GameSFX.playUpgrade();
    }
}

// ---------------------------------------------------------
// 2. SUPPORT HEAL VISUAL RING
// ---------------------------------------------------------

function spawnSupportHealRing(x, y, radius) {
    supportHealRings.push({ x: x, y: y, r: 16, maxR: radius || 320, life: 28, maxLife: 28 });
}

function drawSupportHealRings() {
    for (var i = supportHealRings.length - 1; i >= 0; i--) {
        var rg = supportHealRings[i];
        var pct = 1 - rg.life / rg.maxLife;
        rg.r = 16 + (rg.maxR - 16) * pct;
        var a = (rg.life / rg.maxLife) * 0.7;
        strokeWeight(4);
        stroke(85, 240, 130, a);
        eEllipse(rg.x - cam.x, rg.y - cam.y, rg.r, rg.r, 0);
        rg.life -= 1;
        if (rg.life <= 0) supportHealRings.splice(i, 1);
    }
}

// ---------------------------------------------------------
// 3. SKILL TREE INTERACTIVE UI OVERLAY
// ---------------------------------------------------------

function drawSkillNodeIcon(cx, cy, icon, col, alpha) {
    fill(col[0], col[1], col[2], alpha);
    stroke(col[0], col[1], col[2], alpha);
    if (icon === "star") {
        ellipse(cx, cy, 5, 5, 0);
    } else if (icon === "sword" || icon === "blade") {
        strokeWeight(2.5);
        line(cx - 6, cy + 6, cx + 6, cy - 6);
        line(cx - 4, cy + 1, cx + 1, cy + 4);
    } else if (icon === "spark") {
        strokeWeight(2.2);
        line(cx, cy - 7, cx, cy + 7);
        line(cx - 7, cy, cx + 7, cy);
    } else if (icon === "impact") {
        strokeWeight(2.2);
        line(cx - 6, cy - 6, cx + 6, cy + 6);
        line(cx + 6, cy - 6, cx - 6, cy + 6);
    } else if (icon === "arrow") {
        strokeWeight(2.2);
        line(cx - 6, cy + 5, cx + 6, cy - 5);
        line(cx + 1, cy - 5, cx + 6, cy - 5);
        line(cx + 6, cy - 5, cx + 6, cy);
    } else if (icon === "dash" || icon === "flash") {
        strokeWeight(2.5);
        line(cx - 7, cy, cx + 5, cy);
        line(cx + 1, cy - 4, cx + 6, cy);
        line(cx + 1, cy + 4, cx + 6, cy);
        if (icon === "flash") {
            line(cx - 6, cy - 4, cx - 2, cy - 4);
            line(cx - 6, cy + 4, cx - 2, cy + 4);
        }
    } else if (icon === "boot") {
        rect(cx - 4, cy - 6, 4, 9);
        rect(cx - 4, cy + 1, 10, 4);
    } else if (icon === "bolt") {
        strokeWeight(2.4);
        line(cx + 2, cy - 7, cx - 3, cy);
        line(cx - 3, cy, cx + 3, cy);
        line(cx + 3, cy, cx - 2, cy + 7);
    } else if (icon === "regen") {
        strokeWeight(2.2);
        eArc(cx, cy, 6, 6, 0.4, Math.PI * 1.75);
        line(cx + 3, cy - 5, cx + 6, cy - 2);
    } else if (icon === "clock" || icon === "hourglass") {
        strokeWeight(2);
        eEllipse(cx, cy, 6.5, 6.5, 0);
        line(cx, cy, cx, cy - 4);
        line(cx, cy, cx + 3.5, cy + 1);
    } else if (icon === "cloak") {
        triangle(cx, cy - 7, cx - 6, cy + 6, cx + 6, cy + 6);
    } else if (icon === "feather") {
        strokeWeight(2.2);
        line(cx - 5, cy + 6, cx + 5, cy - 6);
        eArc(cx + 1, cy - 1, 5, 3, -0.7, 2.2);
    } else if (icon === "orb") {
        ellipse(cx, cy, 6, 6, 0);
    } else if (icon === "drop") {
        triangle(cx, cy - 7, cx - 5, cy + 2, cx + 5, cy + 2);
        ellipse(cx, cy + 2.5, 5, 4.5, 0);
    } else if (icon === "cross") {
        rect(cx - 2, cy - 7, 4, 14);
        rect(cx - 7, cy - 2, 14, 4);
    } else if (icon === "heart") {
        ellipse(cx - 3, cy - 1.5, 3.8, 3.8, 0);
        ellipse(cx + 3, cy - 1.5, 3.8, 3.8, 0);
        triangle(cx - 6.8, cy - 0.5, cx + 6.8, cy - 0.5, cx, cy + 7);
    } else if (icon === "shield" || icon === "parry") {
        rect(cx - 5, cy - 6, 10, 7);
        triangle(cx - 5, cy + 1, cx + 5, cy + 1, cx, cy + 7);
    } else if (icon === "flame") {
        triangle(cx, cy - 7, cx - 5, cy + 5, cx + 5, cy + 5);
        ellipse(cx, cy + 3, 4.5, 4, 0);
    } else if (icon === "horn") {
        triangle(cx - 6, cy + 2, cx + 5, cy - 5, cx + 5, cy + 6);
    } else if (icon === "anchor") {
        strokeWeight(2.2);
        line(cx, cy - 6, cx, cy + 6);
        line(cx - 5, cy - 2, cx + 5, cy - 2);
        eArc(cx, cy + 2, 5.5, 4.5, 0, Math.PI);
    } else if (icon === "fang") {
        triangle(cx - 4, cy - 5, cx + 4, cy - 5, cx, cy + 7);
    } else if (icon === "target") {
        strokeWeight(2);
        eEllipse(cx, cy, 6.5, 6.5, 0);
        ellipse(cx, cy, 2.5, 2.5, 0);
    } else if (icon === "crown") {
        rect(cx - 6, cy + 2, 12, 4);
        triangle(cx - 6, cy + 2, cx - 6, cy - 5, cx - 2, cy + 2);
        triangle(cx - 2.5, cy + 2, cx, cy - 6, cx + 2.5, cy + 2);
        triangle(cx + 2, cy + 2, cx + 6, cy - 5, cx + 6, cy + 2);
    } else {
        ellipse(cx, cy, 5, 5, 0);
    }
}

function drawDiamond(cx, cy, r) {
    ctx.beginPath();
    ctx.moveTo(cx, cy - r);
    ctx.lineTo(cx + r, cy);
    ctx.lineTo(cx, cy + r);
    ctx.lineTo(cx - r, cy);
    ctx.closePath();
    ctx.fill();
}

function drawSkillTreeOverlay() {
    if (!skillTreeOpen) return;

    // Dim backdrop
    fill(0, 0, 0, 0.65);
    rect(0, 0, canvas.width, canvas.height);

    var pad = 20;
    var pw = Math.min(1120, canvas.width - pad * 2);
    var ph = Math.min(700, canvas.height - pad * 2);
    var px = Math.round((canvas.width - pw) / 2);
    var py = Math.round((canvas.height - ph) / 2);

    // Outer frame
    fill(0, 0, 0);
    rect(px - 4, py - 4, pw + 8, ph + 8);
    fill(32, 34, 40);
    rect(px, py, pw, ph);

    // Top Header
    var headerH = 50;
    fill(24, 26, 32);
    rect(px, py, pw, headerH);
    fill(0, 0, 0);
    rect(px, py + headerH, pw, 3);

    fill(255, 255, 255);
    textAlign("left");
    text("Skill Tree", px + 18, py + 33, 22);

    var pts = player.skillPoints || 0;
    fill(pts > 0 ? 120 : 175, pts > 0 ? 235 : 180, pts > 0 ? 130 : 190);
    text("Points: " + pts, px + 150, py + 32, 17);

    // Reset button (only clickable if points spent)
    var spent = getTotalSpentSkillPoints(player);
    if (spent > 0) {
        button(px + pw - 138, py + 10, 82, 30, [95, 52, 52], function() {
            resetSkillTree(player);
        }, ["Reset", 14]);
    }
    button(px + pw - 42, py + 10, 30, 30, [110, 45, 45], function() {
        skillTreeOpen = false;
    }, ["X", 15]);

    // Split panel: Tree Canvas (left) + Selected Node Sidebar (right)
    var sideW = Math.min(265, Math.max(210, Math.round(pw * 0.25)));
    var treeX = px;
    var treeY = py + headerH + 3;
    var treeW = pw - sideW;
    var treeH = ph - headerH - 3;

    // Fit entire 30-node cross-tree cleanly inside treeW x treeH
    var unitX = Math.min(72, (treeW - 86) / 9.8);
    var unitY = Math.min(62, (treeH - 86) / 8.85);
    var treeCx = treeX + treeW * 0.485;
    var treeCy = treeY + treeH * 0.51;

    function nodePos(n) {
        return { x: treeCx + n.gx * unitX, y: treeCy + n.gy * unitY };
    }

    // Subtle 4 branch axis labels
    textAlign("center");
    fill(215, 78, 70, 0.85);
    text("DPS", treeCx, treeY + 20, 13);
    fill(68, 195, 98, 0.85);
    text("TANK", treeCx, treeY + treeH - 8, 13);
    textAlign("left");
    fill(80, 162, 245, 0.85);
    text("MAGE", treeX + 12, treeCy - 26, 13);
    textAlign("right");
    fill(235, 178, 52, 0.85);
    text("ROGUE", treeX + treeW - 12, treeCy - 26, 13);

    // 1. Draw connecting edges first
    for (var i = 0; i < SKILL_TREE_NODES.length; i++) {
        var nd = SKILL_TREE_NODES[i];
        var p2 = nodePos(nd);
        var ndRank = getSkillRank(player, nd.id);
        var bCol = SKILL_BRANCH_COLORS[nd.branch] || [160, 160, 160];

        for (var j = 0; j < nd.parents.length; j++) {
            var par = SKILL_NODE_BY_ID[nd.parents[j]];
            if (!par) continue;
            var p1 = nodePos(par);
            var parRank = getSkillRank(player, par.id);
            if (ndRank > 0 && parRank > 0) {
                strokeWeight(3.5);
                stroke(bCol[0], bCol[1], bCol[2], 0.9);
            } else if (parRank > 0) {
                strokeWeight(2.5);
                stroke(bCol[0], bCol[1], bCol[2], 0.38);
            } else {
                strokeWeight(2);
                stroke(85, 88, 98, 0.5);
            }
            line(p1.x, p1.y, p2.x, p2.y);
        }
    }

    // 2. Draw nodes + handle click selection
    var baseRadius = Math.max(12, Math.min(16, Math.round(unitY * 0.27)));
    var pulse = 0.55 + Math.sin(Date.now() * 0.006) * 0.35;
    for (var i = 0; i < SKILL_TREE_NODES.length; i++) {
        var nd = SKILL_TREE_NODES[i];
        var pos = nodePos(nd);
        var rank = getSkillRank(player, nd.id);
        var bCol = SKILL_BRANCH_COLORS[nd.branch];
        var avail = canUnlockSkill(player, nd.id);
        var maxed = nd.maxRank > 0 && rank >= nd.maxRank;
        var isSel = selectedSkillId === nd.id;
        var radius = (nd.keystone || nd.capstone) ? (baseRadius + 3) : baseRadius;

        var hovered = dist(mouseX, mouseY, pos.x, pos.y) <= radius + 4;
        if (hovered && clicked) {
            if (isSel && avail) {
                unlockSkillNode(player, nd.id);
            } else {
                selectedSkillId = nd.id;
            }
            clicked = false;
        }

        // Subtle pulse glow on available nodes when player has enough points
        if (avail) {
            strokeWeight(2.5);
            stroke(bCol[0], bCol[1], bCol[2], pulse * 0.78);
            eEllipse(pos.x, pos.y, radius + 5, radius + 5, 0);
        }

        // Border & Fill
        var borderCol = isSel ? [255, 255, 255] : (rank > 0 ? bCol : (avail ? [150, 155, 165] : [18, 20, 24]));
        var fillCol = rank > 0
            ? [Math.round(bCol[0] * 0.38), Math.round(bCol[1] * 0.38), Math.round(bCol[2] * 0.38)]
            : (hovered ? [62, 66, 76] : [44, 46, 54]);

        if (nd.keystone || nd.capstone) {
            fill(borderCol[0], borderCol[1], borderCol[2]);
            drawDiamond(pos.x, pos.y, radius + 2.5);
            fill(fillCol[0], fillCol[1], fillCol[2]);
            drawDiamond(pos.x, pos.y, radius);
        } else {
            fill(borderCol[0], borderCol[1], borderCol[2]);
            ellipse(pos.x, pos.y, radius + 2.5, radius + 2.5, 0);
            fill(fillCol[0], fillCol[1], fillCol[2]);
            ellipse(pos.x, pos.y, radius, radius, 0);
        }

        var iconCol = rank > 0 ? [255, 255, 255] : (avail ? bCol : [125, 130, 140]);
        drawSkillNodeIcon(pos.x, pos.y, nd.icon, iconCol, 1);

        // Minimal rank pill cleanly below node
        if (nd.maxRank > 0) {
            var pill = nd.maxRank === 1 ? (rank > 0 ? "ON" : ((nd.cost > 1) ? (nd.cost + "pt") : "0/1")) : (rank + "/" + nd.maxRank);
            fill(20, 22, 26, 0.88);
            rect(pos.x - 15, pos.y + radius + 1, 30, 11);
            fill(maxed ? 120 : (rank > 0 ? 255 : 165), maxed ? 240 : (rank > 0 ? 255 : 170), maxed ? 130 : (rank > 0 ? 255 : 180));
            textAlign("center");
            text(pill, pos.x, pos.y + radius + 10, 9);
        }
    }

    // 3. Right Selected-Node Detail Sidebar
    var sx = px + treeW;
    var sy = treeY;
    fill(0, 0, 0);
    rect(sx - 2, sy, 2, treeH);
    fill(26, 28, 34);
    rect(sx, sy, sideW, treeH);

    var selNode = SKILL_NODE_BY_ID[selectedSkillId] || SKILL_TREE_NODES[1];
    var selCol = SKILL_BRANCH_COLORS[selNode.branch];
    var selRank = getSkillRank(player, selNode.id);
    var selCost = selNode.cost || 1;
    var selAvail = canUnlockSkill(player, selNode.id);
    var selMaxed = selNode.maxRank > 0 && selRank >= selNode.maxRank;

    // Preview node icon
    fill(selCol[0], selCol[1], selCol[2]);
    ellipse(sx + sideW / 2, sy + 50, 26, 26, 0);
    fill(30, 32, 38);
    ellipse(sx + sideW / 2, sy + 50, 22, 22, 0);
    drawSkillNodeIcon(sx + sideW / 2, sy + 50, selNode.icon, selCol, 1);

    fill(255, 255, 255);
    textAlign("center");
    text(selNode.name, sx + sideW / 2, sy + 98, 19);

    fill(selCol[0], selCol[1], selCol[2]);
    text(SKILL_BRANCH_NAMES[selNode.branch], sx + sideW / 2, sy + 120, 13);

    if (selNode.maxRank > 0) {
        fill(195, 200, 210);
        text("Rank " + selRank + " / " + selNode.maxRank + (selCost > 1 ? ("  •  " + selCost + " pts") : ""), sx + sideW / 2, sy + 144, 13);
    }

    fill(55, 58, 66);
    rect(sx + 18, sy + 160, sideW - 36, 2);

    // Wrap short description cleanly
    fill(225, 228, 235);
    textAlign("left");
    drawWrappedText(selNode.desc, sx + 18, sy + 188, sideW - 36, 20, 14);

    // Unlock button or status
    if (selNode.maxRank > 0) {
        var btnY = sy + treeH - 64;
        var ptLbl = selCost === 1 ? "1 pt" : (selCost + " pts");
        if (selMaxed) {
            fill(75, 195, 95);
            textAlign("center");
            text("Maxed", sx + sideW / 2, btnY + 26, 16);
        } else if (selAvail) {
            button(sx + 20, btnY, sideW - 40, 42, [Math.round(selCol[0] * 0.72), Math.round(selCol[1] * 0.72), Math.round(selCol[2] * 0.72)], function() {
                unlockSkillNode(player, selNode.id);
            }, [selRank === 0 ? ("Unlock (" + ptLbl + ")") : ("Upgrade (" + ptLbl + ")"), 15]);
        } else {
            var reason = !isSkillParentSatisfied(player, selNode) ? "Unlock previous node first" : ("Need " + ptLbl);
            fill(155, 155, 165);
            textAlign("center");
            text(reason, sx + sideW / 2, btnY + 26, 13);
        }
    }
}

// ---------------------------------------------------------
// 4. UNIFIED ACTIVE SKILLS REGISTRY & CRISP GEOMETRIC SKILL ICONS
// ---------------------------------------------------------

var ACTIVE_SKILLS = {
    "Invisibility": {
        id: "Invisibility",
        name: "Invisibility",
        costType: "stamina",
        cost: 35,
        cd: 1800,
        icon: "cloak",
        color: [132, 92, 204],
        price: 650,
        dmgLabel: "10s Stealth",
        unlockHint: "Buy from the Skill Book Merchant.",
        desc: "Turn invisible to enemies for 10s."
    },
    "Heal": {
        id: "Heal",
        name: "Heal",
        costType: "mana",
        cost: 35,
        cd: 600,
        icon: "heal",
        color: [68, 218, 120],
        price: 450,
        dmgLabel: "Restores 30% HP",
        unlockHint: "Buy from the Skill Book Merchant.",
        desc: "Channel mana to restore 30% HP."
    },
    "Blade Dance": {
        id: "Blade Dance",
        name: "Blade Dance",
        costType: "stamina",
        cost: 30,
        cd: 420,
        icon: "whirl",
        color: [232, 78, 64],
        price: 1100,
        dmgMult: 2.2,
        dmgLabel: "220% Weapon AoE",
        unlockHint: "Buy from the Skill Book Merchant.",
        desc: "Spin a lethal whirlwind of blades around you."
    },
    "Vein Shatter": {
        id: "Vein Shatter",
        name: "Vein Shatter",
        costType: "stamina",
        cost: 25,
        cd: 360,
        icon: "pick",
        color: [228, 178, 54],
        price: 750,
        dmgLabel: "AoE Ore & Rock Break",
        unlockHint: "Buy from the Skill Book Merchant.",
        desc: "Shockwave that damages all nearby ores and rocks."
    },
    "Timber Cleave": {
        id: "Timber Cleave",
        name: "Timber Cleave",
        costType: "stamina",
        cost: 25,
        cd: 360,
        icon: "axe",
        color: [112, 186, 68],
        price: 750,
        dmgLabel: "Wide Tree & Foe Arc",
        unlockHint: "Buy from the Skill Book Merchant.",
        desc: "Wide cleaving arc that fells trees and foes."
    },
    "Power Slash": {
        id: "Power Slash",
        name: "Power Slash",
        costType: "stamina",
        cost: 22,
        cd: 260,
        icon: "wave",
        color: [245, 148, 48],
        price: 500,
        dmgMult: 1.8,
        dmgLabel: "180% Piercing Wave",
        unlockHint: "Buy from the Skill Book Merchant.",
        desc: "Launch a piercing melee shockwave forward."
    },
    "War Cry": {
        id: "War Cry",
        name: "War Cry",
        costType: "stamina",
        cost: 25,
        cd: 800,
        icon: "cry",
        color: [218, 134, 42],
        price: 850,
        dmgLabel: "Taunt + 25% DR (8s)",
        unlockHint: "Buy from the Skill Book Merchant.",
        desc: "Taunt nearby foes and gain +25% DR for 8s."
    },
    "Frost Nova": {
        id: "Frost Nova",
        name: "Frost Nova",
        costType: "mana",
        cost: 45,
        cd: 450,
        icon: "frost",
        color: [92, 208, 252],
        price: 1400,
        dmgMult: 2.4,
        dmgLabel: "240% Frost AoE + Chill",
        unlockHint: "Buy from the Skill Book Merchant.",
        desc: "Freeze-burst around you dealing AoE frost damage."
    },
    "Mana Burst": {
        id: "Mana Burst",
        name: "Mana Burst",
        costType: "mana",
        cost: 65,
        cd: 240,
        icon: "burst",
        color: [100, 195, 255],
        price: 1800,
        dmg: 160,
        dmgLabel: "24 Arcane Bolts (scales)",
        unlockHint: "Buy from Zeminia or Skill Merchant.",
        desc: "Unleashes a wide fan of 24 arcane bolts."
    },
    "Red": {
        id: "Red",
        name: "Red",
        costType: "mana",
        cost: 85,
        cd: 520,
        icon: "red",
        color: [235, 45, 45],
        price: 6500,
        dmg: 1800,
        dmgLabel: "1800 Crimson Blast (scales)",
        unlockHint: "Buy from Zeminia or Skill Merchant.",
        desc: "Growing crimson blast sphere that explodes forward."
    },
    "Blue": {
        id: "Blue",
        name: "Blue",
        costType: "mana",
        cost: 95,
        cd: 700,
        icon: "blue",
        color: [55, 95, 255],
        price: 12000,
        dmg: 650,
        dmgLabel: "650/tick Vortex (scales)",
        unlockHint: "Buy from Zeminia or Skill Merchant.",
        desc: "Spiraling vortex that pulls enemies inward."
    },
    "Purple": {
        id: "Purple",
        name: "Purple",
        costType: "mana",
        cost: 140,
        cd: 900,
        icon: "purple",
        color: [160, 65, 255],
        price: 28000,
        dmg: 9500,
        dmgLabel: "9500 Void Orb (scales)",
        unlockHint: "Buy from Zeminia or Skill Merchant.",
        desc: "Colossal void orb that obliterates enemies in its path."
    }
};

var ACTIVE_SKILL_ORDER = [
    "Power Slash", "Heal", "Invisibility", "War Cry",
    "Vein Shatter", "Timber Cleave", "Blade Dance", "Frost Nova",
    "Mana Burst", "Red", "Blue", "Purple"
];

// Legacy spells recognized gracefully for older saves & Zeminia minigun
var LEGACY_SPELLS = {
    "boltOrb 1": { id: "boltOrb 1", name: "Mana Bullet",      costType: "mana", cost: 18, cd: 65, icon: "orb", color: [0, 135, 220],   dmgLabel: "Arcane Bolt", unlockHint: "Legacy arcane bolt.", desc: "Fires a swift arcane bolt toward your cursor." },
    "minigun":   { id: "minigun",   name: "Mana Minigun I",   costType: "mana", cost: 6,  cd: 18, icon: "orb", color: [40, 165, 240],  dmgLabel: "Rapid Bolts", unlockHint: "Buy from Zeminia.",   desc: "Rapid-fire arcane bolts with low mana cost." },
    "minigun2":  { id: "minigun2",  name: "Mana Minigun II",  costType: "mana", cost: 12, cd: 14, icon: "orb", color: [55, 185, 250],  dmgLabel: "Heavy Rapid", unlockHint: "Upgrade at Zeminia.", desc: "Faster, heavier bolts with higher damage." },
    "minigun3":  { id: "minigun3",  name: "Mana Minigun III", costType: "mana", cost: 22, cd: 11, icon: "orb", color: [245, 140, 40],  dmgLabel: "Flame Rapid", unlockHint: "Upgrade at Zeminia.", desc: "Blazing rapid bolts that ignite enemies." },
    "minigun4":  { id: "minigun4",  name: "Mana Minigun IV",  costType: "mana", cost: 38, cd: 9,  icon: "orb", color: [255, 190, 55],  dmgLabel: "Solar Rapid", unlockHint: "Upgrade at Zeminia.", desc: "Solar barrage with intense burn damage." }
};

var SPELL_CATALOG = [];
for (var _ak = 0; _ak < ACTIVE_SKILL_ORDER.length; _ak++) {
    SPELL_CATALOG.push(ACTIVE_SKILLS[ACTIVE_SKILL_ORDER[_ak]]);
}

var SKILL_SLOT_DEFAULTS = ["E", "F", "Q", "C"];
var SKILL_SLOT_PROPS    = ["atkE", "atkF", "atkQ", "atkC"];
var SKILL_SLOT_ACTIONS  = ["skill1", "skill2", "skill3", "skill4"];

function getSkillSlotKeyLabel(slotIdx) {
    var defKey = SKILL_SLOT_DEFAULTS[slotIdx] || "E";
    var actionName = SKILL_SLOT_ACTIONS[slotIdx];
    try {
        if (typeof getKeybindLabel === "function") {
            var lbl = getKeybindLabel(actionName);
            if (lbl) return lbl;
        }
        if (typeof KEYBINDS !== "undefined" && KEYBINDS && KEYBINDS[actionName]) {
            var code = KEYBINDS[actionName];
            if (typeof keyCodeToLabel === "function") return keyCodeToLabel(code);
            if (typeof code === "number" && ((code >= 65 && code <= 90) || (code >= 48 && code <= 57))) {
                return String.fromCharCode(code);
            }
            if (typeof code === "string" && code.length > 0) return code.toUpperCase();
        }
        if (typeof localStorage !== "undefined") {
            var raw = localStorage.getItem("customKeybinds") || localStorage.getItem("keybinds");
            if (raw) {
                var parsed = JSON.parse(raw);
                var v = parsed && (parsed[actionName] || parsed["atk" + defKey]);
                if (typeof v === "number" && ((v >= 65 && v <= 90) || (v >= 48 && v <= 57))) {
                    return String.fromCharCode(v);
                }
                if (typeof v === "string" && v.length > 0) return v.toUpperCase();
            }
        }
    } catch (e) {}
    return defKey;
}

function getActiveSkillMeta(skillId) {
    if (!skillId || skillId === "None") return null;
    if (ACTIVE_SKILLS[skillId]) return ACTIVE_SKILLS[skillId];
    if (LEGACY_SPELLS[skillId]) return LEGACY_SPELLS[skillId];
    return null;
}

function getSpellMeta(spellId) {
    return getActiveSkillMeta(spellId);
}

function getSpellDisplayName(spellId) {
    if (!spellId || spellId === "None") return "Empty";
    var meta = getActiveSkillMeta(spellId);
    return meta ? meta.name : spellId;
}

function getActiveSkillCooldown(skillId) {
    if (!skillId || skillId === "None") return 1;
    var meta = getActiveSkillMeta(skillId);
    if (meta && meta.cd) return meta.cd;
    if (typeof projectileStats !== "undefined" && projectileStats[skillId]) {
        return projectileStats[skillId].reload || 1;
    }
    return 100;
}

function learnActiveSkill(p, skillId) {
    if (!p || !skillId || skillId === "None") return false;
    if (!Array.isArray(p.spellInventory)) p.spellInventory = [];
    if (p.spellInventory.indexOf(skillId) !== -1) return false;
    var emptyIdx = p.spellInventory.indexOf("None");
    if (emptyIdx !== -1) p.spellInventory[emptyIdx] = skillId;
    else p.spellInventory.push(skillId);
    savePlayerSkillState(p);
    return true;
}

function isSpellUnlocked(p, spellId) {
    if (!p || !spellId || spellId === "None") return false;
    return Array.isArray(p.spellInventory) && p.spellInventory.indexOf(spellId) !== -1;
}

function canUseSpell(p, spellId) {
    return isSpellUnlocked(p, spellId);
}

function getSpellSlotIndex(p, spellId) {
    if (!p || !spellId || spellId === "None") return -1;
    for (var i = 0; i < SKILL_SLOT_PROPS.length; i++) {
        if (p[SKILL_SLOT_PROPS[i]] === spellId) return i;
    }
    return -1;
}

function getSpellKeybind(p, spellId) {
    var idx = getSpellSlotIndex(p, spellId);
    return idx >= 0 ? getSkillSlotKeyLabel(idx) : null;
}

function assignSpellToSlot(p, spellId, slotIdx) {
    if (!p || !isSpellUnlocked(p, spellId)) return;
    if (slotIdx < 0 || slotIdx >= SKILL_SLOT_PROPS.length) return;
    for (var i = 0; i < SKILL_SLOT_PROPS.length; i++) {
        if (p[SKILL_SLOT_PROPS[i]] === spellId) p[SKILL_SLOT_PROPS[i]] = "None";
    }
    p[SKILL_SLOT_PROPS[slotIdx]] = spellId;
    savePlayerSkillState(p);
    if (typeof GameSFX !== "undefined" && GameSFX && typeof GameSFX.playUpgrade === "function") {
        GameSFX.playUpgrade();
    }
}

function assignSpellToKey(p, spellId, keyLetter) {
    var idx = SKILL_SLOT_DEFAULTS.indexOf(String(keyLetter || "").toUpperCase());
    if (idx === -1) {
        for (var i = 0; i < 4; i++) {
            if (getSkillSlotKeyLabel(i) === String(keyLetter || "").toUpperCase()) {
                idx = i;
                break;
            }
        }
    }
    if (idx >= 0) assignSpellToSlot(p, spellId, idx);
}

function unequipSpell(p, spellId) {
    if (!p || !spellId) return;
    for (var i = 0; i < SKILL_SLOT_PROPS.length; i++) {
        if (p[SKILL_SLOT_PROPS[i]] === spellId) p[SKILL_SLOT_PROPS[i]] = "None";
    }
    savePlayerSkillState(p);
}

// Exported crisp geometric skill icon renderer for Skills Menu AND HUD E/F/Q/C buttons!
function drawSkillIcon(x, y, size, skillId) {
    if (!skillId || skillId === "None") return;
    var meta = getActiveSkillMeta(skillId);
    var col = meta ? meta.color : [130, 138, 152];
    var icon = meta ? meta.icon : "orb";
    var cx = x + size / 2;
    var cy = y + size / 2;
    var r = size * 0.42;

    // Clean framed circular/tile backing with 2-3px black outline
    fill(0, 0, 0);
    ellipse(cx, cy, r + 2.5, r + 2.5, 0);
    fill(Math.round(col[0] * 0.34), Math.round(col[1] * 0.34), Math.round(col[2] * 0.34));
    ellipse(cx, cy, r, r, 0);

    if (icon === "cloak") {
        // Invisibility: hooded cloak + glowing eyes
        fill(0, 0, 0);
        triangle(cx, cy - r * 0.78, cx - r * 0.72, cy + r * 0.68, cx + r * 0.72, cy + r * 0.68);
        fill(col[0], col[1], col[2]);
        triangle(cx, cy - r * 0.62, cx - r * 0.56, cy + r * 0.56, cx + r * 0.56, cy + r * 0.56);
        fill(24, 18, 42);
        ellipse(cx, cy - r * 0.08, r * 0.28, r * 0.28, 0);
        fill(225, 245, 255);
        ellipse(cx - r * 0.11, cy - r * 0.08, r * 0.09, r * 0.09, 0);
        ellipse(cx + r * 0.11, cy - r * 0.08, r * 0.09, r * 0.09, 0);
    } else if (icon === "heal") {
        // Heal: crisp emerald healing cross
        fill(0, 0, 0);
        rect(cx - r * 0.24, cy - r * 0.68, r * 0.48, r * 1.36);
        rect(cx - r * 0.68, cy - r * 0.24, r * 1.36, r * 0.48);
        fill(col[0], col[1], col[2]);
        rect(cx - r * 0.16, cy - r * 0.58, r * 0.32, r * 1.16);
        rect(cx - r * 0.58, cy - r * 0.16, r * 1.16, r * 0.32);
    } else if (icon === "whirl") {
        // Blade Dance: spinning slash arcs + steel cross
        strokeWeight(Math.max(2, size * 0.09));
        stroke(col[0], col[1], col[2]);
        eArc(cx, cy, r * 0.66, r * 0.66, -0.4, 2.0);
        eArc(cx, cy, r * 0.66, r * 0.66, Math.PI - 0.4, Math.PI + 2.0);
        strokeWeight(Math.max(2, size * 0.08));
        stroke(235, 240, 248);
        line(cx - r * 0.45, cy - r * 0.45, cx + r * 0.45, cy + r * 0.45);
        line(cx + r * 0.45, cy - r * 0.45, cx - r * 0.45, cy + r * 0.45);
    } else if (icon === "pick") {
        // Vein Shatter: golden pickaxe + shockwave lines
        strokeWeight(Math.max(2, size * 0.11));
        stroke(135, 90, 44);
        line(cx - r * 0.52, cy + r * 0.52, cx + r * 0.38, cy - r * 0.38);
        strokeWeight(Math.max(2.5, size * 0.13));
        stroke(col[0], col[1], col[2]);
        line(cx - r * 0.08, cy - r * 0.62, cx + r * 0.62, cy + r * 0.08);
        strokeWeight(Math.max(1.5, size * 0.06));
        stroke(255, 240, 165);
        line(cx - r * 0.68, cy - r * 0.25, cx - r * 0.42, cy - r * 0.15);
        line(cx + r * 0.15, cy + r * 0.46, cx + r * 0.38, cy + r * 0.68);
    } else if (icon === "axe") {
        // Timber Cleave: cleaving axe + green arc
        strokeWeight(Math.max(2, size * 0.10));
        stroke(135, 90, 44);
        line(cx - r * 0.52, cy + r * 0.52, cx + r * 0.35, cy - r * 0.35);
        fill(col[0], col[1], col[2]);
        rect(cx + r * 0.04, cy - r * 0.62, r * 0.54, r * 0.50);
        strokeWeight(Math.max(1.8, size * 0.07));
        stroke(205, 255, 175);
        eArc(cx, cy, r * 0.72, r * 0.72, 0.2, 1.5);
    } else if (icon === "wave") {
        // Power Slash: glowing crescent energy wave
        strokeWeight(Math.max(2.5, size * 0.14));
        stroke(col[0], col[1], col[2]);
        eArc(cx - r * 0.15, cy, r * 0.64, r * 0.64, -1.1, 1.1);
        strokeWeight(Math.max(1.5, size * 0.07));
        stroke(255, 240, 175);
        eArc(cx - r * 0.05, cy, r * 0.46, r * 0.46, -0.95, 0.95);
    } else if (icon === "cry") {
        // War Cry: battle horn + expanding shout waves
        fill(col[0], col[1], col[2]);
        triangle(cx - r * 0.62, cy + r * 0.16, cx + r * 0.12, cy - r * 0.44, cx + r * 0.12, cy + r * 0.50);
        strokeWeight(Math.max(1.8, size * 0.07));
        stroke(255, 222, 128);
        eArc(cx + r * 0.18, cy, r * 0.34, r * 0.34, -0.9, 0.9);
        eArc(cx + r * 0.22, cy, r * 0.58, r * 0.58, -0.9, 0.9);
    } else if (icon === "frost") {
        // Frost Nova: 6-point ice star + bright core
        strokeWeight(Math.max(2, size * 0.08));
        stroke(col[0], col[1], col[2]);
        line(cx, cy - r * 0.68, cx, cy + r * 0.68);
        line(cx - r * 0.60, cy - r * 0.34, cx + r * 0.60, cy + r * 0.34);
        line(cx - r * 0.60, cy + r * 0.34, cx + r * 0.60, cy - r * 0.34);
        fill(225, 248, 255);
        ellipse(cx, cy, r * 0.24, r * 0.24, 0);
    } else if (icon === "burst") {
        // Mana Burst: fanned arcane pellets
        fill(col[0], col[1], col[2]);
        ellipse(cx - r * 0.38, cy - r * 0.26, r * 0.26, r * 0.26, 0);
        ellipse(cx + r * 0.38, cy - r * 0.26, r * 0.26, r * 0.26, 0);
        ellipse(cx, cy + r * 0.36, r * 0.26, r * 0.26, 0);
        fill(230, 248, 255);
        ellipse(cx, cy, r * 0.22, r * 0.22, 0);
    } else if (icon === "red" || icon === "blue" || icon === "purple") {
        fill(col[0], col[1], col[2]);
        ellipse(cx, cy, r * 0.72, r * 0.72, 0);
        strokeWeight(Math.max(1.5, size * 0.07));
        stroke(255, 255, 255, 0.72);
        eEllipse(cx, cy, r * 0.42, r * 0.42, 0);
    } else {
        fill(col[0], col[1], col[2]);
        ellipse(cx, cy, r * 0.66, r * 0.66, 0);
    }
}

// Backward-compatible wrapper
function drawSpellIcon(cx, cy, r, spellMeta) {
    if (!spellMeta) return;
    drawSkillIcon(cx - r, cy - r, r * 2, spellMeta.id);
}

function drawWrappedText(str, x, y, maxW, lineH, fontSize) {
    ctx.font = fontSize + "px Arial";
    var words = String(str || "").split(" ");
    var lineStr = "";
    var curY = y;
    for (var i = 0; i < words.length; i++) {
        var test = lineStr ? (lineStr + " " + words[i]) : words[i];
        if (ctx.measureText(test).width > maxW && lineStr) {
            ctx.fillText(lineStr, x, curY);
            lineStr = words[i];
            curY += lineH;
        } else {
            lineStr = test;
        }
    }
    if (lineStr) ctx.fillText(lineStr, x, curY);
    return curY + lineH;
}

// ---------------------------------------------------------
// 5. REFACTORED SKILLS MENU UI (TITLED "Skills", LIVE KEYBIND SLOTS)
// ---------------------------------------------------------

function drawSpellBookScene() {
    fill(36, 38, 44);
    rect(0, 0, canvas.width, canvas.height);

    // Header bar
    fill(26, 28, 34);
    rect(0, 0, canvas.width, 62);
    fill(0, 0, 0);
    rect(0, 62, canvas.width, 3);
    fill(255, 255, 255);
    textAlign("left");
    text("Skills", 24, 41, 26);

    // Compact equipped Slot 1..4 bar in header showing live custom keybind labels
    var stripStartX = 140;
    var stripAvail = Math.max(240, canvas.width - 135 - stripStartX);
    var slotW = Math.min(168, Math.floor((stripAvail - 24) / 4));
    for (var i = 0; i < 4; i++) {
        var kx = stripStartX + i * (slotW + 8);
        var boundId = player[SKILL_SLOT_PROPS[i]];
        var keyLbl = getSkillSlotKeyLabel(i);
        fill(0, 0, 0);
        rect(kx - 2, 13, slotW + 4, 36);
        fill(44, 47, 56);
        rect(kx, 15, slotW, 32);
        fill(245, 210, 95);
        textAlign("left");
        text("[" + keyLbl + "]", kx + 8, 36, 13);
        var bound = boundId && isSpellUnlocked(player, boundId);
        fill(bound ? 240 : 125, bound ? 240 : 130, bound ? 245 : 140);
        text(bound ? getSpellDisplayName(boundId) : "Empty", kx + 38, 36, 12);
    }

    // Build ordered skills list: ALL learned skills first (including any legacy spells owned), then locked active skills
    var orderedSpells = [];
    var seen = {};
    if (Array.isArray(player.spellInventory)) {
        for (var i = 0; i < player.spellInventory.length; i++) {
            var sid = player.spellInventory[i];
            if (!sid || sid === "None" || seen[sid]) continue;
            var meta = getActiveSkillMeta(sid);
            if (meta) {
                orderedSpells.push(meta);
                seen[sid] = true;
            }
        }
    }
    for (var i = 0; i < SPELL_CATALOG.length; i++) {
        var cat = SPELL_CATALOG[i];
        if (!seen[cat.id]) {
            orderedSpells.push(cat);
            seen[cat.id] = true;
        }
    }

    // Ensure valid selection
    var selMeta = getActiveSkillMeta(selectedSpellId);
    if (!selMeta && orderedSpells.length > 0) {
        selectedSpellId = orderedSpells[0].id;
        selMeta = orderedSpells[0];
    }

    // Left Pane: Vertical Skills List (clean auto-fit + pagination if needed)
    var listX = 24;
    var listY = 82;
    var listW = Math.min(300, Math.max(220, Math.round(canvas.width * 0.29)));
    var listH = canvas.height - listY - 22;
    var rowH = 44;
    var rowGap = 6;
    var maxVisible = Math.max(4, Math.floor((listH - 44) / (rowH + rowGap)));
    var maxScroll = Math.max(0, orderedSpells.length - maxVisible);
    if (skillsListScroll > maxScroll) skillsListScroll = maxScroll;
    if (skillsListScroll < 0) skillsListScroll = 0;

    fill(0, 0, 0);
    rect(listX - 3, listY - 3, listW + 6, listH + 6);
    fill(28, 30, 36);
    rect(listX, listY, listW, listH);

    for (var vi = 0; vi < maxVisible; vi++) {
        var idx = skillsListScroll + vi;
        if (idx >= orderedSpells.length) break;
        var sp = orderedSpells[idx];
        var ry = listY + 10 + vi * (rowH + rowGap);

        var unlocked = isSpellUnlocked(player, sp.id);
        var isSel = selectedSpellId === sp.id;
        var bindKey = unlocked ? getSpellKeybind(player, sp.id) : null;
        var hovered = !spellEquipPopupOpen &&
            mouseX >= listX + 8 && mouseX <= listX + listW - 8 &&
            mouseY >= ry && mouseY <= ry + rowH;

        if (hovered && clicked) {
            selectedSpellId = sp.id;
            selMeta = sp;
            clicked = false;
        }

        fill(isSel ? 235 : 0, isSel ? 185 : 0, isSel ? 70 : 0);
        rect(listX + 6, ry - 2, listW - 12, rowH + 4);
        fill(isSel ? 60 : (hovered ? 52 : 40), isSel ? 64 : (hovered ? 56 : 43), isSel ? 74 : (hovered ? 66 : 52));
        rect(listX + 8, ry, listW - 16, rowH);

        if (unlocked) {
            drawSkillIcon(listX + 14, ry + 6, 32, sp.id);
        } else {
            fill(0, 0, 0);
            ellipse(listX + 30, ry + rowH / 2, 14, 14, 0);
            fill(68, 72, 82);
            ellipse(listX + 30, ry + rowH / 2, 11.5, 11.5, 0);
        }

        fill(unlocked ? 255 : 135, unlocked ? 255 : 140, unlocked ? 255 : 150);
        textAlign("left");
        text(sp.name, listX + 54, ry + 27, 15);

        textAlign("right");
        if (bindKey) {
            fill(115, 235, 130);
            text("[" + bindKey + "]", listX + listW - 16, ry + 27, 13);
        } else if (!unlocked) {
            fill(130, 132, 142);
            text("Locked", listX + listW - 16, ry + 26, 12);
        }
    }

    // Subtle scroll controls when list overflows viewport
    if (maxScroll > 0 && !spellEquipPopupOpen) {
        var scY = listY + listH - 30;
        if (skillsListScroll > 0) {
            button(listX + 10, scY, 76, 22, [58, 62, 74], function() {
                skillsListScroll = Math.max(0, skillsListScroll - 1);
                clicked = false;
            }, ["Up", 12]);
        }
        if (skillsListScroll < maxScroll) {
            button(listX + listW - 86, scY, 76, 22, [58, 62, 74], function() {
                skillsListScroll = Math.min(maxScroll, skillsListScroll + 1);
                clicked = false;
            }, ["Down", 12]);
        }
        fill(160, 165, 178);
        textAlign("center");
        text((skillsListScroll + 1) + "-" + Math.min(orderedSpells.length, skillsListScroll + maxVisible) + " / " + orderedSpells.length, listX + listW / 2, scY + 15, 11);
    }

    // Right Pane: Selected Skill Info & Equip Action
    var detailX = listX + listW + 22;
    var detailY = listY;
    var detailW = Math.min(540, canvas.width - detailX - 24);
    var detailH = Math.min(440, listH);

    fill(0, 0, 0);
    rect(detailX - 3, detailY - 3, detailW + 6, detailH + 6);
    fill(30, 32, 38);
    rect(detailX, detailY, detailW, detailH);

    if (selMeta) {
        var selUnlocked = isSpellUnlocked(player, selMeta.id);
        var selSlotIdx = selUnlocked ? getSpellSlotIndex(player, selMeta.id) : -1;
        var selBind = selSlotIdx >= 0 ? getSkillSlotKeyLabel(selSlotIdx) : null;
        var st = typeof projectileStats !== "undefined" ? projectileStats[selMeta.id] : null;
        var isStamina = selMeta.costType === "stamina";
        var costVal = (selMeta.cost !== undefined) ? selMeta.cost : (st ? st.cost : 0);
        var cdTicks = getActiveSkillCooldown(selMeta.id);
        var cdMult = getPlayerSkillBonuses(player).spellCooldownMult || 1;
        var effCdSec = ((cdTicks * cdMult) / 100).toFixed(1);

        if (selUnlocked) {
            drawSkillIcon(detailX + 24, detailY + 22, 56, selMeta.id);
        } else {
            fill(0, 0, 0);
            ellipse(detailX + 52, detailY + 50, 26, 26, 0);
            fill(76, 80, 90);
            ellipse(detailX + 52, detailY + 50, 23, 23, 0);
        }

        fill(255, 255, 255);
        textAlign("left");
        text(selMeta.name, detailX + 94, detailY + 46, 24);

        fill(selUnlocked ? 120 : 210, selUnlocked ? 230 : 120, selUnlocked ? 135 : 115);
        text(selUnlocked ? (selBind ? ("Equipped: Slot " + (selSlotIdx + 1) + " [" + selBind + "]") : "Learned") : "Locked", detailX + 94, detailY + 70, 14);

        fill(55, 58, 66);
        rect(detailX + 24, detailY + 94, detailW - 48, 2);

        // Description
        fill(225, 228, 235);
        textAlign("left");
        var nextY = drawWrappedText(selMeta.desc, detailX + 24, detailY + 126, detailW - 48, 22, 16);

        // Clean concise stats
        nextY += 14;
        if (isStamina) {
            fill(242, 195, 76);
            text("Stamina Cost: " + costVal, detailX + 24, nextY, 15);
        } else {
            fill(118, 188, 252);
            text("Mana Cost: " + costVal, detailX + 24, nextY, 15);
        }
        nextY += 26;
        if (selMeta.dmgLabel) {
            fill(240, 178, 120);
            text("Effect: " + selMeta.dmgLabel, detailX + 24, nextY, 15);
            nextY += 26;
        }
        fill(190, 195, 205);
        text("Cooldown: " + effCdSec + "s", detailX + 24, nextY, 15);

        // Bottom actions (disabled when popup is open so clicks don't pass through)
        var actY = detailY + detailH - 66;
        if (selUnlocked) {
            if (!spellEquipPopupOpen) {
                button(detailX + 24, actY, 172, 44, [48, 122, 200], function() {
                    spellEquipPopupOpen = true;
                    clicked = false;
                }, [selBind ? "Change Slot" : "Equip", 17]);
                if (selBind) {
                    button(detailX + 210, actY, 120, 44, [96, 52, 52], function() {
                        unequipSpell(player, selMeta.id);
                        clicked = false;
                    }, ["Unequip", 15]);
                }
            } else {
                fill(48, 122, 200);
                rect(detailX + 24, actY, 172, 44);
                fill(255, 255, 255);
                textAlign("center");
                text(selBind ? "Change Slot" : "Equip", detailX + 110, actY + 28, 17);
            }
        } else {
            fill(220, 185, 115);
            textAlign("left");
            text(selMeta.unlockHint || "Buy from the Skill Book Merchant.", detailX + 24, actY + 18, 15);
        }
    }

    // Keybind Slot Selection Modal Popup (Slot 1..4 with live custom keybind labels!)
    if (spellEquipPopupOpen && selMeta) {
        fill(0, 0, 0, 0.65);
        rect(0, 0, canvas.width, canvas.height);

        var mw = 410;
        var mh = 304;
        var mx = Math.round((canvas.width - mw) / 2);
        var my = Math.round((canvas.height - mh) / 2);

        fill(0, 0, 0);
        rect(mx - 4, my - 4, mw + 8, mh + 8);
        fill(34, 37, 44);
        rect(mx, my, mw, mh);

        fill(255, 255, 255);
        textAlign("center");
        text("Equip " + selMeta.name, mx + mw / 2, my + 36, 20);
        fill(180, 185, 195);
        text("Choose a Skill Slot", mx + mw / 2, my + 58, 14);

        var bw = 170;
        var bh = 68;
        for (var i = 0; i < 4; i++) {
            var col = i % 2;
            var row = Math.floor(i / 2);
            var bx = mx + 26 + col * (bw + 18);
            var by = my + 78 + row * (bh + 14);
            var curId = player[SKILL_SLOT_PROPS[i]];
            var keyLbl = getSkillSlotKeyLabel(i);
            var curName = (curId && isSpellUnlocked(player, curId)) ? getSpellDisplayName(curId) : "Empty";
            var isHover = mouseX >= bx && mouseX <= bx + bw && mouseY >= by && mouseY <= by + bh;

            if (isHover && clicked) {
                assignSpellToSlot(player, selMeta.id, i);
                spellEquipPopupOpen = false;
                clicked = false;
            }

            fill(0, 0, 0);
            rect(bx - 2, by - 2, bw + 4, bh + 4);
            fill(isHover ? 66 : 48, isHover ? 118 : 54, isHover ? 182 : 66);
            rect(bx, by, bw, bh);

            fill(255, 225, 110);
            textAlign("center");
            text("Slot " + (i + 1) + " [" + keyLbl + "]", bx + bw / 2, by + 28, 17);
            fill(210, 215, 225);
            text(curName, bx + bw / 2, by + 52, 12);
        }

        button(mx + Math.round((mw - 120) / 2), my + mh - 46, 120, 34, [95, 52, 52], function() {
            spellEquipPopupOpen = false;
            clicked = false;
        }, ["Cancel", 14]);

        // Clicking outside modal cancels cleanly
        if (clicked && (mouseX < mx || mouseX > mx + mw || mouseY < my || mouseY > my + mh)) {
            spellEquipPopupOpen = false;
            clicked = false;
        }
    }
}
