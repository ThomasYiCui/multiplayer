// =========================================================
// WORLD MODULE — BIOMES, VILLAGE WALLS, TREES/ROCKS/ORES,
// BOUNCY ITEM DROPS, PARTICLES & INVENTORY UI
// =========================================================

var cam = {
    x: player.x - canvas.width / 2,
    y: player.y - canvas.height / 2,
};

var worldNodes = [];
var chipParticles = [];
var droppedItems = [];
var inventoryOpen = false;
var wrongToolNoticeAt = 0;

// ---------------------------------------------------------
// 1. SIMPLE 1.0-STYLE WORLD NODE PALETTES
//    (Items, Tools, Armor & Recipes live in items.js)
// ---------------------------------------------------------

// Simple flat colors matching Adventure Game 1.0's clean geometric look
var NODE_PALETTES = {
    "Oak Tree":       { category: "tree", trunk: [105, 62, 26], leaves: [44, 136, 40],  leavesBack: [30, 102, 30],  chip: [115, 70, 32], leafChip: [44, 136, 40] },
    "Desert Tree":    { category: "tree", trunk: [128, 88, 46], leaves: [86, 142, 60],  leavesBack: [62, 108, 46],  chip: [128, 88, 46], leafChip: [86, 142, 60] },
    "Pine Tree":      { category: "tree", trunk: [90, 56, 32],  leaves: [44, 118, 108], leavesBack: [205, 224, 232], chip: [90, 56, 32],  leafChip: [205, 224, 232] },
    "Elf Tree":       { category: "tree", trunk: [72, 48, 34],  leaves: [24, 152, 92],  leavesBack: [14, 106, 66],  chip: [72, 48, 34],  leafChip: [24, 152, 92] },
    "Charred Tree":   { category: "tree", trunk: [50, 40, 38],  leaves: [195, 68, 20],  leavesBack: [122, 36, 16],  chip: [50, 40, 38],  leafChip: [215, 86, 24] },
    "Stone Rock":     { category: "rock", rock: [130, 130, 136], rockDark: [104, 104, 110], ore: null,             chip: [125, 125, 130] },
    "Sandstone Rock": { category: "rock", rock: [182, 144, 86],  rockDark: [152, 116, 64],  ore: null,             chip: [178, 140, 84] },
    "Frost Rock":     { category: "rock", rock: [156, 182, 202], rockDark: [126, 154, 176], ore: null,             chip: [152, 178, 198] },
    "Obsidian Rock":  { category: "rock", rock: [64, 52, 74],    rockDark: [44, 34, 52],    ore: null,             chip: [58, 48, 66] },
    "Copper Ore":     { category: "ore",  rock: [126, 128, 134], rockDark: [98, 100, 106],  ore: [214, 114, 52],   chip: [214, 114, 52] },
    "Coal Ore":       { category: "ore",  rock: [120, 116, 110], rockDark: [94, 90, 84],    ore: [38, 38, 44],     chip: [42, 42, 48] },
    "Iron Ore":       { category: "ore",  rock: [146, 126, 98],  rockDark: [118, 98, 74],   ore: [188, 196, 206],  chip: [188, 196, 206] },
    "Frostium Ore":   { category: "ore",  rock: [136, 164, 188], rockDark: [108, 136, 160], ore: [84, 198, 248],   chip: [84, 198, 248] },
    "Mythril Ore":    { category: "ore",  rock: [96, 124, 114],  rockDark: [72, 98, 88],    ore: [48, 214, 152],   chip: [48, 214, 152] },
    "Magma Ore":      { category: "ore",  rock: [66, 48, 54],    rockDark: [46, 32, 38],    ore: [244, 82, 24],    chip: [244, 82, 24] }
};

// ---------------------------------------------------------
// 2. BIOME GROUND & SWAYING TRANSPARENT GRASS
// ---------------------------------------------------------

