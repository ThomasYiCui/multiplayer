// =========================================================
// SKILL TREE (4 PATHS) & REFACTORED SPELL BOOK UI
// =========================================================

var selectedSkillId = "rogue_dodge";
var selectedSpellId = "boltOrb 1";
var spellEquipPopupOpen = false;
var supportHealRings = [];

// ---------------------------------------------------------
// 1. 4-BRANCH SKILL TREE DEFINITION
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
    dps:   "Damage / DPS",
    rogue: "Stamina / Rogue",
    mage:  "Mage / Support",
    tank:  "HP / Tank"
};

var SKILL_TREE_NODES = [
    // Center Origin
    { id: "core", name: "Adventurer", branch: "core", gx: 0, gy: 0, maxRank: 0, parents: [], icon: "star", desc: "Start of your build. Pick any path." },

    // TOP — Damage / DPS Path
    { id: "dps_power",   name: "Sharp Edge",   branch: "dps", gx: 0,     gy: -1.0,  maxRank: 5,  parents: ["core"],                   icon: "sword",  desc: "+12% sword damage per rank." },
    { id: "dps_crit",    name: "Crit Strike",  branch: "dps", gx: -0.9,  gy: -1.95, maxRank: 3,  parents: ["dps_power"],              icon: "spark",  desc: "+12% chance for 1.75x critical hits." },
    { id: "dps_heavy",   name: "Heavy Blow",   branch: "dps", gx: 0.9,   gy: -1.95, maxRank: 3,  parents: ["dps_power"],              icon: "impact", desc: "+15% knockback & +10% sword reach." },
    { id: "dps_berserk", name: "Berserker",    branch: "dps", gx: 0,     gy: -2.85, maxRank: 10, parents: ["dps_crit", "dps_heavy"],  icon: "crown",  capstone: true, desc: "+18% sword damage & +5% crit per rank." },

    // RIGHT — Stamina / Rogue Path (Dodge Roll locked here!)
    { id: "rogue_dodge",   name: "Dodge Roll",  branch: "rogue", gx: 1.15, gy: 0,     maxRank: 1,  parents: ["core"],                          icon: "dash",   keystone: true, desc: "Unlocks [Shift] directional dodge with i-frames." },
    { id: "rogue_swift",   name: "Fleet Foot",  branch: "rogue", gx: 2.2,  gy: -0.82, maxRank: 4,  parents: ["rogue_dodge"],                   icon: "boot",   desc: "+0.35 movement speed per rank." },
    { id: "rogue_stamina", name: "Endurance",   branch: "rogue", gx: 2.2,  gy: 0.82,  maxRank: 5,  parents: ["rogue_dodge"],                   icon: "bolt",   desc: "+45 max stamina & +25% stamina regen." },
    { id: "rogue_shadow",  name: "Shadow Step", branch: "rogue", gx: 3.25, gy: 0,     maxRank: 3,  parents: ["rogue_swift", "rogue_stamina"],  icon: "ring",   desc: "-20% dodge cooldown & +10 i-frames." },
    { id: "rogue_phantom", name: "Phantom",     branch: "rogue", gx: 4.25, gy: 0,     maxRank: 10, parents: ["rogue_shadow"],                  icon: "crown",  capstone: true, desc: "+25 stamina, +0.15 speed & +6% crit per rank." },

    // LEFT — Mage / Support Path (Mana Bullet locked here!)
    { id: "mage_bullet",  name: "Mana Bullet", branch: "mage", gx: -1.15, gy: 0,     maxRank: 1,  parents: ["core"],                         icon: "orb",    keystone: true, desc: "Unlocks the Mana Bullet spell in your Spell Book." },
    { id: "mage_pool",    name: "Arcane Mind", branch: "mage", gx: -2.2,  gy: -0.82, maxRank: 5,  parents: ["mage_bullet"],                  icon: "drop",   desc: "+65 max mana & +30% mana regen." },
    { id: "mage_support", name: "Mend Pulse",  branch: "mage", gx: -2.2,  gy: 0.82,  maxRank: 3,  parents: ["mage_bullet"],                  icon: "cross",  desc: "Unlocks [H] AoE team heal & +20% potion heal." },
    { id: "mage_amp",     name: "Spell Amp",   branch: "mage", gx: -3.25, gy: 0,     maxRank: 4,  parents: ["mage_pool", "mage_support"],    icon: "spark",  desc: "+20% spell damage & -10% spell cooldown." },
    { id: "mage_arch",    name: "Archmage",    branch: "mage", gx: -4.25, gy: 0,     maxRank: 10, parents: ["mage_amp"],                     icon: "crown",  capstone: true, desc: "+100 max mana & +15% spell damage per rank." },

    // BOTTOM — HP / Tank Path
    { id: "tank_vitality", name: "Vitality",    branch: "tank", gx: 0,     gy: 1.0,  maxRank: 5,  parents: ["core"],                      icon: "heart",  desc: "+60 max HP per rank." },
    { id: "tank_regen",    name: "Vital Regen", branch: "tank", gx: -0.9,  gy: 1.95, maxRank: 4,  parents: ["tank_vitality"],             icon: "cross",  desc: "+35% HP regeneration per rank." },
    { id: "tank_iron",     name: "Iron Skin",   branch: "tank", gx: 0.9,   gy: 1.95, maxRank: 4,  parents: ["tank_vitality"],             icon: "shield", desc: "+15 defense & +5% damage reduction." },
    { id: "tank_jugger",   name: "Juggernaut",  branch: "tank", gx: 0,     gy: 2.85, maxRank: 10, parents: ["tank_regen", "tank_iron"],   icon: "crown",  capstone: true, desc: "+120 max HP, +25 DEF & -10% knockback taken." }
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
        total += p.skills[k] || 0;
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
    if ((p.skillPoints || 0) <= 0) return false;
    if (getSkillRank(p, nodeId) >= node.maxRank) return false;
    return isSkillParentSatisfied(p, node);
}

