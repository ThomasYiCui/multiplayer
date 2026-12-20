// =========================================================
// WORLD MODULE — BIOMES, EXPANDED VILLAGE HUB, TWO-PASS
// SILHOUETTE TREES/ROCKS/ORES, UNIFIED Y-SORTED DEPTH,
// BOUNCY ITEM DROPS & PARTICLES
// =========================================================

var cam = {
    x: (typeof player !== "undefined" && player ? player.x : 200) - (typeof canvas !== "undefined" && canvas ? canvas.width / 2 : 640),
    y: (typeof player !== "undefined" && player ? player.y : 0) - (typeof canvas !== "undefined" && canvas ? canvas.height / 2 : 360),
};

var worldNodes = [];
var chipParticles = [];
var droppedItems = [];
var inventoryOpen = false;
var wrongToolNoticeAt = 0;

// Internal per-frame guard so drawWorldForeground() doesn't double-render
// when drawAdventureWorldSorted() / drawWorldWithDepth() already ran this frame.
var _lastUnifiedWorldSortFrame = -1;
var _nodeScratchCache = null;

// ---------------------------------------------------------
// 1. SIMPLE 1.0-STYLE WORLD NODE PALETTES
//    (Items, Tools, Armor & Recipes live in items.js)
// ---------------------------------------------------------

