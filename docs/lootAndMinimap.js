// =========================================================
// CORNER MINIMAP, PHYSICAL ENEMY LOOT DROPS & CAMPFIRE REST HEALING
// Multiplayer Adventure Game 1.0
// =========================================================

var restSparkles = [];
var _restSparkleTick = 0;

// ---------------------------------------------------------
// INTERNAL SAFE HELPERS (BROWSER + HEADLESS NODE VM SAFE)
// ---------------------------------------------------------

function _lmDist(x1, y1, x2, y2) {
    if (typeof dist === "function") return dist(x1, y1, x2, y2);
    var dx = x1 - x2;
    var dy = y1 - y2;
    return Math.sqrt(dx * dx + dy * dy);
}

function _lmConstrain(val, minV, maxV) {
    if (typeof constrain === "function") return constrain(val, minV, maxV);
    if (val < minV) return minV;
    if (val > maxV) return maxV;
    return val;
}

function _lmRandom(minV, maxV) {
    if (typeof random === "function") return random(minV, maxV);
    return minV + Math.random() * (maxV - minV);
}

function _lmPick(list) {
    if (!list || !list.length) return null;
    return list[Math.floor(Math.random() * list.length)];
}

var LOOT_ARTIFACT_LIST = [
    "Mana Shield Ring",
    "Vampire Fang",
    "Storm Core",
    "Berserker Charm",
    "Miner's Emblem",
    "Shadow Cloak",
    "Regen Totem"
];

var LOOT_ARTIFACT_COLORS = {
    "Mana Shield Ring": [92, 188, 255],
    "Vampire Fang":     [228, 52, 74],
    "Storm Core":       [252, 224, 58],
    "Berserker Charm":  [244, 108, 36],
    "Miner's Emblem":   [236, 186, 56],
    "Shadow Cloak":     [158, 92, 232],
    "Regen Totem":      [74, 232, 134]
};

function _lmGetArtifactList() {
    if (typeof ARTIFACT_ORDER !== "undefined" && Array.isArray(ARTIFACT_ORDER) && ARTIFACT_ORDER.length > 0) {
        return ARTIFACT_ORDER;
    }
    return LOOT_ARTIFACT_LIST;
}

function _lmIsArtifact(itemName) {
    if (!itemName) return false;
    if (typeof ARTIFACT_DEFS !== "undefined" && ARTIFACT_DEFS && ARTIFACT_DEFS[itemName]) return true;
    return LOOT_ARTIFACT_LIST.indexOf(itemName) !== -1;
}

function _lmGetRuneList() {
    if (typeof RUNE_ORDER !== "undefined" && Array.isArray(RUNE_ORDER) && RUNE_ORDER.length > 0) {
        return RUNE_ORDER;
    }
    return [
        "Warden Rune", "Thorns Rune", "Vitality Rune", "Swiftness Rune",
        "Lightning Rune", "Lifesteal Rune", "Flame Rune", "Harvest Rune", "Luck Rune"
    ];
}

function _lmGetLuckMultiplier() {
    if (typeof getPlayerRuneBonuses === "function" && typeof player !== "undefined" && player) {
        try {
            var rb = getPlayerRuneBonuses(player);
            if (rb && typeof rb.luckGemMult === "number" && rb.luckGemMult > 0) {
                return rb.luckGemMult;
            }
        } catch (e) {}
    }
    return 1;
}

function _lmRollChance(baseChance, luckMult) {
    var effective = Math.min(0.98, baseChance * (luckMult || 1));
    return Math.random() < effective;
}

function _lmIsFieldBoss(npcType) {
    return npcType === "KingSlime Lv. 1" || npcType === "GoblinBoss" || npcType === "Rock Giant Lv. 1";
}

// ---------------------------------------------------------
// OPTIONAL VISUAL ENHANCEMENT FOR DROPPED POTIONS & RUNES
// (Cleanly augments world.js DroppedItem without modifying world.js)
// ---------------------------------------------------------

