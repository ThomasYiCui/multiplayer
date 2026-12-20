// =========================================================
// WORLD ENVIRONMENT (TREES, ROCKS, ORES), PARTICLES & INVENTORY
// =========================================================

var worldNodes = [];
var chipParticles = [];
var inventoryOpen = false;
var wrongToolNoticeAt = 0;

var RESOURCE_ITEMS = {
    "Wood": {
        name: "Wood",
        color: [130, 82, 38],
        accent: [176, 118, 62],
        biome: "All Biomes",
        desc: "Sturdy timber chopped from trees."
    },
    "Stone": {
        name: "Stone",
        color: [125, 125, 130],
        accent: [170, 170, 178],
        biome: "All Biomes",
        desc: "Solid rock mined from boulders."
    },
    "Copper Ore": {
        name: "Copper Ore",
        color: [214, 114, 52],
        accent: [248, 165, 96],
        biome: "Plains",
        desc: "Warm orange ore found in the Slime Plains."
    },
    "Coal": {
        name: "Coal",
        color: [42, 42, 48],
        accent: [82, 82, 92],
        biome: "Desert",
        desc: "Fuel ore used to smelt Iron into Steel."
    },
    "Iron Ore": {
        name: "Iron Ore",
        color: [168, 176, 186],
        accent: [222, 228, 236],
        biome: "Desert",
        desc: "Strong metallic ore mined across the Desert."
    },
    "Frostium Ore": {
        name: "Frostium Ore",
        color: [96, 196, 245],
        accent: [195, 240, 255],
        biome: "Snow",
        desc: "Glacial crystal ore from the frozen Snow biome."
    },
    "Mythril Ore": {
        name: "Mythril Ore",
        color: [52, 212, 152],
        accent: [152, 255, 214],
        biome: "Forest",
        desc: "Radiant emerald ore guarded by the Elf Forest."
    },
    "Magma Ore": {
        name: "Magma Ore",
        color: [242, 82, 24],
        accent: [255, 190, 60],
        biome: "Molten",
        desc: "Blazing volcanic ore forged in the Molten biome."
    }
};

var RESOURCE_ORDER = [
    "Wood",
    "Stone",
    "Copper Ore",
    "Coal",
    "Iron Ore",
    "Frostium Ore",
    "Mythril Ore",
    "Magma Ore"
];

var TOOL_STATS = {
    "Wood Pickaxe": { kind: "pickaxe", power: 18, tier: 1, headCol: [148, 96, 46], trimCol: [108, 66, 28], handleCol: [112, 70, 32] },
    "Copper Pickaxe": { kind: "pickaxe", power: 30, tier: 2, headCol: [214, 114, 52], trimCol: [164, 78, 30], handleCol: [112, 70, 32] },
    "Iron Pickaxe": { kind: "pickaxe", power: 46, tier: 3, headCol: [184, 192, 202], trimCol: [120, 126, 134], handleCol: [101, 67, 33] },
    "Steel Pickaxe": { kind: "pickaxe", power: 68, tier: 4, headCol: [116, 132, 148], trimCol: [74, 86, 98], handleCol: [88, 56, 28] },
    "Wood Axe": { kind: "axe", power: 20, tier: 1, headCol: [148, 96, 46], trimCol: [108, 66, 28], handleCol: [112, 70, 32] },
    "Copper Axe": { kind: "axe", power: 34, tier: 2, headCol: [214, 114, 52], trimCol: [164, 78, 30], handleCol: [112, 70, 32] },
    "Iron Axe": { kind: "axe", power: 50, tier: 3, headCol: [184, 192, 202], trimCol: [120, 126, 134], handleCol: [101, 67, 33] }
};