// Simple flat colors matching Adventure Game 1.0's clean geometric look
var NODE_PALETTES = {
    "Oak Tree":       { category: "tree", trunk: [105, 62, 26], leaves: [44, 136, 40],  leavesBack: [30, 102, 30],   chip: [115, 70, 32], leafChip: [44, 136, 40] },
    "Desert Tree":    { category: "tree", trunk: [128, 88, 46], leaves: [86, 142, 60],  leavesBack: [62, 108, 46],   chip: [128, 88, 46], leafChip: [86, 142, 60] },
    "Pine Tree":      { category: "tree", trunk: [90, 56, 32],  leaves: [44, 118, 108], leavesBack: [205, 224, 232], chip: [90, 56, 32],  leafChip: [205, 224, 232] },
    "Elf Tree":       { category: "tree", trunk: [72, 48, 34],  leaves: [24, 152, 92],  leavesBack: [14, 106, 66],   chip: [72, 48, 34],  leafChip: [24, 152, 92] },
    "Charred Tree":   { category: "tree", trunk: [50, 40, 38],  leaves: [195, 68, 20],  leavesBack: [122, 36, 16],   chip: [50, 40, 38],  leafChip: [215, 86, 24] },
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

// Exported Elf Forest woodland generation specs (~145 lush Elf Trees + Rocks + Mythril)
var ELF_FOREST_TREE_SPECS = [
    { count: 100, minX: -4200, maxX: 9500, minY: -23500, maxY: -9600, spec: { kind: "Elf Tree", category: "tree", size: 30, hp: 130, dropItem: "Wood", dropQty: 5 } },
    { count: 45,  minX: -3600, maxX: 4800, minY: -19200, maxY: -9600, spec: { kind: "Elf Tree", category: "tree", size: 32, hp: 135, dropItem: "Wood", dropQty: 5 } },
    { count: 24,  minX: -4000, maxX: 9000, minY: -23200, maxY: -9600, spec: { kind: "Stone Rock", category: "rock", size: 30, hp: 150, dropItem: "Stone", dropQty: 4 } },
    { count: 38,  minX: -4000, maxX: 9000, minY: -23200, maxY: -9600, spec: { kind: "Mythril Ore", category: "ore", size: 30, hp: 260, dropItem: "Mythril Ore", dropQty: 3 } }
];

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
    if (typeof grass !== "undefined" && Array.isArray(grass)) {
        strokeWeight(5);
        var wind = Math.sin(Date.now() * 0.002) * 2.4;
        for (var i = 0; i < grass.length; i += 1) {
            var gx = grass[i][0];
            var gy = grass[i][1];
            var ga = (typeof player !== "undefined" && player && dist(player.x, player.y, gx, gy) < 42) ? 0.36 : 1;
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
}

// ---------------------------------------------------------
// 3. VILLAGE WALLS, BUILDINGS & NEW HUB LANDMARKS
//    (UNIFIED COLLISION, Y-SORTING & BEHIND-TRANSPARENCY)
// ---------------------------------------------------------

// Exact original village wall dimensions with base collision + visual height + behind-transparency
var VILLAGE_WALLS = [
    { id: "top",        x: -230, y: -700, w: 1000, h: 130, frontY: -640, frontH: 100, colY: -640, colH: 70,   sortY: -570, alpha: 1 },
    { id: "leftTop",    x: -230, y: -650, w: 60,   h: 575, frontY: -150, frontH: 100, colY: -605, colH: 530,  sortY: -75,  alpha: 1 },
    { id: "leftBottom", x: -230, y: 100,  w: 60,   h: 550, frontY: null, frontH: 0,   colY: 145,  colH: 505,  sortY: 650,  alpha: 1 },
    { id: "right",      x: 770,  y: -700, w: 60,   h: 1360, frontY: null, frontH: 0,  colY: -655, colH: 1315, sortY: 660,  alpha: 1 },
    { id: "bottom",     x: -230, y: 600,  w: 1059, h: 130, frontY: 660,  frontH: 100, colY: 650,  colH: 80,   sortY: 730,  alpha: 1 }
];

var VILLAGE_BUILDINGS = [
    { id: "zeminia",  x: 50,  y: -425, sortY: -250, alpha: 1 },
    { id: "bliskana", x: 300, y: -425, sortY: -250, alpha: 1 },
    { id: "bob",      x: 50,  y: -125, sortY: 50,   alpha: 1 },
    { id: "todd",     x: 300, y: -125, sortY: 50,   alpha: 1 }
];

// New Starter Village Hub Landmarks (clean geometric Adventure Game 1.0 style)
var VILLAGE_LANDMARKS = [
    {
        id: "merchant_stall",
        name: "Merchant",
        kind: "merchant",
        x: -150, y: -365, w: 108, h: 120,
        colX: -150, colY: -330, colW: 108, colH: 82,
        sortY: -248,
        interactX: -95, interactY: -220,
        prompt: "Spacebar to sell goods to the Merchant",
        alpha: 1
    },
    {
        id: "storage_chest",
        name: "Storage Chest",
        kind: "chest",
        x: 542, y: -308, w: 82, h: 60,
        colX: 542, colY: -292, colW: 82, colH: 44,
        sortY: -248,
        interactX: 575, interactY: -220,
        prompt: "Spacebar to open Storage Chest",
        alpha: 1
    },
    {
        id: "bounty_board",
        name: "Bounty Board",
        kind: "bounty_board",
        x: -137, y: -6, w: 84, h: 58,
        colX: -137, colY: 22, colW: 84, colH: 30,
        sortY: 52,
        interactX: -95, interactY: 80,
        prompt: "Spacebar to check Bounty Board & Achievements",
        alpha: 1
    },
    {
        id: "skill_master_stall",
        name: "Skill Master",
        kind: "skill_master",
        x: 546, y: -68, w: 110, h: 120,
        colX: 546, colY: -32, colW: 110, colH: 82,
        sortY: 50,
        interactX: 575, interactY: 80,
        prompt: "Spacebar to browse Skill Books with the Skill Master",
        alpha: 1
    }
];

function collideCircleRect(rx, ry, rw, rh, t) {
    if (!t) return;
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

function getWallSortY(w) {
    return (typeof w.sortY === "number") ? w.sortY : (w.colY + w.colH);
}

function getBuildingSortY(b) {
    return (typeof b.sortY === "number") ? b.sortY : (b.y + 175);
}

function isPlayerBehindWall(w) {
    if (typeof player === "undefined" || !player) return false;
    var splitY = w.colY + 25;
    return (
        player.x + player.size > w.x - 10 &&
        player.x - player.size < w.x + w.w + 10 &&
        player.y < splitY &&
        player.y > w.y - 45
    );
}

function isPlayerBehindBuilding(b) {
    if (typeof player === "undefined" || !player) return false;
    return (
        player.x + player.size > b.x - 8 &&
        player.x - player.size < b.x + 208 &&
        player.y < getBuildingSortY(b) &&
        player.y > b.y - 45
    );
}

function isPlayerBehindLandmark(lm) {
    if (typeof player === "undefined" || !player) return false;
    return (
        player.x + player.size > lm.x - 8 &&
        player.x - player.size < lm.x + lm.w + 8 &&
        player.y < lm.sortY &&
        player.y > lm.y - 38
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

function drawVillageLandmarkShape(lm, a) {
    var sx = lm.x - cam.x;
    var sy = lm.y - cam.y;
    if (sx > canvas.width + 80 || sx + lm.w < -80 || sy > canvas.height + 80 || sy + lm.h + 40 < -80) return;

    if (lm.kind === "merchant") {
        // Warm Teal Merchant Stall — sell unused gear & resources!
        fill(0, 0, 0, 0.22 * a);
        ellipse(sx + lm.w / 2, sy + lm.h + 4, lm.w * 0.52, 14, 0);

        // Timber stall backing & counter (outer 3px black border)
        fill(0, 0, 0, a);
        rect(sx - 3, sy + 42 - 3, lm.w + 6, 80 + 6);
        // Back wall interior
        fill(82, 46, 18, a);
        rect(sx, sy + 42, lm.w, 54);
        // Wooden side posts
        fill(108, 60, 22, a);
        rect(sx, sy + 42, 12, 80);
        rect(sx + lm.w - 12, sy + 42, 12, 80);
        // Front counter plank
        fill(0, 0, 0, a);
        rect(sx - 3, sy + 92 - 3, lm.w + 6, 30 + 6);
        fill(124, 72, 28, a);
        rect(sx, sy + 92, lm.w, 30);
        // Gold coin stack + crate wares on counter
        fill(0, 0, 0, a);
        rect(sx + 68, sy + 96, 20, 14);
        fill(238, 194, 46, a);
        rect(sx + 70, sy + 98, 16, 10);
        fill(0, 0, 0, a);
        ellipse(sx + 88, sy + 109, 7, 5, 0);
        fill(250, 212, 68, a);
        ellipse(sx + 88, sy + 109, 5, 3.2, 0);

        // Stepped Warm Teal Awning Roof (exact 1.0 stepped roof silhouette!)
        fill(0, 0, 0, a);
        rect(sx - 6, sy + 6, lm.w + 12, 48);
        rect(sx + 16, sy - 4, lm.w - 32, 48);
        rect(sx + 34, sy - 12, lm.w - 68, 44);
        // Striped warm teal awning panels
        fill(28, 134, 128, a);
        rect(sx - 3, sy + 9, 24, 42);
        rect(sx + lm.w - 21, sy + 9, 24, 42);
        fill(44, 164, 156, a);
        rect(sx + 19, sy - 1, 20, 42);
        rect(sx + lm.w - 39, sy - 1, 20, 42);
        fill(62, 186, 176, a);
        rect(sx + 37, sy - 9, lm.w - 74, 44);
        // Crisp warm cream trim strip along awning hem
        fill(238, 224, 182, a);
        rect(sx - 3, sy + 45, lm.w + 6, 6);

        // Friendly Merchant NPC behind counter
        var mx = lm.interactX - cam.x;
        var my = sy + 114;
        fill(0, 0, 0, a);
        ellipse(mx, my, 21, 21, 0);
        fill(34, 156, 148, a);
        ellipse(mx, my, 18, 18, 0);
        fill(255, 212, 82, a);
        rect(mx - 6, my - 3, 12, 6);
    } else if (lm.kind === "chest") {
        // Sturdy Iron-Banded Wooden Storage Chest
        fill(0, 0, 0, 0.24 * a);
        ellipse(sx + lm.w / 2, sy + lm.h + 4, lm.w * 0.56, 13, 0);

        // Stone base pad
        fill(0, 0, 0, a);
        rect(sx - 6, sy + 10, lm.w + 12, lm.h - 4);
        fill(102, 106, 112, a);
        rect(sx - 3, sy + 13, lm.w + 6, lm.h - 10);

        // Main chest body (3px black border)
        fill(0, 0, 0, a);
        rect(sx - 3, sy - 3, lm.w + 6, lm.h + 6);
        // Lower oak box
        fill(122, 66, 24, a);
        rect(sx, sy + 24, lm.w, lm.h - 24);
        // Upper domed oak lid
        fill(152, 88, 36, a);
        rect(sx, sy, lm.w, 23);
        // Lid seam line
        fill(0, 0, 0, a);
        rect(sx, sy + 22, lm.w, 3);

        // Vertical forged iron bands
        fill(0, 0, 0, a);
        rect(sx + 10, sy, 14, lm.h);
        rect(sx + lm.w - 24, sy, 14, lm.h);
        fill(84, 92, 104, a);
        rect(sx + 12, sy + 2, 10, lm.h - 4);
        rect(sx + lm.w - 22, sy + 2, 10, lm.h - 4);
        // Subtle rivet dots
        fill(142, 152, 166, a);
        rect(sx + 15, sy + 7, 4, 4);
        rect(sx + 15, sy + lm.h - 11, 4, 4);
        rect(sx + lm.w - 19, sy + 7, 4, 4);
        rect(sx + lm.w - 19, sy + lm.h - 11, 4, 4);

        // Center brass lock clasp
        var lx = sx + lm.w / 2;
        fill(0, 0, 0, a);
        rect(lx - 10, sy + 16, 20, 20);
        fill(236, 190, 48, a);
        rect(lx - 7, sy + 19, 14, 14);
        fill(40, 30, 14, a);
        rect(lx - 2, sy + 23, 4, 7);
    } else if (lm.kind === "bounty_board") {
        // Physical Wooden Bounty Noticeboard with Pinned Parchments
        fill(0, 0, 0, 0.22 * a);
        ellipse(sx + lm.w / 2, sy + lm.h + 2, lm.w * 0.54, 11, 0);

        // Twin wooden legs planted in ground
        fill(0, 0, 0, a);
        rect(sx + 8, sy + 36, 14, 24);
        rect(sx + lm.w - 22, sy + 36, 14, 24);
        fill(96, 52, 18, a);
        rect(sx + 11, sy + 38, 8, 19);
        rect(sx + lm.w - 19, sy + 38, 8, 19);

        // Main outer wooden board frame
        fill(0, 0, 0, a);
        rect(sx - 3, sy - 3, lm.w + 6, 46);
        fill(116, 64, 24, a);
        rect(sx, sy, lm.w, 40);
        // Recessed cork/plank backing
        fill(0, 0, 0, a);
        rect(sx + 5, sy + 5, lm.w - 10, 30);
        fill(152, 102, 52, a);
        rect(sx + 7, sy + 7, lm.w - 14, 26);

        // Small peaked wooden rain-cap roof on top of board
        fill(0, 0, 0, a);
        rect(sx - 7, sy - 9, lm.w + 14, 10);
        fill(92, 48, 16, a);
        rect(sx - 4, sy - 6, lm.w + 8, 5);

        // 3 Crisp Pinned Parchment Bounty Sheets with Red Wax Pins!
        var sheets = [
            { x: sx + 11, y: sy + 10, w: 17, h: 19 },
            { x: sx + 34, y: sy + 11, w: 18, h: 18 },
            { x: sx + 57, y: sy + 9,  w: 16, h: 20 }
        ];
        for (var i = 0; i < sheets.length; i++) {
            var sh = sheets[i];
            fill(0, 0, 0, a);
            rect(sh.x - 1, sh.y - 1, sh.w + 2, sh.h + 2);
            fill(244, 232, 190, a);
            rect(sh.x, sh.y, sh.w, sh.h);
            // Tiny dark ink lines
            fill(95, 72, 46, a);
            rect(sh.x + 3, sh.y + 7, sh.w - 6, 2);
            rect(sh.x + 3, sh.y + 11, sh.w - 8, 2);
            // Red pin dot at top center
            fill(216, 48, 42, a);
            rect(sh.x + Math.floor(sh.w / 2) - 2, sh.y + 2, 4, 4);
        }
    } else if (lm.kind === "skill_master") {
        // Royal Violet Skill Master Stall — rotating Skill Books!
        fill(0, 0, 0, 0.22 * a);
        ellipse(sx + lm.w / 2, sy + lm.h + 4, lm.w * 0.52, 14, 0);

        // Timber stall backing & counter
        fill(0, 0, 0, a);
        rect(sx - 3, sy + 42 - 3, lm.w + 6, 80 + 6);
        fill(64, 38, 78, a);
        rect(sx, sy + 42, lm.w, 54);
        fill(96, 54, 24, a);
        rect(sx, sy + 42, 12, 80);
        rect(sx + lm.w - 12, sy + 42, 12, 80);
        // Front counter
        fill(0, 0, 0, a);
        rect(sx - 3, sy + 92 - 3, lm.w + 6, 30 + 6);
        fill(112, 62, 26, a);
        rect(sx, sy + 92, lm.w, 30);

        // Open Glowing Skill Tome on counter
        fill(0, 0, 0, a);
        rect(sx + 66, sy + 95, 28, 18);
        fill(92, 44, 152, a);
        rect(sx + 68, sy + 97, 24, 14);
        fill(248, 240, 206, a);
        rect(sx + 70, sy + 99, 9, 10);
        rect(sx + 81, sy + 99, 9, 10);

        // Stepped Royal Violet Roof
        fill(0, 0, 0, a);
        rect(sx - 6, sy + 6, lm.w + 12, 48);
        rect(sx + 16, sy - 4, lm.w - 32, 48);
        rect(sx + 34, sy - 12, lm.w - 68, 44);
        fill(84, 42, 142, a);
        rect(sx - 3, sy + 9, 24, 42);
        rect(sx + lm.w - 21, sy + 9, 24, 42);
        fill(106, 56, 174, a);
        rect(sx + 19, sy - 1, 20, 42);
        rect(sx + lm.w - 39, sy - 1, 20, 42);
        fill(128, 72, 204, a);
        rect(sx + 37, sy - 9, lm.w - 74, 44);
        // Royal gold trim strip
        fill(236, 194, 58, a);
        rect(sx - 3, sy + 45, lm.w + 6, 6);

        // Royal Violet Skill Master NPC circle
        var smx = lm.interactX - cam.x;
        var smy = sy + 114;
        fill(0, 0, 0, a);
        ellipse(smx, smy, 21, 21, 0);
        fill(126, 68, 212, a);
        ellipse(smx, smy, 18, 18, 0);
        fill(244, 208, 78, a);
        ellipse(smx, smy - 2, 5, 5, 0);
    }
}

function updateAndCollideVillage() {
    var npcList = (typeof npcs !== "undefined" && Array.isArray(npcs)) ? npcs : [];
    var hasPlayer = typeof player !== "undefined" && player;

    for (var i = 0; i < VILLAGE_WALLS.length; i++) {
        var w = VILLAGE_WALLS[i];
        var behind = isPlayerBehindWall(w);
        w.alpha = lerp(w.alpha, behind ? 0.36 : 1, 0.14);
        if (hasPlayer) collideCircleRect(w.x, w.colY, w.w, w.colH, player);
        for (var j = 0; j < npcList.length; j++) {
            collideCircleRect(w.x, w.colY, w.w, w.colH, npcList[j]);
        }
    }
    for (var i = 0; i < VILLAGE_BUILDINGS.length; i++) {
        var b = VILLAGE_BUILDINGS[i];
        var behindB = isPlayerBehindBuilding(b);
        b.alpha = lerp(b.alpha, behindB ? 0.36 : 1, 0.14);
        if (hasPlayer) collideCircleRect(b.x, b.y + 45, 200, 130, player);
        for (var j = 0; j < npcList.length; j++) {
            collideCircleRect(b.x, b.y + 45, 200, 130, npcList[j]);
        }
    }
    for (var i = 0; i < VILLAGE_LANDMARKS.length; i++) {
        var lm = VILLAGE_LANDMARKS[i];
        var behindL = isPlayerBehindLandmark(lm);
        lm.alpha = lerp(lm.alpha, behindL ? 0.36 : 1, 0.14);
        if (hasPlayer) collideCircleRect(lm.colX, lm.colY, lm.colW, lm.colH, player);
        for (var j = 0; j < npcList.length; j++) {
            collideCircleRect(lm.colX, lm.colY, lm.colW, lm.colH, npcList[j]);
        }
    }
}

function drawBlacksmithAnvilOnly() {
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
    }
}

function drawBlacksmithStatusBanner() {
    var ax = 415 - cam.x;
    var ay = -232 - cam.y;
    if (ax <= -120 || ax >= canvas.width + 120 || ay <= -160 || ay >= canvas.height + 160) return;

    // Live Blacksmith forging sparks + overhead timer banner
    if (typeof player !== "undefined" && player && player.blacksmithJob) {
        var job = player.blacksmithJob;
        var remMs = Math.max(0, job.finishAt - Date.now());
        var bx = 400 - cam.x;
        var by = -456 - cam.y;
        if (remMs > 0) {
            if (typeof frameCount === "number" && frameCount % 18 === 0) {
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

function drawBlacksmithAnvilAndStatus() {
    drawBlacksmithAnvilOnly();
    drawBlacksmithStatusBanner();
}

function drawVillageBase(refY) {
    updateAndCollideVillage();
    var splitY = (typeof refY === "number") ? refY : ((typeof player !== "undefined" && player) ? player.y : Infinity);

    for (var i = 0; i < VILLAGE_WALLS.length; i++) {
        var w = VILLAGE_WALLS[i];
        if (getWallSortY(w) <= splitY) {
            drawVillageWallSegment(w, 1);
        }
    }
    for (var i = 0; i < VILLAGE_BUILDINGS.length; i++) {
        var b = VILLAGE_BUILDINGS[i];
        if (getBuildingSortY(b) <= splitY) {
            drawVillageBuildingShape(b, 1);
        }
    }
    for (var i = 0; i < VILLAGE_LANDMARKS.length; i++) {
        var lm = VILLAGE_LANDMARKS[i];
        if (lm.sortY <= splitY) {
            drawVillageLandmarkShape(lm, 1);
        }
    }
    if (-225 <= splitY) {
        drawBlacksmithAnvilOnly();
    }
}

function drawVillageForeground(refY) {
    var splitY = (typeof refY === "number") ? refY : ((typeof player !== "undefined" && player) ? player.y : Infinity);
    var fgList = [];

    for (var i = 0; i < VILLAGE_WALLS.length; i++) {
        var w = VILLAGE_WALLS[i];
        if (getWallSortY(w) > splitY) {
            fgList.push({ sortY: getWallSortY(w), ord: i, kind: "wall", obj: w });
        }
    }
    for (var i = 0; i < VILLAGE_BUILDINGS.length; i++) {
        var b = VILLAGE_BUILDINGS[i];
        if (getBuildingSortY(b) > splitY) {
            fgList.push({ sortY: getBuildingSortY(b), ord: 100 + i, kind: "bldg", obj: b });
        }
    }
    for (var i = 0; i < VILLAGE_LANDMARKS.length; i++) {
        var lm = VILLAGE_LANDMARKS[i];
        if (lm.sortY > splitY) {
            fgList.push({ sortY: lm.sortY, ord: 200 + i, kind: "lm", obj: lm });
        }
    }
    if (-225 > splitY) {
        fgList.push({ sortY: -225, ord: 300, kind: "anvil", obj: null });
    }

    fgList.sort(function(a, b) {
        return a.sortY !== b.sortY ? (a.sortY - b.sortY) : (a.ord - b.ord);
    });

    for (var k = 0; k < fgList.length; k++) {
        var item = fgList[k];
        if (item.kind === "wall") {
            drawVillageWallSegment(item.obj, item.obj.alpha);
        } else if (item.kind === "bldg") {
            drawVillageBuildingShape(item.obj, item.obj.alpha);
        } else if (item.kind === "lm") {
            drawVillageLandmarkShape(item.obj, item.obj.alpha);
        } else if (item.kind === "anvil") {
            drawBlacksmithAnvilOnly();
        }
    }

    drawBlacksmithStatusBanner();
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
    if (this.age >= 38 && typeof player !== "undefined" && player) {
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
                var info = typeof RESOURCE_ITEMS !== "undefined" ? RESOURCE_ITEMS[this.itemName] : null;
                spawnChipBurst(player.x, player.y, info ? info.color : [255, 255, 255], 3, 4);
            }
        }
    }
};

DroppedItem.prototype.draw = function() {
    var info = typeof RESOURCE_ITEMS !== "undefined" ? RESOURCE_ITEMS[this.itemName] : null;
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
    var info = typeof RESOURCE_ITEMS !== "undefined" ? RESOURCE_ITEMS[itemName] : null;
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
// 5. WORLD NODES — TWO-PASS SILHOUETTE TREES, ROCKS & ORES
//    WITH CRISP 3PX OUTER BORDER + SUBTLE 1PX INNER LINES
// ---------------------------------------------------------

function drawRotatedBox(cx, cy, w, h, angle, col, alpha, borderW, flashAlpha) {
    var b = borderW !== undefined ? borderW : 3;
    var a = alpha !== undefined ? alpha : 1;
    ctx.save();
    ctx.translate(cx, cy);
    if (angle) ctx.rotate(angle);
    if (b > 0) {
        fill(0, 0, 0, a);
        ctx.fillRect(-w / 2 - b, -h / 2 - b, w + b * 2, h + b * 2);
    }
    fill(col[0], col[1], col[2], a);
    ctx.fillRect(-w / 2, -h / 2, w, h);
    if (flashAlpha && flashAlpha > 0) {
        fill(255, 255, 255, flashAlpha * a);
        ctx.fillRect(-w / 2, -h / 2, w, h);
    }
    ctx.restore();
}

function _getNodeScratchCanvas() {
    if (_nodeScratchCache === false) return null;
    if (_nodeScratchCache) return _nodeScratchCache;
    try {
        if (typeof document !== "undefined" && document && typeof document.createElement === "function") {
            var c = document.createElement("canvas");
            c.width = 320;
            c.height = 320;
            var sctx = c.getContext && c.getContext("2d");
            if (sctx && typeof sctx.clearRect === "function") {
                _nodeScratchCache = { canvas: c, ctx: sctx, w: 320, h: 320, ox: 160, oy: 190 };
                return _nodeScratchCache;
            }
        }
    } catch (e) {}
    _nodeScratchCache = false;
    return null;
}

// Two-pass geometric cluster renderer:
// Pass 1: Pure black expanded silhouette (+3px) — ONE clean unified outer outline!
// Pass 2: Flat colored fills + crisp subtle 1px inner lines (rgba(0,0,0,0.45))!
function drawClusterTwoPass(targetCtx, parts, baseX, baseY, wind, alpha, flashAlpha, isTree, pal) {
    if (!parts || !parts.length || !targetCtx) return;
    var darkCol = pal.rockDark || pal.rock;

    // Pass 1: Outer Silhouette (pure black, +3px expanded, NO inner strokes)
    targetCtx.fillStyle = "rgba(0, 0, 0, " + alpha + ")";
    for (var i = 0; i < parts.length; i++) {
        var pt = parts[i];
        if (!isTree && pt.kind === "ore" && (!pal || !pal.ore)) continue;
        var pad = (!isTree && pt.kind === "ore") ? 2 : 3;
        var px = baseX + pt.x + (isTree ? wind * pt.wind : 0) + pt.ox;
        var py = baseY + pt.y + pt.oy;
        var ang = pt.baseRot + (isTree ? wind * 0.015 * pt.wind : 0) + pt.rot;
        targetCtx.save();
        targetCtx.translate(px, py);
        if (ang) targetCtx.rotate(ang);
        targetCtx.fillRect(-pt.w / 2 - pad, -pt.h / 2 - pad, pt.w + pad * 2, pt.h + pad * 2);
        targetCtx.restore();
    }

    // Pass 2: Inner Flat Colored Fills + Crisp 1px Subtle Inner Lines
    for (var j = 0; j < parts.length; j++) {
        var pt2 = parts[j];
        var col;
        if (isTree) {
            col = pt2.layer === "back" ? pal.leavesBack : pal.leaves;
        } else {
            col = pt2.kind === "ore" ? pal.ore : (pt2.dark ? darkCol : pal.rock);
        }
        if (!col) continue;
        var px2 = baseX + pt2.x + (isTree ? wind * pt2.wind : 0) + pt2.ox;
        var py2 = baseY + pt2.y + pt2.oy;
        var ang2 = pt2.baseRot + (isTree ? wind * 0.015 * pt2.wind : 0) + pt2.rot;
        targetCtx.save();
        targetCtx.translate(px2, py2);
        if (ang2) targetCtx.rotate(ang2);
        targetCtx.fillStyle = "rgba(" + col[0] + ", " + col[1] + ", " + col[2] + ", " + alpha + ")";
        targetCtx.fillRect(-pt2.w / 2, -pt2.h / 2, pt2.w, pt2.h);
        if (flashAlpha && flashAlpha > 0) {
            targetCtx.fillStyle = "rgba(255, 255, 255, " + (flashAlpha * alpha) + ")";
            targetCtx.fillRect(-pt2.w / 2, -pt2.h / 2, pt2.w, pt2.h);
        }
        if (typeof targetCtx.strokeRect === "function") {
            targetCtx.lineWidth = 1;
            targetCtx.strokeStyle = "rgba(0, 0, 0, " + (0.45 * alpha) + ")";
            targetCtx.strokeRect(-pt2.w / 2, -pt2.h / 2, pt2.w, pt2.h);
        }
        targetCtx.restore();
    }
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
    this.trunkAlpha = 1;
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

function isEntityBehindNode(ent, node) {
    if (!ent || !node || node.depleted) return false;
    var s = node.size || 28;
    if (node.category === "tree") {
        return (
            ent.x > node.x - s * 3.1 &&
            ent.x < node.x + s * 3.1 &&
            ent.y < node.y + s * 0.4 &&
            ent.y > node.y - s * 5.6
        );
    }
    return (
        ent.y < node.y + 8 &&
        dist(ent.x, ent.y, node.x, node.y - s * 0.25) < s * 1.45
    );
}

function isEntityBehindTreeTrunk(ent, node) {
    if (!ent || !node || node.depleted || node.category !== "tree") return false;
    var s = node.size || 26;
    return (
        ent.y < node.y + 4 &&
        ent.y > node.y - s * 3.1 &&
        Math.abs(ent.x - node.x) < s * 1.25
    );
}

WorldNode.prototype.updateVisual = function() {
    if (this.depleted) {
        var online = typeof window !== "undefined" && window.mp && typeof window.mp.isOnline === "function" && window.mp.isOnline();
        if (!online && this.respawnAt > 0 && Date.now() >= this.respawnAt) {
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

    var behind = (typeof player !== "undefined" && player) ? isEntityBehindNode(player, this) : false;
    var behindTrunk = (typeof player !== "undefined" && player) ? isEntityBehindTreeTrunk(player, this) : false;
    this.alpha = lerp(this.alpha, behind ? 0.36 : 1, 0.14);
    this.trunkAlpha = lerp(this.trunkAlpha, behindTrunk ? 0.36 : 1, 0.14);
};

WorldNode.prototype.collidePlayer = function(p) {
    if (this.depleted || !p) return;
    var colRadius = this.category === "tree" ? this.size * 0.56 : this.size * 0.82;
    var dx = p.x - this.x;
    var dy = p.y - this.y;
    var minD = colRadius + (p.size || 20);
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

// Draw clean two-pass tree trunk & angled branches (seamless joins + optional behind transparency!)
WorldNode.prototype.drawTrunk = function(alphaOverride) {
    if (!this.isVisible() || this.category !== "tree") return;
    var pal = NODE_PALETTES[this.kind] || NODE_PALETTES["Oak Tree"];
    var shakeX = this.shake > 0 ? Math.sin(this.shake * 2.8) * this.shake * 0.5 : 0;
    var sx = this.x - cam.x + shakeX;
    var sy = this.y - cam.y;
    var s = this.size;
    var a = alphaOverride !== undefined ? alphaOverride : this.trunkAlpha;

    // Standardized soft ground shadow
    fill(0, 0, 0, 0.22 * a);
    ellipse(sx, sy + 5, s * 1.45, s * 0.52, 0);

    var tw = s * 0.85;
    var th = s * 2.75;
    var branches = [
        [sx - tw * 0.25, sy - th * 0.58, sx - s * 1.65, sy - th * 0.92, s * 0.34],
        [sx - s * 0.95,  sy - th * 0.75, sx - s * 1.25, sy - th * 1.18, s * 0.24],
        [sx + tw * 0.25, sy - th * 0.52, sx + s * 1.60, sy - th * 0.88, s * 0.34],
        [sx + s * 0.90,  sy - th * 0.70, sx + s * 1.20, sy - th * 1.14, s * 0.24],
        [sx - tw * 0.15, sy - th * 0.85, sx - s * 0.75, sy - th * 1.32, s * 0.28],
        [sx + tw * 0.15, sy - th * 0.85, sx + s * 0.70, sy - th * 1.30, s * 0.28]
    ];

    // Pass 1: Unified black branch & trunk outer silhouette (no heavy black seams at branch forks!)
    for (var i = 0; i < branches.length; i++) {
        var br = branches[i];
        strokeWeight(br[4] + 5);
        stroke(0, 0, 0, a);
        line(br[0], br[1], br[2], br[3]);
    }
    fill(0, 0, 0, a);
    rect(sx - tw / 2 - 3, sy - th - 3, tw + 6, th + 6);
    rect(sx - tw * 0.85 - 3, sy - s * 0.32 - 3, tw * 1.7 + 6, s * 0.38 + 6);

    // Pass 2: Flat brown branch, root & trunk fills cleanly layered on top
    for (var j = 0; j < branches.length; j++) {
        var br2 = branches[j];
        strokeWeight(br2[4]);
        stroke(pal.trunk[0], pal.trunk[1], pal.trunk[2], a);
        line(br2[0], br2[1], br2[2], br2[3]);
    }
    fill(pal.trunk[0], pal.trunk[1], pal.trunk[2], a);
    rect(sx - tw * 0.85, sy - s * 0.32, tw * 1.7, s * 0.38);
    rect(sx - tw / 2, sy - th, tw, th);

    if (this.hitFlash > 0) {
        fill(255, 255, 255, 0.5 * a);
        rect(sx - tw / 2, sy - th, tw, th);
    }
};

// Pass 1 (BEFORE players): only draw trunks & rocks/ores whose base y <= player.y!
WorldNode.prototype.drawBase = function(refY) {
    if (!this.isVisible()) return;
    var splitY = (typeof refY === "number") ? refY : ((typeof player !== "undefined" && player) ? player.y : Infinity);
    if (this.y > splitY) return;

    if (this.category === "tree") {
        this.drawTrunk(1);
        return;
    }

    var pal = NODE_PALETTES[this.kind] || NODE_PALETTES["Stone Rock"];
    var shakeX = this.shake > 0 ? Math.sin(this.shake * 2.8) * this.shake * 0.5 : 0;
    this.drawRockOrOre(this.x - cam.x + shakeX, this.y - cam.y, this.size, pal, 1);
};

// Overhead Tree Canopy (two-pass outer silhouette + crisp 1px subtle inner lines!)
WorldNode.prototype.drawCanopyOnly = function() {
    if (!this.isVisible() || this.category !== "tree") return;
    var pal = NODE_PALETTES[this.kind] || NODE_PALETTES["Oak Tree"];
    var shakeX = this.shake > 0 ? Math.sin(this.shake * 2.8) * this.shake * 0.5 : 0;
    var sx = this.x - cam.x + shakeX;
    var sy = this.y - cam.y;
    var s = this.size;
    var wind = Math.sin(Date.now() * 0.0014 + this.seed * 0.15) * 2.6;
    var a = this.alpha;
    var cy = sy - s * 2.95;
    var flashA = this.hitFlash > 0 ? 0.35 : 0;

    // Subtle upper twig forks peeking cleanly from base of canopy
    drawBranch(sx - s * 0.3, cy + s * 0.52, sx - s * 1.15, cy + s * 0.08, s * 0.22, pal.trunk, a);
    drawBranch(sx + s * 0.3, cy + s * 0.52, sx + s * 1.12, cy + s * 0.10, s * 0.22, pal.trunk, a);

    // Two-pass canopy silhouette (uses clean scratch buffer when transparent so overlapping leaves never darken!)
    if (this.parts) {
        var scratch = a < 0.99 ? _getNodeScratchCanvas() : null;
        if (scratch && typeof ctx.drawImage === "function") {
            var sctx = scratch.ctx;
            sctx.clearRect(0, 0, scratch.w, scratch.h);
            drawClusterTwoPass(sctx, this.parts, scratch.ox, scratch.oy, wind, 1, flashA, true, pal);
            ctx.save();
            var prevA = ctx.globalAlpha;
            ctx.globalAlpha = (typeof prevA === "number" ? prevA : 1) * a;
            ctx.drawImage(scratch.canvas, Math.round(sx - scratch.ox), Math.round(cy - scratch.oy));
            ctx.restore();
        } else {
            drawClusterTwoPass(ctx, this.parts, sx, cy, wind, a, flashA, true, pal);
        }
    }

    this.drawHealthBar(sx, sy + s * 0.85, s * 2.0);
};

// Pass 2 (AFTER players): draw foreground trunks/rocks (y > player.y) + tree canopies + health bars
WorldNode.prototype.drawCanopy = function(refY) {
    if (!this.isVisible()) return;
    var splitY = (typeof refY === "number") ? refY : ((typeof player !== "undefined" && player) ? player.y : Infinity);
    var pal = NODE_PALETTES[this.kind] || NODE_PALETTES["Stone Rock"];
    var shakeX = this.shake > 0 ? Math.sin(this.shake * 2.8) * this.shake * 0.5 : 0;
    var sx = this.x - cam.x + shakeX;
    var sy = this.y - cam.y;
    var s = this.size;

    if (this.category !== "tree") {
        if (this.y > splitY) {
            this.drawRockOrOre(sx, sy, s, pal, this.alpha);
        }
        this.drawHealthBar(sx, sy + s * 0.95, s * 1.8);
        return;
    }

    if (this.y > splitY) {
        this.drawTrunk(this.trunkAlpha);
    }
    this.drawCanopyOnly();
};

// Multi-square geometric boulder + rotated ore crystal chunks (two-pass crisp 3px outer silhouette + 1px inner lines!)
WorldNode.prototype.drawRockOrOre = function(sx, sy, s, pal, a) {
    var alpha = a !== undefined ? a : 1;
    fill(0, 0, 0, 0.22 * alpha);
    ellipse(sx, sy + s * 0.48, s * 1.25, s * 0.46, 0);

    var flashA = this.hitFlash > 0 ? 0.48 : 0;
    if (this.parts) {
        var scratch = alpha < 0.99 ? _getNodeScratchCanvas() : null;
        if (scratch && typeof ctx.drawImage === "function") {
            var sctx = scratch.ctx;
            sctx.clearRect(0, 0, scratch.w, scratch.h);
            drawClusterTwoPass(sctx, this.parts, scratch.ox, scratch.oy, 0, 1, flashA, false, pal);
            ctx.save();
            var prevA = ctx.globalAlpha;
            ctx.globalAlpha = (typeof prevA === "number" ? prevA : 1) * alpha;
            ctx.drawImage(scratch.canvas, Math.round(sx - scratch.ox), Math.round(sy - scratch.oy));
            ctx.restore();
        } else {
            drawClusterTwoPass(ctx, this.parts, sx, sy, 0, alpha, flashA, false, pal);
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

// ---------------------------------------------------------
// 6. DETERMINISTIC WORLD GENERATOR (DENSE ELF FOREST!)
// ---------------------------------------------------------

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
    // Keep a neat clearing right around POI centers (shrines, campfires, oasis water)
    if (typeof WORLD_POIS !== "undefined" && Array.isArray(WORLD_POIS)) {
        for (var p = 0; p < WORLD_POIS.length; p++) {
            var poi = WORLD_POIS[p];
            if (!poi || poi.kind === "village" || poi.kind === "dungeon" || poi.kind === "slime_plains") continue;
            if (dist(x, y, poi.x, poi.y) < 270) return true;
        }
    }
    return false;
}

function generateLocalWorldNodes() {
    worldNodes = [];
    var rng = createSeededRng(133742);
    var idNum = 1;

    function addRegion(count, minX, maxX, minY, maxY, spec, minSpacing) {
        var spacing = minSpacing || 165;
        var attempts = 0;
        var placed = 0;
        while (placed < count && attempts < count * 10) {
            attempts++;
            var x = Math.round(minX + rng() * (maxX - minX));
            var y = Math.round(minY + rng() * (maxY - minY));
            if (isBlockedWorldSpawn(x, y)) continue;
            var overlap = false;
            for (var i = 0; i < worldNodes.length; i++) {
                if (dist(x, y, worldNodes[i].x, worldNodes[i].y) < spacing) {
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

    // Elf Forest — Lush Enchanted Woodland (~145 Tall Elf Trees + Stone Rocks + Mythril Ore clusters!)
    for (var ef = 0; ef < ELF_FOREST_TREE_SPECS.length; ef++) {
        var rgn = ELF_FOREST_TREE_SPECS[ef];
        addRegion(rgn.count, rgn.minX, rgn.maxX, rgn.minY, rgn.maxY, rgn.spec, 160);
    }

    // Molten — Charred Trees, Obsidian Rocks, Magma Ore
    addRegion(24, -3600, 4600, 9400, 17000, { kind: "Charred Tree", category: "tree", size: 27, hp: 150, dropItem: "Wood", dropQty: 4 });
    addRegion(22, -3600, 4600, 9400, 17000, { kind: "Obsidian Rock", category: "rock", size: 32, hp: 220, dropItem: "Stone", dropQty: 5 });
    addRegion(26, -3600, 4600, 9400, 17000, { kind: "Magma Ore", category: "ore", size: 32, hp: 320, dropItem: "Magma Ore", dropQty: 3 });
}

function addResourceToBag(itemName, qty) {
    if (typeof player === "undefined" || !player || !itemName || !qty) return;
    if (typeof addItemToPlayerInventory === "function") {
        addItemToPlayerInventory(player, itemName, qty, false);
    } else {
        if (!player.bag) player.bag = {};
        player.bag[itemName] = (player.bag[itemName] || 0) + qty;
    }
}

// ---------------------------------------------------------
// 7. UNIFIED Y-SORTED DEPTH RENDERING & FALLBACK PASSES
// ---------------------------------------------------------

function _updateAndDrawDropsAndChips() {
    for (var i = droppedItems.length - 1; i >= 0; i--) {
        droppedItems[i].update();
        if (droppedItems[i].collected) {
            droppedItems.splice(i, 1);
            continue;
        }
        droppedItems[i].draw();
    }
    for (var j = chipParticles.length - 1; j >= 0; j--) {
        chipParticles[j].update();
        chipParticles[j].draw();
        if (chipParticles[j].life <= 0) {
            chipParticles.splice(j, 1);
        }
    }
}

function _drawLocalPlayerWorldSprite(p) {
    if (!p) return;
    if (typeof p.drawWorldBody === "function") {
        p.drawWorldBody();
        return;
    }
    if (typeof p.drawBody === "function") {
        p.drawBody();
        return;
    }
    // Lightweight mock/wrapper objects (e.g., unit tests or custom wrappers)
    if (!p.hotbarSlots && typeof p.draw === "function") {
        p.draw();
        return;
    }

    // Exact world-space sprite rendering matching player.js (body, armor, hp bar, weapon)
    if (p.dodgeTrail && p.dodgeTrail.length) {
        for (var dtIdx = 0; dtIdx < p.dodgeTrail.length; dtIdx++) {
            var tr = p.dodgeTrail[dtIdx];
            var ta = (tr.life / 16) * 0.4;
            fill(180, 240, 255, ta);
            ellipse(tr.x - cam.x, tr.y - cam.y, 19, 19, 0);
        }
    }
    var bodyAlpha = p.invulnFrames > 0 ? 0.65 : 1;
    var sx = p.x - cam.x;
    var sy = p.y - cam.y;
    var sz = p.size || 20;
    fill(0, 0, 0, 0.22 * bodyAlpha);
    ellipse(sx, sy + 15, 22, 9, 0);
    fill(0, 0, 0, bodyAlpha);
    ellipse(sx, sy, 23, 23, 0);
    fill(255, 200, 155, bodyAlpha);
    ellipse(sx, sy, 20, 20, 0);
    if (typeof drawPlayerArmor === "function") {
        drawPlayerArmor(p.x, p.y, p.armorSlots || p.armor);
    }
    if (p.invulnFrames > 0) {
        strokeWeight(3);
        stroke(170, 245, 255, 0.85);
        eEllipse(sx, sy, 26, 26, 0);
    }
    fill(0, 0, 0);
    rect(sx - sz - 2, sy + sz + 10, sz * 2 + 4, 9);
    fill(255, 0, 0);
    rect(sx - sz, sy + sz + 12, sz * 2, 5);
    fill(0, 255, 0);
    rect(sx - sz, sy + sz + 12, constrain(p.hp / Math.max(1, p.maxHp), 0, 1) * (sz * 2), 5);
    if (typeof drawPlayerWeapon === "function" && p.inventory) {
        drawPlayerWeapon(p.x, p.y, p.r, p.inventory[p.selectedInventory], p.attacking, p.swingDir);
    }
}

// Unified Y-sorted painter's pass combining ALL visible world obstacles
// (village walls, buildings, landmarks, rocks/ores, tree trunks) AND
// ALL provided entity renderers in ONE back-to-front pass, followed by
// overhead tree canopies, health bars, dropped items & chips!
function drawWorldWithDepth(drawEntitiesList) {
    updateAndCollideVillage();

    var hasPlayer = typeof player !== "undefined" && player;
    var renderItems = [];
    var visibleTrees = [];
    var visibleRocks = [];
    var orderSeq = 0;

    // 1. Village Walls
    for (var wi = 0; wi < VILLAGE_WALLS.length; wi++) {
        var w = VILLAGE_WALLS[wi];
        var wsx = w.x - cam.x;
        var wsy = w.y - cam.y;
        if (wsx > canvas.width + 60 || wsx + w.w < -60 || wsy > canvas.height + 160 || wsy + w.h + 100 < -60) continue;
        (function(wallObj, ord) {
            var wy = getWallSortY(wallObj);
            renderItems.push({
                sortY: wy,
                ord: ord,
                draw: function() {
                    var a = (hasPlayer && player.y < wy) ? wallObj.alpha : 1;
                    drawVillageWallSegment(wallObj, a);
                }
            });
        })(w, orderSeq++);
    }

    // 2. Village Buildings
    for (var bi = 0; bi < VILLAGE_BUILDINGS.length; bi++) {
        var b = VILLAGE_BUILDINGS[bi];
        if (b.x - cam.x > canvas.width + 60 || b.x + 220 - cam.x < -60 || b.y - cam.y > canvas.height + 60 || b.y + 230 - cam.y < -60) continue;
        (function(bldgObj, ord) {
            var by = getBuildingSortY(bldgObj);
            renderItems.push({
                sortY: by,
                ord: ord,
                draw: function() {
                    var a = (hasPlayer && player.y < by) ? bldgObj.alpha : 1;
                    drawVillageBuildingShape(bldgObj, a);
                }
            });
        })(b, orderSeq++);
    }

    // 3. New Village Hub Landmarks (Merchant, Storage Chest, Bounty Board, Skill Master)
    for (var li = 0; li < VILLAGE_LANDMARKS.length; li++) {
        var lm = VILLAGE_LANDMARKS[li];
        var lsx = lm.x - cam.x;
        var lsy = lm.y - cam.y;
        if (lsx > canvas.width + 80 || lsx + lm.w < -80 || lsy > canvas.height + 80 || lsy + lm.h + 40 < -80) continue;
        (function(lmObj, ord) {
            renderItems.push({
                sortY: lmObj.sortY,
                ord: ord,
                draw: function() {
                    var a = (hasPlayer && player.y < lmObj.sortY) ? lmObj.alpha : 1;
                    drawVillageLandmarkShape(lmObj, a);
                }
            });
        })(lm, orderSeq++);
    }

    // 4. Blacksmith Anvil
    var anvilSx = 415 - cam.x;
    var anvilSy = -232 - cam.y;
    if (anvilSx > -120 && anvilSx < canvas.width + 120 && anvilSy > -160 && anvilSy < canvas.height + 160) {
        renderItems.push({
            sortY: -225,
            ord: orderSeq++,
            draw: drawBlacksmithAnvilOnly
        });
    }

    // 5. World Nodes (Trees trunks + Rocks/Ores)
    for (var ni = 0; ni < worldNodes.length; ni++) {
        var nd = worldNodes[ni];
        nd.updateVisual();
        if (hasPlayer) nd.collidePlayer(player);
        if (!nd.isVisible()) continue;

        if (nd.category === "tree") {
            visibleTrees.push(nd);
            (function(treeNode, ord) {
                renderItems.push({
                    sortY: treeNode.y,
                    ord: ord,
                    draw: function() {
                        var a = (hasPlayer && player.y < treeNode.y) ? treeNode.trunkAlpha : 1;
                        treeNode.drawTrunk(a);
                    }
                });
            })(nd, orderSeq++);
        } else {
            visibleRocks.push(nd);
            (function(rockNode, ord) {
                renderItems.push({
                    sortY: rockNode.y,
                    ord: ord,
                    draw: function() {
                        var pal = NODE_PALETTES[rockNode.kind] || NODE_PALETTES["Stone Rock"];
                        var shakeX = rockNode.shake > 0 ? Math.sin(rockNode.shake * 2.8) * rockNode.shake * 0.5 : 0;
                        var a = (hasPlayer && player.y < rockNode.y) ? rockNode.alpha : 1;
                        rockNode.drawRockOrOre(rockNode.x - cam.x + shakeX, rockNode.y - cam.y, rockNode.size, pal, a);
                    }
                });
            })(nd, orderSeq++);
        }
    }

    // 6. All Dynamic Entities (Local Player, Remote Players, NPCs)
    if (Array.isArray(drawEntitiesList)) {
        for (var ei = 0; ei < drawEntitiesList.length; ei++) {
            var ent = drawEntitiesList[ei];
            if (!ent || typeof ent.draw !== "function") continue;
            var entSortY = (typeof ent.sortY === "number") ? ent.sortY : (typeof ent.y === "number" ? ent.y : 0);
            renderItems.push({
                sortY: entSortY,
                ord: 10000 + ei,
                draw: ent.draw
            });
        }
    }

    // Unified Back-to-Front Painter's Sort!
    renderItems.sort(function(a, b) {
        return a.sortY !== b.sortY ? (a.sortY - b.sortY) : (a.ord - b.ord);
    });

    for (var ri = 0; ri < renderItems.length; ri++) {
        renderItems[ri].draw();
    }

    // 7. Overhead Pass: Tree Canopies (Y-sorted), Rock Health Bars, Blacksmith Banner, Drops & Chips!
    visibleTrees.sort(function(a, b) { return a.y - b.y; });
    for (var ti = 0; ti < visibleTrees.length; ti++) {
        visibleTrees[ti].drawCanopyOnly();
    }
    for (var rk = 0; rk < visibleRocks.length; rk++) {
        var rNode = visibleRocks[rk];
        var rShake = rNode.shake > 0 ? Math.sin(rNode.shake * 2.8) * rNode.shake * 0.5 : 0;
        rNode.drawHealthBar(rNode.x - cam.x + rShake, rNode.y - cam.y + rNode.size * 0.95, rNode.size * 1.8);
    }

    drawBlacksmithStatusBanner();
    _updateAndDrawDropsAndChips();

    if (typeof frameCount === "number") {
        _lastUnifiedWorldSortFrame = frameCount;
    }
}

// High-level Adventure Scene Y-Sorted Renderer for game.js:
// Sorts ALL visible rocks, trees, village walls/buildings/landmarks together with
// ALL visible NPCs, remote players, and the local player in ONE unified painter's pass!
function drawAdventureWorldSorted(npcsArr, remotePlayersArr, localPlayer) {
    var entities = [];

    if (Array.isArray(npcsArr)) {
        for (var i = 0; i < npcsArr.length; i++) {
            var n = npcsArr[i];
            if (!n || typeof n.draw !== "function") continue;
            var nSize = n.size || 24;
            var nsx = n.x - cam.x;
            var nsy = n.y - cam.y;
            if (nsx < -nSize - 120 || nsy < -nSize - 120 || nsx > canvas.width + nSize + 120 || nsy > canvas.height + nSize + 120) {
                continue;
            }
            (function(npcObj) {
                entities.push({
                    sortY: npcObj.y,
                    draw: function() { npcObj.draw(); }
                });
            })(n);
        }
    }

    if (Array.isArray(remotePlayersArr)) {
        for (var r = 0; r < remotePlayersArr.length; r++) {
            var rp = remotePlayersArr[r];
            if (!rp || typeof rp.draw !== "function") continue;
            var rsx = rp.x - cam.x;
            var rsy = rp.y - cam.y;
            if (rsx < -260 || rsy < -260 || rsx > canvas.width + 260 || rsy > canvas.height + 260) {
                continue;
            }
            (function(rpObj) {
                entities.push({
                    sortY: rpObj.y,
                    draw: function() { rpObj.draw(); }
                });
            })(rp);
        }
    }

    if (localPlayer) {
        entities.push({
            sortY: localPlayer.y,
            draw: function() { _drawLocalPlayerWorldSprite(localPlayer); }
        });
    }

    drawWorldWithDepth(entities);
}

// Split Depth Helpers (Fallback / Classic Two-Pass Pipeline)
function drawWorldBehindEntities(refY) {
    var splitY = (typeof refY === "number") ? refY : ((typeof player !== "undefined" && player) ? player.y : Infinity);
    drawVillageBase(splitY);

    var behindNodes = [];
    for (var i = 0; i < worldNodes.length; i++) {
        var nd = worldNodes[i];
        nd.updateVisual();
        if (typeof player !== "undefined" && player) nd.collidePlayer(player);
        if (nd.isVisible() && nd.y <= splitY) {
            behindNodes.push(nd);
        }
    }
    behindNodes.sort(function(a, b) { return a.y - b.y; });
    for (var j = 0; j < behindNodes.length; j++) {
        behindNodes[j].drawBase(splitY);
    }
}

function drawWorldInFrontOfEntities(refY) {
    // Skip duplicate rendering if drawWorldWithDepth / drawAdventureWorldSorted already ran this frame
    if (typeof frameCount === "number" && _lastUnifiedWorldSortFrame === frameCount) {
        return;
    }

    var splitY = (typeof refY === "number") ? refY : ((typeof player !== "undefined" && player) ? player.y : Infinity);

    // 1. Collect all foreground obstacles (y > player.y): village walls, buildings, landmarks, rocks, tree trunks
    var fgList = [];
    for (var wi = 0; wi < VILLAGE_WALLS.length; wi++) {
        var w = VILLAGE_WALLS[wi];
        if (getWallSortY(w) > splitY) {
            fgList.push({ sortY: getWallSortY(w), ord: wi, kind: "wall", obj: w });
        }
    }
    for (var bi = 0; bi < VILLAGE_BUILDINGS.length; bi++) {
        var b = VILLAGE_BUILDINGS[bi];
        if (getBuildingSortY(b) > splitY) {
            fgList.push({ sortY: getBuildingSortY(b), ord: 100 + bi, kind: "bldg", obj: b });
        }
    }
    for (var li = 0; li < VILLAGE_LANDMARKS.length; li++) {
        var lm = VILLAGE_LANDMARKS[li];
        if (lm.sortY > splitY) {
            fgList.push({ sortY: lm.sortY, ord: 200 + li, kind: "lm", obj: lm });
        }
    }
    if (-225 > splitY) {
        fgList.push({ sortY: -225, ord: 300, kind: "anvil", obj: null });
    }

    var visibleTrees = [];
    var visibleRocks = [];
    for (var ni = 0; ni < worldNodes.length; ni++) {
        var nd = worldNodes[ni];
        if (!nd.isVisible()) continue;
        if (nd.category === "tree") {
            visibleTrees.push(nd);
            if (nd.y > splitY) {
                fgList.push({ sortY: nd.y, ord: 400 + ni, kind: "trunk", obj: nd });
            }
        } else {
            visibleRocks.push(nd);
            if (nd.y > splitY) {
                fgList.push({ sortY: nd.y, ord: 400 + ni, kind: "rock", obj: nd });
            }
        }
    }

    fgList.sort(function(a, b) {
        return a.sortY !== b.sortY ? (a.sortY - b.sortY) : (a.ord - b.ord);
    });

    for (var fi = 0; fi < fgList.length; fi++) {
        var it = fgList[fi];
        if (it.kind === "wall") {
            drawVillageWallSegment(it.obj, it.obj.alpha);
        } else if (it.kind === "bldg") {
            drawVillageBuildingShape(it.obj, it.obj.alpha);
        } else if (it.kind === "lm") {
            drawVillageLandmarkShape(it.obj, it.obj.alpha);
        } else if (it.kind === "anvil") {
            drawBlacksmithAnvilOnly();
        } else if (it.kind === "trunk") {
            it.obj.drawTrunk(it.obj.trunkAlpha);
        } else if (it.kind === "rock") {
            var rPal = NODE_PALETTES[it.obj.kind] || NODE_PALETTES["Stone Rock"];
            var rShk = it.obj.shake > 0 ? Math.sin(it.obj.shake * 2.8) * it.obj.shake * 0.5 : 0;
            it.obj.drawRockOrOre(it.obj.x - cam.x + rShk, it.obj.y - cam.y, it.obj.size, rPal, it.obj.alpha);
        }
    }

    // 2. Overhead Tree Canopies (Y-sorted) + Rock Health Bars + Blacksmith Status Banner
    visibleTrees.sort(function(a, b) { return a.y - b.y; });
    for (var ti = 0; ti < visibleTrees.length; ti++) {
        visibleTrees[ti].drawCanopyOnly();
    }
    for (var ri = 0; ri < visibleRocks.length; ri++) {
        var rk = visibleRocks[ri];
        var rkShk = rk.shake > 0 ? Math.sin(rk.shake * 2.8) * rk.shake * 0.5 : 0;
        rk.drawHealthBar(rk.x - cam.x + rkShk, rk.y - cam.y + rk.size * 0.95, rk.size * 1.8);
    }

    drawBlacksmithStatusBanner();

    // 3. Bouncy Dropped Items & Chip Particles
    _updateAndDrawDropsAndChips();
}

// Unified Base Pass (BEFORE NPCs & Players — backwards-compatible fallback!)
function drawWorldBase() {
    drawWorldBehindEntities();
}

// Unified Foreground Pass (AFTER Players, BEFORE HUD — backwards-compatible fallback!)
function drawWorldForeground() {
    drawWorldInFrontOfEntities();
}