function _installLootDropVisuals() {
    if (typeof DroppedItem !== "function" || !DroppedItem.prototype || DroppedItem.prototype._lootEnhanced) {
        return;
    }
    DroppedItem.prototype._lootEnhanced = true;

    var origDraw = DroppedItem.prototype.draw;
    var origUpdate = DroppedItem.prototype.update;

    if (typeof origUpdate === "function") {
        DroppedItem.prototype.update = function() {
            // If player teleported (e.g., exited a dungeon after boss kill), pop drops right near player
            if (typeof player !== "undefined" && player && !this.collected) {
                var dToPlayer = _lmDist(player.x, player.y, this.x, this.y);
                if (dToPlayer > 1600) {
                    var ang = Math.random() * Math.PI * 2;
                    var spread = 32 + Math.random() * 44;
                    this.x = player.x + Math.cos(ang) * spread;
                    this.y = player.y + Math.sin(ang) * spread;
                    this.vx = Math.cos(ang) * 2.4;
                    this.vy = Math.sin(ang) * 2.4;
                    this.z = 12;
                    this.vz = 4.6;
                    this.age = 0;
                    this.bounces = 0;
                    this.magnetSpeed = 0;
                }
            }
            return origUpdate.call(this);
        };
    }

    if (typeof origDraw === "function") {
        DroppedItem.prototype.draw = function() {
            var isArtifact = _lmIsArtifact(this.itemName);
            var isRune = typeof RUNE_DEFS !== "undefined" && RUNE_DEFS && RUNE_DEFS[this.itemName];
            var isConsumable = typeof CONSUMABLE_ITEMS !== "undefined" && CONSUMABLE_ITEMS && CONSUMABLE_ITEMS[this.itemName];

            if (!isArtifact && !isRune && !isConsumable) {
                return origDraw.call(this);
            }
            if (typeof cam === "undefined" || !cam || typeof canvas === "undefined" || !canvas || typeof ctx === "undefined" || !ctx) {
                return;
            }

            var sx = this.x - cam.x;
            var sy = this.y - cam.y;
            if (sx < -60 || sx > canvas.width + 60 || sy < -60 || sy > canvas.height + 60) return;

            var now = Date.now();
            var shadowScale = Math.max(0.45, 1 - this.z / 65);
            fill(0, 0, 0, 0.25);
            ellipse(sx, sy + 6, 10 * shadowScale, 4.2 * shadowScale, 0);

            var bob = this.z <= 0.1 ? Math.sin(now * 0.008 + this.x) * 2.5 : 0;
            var drawY = sy - this.z - bob;

            if (isArtifact) {
                var aDef = (typeof ARTIFACT_DEFS !== "undefined" && ARTIFACT_DEFS) ? ARTIFACT_DEFS[this.itemName] : null;
                var aCol = (aDef && aDef.color) || LOOT_ARTIFACT_COLORS[this.itemName] || [255, 212, 68];
                var aPulse = 0.28 + 0.14 * Math.sin(now * 0.011 + this.x);
                fill(255, 218, 72, aPulse);
                ellipse(sx, drawY, 18, 18, 0);
                // Crisp golden ring / relic emblem with 3px black border
                fill(0, 0, 0);
                ellipse(sx, drawY, 11.5, 11.5, 0);
                fill(245, 198, 48);
                ellipse(sx, drawY, 8.5, 8.5, 0);
                fill(0, 0, 0);
                ellipse(sx, drawY, 5.2, 5.2, 0);
                fill(aCol[0], aCol[1], aCol[2]);
                ellipse(sx, drawY, 3.6, 3.6, 0);
                return;
            }

            if (isRune) {
                var rd = RUNE_DEFS[this.itemName];
                var col = rd.color || [120, 230, 255];
                var pulse = 0.24 + 0.12 * Math.sin(now * 0.01 + this.x);
                fill(col[0], col[1], col[2], pulse);
                ellipse(sx, drawY, 16, 16, 0);

                if (typeof ctx.save === "function") ctx.save();
                if (typeof ctx.translate === "function") ctx.translate(sx, drawY);
                if (typeof ctx.rotate === "function") ctx.rotate(Math.PI / 4);
                fill(0, 0, 0);
                ctx.fillRect(-9.5, -9.5, 19, 19);
                fill(col[0], col[1], col[2]);
                ctx.fillRect(-6.5, -6.5, 13, 13);
                fill(255, 255, 255, 0.78);
                ctx.fillRect(-2.5, -2.5, 5, 5);
                if (typeof ctx.restore === "function") ctx.restore();
                return;
            }

            // Consumables (Bandages & Potions)
            var cd = CONSUMABLE_ITEMS[this.itemName];
            var pCol = cd.color || [225, 60, 70];
            var acc = cd.accent || [255, 210, 210];

            if (cd.kind === "bandage") {
                fill(0, 0, 0);
                rect(sx - 10, drawY - 7, 20, 14);
                fill(pCol[0], pCol[1], pCol[2]);
                rect(sx - 7.5, drawY - 4.5, 15, 9);
                fill(acc[0], acc[1], acc[2]);
                rect(sx - 1.5, drawY - 3.5, 3, 7);
                rect(sx - 3.5, drawY - 1.5, 7, 3);
            } else {
                // Crisp geometric potion flask with 3px black border
                fill(0, 0, 0);
                rect(sx - 4.5, drawY - 11.5, 9, 6);
                ellipse(sx, drawY + 1, 9.5, 9.5, 0);
                fill(158, 108, 58);
                rect(sx - 2.5, drawY - 9.5, 5, 4);
                fill(pCol[0], pCol[1], pCol[2]);
                ellipse(sx, drawY + 1, 6.8, 6.8, 0);
                fill(acc[0], acc[1], acc[2], 0.9);
                ellipse(sx - 2.2, drawY - 1.2, 2.2, 2.2, 0);
            }
        };
    }
}

_installLootDropVisuals();