function getPlayerSkillBonuses(p) {
    var dpsPower   = getSkillRank(p, "dps_power");
    var dpsCrit    = getSkillRank(p, "dps_crit");
    var dpsHeavy   = getSkillRank(p, "dps_heavy");
    var dpsBerserk = getSkillRank(p, "dps_berserk");

    var rogueDodge   = getSkillRank(p, "rogue_dodge");
    var rogueSwift   = getSkillRank(p, "rogue_swift");
    var rogueStamina = getSkillRank(p, "rogue_stamina");
    var rogueShadow  = getSkillRank(p, "rogue_shadow");
    var roguePhantom = getSkillRank(p, "rogue_phantom");

    var mageBullet  = getSkillRank(p, "mage_bullet");
    var magePool    = getSkillRank(p, "mage_pool");
    var mageSupport = getSkillRank(p, "mage_support");
    var mageAmp     = getSkillRank(p, "mage_amp");
    var mageArch    = getSkillRank(p, "mage_arch");

    var tankVit    = getSkillRank(p, "tank_vitality");
    var tankRegen  = getSkillRank(p, "tank_regen");
    var tankIron   = getSkillRank(p, "tank_iron");
    var tankJugger = getSkillRank(p, "tank_jugger");

    return {
        // DPS
        swordDmgMult: 1 + dpsPower * 0.12 + dpsBerserk * 0.18,
        critChance: Math.min(0.75, dpsCrit * 0.12 + dpsBerserk * 0.05 + roguePhantom * 0.06),
        kbMult: 1 + dpsHeavy * 0.15,
        reachMult: 1 + dpsHeavy * 0.10,

        // Stamina / Rogue
        canDodge: rogueDodge > 0,
        bonusStamina: rogueStamina * 45 + roguePhantom * 25,
        staminaRegenMult: 1 + rogueStamina * 0.25,
        bonusSpd: rogueSwift * 0.35 + roguePhantom * 0.15,
        dodgeCooldown: Math.max(80, Math.round(250 * (1 - rogueShadow * 0.20))),
        dodgeIframes: 45 + rogueShadow * 10,

        // Mage / Support
        canManaBullet: mageBullet > 0,
        bonusMana: magePool * 65 + mageArch * 100,
        manaRegenMult: 1 + magePool * 0.30,
        spellDmgMult: 1 + mageAmp * 0.20 + mageArch * 0.15,
        spellCooldownMult: Math.max(0.45, 1 - mageAmp * 0.10),
        canSupportHeal: mageSupport > 0,
        supportHealPct: 0.16 + mageSupport * 0.10,
        healBoostMult: 1 + mageSupport * 0.20,

        // HP / Tank
        bonusHp: tankVit * 60 + tankJugger * 120,
        hpRegenMult: 1 + tankRegen * 0.35,
        bonusDefense: tankIron * 15 + tankJugger * 25,
        dmgReduction: Math.min(0.55, tankIron * 0.05),
        kbTakenMult: Math.max(0.30, 1 - tankJugger * 0.10)
    };
}