var NODE_PALETTES = {
    "Oak Tree": {
        category: "tree",
        trunk: [104, 62, 28],
        trunkDark: [72, 40, 16],
        leavesDark: [26, 96, 30],
        leavesMid: [50, 138, 42],
        leavesLight: [98, 178, 62],
        chip: [128, 82, 40],
        leafChip: [56, 148, 46]
    },
    "Desert Tree": {
        category: "tree",
        trunk: [132, 92, 50],
        trunkDark: [94, 64, 34],
        leavesDark: [68, 120, 52],
        leavesMid: [96, 152, 68],
        leavesLight: [134, 184, 92],
        chip: [138, 96, 54],
        leafChip: [96, 152, 68]
    },
    "Pine Tree": {
        category: "tree",
        trunk: [92, 58, 34],
        trunkDark: [62, 38, 22],
        leavesDark: [28, 86, 82],
        leavesMid: [48, 124, 116],
        leavesLight: [224, 238, 246],
        chip: [96, 62, 36],
        leafChip: [195, 224, 236]
    },
    "Elf Tree": {
        category: "tree",
        trunk: [74, 52, 38],
        trunkDark: [48, 32, 24],
        leavesDark: [12, 98, 64],
        leavesMid: [26, 150, 96],
        leavesLight: [82, 212, 146],
        chip: [80, 56, 40],
        leafChip: [32, 168, 108]
    },
    "Charred Tree": {
        category: "tree",
        trunk: [52, 42, 40],
        trunkDark: [30, 24, 24],
        leavesDark: [116, 34, 16],
        leavesMid: [192, 66, 20],
        leavesLight: [246, 142, 36],
        chip: [62, 48, 44],
        leafChip: [224, 92, 26]
    },
    "Stone Rock": { category: "rock", rockDark: [92, 94, 100], rockMid: [128, 130, 138], rockLight: [164, 166, 174], ore: null, oreLight: null, chip: [130, 132, 140] },
    "Sandstone Rock": { category: "rock", rockDark: [148, 112, 66], rockMid: [182, 144, 88], rockLight: [212, 174, 114], ore: null, oreLight: null, chip: [182, 144, 88] },
    "Frost Rock": { category: "rock", rockDark: [110, 134, 154], rockMid: [152, 178, 198], rockLight: [204, 224, 240], ore: null, oreLight: null, chip: [152, 178, 198] },
    "Obsidian Rock": { category: "rock", rockDark: [36, 30, 42], rockMid: [60, 50, 68], rockLight: [88, 76, 98], ore: null, oreLight: null, chip: [64, 54, 72] },
    "Copper Ore": { category: "ore", rockDark: [88, 90, 96], rockMid: [122, 124, 130], rockLight: [152, 154, 162], ore: [214, 114, 52], oreLight: [252, 172, 104], chip: [214, 114, 52] },
    "Coal Ore": { category: "ore", rockDark: [88, 84, 80], rockMid: [120, 116, 110], rockLight: [146, 140, 132], ore: [34, 34, 40], oreLight: [76, 76, 86], chip: [46, 46, 54] },
    "Iron Ore": { category: "ore", rockDark: [114, 96, 74], rockMid: [146, 126, 98], rockLight: [176, 154, 122], ore: [176, 186, 198], oreLight: [232, 238, 246], chip: [186, 196, 208] },
    "Frostium Ore": { category: "ore", rockDark: [96, 120, 142], rockMid: [132, 160, 184], rockLight: [176, 202, 222], ore: [76, 194, 248], oreLight: [198, 244, 255], chip: [86, 200, 250] },
    "Mythril Ore": { category: "ore", rockDark: [62, 86, 78], rockMid: [92, 120, 110], rockLight: [124, 154, 142], ore: [44, 214, 150], oreLight: [156, 255, 216], chip: [52, 218, 156] },
    "Magma Ore": { category: "ore", rockDark: [38, 28, 34], rockMid: [62, 46, 52], rockLight: [86, 66, 72], ore: [244, 78, 22], oreLight: [255, 200, 68], chip: [246, 96, 30] }
};

function ChipParticle(x, y, col, size) {
    this.x = x;
    this.y = y;
    var ang = Math.random() * Math.PI * 2;
    var spd = 1.4 + Math.random() * 3.4;
    this.vx = Math.cos(ang) * spd;
    this.vy = Math.sin(ang) * spd - 1.2;
    this.col = col || [160, 160, 160];
    this.size = size || (5 + Math.random() * 5);
    this.life = 28 + Math.floor(Math.random() * 18);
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
    fill(0, 0, 0, a * 0.75);
    rect(sx - this.size / 2 - 1, sy - this.size / 2 - 1, this.size + 2, this.size + 2);
    fill(this.col[0], this.col[1], this.col[2], a);
    rect(sx - this.size / 2, sy - this.size / 2, this.size, this.size);
};