// ---------------------------------------------------------
// 1. CLEAN CORNER MINIMAP
// ---------------------------------------------------------

var MINIMAP_BIOMES = [
    { x: -19500, y: -8000,  w: 15000, h: 16000, col: [196, 150, 68] },  // Desert
    { x: -4500,  y: -25000, w: 15000, h: 16000, col: [22, 112, 48] },   // Elf Forest
    { x: 2650,   y: -8000,  w: 15000, h: 16000, col: [194, 212, 224] }, // Snow
    { x: -4500,  y: 9000,   w: 15000, h: 16000, col: [196, 98, 28] }    // Molten
];

function drawCornerMinimap() {
    if (typeof scene === "undefined" || scene !== "adventure") return;
    if (typeof inventoryOpen !== "undefined" && inventoryOpen) return;
    if (typeof skillTreeOpen !== "undefined" && skillTreeOpen) return;
    if (typeof mapOpen !== "undefined" && mapOpen) return;
    if (typeof spellEquipPopupOpen !== "undefined" && spellEquipPopupOpen) return;
    if (typeof player === "undefined" || !player) return;
    if (typeof canvas === "undefined" || !canvas || typeof ctx === "undefined" || !ctx) return;

    var mx = canvas.width - 252;
    var my = 12;
    var size = 130;
    var radius = 3800;
    var scale = size / (radius * 2);
    var cx = mx + size / 2;
    var cy = my + size / 2;

    function toMiniX(wx) { return cx + (wx - player.x) * scale; }
    function toMiniY(wy) { return cy + (wy - player.y) * scale; }

    var isHover = (
        typeof mouseX === "number" && typeof mouseY === "number" &&
        mouseX >= mx && mouseX <= mx + size &&
        mouseY >= my && mouseY <= my + size
    );

    // Crisp 3px black outer border
    fill(0, 0, 0);
    rect(mx - 3, my - 3, size + 6, size + 6);

    // Clipped interior rendering (guarded for headless Node mocks)
    if (typeof ctx.save === "function") ctx.save();
    if (typeof ctx.beginPath === "function" && typeof ctx.rect === "function" && typeof ctx.clip === "function") {
        ctx.beginPath();
        ctx.rect(mx, my, size, size);
        ctx.clip();
    }

    // 1. Base Plains backdrop
    fill(56, 138, 44);
    rect(mx, my, size, size);

    // 2. Live Biome Ground Rectangles (also manually clamped inside mx..mx+size)
    for (var b = 0; b < MINIMAP_BIOMES.length; b++) {
        var bm = MINIMAP_BIOMES[b];
        var x1 = Math.max(mx, toMiniX(bm.x));
        var y1 = Math.max(my, toMiniY(bm.y));
        var x2 = Math.min(mx + size, toMiniX(bm.x + bm.w));
        var y2 = Math.min(my + size, toMiniY(bm.y + bm.h));
        if (x2 > x1 && y2 > y1) {
            fill(bm.col[0], bm.col[1], bm.col[2]);
            rect(x1, y1, x2 - x1, y2 - y1);
        }
    }

    // Subtle Starter Village compound outline when within local range
    var vx1 = Math.max(mx, toMiniX(-230));
    var vy1 = Math.max(my, toMiniY(-700));
    var vx2 = Math.min(mx + size, toMiniX(830));
    var vy2 = Math.min(my + size, toMiniY(730));
    if (vx2 > vx1 + 2 && vy2 > vy1 + 2) {
        fill(108, 66, 26, 0.55);
        rect(vx1, vy1, vx2 - vx1, vy2 - vy1);
        if (vx2 - vx1 > 4 && vy2 - vy1 > 4) {
            fill(76, 152, 58, 0.7);
            rect(vx1 + 2, vy1 + 2, vx2 - vx1 - 4, vy2 - vy1 - 4);
        }
    }

    // Subtle center reticle hairlines
    strokeWeight(1);
    stroke(0, 0, 0, 0.14);
    line(cx, my, cx, my + size);
    line(mx, cy, mx + size, cy);

    // 3. Nearby WORLD_POIS Markers
    if (typeof WORLD_POIS !== "undefined" && Array.isArray(WORLD_POIS)) {
        for (var i = 0; i < WORLD_POIS.length; i++) {
            var poi = WORLD_POIS[i];
            if (!poi) continue;
            var px = toMiniX(poi.x);
            var py = toMiniY(poi.y);
            if (px < mx - 6 || px > mx + size + 6 || py < my - 6 || py > my + size + 6) continue;
            var pCol = poi.color || [220, 220, 220];

            if (poi.kind === "dungeon") {
                fill(0, 0, 0);
                arc(px, py + 3, 6.5, 6.5, -Math.PI, 0);
                fill(pCol[0], pCol[1], pCol[2]);
                arc(px, py + 2.5, 4.8, 4.8, -Math.PI, 0);
                fill(0, 0, 0);
                arc(px, py + 2.5, 2.2, 2.2, -Math.PI, 0);
            } else if (poi.kind === "village") {
                fill(0, 0, 0);
                rect(px - 5, py - 5, 10, 10);
                fill(95, 225, 115);
                rect(px - 3.5, py - 3.5, 7, 7);
            } else if (poi.kind === "goblin_camp") {
                fill(0, 0, 0);
                ellipse(px, py, 5.2, 5.2, 0);
                fill(pCol[0], pCol[1], pCol[2]);
                ellipse(px, py, 3.8, 3.8, 0);
                fill(255, 138, 34);
                ellipse(px, py, 1.6, 1.6, 0);
            } else {
                fill(0, 0, 0);
                ellipse(px, py, 4.8, 4.8, 0);
                fill(pCol[0], pCol[1], pCol[2]);
                ellipse(px, py, 3.4, 3.4, 0);
            }
        }
    }

    // 4. Nearby Enemies (red 2.5px) & Allied Slimes/NPCs (cyan)
    if (typeof npcs !== "undefined" && Array.isArray(npcs)) {
        for (var ni = 0; ni < npcs.length; ni++) {
            var n = npcs[ni];
            if (!n || n.hp <= 0) continue;
            var nx = toMiniX(n.x);
            var ny = toMiniY(n.y);
            if (nx < mx + 1 || nx > mx + size - 1 || ny < my + 1 || ny > my + size - 1) continue;

            if (n.team === "ally") {
                fill(0, 0, 0);
                ellipse(nx, ny, 3.4, 3.4, 0);
                fill(64, 228, 248);
                ellipse(nx, ny, 2.5, 2.5, 0);
            } else if (n.type !== "Guard") {
                var isBoss = _lmIsFieldBoss(n.type);
                var dotR = isBoss ? 3.5 : 2.5;
                fill(0, 0, 0);
                ellipse(nx, ny, dotR + 1.1, dotR + 1.1, 0);
                fill(isBoss ? 255 : 238, isBoss ? 38 : 48, isBoss ? 38 : 48);
                ellipse(nx, ny, dotR, dotR, 0);
            }
        }
    }

    // 5. Remote Teammates (bright blue 3.5px)
    if (typeof window !== "undefined" && window.mp && typeof window.mp.getRemotePlayers === "function") {
        var mates = window.mp.getRemotePlayers("adventure");
        if (Array.isArray(mates)) {
            for (var m = 0; m < mates.length; m++) {
                var rm = mates[m];
                if (!rm) continue;
                var rmx = toMiniX(rm.x);
                var rmy = toMiniY(rm.y);
                if (rmx < mx + 2 || rmx > mx + size - 2 || rmy < my + 2 || rmy > my + size - 2) continue;
                fill(0, 0, 0);
                ellipse(rmx, rmy, 4.8, 4.8, 0);
                fill(70, 175, 255);
                ellipse(rmx, rmy, 3.5, 3.5, 0);
            }
        }
    }

    // 6. Local Player Center Yellow Directional Dot + Arrow
    var pAng = (typeof player.r === "number" && isFinite(player.r)) ? player.r : 0;
    var tipX = cx + Math.cos(pAng) * 9.5;
    var tipY = cy + Math.sin(pAng) * 9.5;
    var leftX = cx + Math.cos(pAng + 2.35) * 6;
    var leftY = cy + Math.sin(pAng + 2.35) * 6;
    var rightX = cx + Math.cos(pAng - 2.35) * 6;
    var rightY = cy + Math.sin(pAng - 2.35) * 6;

    fill(0, 0, 0);
    if (typeof triangle === "function") {
        triangle(
            cx + Math.cos(pAng) * 11.2, cy + Math.sin(pAng) * 11.2,
            cx + Math.cos(pAng + 2.35) * 7.4, cy + Math.sin(pAng + 2.35) * 7.4,
            cx + Math.cos(pAng - 2.35) * 7.4, cy + Math.sin(pAng - 2.35) * 7.4
        );
    }
    ellipse(cx, cy, 5.2, 5.2, 0);

    fill(255, 238, 60);
    if (typeof triangle === "function") {
        triangle(tipX, tipY, leftX, leftY, rightX, rightY);
    }
    ellipse(cx, cy, 3.6, 3.6, 0);

    // Subtle North indicator pill at top edge
    fill(0, 0, 0, 0.58);
    rect(cx - 7, my + 2, 14, 13);
    fill(255, 255, 255);
    textAlign("center");
    text("N", cx, my + 12, 10);

    // Crisp persistent "MAP [Tab]" footer strip so players know clicking opens the full Map
    fill(0, 0, 0, isHover ? 0.78 : 0.60);
    rect(mx, my + size - 16, size, 16);
    fill(isHover ? 255 : 238, isHover ? 242 : 244, isHover ? 140 : 252);
    textAlign("center");
    text("MAP [Tab]", cx, my + size - 4, 10);

    if (typeof ctx.restore === "function") ctx.restore();

    // Subtle bright frame highlight on hover
    if (isHover) {
        strokeWeight(2);
        stroke(255, 242, 140, 0.9);
        if (typeof ctx.strokeRect === "function") {
            ctx.strokeRect(mx + 1, my + 1, size - 2, size - 2);
        }
    }

    // Clicking inside the minimap opens the full World Map
    if (isHover && typeof clicked !== "undefined" && clicked) {
        if (typeof cancelInventoryDrag === "function") cancelInventoryDrag();
        if (typeof inventoryOpen !== "undefined") inventoryOpen = false;
        if (typeof skillTreeOpen !== "undefined") skillTreeOpen = false;
        if (typeof window !== "undefined") window.mapOpen = true;
        try { mapOpen = true; } catch (e) {}
        clicked = false;
    }
}

