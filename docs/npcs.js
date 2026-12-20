// =========================================================
// NPCS, ENEMIES & DUNGEON BOSSES — EXPONENTIAL 5-TIER STATS
// + GEOMETRIC MODELS, ANIMATED ATTACK PATTERNS & SMART AI
// =========================================================

var NPC_BALANCED_DEFS = {
    // Tier 1: Plains (100 – 1,000 HP, aggro 220–300)
    "Guard":                  { hp: 450,     dmgWay: "hit",   dmg: 28,    size: 16, reload: 28,  spd: 1.5,  range: 280, atkRange: 72,  exp: 0,      weight: 0.95, knockBack: 2.0, gems: 0,     blockChance: 0,  aiStyle: "strafe_melee", weapon: "Long Sword" },
    "Slime Lv. 1":            { hp: 120,     dmgWay: "hit",   dmg: 14,    size: 16, reload: 55,  spd: 4.6,  range: 220, atkRange: 48,  exp: 28,     weight: 0.95, jumpCool: 100, knockBack: 2.0, gems: 12,    blockChance: 0,  aiStyle: "slime" },
    "Slime Lv. 2":            { hp: 380,     dmgWay: "hit",   dmg: 34,    size: 24, reload: 35,  spd: 7.5,  range: 250, atkRange: 76,  exp: 55,     weight: 0.94, jumpCool: 85,  knockBack: 3.0, gems: 24,    blockChance: 1,  aiStyle: "slime" },
    "Slime Lv. 3":            { hp: 950,     dmgWay: "hit",   dmg: 75,    size: 24, reload: 30,  spd: 8.2,  range: 260, atkRange: 80,  exp: 110,    weight: 0.94, jumpCool: 80,  knockBack: 3.5, gems: 55,    blockChance: 2,  aiStyle: "slime" },
    "Slime Lv. 4":            { hp: 6500,    dmgWay: "hit",   dmg: 260,   size: 28, reload: 28,  spd: 8.6,  range: 280, atkRange: 96,  exp: 420,    weight: 0.94, jumpCool: 75,  knockBack: 3.8, gems: 190,   blockChance: 2,  aiStyle: "slime" },
    "Slime Lv. 5":            { hp: 45000,   dmgWay: "hit",   dmg: 1100,  size: 52, reload: 28,  spd: 10.2, range: 300, atkRange: 145, exp: 1600,   weight: 0.94, jumpCool: 90,  knockBack: 4.6, gems: 700,   blockChance: 3,  aiStyle: "slime" },
    "Wolf":                   { hp: 280,     dmgWay: "hit",   dmg: 26,    size: 17, reload: 42,  spd: 2.75, range: 260, atkRange: 48,  exp: 42,     weight: 0.94, knockBack: 2.4, gems: 20,    blockChance: 3,  aiStyle: "pack_hunter" },
    "Alpha Wolf":             { hp: 850,     dmgWay: "hit",   dmg: 58,    size: 24, reload: 38,  spd: 2.95, range: 290, atkRange: 62,  exp: 130,    weight: 0.93, knockBack: 3.8, gems: 65,    blockChance: 6,  aiStyle: "pack_hunter" },
    "KingSlime Lv. 1":        { hp: 1000,    dmgWay: "hit",   dmg: 65,    size: 36, reload: 45,  spd: 10.5, range: 300, atkRange: 96,  exp: 190,    weight: 0.93, jumpCool: 90,  knockBack: 4.8, gems: 120,   blockChance: 3,  aiStyle: "slime" },

    // Tier 2: Desert, Camps & Desert Dungeon (1,000 – 50,000 HP, aggro 270–520)
    "Goblin":                 { hp: 1400,    dmgWay: "hit",   dmg: 95,    size: 20, reload: 42,  spd: 2.1,  range: 280, atkRange: 84,  exp: 150,    weight: 0.96, knockBack: 3.0, gems: 55,    blockChance: 8,  aiStyle: "strafe_melee", weapon: "Iron Sword" },
    "Goblin Archer":          { hp: 1200,    dmgWay: "shoot", dmg: "goblin arrow", size: 19, reload: 92, spd: 1.9, range: 340, atkRange: 300, exp: 165, weight: 0.95, knockBack: 2.4, gems: 62, blockChance: 5, accuracy: 0.08, aiStyle: "archer" },
    "Goblin Shaman":          { hp: 1600,    dmgWay: "shoot", dmg: "shaman bolt",  size: 20, reload: 98, spd: 1.65, range: 340, atkRange: 320, exp: 195, weight: 0.95, knockBack: 2.4, gems: 78, blockChance: 6, accuracy: 0.06, aiStyle: "healer_caster", healAmt: 420, healCool: 260 },
    "Raider":                 { hp: 2800,    dmgWay: "hit",   dmg: 165,   size: 22, reload: 44,  spd: 2.35, range: 300, atkRange: 96,  exp: 260,    weight: 0.95, knockBack: 4.0, gems: 110,   blockChance: 12, aiStyle: "strafe_melee", weapon: "Steel Greatsword" },
    "Orc":                    { hp: 4500,    dmgWay: "hit",   dmg: 235,   size: 25, reload: 50,  spd: 2.35, range: 300, atkRange: 102, exp: 360,    weight: 0.96, knockBack: 4.5, gems: 155,   blockChance: 12, aiStyle: "strafe_melee", weapon: "Penatrator" },
    "Rock Person Lv. 1":      { hp: 8000,    dmgWay: "hit",   dmg: 340,   size: 30, reload: 65,  spd: 1.7,  range: 310, atkRange: 88,  exp: 520,    weight: 0.92, knockBack: 5.2, gems: 220,   blockChance: 15, aiStyle: "golem" },
    "GoblinBoss":             { hp: 18000,   dmgWay: "hit",   dmg: 540,   size: 38, reload: 55,  spd: 2.5,  range: 360, atkRange: 112, exp: 1400,   weight: 0.94, knockBack: 6.0, gems: 650,   blockChance: 18, aiStyle: "strafe_melee", weapon: "Dagmor" },
    "Rock Giant Lv. 1":       { hp: 28000,   dmgWay: "hit",   dmg: 760,   size: 54, reload: 85,  spd: 1.9,  range: 360, atkRange: 125, exp: 2100,   weight: 0.90, knockBack: 7.2, gems: 950,   blockChance: 22, aiStyle: "golem" },
    "Dungeon Goblin":         { hp: 6500,    dmgWay: "hit",   dmg: 320,   size: 20, reload: 42,  spd: 1.95, range: 360, atkRange: 84,  exp: 450,    weight: 0.96, knockBack: 3.4, gems: 160,   blockChance: 10, aiStyle: "strafe_melee", weapon: "Iron Sword" },
    "Dungeon Goblin Archer":  { hp: 5800,    dmgWay: "shoot", dmg: "goblin arrow", size: 19, reload: 88, spd: 1.9, range: 420, atkRange: 300, exp: 460, weight: 0.95, knockBack: 2.6, gems: 170, blockChance: 6, accuracy: 0.07, aiStyle: "archer" },
    "Dungeon Goblin Shaman":  { hp: 7200,    dmgWay: "shoot", dmg: "shaman bolt",  size: 20, reload: 94, spd: 1.65, range: 420, atkRange: 320, exp: 520, weight: 0.95, knockBack: 2.6, gems: 200, blockChance: 7, accuracy: 0.06, aiStyle: "healer_caster", healAmt: 1800, healCool: 260 },
    "Dungeon Raider":         { hp: 11500,   dmgWay: "hit",   dmg: 440,   size: 22, reload: 44,  spd: 2.35, range: 380, atkRange: 96,  exp: 680,    weight: 0.95, knockBack: 4.2, gems: 240,   blockChance: 12, aiStyle: "strafe_melee", weapon: "Steel Greatsword" },
    "Dungeon Orc":            { hp: 15000,   dmgWay: "hit",   dmg: 520,   size: 25, reload: 50,  spd: 2.35, range: 380, atkRange: 102, exp: 820,    weight: 0.96, knockBack: 4.8, gems: 290,   blockChance: 13, aiStyle: "strafe_melee", weapon: "Penatrator" },
    "Dungeon Goblin Boss":    { hp: 48000,   dmgWay: "hit",   dmg: 880,   size: 46, reload: 52,  spd: 2.2,  range: 520, atkRange: 105, exp: 4500,   weight: 0.94, knockBack: 6.5, gems: 2200,  blockChance: 20, aiStyle: "boss" },

    // Tier 3: Snow & Snow Cavern (50,000 – 200,000 HP, aggro 300–600)
    "ghost":                  { hp: 52000,   dmgWay: "hit",   dmg: 1100,  size: 24, reload: 32,  spd: 2.9,  range: 320, atkRange: 56,  exp: 1800,   weight: 0.96, knockBack: 3.0, gems: 650,   blockChance: 8,  aiStyle: "pack_hunter" },
    "Frost Wolf":             { hp: 56000,   dmgWay: "hit",   dmg: 1250,  size: 22, reload: 38,  spd: 3.1,  range: 320, atkRange: 58,  exp: 2000,   weight: 0.93, knockBack: 4.0, gems: 720,   blockChance: 6,  aiStyle: "pack_hunter" },
    "Snowman":                { hp: 62000,   dmgWay: "shoot", dmg: "snowball",  size: 22, reload: 82, spd: 1.4, range: 380, atkRange: 280, exp: 2200, weight: 0.95, knockBack: 4.0, gems: 800, blockChance: 5, accuracy: 0.09, aiStyle: "archer" },
    "Frost Mage":             { hp: 70000,   dmgWay: "shoot", dmg: "frost bolt", size: 23, reload: 94, spd: 1.7, range: 380, atkRange: 340, exp: 2600, weight: 0.94, knockBack: 3.6, gems: 960, blockChance: 8, accuracy: 0.06, aiStyle: "healer_caster", healAmt: 16000, healCool: 260 },
    "Yeti":                   { hp: 95000,   dmgWay: "hit",   dmg: 1850,  size: 32, reload: 65,  spd: 1.8,  range: 330, atkRange: 78,  exp: 3200,   weight: 0.94, knockBack: 5.0, gems: 1150,  blockChance: 12, aiStyle: "yeti_smash" },
    "Dungeon Snowman":        { hp: 78000,   dmgWay: "shoot", dmg: "snowball2", size: 24, reload: 74, spd: 1.4, range: 480, atkRange: 280, exp: 2800, weight: 0.95, knockBack: 4.4, gems: 1050, blockChance: 8, accuracy: 0.08, aiStyle: "archer" },
    "Dungeon Yeti":           { hp: 115000,  dmgWay: "hit",   dmg: 2100,  size: 36, reload: 62,  spd: 1.9,  range: 460, atkRange: 84,  exp: 3800,   weight: 0.94, knockBack: 5.5, gems: 1400,  blockChance: 14, aiStyle: "yeti_smash" },
    "Dungeon Yeti Boss":      { hp: 195000,  dmgWay: "hit",   dmg: 3200,  size: 62, reload: 65,  spd: 2.2,  range: 600, atkRange: 135, exp: 14000,  weight: 0.90, knockBack: 7.5, gems: 6500,  blockChance: 20, aiStyle: "boss" },

    // Tier 4: Elf Forest & Heart of the Tree (200,000 – 800,000 HP, aggro 310–600)
    "Forest Beetle":          { hp: 210000,  dmgWay: "hit",   dmg: 3600,  size: 19, reload: 34,  spd: 2.9,  range: 310, atkRange: 52,  exp: 5200,   weight: 0.94, knockBack: 3.4, gems: 1800,  blockChance: 6,  aiStyle: "pack_hunter" },
    "Treant":                 { hp: 340000,  dmgWay: "hit",   dmg: 5200,  size: 38, reload: 72,  spd: 1.65, range: 320, atkRange: 96,  exp: 7800,   weight: 0.90, knockBack: 6.2, gems: 2700,  blockChance: 16, aiStyle: "golem" },
    "Forest Druid":           { hp: 260000,  dmgWay: "shoot", dmg: "spirit orb", size: 24, reload: 90, spd: 1.9, range: 380, atkRange: 350, exp: 6800, weight: 0.93, knockBack: 4.2, gems: 2400, blockChance: 8, accuracy: 0.05, aiStyle: "healer_caster", healAmt: 65000, healCool: 250 },
    "Elf":                    { hp: 240000,  dmgWay: "shoot", dmg: "elf arrow", size: 24, reload: 84, spd: 2.0, range: 390, atkRange: 340, exp: 6200, weight: 0.93, knockBack: 4.5, gems: 2200, blockChance: 6, accuracy: 0.05, aiStyle: "archer" },
    "Elf Warrior":            { hp: 320000,  dmgWay: "hit",   dmg: 5000,  size: 26, reload: 48,  spd: 2.3,  range: 350, atkRange: 108, exp: 7600,   weight: 0.93, knockBack: 5.2, gems: 2600,  blockChance: 14, aiStyle: "strafe_melee", weapon: "Mythril Katana" },
    "Elf Mystic":             { hp: 280000,  dmgWay: "shoot", dmg: "spirit orb", size: 24, reload: 88, spd: 1.95, range: 390, atkRange: 360, exp: 7000, weight: 0.93, knockBack: 4.5, gems: 2500, blockChance: 9, accuracy: 0.05, aiStyle: "healer_caster", healAmt: 72000, healCool: 250 },
    "Dungeon Elf":            { hp: 290000,  dmgWay: "shoot", dmg: "elf arrow", size: 26, reload: 84, spd: 1.9, range: 480, atkRange: 340, exp: 7200, weight: 0.93, knockBack: 4.8, gems: 2500, blockChance: 8, accuracy: 0.05, aiStyle: "archer" },
    "Dungeon Elf Warrior":    { hp: 390000,  dmgWay: "hit",   dmg: 5800,  size: 28, reload: 48,  spd: 2.3,  range: 460, atkRange: 112, exp: 9000,   weight: 0.93, knockBack: 5.6, gems: 3100,  blockChance: 15, aiStyle: "strafe_melee", weapon: "Mythril Katana" },
    "Dungeon Elf Boss":       { hp: 750000,  dmgWay: "hit",   dmg: 8800,  size: 60, reload: 58,  spd: 2.3,  range: 600, atkRange: 140, exp: 42000,  weight: 0.86, knockBack: 7.8, gems: 18000, blockChance: 22, aiStyle: "boss" },

    // Tier 5: Molten Lands & Volcanic Caldera (800,000 – 3,000,000 HP, aggro 340–650)
    "Molten Monster":         { hp: 950000,  dmgWay: "hit",   dmg: 13500, size: 38, reload: 64,  spd: 2.4,  range: 360, atkRange: 104, exp: 20000,  weight: 0.88, knockBack: 5.5, gems: 7200,  blockChance: 22, aiStyle: "yeti_smash" },
    "Dungeon Molten Monster": { hp: 1250000, dmgWay: "hit",   dmg: 16500, size: 40, reload: 62,  spd: 2.4,  range: 460, atkRange: 112, exp: 26000,  weight: 0.88, knockBack: 6.0, gems: 9500,  blockChance: 24, aiStyle: "yeti_smash" },
    "Dungeon Molten Boss":    { hp: 2800000, dmgWay: "hit",   dmg: 26000, size: 64, reload: 68,  spd: 2.4,  range: 650, atkRange: 148, exp: 120000, weight: 0.86, knockBack: 8.5, gems: 52000, blockChance: 26, aiStyle: "boss" },
    "Soldier":                { hp: 800,     dmgWay: "shoot", dmg: "arrow",     size: 22, reload: 70,  spd: 2.0, range: 320, atkRange: 260, exp: 0, weight: 0.95, knockBack: 2.8, gems: 0, blockChance: 15, aiStyle: "archer" }
};