function setting() {
    // desert biome
    fill(200, 150, 60);
    rect(-19500 - cam.x, -8000 - cam.y, 15000, 16000);
    fill(200, 150, 60, 0.3);
    rect(-4500 - cam.x, -8000 - cam.y, 50, 16000);
    rect(-4500 - cam.x, -8000 - cam.y, 100, 16000);
    rect(-4500 - cam.x, -8000 - cam.y, 150, 16000);
    rect(-19550 - cam.x, -8000 - cam.y, 50, 16000);
    rect(-19600 - cam.x, -8000 - cam.y, 100, 16000);
    rect(-19650 - cam.x, -8000 - cam.y, 150, 16000);
    rect(-19550 - cam.x, -8050 - cam.y, 15100, 50);
    rect(-19600 - cam.x, -8100 - cam.y, 15200, 100);
    rect(-19650 - cam.x, -8150 - cam.y, 15300, 150);
    rect(-19550 - cam.x, 8000 - cam.y, 15100, 50);
    rect(-19600 - cam.x, 8000 - cam.y, 15200, 100);
    rect(-19650 - cam.x, 8000 - cam.y, 15300, 150);

    // forest biome
    fill(4, 117, 0);
    rect(-4500 - cam.x, -25000 - cam.y, 15000, 16000);
    fill(4, 117, 0, 0.3);
    rect(11500 - cam.x, -25000 - cam.y, 50, 16000);
    rect(11500 - cam.x, -25000 - cam.y, 100, 16000);
    rect(11500 - cam.x, -25000 - cam.y, 150, 16000);
    rect(-4550 - cam.x, -25000 - cam.y, 50, 16000);
    rect(-4600 - cam.x, -25000 - cam.y, 100, 16000);
    rect(-4650 - cam.x, -25000 - cam.y, 150, 16000);
    rect(-4550 - cam.x, -25050 - cam.y, 15100, 50);
    rect(-4600 - cam.x, -25100 - cam.y, 15200, 100);
    rect(-4650 - cam.x, -25150 - cam.y, 15300, 150);
    rect(-4550 - cam.x, -9000 - cam.y, 15100, 50);
    rect(-4600 - cam.x, -9000 - cam.y, 15200, 100);
    rect(-4650 - cam.x, -9000 - cam.y, 15300, 150);

    // snow biome
    fill(200, 200, 200);
    rect(2650 - cam.x, -8000 - cam.y, 15000, 16000);
    fill(200, 200, 200, 0.3);
    rect(2600 - cam.x, -8000 - cam.y, 50, 16000);
    rect(2550 - cam.x, -8000 - cam.y, 100, 16000);
    rect(2500 - cam.x, -8000 - cam.y, 150, 16000);
    rect(17650 - cam.x, -8000 - cam.y, 50, 16000);
    rect(17650 - cam.x, -8000 - cam.y, 100, 16000);
    rect(17650 - cam.x, -8000 - cam.y, 150, 16000);
    rect(2600 - cam.x, -8050 - cam.y, 15100, 50);
    rect(2550 - cam.x, -8100 - cam.y, 15200, 100);
    rect(2500 - cam.x, -8150 - cam.y, 15300, 150);
    rect(2600 - cam.x, 8000 - cam.y, 15100, 50);
    rect(2550 - cam.x, 8000 - cam.y, 15200, 100);
    rect(2500 - cam.x, 8000 - cam.y, 15300, 150);

    // molten biome
    fill(204, 117, 0);
    rect(-4500 - cam.x, 9000 - cam.y, 15000, 16000);
    fill(204, 117, 0, 0.3);
    rect(10500 - cam.x, 9000 - cam.y, 50, 16000);
    rect(10500 - cam.x, 9000 - cam.y, 100, 16000);
    rect(10500 - cam.x, 9000 - cam.y, 150, 16000);
    rect(-4550 - cam.x, 9000 - cam.y, 50, 16000);
    rect(-4600 - cam.x, 9000 - cam.y, 100, 16000);
    rect(-4650 - cam.x, 9000 - cam.y, 150, 16000);
    rect(-4550 - cam.x, 25000 - cam.y, 15100, 50);
    rect(-4600 - cam.x, 25000 - cam.y, 15200, 100);
    rect(-4650 - cam.x, 25000 - cam.y, 15300, 150);
    rect(-4550 - cam.x, 8950 - cam.y, 15100, 50);
    rect(-4600 - cam.x, 8900 - cam.y, 15200, 100);
    rect(-4650 - cam.x, 8850 - cam.y, 15300, 150);

    // Gentle unified wind sway for grass + transparency when stepped on
    strokeWeight(5);
    var wind = Math.sin(Date.now() * 0.002) * 2.4;
    for (var i = 0; i < grass.length; i += 1) {
        var gx = grass[i][0];
        var gy = grass[i][1];
        var ga = (dist(player.x, player.y, gx, gy) < 42) ? 0.36 : 1;
        fill(0, 110, 0, ga);
        stroke(0, 110, 0, ga);
        line(gx - cam.x + 2.5, gy - cam.y + 15, gx - cam.x + 2.5 + wind, gy - cam.y);
        line(gx - cam.x + 2.5, gy - cam.y + 15, gx - cam.x - 10 + wind * 0.8, gy - cam.y + 3);
        line(gx - cam.x + 2.5, gy - cam.y + 15, gx - cam.x + 15 + wind * 0.8, gy - cam.y + 3);
        if (grass[i][0] - cam.x < -25) {
            grass[i][0] = cam.x + canvas.width + random(0, 20);
        } else if (grass[i][0] - cam.x > canvas.width + 25) {
            grass[i][0] = cam.x - random(0, 20);
        }
        if (grass[i][1] - cam.y < -25) {
            grass[i][1] = cam.y + canvas.height + random(0, 20);
        } else if (grass[i][1] - cam.y > canvas.height + 25) {
            grass[i][1] = cam.y - random(0, 20);
        }
    }
}

// ---------------------------------------------------------
// 3. VILLAGE WALLS & BUILDINGS (SAME COLLISION & BEHIND-TRANSPARENCY)
// ---------------------------------------------------------

// Exact original village wall dimensions with base collision + visual height + behind-transparency
var VILLAGE_WALLS = [
    { id: "top",        x: -230, y: -700, w: 1000, h: 130, frontY: -640, frontH: 100, colY: -640, colH: 70,   alpha: 1 },
    { id: "leftTop",    x: -230, y: -650, w: 60,   h: 575, frontY: -150, frontH: 100, colY: -605, colH: 530,  alpha: 1 },
    { id: "leftBottom", x: -230, y: 100,  w: 60,   h: 550, frontY: null, frontH: 0,   colY: 145,  colH: 505,  alpha: 1 },
    { id: "right",      x: 770,  y: -700, w: 60,   h: 1360, frontY: null, frontH: 0,  colY: -655, colH: 1315, alpha: 1 },
    { id: "bottom",     x: -230, y: 600,  w: 1059, h: 130, frontY: 660,  frontH: 100, colY: 650,  colH: 80,   alpha: 1 }
];

var VILLAGE_BUILDINGS = [
    { x: 50,  y: -125, alpha: 1 },
    { x: 300, y: -125, alpha: 1 },
    { x: 50,  y: -425, alpha: 1 },
    { x: 300, y: -425, alpha: 1 }
];

function collideCircleRect(rx, ry, rw, rh, t) {
    var closestX = constrain(t.x, rx, rx + rw);
    var closestY = constrain(t.y, ry, ry + rh);
    var dx = t.x - closestX;
    var dy = t.y - closestY;
    var dSq = dx * dx + dy * dy;
    var r = t.size || 20;
    if (dSq < r * r) {
        if (dSq > 0.0001) {
            var d = Math.sqrt(dSq);
            var nx = dx / d;
            var ny = dy / d;
            var push = r - d;
            t.x += nx * push;
            t.y += ny * push;
            if (!t.player && typeof t.aX === "number" && typeof t.aY === "number") {
                var dot = t.aX * nx + t.aY * ny;
                if (dot < 0) {
                    t.aX -= dot * nx;
                    t.aY -= dot * ny;
                }
            }
        } else {
            // Inside center — push out along shallowest axis
            var leftPen = t.x - rx;
            var rightPen = (rx + rw) - t.x;
            var topPen = t.y - ry;
            var botPen = (ry + rh) - t.y;
            var m = Math.min(leftPen, rightPen, topPen, botPen);
            if (m === leftPen) { t.x = rx - r; if (!t.player && t.aX > 0) t.aX = 0; }
            else if (m === rightPen) { t.x = rx + rw + r; if (!t.player && t.aX < 0) t.aX = 0; }
            else if (m === topPen) { t.y = ry - r; if (!t.player && t.aY > 0) t.aY = 0; }
            else { t.y = ry + rh + r; if (!t.player && t.aY < 0) t.aY = 0; }
        }
    }
}

