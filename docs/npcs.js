// =========================================================
// NPCS, ENEMIES & DUNGEON BOSSES — BALANCED 5-TIER STATS
// + STANDARDIZED GEOMETRIC MODELS & ANIMATIONS
// =========================================================

var NPC_BALANCED_DEFS = {
    // Tier 1: Plains
    "Guard":                  { hp: 140,   dmgWay: "hit",   dmg: 18,  size: 16, reload: 28,  spd: 1.5, range: 500,  atkRange: 72,  exp: 0,    weight: 0.95, knockBack: 2,  gems: 0,    blockChance: 0,  aiStyle: "strafe_melee", weapon: "Long Sword" },
    "Slime Lv. 1":            { hp: 45,    dmgWay: "hit",   dmg: 8,   size: 16, reload: 55,  spd: 4.6, range: 500,  atkRange: 48,  exp: 25,   weight: 0.95, jumpCool: 100, knockBack: 3,  gems: 18,   blockChance: 0,  aiStyle: "slime" },
    "Slime Lv. 2":            { hp: 160,   dmgWay: "hit",   dmg: 24,  size: 24, reload: 35,  spd: 7.5, range: 900,  atkRange: 76,  exp: 45,   weight: 0.94, jumpCool: 85,  knockBack: 5,  gems: 35,   blockChance: 1,  aiStyle: "slime" },
    "Slime Lv. 3":            { hp: 500,   dmgWay: "hit",   dmg: 60,  size: 24, reload: 30,  spd: 8.2, range: 950,  atkRange: 80,  exp: 90,   weight: 0.94, jumpCool: 80,  knockBack: 6,  gems: 75,   blockChance: 2,  aiStyle: "slime" },
    "Slime Lv. 4":            { hp: 1400,  dmgWay: "hit",   dmg: 135, size: 28, reload: 28,  spd: 8.6, range: 1000, atkRange: 96,  exp: 220,  weight: 0.94, jumpCool: 75,  knockBack: 6,  gems: 180,  blockChance: 2,  aiStyle: "slime" },
    "Slime Lv. 5":            { hp: 3800,  dmgWay: "hit",   dmg: 300, size: 52, reload: 28,  spd: 10.2,range: 1050, atkRange: 145, exp: 520,  weight: 0.94, jumpCool: 90,  knockBack: 8,  gems: 450,  blockChance: 3,  aiStyle: "slime" },
    "KingSlime Lv. 1":        { hp: 380,   dmgWay: "hit",   dmg: 24,  size: 36, reload: 45,  spd: 10.5,range: 1100, atkRange: 96,  exp: 160,  weight: 0.93, jumpCool: 90,  knockBack: 9,  gems: 180,  blockChance: 3,  aiStyle: "slime" },
    "Wolf":                   { hp: 75,    dmgWay: "hit",   dmg: 14,  size: 17, reload: 42,  spd: 2.75,range: 780,  atkRange: 48,  exp: 34,   weight: 0.94, knockBack: 4,  gems: 26,   blockChance: 3,  aiStyle: "pack_hunter" },
    "Alpha Wolf":             { hp: 240,   dmgWay: "hit",   dmg: 26,  size: 24, reload: 38,  spd: 2.95,range: 880,  atkRange: 62,  exp: 95,   weight: 0.93, knockBack: 7,  gems: 85,   blockChance: 6,  aiStyle: "pack_hunter" },

    // Tier 2: Desert, Camps & Desert Dungeon
    "Goblin":                 { hp: 160,   dmgWay: "hit",   dmg: 22,  size: 20, reload: 42,  spd: 2.1, range: 760,  atkRange: 84,  exp: 55,   weight: 0.96, knockBack: 5,  gems: 45,   blockChance: 8,  aiStyle: "strafe_melee", weapon: "Iron Sword" },
    "Goblin Archer":          { hp: 140,   dmgWay: "shoot", dmg: "goblin arrow", size: 19, reload: 92, spd: 1.9, range: 1050, atkRange: 300, exp: 60, weight: 0.95, knockBack: 4, gems: 52, blockChance: 5, accuracy: 0.08, aiStyle: "archer" },
    "Goblin Shaman":          { hp: 170,   dmgWay: "shoot", dmg: "shaman bolt",  size: 20, reload: 98, spd: 1.65,range: 1050, atkRange: 320, exp: 78, weight: 0.95, knockBack: 4, gems: 68, blockChance: 6, accuracy: 0.06, aiStyle: "healer_caster", healAmt: 75, healCool: 260 },
    "Raider":                 { hp: 290,   dmgWay: "hit",   dmg: 32,  size: 22, reload: 44,  spd: 2.35,range: 860,  atkRange: 96,  exp: 100,  weight: 0.95, knockBack: 7,  gems: 90,   blockChance: 12, aiStyle: "strafe_melee", weapon: "Steel Greatsword" },
    "Orc":                    { hp: 320,   dmgWay: "hit",   dmg: 36,  size: 25, reload: 50,  spd: 2.35,range: 700,  atkRange: 102, exp: 95,   weight: 0.96, knockBack: 8,  gems: 85,   blockChance: 12, aiStyle: "strafe_melee", weapon: "Penatrator" },
    "Rock Person Lv. 1":      { hp: 480,   dmgWay: "hit",   dmg: 44,  size: 30, reload: 65,  spd: 1.7, range: 850,  atkRange: 88,  exp: 140,  weight: 0.92, knockBack: 10, gems: 120,  blockChance: 15, aiStyle: "bruiser" },
    "GoblinBoss":             { hp: 1200,  dmgWay: "hit",   dmg: 55,  size: 38, reload: 55,  spd: 2.5, range: 850,  atkRange: 112, exp: 420,  weight: 0.94, knockBack: 11, gems: 520,  blockChance: 18, aiStyle: "strafe_melee", weapon: "Dagmor" },
    "Rock Giant Lv. 1":       { hp: 1600,  dmgWay: "hit",   dmg: 68,  size: 54, reload: 85,  spd: 1.9, range: 950,  atkRange: 125, exp: 580,  weight: 0.90, knockBack: 14, gems: 720,  blockChance: 22, aiStyle: "bruiser" },
    "Dungeon Goblin":         { hp: 240,   dmgWay: "hit",   dmg: 30,  size: 20, reload: 42,  spd: 1.95,range: 780,  atkRange: 84,  exp: 80,   weight: 0.96, knockBack: 6,  gems: 65,   blockChance: 10, aiStyle: "strafe_melee", weapon: "Iron Sword" },
    "Dungeon Goblin Boss":    { hp: 2200,  dmgWay: "hit",   dmg: 65,  size: 46, reload: 52,  spd: 2.2, range: 1100, atkRange: 105, exp: 750,  weight: 0.94, knockBack: 12, gems: 900,  blockChance: 20, aiStyle: "boss" },

    // Tier 3: Snow & Snow Cavern
    "ghost":                  { hp: 650,   dmgWay: "hit",   dmg: 52,  size: 24, reload: 32,  spd: 2.9, range: 850,  atkRange: 56,  exp: 185,  weight: 0.96, knockBack: 5,  gems: 160,  blockChance: 8,  aiStyle: "pack_hunter" },
    "Frost Wolf":             { hp: 480,   dmgWay: "hit",   dmg: 52,  size: 22, reload: 38,  spd: 3.1, range: 960,  atkRange: 58,  exp: 165,  weight: 0.93, knockBack: 7,  gems: 150,  blockChance: 6,  aiStyle: "pack_hunter" },
    "Frost Mage":             { hp: 640,   dmgWay: "shoot", dmg: "frost bolt", size: 23, reload: 94, spd: 1.7, range: 1200, atkRange: 340, exp: 235, weight: 0.94, knockBack: 6, gems: 215, blockChance: 8, accuracy: 0.06, aiStyle: "healer_caster", healAmt: 240, healCool: 260 },
    "Snowman":                { hp: 580,   dmgWay: "shoot", dmg: "snowball",  size: 22, reload: 82,  spd: 1.4, range: 1200, atkRange: 280, exp: 195,  weight: 0.95, knockBack: 7,  gems: 175,  blockChance: 5,  accuracy: 0.09, aiStyle: "archer" },
    "Yeti":                   { hp: 950,   dmgWay: "hit",   dmg: 74,  size: 32, reload: 65,  spd: 1.8, range: 750,  atkRange: 78,  exp: 265,  weight: 0.94, knockBack: 9,  gems: 240,  blockChance: 12, aiStyle: "bruiser" },
    "Dungeon Snowman":        { hp: 720,   dmgWay: "shoot", dmg: "snowball2", size: 24, reload: 74,  spd: 1.4, range: 1300, atkRange: 280, exp: 230,  weight: 0.95, knockBack: 8,  gems: 210,  blockChance: 8,  accuracy: 0.08, aiStyle: "archer" },
    "Dungeon Yeti":           { hp: 1100,  dmgWay: "hit",   dmg: 80,  size: 36, reload: 62,  spd: 1.9, range: 1200, atkRange: 84,  exp: 290,  weight: 0.94, knockBack: 10, gems: 265,  blockChance: 14, aiStyle: "bruiser" },
    "Dungeon Yeti Boss":      { hp: 6500,  dmgWay: "hit",   dmg: 115, size: 62, reload: 65,  spd: 2.2, range: 1400, atkRange: 135, exp: 2200, weight: 0.90, knockBack: 15, gems: 2600, blockChance: 20, aiStyle: "boss" },

    // Tier 4: Elf Forest & Heart of the Tree
    "Elf":                    { hp: 1600,  dmgWay: "shoot", dmg: "elf arrow", size: 24, reload: 84,  spd: 2.0, range: 1300, atkRange: 340, exp: 480,  weight: 0.93, knockBack: 8,  gems: 420,  blockChance: 6,  accuracy: 0.05, aiStyle: "archer" },
    "Elf Warrior":            { hp: 2400,  dmgWay: "hit",   dmg: 145, size: 26, reload: 48,  spd: 2.3, range: 1200, atkRange: 108, exp: 640,  weight: 0.93, knockBack: 10, gems: 580,  blockChance: 14, aiStyle: "strafe_melee", weapon: "Mythril Katana" },
    "Elf Mystic":             { hp: 1900,  dmgWay: "shoot", dmg: "spirit orb",size: 24, reload: 88,  spd: 1.95,range: 1300, atkRange: 360, exp: 580,  weight: 0.93, knockBack: 8,  gems: 520,  blockChance: 9,  accuracy: 0.05, aiStyle: "healer_caster", healAmt: 620, healCool: 250 },
    "Dungeon Elf":            { hp: 2000,  dmgWay: "shoot", dmg: "elf arrow", size: 26, reload: 84,  spd: 1.9, range: 1300, atkRange: 340, exp: 560,  weight: 0.93, knockBack: 8,  gems: 500,  blockChance: 8,  accuracy: 0.05, aiStyle: "archer" },
    "Dungeon Elf Warrior":    { hp: 2800,  dmgWay: "hit",   dmg: 155, size: 28, reload: 48,  spd: 2.3, range: 1200, atkRange: 112, exp: 720,  weight: 0.93, knockBack: 11, gems: 650,  blockChance: 15, aiStyle: "strafe_melee", weapon: "Mythril Katana" },
    "Dungeon Elf Boss":       { hp: 16000, dmgWay: "hit",   dmg: 200, size: 60, reload: 58,  spd: 2.3, range: 1400, atkRange: 140, exp: 5200, weight: 0.86, knockBack: 14, gems: 6200, blockChance: 22, aiStyle: "boss" },

    // Tier 5: Molten Lands & Volcanic Caldera
    "Molten Monster":         { hp: 5200,  dmgWay: "hit",   dmg: 240, size: 38, reload: 64,  spd: 2.4, range: 1200, atkRange: 104, exp: 1250, weight: 0.88, knockBack: 10, gems: 1150, blockChance: 22, aiStyle: "bruiser" },
    "Dungeon Molten Monster": { hp: 6200,  dmgWay: "hit",   dmg: 270, size: 40, reload: 62,  spd: 2.4, range: 1300, atkRange: 112, exp: 1480, weight: 0.88, knockBack: 11, gems: 1350, blockChance: 24, aiStyle: "bruiser" },
    "Dungeon Molten Boss":    { hp: 38000, dmgWay: "hit",   dmg: 340, size: 64, reload: 68,  spd: 2.4, range: 1500, atkRange: 148, exp: 12000,weight: 0.86, knockBack: 16, gems: 14000,blockChance: 26, aiStyle: "boss" },
    "Soldier":                { hp: 400,   dmgWay: "shoot", dmg: "arrow",     size: 22, reload: 70,  spd: 2.0, range: 600,  atkRange: 260, exp: 0,    weight: 0.95, knockBack: 5,  gems: 0,    blockChance: 15, aiStyle: "archer" }
};