// ---------------------------------------------------------
// 2. PHYSICAL ENEMY LOOT DROPS
// ---------------------------------------------------------

function _deliverLootDrop(worldX, worldY, itemId, qty, outList) {
    if (!itemId || !qty || qty <= 0) return;

    var ox = worldX + _lmRandom(-14, 14);
    var oy = worldY + _lmRandom(-14, 14);

    if (typeof spawnDroppedItems === "function") {
        spawnDroppedItems(ox, oy, itemId, qty, true);
    } else if (typeof addItemToPlayerInventory === "function" && typeof player !== "undefined" && player) {
        addItemToPlayerInventory(player, itemId, qty, false);
    }

    if (outList) outList.push({ id: itemId, qty: qty });

    // Clean visual burst & pop-up only for rare Enchant Runes & Artifacts (no common-drop spam)
    if (_lmIsArtifact(itemId)) {
        var aCol = (typeof ARTIFACT_DEFS !== "undefined" && ARTIFACT_DEFS && ARTIFACT_DEFS[itemId] && ARTIFACT_DEFS[itemId].color)
            || LOOT_ARTIFACT_COLORS[itemId]
            || [255, 212, 68];
        if (typeof spawnChipBurst === "function") {
            spawnChipBurst(worldX, worldY, aCol, 14, 6);
        }
        if (
            typeof popUps !== "undefined" && Array.isArray(popUps) &&
            typeof popUp === "function" && typeof cam !== "undefined" && cam &&
            typeof canvas !== "undefined" && canvas
        ) {
            var asx = _lmConstrain(worldX - cam.x, 140, Math.max(140, canvas.width - 140));
            var asy = _lmConstrain(worldY - cam.y - 36, 70, Math.max(70, canvas.height - 80));
            popUps.push(new popUp("ARTIFACT: " + itemId + "!", asx, asy, 24, 190));
        }
    } else if (typeof RUNE_DEFS !== "undefined" && RUNE_DEFS && RUNE_DEFS[itemId]) {
        var rCol = RUNE_DEFS[itemId].color || [120, 235, 255];
        if (typeof spawnChipBurst === "function") {
            spawnChipBurst(worldX, worldY, rCol, 10, 5);
        }
        if (
            typeof popUps !== "undefined" && Array.isArray(popUps) &&
            typeof popUp === "function" && typeof cam !== "undefined" && cam &&
            typeof canvas !== "undefined" && canvas
        ) {
            var sx = _lmConstrain(worldX - cam.x, 120, Math.max(120, canvas.width - 120));
            var sy = _lmConstrain(worldY - cam.y - 24, 70, Math.max(70, canvas.height - 80));
            popUps.push(new popUp("+" + itemId + "!", sx, sy, 22, 160));
        }
    }
}