function isPlayerBehindWall(w) {
    if (!player) return false;
    var splitY = w.colY + 25;
    return (
        player.x + player.size > w.x - 10 &&
        player.x - player.size < w.x + w.w + 10 &&
        player.y < splitY &&
        player.y > w.y - 55
    );
}

function drawVillageWallSegment(w, a) {
    var sx = w.x - cam.x;
    var sy = w.y - cam.y;
    if (sx > canvas.width + 60 || sx + w.w < -60 || sy > canvas.height + 160 || sy + w.h + 100 < -60) return;

    // Outer black border (exact 1.0 style)
    fill(0, 0, 0, a);
    rect(sx - 3, sy - 3, w.w + 6, w.h + 6);
    if (w.frontY !== null) {
        rect(sx - 3, w.frontY - cam.y - 3, w.w + 6, w.frontH + 6);
    }

    // Main brown wall top
    fill(105, 59, 17, a);
    rect(sx, sy, w.w, w.h);

    // Darker brown front wall face
    if (w.frontY !== null) {
        fill(95, 49, 7, a);
        rect(sx, w.frontY - cam.y, w.w, w.frontH);
    }
}

function drawVillageBuildingShape(b, a) {
    var x = b.x;
    var y = b.y;
    if (x - cam.x > canvas.width + 60 || x + 220 - cam.x < -60 || y - cam.y > canvas.height + 60 || y + 230 - cam.y < -60) return;

    fill(0, 0, 0, a);
    rect(x - 3 - cam.x, y - 3 - cam.y, 206, 205);
    rect(x + 37 - cam.x, y - 13 - cam.y, 46, 156);
    rect(x + 117 - cam.x, y - 13 - cam.y, 46, 156);
    rect(x + 77 - cam.x, y - 23 - cam.y, 46, 156);
    fill(100, 50, 12, a);
    rect(x - cam.x, y + 100 - cam.y, 200, 50);
    fill(115, 59, 22, a);
    rect(x - cam.x, y - cam.y, 40, 150);
    rect(x + 160 - cam.x, y - cam.y, 40, 150);
    fill(120, 64, 27, a);
    rect(x + 40 - cam.x, y - 10 - cam.y, 40, 150);
    rect(x + 120 - cam.x, y - 10 - cam.y, 40, 150);
    fill(125, 69, 32, a);
    rect(x + 80 - cam.x, y - 20 - cam.y, 40, 150);
    fill(105, 55, 17, a);
    rect(x - cam.x, y + 149 - cam.y, 200, 50);
    // Shopkeeper circle stays clearly visible
    fill(0, 0, 0, a);
    ellipse(x + 50 - cam.x, y + 190 - cam.y, 23, 23, 0);
    fill(0, 0, 200, a);
    ellipse(x + 50 - cam.x, y + 190 - cam.y, 20, 20, 0);
}

function updateAndCollideVillage() {
    for (var i = 0; i < VILLAGE_WALLS.length; i++) {
        var w = VILLAGE_WALLS[i];
        var behind = isPlayerBehindWall(w);
        w.alpha = lerp(w.alpha, behind ? 0.36 : 1, 0.14);
        collideCircleRect(w.x, w.colY, w.w, w.colH, player);
        for (var j = 0; j < npcs.length; j++) {
            collideCircleRect(w.x, w.colY, w.w, w.colH, npcs[j]);
        }
    }
    for (var i = 0; i < VILLAGE_BUILDINGS.length; i++) {
        var b = VILLAGE_BUILDINGS[i];
        var behindB = player &&
            player.x + player.size > b.x - 8 &&
            player.x - player.size < b.x + 208 &&
            player.y < b.y + 80 &&
            player.y > b.y - 50;
        b.alpha = lerp(b.alpha, behindB ? 0.36 : 1, 0.14);
        collideCircleRect(b.x, b.y + 45, 200, 130, player);
        for (var j = 0; j < npcs.length; j++) {
            collideCircleRect(b.x, b.y + 45, 200, 130, npcs[j]);
        }
    }
}

function drawBlacksmithAnvilAndStatus() {
    // Simple geometric Blacksmith Anvil next to Bliskana's shop (300, -425)
    var ax = 415 - cam.x;
    var ay = -232 - cam.y;
    if (ax > -120 && ax < canvas.width + 120 && ay > -160 && ay < canvas.height + 160) {
        fill(0, 0, 0);
        rect(ax - 15, ay + 4, 30, 12);
        rect(ax - 22, ay - 8, 44, 15);
        fill(82, 84, 92);
        rect(ax - 12, ay + 6, 24, 8);
        rect(ax - 19, ay - 6, 38, 10);

        // Live Blacksmith forging sparks + overhead timer banner
        if (player && player.blacksmithJob) {
            var job = player.blacksmithJob;
            var remMs = Math.max(0, job.finishAt - Date.now());
            var bx = 400 - cam.x;
            var by = -456 - cam.y;
            if (remMs > 0) {
                if (frameCount % 18 === 0) {
                    spawnChipBurst(415, -240, [255, 160, 40], 2, 4);
                }
                var label = "Forging " + job.itemId + " (" + Math.ceil(remMs / 1000) + "s)";
                ctx.font = "14px Arial";
                var bw = Math.max(160, ctx.measureText(label).width + 20);
                fill(0, 0, 0, 0.75);
                rect(bx - bw / 2, by - 22, bw, 34);
                fill(255, 205, 100);
                textAlign("center");
                text(label, bx, by - 6, 14);
                var pct = constrain(1 - remMs / Math.max(1, job.durationMs), 0, 1);
                fill(60, 40, 30);
                rect(bx - bw / 2 + 8, by + 1, bw - 16, 6);
                fill(240, 130, 30);
                rect(bx - bw / 2 + 8, by + 1, (bw - 16) * pct, 6);
            } else {
                var readyLabel = job.itemId + " READY! [Space]";
                ctx.font = "15px Arial";
                var rw = Math.max(170, ctx.measureText(readyLabel).width + 22);
                fill(0, 0, 0, 0.8);
                rect(bx - rw / 2, by - 16, rw, 26);
                fill(100, 245, 115);
                textAlign("center");
                text(readyLabel, bx, by + 2, 15);
            }
        }
    }
}