var npcHealRings = [];

function spawnNpcHealRing(x, y, radius) {
    npcHealRings.push({ x: x, y: y, radius: radius || 340, life: 30, maxLife: 30 });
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
}

function drawNpcBow(sx, sy, s, aimA, charge, bowCol, arrowCol) {
    var pull = constrain(charge || 0, 0, 1);
    var bx = sx + cos(aimA) * s * 0.85;
    var by = sy + sin(aimA) * s * 0.85;
    var bowR = s * 0.92;
    // Bowstring pulled back dynamically as archer loads & draws!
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

    // Outlined wooden/emerald bow stave
    strokeWeight(7);
    stroke(0, 0, 0);
    eArc(bx, by, bowR, bowR, aimA - 1.15, aimA + 1.15);
    strokeWeight(4);
    stroke(bowCol[0], bowCol[1], bowCol[2]);
    eArc(bx, by, bowR, bowR, aimA - 1.15, aimA + 1.15);

    // Visible nocked arrow sliding back during bow load!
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
}

function drawNpcStaff(sx, sy, s, aimA, charge, orbCol) {
    var glow = constrain(charge || 0, 0, 1);
    var h1x = sx + cos(aimA + 0.55) * s * 1.15;
    var h1y = sy + sin(aimA + 0.55) * s * 1.15;
    var tipX = h1x + cos(aimA) * s * 1.55;
    var tipY = h1y + sin(aimA) * s * 1.55;
    drawOutlinedLine(h1x - cos(aimA) * s * 0.5, h1y - sin(aimA) * s * 0.5, tipX, tipY, 5, [118, 76, 40]);
    if (glow > 0.08) {
        fill(orbCol[0], orbCol[1], orbCol[2], 0.25 + glow * 0.45);
        ellipse(tipX, tipY, s * (0.45 + glow * 0.48), s * (0.45 + glow * 0.48), 0);
    }
    drawOutlinedCircle(tipX, tipY, s * (0.28 + glow * 0.14), orbCol, 1, 2.5);
}

function drawNpcHeldWeapon(worldX, worldY, aimA, weaponId, swingOff) {
    var wepAng = aimA + (swingOff || 0);
    if (typeof drawPlayerWeapon === "function" && weaponId) {
        drawPlayerWeapon(worldX, worldY, wepAng, weaponId, true, 1);
    }
}