function spawnChipBurst(x, y, col, count, size) {
    for (var i = 0; i < count; i++) {
        if (chipParticles.length > 180) chipParticles.shift();
        chipParticles.push(new ChipParticle(x, y, col, size));
    }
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
    this.alpha = 1;
    this._lastLocalHitAt = 0;
}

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
            this.shake = 6;
        }
        return;
    }
    if (this.hitFlash > 0) this.hitFlash -= 1;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - 0.5);

    // Smoothly turn transparent when player walks behind canopy or rock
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
    var targetAlpha = behind ? 0.36 : 1;
    this.alpha = lerp(this.alpha, targetAlpha, 0.14);
};

// Solid base/trunk collision so player walks around trunks & boulders cleanly
WorldNode.prototype.collidePlayer = function(p) {
    if (this.depleted) return;
    var colRadius = this.category === "tree" ? this.size * 0.58 : this.size * 0.82;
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

// Pass 1 (drawn BEFORE players): shadow + tree trunk base OR rocks/ores when player is in front
WorldNode.prototype.drawBase = function() {
    if (!this.isVisible()) return;
    var pal = NODE_PALETTES[this.kind] || NODE_PALETTES["Stone Rock"];
    var shakeX = this.shake > 0 ? Math.sin(this.shake * 2.6) * this.shake * 0.65 : 0;
    var sx = this.x - cam.x + shakeX;
    var sy = this.y - cam.y;
    var s = this.size;

    if (this.category === "tree") {
        // Ground shadow
        fill(0, 0, 0, 0.22);
        ellipse(sx, sy + 6, s * 1.5, s * 0.55, 0);

        // Blocky trunk base & roots (matches reference tree style)
        var tw = s * 0.85;
        var th = s * 2.5;
        fill(0, 0, 0);
        rect(sx - tw / 2 - 2, sy - th - 2, tw + 4, th + 6);
        rect(sx - tw * 0.85 - 2, sy - s * 0.35 - 2, tw * 1.7 + 4, s * 0.45 + 4);

        fill(pal.trunkDark[0], pal.trunkDark[1], pal.trunkDark[2]);
        rect(sx - tw * 0.85, sy - s * 0.35, tw * 1.7, s * 0.45);
        rect(sx - tw / 2, sy - th, tw, th);

        // Lighter wood grain strips (blocky, not pixel art)
        fill(pal.trunk[0], pal.trunk[1], pal.trunk[2]);
        rect(sx - tw * 0.26, sy - th + 3, tw * 0.44, th - 4);
        rect(sx - tw * 0.62, sy - s * 0.28, tw * 0.5, s * 0.3);

        // Blocky upper branches
        fill(0, 0, 0);
        rect(sx - s * 1.35 - 2, sy - th - s * 0.45 - 2, s * 1.1 + 4, s * 0.42 + 4);
        rect(sx + s * 0.25 - 2, sy - th - s * 0.3 - 2, s * 1.05 + 4, s * 0.38 + 4);
        fill(pal.trunk[0], pal.trunk[1], pal.trunk[2]);
        rect(sx - s * 1.35, sy - th - s * 0.45, s * 1.1, s * 0.42);
        rect(sx + s * 0.25, sy - th - s * 0.3, s * 1.05, s * 0.38);

        if (this.hitFlash > 0) {
            fill(255, 255, 255, 0.55);
            rect(sx - tw / 2, sy - th, tw, th);
        }
        return;
    }

    // Rock / Ore drawn in Base pass when player is BELOW (in front of) the rock
    if (typeof player === "undefined" || !player || player.y >= this.y) {
        this.drawRockOrOre(sx, sy, s, pal, 1);
    }
};

// Pass 2 (drawn AFTER players): swaying tree canopy (transparent if behind!) + rocks/ores when player is behind
WorldNode.prototype.drawCanopy = function() {
    if (!this.isVisible()) return;
    var pal = NODE_PALETTES[this.kind] || NODE_PALETTES["Stone Rock"];
    var shakeX = this.shake > 0 ? Math.sin(this.shake * 2.6) * this.shake * 0.75 : 0;
    var sx = this.x - cam.x + shakeX;
    var sy = this.y - cam.y;
    var s = this.size;

    if (this.category !== "tree") {
        // Draw rock/ore OVER player with transparency when player walks behind it
        if (typeof player !== "undefined" && player && player.y < this.y) {
            this.drawRockOrOre(sx, sy, s, pal, this.alpha);
        }
        this.drawHealthBar(sx, sy + s * 0.9, s * 1.8);
        return;
    }

    // Gentle wind sway for blocky layered square leaf clusters
    var t = Date.now() * 0.0022 + this.seed;
    var sway1 = Math.sin(t) * 4.2;
    var sway2 = Math.sin(t * 1.3 + 1.1) * 5.8;
    var sway3 = Math.cos(t * 0.9 + 2.3) * 3.5;
    var a = this.alpha;
    var cy = sy - s * 2.55;

    // Helper for crisp blocky leaf square with dark border
    function leafBlock(bx, by, bw, bh, col) {
        fill(0, 0, 0, a * 0.85);
        rect(bx - 2, by - 2, bw + 4, bh + 4);
        fill(col[0], col[1], col[2], a);
        rect(bx, by, bw, bh);
    }

    // Back / dark-shaded blocky canopy clusters (wide lower crown)
    leafBlock(sx - s * 2.55 + sway1 * 0.7, cy - s * 0.65, s * 1.85, s * 1.35, pal.leavesDark);
    leafBlock(sx + s * 0.72 + sway1 * 0.7, cy - s * 0.55, s * 1.8, s * 1.3, pal.leavesDark);
    leafBlock(sx - s * 1.4 + sway1, cy - s * 1.65, s * 2.85, s * 1.85, pal.leavesDark);

    // Mid-tone overlapping squares (swaying gently)
    leafBlock(sx - s * 2.2 + sway1, cy - s * 1.1, s * 1.65, s * 1.25, pal.leavesMid);
    leafBlock(sx + s * 0.5 + sway2 * 0.8, cy - s * 1.05, s * 1.7, s * 1.2, pal.leavesMid);
    leafBlock(sx - s * 1.05 + sway2, cy - s * 2.35, s * 2.15, s * 1.55, pal.leavesMid);
    leafBlock(sx - s * 0.15 + sway3, cy - s * 1.45, s * 1.55, s * 1.2, pal.leavesMid);

    // Sunlit top highlight squares
    leafBlock(sx - s * 1.55 + sway2 * 0.9, cy - s * 1.75, s * 1.15, s * 0.9, pal.leavesLight);
    leafBlock(sx + s * 0.1 + sway2, cy - s * 2.55, s * 1.25, s * 0.95, pal.leavesLight);
    leafBlock(sx - s * 0.85 + sway3, cy - s * 2.85, s * 1.15, s * 0.85, pal.leavesLight);

    if (this.hitFlash > 0) {
        fill(255, 255, 255, 0.35 * a);
        rect(sx - s * 2.3 + sway1, cy - s * 2.7, s * 4.6, s * 3.1);
    }

    this.drawHealthBar(sx, sy + s * 0.85, s * 2.0);
};

WorldNode.prototype.drawRockOrOre = function(sx, sy, s, pal, a) {
    // Ground shadow
    fill(0, 0, 0, 0.2 * a);
    ellipse(sx, sy + s * 0.45, s * 1.15, s * 0.45, 0);

    // Layered geometric blocky rock body
    fill(0, 0, 0, a * 0.9);
    rect(sx - s - 2, sy - s * 0.65 - 2, s * 2 + 4, s * 1.25 + 4);
    rect(sx - s * 0.72 - 2, sy - s * 1.08 - 2, s * 1.45 + 4, s * 0.75 + 4);

    fill(pal.rockDark[0], pal.rockDark[1], pal.rockDark[2], a);
    rect(sx - s, sy - s * 0.65, s * 2, s * 1.25);

    fill(pal.rockMid[0], pal.rockMid[1], pal.rockMid[2], a);
    rect(sx - s * 0.9, sy - s * 0.58, s * 1.65, s * 0.95);
    rect(sx - s * 0.72, sy - s * 1.08, s * 1.45, s * 0.75);

    fill(pal.rockLight[0], pal.rockLight[1], pal.rockLight[2], a);
    rect(sx - s * 0.58, sy - s * 0.98, s * 0.85, s * 0.42);
    rect(sx + s * 0.12, sy - s * 0.42, s * 0.52, s * 0.34);

    // Square crystal ore chunks embedded in the rock
    if (pal.ore) {
        var chunks = [
            [-0.58, -0.52, 0.42],
            [0.2, -0.82, 0.38],
            [0.34, -0.1, 0.44],
            [-0.22, 0.04, 0.36]
        ];
        for (var i = 0; i < chunks.length; i++) {
            var cx = sx + chunks[i][0] * s;
            var cy = sy + chunks[i][1] * s;
            var cw = chunks[i][2] * s;
            fill(0, 0, 0, a * 0.85);
            rect(cx - 1.5, cy - 1.5, cw + 3, cw + 3);
            fill(pal.ore[0], pal.ore[1], pal.ore[2], a);
            rect(cx, cy, cw, cw);
            fill(pal.oreLight[0], pal.oreLight[1], pal.oreLight[2], a);
            rect(cx + 2, cy + 2, cw * 0.48, cw * 0.48);
        }
    }

    if (this.hitFlash > 0) {
        fill(255, 255, 255, 0.5 * a);
        rect(sx - s, sy - s * 1.05, s * 2, s * 1.65);
    }
};

WorldNode.prototype.drawHealthBar = function(sx, sy, barW) {
    if (this.hp >= this.maxHp || this.hp <= 0) return;
    fill(0, 0, 0);
    rect(sx - barW / 2 - 2, sy, barW + 4, 8);
    fill(180, 30, 30);
    rect(sx - barW / 2, sy + 2, barW, 4);
    fill(40, 220, 60);
    rect(sx - barW / 2, sy + 2, constrain(this.hp / this.maxHp, 0, 1) * barW, 4);
};

// Deterministic local world generator (exact match to server/server.js for offline solo play)
function createSeededRng(seed) {
    var s = seed >>> 0;
    return function() {
        s = (s * 1664525 + 1013904223) >>> 0;
        return s / 4294967296;
    };
}

function isBlockedWorldSpawn(x, y) {
    // Keep Base walled town & spawn clearing open
    if (x > -380 && x < 920 && y > -860 && y < 860) return true;
    // Keep dungeon portals clear
    var portals = [
        [-18550, 0],
        [16550, 0],
        [0, -19550],
        [0, 17550]
    ];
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

    // Plains (around Base & Slimes) — Oak Trees, Stone Rocks, Copper Ore
    addRegion(42, -3800, 2200, -2800, 2800, { kind: "Oak Tree", category: "tree", size: 26, hp: 70, dropItem: "Wood", dropQty: 3 });
    addRegion(20, -3500, 2000, -2400, 2400, { kind: "Stone Rock", category: "rock", size: 28, hp: 80, dropItem: "Stone", dropQty: 3 });
    addRegion(26, -3400, 1800, -2000, 2000, { kind: "Copper Ore", category: "ore", size: 28, hp: 90, dropItem: "Copper Ore", dropQty: 3 });

    // Desert (west, Goblins / Orcs / Rock People) — Desert Trees, Sandstone, Iron Ore & Coal
    addRegion(28, -17500, -4900, -3200, 3200, { kind: "Desert Tree", category: "tree", size: 24, hp: 85, dropItem: "Wood", dropQty: 3 });
    addRegion(24, -17500, -4900, -3200, 3200, { kind: "Sandstone Rock", category: "rock", size: 30, hp: 100, dropItem: "Stone", dropQty: 4 });
    addRegion(28, -17500, -5000, -3000, 3000, { kind: "Iron Ore", category: "ore", size: 30, hp: 140, dropItem: "Iron Ore", dropQty: 3 });
    addRegion(20, -16500, -5000, -3000, 3000, { kind: "Coal Ore", category: "ore", size: 28, hp: 110, dropItem: "Coal", dropQty: 3 });

    // Snow (east, Ghosts / Yetis / Snowmen) — Pine Trees, Frost Rocks, Frostium Ore
    addRegion(36, 3000, 16000, -3200, 3200, { kind: "Pine Tree", category: "tree", size: 27, hp: 110, dropItem: "Wood", dropQty: 4 });
    addRegion(20, 3000, 16000, -3000, 3000, { kind: "Frost Rock", category: "rock", size: 30, hp: 130, dropItem: "Stone", dropQty: 4 });
    addRegion(26, 3200, 16000, -3000, 3000, { kind: "Frostium Ore", category: "ore", size: 30, hp: 200, dropItem: "Frostium Ore", dropQty: 3 });

    // Forest (north, Elves) — Tall Elf Trees, Stone Rocks, Mythril Ore
    addRegion(44, -3800, 5000, -18500, -9300, { kind: "Elf Tree", category: "tree", size: 30, hp: 130, dropItem: "Wood", dropQty: 5 });
    addRegion(18, -3500, 4500, -18500, -9500, { kind: "Stone Rock", category: "rock", size: 30, hp: 150, dropItem: "Stone", dropQty: 4 });
    addRegion(24, -3500, 4500, -18500, -9500, { kind: "Mythril Ore", category: "ore", size: 30, hp: 260, dropItem: "Mythril Ore", dropQty: 3 });

    // Molten (south, Molten Monsters) — Charred Trees, Obsidian Rocks, Magma Ore
    addRegion(24, -3600, 4600, 9400, 17000, { kind: "Charred Tree", category: "tree", size: 27, hp: 150, dropItem: "Wood", dropQty: 4 });
    addRegion(22, -3600, 4600, 9400, 17000, { kind: "Obsidian Rock", category: "rock", size: 32, hp: 220, dropItem: "Stone", dropQty: 5 });
    addRegion(26, -3600, 4600, 9400, 17000, { kind: "Magma Ore", category: "ore", size: 32, hp: 320, dropItem: "Magma Ore", dropQty: 3 });
}

function addResourceToBag(itemName, qty) {
    if (!player || !itemName || !qty) return;
    if (!player.bag) player.bag = {};
    player.bag[itemName] = (player.bag[itemName] || 0) + qty;
    try {
        localStorage.setItem("playerBag", JSON.stringify(player.bag));
    } catch (e) {}
    if (typeof popUps !== "undefined") {
        popUps.push(new popUp(
            "+" + qty + " " + itemName,
            canvas.width / 2 + random(-60, 60),
            canvas.height / 2 - 45 + random(-20, 20),
            24,
            160
        ));
    }
}

function drawWorldNodesBase() {
    for (var i = 0; i < worldNodes.length; i++) {
        worldNodes[i].updateVisual();
        worldNodes[i].collidePlayer(player);
        worldNodes[i].drawBase();
    }
}

function drawWorldNodesCanopyAndParticles() {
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

// =========================================================
// INVENTORY OVERLAY UI (Adventure Game 1.0 geometric style)
// =========================================================

function drawResourceIcon(ix, iy, size, itemKey) {
    var info = RESOURCE_ITEMS[itemKey];
    if (!info) return;
    var c = info.color;
    var a = info.accent;
    fill(0, 0, 0);
    rect(ix - 2, iy - 2, size + 4, size + 4);

    if (itemKey === "Wood") {
        fill(c[0], c[1], c[2]);
        rect(ix, iy + size * 0.18, size, size * 0.64);
        fill(a[0], a[1], a[2]);
        rect(ix + 3, iy + size * 0.28, size * 0.6, size * 0.2);
    } else if (itemKey === "Stone") {
        fill(c[0], c[1], c[2]);
        rect(ix, iy + 2, size, size - 2);
        fill(a[0], a[1], a[2]);
        rect(ix + 3, iy + 5, size * 0.55, size * 0.42);
    } else {
        // Ore rock base + glowing crystal square
        fill(92, 94, 100);
        rect(ix, iy, size, size);
        fill(c[0], c[1], c[2]);
        rect(ix + 4, iy + 4, size - 8, size - 8);
        fill(a[0], a[1], a[2]);
        rect(ix + 6, iy + 6, (size - 12) * 0.65, (size - 12) * 0.65);
    }
}

function drawInventoryOverlay() {
    if (!inventoryOpen) return;

    var pw = Math.min(760, canvas.width - 60);
    var ph = Math.min(480, canvas.height - 80);
    var px = Math.round((canvas.width - pw) / 2);
    var py = Math.round((canvas.height - ph) / 2);

    // Dim backdrop
    fill(0, 0, 0, 0.55);
    rect(0, 0, canvas.width, canvas.height);

    // Main panel frame (exact Adventure Game 1.0 black border + dark grey fill)
    fill(0, 0, 0);
    rect(px - 4, py - 4, pw + 8, ph + 8);
    fill(52, 52, 56);
    rect(px, py, pw, ph);

    // Header bar
    fill(34, 34, 38);
    rect(px, py, pw, 48);
    fill(0, 0, 0);
    rect(px, py + 48, pw, 3);

    fill(255, 255, 255);
    textAlign("left");
    text("Inventory", px + 18, py + 32, 26);

    button(px + pw - 40, py + 9, 30, 30, [130, 45, 45], function() {
        inventoryOpen = false;
    }, ["X", 18]);

    // Section 1: Equipped Hotbar Slots (1-4)
    fill(210, 210, 215);
    textAlign("left");
    text("Hotbar Tools & Weapons (Keys 1 - 4):", px + 18, py + 74, 16);

    var slotGap = 12;
    var slotW = Math.floor((pw - 36 - slotGap * 3) / 4);
    for (var sIdx = 0; sIdx < 4; sIdx++) {
        var sx = px + 18 + sIdx * (slotW + slotGap);
        var sy = py + 84;
        var selected = player.selectedInventory === sIdx;
        var hoveredSlot = mouseX >= sx && mouseX <= sx + slotW && mouseY >= sy && mouseY <= sy + 52;
        if (hoveredSlot && clicked) {
            player.selectedInventory = sIdx;
        }
        fill(0, 0, 0);
        rect(sx - 2, sy - 2, slotW + 4, 56);
        if (selected) fill(95, 118, 95);
        else if (hoveredSlot) fill(78, 78, 84);
        else fill(66, 66, 72);
        rect(sx, sy, slotW, 52);

        fill(220, 220, 220);
        textAlign("left");
        text("[" + (sIdx + 1) + "]", sx + 8, sy + 18, 13);
        fill(255, 255, 255);
        text(player.inventory[sIdx] || "none", sx + 8, sy + 40, 15);
    }

    // Section 2: Gathered Materials & Ores Grid
    fill(210, 210, 215);
    textAlign("left");
    text("Ores & Gathered Materials:", px + 18, py + 166, 16);

    var cols = 4;
    var cardGap = 12;
    var cardW = Math.floor((pw - 36 - cardGap * (cols - 1)) / cols);
    var cardH = 88;
    var hoveredItem = null;
    var totalCount = 0;

    for (var i = 0; i < RESOURCE_ORDER.length; i++) {
        var key = RESOURCE_ORDER[i];
        var count = (player.bag && player.bag[key]) || 0;
        totalCount += count;

        var col = i % cols;
        var row = Math.floor(i / cols);
        var cx = px + 18 + col * (cardW + cardGap);
        var cy = py + 178 + row * (cardH + cardGap);
        var isHover = mouseX >= cx && mouseX <= cx + cardW && mouseY >= cy && mouseY <= cy + cardH;
        if (isHover) hoveredItem = key;

        fill(0, 0, 0);
        rect(cx - 2, cy - 2, cardW + 4, cardH + 4);
        fill(isHover ? 82 : 66, isHover ? 82 : 66, isHover ? 88 : 72);
        rect(cx, cy, cardW, cardH);

        drawResourceIcon(cx + 12, cy + 14, 34, key);

        fill(255, 255, 255);
        textAlign("left");
        text(key, cx + 56, cy + 28, 14);

        fill(count > 0 ? 120 : 165, count > 0 ? 245 : 165, count > 0 ? 120 : 170);
        text("x" + count, cx + 56, cy + 50, 18);

        fill(185, 185, 192);
        text(RESOURCE_ITEMS[key].biome, cx + 12, cy + 74, 12);
    }

    // Footer bar (tooltip or summary)
    fill(34, 34, 38);
    rect(px, py + ph - 52, pw, 52);
    fill(0, 0, 0);
    rect(px, py + ph - 54, pw, 2);

    fill(235, 235, 240);
    textAlign("left");
    if (hoveredItem && RESOURCE_ITEMS[hoveredItem]) {
        text(hoveredItem + " (" + RESOURCE_ITEMS[hoveredItem].biome + "): " + RESOURCE_ITEMS[hoveredItem].desc, px + 16, py + ph - 20, 15);
    } else {
        text("Total Materials: " + totalCount + "   |   Armor: " + (player.armor || "none") + "   |   Press [I] or [Esc] to close", px + 16, py + ph - 20, 15);
    }
}