function spawnEnemyLootDrop(worldX, worldY, npcType, team) {
    // Never drop loot for allied slimes/summons or Guards
    if (!npcType || team === "ally" || npcType === "Guard") {
        return [];
    }

    _installLootDropVisuals();

    var drops = [];
    var luckMult = _lmGetLuckMultiplier();
    var runeList = _lmGetRuneList();
    var artifactList = _lmGetArtifactList();
    var x = typeof worldX === "number" ? worldX : 0;
    var y = typeof worldY === "number" ? worldY : 0;

    // --- DUNGEON BOSSES: 100% Guaranteed Rune + Biome Ore x4 + Specialty Potion + 45% Artifact ---
    if (
        npcType === "Dungeon Goblin Boss" ||
        npcType === "Dungeon Yeti Boss" ||
        npcType === "Dungeon Elf Boss" ||
        npcType === "Dungeon Molten Boss"
    ) {
        var bossOre = "Iron Ore";
        var bossPotions = ["Damage Potion", "Ironhide Potion", "Health Potion"];
        if (npcType === "Dungeon Yeti Boss") {
            bossOre = "Frostium Ore";
            bossPotions = ["Ironhide Potion", "Mana Potion", "Health Potion"];
        } else if (npcType === "Dungeon Elf Boss") {
            bossOre = "Mythril Ore";
            bossPotions = ["Regen Potion", "Swift Potion", "Mana Potion"];
        } else if (npcType === "Dungeon Molten Boss") {
            bossOre = "Magma Ore";
            bossPotions = ["Damage Potion", "Ironhide Potion", "Regen Potion"];
        }

        _deliverLootDrop(x, y, _lmPick(runeList), 1, drops);
        var bossOreQty = Math.max(4, Math.round(4 * luckMult));
        _deliverLootDrop(x, y, bossOre, bossOreQty, drops);
        _deliverLootDrop(x, y, _lmPick(bossPotions), 1, drops);

        // 45% Artifact / Ring drop chance from Dungeon Bosses
        if (_lmRollChance(0.45, luckMult)) {
            _deliverLootDrop(x, y, _lmPick(artifactList), 1, drops);
        }

        // Bonus extra rune chance when wearing Luck Runes
        if (luckMult > 1 && Math.random() < (luckMult - 1) * 0.4) {
            _deliverLootDrop(x, y, _lmPick(runeList), 1, drops);
        }
        return drops;
    }

    // --- FIELD BOSSES: 55% Rune + Biome Ore x3 + Health Potion + 25% Artifact ---
    if (_lmIsFieldBoss(npcType)) {
        var fbOre = npcType === "KingSlime Lv. 1" ? "Copper Ore" : "Iron Ore";
        if (_lmRollChance(0.55, luckMult)) {
            _deliverLootDrop(x, y, _lmPick(runeList), 1, drops);
        }
        var fbOreQty = Math.max(3, Math.round(3 * luckMult));
        _deliverLootDrop(x, y, fbOre, fbOreQty, drops);
        _deliverLootDrop(x, y, "Health Potion", 1, drops);

        // 25% Artifact / Ring drop chance from Field Bosses
        if (_lmRollChance(0.25, luckMult)) {
            _deliverLootDrop(x, y, _lmPick(artifactList), 1, drops);
        }
        return drops;
    }

    // --- WOLVES / ALPHA WOLF / FROST WOLF ---
    if (npcType === "Wolf" || npcType === "Alpha Wolf" || npcType === "Frost Wolf") {
        if (_lmRollChance(0.35, luckMult)) {
            var wolfItem = Math.random() < 0.58 ? "Bandage" : "Swift Potion";
            _deliverLootDrop(x, y, wolfItem, 1, drops);
        }
        if ((npcType === "Alpha Wolf" || npcType === "Frost Wolf") && _lmRollChance(0.30, luckMult)) {
            var wolfOre = npcType === "Frost Wolf" ? "Frostium Ore" : "Copper Ore";
            var wQty = luckMult >= 1.5 ? 2 : 1;
            _deliverLootDrop(x, y, wolfOre, wQty, drops);
        }
        if (npcType === "Alpha Wolf" && _lmRollChance(0.06, luckMult)) {
            _deliverLootDrop(x, y, _lmPick(artifactList), 1, drops);
        }
        return drops;
    }

    // --- GOBLINS / ARCHERS / SHAMAN / RAIDER / ORC / ROCK PERSON ---
    if (npcType === "Goblin Shaman" || npcType === "Dungeon Goblin Shaman") {
        if (_lmRollChance(0.35, luckMult)) {
            var shamanPick = _lmPick(["Mana Potion", "Regen Potion", "Mana Potion", "Iron Ore", "Coal"]);
            _deliverLootDrop(x, y, shamanPick, 1, drops);
        }
        if (_lmRollChance(0.12, luckMult)) {
            _deliverLootDrop(x, y, _lmPick(runeList), 1, drops);
        }
        if (_lmRollChance(0.06, luckMult)) {
            _deliverLootDrop(x, y, _lmPick(artifactList), 1, drops);
        }
        return drops;
    }

    if (
        npcType === "Goblin" ||
        npcType === "Dungeon Goblin" ||
        npcType === "Goblin Archer" ||
        npcType === "Dungeon Goblin Archer" ||
        npcType === "Raider" ||
        npcType === "Dungeon Raider" ||
        npcType === "Orc" ||
        npcType === "Dungeon Orc" ||
        npcType === "Rock Person Lv. 1" ||
        npcType === "Rock Person"
    ) {
        if (_lmRollChance(0.35, luckMult)) {
            var gobPool = (npcType === "Goblin" || npcType === "Goblin Archer")
                ? ["Copper Ore", "Iron Ore", "Coal", "Bandage", "Damage Potion"]
                : ["Iron Ore", "Coal", "Copper Ore", "Bandage", "Damage Potion"];
            var gItem = _lmPick(gobPool);
            var gQty = (gItem === "Copper Ore" || gItem === "Iron Ore" || gItem === "Coal") && luckMult >= 1.5 ? 2 : 1;
            _deliverLootDrop(x, y, gItem, gQty, drops);
        }
        return drops;
    }

    // --- SNOW ENEMIES (Yeti, Snowman, Frost Mage, ghost) ---
    if (
        npcType === "Yeti" ||
        npcType === "Dungeon Yeti" ||
        npcType === "Snowman" ||
        npcType === "Dungeon Snowman" ||
        npcType === "Frost Mage" ||
        npcType === "ghost"
    ) {
        if (_lmRollChance(0.35, luckMult)) {
            var snowItem = _lmPick(["Frostium Ore", "Mana Potion", "Ironhide Potion"]);
            var sQty = snowItem === "Frostium Ore" && luckMult >= 1.5 ? 2 : 1;
            _deliverLootDrop(x, y, snowItem, sQty, drops);
        }
        if (npcType === "Frost Mage" && _lmRollChance(0.15, luckMult)) {
            _deliverLootDrop(x, y, _lmPick(runeList), 1, drops);
        }
        if (npcType === "Frost Mage" && _lmRollChance(0.06, luckMult)) {
            _deliverLootDrop(x, y, _lmPick(artifactList), 1, drops);
        }
        return drops;
    }

    // --- ELF FOREST ENEMIES (Forest Beetle, Treant, Forest Druid, Elf, Elf Warrior, Elf Mystic) ---
    if (
        npcType === "Forest Beetle" ||
        npcType === "Treant" ||
        npcType === "Forest Druid" ||
        npcType === "Elf" ||
        npcType === "Dungeon Elf" ||
        npcType === "Elf Warrior" ||
        npcType === "Dungeon Elf Warrior" ||
        npcType === "Elf Mystic"
    ) {
        if (_lmRollChance(0.40, luckMult)) {
            var elfItem = npcType === "Treant"
                ? _lmPick(["Mythril Ore", "Wood", "Regen Potion", "Ironhide Potion"])
                : _lmPick(["Mythril Ore", "Regen Potion", "Swift Potion"]);
            var eQty = (elfItem === "Mythril Ore" || elfItem === "Wood") && luckMult >= 1.5 ? 2 : 1;
            _deliverLootDrop(x, y, elfItem, eQty, drops);
        }
        if ((npcType === "Elf Mystic" || npcType === "Forest Druid" || npcType === "Treant") && _lmRollChance(0.18, luckMult)) {
            _deliverLootDrop(x, y, _lmPick(runeList), 1, drops);
        }
        if ((npcType === "Elf Mystic" || npcType === "Treant" || npcType === "Forest Druid") && _lmRollChance(0.06, luckMult)) {
            _deliverLootDrop(x, y, _lmPick(artifactList), 1, drops);
        }
        return drops;
    }

    // --- MOLTEN ENEMIES (Molten Monster, Dungeon Molten Monster) ---
    if (npcType === "Molten Monster" || npcType === "Dungeon Molten Monster") {
        if (_lmRollChance(0.45, luckMult)) {
            var moltenItem = _lmPick(["Magma Ore", "Coal", "Damage Potion", "Ironhide Potion"]);
            var mQty = (moltenItem === "Magma Ore" || moltenItem === "Coal") && luckMult >= 1.5 ? 2 : 1;
            _deliverLootDrop(x, y, moltenItem, mQty, drops);
        }
        if (_lmRollChance(0.15, luckMult)) {
            _deliverLootDrop(x, y, _lmPick(runeList), 1, drops);
        }
        return drops;
    }

    // --- STARTER SLIMES (light starter utility drops) ---
    if (typeof npcType === "string" && npcType.indexOf("Slime Lv.") === 0) {
        if (_lmRollChance(0.18, luckMult)) {
            _deliverLootDrop(x, y, Math.random() < 0.6 ? "Bandage" : "Copper Ore", 1, drops);
        }
        return drops;
    }

    return drops;
}