function npc(x, y, type, team) {
    this.x = x;
    this.y = y;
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

    this.player = player;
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
    this.flankAngle = (Math.random() - 0.5) * 1.4;
    this.pounceCool = 70 + Math.random() * 60;
    this.swingOff = 0;
    this.swingTimer = 0;
    this.swingSide = 1;
    this.swingDidHit = false;
    this.bowCharge = 0;
    this.netSwingOff = 0;
    this.netBowCharge = 0;
    this.hitFlash = 0;
    this.critFlash = 0;
    this.bossCastAnim = 0;
    this.animSeed = Math.random() * 100;
    this.meleeInvulnUntil = 0;
    this._lastLocalHitAt = 0;
    this._pendingHitSeq = 0;
}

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
    var ex1 = sx + cos(ang - 0.45) * s * 0.56;
    var ey1 = sy + sin(ang - 0.45) * s * 0.56;
    var ex2 = sx + cos(ang + 0.45) * s * 0.56;
    var ey2 = sy + sin(ang + 0.45) * s * 0.56;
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

npc.prototype.draw = function() {
    if (!window.mp || !window.mp.isOnline()) {
        this.r = atan2(this.player.y - this.y, this.player.x - this.x);
    }
    if (this.player == undefined) this.player = player;

    var sx = this.x - cam.x;
    var sy = this.y - cam.y;
    var s = this.size;
    var t = Date.now() * 0.005 + (this.animSeed || 0);
    var bob = Math.sin(t) * 2.2;
    var ang = this.r + this.rChange * 0.35;
    var vel = Math.hypot(this.aX || 0, this.aY || 0);
    var castPulse = this.bossCastAnim > 0 ? Math.sin(Date.now() * 0.025) * 0.5 + 0.5 : 0;

    // ---------------------------------------------------------
    // 1. SLIMES (Bouncy squash-and-stretch + standardized outline & eyes)
    // ---------------------------------------------------------
    if (this.type.indexOf("Slime") !== -1) {
        var stretch = constrain(vel * 0.032, 0, 0.28);
        var rx = s * (1 + stretch * 0.5 - Math.sin(t * 1.4) * 0.05);
        var ry = s * 1.48 * (1 - stretch * 0.35 + Math.sin(t * 1.4) * 0.06);
        var bodyCol = [225, 52, 52];
        if (this.team === "ally") bodyCol = [48, 118, 240];
        else if (this.type === "Slime Lv. 3") bodyCol = [240, 124, 30];
        else if (this.type === "KingSlime Lv. 1") bodyCol = [215, 38, 62];

        drawNpcShadow(sx, sy + 2, s);
        fill(0, 0, 0);
        arc(sx, sy + s * 0.45 + 2, rx + 3, ry + 5, -Math.PI, 0);
        fill(bodyCol[0], bodyCol[1], bodyCol[2], 0.85);
        arc(sx, sy + s * 0.45, rx, ry, -Math.PI, 0);
        // Cute standardized eyes
        var lookX = cos(this.r) * s * 0.22;
        fill(0, 0, 0);
        ellipse(sx + lookX - s * 0.28, sy - s * 0.1, Math.max(2.2, s * 0.14), Math.max(2.2, s * 0.14), 0);
        ellipse(sx + lookX + s * 0.28, sy - s * 0.1, Math.max(2.2, s * 0.14), Math.max(2.2, s * 0.14), 0);

        // Golden Crown for KingSlime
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
    // 2. BOSS 1 — CHARLIE, WARLORD OF THE SANDS (Desert Dungeon Boss)
    // ---------------------------------------------------------
    else if (this.type === "Dungeon Goblin Boss") {
        var enraged = this.hp < this.maxHp * 0.5;
        drawNpcShadow(sx, sy + 4, s * 1.15);
        if (this.bossCastAnim > 0) {
            strokeWeight(4);
            stroke(255, 65, 40, 0.4 + castPulse * 0.45);
            eEllipse(sx, sy, s + 16 + castPulse * 8, s + 16 + castPulse * 8, 0);
        }

        // Flowing crimson desert cape behind boss
        var backA = this.r + Math.PI;
        if (typeof drawRotatedBox === "function") {
            drawRotatedBox(sx + cos(backA) * s * 0.72, sy + sin(backA) * s * 0.72, s * 0.95, s * 1.15, this.r + Math.sin(t * 1.5) * 0.12, [158, 36, 32], 1, 3, 0);
        }

        // Giant notched Sand Cleaver (winds back cleanly during attack windup!)
        var swingOff = this.bossCastAnim > 0 ? (-0.95 - castPulse * 0.35) : (Math.sin(t * 1.6) * 0.18);
        var wAng = this.r + 0.55 + swingOff;
        var handX = sx + cos(this.r + 0.75) * s * 1.25;
        var handY = sy + sin(this.r + 0.75) * s * 1.25 + bob * 0.5;
        var tipX = handX + cos(wAng) * s * 2.1;
        var tipY = handY + sin(wAng) * s * 2.1;
        drawOutlinedLine(handX, handY, tipX, tipY, 13, enraged ? [230, 120, 40] : [188, 178, 162]);
        if (typeof drawRotatedBox === "function") {
            drawRotatedBox(handX + cos(wAng) * s * 1.55, handY + sin(wAng) * s * 1.55, s * 0.85, s * 0.5, wAng, enraged ? [245, 145, 45] : [205, 195, 180], 1, 3, 0);
        }

        // Bronze armored shoulders & goblin hands
        drawOutlinedCircle(handX, handY, s * 0.34, [62, 168, 42], 1, 3);
        drawOutlinedCircle(sx + cos(this.r - 0.75) * s * 1.22, sy + sin(this.r - 0.75) * s * 1.22 - bob * 0.5, s * 0.34, [62, 168, 42], 1, 3);

        // Main body + Bronze pauldrons + Warlord Horned Crown
        drawOutlinedCircle(sx, sy + bob * 0.4, s, [58, 164, 38], 1, 3);
        var perp = this.r + Math.PI / 2;
        if (typeof drawRotatedBox === "function") {
            drawRotatedBox(sx + cos(perp) * s * 0.78, sy + sin(perp) * s * 0.78 + bob * 0.4, s * 0.58, s * 0.48, this.r, [196, 132, 38], 1, 3, 0);
            drawRotatedBox(sx - cos(perp) * s * 0.78, sy - sin(perp) * s * 0.78 + bob * 0.4, s * 0.58, s * 0.48, this.r, [196, 132, 38], 1, 3, 0);
        }
        // Golden helmet ridge & horns
        fill(0, 0, 0);
        arc(sx, sy - 4 + bob * 0.4, s * 0.88, s * 0.78, -Math.PI, 0);
        fill(228, 176, 44);
        arc(sx, sy - 7 + bob * 0.4, s * 0.78, s * 0.68, -Math.PI, 0);
        drawOutlinedLine(sx - s * 0.6, sy - s * 0.55 + bob * 0.4, sx - s * 1.05, sy - s * 1.05 + bob * 0.4, 6, [235, 225, 195]);
        drawOutlinedLine(sx + s * 0.6, sy - s * 0.55 + bob * 0.4, sx + s * 1.05, sy - s * 1.05 + bob * 0.4, 6, [235, 225, 195]);
        drawHumanoidEyes(sx, sy + bob * 0.4, s, this.r, enraged ? [255, 230, 50] : [235, 35, 35]);
    }

    // ---------------------------------------------------------
    // 3. BOSS 2 — TIMOTHY, FROST YETI KING (Snow Cavern Boss)
    // ---------------------------------------------------------
    else if (this.type === "Dungeon Yeti Boss") {
        var enraged = this.hp < this.maxHp * 0.5;
        drawNpcShadow(sx, sy + 6, s * 1.2);
        if (this.bossCastAnim > 0) {
            strokeWeight(4);
            stroke(110, 225, 255, 0.45 + castPulse * 0.45);
            eEllipse(sx, sy, s + 18 + castPulse * 10, s + 18 + castPulse * 10, 0);
        }

        // Giant pounding frost fists (raise high & shake during Avalanche/Fissure windup!)
        var pound = this.bossCastAnim > 0 ? (-18 - castPulse * 14) : (Math.sin(t * 2.1) * 8);
        var perp = this.r + Math.PI / 2;
        var lfx = sx + cos(this.r) * s * 0.6 + cos(perp) * s * 1.25;
        var lfy = sy + sin(this.r) * s * 0.6 + sin(perp) * s * 1.25 + pound;
        var rfx = sx + cos(this.r) * s * 0.6 - cos(perp) * s * 1.25;
        var rfy = sy + sin(this.r) * s * 0.6 - sin(perp) * s * 1.25 - pound * 0.6;
        if (typeof drawRotatedBox === "function") {
            drawRotatedBox(lfx, lfy, s * 0.72, s * 0.68, this.r + 0.25, [150, 215, 245], 1, 3, 0);
            drawRotatedBox(rfx, rfy, s * 0.72, s * 0.68, this.r - 0.25, [150, 215, 245], 1, 3, 0);
            // Layered frost shoulder plates
            drawRotatedBox(sx + cos(perp) * s * 0.78, sy + sin(perp) * s * 0.78 + bob * 0.5, s * 0.65, s * 0.82, this.r + 0.15, [190, 224, 242], 1, 3, 0);
            drawRotatedBox(sx - cos(perp) * s * 0.78, sy - sin(perp) * s * 0.78 + bob * 0.5, s * 0.65, s * 0.82, this.r - 0.15, [190, 224, 242], 1, 3, 0);
        }

        // Massive shaggy Yeti King body
        drawOutlinedCircle(sx, sy + bob * 0.5, s, [222, 236, 246], 1, 3);
        drawOutlinedCircle(sx, sy + bob * 0.5, s * 0.72, [238, 246, 252], 1, 2);

        // Jagged Cyan Ice Crown
        var cy = sy - s * 0.78 + bob * 0.5;
        if (typeof drawRotatedBox === "function") {
            drawRotatedBox(sx - 20, cy + 4, 16, 26, -0.22, [95, 212, 252], 1, 3, 0);
            drawRotatedBox(sx + 20, cy + 4, 16, 26,  0.22, [95, 212, 252], 1, 3, 0);
            drawRotatedBox(sx,      cy - 4, 18, 34,  0,    [145, 232, 255], 1, 3, 0);
        }
        drawHumanoidEyes(sx, sy + bob * 0.5, s * 0.9, this.r, enraged ? [255, 70, 70] : [55, 200, 255]);
    }

    // ---------------------------------------------------------
    // 4. BOSS 3 — ELDER TREE GUARDIAN (Heart of the Tree Boss!)
    // ---------------------------------------------------------
    else if (this.type === "Dungeon Elf Boss") {
        var enraged = this.hp < this.maxHp * 0.5;
        var rotSpin = Date.now() * 0.0009;
        drawNpcShadow(sx, sy + 8, s * 1.25);
        if (this.bossCastAnim > 0) {
            strokeWeight(4);
            stroke(64, 240, 148, 0.45 + castPulse * 0.45);
            eEllipse(sx, sy, s + 20 + castPulse * 12, s + 20 + castPulse * 12, 0);
        }

        // Radiating twisted root/branch limbs (exact world tree branch style!)
        for (var b = 0; b < 6; b++) {
            var ba = rotSpin * 0.6 + (b / 6) * Math.PI * 2;
            var reach = s * (1.38 + (this.bossCastAnim > 0 ? castPulse * 0.25 : Math.sin(t + b) * 0.08));
            drawOutlinedLine(sx + cos(ba) * s * 0.5, sy + sin(ba) * s * 0.5, sx + cos(ba) * reach, sy + sin(ba) * reach, 10, [82, 52, 32]);
        }

        // Bark-armored geometric square core
        if (typeof drawRotatedBox === "function") {
            drawRotatedBox(sx, sy + bob * 0.4, s * 1.55, s * 1.55, Math.PI / 4 + Math.sin(t * 0.5) * 0.06, [74, 48, 30], 1, 3, 0);
            drawRotatedBox(sx, sy + bob * 0.4, s * 1.32, s * 1.32, Math.sin(t * 0.4) * 0.05, [94, 62, 38], 1, 3, 0);

            // Orbiting rotated emerald canopy leaf squares (matching world trees!)
            for (var lf = 0; lf < 6; lf++) {
                var la = -rotSpin + (lf / 6) * Math.PI * 2;
                var lr = s * 1.15;
                var col = (lf % 2 === 0) ? [28, 168, 96] : [18, 124, 72];
                drawRotatedBox(sx + cos(la) * lr, sy + sin(la) * lr + bob * 0.3, 28, 26, la + 0.35, col, 0.95, 3, 0);
            }

            // Glowing pulsing Emerald Heart Crystal at center!
            var heartPulse = 1 + Math.sin(Date.now() * 0.006) * 0.12 + (this.bossCastAnim > 0 ? 0.2 : 0);
            drawRotatedBox(sx, sy + bob * 0.4, 34 * heartPulse, 34 * heartPulse, Math.PI / 4, enraged ? [140, 255, 100] : [58, 238, 148], 1, 3, 0);
            drawRotatedBox(sx, sy + bob * 0.4, 16 * heartPulse, 16 * heartPulse, Math.PI / 4, [215, 255, 232], 1, 2, 0);
        }
    }

    // ---------------------------------------------------------
    // 5. BOSS 4 — GABE, MAGMA SOVEREIGN (Molten Caldera Boss!)
    // ---------------------------------------------------------
    else if (this.type === "Dungeon Molten Boss") {
        var enraged = this.hp < this.maxHp * 0.5;
        var orbSpin = Date.now() * 0.0016;
        drawNpcShadow(sx, sy + 8, s * 1.3);
        if (this.bossCastAnim > 0) {
            strokeWeight(4);
            stroke(255, 110, 30, 0.5 + castPulse * 0.45);
            eEllipse(sx, sy, s + 22 + castPulse * 12, s + 22 + castPulse * 12, 0);
        }

        // 8 Orbiting rotated volcanic basalt boulders
        if (typeof drawRotatedBox === "function") {
            for (var ob = 0; ob < 8; ob++) {
                var oa = orbSpin + (ob / 8) * Math.PI * 2;
                var orad = s * 1.55 + Math.sin(t * 1.5 + ob) * 10;
                drawRotatedBox(sx + cos(oa) * orad, sy + sin(oa) * orad, 22, 22, oa * 1.4, [52, 36, 44], 1, 3, 0);
                drawRotatedBox(sx + cos(oa) * orad, sy + sin(oa) * orad, 9, 9, oa * 1.4, [255, 118, 24], 1, 0, 0);
            }

            // Heavy molten obsidian fists
            var perp = this.r + Math.PI / 2;
            var fistWave = this.bossCastAnim > 0 ? (14 + castPulse * 12) : Math.sin(t * 1.8) * 6;
            drawRotatedBox(sx + cos(this.r) * s * 0.65 + cos(perp) * (s * 1.15 + fistWave), sy + sin(this.r) * s * 0.65 + sin(perp) * (s * 1.15 + fistWave), 36, 36, this.r + 0.3, [46, 34, 42], 1, 3, 0);
            drawRotatedBox(sx + cos(this.r) * s * 0.65 - cos(perp) * (s * 1.15 + fistWave), sy + sin(this.r) * s * 0.65 - sin(perp) * (s * 1.15 + fistWave), 36, 36, this.r - 0.3, [46, 34, 42], 1, 3, 0);

            // Layered cracked Obsidian Titan Torso + Glowing Pulsing Lava Core
            var corePulse = 1 + Math.sin(Date.now() * 0.008) * 0.1 + (this.bossCastAnim > 0 ? 0.18 : 0);
            drawRotatedBox(sx, sy + bob * 0.35, s * 1.68, s * 1.68, Math.PI / 4, [245, 92, 20], 1, 3, 0);
            drawRotatedBox(sx, sy + bob * 0.35, s * 1.46, s * 1.46, 0, [48, 36, 44], 1, 3, 0);
            drawRotatedBox(sx, sy + bob * 0.35, s * 0.82 * corePulse, s * 0.82 * corePulse, Math.PI / 4, enraged ? [255, 225, 75] : [255, 128, 26], 1, 3, 0);
            drawRotatedBox(sx, sy + bob * 0.35, s * 0.42 * corePulse, s * 0.42 * corePulse, Math.PI / 4, [255, 240, 160], 1, 0, 0);
        }
        drawHumanoidEyes(sx, sy + bob * 0.35, s * 0.78, this.r, [255, 235, 85]);
    }

    // ---------------------------------------------------------
    // 6. REGULAR ENEMIES — STANDARDIZED MODELS + WEAPON SWINGS,
    //    BOW DRAWING, HEALER STAVES & PACK WOLVES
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
        // Wagging tail behind body
        drawOutlinedLine(sx - cos(ang) * s * 0.9, sy - sin(ang) * s * 0.9, sx - cos(ang + wag) * s * 1.85, sy - sin(ang + wag) * s * 1.85, isAlpha ? 7 : 5, earCol);
        // Geometric elongated torso + head + pointed ears + snout
        if (typeof drawRotatedBox === "function") {
            drawRotatedBox(sx - cos(ang) * s * 0.25, sy - sin(ang) * s * 0.25 + bob * 0.4, s * 1.85, s * 1.12, ang, furCol, 1, 3, 0);
            drawRotatedBox(sx + cos(ang) * s * 0.72, sy + sin(ang) * s * 0.72 + bob * 0.3, s * 1.05, s * 0.92, ang, furCol, 1, 3, 0);
            drawRotatedBox(sx + cos(ang) * s * 1.28, sy + sin(ang) * s * 1.28 + bob * 0.3, s * 0.56, s * 0.48, ang, earCol, 1, 2.5, 0);
            // Pointed lupine ears
            drawRotatedBox(sx + cos(ang) * s * 0.45 + cos(perp) * s * 0.54, sy + sin(ang) * s * 0.45 + sin(perp) * s * 0.54, s * 0.42, s * 0.32, ang + 0.45, earCol, 1, 2.5, 0);
            drawRotatedBox(sx + cos(ang) * s * 0.45 - cos(perp) * s * 0.54, sy + sin(ang) * s * 0.45 - sin(perp) * s * 0.54, s * 0.42, s * 0.32, ang - 0.45, earCol, 1, 2.5, 0);
        } else {
            drawOutlinedCircle(sx, sy, s, furCol, 1, 3);
        }
        drawHumanoidEyes(sx + cos(ang) * s * 0.55, sy + sin(ang) * s * 0.55 + bob * 0.3, s * 0.62, ang, eyeCol);
    } else if (this.type === "Goblin Archer") {
        var bodyCol = [48, 174, 52];
        drawNpcShadow(sx, sy + 2, s);
        drawNpcBow(sx, sy + bob * 0.3, s, ang, this.bowCharge, [132, 82, 34], [190, 136, 70]);
        drawOutlinedCircle(sx, sy + bob * 0.35, s, bodyCol, 1, 3);
        // Leather hood band
        fill(0, 0, 0);
        arc(sx, sy + bob * 0.35, s * 0.95, s * 0.75, -Math.PI, 0);
        fill(116, 76, 40);
        arc(sx, sy - 2 + bob * 0.35, s * 0.82, s * 0.62, -Math.PI, 0);
        drawHumanoidEyes(sx, sy + bob * 0.35, s * 0.85, ang, [235, 62, 42]);
    } else if (this.type === "Goblin Shaman" || this.type === "Frost Mage" || this.type === "Elf Mystic") {
        var isFrostM = this.type === "Frost Mage";
        var isElfM = this.type === "Elf Mystic";
        var robeCol = isFrostM ? [74, 148, 212] : (isElfM ? [34, 168, 108] : [118, 62, 168]);
        var orbCol = isFrostM ? [115, 226, 255] : (isElfM ? [82, 248, 162] : [182, 86, 245]);
        drawNpcShadow(sx, sy + 2, s);
        drawNpcStaff(sx, sy + bob * 0.3, s, ang, this.bowCharge, orbCol);
        drawOutlinedCircle(sx, sy + bob * 0.35, s, robeCol, 1, 3);
        // Hood / tribal crown accent
        fill(0, 0, 0);
        arc(sx, sy - 2 + bob * 0.35, s * 0.96, s * 0.82, -Math.PI, 0);
        fill(isFrostM ? 186 : (isElfM ? 235 : 52), isFrostM ? 232 : (isElfM ? 205 : 172), isFrostM ? 250 : (isElfM ? 85 : 54));
        arc(sx, sy - 4 + bob * 0.35, s * 0.82, s * 0.68, -Math.PI, 0);
        drawHumanoidEyes(sx, sy + bob * 0.35, s * 0.84, ang, orbCol);
    } else if (this.type === "Raider") {
        drawNpcShadow(sx, sy + 2, s);
        drawNpcHeldWeapon(this.x, this.y, ang, this.weapon || "Steel Greatsword", this.swingOff);
        drawOutlinedCircle(sx, sy + bob * 0.35, s, [196, 152, 114], 1, 3);
        // Crimson desert bandana & iron shoulder guard
        fill(0, 0, 0);
        rect(sx - s * 0.78, sy - s * 0.62 + bob * 0.35, s * 1.56, 9);
        fill(188, 42, 42);
        rect(sx - s * 0.72, sy - s * 0.56 + bob * 0.35, s * 1.44, 5);
        drawHumanoidEyes(sx, sy + bob * 0.35, s * 0.82, ang, [255, 225, 110]);
    } else if (this.type === "Goblin" || this.type === "Dungeon Goblin" || this.type === "GoblinBoss" || this.type === "Orc") {
        var isOrc = this.type === "Orc";
        var isGBoss = this.type === "GoblinBoss";
        var bodyCol = isOrc ? [196, 56, 32] : (this.type === "Dungeon Goblin" ? [48, 162, 42] : [42, 186, 48]);
        drawNpcShadow(sx, sy + 2, s);
        // Same weapon/sword swinging system as the player!
        drawNpcHeldWeapon(this.x, this.y, ang, this.weapon || (isOrc ? "Penatrator" : "Iron Sword"), this.swingOff);
        drawOutlinedCircle(sx, sy + bob * 0.4, s, bodyCol, 1, 3);
        if (isGBoss) {
            fill(0, 0, 0);
            rect(sx - s * 0.65, sy - s * 0.95 + bob * 0.4, s * 1.3, 10);
            fill(228, 180, 42);
            rect(sx - s * 0.58, sy - s * 0.9 + bob * 0.4, s * 1.16, 6);
        }
        drawHumanoidEyes(sx, sy + bob * 0.4, s, ang, [225, 32, 32]);
    } else if (this.type === "Rock Giant Lv. 1" || this.type === "Rock Person Lv. 1") {
        drawNpcShadow(sx, sy + 4, s * 1.15);
        var perp = ang + Math.PI / 2;
        if (typeof drawRotatedBox === "function") {
            drawRotatedBox(sx + cos(ang) * s * 0.5 + cos(perp) * s * 1.15, sy + sin(ang) * s * 0.5 + sin(perp) * s * 1.15 + bob * 0.6, s * 0.65, s * 0.65, ang + 0.2, [118, 118, 124], 1, 3, 0);
            drawRotatedBox(sx + cos(ang) * s * 0.5 - cos(perp) * s * 1.15, sy + sin(ang) * s * 0.5 - sin(perp) * s * 1.15 - bob * 0.6, s * 0.65, s * 0.65, ang - 0.2, [118, 118, 124], 1, 3, 0);
            drawRotatedBox(sx - s * 0.2, sy + bob * 0.3, s * 1.35, s * 1.25, -0.14, [104, 104, 110], 1, 3, 0);
            drawRotatedBox(sx + s * 0.2, sy - s * 0.1 + bob * 0.3, s * 1.25, s * 1.15, 0.16, [132, 132, 138], 1, 3, 0);
        } else {
            drawOutlinedCircle(sx, sy, s, [118, 118, 124], 1, 3);
        }
        drawHumanoidEyes(sx, sy + bob * 0.3, s * 0.72, ang, [248, 185, 55]);
    } else if (this.type === "ghost") {
        var floatY = Math.sin(t * 1.3) * 5;
        fill(0, 0, 0, 0.10);
        ellipse(sx, sy + s * 0.85, s * 0.85, s * 0.3, 0);
        drawOutlinedCircle(sx, sy + floatY, s, [235, 242, 255], 0.42, 2.5);
        drawHumanoidEyes(sx, sy + floatY, s * 0.85, ang, [110, 210, 255]);
    } else if (this.type === "Guard") {
        drawNpcShadow(sx, sy + 2, s);
        drawNpcHeldWeapon(this.x, this.y, ang, this.weapon || "Long Sword", this.swingOff);
        drawOutlinedCircle(sx, sy, s, [45, 95, 215], 1, 3);
    } else if (this.type === "Yeti" || this.type === "Dungeon Yeti") {
        drawNpcShadow(sx, sy + 3, s * 1.08);
        var perp = ang + Math.PI / 2;
        var f1x = sx + cos(ang) * s * 0.45 + cos(perp) * s * 1.15;
        var f1y = sy + sin(ang) * s * 0.45 + sin(perp) * s * 1.15 + bob * 0.8;
        var f2x = sx + cos(ang) * s * 0.45 - cos(perp) * s * 1.15;
        var f2y = sy + sin(ang) * s * 0.45 - sin(perp) * s * 1.15 - bob * 0.8;
        drawOutlinedCircle(f1x, f1y, s * 0.38, [186, 216, 236], 1, 3);
        drawOutlinedCircle(f2x, f2y, s * 0.38, [186, 216, 236], 1, 3);
        drawOutlinedCircle(sx, sy + bob * 0.4, s, [215, 232, 244], 1, 3);
        drawHumanoidEyes(sx, sy + bob * 0.4, s * 0.85, ang, [65, 188, 245]);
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
        drawNpcBow(sx, sy + bob * 0.3, s, ang, this.bowCharge, [142, 88, 36], [72, 225, 132]);
        drawOutlinedCircle(sx, sy + bob * 0.35, s, col, 1, 3);
        drawHumanoidEyes(sx, sy + bob * 0.35, s * 0.82, ang, [235, 255, 160]);
    } else if (this.type === "Elf Warrior" || this.type === "Dungeon Elf Warrior") {
        var col = this.type === "Dungeon Elf Warrior" ? [24, 146, 72] : [32, 176, 84];
        drawNpcShadow(sx, sy + 2, s);
        drawNpcHeldWeapon(this.x, this.y, ang, this.weapon || "Mythril Katana", this.swingOff);
        drawOutlinedCircle(sx, sy + bob * 0.4, s, col, 1, 3);
        drawHumanoidEyes(sx, sy + bob * 0.4, s * 0.85, ang, [235, 255, 160]);
    } else if (this.type === "Molten Monster" || this.type === "Dungeon Molten Monster") {
        var spin = Date.now() * 0.002 + (this.animSeed || 0);
        drawNpcShadow(sx, sy + 4, s * 1.12);
        if (typeof drawRotatedBox === "function") {
            for (var k = 0; k < 4; k++) {
                var oa = spin + (k / 4) * Math.PI * 2;
                var r = s * 1.35;
                drawRotatedBox(sx + cos(oa) * r, sy + sin(oa) * r, 15, 15, oa, [66, 44, 52], 1, 2.5, 0);
            }
            drawRotatedBox(sx, sy + bob * 0.4, s * 1.48, s * 1.48, Math.PI / 4, [235, 108, 22], 1, 3, 0);
            drawRotatedBox(sx, sy + bob * 0.4, s * 1.18, s * 1.18, 0, [56, 38, 46], 1, 3, 0);
            drawRotatedBox(sx, sy + bob * 0.4, s * 0.65, s * 0.65, Math.PI / 4, [255, 168, 42], 1, 2, 0);
        } else {
            drawOutlinedCircle(sx, sy, s, [220, 120, 28], 1, 3);
        }
    } else {
        drawNpcShadow(sx, sy + 2, s);
        drawOutlinedCircle(sx, sy, s, [130, 130, 140], 1, 3);
    }

    // Hit flash + Crit ring
    if (this.hitFlash > 0) {
        fill(255, 255, 255, 0.52);
        ellipse(sx, sy, s, s, 0);
    }
    if (this.critFlash > 0) {
        strokeWeight(3);
        stroke(255, 215, 40, this.critFlash / 10);
        eEllipse(sx, sy, s + (10 - this.critFlash) * 1.5, s + (10 - this.critFlash) * 1.5, 0);
    }

    // Health Bars (Boss bar only shows when near the boss; crisp overhead label for regular mobs)
    var isBoss = this.type === "Dungeon Goblin Boss" || this.type === "Dungeon Yeti Boss" || this.type === "Dungeon Elf Boss" || this.type === "Dungeon Molten Boss";
    if (isBoss) {
        if (dist(this.x, this.y, player.x, player.y) < 1500) {
            if (this.type === "Dungeon Goblin Boss") drawBossHealthBar("Charlie, Warlord of the Sands", this.hp, this.maxHp, [232, 168, 48]);
            else if (this.type === "Dungeon Yeti Boss") drawBossHealthBar("Timothy, Frost Yeti King", this.hp, this.maxHp, [90, 205, 250]);
            else if (this.type === "Dungeon Elf Boss") drawBossHealthBar("Elder Tree Guardian", this.hp, this.maxHp, [58, 224, 132]);
            else if (this.type === "Dungeon Molten Boss") drawBossHealthBar("Gabe, Magma Sovereign", this.hp, this.maxHp, [250, 108, 28]);
        }
    } else {
        textAlign("center");
        fill(0, 0, 0);
        rect(sx - s - 2, sy + s + 6, s * 2 + 4, 8);
        text(this.type, sx, sy - s - 10, 15);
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

    var online = window.mp && window.mp.isOnline();
    var nowSword = Date.now();
    var uiBlocked = (typeof inventoryOpen !== "undefined" && inventoryOpen) || (typeof skillTreeOpen !== "undefined" && skillTreeOpen) || (typeof mapOpen !== "undefined" && mapOpen) || (typeof isSocialModalBlocking === "function" && isSocialModalBlocking());
    var swordSwinging = (player.swingVel >= 1.6 || clicked);
    var holdingSword = typeof isSwordItem === "function" ? isSwordItem(player.inventory[player.selectedInventory]) : (player.selectedInventory === 0);
    var skillB = typeof getPlayerSkillBonuses === "function" ? getPlayerSkillBonuses(player) : null;
    var runeB = typeof getPlayerRuneBonuses === "function" ? getPlayerRuneBonuses(player) : null;
    var buffB = typeof getPlayerBuffBonuses === "function" ? getPlayerBuffBonuses(player) : null;

    if (!uiBlocked && this.team !== "ally" && nowSword >= (this.meleeInvulnUntil || 0) && swordSwinging && player.attacking && player.stamina >= 1 && holdingSword) {
        var reachMult = skillB ? skillB.reachMult : 1;
        for (var i = 0; i < player.weponCollision.length; i += 1) {
            var colDist = player.weponCollision[i] * reachMult;
            if (dist(this.x, this.y, player.x + cos(player.r) * colDist, player.y + sin(player.r) * colDist) < 10 + this.size / 2 + Math.min(player.weponSpd * 8, 18)) {
                var r = atan2(this.y - player.y, this.x - player.x);
                var effVel = Math.max(player.swingVel, clicked ? 6.5 : 0);
                var swingScale = constrain(effVel / 8.0, 0.35, 2.0);
                var dmgMult = (skillB ? skillB.swordDmgMult : 1) * (buffB ? buffB.dmgMult : 1);
                var isCrit = skillB && skillB.critChance > 0 && Math.random() < skillB.critChance;
                var dmg = player.weponDamage * (player.strength / 100) * 3.0 * swingScale * dmgMult * (isCrit ? 1.75 : 1);
                var kbMult = skillB ? skillB.kbMult : 1;
                var kbForce = player.weponKnockback * (6.0 + Math.min(effVel * 0.35, 5.0)) * kbMult;
                if (this.type.indexOf("Slime") !== -1) kbForce *= 1.45;
                if (this.type.indexOf("Boss") !== -1) kbForce *= 0.35;
                var kbX = constrain(cos(r) * kbForce, -60, 60);
                var kbY = constrain(sin(r) * kbForce, -60, 60);

                // Enchant Rune combat procs (Lifesteal, Flame, Lightning Chain!)
                var hitEffects = [];
                if (runeB && runeB.lifestealPct > 0) {
                    var lsHeal = dmg * runeB.lifestealPct;
                    player.hp = constrain(player.hp + lsHeal, 0, player.maxHp);
                    if (typeof spawnDamageNumber === "function" && lsHeal >= 1) {
                        spawnDamageNumber(player.x, player.y - 24, Math.round(lsHeal), "heal");
                    }
                }
                if (runeB && runeB.flameOnHit) {
                    var burnTick = Math.max(0.35, dmg * 0.015);
                    this.effects.push(["fire", 60, burnTick]);
                    hitEffects.push(["fire", 60, burnTick]);
                }
                if (runeB && runeB.lightningChance > 0 && Math.random() < runeB.lightningChance) {
                    var shockDmg = dmg * 0.45;
                    dmg += shockDmg;
                    if (typeof GameSFX !== "undefined") GameSFX.playLightning();
                    if (typeof spawnDamageNumber === "function") {
                        spawnDamageNumber(this.x + 12, this.y - this.size - 16, Math.round(shockDmg), "lightning");
                    }
                    if (player.lightningArcs) {
                        player.lightningArcs.push({ x1: player.x, y1: player.y, x2: this.x, y2: this.y, jx: random(-22, 22), jy: random(-22, 22), life: 14 });
                    }
                    // Chain lightning to 1 nearby enemy within 280px!
                    var poolArr = scene === "adventure" ? npcs : dNpcs;
                    for (var ci = 0; ci < poolArr.length; ci++) {
                        var other = poolArr[ci];
                        if (other && other !== this && other.team === "enemy" && other.hp > 0 && dist(this.x, this.y, other.x, other.y) < 280) {
                            other.hp -= shockDmg;
                            other.hitFlash = 8;
                            if (typeof spawnDamageNumber === "function") {
                                spawnDamageNumber(other.x, other.y - other.size - 10, Math.round(shockDmg), "lightning");
                            }
                            if (player.lightningArcs) {
                                player.lightningArcs.push({ x1: this.x, y1: this.y, x2: other.x, y2: other.y, jx: random(-22, 22), jy: random(-22, 22), life: 14 });
                            }
                            if (online) window.mp.reportEnemyHit(other, scene, shockDmg, 0, 0);
                            break;
                        }
                    }
                }

                this.hp -= dmg;
                this.playerHit = 100;
                this.hitFlash = 8;
                if (isCrit) this.critFlash = 10;
                if (typeof spawnDamageNumber === "function") {
                    spawnDamageNumber(this.x, this.y - this.size - 8, Math.round(dmg), isCrit ? "crit" : "normal");
                }
                if (typeof GameSFX !== "undefined") GameSFX.playSwordHit(isCrit);
                if (typeof addScreenShake === "function") addScreenShake(isCrit ? 6 : 2.5, isCrit ? 120 : 70);
                this.meleeInvulnUntil = nowSword + 200;
                this.aX = kbX;
                this.aY = kbY;
                this.errX = 0;
                this.errY = 0;
                if (online) {
                    window.mp.reportEnemyHit(this, scene, dmg, kbX, kbY, hitEffects.length > 0 ? hitEffects : undefined);
                }
                break;
            }
        }
    }

    // Helper for enemy hitting player (applies Warden/Ironhide/Tank DR + Thorns Rune reflection!)
    var selfNpc = this;
    function applyEnemyMeleeHitToPlayer(hitDamage, hitKb) {
        if (player.invulnFrames && player.invulnFrames > 0) return;
        var totalDr = Math.min(0.75, (skillB ? skillB.dmgReduction : 0) + (runeB ? runeB.dmgReduction : 0) + (buffB ? buffB.dmgReduction : 0));
        var kbTaken = skillB ? skillB.kbTakenMult : 1;
        var rawTaken = Math.max(hitDamage * 0.12, hitDamage - (player.armorPoint || 0));
        var finalTaken = Math.max(1, Math.round(rawTaken * (1 - totalDr)));
        player.hp -= finalTaken;
        if (typeof spawnDamageNumber === "function") spawnDamageNumber(player.x, player.y - 24, finalTaken, "player_hit");
        if (typeof addScreenShake === "function") addScreenShake(4.5, 110);
        var hitAng = atan2(selfNpc.y - player.y, selfNpc.x - player.x);
        player.aX = -cos(hitAng) * hitKb * kbTaken;
        player.aY = -sin(hitAng) * hitKb * kbTaken;

        // Thorns Rune reflection back at attacker!
        if (runeB && runeB.thornsPct > 0) {
            var reflectDmg = Math.max(3, Math.round(hitDamage * runeB.thornsPct));
            selfNpc.hp -= reflectDmg;
            selfNpc.hitFlash = 6;
            if (typeof spawnDamageNumber === "function") spawnDamageNumber(selfNpc.x, selfNpc.y - selfNpc.size - 8, reflectDmg, "thorns");
            if (online) window.mp.reportEnemyHit(selfNpc, scene, reflectDmg, cos(hitAng) * 3, sin(hitAng) * 3);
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

        var rotAlpha = 1 - Math.exp(-15 * dt);
        var dr = this.netTargetR - this.r;
        while (dr > Math.PI) dr -= Math.PI * 2;
        while (dr < -Math.PI) dr += Math.PI * 2;
        this.r += dr * rotAlpha;

        // Smoothly interpolate synced weapon swing & bow/cast charge from server!
        this.swingOff = lerp(this.swingOff || 0, this.netSwingOff || 0, 1 - Math.exp(-22 * dt));
        this.bowCharge = lerp(this.bowCharge || 0, this.netBowCharge || 0, 1 - Math.exp(-18 * dt));

        if (this.team !== "ally" && this.dmgWay === "hit" && this.type !== "Guard") {
            var hitTriggered = false;
            if (this.weapon && Math.abs(this.swingOff) > 0.18) {
                // Weapon-swinging enemies connect along their actual blade sweep!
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
    // OFFLINE SOLO TACTICAL AI (STRAFING, WEAPON SWINGS, BOW DRAW, HEALERS, PACK FLANKING)
    // ---------------------------------------------------------
    var dPlayer = dist(this.x, this.y, player.x, player.y);
    this.strafeTimer -= stepUnits;
    if (this.strafeTimer <= 0) {
        this.strafeDir = -this.strafeDir;
        this.strafeTimer = 110 + Math.random() * 140;
    }

    if (dPlayer < this.range && this.type !== "Guard") {
        this.closest[0] = player.x;
        this.closest[1] = player.y;
        this.closest[2] = dPlayer;
        var aimToPlayer = atan2(player.y - this.y, player.x - this.x);
        this.r = aimToPlayer;

        if (this.team !== "ally") {
            if (this.aiStyle === "strafe_melee") {
                // Tactical sword/weapon swing cycle: windup -> active slash arc -> recovery!
                if (this.swingTimer > 0) {
                    this.swingTimer -= stepUnits;
                    var totalDur = 36;
                    var prog = 1 - Math.max(0, this.swingTimer) / totalDur;
                    if (prog < 0.35) {
                        this.swingOff = -this.swingSide * (prog / 0.35) * 1.15;
                    } else if (prog < 0.72) {
                        var sp = (prog - 0.35) / 0.37;
                        this.swingOff = this.swingSide * (-1.15 + sp * 2.35);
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
                        var rp = (prog - 0.72) / 0.28;
                        this.swingOff = this.swingSide * 1.2 * (1 - rp);
                    }
                    if (this.swingTimer <= 0) this.swingOff = 0;
                } else if (dPlayer < this.atkRange + 26 && this.lastAttack <= 0) {
                    this.swingTimer = 36;
                    this.swingSide = -this.swingSide;
                    this.swingDidHit = false;
                    this.lastAttack = this.reload + 24;
                }

                // Strafe around player at close/mid range instead of running blindly straight!
                var moveAng = aimToPlayer;
                if (dPlayer < 320 && dPlayer > 68) {
                    moveAng = aimToPlayer + this.strafeDir * 0.62;
                } else if (dPlayer <= 68) {
                    moveAng = aimToPlayer + this.strafeDir * 1.35;
                }
                this.x += cos(moveAng) * this.spd * stepUnits;
                this.y += sin(moveAng) * this.spd * stepUnits;
            } else if (this.aiStyle === "pack_hunter") {
                // Wolves flank on distinct angular offsets & execute fast pounce lunges!
                this.pounceCool -= stepUnits;
                var flankAng = aimToPlayer + (dPlayer > 130 ? this.flankAngle : 0);
                this.x += cos(flankAng) * this.spd * stepUnits;
                this.y += sin(flankAng) * this.spd * stepUnits;
                if (dPlayer < 210 && dPlayer > 75 && this.pounceCool <= 0) {
                    this.aX += cos(aimToPlayer) * 11;
                    this.aY += sin(aimToPlayer) * 11;
                    this.pounceCool = 150 + Math.random() * 80;
                }
                if (dPlayer < this.atkRange && this.lastAttack <= 0) {
                    applyEnemyMeleeHitToPlayer(this.dmg, this.knockBack);
                    this.lastAttack = this.reload;
                }
            } else if (this.aiStyle === "archer") {
                // Archers kite to preferred bow distance, strafe laterally, visibly load & draw bow!
                var moveAng = aimToPlayer + this.strafeDir * (Math.PI / 2);
                var spdScale = 0.72;
                if (dPlayer > 390) { moveAng = aimToPlayer + this.strafeDir * 0.3; spdScale = 1.0; }
                else if (dPlayer < 200) { moveAng = aimToPlayer + Math.PI + this.strafeDir * 0.45; spdScale = 0.85; }
                this.x += cos(moveAng) * this.spd * spdScale * stepUnits;
                this.y += sin(moveAng) * this.spd * spdScale * stepUnits;

                if (this.lastAttack <= 0 && dPlayer < this.range * 0.92) {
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
                // Shamans / Mages / Mystics strafe at backline, heal wounded allies, or cast spells!
                var moveAng = aimToPlayer + this.strafeDir * (Math.PI / 2);
                var spdScale = 0.7;
                if (dPlayer > 420) { moveAng = aimToPlayer + this.strafeDir * 0.35; spdScale = 1.0; }
                else if (dPlayer < 230) { moveAng = aimToPlayer + Math.PI + this.strafeDir * 0.4; spdScale = 0.85; }
                this.x += cos(moveAng) * this.spd * spdScale * stepUnits;
                this.y += sin(moveAng) * this.spd * spdScale * stepUnits;

                this.healCool -= stepUnits;
                var allyArr = scene === "adventure" ? npcs : dNpcs;
                var woundedAlly = null;
                if (this.healCool <= 0 && this.healAmt > 0) {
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
                } else if (this.lastAttack <= 0 && dPlayer < this.range * 0.92) {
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
                // Bruisers / Bosses
                if (dPlayer < this.atkRange && this.lastAttack <= 0) {
                    applyEnemyMeleeHitToPlayer(this.dmg, this.knockBack);
                    this.lastAttack = this.reload;
                }
                this.x += cos(this.r + this.rChange * 0.35) * this.spd * stepUnits;
                this.y += sin(this.r + this.rChange * 0.35) * this.spd * stepUnits;
            }
        }
    } else {
        this.bowCharge = Math.max(0, (this.bowCharge || 0) - stepUnits * 0.05);
        this.swingOff *= 0.85;
    }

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
        else if (this.type.indexOf("Dungeon ") === 0) eD += 1;
    } else {
        if (this.type.indexOf("Slime") !== -1) allySlimes += 1;
        else if (this.type === "Guard") guards += 1;
    }

    for (var i = this.effects.length - 1; i >= 0; i -= 1) {
        if (this.effects[i][0] == "fire" || this.effects[i][0] == "decay" || this.effects[i][0] == "lightningS") {
            this.hp -= this.effects[i][2];
            this.effects[i][1] -= 1;
            if (this.effects[i][1] <= 0) this.effects.splice(i, 1);
        }
    }

    if (this.type.indexOf("Slime") !== -1) {
        this.jumpCool -= stepUnits;
        if (this.jumpCool <= 0) {
            if (dPlayer < this.range) {
                if (this.closest[0] < this.x) this.aX -= this.spd;
                else this.aX += this.spd;
                if (this.closest[1] < this.y) this.aY -= this.spd;
                else this.aY += this.spd;
            } else {
                this.aX += random(-this.spd * 0.4, this.spd * 0.4);
                this.aY += random(-this.spd * 0.4, this.spd * 0.4);
            }
            this.jumpCool = (this.type === "KingSlime Lv. 1" ? 200 : 140) + random(-15, 15);
        }
    }

    this.lastAttack -= stepUnits;
    this.playerHit -= 1;
    this.closest[2] = this.range;
    if (this.player.hp <= 0 && this.type !== "Guard") this.player = player;
};

npc.prototype.collide = function(n, i, j) {
    if (window.mp && window.mp.isOnline()) return;
    if (this.type == "Guard" && dist(n.x, n.y, 0, 0) < this.range || dist(n.x, n.y, this.x, this.y) < this.range && this.type !== "Guard") {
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
                this.player = npcs[j] || n;
            }
            if (this.team !== n.team) {
                if (this.lastAttack <= 0 && dist(n.x, n.y, this.x, this.y) < this.atkRange && this.dmgWay == "hit") {
                    var r = atan2(this.y - n.y, this.x - n.x);
                    n.hp -= this.dmg;
                    n.aX = -cos(r) * this.knockBack;
                    n.aY = -sin(r) * this.knockBack;
                    this.lastAttack = this.reload;
                }
                if (n.lastAttack <= 0 && dist(n.x, n.y, this.x, this.y) < n.atkRange && n.dmgWay == "hit") {
                    var r = atan2(this.y - n.y, this.x - n.x);
                    this.hp -= n.dmg;
                    this.aX = cos(r) * n.knockBack;
                    this.aY = sin(r) * n.knockBack;
                    n.lastAttack = n.reload;
                }
            }
        }
    }
};