var npcHealRings = [];
var npcLifestealOrbs = [];

function spawnNpcHealRing(x, y, radius) {
    npcHealRings.push({ x: x, y: y, radius: radius || 340, life: 30, maxLife: 30 });
}

function spawnLifestealOrbs(fromX, fromY, count) {
    var n = Math.max(1, Math.min(5, count || 2));
    for (var i = 0; i < n; i++) {
        if (npcLifestealOrbs.length > 48) npcLifestealOrbs.shift();
        var ang = Math.random() * Math.PI * 2;
        var spd = 2.6 + Math.random() * 2.2;
        npcLifestealOrbs.push({
            x: fromX,
            y: fromY,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            life: 44,
            maxLife: 44,
            size: 5 + Math.random() * 2.5
        });
    }
}

function drawNpcHealRings() {
    for (var i = npcHealRings.length - 1; i >= 0; i--) {
        var r = npcHealRings[i];
        var prog = 1 - r.life / r.maxLife;
        var a = (r.life / r.maxLife) * 0.7;
        strokeWeight(4);
        stroke(72, 235, 138, a);
        eEllipse(r.x - cam.x, r.y - cam.y, r.radius * (0.25 + prog * 0.75), r.radius * (0.25 + prog * 0.75), 0);
        fill(72, 235, 138, a * 0.14);
        ellipse(r.x - cam.x, r.y - cam.y, r.radius * (0.25 + prog * 0.75), r.radius * (0.25 + prog * 0.75), 0);
        r.life -= 1;
        if (r.life <= 0) npcHealRings.splice(i, 1);
    }

    // Lifesteal crimson orbs arcing cleanly from struck enemy into the player!
    var hasP = typeof player !== "undefined" && player;
    for (var oi = npcLifestealOrbs.length - 1; oi >= 0; oi--) {
        var orb = npcLifestealOrbs[oi];
        orb.life -= 1;
        if (hasP) {
            var dx = player.x - orb.x;
            var dy = player.y - orb.y;
            var d = Math.hypot(dx, dy);
            if (d < (player.size || 20) + 6) {
                npcLifestealOrbs.splice(oi, 1);
                continue;
            }
            var pull = 0.75 + (1 - orb.life / orb.maxLife) * 2.4;
            if (d > 0.001) {
                orb.vx = orb.vx * 0.84 + (dx / d) * pull * 2.6;
                orb.vy = orb.vy * 0.84 + (dy / d) * pull * 2.6;
            }
        }
        orb.x += orb.vx;
        orb.y += orb.vy;

        var sx = orb.x - cam.x;
        var sy = orb.y - cam.y;
        var oa = constrain(orb.life / 14, 0, 1);
        fill(235, 38, 68, 0.25 * oa);
        ellipse(sx, sy, orb.size * 1.9, orb.size * 1.9, 0);
        fill(0, 0, 0, 0.9 * oa);
        ellipse(sx, sy, orb.size + 2, orb.size + 2, 0);
        fill(235, 42, 72, oa);
        ellipse(sx, sy, orb.size, orb.size, 0);
        fill(255, 195, 205, 0.9 * oa);
        ellipse(sx - 1.2, sy - 1.2, orb.size * 0.42, orb.size * 0.42, 0);

        if (orb.life <= 0) npcLifestealOrbs.splice(oi, 1);
    }
}

function _npcHasManaShield(p) {
    if (!p) return false;
    if (typeof hasPlayerArtifactPassive === "function") {
        try { if (hasPlayerArtifactPassive(p, "mana_shield")) return true; } catch (e) {}
    }
    if (typeof getPlayerArtifactBonuses === "function") {
        try {
            var ab = getPlayerArtifactBonuses(p);
            if (ab && (ab.manaShield || ab.passive === "mana_shield" || (ab.passives && ab.passives.mana_shield))) return true;
        } catch (e) {}
    }
    var pools = [];
    if (Array.isArray(p.artifactSlots)) pools = pools.concat(p.artifactSlots);
    else if (p.artifactSlots && typeof p.artifactSlots === "object") {
        for (var ak in p.artifactSlots) pools.push(p.artifactSlots[ak]);
    }
    if (Array.isArray(p.artifacts)) pools = pools.concat(p.artifacts);
    else if (p.artifacts && typeof p.artifacts === "object") {
        for (var ak2 in p.artifacts) pools.push(p.artifacts[ak2]);
    }
    if (p.equippedArtifact) pools.push(p.equippedArtifact);
    if (p.armorSlots && p.armorSlots.artifact) pools.push(p.armorSlots.artifact);
    for (var i = 0; i < pools.length; i++) {
        var slot = pools[i];
        if (!slot) continue;
        if (typeof slot === "object" && slot.passive === "mana_shield") return true;
        var id = typeof slot === "string" ? slot : slot.id;
        if (!id) continue;
        if (id === "Mana Shield Ring") return true;
        if (typeof ARTIFACT_STATS !== "undefined" && ARTIFACT_STATS && ARTIFACT_STATS[id] && ARTIFACT_STATS[id].passive === "mana_shield") return true;
        if (typeof ARTIFACT_DEFS !== "undefined" && ARTIFACT_DEFS && ARTIFACT_DEFS[id] && ARTIFACT_DEFS[id].passive === "mana_shield") return true;
    }
    return false;
}

function drawNpcBow(sx, sy, s, aimA, charge, bowCol, arrowCol, handCol) {
    var pull = constrain(charge || 0, 0, 1);
    var bx = sx + cos(aimA) * s * 0.85;
    var by = sy + sin(aimA) * s * 0.85;
    var bowR = s * 0.92;
    var topX = bx + cos(aimA - 1.15) * bowR;
    var topY = by + sin(aimA - 1.15) * bowR;
    var botX = bx + cos(aimA + 1.15) * bowR;
    var botY = by + sin(aimA + 1.15) * bowR;
    var midX = bx + cos(aimA) * (bowR * 0.38 - pull * s * 0.72);
    var midY = by + sin(aimA) * (bowR * 0.38 - pull * s * 0.72);

    strokeWeight(2);
    stroke(230, 225, 210);
    line(topX, topY, midX, midY);
    line(botX, botY, midX, midY);

    strokeWeight(7);
    stroke(0, 0, 0);
    eArc(bx, by, bowR, bowR, aimA - 1.15, aimA + 1.15);
    strokeWeight(4);
    stroke(bowCol[0], bowCol[1], bowCol[2]);
    eArc(bx, by, bowR, bowR, aimA - 1.15, aimA + 1.15);

    if (pull > 0.05) {
        var tipX = midX + cos(aimA) * (s * 1.45);
        var tipY = midY + sin(aimA) * (s * 1.45);
        strokeWeight(5);
        stroke(0, 0, 0);
        line(midX, midY, tipX, tipY);
        strokeWeight(2.5);
        stroke(arrowCol[0], arrowCol[1], arrowCol[2]);
        line(midX, midY, tipX, tipY);
    }

    if (handCol) {
        drawOutlinedCircle(bx + cos(aimA) * bowR * 0.95, by + sin(aimA) * bowR * 0.95, Math.max(4.2, s * 0.24), handCol, 1, 2);
        if (pull > 0.08) {
            drawOutlinedCircle(midX, midY, Math.max(4, s * 0.22), handCol, 1, 2);
        }
    }
}

function drawNpcStaff(sx, sy, s, aimA, charge, orbCol, handCol) {
    var glow = constrain(charge || 0, 0, 1);
    var h1x = sx + cos(aimA + 0.55) * s * 1.15;
    var h1y = sy + sin(aimA + 0.55) * s * 1.15;
    var tipX = h1x + cos(aimA) * s * 1.55;
    var tipY = h1y + sin(aimA) * s * 1.55;
    drawOutlinedLine(h1x - cos(aimA) * s * 0.5, h1y - sin(aimA) * s * 0.5, tipX, tipY, 5, [118, 76, 40]);
    if (handCol) {
        drawOutlinedCircle(h1x, h1y, Math.max(4.5, s * 0.26), handCol, 1, 2.2);
    }
    if (glow > 0.08) {
        fill(orbCol[0], orbCol[1], orbCol[2], 0.25 + glow * 0.45);
        ellipse(tipX, tipY, s * (0.45 + glow * 0.48), s * (0.45 + glow * 0.48), 0);
    }
    drawOutlinedCircle(tipX, tipY, s * (0.28 + glow * 0.14), orbCol, 1, 2.5);
}

// Passes handCol to drawPlayerWeapon AND guarantees species-accurate hands (green for Goblins, etc.)
function drawNpcHeldWeapon(worldX, worldY, aimA, weaponId, swingOff, handCol) {
    var wepAng = aimA + (swingOff || 0);
    if (typeof drawPlayerWeapon === "function" && weaponId) {
        drawPlayerWeapon(worldX, worldY, wepAng, weaponId, true, 1, handCol);
    }
    // Overdraw grip hand(s) with crisp black border in handCol so Goblin/Orc/Elf hands are NEVER peach!
    if (handCol && weaponId) {
        var sx = worldX - cam.x;
        var sy = worldY - cam.y;
        var gripDists = [35];
        if (weaponId === "Iron Sword") gripDists = [30];
        else if (weaponId === "Long Sword") gripDists = [35, 40];
        else if (weaponId === "Penatrator" || weaponId === "Dagmor" || weaponId === "Dragon Slayer") gripDists = [40, 45];
        for (var i = 0; i < gripDists.length; i++) {
            var gd = gripDists[i];
            var hx = sx + cos(wepAng) * gd;
            var hy = sy + sin(wepAng) * gd;
            drawOutlinedCircle(hx, hy, 9.5, handCol, 1, 2.2);
        }
    }
}

// Rotated snug hood wrapping the BACK & CROWN relative to facing angle `ang` — eyes NEVER draw on top when facing north!
function drawRotatedHood(sx, sy, s, ang, hoodCol, trimCol) {
    if (typeof ctx === "undefined" || !ctx || typeof ctx.save !== "function") return;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(ang);
    // Back/crown hood shell covers rear arc (PI*0.44 .. PI*1.56), leaving front face (+X) completely clear for eyes!
    fill(0, 0, 0);
    ctx.beginPath();
    ctx.arc(0, 0, s + 3.2, Math.PI * 0.40, Math.PI * 1.60);
    ctx.lineTo(-s * 0.18, 0);
    ctx.closePath();
    ctx.fill();

    fill(hoodCol[0], hoodCol[1], hoodCol[2]);
    ctx.beginPath();
    ctx.arc(0, 0, s + 0.6, Math.PI * 0.43, Math.PI * 1.57);
    ctx.lineTo(-s * 0.12, 0);
    ctx.closePath();
    ctx.fill();

    // Pointed rear hood tail trailing slightly behind (-X)
    fill(0, 0, 0);
    ctx.beginPath();
    ctx.moveTo(-s * 0.62, -s * 0.62);
    ctx.lineTo(-s * 1.38, 0);
    ctx.lineTo(-s * 0.62, s * 0.62);
    ctx.closePath();
    ctx.fill();
    fill(hoodCol[0], hoodCol[1], hoodCol[2]);
    ctx.beginPath();
    ctx.moveTo(-s * 0.68, -s * 0.46);
    ctx.lineTo(-s * 1.22, 0);
    ctx.lineTo(-s * 0.68, s * 0.46);
    ctx.closePath();
    ctx.fill();

    if (trimCol) {
        strokeWeight(3);
        stroke(trimCol[0], trimCol[1], trimCol[2]);
        ctx.beginPath();
        ctx.arc(0, 0, s * 0.92, Math.PI * 0.46, Math.PI * 1.54);
        ctx.stroke();
    }
    ctx.restore();
}

// Snug desert Raider bandana rotated cleanly relative to `ang` with fluttering rear knot tails!
function drawRotatedBandana(sx, sy, s, ang, bandCol, flutter) {
    if (typeof ctx === "undefined" || !ctx || typeof ctx.save !== "function") return;
    var fl = flutter || 0;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(ang);

    // Fluttering knotted bandana tails behind head (-X)
    strokeWeight(7);
    stroke(0, 0, 0);
    line(-s * 0.85, -3, -s * 1.48, -7 + fl);
    line(-s * 0.85, 3, -s * 1.42, 8 - fl * 0.8);
    strokeWeight(3.6);
    stroke(bandCol[0], bandCol[1], bandCol[2]);
    line(-s * 0.85, -3, -s * 1.48, -7 + fl);
    line(-s * 0.85, 3, -s * 1.42, 8 - fl * 0.8);

    // Snug curved cloth wrap hugging crown & temples behind the eyes
    fill(0, 0, 0);
    ctx.beginPath();
    ctx.arc(0, 0, s + 2.8, Math.PI * 0.42, Math.PI * 1.58);
    ctx.lineTo(s * 0.14, 0);
    ctx.closePath();
    ctx.fill();

    fill(bandCol[0], bandCol[1], bandCol[2]);
    ctx.beginPath();
    ctx.arc(0, 0, s + 0.4, Math.PI * 0.46, Math.PI * 1.54);
    ctx.lineTo(s * 0.22, 0);
    ctx.closePath();
    ctx.fill();

    // Knot dot at back of skull
    fill(0, 0, 0);
    ctx.beginPath();
    ctx.arc(-s * 0.92, 0, 5.2, 0, Math.PI * 2);
    ctx.fill();
    fill(Math.max(0, bandCol[0] - 28), Math.max(0, bandCol[1] - 10), Math.max(0, bandCol[2] - 10));
    ctx.beginPath();
    ctx.arc(-s * 0.92, 0, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
}

function drawGoblinEars(sx, sy, s, ang, earCol) {
    if (typeof ctx === "undefined" || !ctx || typeof ctx.save !== "function") return;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(ang);
    fill(0, 0, 0);
    ctx.beginPath();
    ctx.moveTo(-s * 0.15, -s * 0.72);
    ctx.lineTo(-s * 0.48, -s * 1.42);
    ctx.lineTo(s * 0.24, -s * 0.86);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-s * 0.15, s * 0.72);
    ctx.lineTo(-s * 0.48, s * 1.42);
    ctx.lineTo(s * 0.24, s * 0.86);
    ctx.closePath();
    ctx.fill();

    fill(earCol[0], earCol[1], earCol[2]);
    ctx.beginPath();
    ctx.moveTo(-s * 0.12, -s * 0.78);
    ctx.lineTo(-s * 0.40, -s * 1.26);
    ctx.lineTo(s * 0.16, -s * 0.86);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-s * 0.12, s * 0.78);
    ctx.lineTo(-s * 0.40, s * 1.26);
    ctx.lineTo(s * 0.16, s * 0.86);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
}