function savePlayerSkillState(p) {
    if (!p) return;
    try {
        localStorage.setItem("playerSkills", JSON.stringify(p.skills || {}));
        localStorage.setItem("skillPoints", String(p.skillPoints || 0));
        localStorage.setItem("baseMaxHp", String(p.baseMaxHp || 100));
        localStorage.setItem("baseMaxMana", String(p.baseMaxMana || 100));
        localStorage.setItem("baseMaxStamina", String(p.baseMaxStamina || 100));
        localStorage.setItem("baseSpd", String(p.baseSpd || 1));
        localStorage.setItem("baseHpRegen", String(p.baseHpRegen || 0.02));
        localStorage.setItem("baseManaRegen", String(p.baseManaRegen || 0.01));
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

    var prevMaxHp = p.maxHp || 100;
    var prevMaxMana = p.maxMana || 100;
    var prevMaxStam = p.maxStamina || 100;

    p.maxHp = Math.round((p.baseMaxHp || 100) + b.bonusHp + (rb ? rb.bonusHp : 0));
    p.maxMana = Math.round((p.baseMaxMana || 100) + b.bonusMana);
    p.maxStamina = Math.round((p.baseMaxStamina || 100) + b.bonusStamina);
    p.spd = Math.min(8, (p.baseSpd || 1) + b.bonusSpd + (rb ? rb.bonusSpd : 0) + (bf ? bf.bonusSpd : 0));
    p.hpRegen = (p.baseHpRegen || 0.02) * b.hpRegenMult * (rb ? rb.hpRegenMult : 1) * (bf ? bf.hpRegenMult : 1);
    p.manaRegen = (p.baseManaRegen || 0.01) * b.manaRegenMult * (bf ? bf.manaRegenMult : 1);
    p.staminaRegen = (p.baseStaminaRegen || 0.04) * b.staminaRegenMult * (rb ? rb.staminaRegenMult : 1) * (bf ? bf.staminaRegenMult : 1);

    if (p.maxHp > prevMaxHp) p.hp = Math.min(p.maxHp, p.hp + (p.maxHp - prevMaxHp));
    else p.hp = Math.min(p.maxHp, p.hp);
    if (p.maxMana > prevMaxMana) p.mana = Math.min(p.maxMana, p.mana + (p.maxMana - prevMaxMana));
    else p.mana = Math.min(p.maxMana, p.mana);
    if (p.maxStamina > prevMaxStam) p.stamina = Math.min(p.maxStamina, p.stamina + (p.maxStamina - prevMaxStam));
    else p.stamina = Math.min(p.maxStamina, p.stamina);

    // Sync Mana Bullet unlock status
    if (b.canManaBullet) {
        if (p.spellInventory && p.spellInventory[0] !== "boltOrb 1") {
            p.spellInventory[0] = "boltOrb 1";
        }
    } else {
        if (p.spellInventory && p.spellInventory[0] === "boltOrb 1") {
            p.spellInventory[0] = "None";
        }
        if (p.atkE === "boltOrb 1") p.atkE = "None";
        if (p.atkF === "boltOrb 1") p.atkF = "None";
        if (p.atkQ === "boltOrb 1") p.atkQ = "None";
        if (p.atkC === "boltOrb 1") p.atkC = "None";
    }
}

function unlockSkillNode(p, nodeId) {
    if (!canUnlockSkill(p, nodeId)) return false;
    if (!p.skills) p.skills = {};
    var prevRank = p.skills[nodeId] || 0;
    p.skills[nodeId] = prevRank + 1;
    p.skillPoints = Math.max(0, (p.skillPoints || 0) - 1);

    // Auto-equip Mana Bullet onto [E] when first unlocked if [E] is empty
    if (nodeId === "mage_bullet" && prevRank === 0 && p.atkE === "None") {
        p.atkE = "boltOrb 1";
    }

    if (typeof syncPlayerDerivedStats === "function") {
        syncPlayerDerivedStats(p);
    } else {
        recomputePlayerSkillStats(p);
    }
    savePlayerSkillState(p);
    if (typeof buy !== "undefined" && buy && typeof buy.play === "function") {
        try { buy.play(); } catch (e) {}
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
    if (typeof buy !== "undefined" && buy && typeof buy.play === "function") {
        try { buy.play(); } catch (e) {}
    }
}

// ---------------------------------------------------------
// 2. SUPPORT HEAL VISUAL RING (MAGE / SUPPORT PATH)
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
        ellipse(cx, cy, 6, 6, 0);
    } else if (icon === "sword") {
        strokeWeight(3);
        line(cx - 7, cy + 7, cx + 7, cy - 7);
        line(cx - 5, cy + 1, cx + 1, cy + 5);
    } else if (icon === "spark") {
        strokeWeight(2.5);
        line(cx, cy - 8, cx, cy + 8);
        line(cx - 8, cy, cx + 8, cy);
    } else if (icon === "impact") {
        strokeWeight(2.5);
        line(cx - 7, cy - 7, cx + 7, cy + 7);
        line(cx + 7, cy - 7, cx - 7, cy + 7);
    } else if (icon === "dash") {
        strokeWeight(3);
        line(cx - 8, cy, cx + 6, cy);
        line(cx + 1, cy - 5, cx + 7, cy);
        line(cx + 1, cy + 5, cx + 7, cy);
    } else if (icon === "boot") {
        rect(cx - 5, cy - 7, 5, 11);
        rect(cx - 5, cy + 2, 12, 5);
    } else if (icon === "bolt") {
        strokeWeight(3);
        line(cx + 2, cy - 8, cx - 4, cy);
        line(cx - 4, cy, cx + 4, cy);
        line(cx + 4, cy, cx - 2, cy + 8);
    } else if (icon === "ring") {
        strokeWeight(3);
        eEllipse(cx, cy, 7, 7, 0);
    } else if (icon === "orb") {
        ellipse(cx, cy, 7, 7, 0);
    } else if (icon === "drop") {
        triangle(cx, cy - 8, cx - 6, cy + 3, cx + 6, cy + 3);
        ellipse(cx, cy + 3, 6, 5, 0);
    } else if (icon === "cross") {
        rect(cx - 2.5, cy - 8, 5, 16);
        rect(cx - 8, cy - 2.5, 16, 5);
    } else if (icon === "heart") {
        ellipse(cx - 3.5, cy - 2, 4.5, 4.5, 0);
        ellipse(cx + 3.5, cy - 2, 4.5, 4.5, 0);
        triangle(cx - 8, cy - 1, cx + 8, cy - 1, cx, cy + 8);
    } else if (icon === "shield") {
        rect(cx - 6, cy - 7, 12, 8);
        triangle(cx - 6, cy + 1, cx + 6, cy + 1, cx, cy + 9);
    } else if (icon === "crown") {
        rect(cx - 7, cy + 2, 14, 5);
        triangle(cx - 7, cy + 2, cx - 7, cy - 6, cx - 2, cy + 2);
        triangle(cx - 3, cy + 2, cx, cy - 7, cx + 3, cy + 2);
        triangle(cx + 2, cy + 2, cx + 7, cy - 6, cx + 7, cy + 2);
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

    var pad = 28;
    var pw = Math.min(1040, canvas.width - pad * 2);
    var ph = Math.min(620, canvas.height - pad * 2);
    var px = Math.round((canvas.width - pw) / 2);
    var py = Math.round((canvas.height - ph) / 2);

    // Outer frame
    fill(0, 0, 0);
    rect(px - 4, py - 4, pw + 8, ph + 8);
    fill(32, 34, 40);
    rect(px, py, pw, ph);

    // Top Header
    var headerH = 52;
    fill(24, 26, 32);
    rect(px, py, pw, headerH);
    fill(0, 0, 0);
    rect(px, py + headerH, pw, 3);

    fill(255, 255, 255);
    textAlign("left");
    text("Skill Tree", px + 18, py + 34, 22);

    var pts = player.skillPoints || 0;
    fill(pts > 0 ? 120 : 175, pts > 0 ? 235 : 180, pts > 0 ? 130 : 190);
    text("Points: " + pts, px + 150, py + 33, 17);

    // Reset button (only clickable if points spent)
    var spent = getTotalSpentSkillPoints(player);
    if (spent > 0) {
        button(px + pw - 138, py + 11, 82, 30, [95, 52, 52], function() {
            resetSkillTree(player);
        }, ["Reset", 14]);
    }
    button(px + pw - 42, py + 11, 30, 30, [110, 45, 45], function() {
        skillTreeOpen = false;
    }, ["X", 15]);

    // Split panel: Tree Canvas (left) + Selected Node Sidebar (right)
    var sideW = Math.min(265, Math.max(210, Math.round(pw * 0.27)));
    var treeX = px;
    var treeY = py + headerH + 3;
    var treeW = pw - sideW;
    var treeH = ph - headerH - 3;

    var treeCx = treeX + treeW / 2;
    var treeCy = treeY + treeH / 2;
    var unitX = Math.min(76, (treeW - 92) / 8.5);
    var unitY = Math.min(74, (treeH - 92) / 5.9);

    function nodePos(n) {
        return { x: treeCx + n.gx * unitX, y: treeCy + n.gy * unitY };
    }

    // Subtle 4 branch axis labels
    textAlign("center");
    fill(215, 78, 70, 0.85);
    text("DPS", treeCx, treeY + 24, 14);
    fill(68, 195, 98, 0.85);
    text("TANK", treeCx, treeY + treeH - 12, 14);
    textAlign("left");
    fill(80, 162, 245, 0.85);
    text("MAGE", treeX + 14, treeCy - 28, 14);
    textAlign("right");
    fill(235, 178, 52, 0.85);
    text("ROGUE", treeX + treeW - 14, treeCy - 28, 14);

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
                strokeWeight(4);
                stroke(bCol[0], bCol[1], bCol[2], 0.9);
            } else if (parRank > 0) {
                strokeWeight(3);
                stroke(bCol[0], bCol[1], bCol[2], 0.38);
            } else {
                strokeWeight(2.5);
                stroke(85, 88, 98, 0.5);
            }
            line(p1.x, p1.y, p2.x, p2.y);
        }
    }

    // 2. Draw nodes + handle click selection
    var pulse = 0.55 + Math.sin(Date.now() * 0.006) * 0.35;
    for (var i = 0; i < SKILL_TREE_NODES.length; i++) {
        var nd = SKILL_TREE_NODES[i];
        var pos = nodePos(nd);
        var rank = getSkillRank(player, nd.id);
        var bCol = SKILL_BRANCH_COLORS[nd.branch];
        var avail = canUnlockSkill(player, nd.id);
        var maxed = nd.maxRank > 0 && rank >= nd.maxRank;
        var isSel = selectedSkillId === nd.id;
        var radius = (nd.keystone || nd.capstone) ? 22 : (nd.id === "core" ? 18 : 19);

        var hovered = dist(mouseX, mouseY, pos.x, pos.y) <= radius + 4;
        if (hovered && clicked) {
            if (isSel && avail) {
                unlockSkillNode(player, nd.id);
            } else {
                selectedSkillId = nd.id;
            }
            clicked = false;
        }

        // Subtle pulse glow on available nodes when player has points
        if (avail) {
            strokeWeight(3);
            stroke(bCol[0], bCol[1], bCol[2], pulse * 0.75);
            eEllipse(pos.x, pos.y, radius + 6, radius + 6, 0);
        }

        // Border
        var borderCol = isSel ? [255, 255, 255] : (rank > 0 ? bCol : (avail ? [150, 155, 165] : [18, 20, 24]));
        var fillCol = rank > 0
            ? [Math.round(bCol[0] * 0.38), Math.round(bCol[1] * 0.38), Math.round(bCol[2] * 0.38)]
            : (hovered ? [62, 66, 76] : [44, 46, 54]);

        if (nd.keystone || nd.capstone) {
            fill(borderCol[0], borderCol[1], borderCol[2]);
            drawDiamond(pos.x, pos.y, radius + 3);
            fill(fillCol[0], fillCol[1], fillCol[2]);
            drawDiamond(pos.x, pos.y, radius);
        } else {
            fill(borderCol[0], borderCol[1], borderCol[2]);
            ellipse(pos.x, pos.y, radius + 3, radius + 3, 0);
            fill(fillCol[0], fillCol[1], fillCol[2]);
            ellipse(pos.x, pos.y, radius, radius, 0);
        }

        var iconCol = rank > 0 ? [255, 255, 255] : (avail ? bCol : [125, 130, 140]);
        drawSkillNodeIcon(pos.x, pos.y, nd.icon, iconCol, 1);

        // Minimal rank pill cleanly below node
        if (nd.maxRank > 0) {
            var pill = nd.maxRank === 1 ? (rank > 0 ? "ON" : "0/1") : (rank + "/" + nd.maxRank);
            fill(20, 22, 26, 0.85);
            rect(pos.x - 16, pos.y + radius + 2, 32, 13);
            fill(maxed ? 120 : (rank > 0 ? 255 : 165), maxed ? 240 : (rank > 0 ? 255 : 170), maxed ? 130 : (rank > 0 ? 255 : 180));
            textAlign("center");
            text(pill, pos.x, pos.y + radius + 12, 10);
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
    var selAvail = canUnlockSkill(player, selNode.id);
    var selMaxed = selNode.maxRank > 0 && selRank >= selNode.maxRank;

    // Preview node icon
    fill(selCol[0], selCol[1], selCol[2]);
    ellipse(sx + sideW / 2, sy + 52, 28, 28, 0);
    fill(30, 32, 38);
    ellipse(sx + sideW / 2, sy + 52, 24, 24, 0);
    drawSkillNodeIcon(sx + sideW / 2, sy + 52, selNode.icon, selCol, 1);

    fill(255, 255, 255);
    textAlign("center");
    text(selNode.name, sx + sideW / 2, sy + 104, 20);

    fill(selCol[0], selCol[1], selCol[2]);
    text(SKILL_BRANCH_NAMES[selNode.branch], sx + sideW / 2, sy + 126, 13);

    if (selNode.maxRank > 0) {
        fill(195, 200, 210);
        text("Rank " + selRank + " / " + selNode.maxRank, sx + sideW / 2, sy + 150, 14);
    }

    fill(55, 58, 66);
    rect(sx + 18, sy + 166, sideW - 36, 2);

    // Wrap short description cleanly
    fill(225, 228, 235);
    textAlign("left");
    drawWrappedText(selNode.desc, sx + 18, sy + 194, sideW - 36, 20, 14);

    // Unlock button or status
    if (selNode.maxRank > 0) {
        var btnY = sy + treeH - 64;
        if (selMaxed) {
            fill(75, 195, 95);
            textAlign("center");
            text("Maxed", sx + sideW / 2, btnY + 26, 16);
        } else if (selAvail) {
            button(sx + 20, btnY, sideW - 40, 42, [Math.round(selCol[0] * 0.72), Math.round(selCol[1] * 0.72), Math.round(selCol[2] * 0.72)], function() {
                unlockSkillNode(player, selNode.id);
            }, [selRank === 0 ? "Unlock (1 pt)" : "Upgrade (1 pt)", 16]);
        } else {
            var reason = !isSkillParentSatisfied(player, selNode) ? "Unlock previous node first" : "Need 1 Skill Point";
            fill(155, 155, 165);
            textAlign("center");
            text(reason, sx + sideW / 2, btnY + 26, 13);
        }
    }
}

// ---------------------------------------------------------
// 4. REFACTORED SPELL BOOK (LIST LEFT + DETAILS RIGHT + KEYBIND POPUP)
// ---------------------------------------------------------

var SPELL_CATALOG = [
    {
        id: "boltOrb 1",
        name: "Mana Bullet",
        color: [0, 135, 220],
        source: "skill",
        unlockHint: "Unlock in the Mage Skill Tree.",
        desc: "Fires a swift arcane bolt toward your cursor."
    },
    {
        id: "minigun",
        name: "Mana Minigun I",
        color: [40, 165, 240],
        source: "shop",
        unlockHint: "Buy from Zeminia the Enchanter.",
        desc: "Rapid-fire arcane bolts with low mana cost."
    },
    {
        id: "minigun2",
        name: "Mana Minigun II",
        color: [55, 185, 250],
        source: "shop",
        unlockHint: "Upgrade Minigun at Zeminia.",
        desc: "Faster, heavier bolts with higher damage."
    },
    {
        id: "minigun3",
        name: "Mana Minigun III",
        color: [245, 140, 40],
        source: "shop",
        unlockHint: "Upgrade Minigun at Zeminia.",
        desc: "Blazing rapid bolts that ignite enemies."
    },
    {
        id: "minigun4",
        name: "Mana Minigun IV",
        color: [255, 190, 55],
        source: "shop",
        unlockHint: "Upgrade Minigun at Zeminia.",
        desc: "Solar barrage with intense burn damage."
    },
    {
        id: "Mana Burst",
        name: "Mana Burst",
        color: [100, 195, 255],
        source: "shop",
        unlockHint: "Buy from Zeminia the Enchanter.",
        desc: "Unleashes a wide fan of 24 arcane bolts."
    },
    {
        id: "Red",
        name: "Red",
        color: [235, 45, 45],
        source: "shop",
        unlockHint: "Buy from Zeminia the Enchanter.",
        desc: "Growing crimson blast sphere that explodes forward."
    },
    {
        id: "Blue",
        name: "Blue",
        color: [55, 95, 255],
        source: "shop",
        unlockHint: "Buy from Zeminia the Enchanter.",
        desc: "Spiraling vortex that pulls enemies inward."
    },
    {
        id: "Purple",
        name: "Purple",
        color: [160, 65, 255],
        source: "shop",
        unlockHint: "Buy from Zeminia the Enchanter.",
        desc: "Colossal void orb that obliterates enemies in its path."
    }
];

function getSpellMeta(spellId) {
    for (var i = 0; i < SPELL_CATALOG.length; i++) {
        if (SPELL_CATALOG[i].id === spellId) return SPELL_CATALOG[i];
    }
    return null;
}

function getSpellDisplayName(spellId) {
    if (!spellId || spellId === "None") return "Empty";
    var meta = getSpellMeta(spellId);
    return meta ? meta.name : spellId;
}

function isSpellUnlocked(p, spellId) {
    if (!p || !spellId || spellId === "None") return false;
    if (spellId === "boltOrb 1") {
        return getSkillRank(p, "mage_bullet") > 0;
    }
    return Array.isArray(p.spellInventory) && p.spellInventory.indexOf(spellId) !== -1;
}

function canUseSpell(p, spellId) {
    return isSpellUnlocked(p, spellId);
}

function getSpellKeybind(p, spellId) {
    if (!p || !spellId || spellId === "None") return null;
    if (p.atkE === spellId) return "E";
    if (p.atkF === spellId) return "F";
    if (p.atkQ === spellId) return "Q";
    if (p.atkC === spellId) return "C";
    return null;
}

function assignSpellToKey(p, spellId, keyLetter) {
    if (!p || !isSpellUnlocked(p, spellId)) return;
    // Clear previous slot if the exact same spell was bound elsewhere
    if (p.atkE === spellId) p.atkE = "None";
    if (p.atkF === spellId) p.atkF = "None";
    if (p.atkQ === spellId) p.atkQ = "None";
    if (p.atkC === spellId) p.atkC = "None";

    if (keyLetter === "E") p.atkE = spellId;
    else if (keyLetter === "F") p.atkF = spellId;
    else if (keyLetter === "Q") p.atkQ = spellId;
    else if (keyLetter === "C") p.atkC = spellId;

    savePlayerSkillState(p);
    if (typeof buy !== "undefined" && buy && typeof buy.play === "function") {
        try { buy.play(); } catch (e) {}
    }
}

function unequipSpell(p, spellId) {
    if (!p || !spellId) return;
    if (p.atkE === spellId) p.atkE = "None";
    if (p.atkF === spellId) p.atkF = "None";
    if (p.atkQ === spellId) p.atkQ = "None";
    if (p.atkC === spellId) p.atkC = "None";
    savePlayerSkillState(p);
}

function drawSpellIcon(cx, cy, r, spellMeta) {
    var col = spellMeta ? spellMeta.color : [120, 120, 120];
    fill(0, 0, 0);
    ellipse(cx, cy, r + 3, r + 3, 0);
    fill(col[0], col[1], col[2]);
    ellipse(cx, cy, r, r, 0);
    if (spellMeta && spellMeta.id === "Mana Burst") {
        fill(255, 255, 255, 0.85);
        ellipse(cx - r * 0.35, cy - r * 0.25, r * 0.24, r * 0.24, 0);
        ellipse(cx + r * 0.35, cy - r * 0.25, r * 0.24, r * 0.24, 0);
        ellipse(cx, cy + r * 0.3, r * 0.24, r * 0.24, 0);
    } else if (spellMeta && (spellMeta.id === "Blue" || spellMeta.id === "Purple")) {
        strokeWeight(2);
        stroke(255, 255, 255, 0.55);
        eEllipse(cx, cy, r * 0.55, r * 0.55, 0);
    }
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
    text("Spell Book", 24, 41, 26);

    // Compact equipped keybind bar in header
    var keysList = [
        { k: "E", id: player.atkE },
        { k: "F", id: player.atkF },
        { k: "Q", id: player.atkQ },
        { k: "C", id: player.atkC }
    ];
    var stripStartX = 190;
    var stripAvail = Math.max(240, canvas.width - 330 - stripStartX);
    var slotW = Math.min(148, Math.floor((stripAvail - 24) / 4));
    for (var i = 0; i < 4; i++) {
        var kx = stripStartX + i * (slotW + 8);
        fill(0, 0, 0);
        rect(kx - 2, 13, slotW + 4, 36);
        fill(44, 47, 56);
        rect(kx, 15, slotW, 32);
        fill(245, 210, 95);
        textAlign("left");
        text("[" + keysList[i].k + "]", kx + 8, 36, 13);
        var bound = keysList[i].id && isSpellUnlocked(player, keysList[i].id);
        fill(bound ? 240 : 125, bound ? 240 : 130, bound ? 245 : 140);
        text(bound ? getSpellDisplayName(keysList[i].id) : "Empty", kx + 36, 36, 12);
    }

    // Order spells: unlocked first, locked cleanly below
    var orderedSpells = [];
    for (var i = 0; i < SPELL_CATALOG.length; i++) {
        if (isSpellUnlocked(player, SPELL_CATALOG[i].id)) orderedSpells.push(SPELL_CATALOG[i]);
    }
    for (var i = 0; i < SPELL_CATALOG.length; i++) {
        if (!isSpellUnlocked(player, SPELL_CATALOG[i].id)) orderedSpells.push(SPELL_CATALOG[i]);
    }

    // Ensure a valid spell is selected
    var selMeta = getSpellMeta(selectedSpellId);
    if (!selMeta && orderedSpells.length > 0) {
        selectedSpellId = orderedSpells[0].id;
        selMeta = orderedSpells[0];
    }

    // Left Pane: Vertical Spell List
    var listX = 24;
    var listY = 84;
    var listW = Math.min(285, Math.max(210, Math.round(canvas.width * 0.28)));
    var listH = canvas.height - listY - 24;
    var rowH = 46;
    var rowGap = 7;

    fill(0, 0, 0);
    rect(listX - 3, listY - 3, listW + 6, listH + 6);
    fill(28, 30, 36);
    rect(listX, listY, listW, listH);

    for (var i = 0; i < orderedSpells.length; i++) {
        var sp = orderedSpells[i];
        var ry = listY + 10 + i * (rowH + rowGap);
        if (ry + rowH > listY + listH - 8) break;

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

        drawSpellIcon(listX + 30, ry + rowH / 2, 11, unlocked ? sp : { id: sp.id, color: [78, 80, 88] });

        fill(unlocked ? 255 : 135, unlocked ? 255 : 140, unlocked ? 255 : 150);
        textAlign("left");
        text(sp.name, listX + 52, ry + 28, 15);

        textAlign("right");
        if (bindKey) {
            fill(115, 235, 130);
            text("[" + bindKey + "]", listX + listW - 18, ry + 28, 14);
        } else if (!unlocked) {
            fill(130, 132, 142);
            text("Locked", listX + listW - 18, ry + 27, 12);
        }
    }

    // Right Pane: Selected Spell Info & Equip Action
    var detailX = listX + listW + 22;
    var detailY = listY;
    var detailW = Math.min(540, canvas.width - detailX - 24);
    var detailH = Math.min(430, listH);

    fill(0, 0, 0);
    rect(detailX - 3, detailY - 3, detailW + 6, detailH + 6);
    fill(30, 32, 38);
    rect(detailX, detailY, detailW, detailH);

    if (selMeta) {
        var selUnlocked = isSpellUnlocked(player, selMeta.id);
        var selBind = selUnlocked ? getSpellKeybind(player, selMeta.id) : null;
        var st = typeof projectileStats !== "undefined" ? projectileStats[selMeta.id] : null;
        var manaCost = selMeta.id === "Mana Burst" ? 65 : (st ? st.cost : 0);
        var dmgVal = selMeta.id === "Mana Burst" ? "14 x 24" : (st ? st.dmg : 0);
        var cdTicks = selMeta.id === "Mana Burst" ? 180 : (st ? st.reload : 0);

        drawSpellIcon(detailX + 52, detailY + 52, 24, selUnlocked ? selMeta : { id: selMeta.id, color: [85, 88, 96] });

        fill(255, 255, 255);
        textAlign("left");
        text(selMeta.name, detailX + 92, detailY + 48, 24);

        fill(selUnlocked ? 120 : 210, selUnlocked ? 230 : 120, selUnlocked ? 135 : 115);
        text(selUnlocked ? (selBind ? "Equipped on [" + selBind + "]" : "Unlocked") : "Locked", detailX + 92, detailY + 72, 14);

        fill(55, 58, 66);
        rect(detailX + 24, detailY + 96, detailW - 48, 2);

        // Description
        fill(225, 228, 235);
        textAlign("left");
        var nextY = drawWrappedText(selMeta.desc, detailX + 24, detailY + 130, detailW - 48, 22, 16);

        // Clean concise stats
        nextY += 14;
        fill(140, 195, 250);
        text("Mana Cost: " + manaCost, detailX + 24, nextY, 15);
        nextY += 26;
        fill(240, 195, 130);
        text("Damage: " + dmgVal, detailX + 24, nextY, 15);
        nextY += 26;
        fill(190, 195, 205);
        text("Cooldown: " + (cdTicks / 100).toFixed(1) + "s", detailX + 24, nextY, 15);

        // Bottom actions (disabled when popup is open so clicks don't pass through)
        var actY = detailY + detailH - 68;
        if (selUnlocked) {
            if (!spellEquipPopupOpen) {
                button(detailX + 24, actY, 170, 44, [48, 122, 200], function() {
                    spellEquipPopupOpen = true;
                    clicked = false;
                }, [selBind ? "Change Keybind" : "Equip", 17]);
                if (selBind) {
                    button(detailX + 208, actY, 120, 44, [96, 52, 52], function() {
                        unequipSpell(player, selMeta.id);
                        clicked = false;
                    }, ["Unequip", 15]);
                }
            } else {
                // Static visual while modal covers screen
                fill(48, 122, 200);
                rect(detailX + 24, actY, 170, 44);
                fill(255, 255, 255);
                textAlign("center");
                text(selBind ? "Change Keybind" : "Equip", detailX + 109, actY + 28, 17);
            }
        } else {
            fill(220, 185, 115);
            textAlign("left");
            text(selMeta.unlockHint, detailX + 24, actY + 12, 15);
            if (selMeta.source === "skill" && !spellEquipPopupOpen) {
                button(detailX + 24, actY + 22, 175, 36, [55, 112, 185], function() {
                    skillTreeOpen = true;
                    selectedSkillId = "mage_bullet";
                    clicked = false;
                }, ["Open Skill Tree", 14]);
            }
        }
    }

    // Keybind Selection Modal Popup
    if (spellEquipPopupOpen && selMeta) {
        fill(0, 0, 0, 0.65);
        rect(0, 0, canvas.width, canvas.height);

        var mw = 390;
        var mh = 290;
        var mx = Math.round((canvas.width - mw) / 2);
        var my = Math.round((canvas.height - mh) / 2);

        fill(0, 0, 0);
        rect(mx - 4, my - 4, mw + 8, mh + 8);
        fill(34, 37, 44);
        rect(mx, my, mw, mh);

        fill(255, 255, 255);
        textAlign("center");
        text("Equip " + selMeta.name, mx + mw / 2, my + 38, 20);
        fill(180, 185, 195);
        text("Choose a keybind", mx + mw / 2, my + 62, 14);

        var keyOpts = [
            { k: "E", cur: player.atkE },
            { k: "F", cur: player.atkF },
            { k: "Q", cur: player.atkQ },
            { k: "C", cur: player.atkC }
        ];
        var bw = 160;
        var bh = 64;
        for (var i = 0; i < 4; i++) {
            var col = i % 2;
            var row = Math.floor(i / 2);
            var bx = mx + 26 + col * (bw + 18);
            var by = my + 82 + row * (bh + 14);
            var opt = keyOpts[i];
            var curName = (opt.cur && isSpellUnlocked(player, opt.cur)) ? getSpellDisplayName(opt.cur) : "Empty";
            var isHover = mouseX >= bx && mouseX <= bx + bw && mouseY >= by && mouseY <= by + bh;

            if (isHover && clicked) {
                assignSpellToKey(player, selMeta.id, opt.k);
                spellEquipPopupOpen = false;
                clicked = false;
            }

            fill(0, 0, 0);
            rect(bx - 2, by - 2, bw + 4, bh + 4);
            fill(isHover ? 66 : 48, isHover ? 118 : 54, isHover ? 182 : 66);
            rect(bx, by, bw, bh);

            fill(255, 225, 110);
            textAlign("center");
            text("[" + opt.k + "]", bx + bw / 2, by + 28, 20);
            fill(210, 215, 225);
            text(curName, bx + bw / 2, by + 50, 12);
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