function drawVillageBase() {
    updateAndCollideVillage();
    for (var i = 0; i < VILLAGE_WALLS.length; i++) {
        var w = VILLAGE_WALLS[i];
        if (!isPlayerBehindWall(w)) {
            drawVillageWallSegment(w, 1);
        }
    }
    for (var i = 0; i < VILLAGE_BUILDINGS.length; i++) {
        var b = VILLAGE_BUILDINGS[i];
        if (!player || player.y >= b.y + 80) {
            drawVillageBuildingShape(b, 1);
        }
    }
    drawBlacksmithAnvilAndStatus();
}

function drawVillageForeground() {
    for (var i = 0; i < VILLAGE_WALLS.length; i++) {
        var w = VILLAGE_WALLS[i];
        if (isPlayerBehindWall(w)) {
            drawVillageWallSegment(w, w.alpha);
        }
    }
    for (var i = 0; i < VILLAGE_BUILDINGS.length; i++) {
        var b = VILLAGE_BUILDINGS[i];
        if (player && player.y < b.y + 80) {
            drawVillageBuildingShape(b, b.alpha);
        }
    }
}

// ---------------------------------------------------------
// 4. CHIP PARTICLES & POPPY BOUNCY MAGNETIC ITEM DROPS
// ---------------------------------------------------------

function ChipParticle(x, y, col, size) {
    this.x = x;
    this.y = y;
    var ang = Math.random() * Math.PI * 2;
    var spd = 1.4 + Math.random() * 3.2;
    this.vx = Math.cos(ang) * spd;
    this.vy = Math.sin(ang) * spd - 1.0;
    this.col = col || [150, 150, 150];
    this.size = size || (5 + Math.random() * 4);
    this.life = 24 + Math.floor(Math.random() * 14);
    this.maxLife = this.life;
}

ChipParticle.prototype.update = function() {
    this.x += this.vx;
    this.y += this.vy;
    this.vx *= 0.92;
    this.vy = this.vy * 0.92 + 0.08;
    this.life -= 1;
};

ChipParticle.prototype.draw = function() {
    var a = Math.max(0, this.life / this.maxLife);
    var sx = this.x - cam.x;
    var sy = this.y - cam.y;
    fill(0, 0, 0, a * 0.8);
    rect(sx - this.size / 2 - 1, sy - this.size / 2 - 1, this.size + 2, this.size + 2);
    fill(this.col[0], this.col[1], this.col[2], a);
    rect(sx - this.size / 2, sy - this.size / 2, this.size, this.size);
};

function spawnChipBurst(x, y, col, count, size) {
    for (var i = 0; i < count; i++) {
        if (chipParticles.length > 160) chipParticles.shift();
        chipParticles.push(new ChipParticle(x, y, col, size));
    }
}

function DroppedItem(x, y, itemName, qty) {
    this.x = x;
    this.y = y;
    this.itemName = itemName;
    this.qty = qty || 1;

    // Poppy outward burst + bouncy arc above ground (z = height)
    var ang = Math.random() * Math.PI * 2;
    var hSpd = 2.6 + Math.random() * 2.8;
    this.vx = Math.cos(ang) * hSpd;
    this.vy = Math.sin(ang) * hSpd;
    this.z = 8 + Math.random() * 10;
    this.vz = 4.6 + Math.random() * 2.2;
    this.age = 0;
    this.bounces = 0;
    this.squash = 0;
    this.collected = false;
    this.magnetSpeed = 0;
}

DroppedItem.prototype.update = function() {
    this.age += 1;
    if (this.squash > 0) this.squash *= 0.82;

    // Bouncy vertical physics until settled
    if (this.z > 0 || this.vz !== 0) {
        this.z += this.vz;
        this.vz -= 0.34;
        if (this.z <= 0) {
            this.z = 0;
            if (Math.abs(this.vz) > 1.3 && this.bounces < 3) {
                this.vz = -this.vz * 0.56;
                this.bounces += 1;
                this.squash = 0.32;
            } else {
                this.vz = 0;
            }
        }
    }

    // Horizontal pop friction
    this.x += this.vx;
    this.y += this.vy;
    this.vx *= 0.93;
    this.vy *= 0.93;

    // After poppy bounce settles (~38 frames), magnetically glide into player!
    if (this.age >= 38 && player) {
        var dx = player.x - this.x;
        var dy = player.y - this.y;
        var d = Math.hypot(dx, dy);
        if (d < 420 || this.age >= 70) {
            this.magnetSpeed = Math.min(18, this.magnetSpeed + 0.55);
            if (d > 0.001) {
                this.x += (dx / d) * this.magnetSpeed;
                this.y += (dy / d) * this.magnetSpeed;
            }
            // Lift slightly as it flies into player
            this.z = lerp(this.z, 10, 0.15);
            if (d < player.size + 14) {
                this.collected = true;
                addResourceToBag(this.itemName, this.qty);
                var info = RESOURCE_ITEMS[this.itemName];
                spawnChipBurst(player.x, player.y, info ? info.color : [255, 255, 255], 3, 4);
            }
        }
    }
};

DroppedItem.prototype.draw = function() {
    var info = RESOURCE_ITEMS[this.itemName];
    var col = info ? info.color : [220, 220, 220];
    var sx = this.x - cam.x;
    var sy = this.y - cam.y;
    if (sx < -60 || sx > canvas.width + 60 || sy < -60 || sy > canvas.height + 60) return;

    // Ground shadow shrinks softly as item bounces higher
    var shadowScale = Math.max(0.45, 1 - this.z / 65);
    fill(0, 0, 0, 0.25);
    ellipse(sx, sy + 5, 9 * shadowScale, 4 * shadowScale, 0);

    // Subtle squash-and-stretch on bounce landing
    var bob = this.z <= 0.1 ? Math.sin(Date.now() * 0.007 + this.x) * 2 : 0;
    var drawY = sy - this.z - bob;
    var baseSize = 14;
    var w = baseSize * (1 + this.squash);
    var h = baseSize * (1 - this.squash * 0.6);

    fill(0, 0, 0);
    rect(sx - w / 2 - 2, drawY - h / 2 - 2, w + 4, h + 4);

    if (this.itemName === "Wood") {
        fill(col[0], col[1], col[2]);
        rect(sx - w / 2, drawY - h * 0.35, w, h * 0.7);
    } else if (this.itemName === "Stone") {
        fill(col[0], col[1], col[2]);
        rect(sx - w / 2, drawY - h / 2, w, h);
    } else {
        // Simple ore chunk (flat stone rim + colored ore square)
        fill(105, 105, 110);
        rect(sx - w / 2, drawY - h / 2, w, h);
        fill(col[0], col[1], col[2]);
        rect(sx - w * 0.34, drawY - h * 0.34, w * 0.68, h * 0.68);
    }
};