function npc(x, y, type, team) {
    this.x = x;
    this.y = y;
    this.spawnX = x;
    this.spawnY = y;
    this.type = type;
    this.team = team;
    this.lastAttack = 0;
    this.aX = 0;
    this.aY = 0;
    this.rChange = random(-0.6, 0.6);
    this.effects = [];
    this.closest = [this.x + 0.43, this.y + 0.56, 0];

    var def = NPC_BALANCED_DEFS[this.type] || NPC_BALANCED_DEFS["Slime Lv. 1"];
    this.hp = def.hp;
    this.maxHp = def.hp;
    this.dmgWay = def.dmgWay;
    this.dmg = def.dmg;
    this.size = def.size;
    this.reload = def.reload;
    this.spd = def.spd;
    this.range = def.range;
    this.atkRange = def.atkRange;
    this.exp = def.exp;
    this.weight = def.weight;
    this.knockBack = def.knockBack;
    this.gems = def.gems;
    this.blockChance = def.blockChance;
    this.accruacy = def.accuracy || 0.05;
    if (def.jumpCool) this.jumpCool = def.jumpCool;

    this.player = typeof player !== "undefined" ? player : null;
    this.playerHit = 0;
    this.r = 0;
    this.id = null;
    this.netTargetX = x;
    this.netTargetY = y;
    this.netTargetR = 0;
    this.netVx = 0;
    this.netVy = 0;
    this.errX = 0;
    this.errY = 0;
    this.aiStyle = def.aiStyle || "bruiser";
    this.weapon = def.weapon || null;
    this.healAmt = def.healAmt || 0;
    this.healCoolMax = def.healCool || 250;
    this.healCool = Math.floor(Math.random() * 80);
    this.strafeDir = Math.random() < 0.5 ? -1 : 1;
    this.strafeTimer = 110 + Math.random() * 140;
    this.flankSide = Math.random() < 0.5 ? -1 : 1;
    this.flankAngle = this.flankSide * (0.48 + Math.random() * 0.35);
    this.pounceCool = 70 + Math.random() * 60;

    // Weapon rests naturally at enemy's side until swinging!
    this.swingSide = Math.random() < 0.5 ? -1 : 1;
    this.swingOff = this.swingSide * 1.15;
    this.swingTimer = 0;
    this.swingDidHit = false;
    this.bowCharge = 0;
    this.netSwingOff = 0;
    this.netBowCharge = 0;

    // Smart Leashing & Anti-Cheese state
    this.baseLeashRadius = (this.type.indexOf("Dungeon ") === 0) ? 1600 : 560;
    this.leashRadius = this.baseLeashRadius;
    this.returningHome = false;
    this.provokedUntil = 0;

    // Golem Ground Slam / Jump Slam + Yeti/Molten Overhead Smash animations
    this.golemState = "idle";
    this.golemTimer = 0;
    this.golemDur = 0;
    this.jumpZ = 0;
    this.jumpStartX = x;
    this.jumpStartY = y;
    this.jumpTargetX = x;
    this.jumpTargetY = y;
    this.slamRadius = this.size * 2.5 + 62;
    this.jumpSlamCool = 90 + Math.random() * 80;
    this.slamImpactAnim = 0;

    this.walkPhase = Math.random() * 10;
    this.slamAnim = 0;
    this.slamAnimDur = 44;
    this.slamDidHit = false;

    // Boss action lock (stand still while telegraphing!), Marker, VFX
    this.actionLockUntil = 0;
    this.markedUntil = 0;
    this.hitFlash = 0;
    this.critFlash = 0;
    this.bossCastAnim = 0;
    this.animSeed = Math.random() * 100;
    this.meleeInvulnUntil = 0;
    this._lastLocalHitAt = 0;
    this._pendingHitSeq = 0;
}

// Anti-cheese hook called when struck from range (bow/wand/spell)
npc.prototype.onRangedHit = function(attackerX, attackerY) {
    var d = dist(this.x, this.y, attackerX, attackerY);
    if (d > 200) {
        this.leashRadius = Math.min(1400, (this.leashRadius || this.baseLeashRadius || 560) + 180);
    }
    this.returningHome = false;
    this.provokedUntil = Date.now() + 7000;
};

// Standardized clean geometric helpers matching Adventure Game 1.0's crisp 3px black border style
function drawNpcShadow(sx, sy, rad) {
    fill(0, 0, 0, 0.22);
    ellipse(sx, sy + rad * 0.72, rad * 1.05, rad * 0.42, 0);
}

function drawOutlinedCircle(cx, cy, rad, col, alpha, border) {
    var a = alpha !== undefined ? alpha : 1;
    var b = border !== undefined ? border : 3;
    fill(0, 0, 0, a);
    ellipse(cx, cy, rad + b, rad + b, 0);
    fill(col[0], col[1], col[2], a);
    ellipse(cx, cy, rad, rad, 0);
}

function drawOutlinedLine(x1, y1, x2, y2, w, col) {
    strokeWeight(w + 5);
    stroke(0, 0, 0);
    line(x1, y1, x2, y2);
    strokeWeight(w);
    stroke(col[0], col[1], col[2]);
    line(x1, y1, x2, y2);
}

function drawHumanoidEyes(sx, sy, s, ang, eyeCol) {
    var ex1 = sx + cos(ang - 0.42) * s * 0.56;
    var ey1 = sy + sin(ang - 0.42) * s * 0.56;
    var ex2 = sx + cos(ang + 0.42) * s * 0.56;
    var ey2 = sy + sin(ang + 0.42) * s * 0.56;
    var er = Math.max(2.6, s * 0.17);
    fill(0, 0, 0);
    ellipse(ex1, ey1, er + 1.5, er + 1.5, 0);
    ellipse(ex2, ey2, er + 1.5, er + 1.5, 0);
    fill(eyeCol[0], eyeCol[1], eyeCol[2]);
    ellipse(ex1, ey1, er, er, 0);
    ellipse(ex2, ey2, er, er, 0);
}

function drawBossHealthBar(name, hp, maxHp, barCol) {
    var pct = constrain(hp / Math.max(1, maxHp), 0, 1);
    var enraged = pct < 0.5;
    var bw = Math.min(680, canvas.width - 280);
    var bx = Math.round((canvas.width - bw) / 2);
    var by = 14;

    fill(0, 0, 0, 0.72);
    rect(bx - 10, by - 4, bw + 20, 48);
    fill(enraged ? 255 : 245, enraged ? 130 : 245, enraged ? 110 : 245);
    textAlign("center");
    text(name + (enraged ? " [ENRAGED]" : ""), canvas.width / 2, by + 16, 17);

    fill(0, 0, 0);
    rect(bx - 2, by + 23, bw + 4, 15);
    fill(75, 22, 22);
    rect(bx, by + 25, bw, 11);
    var c = enraged ? [235, 55, 35] : barCol;
    fill(c[0], c[1], c[2]);
    rect(bx, by + 25, pct * bw, 11);
}

function drawGolemTelegraph(tx, ty, radius, prog) {
    var gx = tx - cam.x;
    var gy = ty - cam.y;
    var p = constrain(prog, 0, 1);
    fill(235, 36, 36, 0.14);
    ellipse(gx, gy, radius, radius, 0);
    fill(255, 55, 40, 0.24 + p * 0.24);
    ellipse(gx, gy, radius * p, radius * p, 0);
    strokeWeight(3);
    stroke(255, p > 0.85 ? 190 : 52, p > 0.85 ? 145 : 52, 0.92);
    eEllipse(gx, gy, radius, radius, 0);
}