// Optional helper if dungeons want to tick & render bouncy ground drops live inside dungeon rooms
function updateAndDrawDungeonDrops() {
    if (typeof droppedItems === "undefined" || !Array.isArray(droppedItems)) return;
    _installLootDropVisuals();
    for (var i = droppedItems.length - 1; i >= 0; i--) {
        droppedItems[i].update();
        if (droppedItems[i].collected) {
            droppedItems.splice(i, 1);
            continue;
        }
        droppedItems[i].draw();
    }
}

// ---------------------------------------------------------
// 3. COZY CAMPFIRE & VILLAGE REST HEALING
// ---------------------------------------------------------

function _findActiveRestZone(p) {
    if (!p) return null;

    // 1. Starter Village safe hub center (200, 0) within 260px
    if (_lmDist(p.x, p.y, 200, 0) <= 260) {
        return { kind: "village", x: 200, y: 0 };
    }

    // 2. Any cleared goblin_camp campfire (within 260px, and no enemy within 260px of campfire)
    if (typeof WORLD_POIS !== "undefined" && Array.isArray(WORLD_POIS)) {
        for (var i = 0; i < WORLD_POIS.length; i++) {
            var poi = WORLD_POIS[i];
            if (!poi || poi.kind !== "goblin_camp") continue;
            if (_lmDist(p.x, p.y, poi.x, poi.y) > 260) continue;

            var enemyNearby = false;
            if (typeof npcs !== "undefined" && Array.isArray(npcs)) {
                for (var ni = 0; ni < npcs.length; ni++) {
                    var n = npcs[ni];
                    if (!n || n.hp <= 0) continue;
                    if (n.team === "ally" || n.type === "Guard") continue;
                    if (_lmDist(n.x, n.y, poi.x, poi.y) <= 260) {
                        enemyNearby = true;
                        break;
                    }
                }
            }
            if (!enemyNearby) {
                return { kind: "campfire", x: poi.x, y: poi.y };
            }
        }
    }

    return null;
}