function spawnDroppedItems(x, y, itemName, qty, collectable) {
    var count = Math.max(1, Math.min(8, qty || 1));
    var info = RESOURCE_ITEMS[itemName];
    if (!collectable) {
        spawnChipBurst(x, y - 10, info ? info.color : [180, 180, 180], 10, 6);
        return;
    }
    var perDrop = Math.floor(qty / count);
    var rem = qty % count;
    for (var i = 0; i < count; i++) {
        droppedItems.push(new DroppedItem(x, y, itemName, perDrop + (i < rem ? 1 : 0)));
    }
}

// ---------------------------------------------------------
// 5. WORLD NODES — ROTATED LEAF TREES, MULTI-SQUARE ROCKS & ORES
//    WITH PER-SQUARE INDEPENDENT POP SHAKE ON HIT
// ---------------------------------------------------------

function drawRotatedBox(cx, cy, w, h, angle, col, alpha, borderW, flashAlpha) {
    var b = borderW !== undefined ? borderW : 3;
    ctx.save();
    ctx.translate(cx, cy);
    if (angle) ctx.rotate(angle);
    fill(0, 0, 0, alpha);
    ctx.fillRect(-w / 2 - b, -h / 2 - b, w + b * 2, h + b * 2);
    fill(col[0], col[1], col[2], alpha);
    ctx.fillRect(-w / 2, -h / 2, w, h);
    if (flashAlpha && flashAlpha > 0) {
        fill(255, 255, 255, flashAlpha * alpha);
        ctx.fillRect(-w / 2, -h / 2, w, h);
    }
    ctx.restore();
}

function buildWorldNodeParts(category, size, seed, hasOre) {
    var rng = createSeededRng(Math.floor((seed || 1) * 9973) + 17);
    var parts = [];
    if (category === "tree") {
        // 8 organic slightly-rotated square canopy clusters (back layer first, then lush crown)
        var specs = [
            { x: -1.55, y: 0.05,  w: 1.55, h: 1.25, layer: "back", wind: 0.85, baseRot: -0.22 },
            { x:  1.50, y: 0.08,  w: 1.55, h: 1.25, layer: "back", wind: 0.85, baseRot:  0.20 },
            { x:  0.00, y: 0.15,  w: 1.85, h: 1.20, layer: "back", wind: 0.80, baseRot:  0.05 },
            { x: -1.40, y: -0.58, w: 1.48, h: 1.28, layer: "main", wind: 1.00, baseRot: -0.17 },
            { x:  1.38, y: -0.52, w: 1.48, h: 1.28, layer: "main", wind: 1.00, baseRot:  0.18 },
            { x:  0.00, y: -0.78, w: 2.25, h: 1.65, layer: "main", wind: 1.05, baseRot: -0.06 },
            { x: -0.72, y: -1.52, w: 1.45, h: 1.22, layer: "main", wind: 1.20, baseRot: -0.14 },
            { x:  0.65, y: -1.58, w: 1.50, h: 1.25, layer: "main", wind: 1.25, baseRot:  0.15 }
        ];
        for (var i = 0; i < specs.length; i++) {
            var sp = specs[i];
            parts.push({
                x: (sp.x + (rng() - 0.5) * 0.16) * size,
                y: (sp.y + (rng() - 0.5) * 0.14) * size,
                w: (sp.w + (rng() - 0.5) * 0.14) * size,
                h: (sp.h + (rng() - 0.5) * 0.14) * size,
                baseRot: sp.baseRot + (rng() - 0.5) * 0.14,
                layer: sp.layer,
                wind: sp.wind,
                ox: 0, oy: 0, rot: 0, vx: 0, vy: 0, vrot: 0
            });
        }
    } else {
        // Multi-square geometric boulder: 7 overlapping rotated stone squares!
        var rockSpecs = [
            { x: -0.62, y:  0.14, w: 1.05, h: 0.85, dark: true,  rot: -0.16 },
            { x:  0.64, y:  0.16, w: 1.02, h: 0.82, dark: true,  rot:  0.18 },
            { x:  0.02, y:  0.22, w: 1.25, h: 0.88, dark: false, rot:  0.04 },
            { x: -0.52, y: -0.34, w: 0.96, h: 0.84, dark: false, rot: -0.22 },
            { x:  0.50, y: -0.32, w: 0.94, h: 0.82, dark: false, rot:  0.21 },
            { x: -0.06, y: -0.64, w: 1.06, h: 0.78, dark: true,  rot: -0.09 },
            { x:  0.12, y: -0.22, w: 0.92, h: 0.84, dark: false, rot:  0.11 }
        ];
        for (var i = 0; i < rockSpecs.length; i++) {
            var rs = rockSpecs[i];
            parts.push({
                kind: "rock",
                dark: rs.dark,
                x: (rs.x + (rng() - 0.5) * 0.12) * size,
                y: (rs.y + (rng() - 0.5) * 0.10) * size,
                w: (rs.w + (rng() - 0.5) * 0.12) * size,
                h: (rs.h + (rng() - 0.5) * 0.12) * size,
                baseRot: rs.rot + (rng() - 0.5) * 0.14,
                ox: 0, oy: 0, rot: 0, vx: 0, vy: 0, vrot: 0
            });
        }
        // Angled ore crystal squares embedded across the rock faces
        if (hasOre) {
            var oreSpecs = [
                { x: -0.58, y: -0.22, s: 0.42, rot: -0.28 },
                { x:  0.22, y: -0.68, s: 0.38, rot:  0.24 },
                { x:  0.54, y: -0.10, s: 0.44, rot:  0.32 },
                { x: -0.16, y:  0.16, s: 0.40, rot: -0.18 },
                { x:  0.14, y: -0.20, s: 0.36, rot:  0.15 }
            ];
            for (var i = 0; i < oreSpecs.length; i++) {
                var os = oreSpecs[i];
                parts.push({
                    kind: "ore",
                    x: (os.x + (rng() - 0.5) * 0.10) * size,
                    y: (os.y + (rng() - 0.5) * 0.10) * size,
                    w: (os.s + (rng() - 0.5) * 0.06) * size,
                    h: (os.s + (rng() - 0.5) * 0.06) * size,
                    baseRot: os.rot + (rng() - 0.5) * 0.22,
                    ox: 0, oy: 0, rot: 0, vx: 0, vy: 0, vrot: 0
                });
            }
        }
    }
    return parts;
}