npc.prototype.draw = function() {
    var nowMs = Date.now();
    if (!this.player && typeof player !== "undefined") this.player = player;
    if ((typeof window === "undefined" || !window.mp || !window.mp.isOnline()) && this.player && !this.returningHome && this.golemState === "idle") {
        // Keep angle smoothly pointed at target when engaged
        if (this.playerHit > 0 || dist(this.x, this.y, this.player.x, this.player.y) < this.range + 120) {
            this.r = atan2(this.player.y - this.y, this.player.x - this.x);
        }
    }

    var sx = this.x - cam.x;
    var sy = this.y - cam.y;
    var s = this.size;
    var t = nowMs * 0.005 + (this.animSeed || 0);
    var bob = Math.sin(t) * 2.2;
    var ang = this.r;
    var vel = Math.hypot(this.aX || 0, this.aY || 0);
    var castPulse = this.bossCastAnim > 0 ? Math.sin(nowMs * 0.025) * 0.5 + 0.5 : 0;
    var liftY = this.jumpZ || 0;

    // Ground telegraphs & impact shockwave ring for Golem Ground Slam / Jump Slam (drawn UNDER enemy!)
    if (this.aiStyle === "golem") {
        if (this.golemState === "ground_slam" && this.golemDur > 0) {
            var gProg = 1 - Math.max(0, this.golemTimer) / this.golemDur;
            drawGolemTelegraph(this.x, this.y, this.slamRadius, gProg);
        } else if (this.golemState === "jump_slam" && this.golemDur > 0) {
            var jProg = 1 - Math.max(0, this.golemTimer) / this.golemDur;
            drawGolemTelegraph(this.jumpTargetX, this.jumpTargetY, this.slamRadius, jProg);
        }
        if (this.slamImpactAnim > 0) {
            var ip = 1 - this.slamImpactAnim / 22;
            var ia = constrain(this.slamImpactAnim / 22, 0, 1);
            var ir = this.slamRadius * (0.45 + ip * 0.65);
            strokeWeight(5);
            stroke(this.type === "Treant" ? 88 : 225, this.type === "Treant" ? 215 : 210, this.type === "Treant" ? 112 : 185, ia * 0.85);
            eEllipse(sx, sy, ir, ir, 0);
        }
    }

    // Yeti / Molten overhead smash ground warning arc
    if (this.aiStyle === "yeti_smash" && this.slamAnim > 0) {
        var smProg = 1 - this.slamAnim / Math.max(1, this.slamAnimDur);
        if (smProg < 0.6) {
            var smP = smProg / 0.6;
            var hitCx = this.x + cos(ang) * (s * 0.85);
            var hitCy = this.y + sin(ang) * (s * 0.85);
            drawGolemTelegraph(hitCx, hitCy, this.atkRange * 0.72, smP);
        }
    }

    // ---------------------------------------------------------
    // 1. SLIMES
    // ---------------------------------------------------------
    if (this.type.indexOf("Slime") !== -1) {
        var stretch = constrain(vel * 0.032, 0, 0.28);
        var rx = s * (1 + stretch * 0.5 - Math.sin(t * 1.4) * 0.05);
        var ry = s * 1.48 * (1 - stretch * 0.35 + Math.sin(t * 1.4) * 0.06);
        var bodyCol = [225, 52, 52];
        if (this.team === "ally") bodyCol = [48, 118, 240];
        else if (this.type === "Slime Lv. 2") bodyCol = [232, 84, 42];
        else if (this.type === "Slime Lv. 3") bodyCol = [240, 124, 30];
        else if (this.type === "Slime Lv. 4") bodyCol = [165, 56, 220];
        else if (this.type === "Slime Lv. 5") bodyCol = [32, 200, 165];
        else if (this.type === "KingSlime Lv. 1") bodyCol = [215, 38, 62];

        drawNpcShadow(sx, sy + 2, s);
        fill(0, 0, 0);
        arc(sx, sy + s * 0.45 + 2, rx + 3, ry + 5, -Math.PI, 0);
        fill(bodyCol[0], bodyCol[1], bodyCol[2], 0.85);
        arc(sx, sy + s * 0.45, rx, ry, -Math.PI, 0);
        var lookX = cos(this.r) * s * 0.22;
        fill(0, 0, 0);
        ellipse(sx + lookX - s * 0.28, sy - s * 0.1, Math.max(2.2, s * 0.14), Math.max(2.2, s * 0.14), 0);
        ellipse(sx + lookX + s * 0.28, sy - s * 0.1, Math.max(2.2, s * 0.14), Math.max(2.2, s * 0.14), 0);

        if (this.type === "KingSlime Lv. 1") {
            var cy = sy - ry * 0.92;
            fill(0, 0, 0);
            rect(sx - 18, cy - 10, 36, 14);
            fill(245, 200, 35);
            rect(sx - 15, cy - 7, 30, 8);
            triangle(sx - 15, cy - 7, sx - 15, cy - 18, sx - 5, cy - 7);
            triangle(sx - 6, cy - 7, sx, cy - 20, sx + 6, cy - 7);
            triangle(sx + 5, cy - 7, sx + 15, cy - 18, sx + 15, cy - 7);
        }
    }

    // ---------------------------------------------------------
    // 2. BOSS 1 — CHARLIE, WARLORD OF THE SANDS
    // ---------------------------------------------------------
    else if (this.type === "Dungeon Goblin Boss") {
        var enraged = this.hp < this.maxHp * 0.5;
        drawNpcShadow(sx, sy + 4, s * 1.15);
        if (this.bossCastAnim > 0) {
            strokeWeight(4);
            stroke(255, 65, 40, 0.4 + castPulse * 0.45);
            eEllipse(sx, sy, s + 16 + castPulse * 8, s + 16 + castPulse * 8, 0);
        }

        var backA = this.r + Math.PI;
        if (typeof drawRotatedBox === "function") {
            drawRotatedBox(sx + cos(backA) * s * 0.72, sy + sin(backA) * s * 0.72, s * 0.95, s * 1.15, this.r + Math.sin(t * 1.5) * 0.12, [158, 36, 32], 1, 3, 0);
        }

        // Giant notched Sand Cleaver held at side when idle, winds back high during attack!
        var cSwingOff = this.bossCastAnim > 0 ? (-1.05 - castPulse * 0.35) : (0.55 + Math.sin(t * 1.6) * 0.14);
        var wAng = this.r + 0.55 + cSwingOff;
        var handX = sx + cos(this.r + 0.85) * s * 1.25;
        var handY = sy + sin(this.r + 0.85) * s * 1.25 + bob * 0.5;
        var tipX = handX + cos(wAng) * s * 2.1;
        var tipY = handY + sin(wAng) * s * 2.1;
        drawOutlinedLine(handX, handY, tipX, tipY, 13, enraged ? [230, 120, 40] : [188, 178, 162]);
        if (typeof drawRotatedBox === "function") {
            drawRotatedBox(handX + cos(wAng) * s * 1.55, handY + sin(wAng) * s * 1.55, s * 0.85, s * 0.5, wAng, enraged ? [245, 145, 45] : [205, 195, 180], 1, 3, 0);
        }

        drawOutlinedCircle(handX, handY, s * 0.34, [62, 168, 42], 1, 3);
        drawOutlinedCircle(sx + cos(this.r - 0.85) * s * 1.22, sy + sin(this.r - 0.85) * s * 1.22 - bob * 0.5, s * 0.34, [62, 168, 42], 1, 3);
        drawGoblinEars(sx, sy + bob * 0.4, s, this.r, [58, 164, 38]);
        drawOutlinedCircle(sx, sy + bob * 0.4, s, [58, 164, 38], 1, 3);
        var perp = this.r + Math.PI / 2;
        if (typeof drawRotatedBox === "function") {
            drawRotatedBox(sx + cos(perp) * s * 0.78, sy + sin(perp) * s * 0.78 + bob * 0.4, s * 0.58, s * 0.48, this.r, [196, 132, 38], 1, 3, 0);
            drawRotatedBox(sx - cos(perp) * s * 0.78, sy - sin(perp) * s * 0.78 + bob * 0.4, s * 0.58, s * 0.48, this.r, [196, 132, 38], 1, 3, 0);
        }
        // Rotated warlord bronze helmet & horns behind eyes so eyes never overlap!
        drawRotatedHood(sx, sy + bob * 0.4, s * 0.94, this.r, [224, 172, 42], [168, 108, 24]);
        drawOutlinedLine(sx + cos(perp) * s * 0.58, sy + sin(perp) * s * 0.58 + bob * 0.4, sx + cos(perp) * s * 1.15 - cos(this.r) * s * 0.25, sy + sin(perp) * s * 1.15 - sin(this.r) * s * 0.25 + bob * 0.4, 6, [235, 225, 195]);
        drawOutlinedLine(sx - cos(perp) * s * 0.58, sy - sin(perp) * s * 0.58 + bob * 0.4, sx - cos(perp) * s * 1.15 - cos(this.r) * s * 0.25, sy - sin(perp) * s * 1.15 - sin(this.r) * s * 0.25 + bob * 0.4, 6, [235, 225, 195]);
        drawHumanoidEyes(sx, sy + bob * 0.4, s, this.r, enraged ? [255, 230, 50] : [235, 35, 35]);
    }

    // ---------------------------------------------------------
    // 3. BOSS 2 — TIMOTHY, FROST YETI KING
    // ---------------------------------------------------------
    else if (this.type === "Dungeon Yeti Boss") {
        var enraged = this.hp < this.maxHp * 0.5;
        drawNpcShadow(sx, sy + 6, s * 1.2);
        if (this.bossCastAnim > 0) {
            strokeWeight(4);
            stroke(110, 225, 255, 0.45 + castPulse * 0.45);
            eEllipse(sx, sy, s + 18 + castPulse * 10, s + 18 + castPulse * 10, 0);
        }

        var pound = this.bossCastAnim > 0 ? (-18 - castPulse * 14) : (Math.sin(t * 2.1) * 8);
        var perp = this.r + Math.PI / 2;
        var lfx = sx + cos(this.r) * s * 0.6 + cos(perp) * s * 1.25;
        var lfy = sy + sin(this.r) * s * 0.6 + sin(perp) * s * 1.25 + pound;
        var rfx = sx + cos(this.r) * s * 0.6 - cos(perp) * s * 1.25;
        var rfy = sy + sin(this.r) * s * 0.6 - sin(perp) * s * 1.25 - pound * 0.6;
        if (typeof drawRotatedBox === "function") {
            drawRotatedBox(lfx, lfy, s * 0.72, s * 0.68, this.r + 0.25, [150, 215, 245], 1, 3, 0);
            drawRotatedBox(rfx, rfy, s * 0.72, s * 0.68, this.r - 0.25, [150, 215, 245], 1, 3, 0);
            drawRotatedBox(sx + cos(perp) * s * 0.78, sy + sin(perp) * s * 0.78 + bob * 0.5, s * 0.65, s * 0.82, this.r + 0.15, [190, 224, 242], 1, 3, 0);
            drawRotatedBox(sx - cos(perp) * s * 0.78, sy - sin(perp) * s * 0.78 + bob * 0.5, s * 0.65, s * 0.82, this.r - 0.15, [190, 224, 242], 1, 3, 0);
        }

        drawOutlinedCircle(sx, sy + bob * 0.5, s, [222, 236, 246], 1, 3);
        drawOutlinedCircle(sx, sy + bob * 0.5, s * 0.72, [238, 246, 252], 1, 2);

        var cy = sy - s * 0.78 + bob * 0.5;
        if (typeof drawRotatedBox === "function") {
            drawRotatedBox(sx - 20, cy + 4, 16, 26, -0.22, [95, 212, 252], 1, 3, 0);
            drawRotatedBox(sx + 20, cy + 4, 16, 26,  0.22, [95, 212, 252], 1, 3, 0);
            drawRotatedBox(sx,      cy - 4, 18, 34,  0,    [145, 232, 255], 1, 3, 0);
        }
        drawHumanoidEyes(sx, sy + bob * 0.5, s * 0.9, this.r, enraged ? [255, 70, 70] : [55, 200, 255]);
    }

    // ---------------------------------------------------------
    // 4. BOSS 3 — ELDER TREE GUARDIAN
    // ---------------------------------------------------------
    else if (this.type === "Dungeon Elf Boss") {
        var enraged = this.hp < this.maxHp * 0.5;
        var rotSpin = nowMs * 0.0009;
        drawNpcShadow(sx, sy + 8, s * 1.25);
        if (this.bossCastAnim > 0) {
            strokeWeight(4);
            stroke(64, 240, 148, 0.45 + castPulse * 0.45);
            eEllipse(sx, sy, s + 20 + castPulse * 12, s + 20 + castPulse * 12, 0);
        }

        for (var b = 0; b < 6; b++) {
            var ba = rotSpin * 0.6 + (b / 6) * Math.PI * 2;
            var reach = s * (1.38 + (this.bossCastAnim > 0 ? castPulse * 0.25 : Math.sin(t + b) * 0.08));
            drawOutlinedLine(sx + cos(ba) * s * 0.5, sy + sin(ba) * s * 0.5, sx + cos(ba) * reach, sy + sin(ba) * reach, 10, [82, 52, 32]);
        }

        if (typeof drawRotatedBox === "function") {
            drawRotatedBox(sx, sy + bob * 0.4, s * 1.55, s * 1.55, Math.PI / 4 + Math.sin(t * 0.5) * 0.06, [74, 48, 30], 1, 3, 0);
            drawRotatedBox(sx, sy + bob * 0.4, s * 1.32, s * 1.32, Math.sin(t * 0.4) * 0.05, [94, 62, 38], 1, 3, 0);
            for (var lf = 0; lf < 6; lf++) {
                var la = -rotSpin + (lf / 6) * Math.PI * 2;
                var lr = s * 1.15;
                var col = (lf % 2 === 0) ? [28, 168, 96] : [18, 124, 72];
                drawRotatedBox(sx + cos(la) * lr, sy + sin(la) * lr + bob * 0.3, 28, 26, la + 0.35, col, 0.95, 3, 0);
            }
            var heartPulse = 1 + Math.sin(nowMs * 0.006) * 0.12 + (this.bossCastAnim > 0 ? 0.2 : 0);
            drawRotatedBox(sx, sy + bob * 0.4, 34 * heartPulse, 34 * heartPulse, Math.PI / 4, enraged ? [140, 255, 100] : [58, 238, 148], 1, 3, 0);
            drawRotatedBox(sx, sy + bob * 0.4, 16 * heartPulse, 16 * heartPulse, Math.PI / 4, [215, 255, 232], 1, 2, 0);
        }
    }

    // ---------------------------------------------------------
    // 5. BOSS 4 — GABE, MAGMA SOVEREIGN
    // ---------------------------------------------------------
    else if (this.type === "Dungeon Molten Boss") {
        var enraged = this.hp < this.maxHp * 0.5;
        var orbSpin = nowMs * 0.0016;
        drawNpcShadow(sx, sy + 8, s * 1.3);
        if (this.bossCastAnim > 0) {
            strokeWeight(4);
            stroke(255, 110, 30, 0.5 + castPulse * 0.45);
            eEllipse(sx, sy, s + 22 + castPulse * 12, s + 22 + castPulse * 12, 0);
        }

        if (typeof drawRotatedBox === "function") {
            for (var ob = 0; ob < 8; ob++) {
                var oa = orbSpin + (ob / 8) * Math.PI * 2;
                var orad = s * 1.55 + Math.sin(t * 1.5 + ob) * 10;
                drawRotatedBox(sx + cos(oa) * orad, sy + sin(oa) * orad, 22, 22, oa * 1.4, [52, 36, 44], 1, 3, 0);
                drawRotatedBox(sx + cos(oa) * orad, sy + sin(oa) * orad, 9, 9, oa * 1.4, [255, 118, 24], 1, 0, 0);
            }

            var perp = this.r + Math.PI / 2;
            var fistWave = this.bossCastAnim > 0 ? (14 + castPulse * 12) : Math.sin(t * 1.8) * 6;
            drawRotatedBox(sx + cos(this.r) * s * 0.65 + cos(perp) * (s * 1.15 + fistWave), sy + sin(this.r) * s * 0.65 + sin(perp) * (s * 1.15 + fistWave), 36, 36, this.r + 0.3, [46, 34, 42], 1, 3, 0);
            drawRotatedBox(sx + cos(this.r) * s * 0.65 - cos(perp) * (s * 1.15 + fistWave), sy + sin(this.r) * s * 0.65 - sin(perp) * (s * 1.15 + fistWave), 36, 36, this.r - 0.3, [46, 34, 42], 1, 3, 0);

            var corePulse = 1 + Math.sin(nowMs * 0.008) * 0.1 + (this.bossCastAnim > 0 ? 0.18 : 0);
            drawRotatedBox(sx, sy + bob * 0.35, s * 1.68, s * 1.68, Math.PI / 4, [245, 92, 20], 1, 3, 0);
            drawRotatedBox(sx, sy + bob * 0.35, s * 1.46, s * 1.46, 0, [48, 36, 44], 1, 3, 0);
            drawRotatedBox(sx, sy + bob * 0.35, s * 0.82 * corePulse, s * 0.82 * corePulse, Math.PI / 4, enraged ? [255, 225, 75] : [255, 128, 26], 1, 3, 0);
            drawRotatedBox(sx, sy + bob * 0.35, s * 0.42 * corePulse, s * 0.42 * corePulse, Math.PI / 4, [255, 240, 160], 1, 0, 0);
        }
        drawHumanoidEyes(sx, sy + bob * 0.35, s * 0.78, this.r, [255, 235, 85]);
    }

    // ---------------------------------------------------------
    // 6. REGULAR ENEMIES & NEW FOREST / DESERT DUNGEON VARIANTS
    // ---------------------------------------------------------
    else if (this.type === "Wolf" || this.type === "Alpha Wolf" || this.type === "Frost Wolf") {
        var isAlpha = this.type === "Alpha Wolf";
        var isFrost = this.type === "Frost Wolf";
        var furCol = isFrost ? [184, 224, 245] : (isAlpha ? [74, 72, 78] : [126, 118, 110]);
        var earCol = isFrost ? [124, 184, 224] : (isAlpha ? [48, 46, 52] : [92, 86, 80]);
        var eyeCol = isFrost ? [80, 225, 255] : (isAlpha ? [255, 190, 42] : [245, 220, 75]);
        var perp = ang + Math.PI / 2;
        var wag = Math.sin(t * 3.8) * 0.35;
        drawNpcShadow(sx, sy + 2, s * 1.15);
        drawOutlinedLine(sx - cos(ang) * s * 0.9, sy - sin(ang) * s * 0.9, sx - cos(ang + wag) * s * 1.85, sy - sin(ang + wag) * s * 1.85, isAlpha ? 7 : 5, earCol);
        if (typeof drawRotatedBox === "function") {
            drawRotatedBox(sx - cos(ang) * s * 0.25, sy - sin(ang) * s * 0.25 + bob * 0.4, s * 1.85, s * 1.12, ang, furCol, 1, 3, 0);
            drawRotatedBox(sx + cos(ang) * s * 0.72, sy + sin(ang) * s * 0.72 + bob * 0.3, s * 1.05, s * 0.92, ang, furCol, 1, 3, 0);
            drawRotatedBox(sx + cos(ang) * s * 1.28, sy + sin(ang) * s * 1.28 + bob * 0.3, s * 0.56, s * 0.48, ang, earCol, 1, 2.5, 0);
            drawRotatedBox(sx + cos(ang) * s * 0.45 + cos(perp) * s * 0.54, sy + sin(ang) * s * 0.45 + sin(perp) * s * 0.54, s * 0.42, s * 0.32, ang + 0.45, earCol, 1, 2.5, 0);
            drawRotatedBox(sx + cos(ang) * s * 0.45 - cos(perp) * s * 0.54, sy + sin(ang) * s * 0.45 - sin(perp) * s * 0.54, s * 0.42, s * 0.32, ang - 0.45, earCol, 1, 2.5, 0);
        } else {
            drawOutlinedCircle(sx, sy, s, furCol, 1, 3);
        }
        drawHumanoidEyes(sx + cos(ang) * s * 0.55, sy + sin(ang) * s * 0.55 + bob * 0.3, s * 0.62, ang, eyeCol);
    } else if (this.type === "Forest Beetle") {
        // Winged emerald-chitin insect!
        var flutter = Math.sin(nowMs * 0.03 + (this.animSeed || 0)) * 0.28;
        var perp = ang + Math.PI / 2;
        drawNpcShadow(sx, sy + 2, s * 1.05);
        // Mandibles at front
        drawOutlinedLine(sx + cos(ang) * s * 0.7 + cos(perp) * s * 0.26, sy + sin(ang) * s * 0.7 + sin(perp) * s * 0.26, sx + cos(ang + 0.18) * s * 1.35, sy + sin(ang + 0.18) * s * 1.35, 3, [26, 56, 36]);
        drawOutlinedLine(sx + cos(ang) * s * 0.7 - cos(perp) * s * 0.26, sy + sin(ang) * s * 0.7 - sin(perp) * s * 0.26, sx + cos(ang - 0.18) * s * 1.35, sy + sin(ang - 0.18) * s * 1.35, 3, [26, 56, 36]);
        if (typeof drawRotatedBox === "function") {
            // Fluttering translucent emerald wings
            drawRotatedBox(sx - cos(ang) * s * 0.2 + cos(perp) * s * 0.78, sy - sin(ang) * s * 0.2 + sin(perp) * s * 0.78, s * 1.35, s * 0.58, ang + 0.55 + flutter, [132, 245, 184], 0.72, 2, 0);
            drawRotatedBox(sx - cos(ang) * s * 0.2 - cos(perp) * s * 0.78, sy - sin(ang) * s * 0.2 - sin(perp) * s * 0.78, s * 1.35, s * 0.58, ang - 0.55 - flutter, [132, 245, 184], 0.72, 2, 0);
            // Armored emerald-chitin shell + thorax
            drawRotatedBox(sx - cos(ang) * s * 0.18, sy - sin(ang) * s * 0.18 + bob * 0.3, s * 1.65, s * 1.24, ang, [22, 148, 86], 1, 3, 0);
            drawRotatedBox(sx - cos(ang) * s * 0.25, sy - sin(ang) * s * 0.25 + bob * 0.3, s * 1.15, s * 0.22, ang, [14, 96, 56], 1, 0, 0);
            drawRotatedBox(sx + cos(ang) * s * 0.62, sy + sin(ang) * s * 0.62 + bob * 0.3, s * 0.85, s * 0.82, ang, [18, 114, 66], 1, 3, 0);
        } else {
            drawOutlinedCircle(sx, sy, s, [22, 148, 86], 1, 3);
        }
        drawHumanoidEyes(sx + cos(ang) * s * 0.52, sy + sin(ang) * s * 0.52 + bob * 0.3, s * 0.55, ang, [255, 214, 62]);
    } else if (this.type === "Treant") {
        // Living tree enemy with rotated leaf crown & root slam!
        var shadowScale = Math.max(0.45, 1 - liftY / 160);
        drawNpcShadow(sx, sy + 6, s * 1.2 * shadowScale);
        var perp = ang + Math.PI / 2;
        var raiseAmt = 0;
        if (this.golemState === "ground_slam" && this.golemDur > 0) {
            var gp = 1 - Math.max(0, this.golemTimer) / this.golemDur;
            raiseAmt = gp < 0.75 ? -(gp / 0.75) * 28 : (-28 + ((gp - 0.75) / 0.25) * 34);
        } else if (this.golemState === "jump_slam") {
            raiseAmt = -24;
        } else {
            raiseAmt = Math.sin(this.walkPhase) * 6;
        }
        var by = sy - liftY + bob * 0.3;
        if (typeof drawRotatedBox === "function") {
            // Heavy root fists
            drawRotatedBox(sx + cos(ang) * s * 0.55 + cos(perp) * s * 1.12, by + sin(ang) * s * 0.55 + sin(perp) * s * 1.12 + raiseAmt, s * 0.62, s * 0.62, ang + 0.22, [82, 52, 32], 1, 3, 0);
            drawRotatedBox(sx + cos(ang) * s * 0.55 - cos(perp) * s * 1.12, by + sin(ang) * s * 0.55 - sin(perp) * s * 1.12 + (this.golemState !== "idle" ? raiseAmt : -raiseAmt), s * 0.62, s * 0.62, ang - 0.22, [82, 52, 32], 1, 3, 0);
            // Bark torso
            drawRotatedBox(sx, by, s * 1.48, s * 1.42, Math.sin(this.walkPhase * 0.5) * 0.08, [96, 62, 36], 1, 3, 0);
            drawRotatedBox(sx, by + 2, s * 1.15, s * 1.05, -0.1, [74, 46, 26], 1, 2.5, 0);
            // Rotated emerald leaf crown (offset slightly toward back/top so bark face & eyes stay visible!)
            var crownX = sx - cos(ang) * s * 0.24;
            var crownY = by - sin(ang) * s * 0.24 - s * 0.35;
            var leafSway = Math.sin(t * 1.1) * 0.08;
            drawRotatedBox(crownX - s * 0.55, crownY - s * 0.15, s * 0.92, s * 0.85, -0.22 + leafSway, [18, 120, 68], 0.96, 3, 0);
            drawRotatedBox(crownX + s * 0.55, crownY - s * 0.12, s * 0.92, s * 0.85, 0.22 + leafSway, [18, 120, 68], 0.96, 3, 0);
            drawRotatedBox(crownX, crownY - s * 0.38, s * 1.18, s * 0.96, 0.08 + leafSway, [30, 168, 94], 0.98, 3, 0);
        } else {
            drawOutlinedCircle(sx, by, s, [96, 62, 36], 1, 3);
        }
        drawHumanoidEyes(sx + cos(ang) * s * 0.12, by + sin(ang) * s * 0.12, s * 0.72, ang, [140, 255, 130]);
    } else if (this.type === "Goblin Archer" || this.type === "Dungeon Goblin Archer") {
        var isDung = this.type === "Dungeon Goblin Archer";
        var bodyCol = isDung ? [44, 154, 46] : [48, 174, 52];
        var hoodCol = isDung ? [96, 62, 34] : [116, 76, 40];
        drawNpcShadow(sx, sy + 2, s);
        drawNpcBow(sx, sy + bob * 0.3, s, ang, this.bowCharge, [132, 82, 34], [190, 136, 70], bodyCol);
        drawGoblinEars(sx, sy + bob * 0.35, s, ang, bodyCol);
        drawOutlinedCircle(sx, sy + bob * 0.35, s, bodyCol, 1, 3);
        drawRotatedHood(sx, sy + bob * 0.35, s, ang, hoodCol, [170, 122, 62]);
        drawHumanoidEyes(sx, sy + bob * 0.35, s * 0.85, ang, [235, 62, 42]);
    } else if (this.type === "Goblin Shaman" || this.type === "Dungeon Goblin Shaman" || this.type === "Frost Mage" || this.type === "Elf Mystic" || this.type === "Forest Druid") {
        var isFrostM = this.type === "Frost Mage";
        var isElfM = this.type === "Elf Mystic";
        var isDruid = this.type === "Forest Druid";
        var isShaman = this.type === "Goblin Shaman" || this.type === "Dungeon Goblin Shaman";
        var robeCol = isFrostM ? [74, 148, 212] : (isElfM ? [34, 168, 108] : (isDruid ? [38, 128, 62] : [118, 62, 168]));
        var hoodCol = isFrostM ? [174, 224, 248] : (isElfM ? [228, 198, 78] : (isDruid ? [68, 168, 78] : [52, 166, 54]));
        var handCol = isShaman ? [52, 172, 54] : (isFrostM ? [210, 232, 246] : [36, 168, 92]);
        var orbCol = isFrostM ? [115, 226, 255] : ((isElfM || isDruid) ? [82, 248, 162] : [182, 86, 245]);
        drawNpcShadow(sx, sy + 2, s);
        drawNpcStaff(sx, sy + bob * 0.3, s, ang, this.bowCharge, orbCol, handCol);
        if (isShaman) drawGoblinEars(sx, sy + bob * 0.35, s, ang, [52, 172, 54]);
        drawOutlinedCircle(sx, sy + bob * 0.35, s, robeCol, 1, 3);
        drawRotatedHood(sx, sy + bob * 0.35, s, ang, hoodCol, orbCol);
        drawHumanoidEyes(sx, sy + bob * 0.35, s * 0.84, ang, orbCol);
    } else if (this.type === "Raider" || this.type === "Dungeon Raider") {
        var isDR = this.type === "Dungeon Raider";
        var skinCol = isDR ? [184, 138, 100] : [196, 152, 114];
        var bandCol = isDR ? [162, 32, 36] : [192, 44, 44];
        drawNpcShadow(sx, sy + 2, s);
        drawNpcHeldWeapon(this.x, this.y, ang, this.weapon || "Steel Greatsword", this.swingOff, skinCol);
        drawOutlinedCircle(sx, sy + bob * 0.35, s, skinCol, 1, 3);
        drawRotatedBandana(sx, sy + bob * 0.35, s, ang, bandCol, Math.sin(t * 3.5) * 3.2);
        drawHumanoidEyes(sx, sy + bob * 0.35, s * 0.82, ang, [255, 225, 110]);
    } else if (this.type === "Goblin" || this.type === "Dungeon Goblin" || this.type === "GoblinBoss" || this.type === "Orc" || this.type === "Dungeon Orc") {
        var isOrc = this.type === "Orc" || this.type === "Dungeon Orc";
        var isGBoss = this.type === "GoblinBoss";
        var bodyCol = isOrc
            ? (this.type === "Dungeon Orc" ? [172, 46, 28] : [196, 56, 32])
            : (this.type === "Dungeon Goblin" ? [48, 162, 42] : [42, 186, 48]);
        drawNpcShadow(sx, sy + 2, s);
        // Pass green/orcish bodyCol as handCol so Goblin/Orc hands are NEVER peach!
        drawNpcHeldWeapon(this.x, this.y, ang, this.weapon || (isOrc ? "Penatrator" : "Iron Sword"), this.swingOff, bodyCol);
        if (!isOrc) drawGoblinEars(sx, sy + bob * 0.4, s, ang, bodyCol);
        drawOutlinedCircle(sx, sy + bob * 0.4, s, bodyCol, 1, 3);
        if (isGBoss) {
            drawRotatedHood(sx, sy + bob * 0.4, s * 0.96, ang, [224, 176, 42], [156, 44, 34]);
        }
        drawHumanoidEyes(sx, sy + bob * 0.4, s, ang, [225, 32, 32]);
    } else if (this.type === "Rock Giant Lv. 1" || this.type === "Rock Person Lv. 1") {
        var shadowScale = Math.max(0.45, 1 - liftY / 160);
        drawNpcShadow(sx, sy + 4, s * 1.15 * shadowScale);
        var perp = ang + Math.PI / 2;
        var fistLift = 0;
        if (this.golemState === "ground_slam" && this.golemDur > 0) {
            var gp = 1 - Math.max(0, this.golemTimer) / this.golemDur;
            fistLift = gp < 0.75 ? -(gp / 0.75) * 30 : (-30 + ((gp - 0.75) / 0.25) * 36);
        } else if (this.golemState === "jump_slam") {
            fistLift = -26;
        } else {
            fistLift = Math.sin(this.walkPhase) * 6;
        }
        var gy = sy - liftY;
        if (typeof drawRotatedBox === "function") {
            drawRotatedBox(sx + cos(ang) * s * 0.5 + cos(perp) * s * 1.15, gy + sin(ang) * s * 0.5 + sin(perp) * s * 1.15 + fistLift, s * 0.65, s * 0.65, ang + 0.2, [118, 118, 124], 1, 3, 0);
            drawRotatedBox(sx + cos(ang) * s * 0.5 - cos(perp) * s * 1.15, gy + sin(ang) * s * 0.5 - sin(perp) * s * 1.15 + (this.golemState !== "idle" ? fistLift : -fistLift), s * 0.65, s * 0.65, ang - 0.2, [118, 118, 124], 1, 3, 0);
            drawRotatedBox(sx - s * 0.2, gy + bob * 0.3, s * 1.35, s * 1.25, -0.14, [104, 104, 110], 1, 3, 0);
            drawRotatedBox(sx + s * 0.2, gy - s * 0.1 + bob * 0.3, s * 1.25, s * 1.15, 0.16, [132, 132, 138], 1, 3, 0);
        } else {
            drawOutlinedCircle(sx, gy, s, [118, 118, 124], 1, 3);
        }
        drawHumanoidEyes(sx, gy + bob * 0.3, s * 0.72, ang, [248, 185, 55]);
    } else if (this.type === "ghost") {
        var floatY = Math.sin(t * 1.3) * 5;
        fill(0, 0, 0, 0.10);
        ellipse(sx, sy + s * 0.85, s * 0.85, s * 0.3, 0);
        drawOutlinedCircle(sx, sy + floatY, s, [235, 242, 255], 0.42, 2.5);
        drawHumanoidEyes(sx, sy + floatY, s * 0.85, ang, [110, 210, 255]);
    } else if (this.type === "Guard") {
        drawNpcShadow(sx, sy + 2, s);
        drawNpcHeldWeapon(this.x, this.y, ang, this.weapon || "Long Sword", this.swingOff, [180, 195, 220]);
        drawOutlinedCircle(sx, sy, s, [45, 95, 215], 1, 3);
    } else if (this.type === "Yeti" || this.type === "Dungeon Yeti") {
        drawNpcShadow(sx, sy + 3, s * 1.08);
        var perp = ang + Math.PI / 2;
        var sway = Math.sin(this.walkPhase) * 9;
        var lOff = sway;
        var rOff = -sway;
        var fwdPush = 0.45;
        if (this.slamAnim > 0) {
            var sp = 1 - this.slamAnim / Math.max(1, this.slamAnimDur);
            if (sp < 0.55) {
                var u = sp / 0.55;
                lOff = -24 * u;
                rOff = -24 * u;
                fwdPush = 0.35 - 0.15 * u;
            } else {
                var u2 = (sp - 0.55) / 0.45;
                lOff = -24 + 34 * Math.min(1, u2 * 2);
                rOff = -24 + 34 * Math.min(1, u2 * 2);
                fwdPush = 0.20 + 0.72 * Math.sin(u2 * Math.PI);
            }
        }
        var f1x = sx + cos(ang) * s * fwdPush + cos(perp) * s * 1.15;
        var f1y = sy + sin(ang) * s * fwdPush + sin(perp) * s * 1.15 + lOff;
        var f2x = sx + cos(ang) * s * fwdPush - cos(perp) * s * 1.15;
        var f2y = sy + sin(ang) * s * fwdPush - sin(perp) * s * 1.15 + rOff;
        drawOutlinedCircle(f1x, f1y, s * 0.40, [186, 216, 236], 1, 3);
        drawOutlinedCircle(f2x, f2y, s * 0.40, [186, 216, 236], 1, 3);
        drawOutlinedCircle(sx + cos(perp) * (sway * 0.2), sy + bob * 0.4, s, [215, 232, 244], 1, 3);
        drawHumanoidEyes(sx + cos(perp) * (sway * 0.2), sy + bob * 0.4, s * 0.85, ang, [65, 188, 245]);
    } else if (this.type === "Snowman" || this.type === "Dungeon Snowman") {
        drawNpcShadow(sx, sy + 3, s);
        drawOutlinedCircle(sx, sy + bob * 0.4, s, [232, 240, 248], 1, 3);
        fill(0, 0, 0);
        rect(sx - s * 0.65, sy + s * 0.25 + bob * 0.4, s * 1.3, 8);
        fill(210, 48, 48);
        rect(sx - s * 0.58, sy + s * 0.28 + bob * 0.4, s * 1.16, 4);
        drawOutlinedLine(sx + cos(ang) * s * 0.5, sy + sin(ang) * s * 0.5 + bob * 0.4, sx + cos(ang) * s * 1.15, sy + sin(ang) * s * 1.15 + bob * 0.4, 4, [242, 132, 32]);
        drawHumanoidEyes(sx, sy + bob * 0.4, s * 0.78, ang, [28, 32, 42]);
    } else if (this.type === "Elf" || this.type === "Dungeon Elf") {
        var col = this.type === "Dungeon Elf" ? [28, 152, 74] : [36, 178, 86];
        drawNpcShadow(sx, sy + 2, s);
        drawNpcBow(sx, sy + bob * 0.3, s, ang, this.bowCharge, [142, 88, 36], [72, 225, 132], col);
        drawOutlinedCircle(sx, sy + bob * 0.35, s, col, 1, 3);
        drawRotatedHood(sx, sy + bob * 0.35, s, ang, [22, 114, 58], [228, 202, 82]);
        drawHumanoidEyes(sx, sy + bob * 0.35, s * 0.82, ang, [235, 255, 160]);
    } else if (this.type === "Elf Warrior" || this.type === "Dungeon Elf Warrior") {
        var col = this.type === "Dungeon Elf Warrior" ? [24, 146, 72] : [32, 176, 84];
        drawNpcShadow(sx, sy + 2, s);
        drawNpcHeldWeapon(this.x, this.y, ang, this.weapon || "Mythril Katana", this.swingOff, col);
        drawOutlinedCircle(sx, sy + bob * 0.4, s, col, 1, 3);
        drawHumanoidEyes(sx, sy + bob * 0.4, s * 0.85, ang, [235, 255, 160]);
    } else if (this.type === "Molten Monster" || this.type === "Dungeon Molten Monster") {
        var spin = nowMs * 0.002 + (this.animSeed || 0);
        var perp = ang + Math.PI / 2;
        var mSway = Math.sin(this.walkPhase) * 8;
        var mLift = 0;
        var mFwd = 0.52;
        if (this.slamAnim > 0) {
            var mp = 1 - this.slamAnim / Math.max(1, this.slamAnimDur);
            if (mp < 0.55) {
                mLift = -22 * (mp / 0.55);
                mFwd = 0.35;
            } else {
                var mp2 = (mp - 0.55) / 0.45;
                mLift = -22 + 32 * Math.min(1, mp2 * 2);
                mFwd = 0.40 + 0.65 * Math.sin(mp2 * Math.PI);
            }
        }
        drawNpcShadow(sx, sy + 4, s * 1.12);
        if (typeof drawRotatedBox === "function") {
            for (var k = 0; k < 4; k++) {
                var oa = spin + (k / 4) * Math.PI * 2;
                var r = s * 1.35;
                drawRotatedBox(sx + cos(oa) * r, sy + sin(oa) * r, 15, 15, oa, [66, 44, 52], 1, 2.5, 0);
            }
            // Smashing volcanic fists
            drawRotatedBox(sx + cos(ang) * s * mFwd + cos(perp) * s * 1.05, sy + sin(ang) * s * mFwd + sin(perp) * s * 1.05 + (this.slamAnim > 0 ? mLift : mSway), s * 0.54, s * 0.54, ang + 0.25, [52, 34, 42], 1, 3, 0);
            drawRotatedBox(sx + cos(ang) * s * mFwd - cos(perp) * s * 1.05, sy + sin(ang) * s * mFwd - sin(perp) * s * 1.05 + (this.slamAnim > 0 ? mLift : -mSway), s * 0.54, s * 0.54, ang - 0.25, [52, 34, 42], 1, 3, 0);
            drawRotatedBox(sx, sy + bob * 0.4, s * 1.48, s * 1.48, Math.PI / 4, [235, 108, 22], 1, 3, 0);
            drawRotatedBox(sx, sy + bob * 0.4, s * 1.18, s * 1.18, 0, [56, 38, 46], 1, 3, 0);
            drawRotatedBox(sx, sy + bob * 0.4, s * 0.65, s * 0.65, Math.PI / 4, [255, 168, 42], 1, 2, 0);
        } else {
            drawOutlinedCircle(sx, sy, s, [220, 120, 28], 1, 3);
        }
    } else if (this.type === "Soldier") {
        drawNpcShadow(sx, sy + 2, s);
        drawNpcBow(sx, sy + bob * 0.3, s, ang, this.bowCharge, [132, 82, 34], [210, 210, 220], [180, 195, 220]);
        drawOutlinedCircle(sx, sy, s, [62, 118, 220], 1, 3);
    } else {
        drawNpcShadow(sx, sy + 2, s);
        drawOutlinedCircle(sx, sy, s, [130, 130, 140], 1, 3);
    }

    // Status Visuals: Flame body sparks & Frost tint!
    var isBurning = false;
    var isSlowed = false;
    if (Array.isArray(this.effects)) {
        for (var efI = 0; efI < this.effects.length; efI++) {
            var ef = this.effects[efI];
            if (!ef) continue;
            if (ef[0] === "fire") isBurning = true;
            else if (ef[0] === "slow" || ef[0] === "frost") isSlowed = true;
        }
    }
    if (isSlowed) {
        strokeWeight(3);
        stroke(110, 225, 255, 0.78);
        eEllipse(sx, sy - liftY, s + 4, s + 4, 0);
    }
    if (isBurning) {
        // Rising crisp geometric flame sparks dancing on enemy body!
        for (var fi = 0; fi < 4; fi++) {
            var ph = ((nowMs * 0.0045 + fi * 0.27 + (this.animSeed || 0)) % 1);
            var fx = sx + Math.sin(fi * 2.1 + nowMs * 0.008) * (s * 0.72);
            var fy = (sy - liftY) + s * 0.35 - ph * (s * 1.45);
            var fSize = (1 - ph) * 6.5 + 2.5;
            fill(0, 0, 0, (1 - ph) * 0.75);
            rect(fx - fSize / 2 - 1, fy - fSize / 2 - 1, fSize + 2, fSize + 2);
            fill(255, fi % 2 === 0 ? 118 : 210, fi % 2 === 0 ? 28 : 52, 1 - ph * 0.6);
            rect(fx - fSize / 2, fy - fSize / 2, fSize, fSize);
        }
    }

    // Hit flash + Crit ring
    if (this.hitFlash > 0) {
        fill(255, 255, 255, 0.52);
        ellipse(sx, sy - liftY, s, s, 0);
    }
    if (this.critFlash > 0) {
        strokeWeight(3);
        stroke(255, 215, 40, this.critFlash / 10);
        eEllipse(sx, sy - liftY, s + (10 - this.critFlash) * 1.5, s + (10 - this.critFlash) * 1.5, 0);
    }

    // Marker red target diamond (+25% DMG from ALL sources!)
    if (this.markedUntil && this.markedUntil > nowMs) {
        var my = sy - liftY - s - 28 + Math.sin(nowMs * 0.012) * 3;
        var mScale = 1 + Math.sin(nowMs * 0.016) * 0.12;
        if (typeof drawRotatedBox === "function") {
            drawRotatedBox(sx, my, 13 * mScale, 13 * mScale, Math.PI / 4, [242, 42, 42], 1, 2.5, 0);
            drawRotatedBox(sx, my, 5 * mScale, 5 * mScale, Math.PI / 4, [255, 232, 190], 1, 0, 0);
        } else {
            fill(0, 0, 0);
            ellipse(sx, my, 9, 9, 0);
            fill(242, 42, 42);
            ellipse(sx, my, 6.5, 6.5, 0);
        }
    }

    // Health Bars (Boss bar hidden until activeDungeon.bossEngaged!)
    var isBoss = this.type === "Dungeon Goblin Boss" || this.type === "Dungeon Yeti Boss" || this.type === "Dungeon Elf Boss" || this.type === "Dungeon Molten Boss";
    if (isBoss) {
        var ad = typeof getActiveDungeon === "function" ? getActiveDungeon() : null;
        var engaged = !ad || ad.bossEngaged !== false;
        if (engaged && typeof player !== "undefined" && player && dist(this.x, this.y, player.x, player.y) < 1500) {
            if (this.type === "Dungeon Goblin Boss") drawBossHealthBar("Charlie, Warlord of the Sands", this.hp, this.maxHp, [232, 168, 48]);
            else if (this.type === "Dungeon Yeti Boss") drawBossHealthBar("Timothy, Frost Yeti King", this.hp, this.maxHp, [90, 205, 250]);
            else if (this.type === "Dungeon Elf Boss") drawBossHealthBar("Elder Tree Guardian", this.hp, this.maxHp, [58, 224, 132]);
            else if (this.type === "Dungeon Molten Boss") drawBossHealthBar("Gabe, Magma Sovereign", this.hp, this.maxHp, [250, 108, 28]);
        }
    } else {
        textAlign("center");
        fill(0, 0, 0);
        rect(sx - s - 2, sy + s + 6, s * 2 + 4, 8);
        text(this.type, sx, sy - liftY - s - 10, 15);
        fill(210, 36, 36);
        rect(sx - s, sy + s + 8, s * 2, 4);
        fill(48, 215, 68);
        rect(sx - s, sy + s + 8, constrain(this.hp / Math.max(1, this.maxHp), 0, 1) * (s * 2), 4);
    }
};

