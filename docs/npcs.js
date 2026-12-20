// =========================================================
// NPCS, ENEMIES & DUNGEON BOSSES — BALANCED 5-TIER STATS
// + STANDARDIZED GEOMETRIC MODELS & ANIMATIONS
// =========================================================

var NPC_BALANCED_DEFS = {
    // Tier 1: Plains
    "Guard":                  { hp: 140,   dmgWay: "hit",   dmg: 18,  size: 16, reload: 24,  spd: 1.5, range: 500,  atkRange: 52,  exp: 0,    weight: 0.95, knockBack: 2,  gems: 0,    blockChance: 0 },
    "Slime Lv. 1":            { hp: 45,    dmgWay: "hit",   dmg: 8,   size: 16, reload: 55,  spd: 4.6, range: 500,  atkRange: 48,  exp: 25,   weight: 0.95, jumpCool: 100, knockBack: 3,  gems: 18,   blockChance: 0 },
    "Slime Lv. 2":            { hp: 160,   dmgWay: "hit",   dmg: 24,  size: 24, reload: 35,  spd: 7.5, range: 900,  atkRange: 76,  exp: 45,   weight: 0.94, jumpCool: 85,  knockBack: 5,  gems: 35,   blockChance: 1 },
    "Slime Lv. 3":            { hp: 500,   dmgWay: "hit",   dmg: 60,  size: 24, reload: 30,  spd: 8.2, range: 950,  atkRange: 80,  exp: 90,   weight: 0.94, jumpCool: 80,  knockBack: 6,  gems: 75,   blockChance: 2 },
    "Slime Lv. 4":            { hp: 1400,  dmgWay: "hit",   dmg: 135, size: 28, reload: 28,  spd: 8.6, range: 1000, atkRange: 96,  exp: 220,  weight: 0.94, jumpCool: 75,  knockBack: 6,  gems: 180,  blockChance: 2 },
    "Slime Lv. 5":            { hp: 3800,  dmgWay: "hit",   dmg: 300, size: 52, reload: 28,  spd: 10.2,range: 1050, atkRange: 145, exp: 520,  weight: 0.94, jumpCool: 90,  knockBack: 8,  gems: 450,  blockChance: 3 },
    "KingSlime Lv. 1":        { hp: 380,   dmgWay: "hit",   dmg: 24,  size: 36, reload: 45,  spd: 10.5,range: 1100, atkRange: 96,  exp: 160,  weight: 0.93, jumpCool: 90,  knockBack: 9,  gems: 180,  blockChance: 3 },

    // Tier 2: Desert & Desert Dungeon
    "Goblin":                 { hp: 160,   dmgWay: "hit",   dmg: 22,  size: 20, reload: 34,  spd: 2.1, range: 700,  atkRange: 54,  exp: 55,   weight: 0.96, knockBack: 5,  gems: 45,   blockChance: 8 },
    "Orc":                    { hp: 320,   dmgWay: "hit",   dmg: 36,  size: 25, reload: 42,  spd: 2.4, range: 650,  atkRange: 68,  exp: 95,   weight: 0.96, knockBack: 8,  gems: 85,   blockChance: 12 },
    "Rock Person Lv. 1":      { hp: 480,   dmgWay: "hit",   dmg: 44,  size: 30, reload: 65,  spd: 1.7, range: 850,  atkRange: 88,  exp: 140,  weight: 0.92, knockBack: 10, gems: 120,  blockChance: 15 },
    "GoblinBoss":             { hp: 1200,  dmgWay: "hit",   dmg: 55,  size: 38, reload: 55,  spd: 2.5, range: 800,  atkRange: 88,  exp: 420,  weight: 0.94, knockBack: 11, gems: 520,  blockChance: 18 },
    "Rock Giant Lv. 1":       { hp: 1600,  dmgWay: "hit",   dmg: 68,  size: 54, reload: 85,  spd: 1.9, range: 950,  atkRange: 125, exp: 580,  weight: 0.90, knockBack: 14, gems: 720,  blockChance: 22 },
    "Dungeon Goblin":         { hp: 240,   dmgWay: "hit",   dmg: 30,  size: 20, reload: 32,  spd: 1.9, range: 750,  atkRange: 56,  exp: 80,   weight: 0.96, knockBack: 6,  gems: 65,   blockChance: 10 },
    "Dungeon Goblin Boss":    { hp: 2200,  dmgWay: "hit",   dmg: 65,  size: 46, reload: 52,  spd: 2.2, range: 1100, atkRange: 105, exp: 750,  weight: 0.94, knockBack: 12, gems: 900,  blockChance: 20 },

    // Tier 3: Snow & Snow Cavern
    "ghost":                  { hp: 650,   dmgWay: "hit",   dmg: 52,  size: 24, reload: 28,  spd: 2.9, range: 850,  atkRange: 56,  exp: 185,  weight: 0.96, knockBack: 5,  gems: 160,  blockChance: 8 },
    "Snowman":                { hp: 580,   dmgWay: "shoot", dmg: "snowball",  size: 22, reload: 82,  spd: 1.4, range: 1200, atkRange: 130, exp: 195,  weight: 0.95, knockBack: 7,  gems: 175,  blockChance: 5,  accuracy: 0.09 },
    "Yeti":                   { hp: 950,   dmgWay: "hit",   dmg: 74,  size: 32, reload: 65,  spd: 1.8, range: 750,  atkRange: 78,  exp: 265,  weight: 0.94, knockBack: 9,  gems: 240,  blockChance: 12 },
    "Dungeon Snowman":        { hp: 720,   dmgWay: "shoot", dmg: "snowball2", size: 24, reload: 74,  spd: 1.4, range: 1300, atkRange: 120, exp: 230,  weight: 0.95, knockBack: 8,  gems: 210,  blockChance: 8,  accuracy: 0.08 },
    "Dungeon Yeti":           { hp: 1100,  dmgWay: "hit",   dmg: 80,  size: 36, reload: 62,  spd: 1.9, range: 1200, atkRange: 84,  exp: 290,  weight: 0.94, knockBack: 10, gems: 265,  blockChance: 14 },
    "Dungeon Yeti Boss":      { hp: 6500,  dmgWay: "hit",   dmg: 115, size: 62, reload: 65,  spd: 2.2, range: 1400, atkRange: 135, exp: 2200, weight: 0.90, knockBack: 15, gems: 2600, blockChance: 20 },

    // Tier 4: Elf Forest & Heart of the Tree
    "Elf":                    { hp: 1600,  dmgWay: "shoot", dmg: "elf arrow", size: 24, reload: 72,  spd: 2.0, range: 1300, atkRange: 140, exp: 480,  weight: 0.93, knockBack: 8,  gems: 420,  blockChance: 6,  accuracy: 0.05 },
    "Elf Warrior":            { hp: 2400,  dmgWay: "hit",   dmg: 145, size: 26, reload: 54,  spd: 2.3, range: 1200, atkRange: 96,  exp: 640,  weight: 0.93, knockBack: 10, gems: 580,  blockChance: 14 },
    "Dungeon Elf":            { hp: 2000,  dmgWay: "shoot", dmg: "elf arrow", size: 26, reload: 78,  spd: 1.9, range: 1300, atkRange: 140, exp: 560,  weight: 0.93, knockBack: 8,  gems: 500,  blockChance: 8,  accuracy: 0.05 },
    "Dungeon Elf Warrior":    { hp: 2800,  dmgWay: "hit",   dmg: 155, size: 28, reload: 54,  spd: 2.3, range: 1200, atkRange: 102, exp: 720,  weight: 0.93, knockBack: 11, gems: 650,  blockChance: 15 },
    "Dungeon Elf Boss":       { hp: 16000, dmgWay: "hit",   dmg: 200, size: 60, reload: 58,  spd: 2.3, range: 1400, atkRange: 140, exp: 5200, weight: 0.86, knockBack: 14, gems: 6200, blockChance: 22 },

    // Tier 5: Molten Lands & Volcanic Caldera
    "Molten Monster":         { hp: 5200,  dmgWay: "hit",   dmg: 240, size: 38, reload: 64,  spd: 2.4, range: 1200, atkRange: 104, exp: 1250, weight: 0.88, knockBack: 10, gems: 1150, blockChance: 22 },
    "Dungeon Molten Monster": { hp: 6200,  dmgWay: "hit",   dmg: 270, size: 40, reload: 62,  spd: 2.4, range: 1300, atkRange: 112, exp: 1480, weight: 0.88, knockBack: 11, gems: 1350, blockChance: 24 },
    "Dungeon Molten Boss":    { hp: 38000, dmgWay: "hit",   dmg: 340, size: 64, reload: 68,  spd: 2.4, range: 1500, atkRange: 148, exp: 12000,weight: 0.86, knockBack: 16, gems: 14000,blockChance: 26 },
    "Soldier":                { hp: 400,   dmgWay: "shoot", dmg: "arrow",     size: 22, reload: 70,  spd: 2.0, range: 600,  atkRange: 50,  exp: 0,    weight: 0.95, knockBack: 5,  gems: 0,    blockChance: 15 }
};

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
    // 6. REGULAR ENEMIES — STANDARDIZED CRISP 1.0 GEOMETRIC MODELS
    // ---------------------------------------------------------
    else if (this.type === "Goblin" || this.type === "Dungeon Goblin" || this.type === "GoblinBoss" || this.type === "Orc") {
        var isOrc = this.type === "Orc";
        var isGBoss = this.type === "GoblinBoss";
        var bodyCol = isOrc ? [196, 56, 32] : (this.type === "Dungeon Goblin" ? [48, 162, 42] : [42, 186, 48]);
        var swing = Math.sin(t * 2.2) * 0.18;
        var h1x = sx + cos(ang - 0.65) * s * 1.25;
        var h1y = sy + sin(ang - 0.65) * s * 1.25;
        var h2x = sx + cos(ang + 0.65) * s * 1.25;
        var h2y = sy + sin(ang + 0.65) * s * 1.25;

        drawNpcShadow(sx, sy + 2, s);
        // Outlined weapon blade
        drawOutlinedLine(h1x, h1y, h1x + cos(ang + 0.7 + swing) * s * 1.9, h1y + sin(ang + 0.7 + swing) * s * 1.9, isOrc ? 8 : 6, isOrc ? [125, 118, 112] : [148, 152, 160]);
        drawOutlinedCircle(h1x, h1y, s * 0.34, bodyCol, 1, 3);
        drawOutlinedCircle(h2x, h2y, s * 0.34, bodyCol, 1, 3);
        drawOutlinedCircle(sx, sy + bob * 0.4, s, bodyCol, 1, 3);
        if (isGBoss) {
            fill(0, 0, 0);
            rect(sx - s * 0.65, sy - s * 0.95 + bob * 0.4, s * 1.3, 10);
            fill(228, 180, 42);
            rect(sx - s * 0.58, sy - s * 0.9 + bob * 0.4, s * 1.16, 6);
        }
        drawHumanoidEyes(sx, sy + bob * 0.4, s, ang, [225, 32, 32]);
    } else if (this.type === "Rock Giant Lv. 1" || this.type === "Rock Person Lv. 1") {
        // Multi-square geometric stone golem matching our upgraded world rocks!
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
        var h1x = sx + cos(ang - 0.65) * s * 1.25;
        var h1y = sy + sin(ang - 0.65) * s * 1.25;
        drawOutlinedLine(h1x, h1y, h1x + cos(ang) * s * 2.2, h1y + sin(ang) * s * 2.2, 6, [165, 175, 188]);
        drawOutlinedCircle(h1x, h1y, s * 0.34, [45, 95, 215], 1, 3);
        drawOutlinedCircle(sx + cos(ang + 0.65) * s * 1.25, sy + sin(ang + 0.65) * s * 1.25, s * 0.34, [45, 95, 215], 1, 3);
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
        // Red scarf accent + orange carrot nose
        fill(0, 0, 0);
        rect(sx - s * 0.65, sy + s * 0.25 + bob * 0.4, s * 1.3, 8);
        fill(210, 48, 48);
        rect(sx - s * 0.58, sy + s * 0.28 + bob * 0.4, s * 1.16, 4);
        drawOutlinedLine(sx + cos(ang) * s * 0.5, sy + sin(ang) * s * 0.5 + bob * 0.4, sx + cos(ang) * s * 1.15, sy + sin(ang) * s * 1.15 + bob * 0.4, 4, [242, 132, 32]);
        drawHumanoidEyes(sx, sy + bob * 0.4, s * 0.78, ang, [28, 32, 42]);
    } else if (this.type === "Elf" || this.type === "Dungeon Elf") {
        var col = this.type === "Dungeon Elf" ? [28, 152, 74] : [36, 178, 86];
        drawNpcShadow(sx, sy + 2, s);
        // Crisp outlined wooden bow facing target
        var bowA = atan2(player.y - this.y, player.x - this.x);
        strokeWeight(7);
        stroke(0, 0, 0);
        eArc(sx + cos(bowA) * s * 0.85, sy + sin(bowA) * s * 0.85, s * 0.9, s * 0.9, bowA - 1.25, bowA + 1.25);
        strokeWeight(4);
        stroke(142, 88, 36);
        eArc(sx + cos(bowA) * s * 0.85, sy + sin(bowA) * s * 0.85, s * 0.9, s * 0.9, bowA - 1.25, bowA + 1.25);
        drawOutlinedCircle(sx, sy + bob * 0.35, s, col, 1, 3);
        drawHumanoidEyes(sx, sy + bob * 0.35, s * 0.82, bowA, [235, 255, 160]);
    } else if (this.type === "Elf Warrior" || this.type === "Dungeon Elf Warrior") {
        var col = this.type === "Dungeon Elf Warrior" ? [24, 146, 72] : [32, 176, 84];
        var swing = Math.sin(t * 2.1) * 0.22;
        var h1x = sx + cos(ang - 0.65) * s * 1.28;
        var h1y = sy + sin(ang - 0.65) * s * 1.28;
        var h2x = sx + cos(ang + 0.65) * s * 1.28;
        var h2y = sy + sin(ang + 0.65) * s * 1.28;
        drawNpcShadow(sx, sy + 2, s);
        drawOutlinedLine(h1x, h1y, h1x + cos(ang + 0.6 + swing) * s * 2.1, h1y + sin(ang + 0.6 + swing) * s * 2.1, 7, [105, 232, 178]);
        drawOutlinedCircle(h1x, h1y, s * 0.34, col, 1, 3);
        drawOutlinedCircle(h2x, h2y, s * 0.34, col, 1, 3);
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
    var uiBlocked = (typeof inventoryOpen !== "undefined" && inventoryOpen) || (typeof skillTreeOpen !== "undefined" && skillTreeOpen);
    var swordSwinging = (player.swingVel >= 1.6 || clicked);
    var holdingSword = typeof isSwordItem === "function" ? isSwordItem(player.inventory[player.selectedInventory]) : (player.selectedInventory === 0);
    var skillB = typeof getPlayerSkillBonuses === "function" ? getPlayerSkillBonuses(player) : null;

    if (!uiBlocked && this.team !== "ally" && nowSword >= (this.meleeInvulnUntil || 0) && swordSwinging && player.attacking && player.stamina >= 1 && holdingSword) {
        var reachMult = skillB ? skillB.reachMult : 1;
        for (var i = 0; i < player.weponCollision.length; i += 1) {
            var colDist = player.weponCollision[i] * reachMult;
            if (dist(this.x, this.y, player.x + cos(player.r) * colDist, player.y + sin(player.r) * colDist) < 10 + this.size / 2 + Math.min(player.weponSpd * 8, 18)) {
                var r = atan2(this.y - player.y, this.x - player.x);
                var effVel = Math.max(player.swingVel, clicked ? 6.5 : 0);
                var swingScale = constrain(effVel / 8.0, 0.35, 2.0);
                var dmgMult = skillB ? skillB.swordDmgMult : 1;
                var isCrit = skillB && skillB.critChance > 0 && Math.random() < skillB.critChance;
                var dmg = player.weponDamage * (player.strength / 100) * 3.0 * swingScale * dmgMult * (isCrit ? 1.75 : 1);
                var kbMult = skillB ? skillB.kbMult : 1;
                var kbForce = player.weponKnockback * (6.0 + Math.min(effVel * 0.35, 5.0)) * kbMult;
                if (this.type.indexOf("Slime") !== -1) {
                    kbForce *= 1.45;
                }
                if (this.type.indexOf("Boss") !== -1) {
                    kbForce *= 0.35; // Bosses have heavy poise!
                }
                var kbX = constrain(cos(r) * kbForce, -60, 60);
                var kbY = constrain(sin(r) * kbForce, -60, 60);
                this.hp -= dmg;
                this.playerHit = 100;
                this.hitFlash = 8;
                if (isCrit) this.critFlash = 10;
                this.meleeInvulnUntil = nowSword + 200;
                this.aX = kbX;
                this.aY = kbY;
                this.errX = 0;
                this.errY = 0;
                if (online) {
                    window.mp.reportEnemyHit(this, scene, dmg, kbX, kbY);
                }
                break;
            }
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

        if (this.team !== "ally" && this.dmgWay === "hit" && this.type !== "Guard") {
            if (dist(this.x, this.y, player.x, player.y) < this.atkRange && this.lastAttack <= 0) {
                if (!player.invulnFrames || player.invulnFrames <= 0) {
                    var drMult = skillB ? (1 - skillB.dmgReduction) : 1;
                    var kbTaken = skillB ? skillB.kbTakenMult : 1;
                    var rawTaken = Math.max(this.dmg * 0.12, this.dmg - (player.armorPoint || 0));
                    player.hp -= Math.max(1, Math.round(rawTaken * drMult));
                    this.lastAttack = this.reload;
                    var hitAng = atan2(this.y - player.y, this.x - player.x);
                    player.aX = -cos(hitAng) * this.knockBack * kbTaken;
                    player.aY = -sin(hitAng) * this.knockBack * kbTaken;
                }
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

    // Offline solo AI (matches server behavior)
    if (frameCount % round(random(800, 12000)) == 0) {
        this.rChange = random(-0.45, 0.45);
    }
    var dPlayer = dist(this.x, this.y, player.x, player.y);
    if (dPlayer < this.range && this.type !== "Guard") {
        this.closest[0] = player.x;
        this.closest[1] = player.y;
        this.closest[2] = dPlayer;
        if (this.team !== "ally") {
            if (this.dmgWay === "hit") {
                if (dPlayer < this.atkRange && this.lastAttack <= 0) {
                    if (!player.invulnFrames || player.invulnFrames <= 0) {
                        var drM = skillB ? (1 - skillB.dmgReduction) : 1;
                        var kbT = skillB ? skillB.kbTakenMult : 1;
                        var taken = Math.max(this.dmg * 0.12, this.dmg - (player.armorPoint || 0));
                        player.hp -= Math.max(1, Math.round(taken * drM));
                        this.lastAttack = this.reload;
                        var r = atan2(this.y - player.y, this.x - player.x);
                        player.aX = -cos(r) * this.knockBack * kbT;
                        player.aY = -sin(r) * this.knockBack * kbT;
                    }
                }
            } else if (this.dmgWay === "shoot" && this.lastAttack <= 0) {
                var r = atan2(player.y - this.y, player.x - this.x) + random(-this.accruacy, this.accruacy);
                projectiles.push(new projectile(this.x, this.y, r, this.dmg, this.team));
                this.lastAttack = this.reload;
            }
        }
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
        if (this.effects[i][0] == "fire") {
            this.hp -= this.effects[i][2];
            this.effects[i][1] -= 1;
            if (this.effects[i][1] <= 0) this.effects.splice(i, 1);
        } else if (this.effects[i][0] == "decay") {
            this.hp -= this.effects[i][2];
            this.effects[i][1] -= 1;
            if (this.effects[i][1] <= 0) this.effects.splice(i, 1);
        } else if (this.effects[i][0] == "lightningS") {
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
    } else if (dPlayer < this.range) {
        this.x += cos(this.r + this.rChange * 0.4) * this.spd * stepUnits;
        this.y += sin(this.r + this.rChange * 0.4) * this.spd * stepUnits;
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