function WorldNode(data) {
    this.id = data.id;
    this.kind = data.kind || "Oak Tree";
    this.category = data.category || (NODE_PALETTES[this.kind] ? NODE_PALETTES[this.kind].category : "rock");
    this.x = data.x;
    this.y = data.y;
    this.size = data.size || (this.category === "tree" ? 26 : 30);
    this.hp = data.hp !== undefined ? data.hp : 100;
    this.maxHp = data.maxHp !== undefined ? data.maxHp : 100;
    this.dropItem = data.dropItem || "Wood";
    this.dropQty = data.dropQty || 3;
    this.seed = data.seed !== undefined ? data.seed : (Math.abs(Math.sin(this.x * 12.9898 + this.y * 78.233)) * 100);
    this.depleted = Boolean(data.depleted);
    this.respawnAt = data.respawnAt || 0;
    this.hitFlash = 0;
    this.shake = 0;
    this.invulnUntil = 0;
    this.alpha = 1;
    this._lastLocalHitAt = 0;
    var pal = NODE_PALETTES[this.kind];
    this.parts = buildWorldNodeParts(this.category, this.size, this.seed, Boolean(pal && pal.ore));
}

WorldNode.prototype.triggerHitPop = function(intensity) {
    var power = intensity || 1;
    this.hitFlash = 8;
    this.shake = 8 * power;
    if (!this.parts) return;
    for (var i = 0; i < this.parts.length; i++) {
        var pt = this.parts[i];
        var ang = Math.atan2(pt.y, pt.x) + (Math.random() - 0.5) * 1.4;
        var kick = (2.4 + Math.random() * 3.8) * power;
        pt.vx += Math.cos(ang) * kick;
        pt.vy += Math.sin(ang) * kick - (1.0 + Math.random() * 1.6) * power;
        pt.vrot += (Math.random() - 0.5) * 0.28 * power;
    }
};

WorldNode.prototype.isVisible = function() {
    if (this.depleted) return false;
    var margin = this.category === "tree" ? 240 : 120;
    var sx = this.x - cam.x;
    var sy = this.y - cam.y;
    return sx >= -margin && sx <= canvas.width + margin && sy >= -margin && sy <= canvas.height + margin;
};

WorldNode.prototype.updateVisual = function() {
    if (this.depleted) {
        if ((!window.mp || !window.mp.isOnline()) && this.respawnAt > 0 && Date.now() >= this.respawnAt) {
            this.depleted = false;
            this.hp = this.maxHp;
            this.respawnAt = 0;
            this.triggerHitPop(0.75);
        }
        return;
    }
    if (this.hitFlash > 0) this.hitFlash -= 1;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - 0.55);

    // Update each individual square's spring-pop shake independently!
    if (this.parts) {
        var dtScale = typeof frameDt === "number" ? Math.min(2.5, frameDt * 100) : 1;
        for (var i = 0; i < this.parts.length; i++) {
            var pt = this.parts[i];
            if (Math.abs(pt.ox) > 0.01 || Math.abs(pt.oy) > 0.01 || Math.abs(pt.vx) > 0.01 || Math.abs(pt.vy) > 0.01 || Math.abs(pt.rot) > 0.001 || Math.abs(pt.vrot) > 0.001) {
                pt.vx += (-pt.ox * 0.24) * dtScale;
                pt.vy += (-pt.oy * 0.24) * dtScale;
                pt.vrot += (-pt.rot * 0.26) * dtScale;
                var damp = Math.pow(0.76, dtScale);
                pt.vx *= damp;
                pt.vy *= damp;
                pt.vrot *= damp;
                pt.ox += pt.vx * dtScale;
                pt.oy += pt.vy * dtScale;
                pt.rot += pt.vrot * dtScale;
            } else {
                pt.ox = 0; pt.oy = 0; pt.rot = 0;
                pt.vx = 0; pt.vy = 0; pt.vrot = 0;
            }
        }
    }

    var behind = false;
    if (typeof player !== "undefined" && player) {
        if (this.category === "tree") {
            var s = this.size;
            if (
                player.x > this.x - s * 3.1 &&
                player.x < this.x + s * 3.1 &&
                player.y < this.y + s * 0.4 &&
                player.y > this.y - s * 5.6
            ) {
                behind = true;
            }
        } else {
            if (dist(player.x, player.y, this.x, this.y - this.size * 0.25) < this.size * 1.45 && player.y < this.y + 8) {
                behind = true;
            }
        }
    }
    this.alpha = lerp(this.alpha, behind ? 0.36 : 1, 0.14);
};

WorldNode.prototype.collidePlayer = function(p) {
    if (this.depleted) return;
    var colRadius = this.category === "tree" ? this.size * 0.56 : this.size * 0.82;
    var dx = p.x - this.x;
    var dy = p.y - this.y;
    var minD = colRadius + p.size;
    if (Math.abs(dx) < minD && Math.abs(dy) < minD) {
        var d = Math.hypot(dx, dy);
        if (d < minD && d > 0.001) {
            var push = minD - d;
            p.x += (dx / d) * push;
            p.y += (dy / d) * push;
        }
    }
};

// Helper for crisp angled branch lines (black outline + flat brown fill)
function drawBranch(x1, y1, x2, y2, thickness, col, alpha) {
    strokeWeight(thickness + 5);
    stroke(0, 0, 0, alpha);
    line(x1, y1, x2, y2);
    strokeWeight(thickness);
    stroke(col[0], col[1], col[2], alpha);
    line(x1, y1, x2, y2);
}