npc.prototype.update = function() {
    if (this.hitFlash > 0) this.hitFlash -= 1;
    if (this.critFlash > 0) this.critFlash -= 1;
    if (this.bossCastAnim > 0) this.bossCastAnim -= 1;
    if (this.slamImpactAnim > 0) this.slamImpactAnim -= 1;

    var dt = typeof frameDt === "number" ? frameDt : 0.01;
    var stepUnits = dt * 100;
    if (typeof stepVelocityAnalytical === "function") {
        stepVelocityAnalytical(this, stepUnits);
    } else {
        this.x += this.aX;
        this.y += this.aY;
        this.aX *= this.weight;
        this.aY *= this.weight;
    }

    var online = typeof window !== "undefined" && window.mp && window.mp.isOnline();
    var nowSword = Date.now();
    var hasP = typeof player !== "undefined" && player;
    var curScene = typeof scene !== "undefined" ? scene : "adventure";
    var uiBlocked = (typeof inventoryOpen !== "undefined" && inventoryOpen) ||
        (typeof skillTreeOpen !== "undefined" && skillTreeOpen) ||
        (typeof mapOpen !== "undefined" && mapOpen) ||
        (typeof isSettingsBlocking === "function" && isSettingsBlocking()) ||
        (typeof isClassSelectOpen === "function" && isClassSelectOpen()) ||
        (typeof isSocialModalBlocking === "function" && isSocialModalBlocking());
    var swordSwinging = hasP && (player.swingVel >= 1.6 || (typeof clicked !== "undefined" && clicked));
    var holdingSword = hasP && (typeof isSwordItem === "function" ? isSwordItem(player.inventory[player.selectedInventory]) : (player.selectedInventory === 0));
    var skillB = hasP && typeof getPlayerSkillBonuses === "function" ? getPlayerSkillBonuses(player) : null;
    var runeB = hasP && typeof getPlayerRuneBonuses === "function" ? getPlayerRuneBonuses(player) : null;
    var buffB = hasP && typeof getPlayerBuffBonuses === "function" ? getPlayerBuffBonuses(player) : null;

    // ---------------------------------------------------------
    // PLAYER SWORD MELEE COLLISION (Gentler KB, Speed Crit, Marker, Flame, Lifesteal Orbs)
    // ---------------------------------------------------------
    if (hasP && !uiBlocked && this.team !== "ally" && nowSword >= (this.meleeInvulnUntil || 0) && swordSwinging && player.attacking && player.stamina >= 1 && holdingSword && Array.isArray(player.weponCollision)) {
        var reachMult = skillB ? (skillB.reachMult || 1) : 1;
        for (var i = 0; i < player.weponCollision.length; i += 1) {
            var colDist = player.weponCollision[i] * reachMult;
            if (dist(this.x, this.y, player.x + cos(player.r) * colDist, player.y + sin(player.r) * colDist) < 10 + this.size / 2 + Math.min((player.weponSpd || 0) * 8, 18)) {
                var r = atan2(this.y - player.y, this.x - player.x);
                var effVel = Math.max(player.swingVel || 0, (typeof clicked !== "undefined" && clicked) ? 6.5 : 0);
                var swingScale = constrain(effVel / 8.0, 0.35, 2.0);
                var hasRageBuff = Boolean(player.activeBuffs && player.activeBuffs.rage && player.activeBuffs.rage.expiresAt > nowSword);
                var rageBoost = (!hasRageBuff && player.rageUntil && player.rageUntil > nowSword)
                    ? (1 + ((skillB && typeof skillB.rageDmgBonus === "number") ? skillB.rageDmgBonus : 0.25))
                    : 1;
                var artB = typeof getPlayerArtifactBonuses === "function" ? getPlayerArtifactBonuses(player) : null;
                var artDmgMult = (artB && artB.dmgMult) ? artB.dmgMult : 1;
                var dmgMult = (skillB ? (skillB.swordDmgMult || 1) : 1) * (buffB ? (buffB.dmgMult || 1) : 1) * rageBoost * artDmgMult;

                // Speed-based Crit Chance added cleanly to skill crit chance!
                var speedCritBonus = Math.min(0.25, Math.max(0, (effVel - 4) * 0.025));
                var totalCritChance = Math.min(0.90, (skillB ? (skillB.critChance || 0) : 0) + speedCritBonus);
                var isCrit = totalCritChance > 0 && Math.random() < totalCritChance;
                var critMult = (skillB && typeof skillB.critDmgMult === "number") ? skillB.critDmgMult : 1.5;

                var dmg = player.weponDamage * (player.strength / 100) * 3.0 * swingScale * dmgMult * (isCrit ? critMult : 1);

                // Marker (+25% DMG from ALL sources!)
                if (this.markedUntil && this.markedUntil > nowSword) {
                    dmg *= 1.25;
                }
                var appliedMark = null;
                if (skillB && (skillB.hasMarker || skillB.markOnHit)) {
                    this.markedUntil = nowSword + 5000;
                    this.markBonus = 0.25;
                    appliedMark = { marked: 5000, markBonus: 0.25 };
                }

                // Toned-down knockback (~45-50% gentler!)
                var kbMult = skillB ? (skillB.kbMult || 1) : 1;
                var kbForce = player.weponKnockback * (3.1 + Math.min(effVel * 0.18, 2.5)) * kbMult;
                if (this.type.indexOf("Slime") !== -1) kbForce *= 1.25;
                if (this.type.indexOf("Boss") !== -1) kbForce *= 0.32;
                var kbX = constrain(cos(r) * kbForce, -32, 32);
                var kbY = constrain(sin(r) * kbForce, -32, 32);

                var statusPot = (skillB && typeof skillB.statusPotencyMult === "number") ? skillB.statusPotencyMult : 1;
                var statusDur = (skillB && typeof skillB.statusDurationMult === "number") ? skillB.statusDurationMult : 1;

                // Combined Lifesteal (Rune + DPS Skill Tree + Vampire Fang artifact) with flying crimson orbs!
                var hitEffects = [];
                var totalLsPct = (runeB ? (runeB.lifestealPct || 0) : 0) + (skillB ? (skillB.lifestealPct || 0) : 0) + (artB ? (artB.lifestealPct || 0) : 0);
                if (totalLsPct > 0) {
                    var lsHeal = dmg * totalLsPct;
                    player.hp = constrain(player.hp + lsHeal, 0, player.maxHp);
                    if (typeof spawnLifestealOrb === "function") {
                        for (var loi = 0; loi < (isCrit ? 3 : 2); loi++) spawnLifestealOrb(this.x, this.y, player.x, player.y);
                    } else {
                        spawnLifestealOrbs(this.x, this.y, isCrit ? 3 : 2);
                    }
                    if (typeof spawnDamageNumber === "function" && lsHeal >= 1) {
                        spawnDamageNumber(player.x, player.y - 24, Math.round(lsHeal), "heal");
                    }
                }
                if (runeB && runeB.flameOnHit) {
                    var burnTick = Math.max(0.5, dmg * 0.018 * statusPot);
                    var burnDur = Math.max(20, Math.round(60 * statusDur));
                    this.effects.push(["fire", burnDur, burnTick]);
                    hitEffects.push(["fire", burnDur, burnTick]);
                }
                // Storm Core artifact (every 4th hit triggers Chain Lightning!) OR Lightning Rune
                var stormProc = false;
                if (artB && artB.stormEveryN > 0) {
                    player.attackCounter = (player.attackCounter || 0) + 1;
                    if (player.attackCounter % artB.stormEveryN === 0) stormProc = true;
                }
                if (stormProc || (runeB && runeB.lightningChance > 0 && Math.random() < runeB.lightningChance)) {
                    var shockDmg = dmg * 0.45;
                    dmg += shockDmg;
                    if (typeof GameSFX !== "undefined") GameSFX.playLightning();
                    if (typeof spawnDamageNumber === "function") {
                        spawnDamageNumber(this.x + 12, this.y - this.size - 16, Math.round(shockDmg), "lightning");
                    }
                    if (player.lightningArcs) {
                        player.lightningArcs.push({ x1: player.x, y1: player.y, x2: this.x, y2: this.y, jx: random(-22, 22), jy: random(-22, 22), life: 14 });
                    }
                    var poolArr = curScene === "adventure" ? npcs : dNpcs;
                    for (var ci = 0; ci < poolArr.length; ci++) {
                        var other = poolArr[ci];
                        if (other && other !== this && other.team === "enemy" && other.hp > 0 && dist(this.x, this.y, other.x, other.y) < 280) {
                            var chainDmg = (other.markedUntil && other.markedUntil > nowSword) ? shockDmg * 1.25 : shockDmg;
                            other.hp -= chainDmg;
                            other.hitFlash = 8;
                            if (typeof spawnDamageNumber === "function") {
                                spawnDamageNumber(other.x, other.y - other.size - 10, Math.round(chainDmg), "lightning");
                            }
                            if (player.lightningArcs) {
                                player.lightningArcs.push({ x1: this.x, y1: this.y, x2: other.x, y2: other.y, jx: random(-22, 22), jy: random(-22, 22), life: 14 });
                            }
                            if (online) window.mp.reportEnemyHit(other, curScene, chainDmg, 0, 0);
                            break;
                        }
                    }
                }

                this.hp -= dmg;
                this.playerHit = 100;
                this.returningHome = false;
                this.provokedUntil = nowSword + 5000;
                this.hitFlash = 8;
                if (isCrit) this.critFlash = 10;
                if (typeof spawnDamageNumber === "function") {
                    spawnDamageNumber(this.x, this.y - this.size - 8, Math.round(dmg), isCrit ? "crit" : "normal");
                }
                if (typeof GameSFX !== "undefined") GameSFX.playSwordHit(isCrit);
                if (typeof addScreenShake === "function") addScreenShake(isCrit ? 5.5 : 2.2, isCrit ? 115 : 65);
                this.meleeInvulnUntil = nowSword + 200;
                this.aX = kbX;
                this.aY = kbY;
                this.errX = 0;
                this.errY = 0;
                if (online) {
                    window.mp.reportEnemyHit(this, curScene, dmg, kbX, kbY, hitEffects.length > 0 ? hitEffects : undefined, appliedMark);
                }
                break;
            }
        }
    }

    // Helper for enemy hitting player (applies DR + Tank Rage DR + Mana Shield Ring + Thorns + gentler KB!)
    var selfNpc = this;
    function applyEnemyMeleeHitToPlayer(hitDamage, hitKb) {
        if (!hasP) return;
        if (player.invulnFrames && player.invulnFrames > 0) return;
        var hasRageBuff = Boolean(player.activeBuffs && player.activeBuffs.rage && player.activeBuffs.rage.expiresAt > nowSword);
        var rageActive = Boolean(player.rageUntil && player.rageUntil > nowSword);
        var rageDr = (!hasRageBuff && rageActive) ? ((skillB && typeof skillB.rageDrBonus === "number") ? skillB.rageDrBonus : 0.60) : 0;
        var totalDr = Math.min(0.85, (skillB ? (skillB.dmgReduction || 0) : 0) + (runeB ? (runeB.dmgReduction || 0) : 0) + (buffB ? (buffB.dmgReduction || 0) : 0) + rageDr);
        var kbTaken = (skillB ? (skillB.kbTakenMult || 1) : 1) * 0.55;
        var rawTaken = Math.max(hitDamage * 0.12, hitDamage - (player.armorPoint || 0));
        var finalTaken = Math.max(1, Math.round(rawTaken * (1 - totalDr)));

        // Mana Shield Ring artifact: drain from player.mana BEFORE player.hp!
        if (_npcHasManaShield(player) && (player.mana || 0) > 0) {
            var manaAbsorb = Math.min(player.mana, finalTaken);
            player.mana = Math.max(0, player.mana - manaAbsorb);
            var hpRemain = finalTaken - manaAbsorb;
            if (manaAbsorb > 0 && typeof spawnDamageNumber === "function") {
                spawnDamageNumber(player.x, player.y - 34, "-" + Math.round(manaAbsorb) + " MP", "lightning");
            }
            if (hpRemain > 0) {
                player.hp -= hpRemain;
                if (typeof spawnDamageNumber === "function") spawnDamageNumber(player.x, player.y - 24, Math.round(hpRemain), "player_hit");
            }
        } else {
            player.hp -= finalTaken;
            if (typeof spawnDamageNumber === "function") spawnDamageNumber(player.x, player.y - 24, finalTaken, "player_hit");
        }

        if (typeof addScreenShake === "function") addScreenShake(4.2, 105);
        var hitAng = atan2(selfNpc.y - player.y, selfNpc.x - player.x);
        player.aX = constrain(-cos(hitAng) * hitKb * kbTaken, -26, 26);
        player.aY = constrain(-sin(hitAng) * hitKb * kbTaken, -26, 26);

        // Thorns Rune reflection back at attacker!
        if (runeB && runeB.thornsPct > 0) {
            var reflectDmg = Math.max(3, Math.round(hitDamage * runeB.thornsPct));
            selfNpc.hp -= reflectDmg;
            selfNpc.hitFlash = 6;
            if (typeof spawnDamageNumber === "function") spawnDamageNumber(selfNpc.x, selfNpc.y - selfNpc.size - 8, reflectDmg, "thorns");
            if (online) window.mp.reportEnemyHit(selfNpc, curScene, reflectDmg, cos(hitAng) * 2.2, sin(hitAng) * 2.2);
        }
    }

    if (online) {
        this.x += (this.netVx || 0) * stepUnits;
        this.y += (this.netVy || 0) * stepUnits;
        var corrAlpha = 1 - Math.exp(-10 * dt);
        var cx = (this.errX || 0) * corrAlpha;
        var cy = (this.errY || 0) * corrAlpha;
        this.x += cx;
        this.y += cy;
        this.errX = (this.errX || 0) - cx;
        this.errY = (this.errY || 0) - cy;

        if (Math.hypot(this.netVx || 0, this.netVy || 0) > 0.25) {
            this.walkPhase += stepUnits * 0.085;
        }

        var rotAlpha = 1 - Math.exp(-15 * dt);
        var dr = this.netTargetR - this.r;
        while (dr > Math.PI) dr -= Math.PI * 2;
        while (dr < -Math.PI) dr += Math.PI * 2;
        this.r += dr * rotAlpha;

        // Rest sword cleanly at enemy's side when server reports idle (netSwingOff ~ 0)!
        var desiredSwingOff = Math.abs(this.netSwingOff || 0) > 0.05 ? this.netSwingOff : (this.swingSide * 1.15);
        this.swingOff = lerp(this.swingOff || 0, desiredSwingOff, 1 - Math.exp(-22 * dt));
        this.bowCharge = lerp(this.bowCharge || 0, this.netBowCharge || 0, 1 - Math.exp(-18 * dt));

        if (hasP && this.team !== "ally" && this.dmgWay === "hit" && this.type !== "Guard") {
            var hitTriggered = false;
            if (this.weapon && Math.abs(this.netSwingOff || 0) > 0.12) {
                var swAng = this.r + this.swingOff;
                var pts = [36, 58, 80];
                for (var bi = 0; bi < pts.length; bi++) {
                    if (dist(player.x, player.y, this.x + cos(swAng) * pts[bi], this.y + sin(swAng) * pts[bi]) < player.size + 16) {
                        hitTriggered = true;
                        break;
                    }
                }
            } else if (dist(this.x, this.y, player.x, player.y) < this.atkRange) {
                hitTriggered = true;
            }
            if (hitTriggered && this.lastAttack <= 0) {
                applyEnemyMeleeHitToPlayer(this.dmg, this.knockBack);
                this.lastAttack = this.reload;
            }
        }

        if (this.team === "ally") {
            if (this.type.indexOf("Slime") !== -1) allySlimes += 1;
            else if (this.type === "Guard") guards += 1;
        } else if (this.type.indexOf("Dungeon ") === 0) {
            eD += 1;
        }

        this.lastAttack -= stepUnits;
        this.playerHit -= 1;
        return;
    }

    // ---------------------------------------------------------
    // OFFLINE SOLO STATUS EFFECTS (Fire, Slow, Decay, Lightning)
    // ---------------------------------------------------------
    var slowMult = 1;
    for (var efIdx = this.effects.length - 1; efIdx >= 0; efIdx -= 1) {
        var eff = this.effects[efIdx];
        if (!eff) { this.effects.splice(efIdx, 1); continue; }
        if (eff[0] === "fire" || eff[0] === "decay" || eff[0] === "lightningS" || eff[0] === "poison" || eff[0] === "bleed") {
            this.hp -= eff[2];
            eff[1] -= 1;
            if (eff[1] <= 0) this.effects.splice(efIdx, 1);
        } else if (eff[0] === "slow" || eff[0] === "frost") {
            slowMult = Math.min(slowMult, Math.max(0.35, 1 - (eff[2] || 0.4)));
            eff[1] -= 1;
            if (eff[1] <= 0) this.effects.splice(efIdx, 1);
        }
    }
    var moveSpd = this.spd * slowMult;

    // ---------------------------------------------------------
    // OFFLINE SOLO SMART AI (LEASHING, INVISIBILITY, DYNAMIC AGGRO,
    // FLANKING, GOLEM SLAMS, YETI SMASH, SIDE-RESTING SWORDS)
    // ---------------------------------------------------------
    var dPlayer = hasP ? dist(this.x, this.y, player.x, player.y) : 999999;
    var playerInvisible = Boolean(hasP && player.invisibleUntil && player.invisibleUntil > nowSword);
    var aggroDelta = (skillB && typeof skillB.aggroDelta === "number") ? skillB.aggroDelta : 0;
    var effAggro = Math.max(40, this.range + aggroDelta * 12);
    if (nowSword < (this.provokedUntil || 0) && !playerInvisible) {
        effAggro = Math.max(effAggro, this.leashRadius);
    }

    // Boss Room Entry Wait: boss stands calmly at back of sanctum until bossEngaged!
    var isDungeonBoss = this.type === "Dungeon Goblin Boss" || this.type === "Dungeon Yeti Boss" || this.type === "Dungeon Elf Boss" || this.type === "Dungeon Molten Boss";
    var activeDung = typeof getActiveDungeon === "function" ? getActiveDungeon() : null;
    var bossWaiting = isDungeonBoss && activeDung && activeDung.bossEngaged === false;
    var bossActionLocked = isDungeonBoss && nowSword < (this.actionLockUntil || 0);

    // Smart Leashing (overworld mobs drop aggro & walk home past leashRadius, regenerating gently!)
    var dSpawn = dist(this.x, this.y, this.spawnX, this.spawnY);
    if (curScene === "adventure" && this.team === "enemy" && this.type !== "Guard") {
        if (dSpawn > this.leashRadius) {
            this.returningHome = true;
            this.golemState = "idle";
            this.jumpZ = 0;
            this.slamAnim = 0;
            this.swingTimer = 0;
        }
    }

    this.strafeTimer -= stepUnits;
    if (this.strafeTimer <= 0) {
        this.strafeDir = -this.strafeDir;
        this.strafeTimer = 110 + Math.random() * 140;
    }

    // Helper: gently return sword to resting side angle
    var restOff = this.swingSide * 1.15;

    if (bossWaiting) {
        this.bowCharge = Math.max(0, (this.bowCharge || 0) - stepUnits * 0.05);
        this.swingOff = lerp(this.swingOff || restOff, restOff, 0.14);
        if (hasP) this.r = atan2(player.y - this.y, player.x - this.x);
    } else if (this.returningHome) {
        var homeAng = atan2(this.spawnY - this.y, this.spawnX - this.x);
        this.r = homeAng;
        this.x += cos(homeAng) * moveSpd * 1.25 * stepUnits;
        this.y += sin(homeAng) * moveSpd * 1.25 * stepUnits;
        this.walkPhase += stepUnits * 0.09;
        this.hp = Math.min(this.maxHp, this.hp + this.maxHp * 0.004 * stepUnits);
        this.bowCharge = Math.max(0, (this.bowCharge || 0) - stepUnits * 0.05);
        this.swingOff = lerp(this.swingOff || restOff, restOff, 0.16);
        if (dSpawn < 75) {
            this.returningHome = false;
            this.leashRadius = this.baseLeashRadius;
        }
    } else if (hasP && !playerInvisible && dPlayer < effAggro && this.type !== "Guard") {
        this.closest[0] = player.x;
        this.closest[1] = player.y;
        this.closest[2] = dPlayer;
        var aimToPlayer = atan2(player.y - this.y, player.x - this.x);
        this.r = aimToPlayer;

        // Dynamic flanking separation among nearby same-team allies
        var myPool = curScene === "adventure" ? npcs : dNpcs;
        if (this.team === "enemy" && (this.aiStyle === "strafe_melee" || this.aiStyle === "pack_hunter") && Array.isArray(myPool)) {
            for (var fi = 0; fi < myPool.length; fi++) {
                var ally = myPool[fi];
                if (!ally || ally === this || ally.team !== this.team || ally.hp <= 0) continue;
                if (dist(this.x, this.y, ally.x, ally.y) < 120 && ally.flankSide === this.flankSide) {
                    if (this.animSeed > ally.animSeed) {
                        this.flankSide = -this.flankSide;
                        this.flankAngle = this.flankSide * (0.52 + (this.animSeed % 1) * 0.30);
                    }
                    break;
                }
            }
        }

        if (this.team !== "ally") {
            if (this.aiStyle === "strafe_melee") {
                // Resting side-sword -> windup -> active forward slash across 0 -> settle on opposite side!
                if (this.swingTimer > 0) {
                    this.swingTimer -= stepUnits;
                    var totalDur = 36;
                    var prog = 1 - Math.max(0, this.swingTimer) / totalDur;
                    if (prog < 0.28) {
                        // Brief windup pull back from resting side (1.15 -> 1.38)
                        this.swingOff = this.swingSide * (1.15 + (prog / 0.28) * 0.23);
                    } else if (prog < 0.72) {
                        // Fast active sweep straight across 0 toward opposite side!
                        var sp = (prog - 0.28) / 0.44;
                        this.swingOff = this.swingSide * (1.38 - sp * 2.63);
                        if (!this.swingDidHit) {
                            var swAng = this.r + this.swingOff;
                            var bPts = [36, 58, 80, 96];
                            for (var bi = 0; bi < bPts.length; bi++) {
                                if (dist(player.x, player.y, this.x + cos(swAng) * bPts[bi], this.y + sin(swAng) * bPts[bi]) < player.size + 15) {
                                    applyEnemyMeleeHitToPlayer(this.dmg, this.knockBack);
                                    this.swingDidHit = true;
                                    break;
                                }
                            }
                        }
                    } else {
                        // Settle onto new resting side (-1.25 -> -1.15)
                        var rp = (prog - 0.72) / 0.28;
                        this.swingOff = this.swingSide * (-1.25 + rp * 0.10);
                    }
                    if (this.swingTimer <= 0) {
                        this.swingSide = -this.swingSide;
                        this.swingOff = this.swingSide * 1.15;
                    }
                } else {
                    // Rest sword cleanly at enemy's side while chasing/strafing!
                    this.swingOff = lerp(this.swingOff || restOff, restOff, 0.18);
                    if (dPlayer < this.atkRange + 22 && this.lastAttack <= 0) {
                        this.swingTimer = 36;
                        this.swingDidHit = false;
                        this.lastAttack = this.reload + 24;
                    }
                }

                // Flanking curve left/right around player instead of stacking in a line!
                var moveAng = aimToPlayer;
                if (dPlayer > 165) {
                    moveAng = aimToPlayer + this.flankSide * 0.42;
                } else if (dPlayer > 68) {
                    moveAng = aimToPlayer + this.flankSide * 0.72;
                } else {
                    moveAng = aimToPlayer + this.flankSide * 1.35;
                }
                this.x += cos(moveAng) * moveSpd * stepUnits;
                this.y += sin(moveAng) * moveSpd * stepUnits;
                this.walkPhase += stepUnits * 0.08;
            } else if (this.aiStyle === "pack_hunter") {
                this.pounceCool -= stepUnits;
                var flankAng = aimToPlayer + (dPlayer > 110 ? this.flankSide * 0.62 : 0);
                this.x += cos(flankAng) * moveSpd * stepUnits;
                this.y += sin(flankAng) * moveSpd * stepUnits;
                this.walkPhase += stepUnits * 0.1;
                if (dPlayer < 210 && dPlayer > 75 && this.pounceCool <= 0) {
                    this.aX += cos(aimToPlayer) * 8.5;
                    this.aY += sin(aimToPlayer) * 8.5;
                    this.pounceCool = 150 + Math.random() * 80;
                }
                if (dPlayer < this.atkRange && this.lastAttack <= 0) {
                    applyEnemyMeleeHitToPlayer(this.dmg, this.knockBack);
                    this.lastAttack = this.reload;
                }
            } else if (this.aiStyle === "golem") {
                // GOLEM AI (Rock Person, Rock Giant, Treant): Close Ground Slam + Far Jump Slam!
                this.jumpSlamCool = Math.max(0, (this.jumpSlamCool || 0) - stepUnits);

                if (this.golemState === "ground_slam") {
                    this.golemTimer -= stepUnits;
                    if (this.golemTimer <= 0) {
                        this.golemState = "idle";
                        this.slamImpactAnim = 18;
                        if (dist(this.x, this.y, player.x, player.y) <= this.slamRadius + (player.size || 20) * 0.5) {
                            applyEnemyMeleeHitToPlayer(Math.round(this.dmg * 1.15), this.knockBack * 1.2);
                        }
                        if (typeof spawnChipBurst === "function") {
                            var dustCol = this.type === "Treant" ? [72, 168, 78] : [145, 138, 128];
                            spawnChipBurst(this.x, this.y, dustCol, 12, 6);
                        }
                        if (typeof GameSFX !== "undefined" && typeof GameSFX.playBossBoom === "function") GameSFX.playBossBoom();
                        if (typeof addScreenShake === "function") addScreenShake(5.5, 140);
                        this.lastAttack = this.reload + 48;
                    }
                } else if (this.golemState === "jump_slam") {
                    this.golemTimer -= stepUnits;
                    var jp = constrain(1 - Math.max(0, this.golemTimer) / Math.max(1, this.golemDur), 0, 1);
                    this.x = lerp(this.jumpStartX, this.jumpTargetX, jp);
                    this.y = lerp(this.jumpStartY, this.jumpTargetY, jp);
                    this.jumpZ = Math.sin(jp * Math.PI) * 95;
                    if (this.golemTimer <= 0) {
                        this.golemState = "idle";
                        this.jumpZ = 0;
                        this.slamImpactAnim = 22;
                        if (dist(this.x, this.y, player.x, player.y) <= this.slamRadius + (player.size || 20) * 0.5) {
                            applyEnemyMeleeHitToPlayer(Math.round(this.dmg * 1.25), this.knockBack * 1.35);
                        }
                        if (typeof spawnChipBurst === "function") {
                            var landCol = this.type === "Treant" ? [92, 62, 36] : [132, 132, 138];
                            spawnChipBurst(this.x, this.y, landCol, 15, 7);
                        }
                        if (typeof GameSFX !== "undefined" && typeof GameSFX.playBossBoom === "function") GameSFX.playBossBoom();
                        if (typeof addScreenShake === "function") addScreenShake(6.5, 160);
                        this.lastAttack = this.reload + 55;
                        this.jumpSlamCool = 260;
                    }
                } else {
                    // Decide between Ground Slam (<160px), Jump Slam (170-380px), or lumbering chase
                    if (dPlayer < 160 && this.lastAttack <= 0) {
                        this.golemState = "ground_slam";
                        this.golemDur = 58;
                        this.golemTimer = 58;
                        this.slamRadius = this.size * 2.5 + 62;
                    } else if (dPlayer >= 170 && dPlayer <= 380 && this.lastAttack <= 0 && this.jumpSlamCool <= 0) {
                        this.golemState = "jump_slam";
                        this.golemDur = 62;
                        this.golemTimer = 62;
                        this.jumpStartX = this.x;
                        this.jumpStartY = this.y;
                        this.jumpTargetX = player.x;
                        this.jumpTargetY = player.y;
                        this.slamRadius = this.size * 2.6 + 68;
                    } else {
                        var gMoveA = aimToPlayer + (dPlayer > 140 ? this.flankSide * 0.25 : 0);
                        this.x += cos(gMoveA) * moveSpd * stepUnits;
                        this.y += sin(gMoveA) * moveSpd * stepUnits;
                        this.walkPhase += stepUnits * 0.075;
                    }
                }
            } else if (this.aiStyle === "yeti_smash") {
                // YETI / MOLTEN MONSTER: Walk shoulder sway + raised double-arm overhead smash lunge!
                if (this.slamAnim > 0) {
                    this.slamAnim -= stepUnits;
                    var sp = 1 - Math.max(0, this.slamAnim) / Math.max(1, this.slamAnimDur);
                    if (sp < 0.55) {
                        // Slow heavy overhead windup
                        this.x += cos(aimToPlayer) * moveSpd * 0.28 * stepUnits;
                        this.y += sin(aimToPlayer) * moveSpd * 0.28 * stepUnits;
                    } else if (!this.slamDidHit) {
                        // Strike lunge!
                        this.slamDidHit = true;
                        this.aX += cos(aimToPlayer) * 6.5;
                        this.aY += sin(aimToPlayer) * 6.5;
                        var hitCx = this.x + cos(aimToPlayer) * (this.size * 0.85);
                        var hitCy = this.y + sin(aimToPlayer) * (this.size * 0.85);
                        if (dist(hitCx, hitCy, player.x, player.y) < this.atkRange * 0.8 + (player.size || 20)) {
                            applyEnemyMeleeHitToPlayer(this.dmg, this.knockBack * 1.15);
                        }
                        if (typeof spawnChipBurst === "function") {
                            var smashCol = this.type.indexOf("Molten") !== -1 ? [255, 118, 28] : [185, 228, 250];
                            spawnChipBurst(hitCx, hitCy, smashCol, 9, 5.5);
                        }
                    }
                } else {
                    if (dPlayer < this.atkRange + 28 && this.lastAttack <= 0) {
                        this.slamAnim = this.slamAnimDur;
                        this.slamDidHit = false;
                        this.lastAttack = this.reload + 32;
                    }
                    var yMoveA = aimToPlayer + (dPlayer > 120 ? this.flankSide * 0.34 : 0);
                    this.x += cos(yMoveA) * moveSpd * stepUnits;
                    this.y += sin(yMoveA) * moveSpd * stepUnits;
                    this.walkPhase += stepUnits * 0.095;
                }
            } else if (this.aiStyle === "archer") {
                var moveAng = aimToPlayer + this.strafeDir * (Math.PI / 2);
                var spdScale = 0.72;
                if (dPlayer > 360) { moveAng = aimToPlayer + this.strafeDir * 0.3; spdScale = 1.0; }
                else if (dPlayer < 190) { moveAng = aimToPlayer + Math.PI + this.strafeDir * 0.45; spdScale = 0.85; }
                this.x += cos(moveAng) * moveSpd * spdScale * stepUnits;
                this.y += sin(moveAng) * moveSpd * spdScale * stepUnits;

                if (this.lastAttack <= 0 && dPlayer < effAggro * 0.96) {
                    this.bowCharge = Math.min(1, (this.bowCharge || 0) + stepUnits / 58);
                    if (this.bowCharge >= 1) {
                        var shotA = aimToPlayer + random(-this.accruacy, this.accruacy);
                        projectiles.push(new projectile(this.x, this.y, shotA, this.dmg, this.team));
                        this.bowCharge = 0;
                        this.lastAttack = this.reload;
                    }
                } else {
                    this.bowCharge = Math.max(0, (this.bowCharge || 0) - stepUnits * 0.04);
                }
            } else if (this.aiStyle === "healer_caster") {
                var moveAng = aimToPlayer + this.strafeDir * (Math.PI / 2);
                var spdScale = 0.7;
                if (dPlayer > 380) { moveAng = aimToPlayer + this.strafeDir * 0.35; spdScale = 1.0; }
                else if (dPlayer < 215) { moveAng = aimToPlayer + Math.PI + this.strafeDir * 0.4; spdScale = 0.85; }
                this.x += cos(moveAng) * moveSpd * spdScale * stepUnits;
                this.y += sin(moveAng) * moveSpd * spdScale * stepUnits;

                this.healCool -= stepUnits;
                var allyArr = curScene === "adventure" ? npcs : dNpcs;
                var woundedAlly = null;
                if (this.healCool <= 0 && this.healAmt > 0 && Array.isArray(allyArr)) {
                    for (var hi = 0; hi < allyArr.length; hi++) {
                        var cand = allyArr[hi];
                        if (cand && cand.team === this.team && cand.hp > 0 && cand.hp < cand.maxHp * 0.78 && dist(this.x, this.y, cand.x, cand.y) < 480) {
                            woundedAlly = cand;
                            break;
                        }
                    }
                }
                if (woundedAlly) {
                    this.bowCharge = Math.min(1, (this.bowCharge || 0) + stepUnits / 52);
                    if (this.bowCharge >= 1) {
                        for (var hi = 0; hi < allyArr.length; hi++) {
                            var a = allyArr[hi];
                            if (a && a.team === this.team && a.hp > 0 && dist(this.x, this.y, a.x, a.y) < 480) {
                                a.hp = Math.min(a.maxHp, a.hp + this.healAmt);
                            }
                        }
                        spawnNpcHealRing(this.x, this.y, 480);
                        this.bowCharge = 0;
                        this.healCool = this.healCoolMax;
                        this.lastAttack = Math.max(this.lastAttack, 45);
                    }
                } else if (this.lastAttack <= 0 && dPlayer < effAggro * 0.96) {
                    this.bowCharge = Math.min(1, (this.bowCharge || 0) + stepUnits / 55);
                    if (this.bowCharge >= 1) {
                        var castA = aimToPlayer + random(-this.accruacy, this.accruacy);
                        projectiles.push(new projectile(this.x, this.y, castA, this.dmg, this.team));
                        this.bowCharge = 0;
                        this.lastAttack = this.reload;
                    }
                } else {
                    this.bowCharge = Math.max(0, (this.bowCharge || 0) - stepUnits * 0.04);
                }
            } else if (this.aiStyle !== "slime") {
                // Bosses & generic bruisers: ALL 4 Bosses stand still during telegraph actionLockUntil!
                if (!bossActionLocked) {
                    if (dPlayer < this.atkRange && this.lastAttack <= 0) {
                        applyEnemyMeleeHitToPlayer(this.dmg, this.knockBack);
                        this.lastAttack = this.reload;
                    }
                    this.x += cos(this.r + this.rChange * 0.25) * moveSpd * stepUnits;
                    this.y += sin(this.r + this.rChange * 0.25) * moveSpd * stepUnits;
                    this.walkPhase += stepUnits * 0.08;
                }
            }
        }
    } else {
        this.bowCharge = Math.max(0, (this.bowCharge || 0) - stepUnits * 0.05);
        this.swingOff = lerp(this.swingOff || restOff, restOff, 0.16);
        this.golemState = "idle";
        this.jumpZ = 0;
        this.slamAnim = 0;
    }

    // Legacy & biome population counters
    if (this.team !== "ally") {
        if (this.type == "Slime Lv. 1") slimes += 1;
        else if (this.type == "Slime Lv. 2") slimes2 += 1;
        else if (this.type == "Slime Lv. 3") slimes3 += 1;
        else if (this.type == "Goblin") Goblins += 1;
        else if (this.type == "GoblinBoss") GoblinBoss += 1;
        else if (this.type == "ghost") ghosts += 1;
        else if (this.type == "Rock Giant Lv. 1") rockGiants += 1;
        else if (this.type == "Molten Monster") moltenMonsters += 1;
        else if (this.type == "KingSlime Lv. 1") kingSlimes += 1;
        else if (this.type == "Rock Person Lv. 1") rockPeople += 1;
        else if (this.type == "Orc") orcs += 1;
        else if (this.type == "Yeti") yetis += 1;
        else if (this.type == "Snowman") snowmen += 1;
        else if (this.type == "Elf") elves += 1;
        else if (this.type == "Elf Warrior") swordElves += 1;
        else if (this.type == "Forest Beetle" && typeof forestBeetles !== "undefined") forestBeetles += 1;
        else if (this.type == "Treant" && typeof treants !== "undefined") treants += 1;
        else if (this.type == "Forest Druid" && typeof forestDruids !== "undefined") forestDruids += 1;
        else if (this.type.indexOf("Dungeon ") === 0) eD += 1;
    } else {
        if (this.type.indexOf("Slime") !== -1) allySlimes += 1;
        else if (this.type === "Guard") guards += 1;
    }

    if (this.type.indexOf("Slime") !== -1 && !this.returningHome) {
        this.jumpCool -= stepUnits;
        if (this.jumpCool <= 0) {
            if (!playerInvisible && dPlayer < effAggro) {
                var hopSpd = moveSpd * 0.9;
                if (this.closest[0] < this.x) this.aX -= hopSpd;
                else this.aX += hopSpd;
                if (this.closest[1] < this.y) this.aY -= hopSpd;
                else this.aY += hopSpd;
            } else {
                this.aX += random(-moveSpd * 0.35, moveSpd * 0.35);
                this.aY += random(-moveSpd * 0.35, moveSpd * 0.35);
            }
            this.jumpCool = (this.type === "KingSlime Lv. 1" ? 200 : 140) + random(-15, 15);
        }
        // Slime melee hit when touching player
        if (hasP && !playerInvisible && this.team !== "ally" && dPlayer < this.atkRange && this.lastAttack <= 0) {
            applyEnemyMeleeHitToPlayer(this.dmg, this.knockBack);
            this.lastAttack = this.reload;
        }
    }

    this.lastAttack -= stepUnits;
    this.playerHit -= 1;
    this.closest[2] = effAggro;
    if (hasP && this.player && this.player.hp <= 0 && this.type !== "Guard") this.player = player;
};