function updateAndDrawCampfireHealing() {
    if (typeof scene === "undefined" || scene !== "adventure") return false;
    if (typeof player === "undefined" || !player) return false;

    var isResting = false;
    var restZone = null;

    if (player.hp > 0 && player.hp < player.maxHp) {
        restZone = _findActiveRestZone(player);
        if (restZone) {
            isResting = true;
            // Gentle rest healing: +0.35% maxHp & +0.5 stamina per frame
            player.hp = _lmConstrain(player.hp + player.maxHp * 0.0035, 0, player.maxHp);
            if (typeof player.stamina === "number" && typeof player.maxStamina === "number") {
                player.stamina = _lmConstrain(player.stamina + 0.5, 0, player.maxStamina);
            }

            // Spawn cozy rising green/warm '+' sparkles on a steady gentle cadence
            _restSparkleTick += 1;
            if ((restSparkles.length === 0 || _restSparkleTick % 10 === 0) && restSparkles.length < 36) {
                restSparkles.push({
                    x: player.x + _lmRandom(-24, 24),
                    y: player.y + _lmRandom(-8, 16),
                    vx: _lmRandom(-0.22, 0.22),
                    vy: -_lmRandom(0.65, 1.2),
                    life: 44 + Math.floor(Math.random() * 16),
                    maxLife: 60,
                    size: 12 + Math.floor(Math.random() * 4),
                    warm: (restZone.kind === "campfire" && Math.random() < 0.45)
                });
            }
        } else {
            _restSparkleTick = 0;
        }
    } else {
        _restSparkleTick = 0;
    }

    var canDraw = (
        typeof ctx !== "undefined" && ctx &&
        typeof cam !== "undefined" && cam &&
        typeof canvas !== "undefined" && canvas
    );
    var uiBlocked = (
        (typeof inventoryOpen !== "undefined" && inventoryOpen) ||
        (typeof skillTreeOpen !== "undefined" && skillTreeOpen) ||
        (typeof mapOpen !== "undefined" && mapOpen)
    );

    // Subtle soft cozy aura & "Resting +HP" pill over player while actively healing
    if (isResting && canDraw && !uiBlocked) {
        var psx = player.x - cam.x;
        var psy = player.y - cam.y;
        var pulse = 1 + Math.sin(Date.now() * 0.007) * 0.08;
        var pSize = player.size || 20;

        if (restZone && restZone.kind === "campfire") {
            fill(255, 196, 86, 0.14);
        } else {
            fill(82, 235, 132, 0.14);
        }
        ellipse(psx, psy + 4, (pSize + 14) * pulse, (pSize + 10) * pulse, 0);

        // Subtle "Resting +HP" label above player
        var labelY = psy - pSize - 26;
        fill(0, 0, 0, 0.62);
        rect(psx - 46, labelY - 14, 92, 20);
        fill(120, 248, 152);
        textAlign("center");
        text("Resting +HP", psx, labelY + 1, 13);
    }

    // Update & draw cozy rising '+' sparkles (finish fading smoothly even after full HP)
    for (var i = restSparkles.length - 1; i >= 0; i--) {
        var sp = restSparkles[i];
        sp.x += sp.vx;
        sp.y += sp.vy;
        sp.life -= 1;

        if (sp.life <= 0) {
            restSparkles.splice(i, 1);
            continue;
        }

        if (canDraw && !uiBlocked) {
            var a = _lmConstrain(sp.life / sp.maxLife, 0, 1);
            var sx = sp.x - cam.x;
            var sy = sp.y - cam.y;
            if (sx >= -30 && sx <= canvas.width + 30 && sy >= -30 && sy <= canvas.height + 30) {
                textAlign("center");
                fill(0, 0, 0, 0.65 * a);
                text("+", sx + 1, sy + 1, sp.size);
                if (sp.warm) {
                    fill(255, 208, 96, a);
                } else {
                    fill(88, 242, 132, a);
                }
                text("+", sx, sy, sp.size);
            }
        }
    }

    return isResting;
}

// Expose cleanly on window when in browser / window-bearing VM
if (typeof window !== "undefined") {
    window.drawCornerMinimap = drawCornerMinimap;
    window.spawnEnemyLootDrop = spawnEnemyLootDrop;
    window.updateAndDrawCampfireHealing = updateAndDrawCampfireHealing;
    window.updateAndDrawDungeonDrops = updateAndDrawDungeonDrops;
    window.restSparkles = restSparkles;
}