// Pass 1 (BEFORE players): trunk + full angled branches OR rock/ore when player is in front
WorldNode.prototype.drawBase = function() {
    if (!this.isVisible()) return;
    var pal = NODE_PALETTES[this.kind] || NODE_PALETTES["Stone Rock"];
    var shakeX = this.shake > 0 ? Math.sin(this.shake * 2.8) * this.shake * 0.5 : 0;
    var sx = this.x - cam.x + shakeX;
    var sy = this.y - cam.y;
    var s = this.size;

    if (this.category === "tree") {
        // Standardized soft ground shadow
        fill(0, 0, 0, 0.22);
        ellipse(sx, sy + 5, s * 1.45, s * 0.52, 0);

        var tw = s * 0.85;
        var th = s * 2.75;

        // Angled branches reaching outward into left, right & upper canopy
        drawBranch(sx - tw * 0.25, sy - th * 0.58, sx - s * 1.65, sy - th * 0.92, s * 0.34, pal.trunk, 1);
        drawBranch(sx - s * 0.95,  sy - th * 0.75, sx - s * 1.25, sy - th * 1.18, s * 0.24, pal.trunk, 1);
        drawBranch(sx + tw * 0.25, sy - th * 0.52, sx + s * 1.6,  sy - th * 0.88, s * 0.34, pal.trunk, 1);
        drawBranch(sx + s * 0.9,   sy - th * 0.7,  sx + s * 1.2,  sy - th * 1.14, s * 0.24, pal.trunk, 1);
        drawBranch(sx - tw * 0.15, sy - th * 0.85, sx - s * 0.75, sy - th * 1.32, s * 0.28, pal.trunk, 1);
        drawBranch(sx + tw * 0.15, sy - th * 0.85, sx + s * 0.7,  sy - th * 1.3,  s * 0.28, pal.trunk, 1);

        // Clean flat blocky trunk + roots
        fill(0, 0, 0);
        rect(sx - tw / 2 - 3, sy - th - 3, tw + 6, th + 6);
        rect(sx - tw * 0.85 - 3, sy - s * 0.32 - 3, tw * 1.7 + 6, s * 0.38 + 6);
        fill(pal.trunk[0], pal.trunk[1], pal.trunk[2]);
        rect(sx - tw * 0.85, sy - s * 0.32, tw * 1.7, s * 0.38);
        rect(sx - tw / 2, sy - th, tw, th);

        if (this.hitFlash > 0) {
            fill(255, 255, 255, 0.5);
            rect(sx - tw / 2, sy - th, tw, th);
        }
        return;
    }

    if (typeof player === "undefined" || !player || player.y >= this.y) {
        this.drawRockOrOre(sx, sy, s, pal, 1);
    }
};

// Pass 2 (AFTER players): rotated swaying leaf squares (each popping independently on hit!) + behind-player rocks
WorldNode.prototype.drawCanopy = function() {
    if (!this.isVisible()) return;
    var pal = NODE_PALETTES[this.kind] || NODE_PALETTES["Stone Rock"];
    var sx = this.x - cam.x;
    var sy = this.y - cam.y;
    var s = this.size;

    if (this.category !== "tree") {
        if (typeof player !== "undefined" && player && player.y < this.y) {
            this.drawRockOrOre(sx, sy, s, pal, this.alpha);
        }
        this.drawHealthBar(sx, sy + s * 0.95, s * 1.8);
        return;
    }

    var wind = Math.sin(Date.now() * 0.0014 + this.seed * 0.15) * 2.6;
    var a = this.alpha;
    var cy = sy - s * 2.95;
    var flashA = this.hitFlash > 0 ? 0.35 : 0;

    // Draw back-layer rotated leaf squares first, then main upper canopy squares
    if (this.parts) {
        for (var i = 0; i < this.parts.length; i++) {
            var pt = this.parts[i];
            var col = pt.layer === "back" ? pal.leavesBack : pal.leaves;
            var px = sx + pt.x + wind * pt.wind + pt.ox;
            var py = cy + pt.y + pt.oy;
            var ang = pt.baseRot + wind * 0.015 * pt.wind + pt.rot;
            drawRotatedBox(px, py, pt.w, pt.h, ang, col, a, 3, flashA);
        }
    }

    // Subtle upper twig forks peeking cleanly at base of canopy
    drawBranch(sx - s * 0.3, cy + s * 0.52, sx - s * 1.15, cy + s * 0.08, s * 0.22, pal.trunk, a);
    drawBranch(sx + s * 0.3, cy + s * 0.52, sx + s * 1.12, cy + s * 0.10, s * 0.22, pal.trunk, a);

    this.drawHealthBar(sx, sy + s * 0.85, s * 2.0);
};

// Multi-square geometric boulder + rotated ore crystal chunks (each shakes independently on hit!)
WorldNode.prototype.drawRockOrOre = function(sx, sy, s, pal, a) {
    fill(0, 0, 0, 0.22 * a);
    ellipse(sx, sy + s * 0.48, s * 1.25, s * 0.46, 0);

    var flashA = this.hitFlash > 0 ? 0.48 : 0;
    var darkCol = pal.rockDark || pal.rock;

    if (this.parts) {
        for (var i = 0; i < this.parts.length; i++) {
            var pt = this.parts[i];
            var col = pt.kind === "ore" ? pal.ore : (pt.dark ? darkCol : pal.rock);
            if (!col) continue;
            var border = pt.kind === "ore" ? 2.5 : 3;
            drawRotatedBox(
                sx + pt.x + pt.ox,
                sy + pt.y + pt.oy,
                pt.w,
                pt.h,
                pt.baseRot + pt.rot,
                col,
                a,
                border,
                flashA
            );
        }
    }
};

WorldNode.prototype.drawHealthBar = function(sx, sy, barW) {
    if (this.hp >= this.maxHp || this.hp <= 0) return;
    fill(0, 0, 0);
    rect(sx - barW / 2 - 2, sy, barW + 4, 8);
    fill(200, 30, 30);
    rect(sx - barW / 2, sy + 2, barW, 4);
    fill(40, 220, 60);
    rect(sx - barW / 2, sy + 2, constrain(this.hp / this.maxHp, 0, 1) * barW, 4);
};

// Deterministic local world generator (matches server/server.js for Offline Solo)
function createSeededRng(seed) {
    var s = seed >>> 0;
    return function() {
        s = (s * 1664525 + 1013904223) >>> 0;
        return s / 4294967296;
    };
}