npc.prototype.collide = function(n, i, j) {
    if (typeof window !== "undefined" && window.mp && window.mp.isOnline()) return;
    if (!n) return;
    if ((this.type == "Guard" && dist(n.x, n.y, 0, 0) < this.range) || (dist(n.x, n.y, this.x, this.y) < this.range && this.type !== "Guard")) {
        if (this.team !== n.team) this.player = n;
        if (dist(n.x, n.y, this.x, this.y) < this.size + n.size + 20) {
            if (dist(n.x, n.y, this.x, this.y) < this.size + n.size) {
                n.x += (n.x - this.x) / 15;
                n.y += (n.y - this.y) / 15;
                this.x += (this.x - n.x) / 15;
                this.y += (this.y - n.y) / 15;
            }
            if (this.team !== n.team && dist(n.x, n.y, this.x, this.y) < this.closest[2]) {
                this.closest[2] = dist(n.x, n.y, this.x, this.y);
                this.player = (typeof npcs !== "undefined" && npcs[j]) || n;
            }
            if (this.team !== n.team) {
                if (this.lastAttack <= 0 && dist(n.x, n.y, this.x, this.y) < this.atkRange && this.dmgWay == "hit") {
                    var r = atan2(this.y - n.y, this.x - n.x);
                    n.hp -= this.dmg;
                    n.aX = -cos(r) * this.knockBack * 0.55;
                    n.aY = -sin(r) * this.knockBack * 0.55;
                    this.lastAttack = this.reload;
                }
                if (n.lastAttack <= 0 && dist(n.x, n.y, this.x, this.y) < n.atkRange && n.dmgWay == "hit") {
                    var r = atan2(this.y - n.y, this.x - n.x);
                    this.hp -= n.dmg;
                    this.aX = cos(r) * n.knockBack * 0.55;
                    this.aY = sin(r) * n.knockBack * 0.55;
                    n.lastAttack = n.reload;
                }
            }
        }
    }
};