function isBlockedWorldSpawn(x, y) {
    if (x > -380 && x < 920 && y > -860 && y < 860) return true;
    var portals = [[-18550, 0], [16550, 0], [0, -19550], [0, 17550]];
    for (var i = 0; i < portals.length; i++) {
        if (dist(x, y, portals[i][0], portals[i][1]) < 420) return true;
    }
    return false;
}

function generateLocalWorldNodes() {
    worldNodes = [];
    var rng = createSeededRng(133742);
    var idNum = 1;

    function addRegion(count, minX, maxX, minY, maxY, spec) {
        var attempts = 0;
        var placed = 0;
        while (placed < count && attempts < count * 8) {
            attempts++;
            var x = Math.round(minX + rng() * (maxX - minX));
            var y = Math.round(minY + rng() * (maxY - minY));
            if (isBlockedWorldSpawn(x, y)) continue;
            var overlap = false;
            for (var i = 0; i < worldNodes.length; i++) {
                if (dist(x, y, worldNodes[i].x, worldNodes[i].y) < 165) {
                    overlap = true;
                    break;
                }
            }
            if (overlap) continue;
            worldNodes.push(new WorldNode({
                id: "wn_" + (idNum++),
                kind: spec.kind,
                category: spec.category,
                x: x,
                y: y,
                size: spec.size + Math.round((rng() - 0.5) * 6),
                hp: spec.hp,
                maxHp: spec.hp,
                dropItem: spec.dropItem,
                dropQty: spec.dropQty,
                seed: rng() * 100
            }));
            placed++;
        }
    }

    // Plains — Oak Trees, Stone Rocks, Copper Ore
    addRegion(42, -3800, 2200, -2800, 2800, { kind: "Oak Tree", category: "tree", size: 26, hp: 70, dropItem: "Wood", dropQty: 3 });
    addRegion(20, -3500, 2000, -2400, 2400, { kind: "Stone Rock", category: "rock", size: 28, hp: 80, dropItem: "Stone", dropQty: 3 });
    addRegion(26, -3400, 1800, -2000, 2000, { kind: "Copper Ore", category: "ore", size: 28, hp: 90, dropItem: "Copper Ore", dropQty: 3 });

    // Desert — Desert Trees, Sandstone, Iron Ore & Coal
    addRegion(28, -17500, -4900, -3200, 3200, { kind: "Desert Tree", category: "tree", size: 24, hp: 85, dropItem: "Wood", dropQty: 3 });
    addRegion(24, -17500, -4900, -3200, 3200, { kind: "Sandstone Rock", category: "rock", size: 30, hp: 100, dropItem: "Stone", dropQty: 4 });
    addRegion(28, -17500, -5000, -3000, 3000, { kind: "Iron Ore", category: "ore", size: 30, hp: 140, dropItem: "Iron Ore", dropQty: 3 });
    addRegion(20, -16500, -5000, -3000, 3000, { kind: "Coal Ore", category: "ore", size: 28, hp: 110, dropItem: "Coal", dropQty: 3 });

    // Snow — Pine Trees, Frost Rocks, Frostium Ore
    addRegion(36, 3000, 16000, -3200, 3200, { kind: "Pine Tree", category: "tree", size: 27, hp: 110, dropItem: "Wood", dropQty: 4 });
    addRegion(20, 3000, 16000, -3000, 3000, { kind: "Frost Rock", category: "rock", size: 30, hp: 130, dropItem: "Stone", dropQty: 4 });
    addRegion(26, 3200, 16000, -3000, 3000, { kind: "Frostium Ore", category: "ore", size: 30, hp: 200, dropItem: "Frostium Ore", dropQty: 3 });

    // Forest — Tall Elf Trees, Stone Rocks, Mythril Ore
    addRegion(44, -3800, 5000, -18500, -9300, { kind: "Elf Tree", category: "tree", size: 30, hp: 130, dropItem: "Wood", dropQty: 5 });
    addRegion(18, -3500, 4500, -18500, -9500, { kind: "Stone Rock", category: "rock", size: 30, hp: 150, dropItem: "Stone", dropQty: 4 });
    addRegion(24, -3500, 4500, -18500, -9500, { kind: "Mythril Ore", category: "ore", size: 30, hp: 260, dropItem: "Mythril Ore", dropQty: 3 });

    // Molten — Charred Trees, Obsidian Rocks, Magma Ore
    addRegion(24, -3600, 4600, 9400, 17000, { kind: "Charred Tree", category: "tree", size: 27, hp: 150, dropItem: "Wood", dropQty: 4 });
    addRegion(22, -3600, 4600, 9400, 17000, { kind: "Obsidian Rock", category: "rock", size: 32, hp: 220, dropItem: "Stone", dropQty: 5 });
    addRegion(26, -3600, 4600, 9400, 17000, { kind: "Magma Ore", category: "ore", size: 32, hp: 320, dropItem: "Magma Ore", dropQty: 3 });
}

function addResourceToBag(itemName, qty) {
    if (!player || !itemName || !qty) return;
    if (typeof addItemToPlayerInventory === "function") {
        addItemToPlayerInventory(player, itemName, qty, false);
    } else {
        if (!player.bag) player.bag = {};
        player.bag[itemName] = (player.bag[itemName] || 0) + qty;
    }
}

// Unified Base Pass (BEFORE NPCs & Players)
function drawWorldBase() {
    drawVillageBase();
    for (var i = 0; i < worldNodes.length; i++) {
        worldNodes[i].updateVisual();
        worldNodes[i].collidePlayer(player);
        worldNodes[i].drawBase();
    }
}

// Unified Foreground Pass (AFTER Players, BEFORE HUD)
function drawWorldForeground() {
    for (var i = droppedItems.length - 1; i >= 0; i--) {
        droppedItems[i].update();
        if (droppedItems[i].collected) {
            droppedItems.splice(i, 1);
            continue;
        }
        droppedItems[i].draw();
    }
    drawVillageForeground();
    for (var i = 0; i < worldNodes.length; i++) {
        worldNodes[i].drawCanopy();
    }
    for (var i = chipParticles.length - 1; i >= 0; i--) {
        chipParticles[i].update();
        chipParticles[i].draw();
        if (chipParticles[i].life <= 0) {
            chipParticles.splice(i, 1);
        }
    }
}
