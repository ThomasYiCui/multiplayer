// =========================================================
// POLISHED ICONS, DRAG-AND-DROP INVENTORY, CLASS PICKER,
// VILLAGE MERCHANT, STORAGE CHEST & BLACKSMITH UI
// Adventure Game 1.0 — Clean Geometric Aesthetic
// =========================================================

var blacksmithTab = "premade";    // "premade" | "rotating" | "weapons" | "armor" | "artifacts"
var blacksmithSubTab = "swords";  // "swords" | "wands" | "bows" | "shields" | "tools"
var blacksmithSelected = null;    // { kind: "premade"|"rotating"|"recipe", id, data }

var merchantFilter = "all";    // "all" | "gear" | "resources" | "runes"
var merchantSelected = null;   // { group, index, item }

var invDrag = {
    item: null,
    fromGroup: null,
    fromIndex: null,
    startX: 0,
    startY: 0,
    movedFar: false
};

// ---------------------------------------------------------
// INTERNAL SAFE HELPERS (CROSS-MODULE & HEADLESS SAFE)
// ---------------------------------------------------------

function _invPlayPurchaseSfx() {
    if (typeof GameSFX !== "undefined" && GameSFX && typeof GameSFX.playPurchase === "function") {
        GameSFX.playPurchase();
    } else if (typeof GameSFX !== "undefined" && GameSFX && typeof GameSFX.playGem === "function") {
        GameSFX.playGem();
    }
}

function _invPlayUpgradeSfx() {
    if (typeof GameSFX !== "undefined" && GameSFX && typeof GameSFX.playUpgrade === "function") {
        GameSFX.playUpgrade();
    } else {
        _invPlayPurchaseSfx();
    }
}

function _shadeRgb(col, delta) {
    if (!col || col.length < 3) return [150, 150, 150];
    return [
        Math.max(0, Math.min(255, Math.round(col[0] + delta))),
        Math.max(0, Math.min(255, Math.round(col[1] + delta))),
        Math.max(0, Math.min(255, Math.round(col[2] + delta)))
    ];
}

function _getWandDef(id) {
    if (!id) return null;
    if (typeof WAND_STATS !== "undefined" && WAND_STATS && WAND_STATS[id]) return WAND_STATS[id];
    if (typeof WEAPON_STATS !== "undefined" && WEAPON_STATS && WEAPON_STATS[id] && WEAPON_STATS[id].kind === "wand") return WEAPON_STATS[id];
    return null;
}

function _getBowDef(id) {
    if (!id) return null;
    if (typeof BOW_STATS !== "undefined" && BOW_STATS && BOW_STATS[id]) return BOW_STATS[id];
    if (typeof WEAPON_STATS !== "undefined" && WEAPON_STATS && WEAPON_STATS[id] && WEAPON_STATS[id].kind === "bow") return WEAPON_STATS[id];
    return null;
}

function _getShieldDef(id) {
    if (!id) return null;
    if (typeof SHIELD_STATS !== "undefined" && SHIELD_STATS && SHIELD_STATS[id]) return SHIELD_STATS[id];
    if (typeof WEAPON_STATS !== "undefined" && WEAPON_STATS && WEAPON_STATS[id] && WEAPON_STATS[id].kind === "shield") return WEAPON_STATS[id];
    return null;
}

function _getArtifactDef(id) {
    if (!id) return null;
    if (typeof ARTIFACT_STATS !== "undefined" && ARTIFACT_STATS && ARTIFACT_STATS[id]) return ARTIFACT_STATS[id];
    return null;
}

function _isWandId(id) {
    if (!id || typeof id !== "string") return false;
    if (typeof isWandItem === "function") return isWandItem(id);
    if (_getWandDef(id)) return true;
    return id.indexOf("Wand") !== -1 || id.indexOf("Staff") !== -1 || id.indexOf("Scepter") !== -1;
}

function _isBowId(id) {
    if (!id || typeof id !== "string") return false;
    if (typeof isBowItem === "function") return isBowItem(id);
    if (_getBowDef(id)) return true;
    return id.indexOf("Bow") !== -1 || id.indexOf("Recurve") !== -1 || id.indexOf("Longbow") !== -1 || id.indexOf("Warbow") !== -1;
}

function _isShieldId(id) {
    if (!id || typeof id !== "string") return false;
    if (typeof isShieldItem === "function") return isShieldItem(id);
    if (_getShieldDef(id)) return true;
    return id.indexOf("Shield") !== -1 || id.indexOf("Aegis") !== -1 || id.indexOf("Buckler") !== -1 || id.indexOf("Bulwark") !== -1;
}

function _isArtifactId(id) {
    if (!id || typeof id !== "string") return false;
    if (typeof isArtifactItem === "function") return isArtifactItem(id);
    if (_getArtifactDef(id)) return true;
    if (id.indexOf("Ring of Slimes") === 0) return false;
    return id.indexOf("Mana Shield") !== -1 || id.indexOf("Fang") !== -1 ||
           id.indexOf("Core") !== -1 || id.indexOf("Totem") !== -1 ||
           id.indexOf("Amulet") !== -1 || id.indexOf("Charm") !== -1 ||
           id.indexOf("Pendant") !== -1 || id.indexOf("Ring") !== -1;
}

function _inferTierColors(itemId) {
    var s = String(itemId || "").toLowerCase();
    if (s.indexOf("magma") !== -1 || s.indexOf("volcan") !== -1 || s.indexOf("ember") !== -1 || s.indexOf("inferno") !== -1) {
        return { main: [242, 86, 28], accent: [255, 206, 82], handle: [72, 42, 38] };
    }
    if (s.indexOf("mythril") !== -1 || s.indexOf("emerald") !== -1 || s.indexOf("elf") !== -1 || s.indexOf("nature") !== -1) {
        return { main: [52, 214, 152], accent: [175, 255, 224], handle: [58, 92, 68] };
    }
    if (s.indexOf("frost") !== -1 || s.indexOf("ice") !== -1 || s.indexOf("glac") !== -1) {
        return { main: [94, 198, 248], accent: [206, 242, 255], handle: [68, 96, 126] };
    }
    if (s.indexOf("diamond") !== -1 || s.indexOf("crystal") !== -1 || s.indexOf("arcane") !== -1 || s.indexOf("mana") !== -1) {
        return { main: [66, 178, 252], accent: [188, 240, 255], handle: [94, 68, 128] };
    }
    if (s.indexOf("storm") !== -1 || s.indexOf("lightning") !== -1 || s.indexOf("thunder") !== -1) {
        return { main: [248, 222, 64], accent: [255, 252, 185], handle: [62, 74, 108] };
    }
    if (s.indexOf("vampir") !== -1 || s.indexOf("blood") !== -1 || s.indexOf("crimson") !== -1 || s.indexOf("dragon") !== -1) {
        return { main: [222, 46, 68], accent: [255, 162, 175], handle: [74, 38, 42] };
    }
    if (s.indexOf("gold") !== -1 || s.indexOf("solar") !== -1 || s.indexOf("sun") !== -1) {
        return { main: [232, 192, 36], accent: [255, 238, 140], handle: [118, 76, 36] };
    }
    if (s.indexOf("steel") !== -1) {
        return { main: [150, 166, 184], accent: [215, 226, 238], handle: [84, 56, 32] };
    }
    if (s.indexOf("iron") !== -1) {
        return { main: [192, 198, 206], accent: [235, 240, 246], handle: [108, 72, 38] };
    }
    if (s.indexOf("copper") !== -1 || s.indexOf("bronze") !== -1) {
        return { main: [214, 118, 52], accent: [248, 184, 118], handle: [106, 68, 34] };
    }
    if (s.indexOf("oak") !== -1 || s.indexOf("hunter") !== -1 || s.indexOf("wood") !== -1) {
        return { main: [154, 102, 50], accent: [204, 152, 92], handle: [106, 68, 34] };
    }
    if (s.indexOf("apprentice") !== -1) {
        return { main: [82, 168, 250], accent: [195, 236, 255], handle: [132, 86, 44] };
    }
    return { main: [170, 178, 192], accent: [230, 236, 245], handle: [104, 68, 36] };
}

function _safeItemDesc(id, runeId) {
    if (!id) return "";
    if (typeof getItemDescription === "function") {
        var d = getItemDescription(id, runeId);
        if (d && d !== id) return d;
    }
    var wd = _getWandDef(id);
    if (wd) return "Wand • DMG " + (wd.dmg || wd.damage || 6) + (wd.manaCost ? (" • Mana " + wd.manaCost) : "");
    var bd = _getBowDef(id);
    if (bd) return "Bow • DMG " + (bd.dmg || bd.damage || 7) + " • Ranged";
    var sd = _getShieldDef(id);
    if (sd) return "Shield • DMG " + (sd.dmg || sd.bashDmg || 5) + (sd.blockDef ? (" • +" + sd.blockDef + " DEF") : "");
    var ad = _getArtifactDef(id);
    if (ad) return ad.statLine || ad.desc || "Equip in Artifact / Ring slot.";
    return id;
}

// ---------------------------------------------------------
// 1. POLISHED CRISP 1.0 GEOMETRIC ITEM ICONS
// ---------------------------------------------------------

function drawItemIcon(ix, iy, size, itemId, runeId) {
    if (!itemId || typeof ctx === "undefined" || !ctx) return;
    var cx = ix + size / 2;
    var cy = iy + size / 2;
    var c = ctx;

    // Helper: crisp glowing rune gem badge in top-right corner of enchanted gear
    function drawRuneBadge() {
        if (runeId && typeof RUNE_DEFS !== "undefined" && RUNE_DEFS[runeId]) {
            var bc = RUNE_DEFS[runeId].color;
            var bx = ix + size - Math.max(5.5, size * 0.14);
            var by = iy + Math.max(5.5, size * 0.14);
            var br = Math.max(4.2, size * 0.11);
            c.save();
            c.beginPath();
            c.moveTo(bx, by - br - 1.5);
            c.lineTo(bx + br + 1.5, by);
            c.lineTo(bx, by + br + 1.5);
            c.lineTo(bx - br - 1.5, by);
            c.closePath();
            c.fillStyle = "rgb(0,0,0)";
            c.fill();
            c.beginPath();
            c.moveTo(bx, by - br);
            c.lineTo(bx + br, by);
            c.lineTo(bx, by + br);
            c.lineTo(bx - br, by);
            c.closePath();
            c.fillStyle = "rgb(" + bc[0] + "," + bc[1] + "," + bc[2] + ")";
            c.fill();
            c.fillStyle = "rgba(255,255,255,0.85)";
            c.fillRect(bx - 1, by - br * 0.45, 2, 2);
            c.restore();
        }
    }

    // Helper: crisp black-outlined filled polygon
    function fillPoly(pts, rgb, borderW) {
        c.beginPath();
        c.moveTo(pts[0][0], pts[0][1]);
        for (var i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
        c.closePath();
        c.fillStyle = "rgb(" + rgb[0] + "," + rgb[1] + "," + rgb[2] + ")";
        c.fill();
        if (borderW && borderW > 0) {
            c.lineWidth = borderW;
            c.lineJoin = "round";
            c.strokeStyle = "rgb(0,0,0)";
            c.stroke();
        }
    }

    // ---------------------------------------------------------
    // A. ENCHANT RUNES (Glowing faceted rune stone)
    // ---------------------------------------------------------
    if (typeof RUNE_DEFS !== "undefined" && RUNE_DEFS[itemId]) {
        var rc = RUNE_DEFS[itemId].color;
        var rLight = _shadeRgb(rc, 68);
        var rDark = _shadeRgb(rc, -42);
        var rOut = size * 0.42;
        var rIn = size * 0.24;

        c.save();
        // Outer stone tablet diamond
        fillPoly([
            [cx, cy - rOut], [cx + rOut * 0.88, cy],
            [cx, cy + rOut], [cx - rOut * 0.88, cy]
        ], [56, 52, 72], Math.max(2, size * 0.055));
        // Top-left stone bevel highlight
        fillPoly([
            [cx, cy - rOut + 2], [cx, cy], [cx - rOut * 0.88 + 2, cy]
        ], [82, 76, 104], 0);
        // Glowing inner crystal diamond
        fillPoly([
            [cx, cy - rIn], [cx + rIn * 0.86, cy],
            [cx, cy + rIn], [cx - rIn * 0.86, cy]
        ], rc, Math.max(1.5, size * 0.04));
        // Faceted crystal highlight + shade
        fillPoly([
            [cx, cy - rIn + 1], [cx, cy], [cx - rIn * 0.78, cy]
        ], rLight, 0);
        fillPoly([
            [cx, cy + rIn - 1], [cx + rIn * 0.78, cy], [cx, cy]
        ], rDark, 0);
        // Specular glint
        c.fillStyle = "rgba(255,255,255,0.92)";
        c.fillRect(cx - size * 0.08, cy - size * 0.14, size * 0.07, size * 0.07);
        c.restore();
        return;
    }

    // ---------------------------------------------------------
    // B. CONSUMABLES (Bandages & Highlighted Glass Flasks)
    // ---------------------------------------------------------
    if (typeof CONSUMABLE_ITEMS !== "undefined" && CONSUMABLE_ITEMS[itemId]) {
        var cDef = CONSUMABLE_ITEMS[itemId];
        c.save();
        if (cDef.kind === "bandage") {
            var bw = size * 0.72;
            var bh = size * 0.48;
            var bx = cx - bw / 2;
            var by = cy - bh / 2;
            c.fillStyle = "rgb(0,0,0)";
            c.fillRect(bx - 2, by - 2, bw + 4, bh + 4);
            c.fillStyle = "rgb(" + cDef.color[0] + "," + cDef.color[1] + "," + cDef.color[2] + ")";
            c.fillRect(bx, by, bw, bh);
            // Bottom linen fold shading
            c.fillStyle = "rgb(198, 200, 210)";
            c.fillRect(bx, by + bh * 0.72, bw, bh * 0.28);
            // Side wrap seam lines
            c.fillStyle = "rgba(0,0,0,0.22)";
            c.fillRect(bx + bw * 0.18, by, 2, bh);
            c.fillRect(bx + bw * 0.82 - 2, by, 2, bh);
            // Crisp outlined medical cross
            var crW = size * 0.10;
            var crL = size * 0.28;
            c.fillStyle = "rgb(0,0,0)";
            c.fillRect(cx - crL / 2 - 1.5, cy - crW / 2 - 1.5, crL + 3, crW + 3);
            c.fillRect(cx - crW / 2 - 1.5, cy - crL / 2 - 1.5, crW + 3, crL + 3);
            c.fillStyle = "rgb(" + cDef.accent[0] + "," + cDef.accent[1] + "," + cDef.accent[2] + ")";
            c.fillRect(cx - crL / 2, cy - crW / 2, crL, crW);
            c.fillRect(cx - crW / 2, cy - crL / 2, crW, crL);
        } else {
            // Highlighted geometric glass potion flask with cork & liquid meniscus
            var bR = size * 0.30;
            var bulbY = cy + size * 0.13;
            var neckW = size * 0.22;
            var neckH = size * 0.18;
            var neckY = bulbY - bR - neckH * 0.55;
            var liqDark = _shadeRgb(cDef.color, -35);

            // Cork stopper
            c.fillStyle = "rgb(0,0,0)";
            c.fillRect(cx - neckW * 0.42 - 2, neckY - size * 0.10 - 2, neckW * 0.84 + 4, size * 0.13 + 4);
            c.fillStyle = "rgb(164, 108, 56)";
            c.fillRect(cx - neckW * 0.42, neckY - size * 0.10, neckW * 0.84, size * 0.12);
            c.fillStyle = "rgb(198, 144, 86)";
            c.fillRect(cx - neckW * 0.42, neckY - size * 0.10, neckW * 0.84, size * 0.04);

            // Flask neck & rim outline
            c.fillStyle = "rgb(0,0,0)";
            c.fillRect(cx - neckW / 2 - 2.5, neckY - 2, neckW + 5, neckH + 4);
            c.fillRect(cx - neckW * 0.65 - 2, neckY - 2, neckW * 1.3 + 4, size * 0.08 + 4);

            // Outer black bulb outline
            c.beginPath();
            c.arc(cx, bulbY, bR + 2.5, 0, Math.PI * 2);
            c.fillStyle = "rgb(0,0,0)";
            c.fill();

            // Glass neck fill
            c.fillStyle = "rgb(192, 214, 228)";
            c.fillRect(cx - neckW / 2, neckY, neckW, neckH);
            c.fillStyle = "rgb(225, 240, 250)";
            c.fillRect(cx - neckW * 0.65, neckY, neckW * 1.3, size * 0.07);

            // Empty dark glass interior
            c.beginPath();
            c.arc(cx, bulbY, bR, 0, Math.PI * 2);
            c.fillStyle = "rgb(48, 56, 68)";
            c.fill();

            // Liquid clipped inside bulb
            c.save();
            c.beginPath();
            c.arc(cx, bulbY, bR - 1, 0, Math.PI * 2);
            c.clip();
            var liqTop = bulbY - bR * 0.28;
            c.fillStyle = "rgb(" + cDef.color[0] + "," + cDef.color[1] + "," + cDef.color[2] + ")";
            c.fillRect(cx - bR, liqTop, bR * 2, bR * 1.4);
            // Deeper bottom liquid shade
            c.fillStyle = "rgb(" + liqDark[0] + "," + liqDark[1] + "," + liqDark[2] + ")";
            c.fillRect(cx - bR, bulbY + bR * 0.36, bR * 2, bR * 0.7);
            // Liquid meniscus highlight band
            c.beginPath();
            c.ellipse(cx, liqTop, bR * 0.85, size * 0.065, 0, 0, Math.PI * 2);
            c.fillStyle = "rgb(" + cDef.accent[0] + "," + cDef.accent[1] + "," + cDef.accent[2] + ")";
            c.fill();
            c.restore();

            // Crisp glossy glass highlight crescent
            c.beginPath();
            c.arc(cx, bulbY, bR * 0.72, Math.PI * 1.08, Math.PI * 1.42);
            c.lineWidth = Math.max(2, size * 0.06);
            c.lineCap = "round";
            c.strokeStyle = "rgba(255,255,255,0.82)";
            c.stroke();
        }
        c.restore();
        return;
    }

    // ---------------------------------------------------------
    // C. RESOURCES (Timber Log, Faceted Boulder, Sparkling Ore)
    // ---------------------------------------------------------
    if (typeof RESOURCE_ITEMS !== "undefined" && RESOURCE_ITEMS[itemId]) {
        var resCol = RESOURCE_ITEMS[itemId].color;
        c.save();
        if (itemId === "Wood") {
            // Clean timber log with cut end-grain face
            var lw = size * 0.68;
            var lh = size * 0.42;
            var lx = cx - lw * 0.54;
            var ly = cy - lh / 2;
            var rx = size * 0.13;
            var ry = lh / 2;
            // Bark outline + body
            c.fillStyle = "rgb(0,0,0)";
            c.fillRect(lx - 2.5, ly - 2.5, lw + 5, lh + 5);
            c.beginPath();
            c.ellipse(lx, cy, rx + 2.5, ry + 2.5, 0, 0, Math.PI * 2);
            c.ellipse(lx + lw, cy, rx + 2.5, ry + 2.5, 0, 0, Math.PI * 2);
            c.fill();

            // Bark main fill + top/bottom stripes
            c.fillStyle = "rgb(" + resCol[0] + "," + resCol[1] + "," + resCol[2] + ")";
            c.fillRect(lx, ly, lw, lh);
            c.beginPath();
            c.ellipse(lx, cy, rx, ry, 0, 0, Math.PI * 2);
            c.fill();
            var barkLight = _shadeRgb(resCol, 28);
            var barkDark = _shadeRgb(resCol, -30);
            c.fillStyle = "rgb(" + barkLight[0] + "," + barkLight[1] + "," + barkLight[2] + ")";
            c.fillRect(lx, ly + 2, lw, lh * 0.26);
            c.fillStyle = "rgb(" + barkDark[0] + "," + barkDark[1] + "," + barkDark[2] + ")";
            c.fillRect(lx, ly + lh * 0.72, lw, lh * 0.28);

            // Cut end-grain oval on right side
            c.beginPath();
            c.ellipse(lx + lw, cy, rx, ry, 0, 0, Math.PI * 2);
            c.fillStyle = "rgb(218, 174, 114)";
            c.fill();
            c.lineWidth = 2;
            c.strokeStyle = "rgb(0,0,0)";
            c.stroke();
            c.beginPath();
            c.ellipse(lx + lw, cy, rx * 0.48, ry * 0.48, 0, 0, Math.PI * 2);
            c.lineWidth = 1.5;
            c.strokeStyle = "rgb(142, 92, 46)";
            c.stroke();
        } else if (itemId === "Stone") {
            // Faceted geometric stone boulder
            var pts = [
                [ix + size * 0.16, iy + size * 0.56],
                [ix + size * 0.28, iy + size * 0.22],
                [ix + size * 0.64, iy + size * 0.18],
                [ix + size * 0.86, iy + size * 0.46],
                [ix + size * 0.76, iy + size * 0.80],
                [ix + size * 0.30, iy + size * 0.82]
            ];
            fillPoly(pts, resCol, Math.max(2.2, size * 0.055));
            // Top-left bright stone facet
            fillPoly([pts[0], pts[1], pts[2], [cx + size * 0.02, cy + size * 0.02]], _shadeRgb(resCol, 34), 0);
            // Bottom-right shade facet
            fillPoly([[cx + size * 0.02, cy + size * 0.02], pts[3], pts[4], pts[5]], _shadeRgb(resCol, -34), 0);
            // Crisp outer border re-stroke
            c.beginPath();
            c.moveTo(pts[0][0], pts[0][1]);
            for (var si = 1; si < pts.length; si++) c.lineTo(pts[si][0], pts[si][1]);
            c.closePath();
            c.lineWidth = Math.max(2.2, size * 0.055);
            c.strokeStyle = "rgb(0,0,0)";
            c.stroke();
        } else {
            // Sparkling Ore Chunk (dark host rock + 3 vivid ore nuggets + glint)
            var rockPts = [
                [ix + size * 0.14, iy + size * 0.58],
                [ix + size * 0.28, iy + size * 0.20],
                [ix + size * 0.68, iy + size * 0.16],
                [ix + size * 0.86, iy + size * 0.50],
                [ix + size * 0.72, iy + size * 0.84],
                [ix + size * 0.28, iy + size * 0.82]
            ];
            fillPoly(rockPts, [84, 86, 96], Math.max(2.2, size * 0.055));
            fillPoly([rockPts[0], rockPts[1], rockPts[2], [cx, cy]], [106, 108, 120], 0);
            // 3 crisp sparkling ore crystals
            var nuggets = [
                { x: ix + size * 0.38, y: iy + size * 0.42, r: size * 0.15 },
                { x: ix + size * 0.64, y: iy + size * 0.46, r: size * 0.13 },
                { x: ix + size * 0.48, y: iy + size * 0.68, r: size * 0.12 }
            ];
            var oreBright = _shadeRgb(resCol, 60);
            for (var ni = 0; ni < nuggets.length; ni++) {
                var ng = nuggets[ni];
                fillPoly([
                    [ng.x, ng.y - ng.r], [ng.x + ng.r * 0.9, ng.y],
                    [ng.x, ng.y + ng.r], [ng.x - ng.r * 0.9, ng.y]
                ], resCol, 1.5);
                fillPoly([
                    [ng.x, ng.y - ng.r * 0.8], [ng.x, ng.y], [ng.x - ng.r * 0.75, ng.y]
                ], oreBright, 0);
            }
            // Crisp sparkle glint on main crystal
            c.fillStyle = "rgba(255,255,255,0.92)";
            c.fillRect(ix + size * 0.34, iy + size * 0.33, size * 0.08, size * 0.08);
        }
        c.restore();
        return;
    }

    // ---------------------------------------------------------
    // D. SWORDS (Shaded two-tone blade, crossguard, pommel & bevel)
    // ---------------------------------------------------------
    if (typeof SWORD_STATS !== "undefined" && SWORD_STATS[itemId]) {
        var sw = SWORD_STATS[itemId];
        var bc = sw.bladeCol || [155, 160, 170];
        var hc = sw.handleCol || [104, 68, 36];
        var bLight = _shadeRgb(bc, 52);
        var bDark = _shadeRgb(bc, -34);
        var guardCol = itemId === "Dagmor" ? [232, 194, 34] : _shadeRgb(hc, 28);

        c.save();
        c.translate(cx, cy);
        c.rotate(-Math.PI / 4); // Point straight up-right cleanly!

        var bHalfW = Math.max(3.6, size * (sw.width >= 16 ? 0.125 : 0.095));
        var bladeStart = -size * 0.08;
        var bladeTip = size * 0.48;
        var bladeShoulder = size * 0.32;

        // Blade full outline + two-tone bevel split
        var bladePoly = [
            [bladeStart, -bHalfW],
            [bladeShoulder, -bHalfW * 0.92],
            [bladeTip, 0],
            [bladeShoulder, bHalfW * 0.92],
            [bladeStart, bHalfW]
        ];
        fillPoly(bladePoly, bc, Math.max(2.2, size * 0.055));
        // Upper gleaming bevel edge
        fillPoly([
            [bladeStart + 1, -bHalfW + 1],
            [bladeShoulder, -bHalfW * 0.85],
            [bladeTip - 2, 0],
            [bladeStart + 1, 0]
        ], bLight, 0);
        // Lower shaded bevel edge
        fillPoly([
            [bladeStart + 1, 0],
            [bladeTip - 2, 0],
            [bladeShoulder, bHalfW * 0.85],
            [bladeStart + 1, bHalfW - 1]
        ], bDark, 0);
        // Re-stroke crisp black outline
        c.beginPath();
        c.moveTo(bladePoly[0][0], bladePoly[0][1]);
        for (var sp = 1; sp < bladePoly.length; sp++) c.lineTo(bladePoly[sp][0], bladePoly[sp][1]);
        c.closePath();
        c.lineWidth = Math.max(2.0, size * 0.052);
        c.lineJoin = "round";
        c.strokeStyle = "rgb(0,0,0)";
        c.stroke();

        // Grip handle
        var gW = Math.max(3.2, size * 0.085);
        var gStart = -size * 0.36;
        var gEnd = bladeStart;
        c.fillStyle = "rgb(0,0,0)";
        c.fillRect(gStart - 1.5, -gW / 2 - 1.8, (gEnd - gStart) + 3, gW + 3.6);
        c.fillStyle = "rgb(" + hc[0] + "," + hc[1] + "," + hc[2] + ")";
        c.fillRect(gStart, -gW / 2, gEnd - gStart, gW);

        // Crossguard
        var cgH = size * 0.34;
        var cgW = Math.max(4, size * 0.09);
        c.fillStyle = "rgb(0,0,0)";
        c.fillRect(bladeStart - cgW / 2 - 1.8, -cgH / 2 - 1.8, cgW + 3.6, cgH + 3.6);
        c.fillStyle = "rgb(" + guardCol[0] + "," + guardCol[1] + "," + guardCol[2] + ")";
        c.fillRect(bladeStart - cgW / 2, -cgH / 2, cgW, cgH);
        var cgLight = _shadeRgb(guardCol, 42);
        c.fillStyle = "rgb(" + cgLight[0] + "," + cgLight[1] + "," + cgLight[2] + ")";
        c.fillRect(bladeStart - cgW / 2, -cgH / 2, cgW * 0.45, cgH);

        // Pommel orb
        var pomR = Math.max(3.4, size * 0.085);
        c.beginPath();
        c.arc(gStart - pomR * 0.4, 0, pomR + 1.8, 0, Math.PI * 2);
        c.fillStyle = "rgb(0,0,0)";
        c.fill();
        c.beginPath();
        c.arc(gStart - pomR * 0.4, 0, pomR, 0, Math.PI * 2);
        c.fillStyle = "rgb(" + guardCol[0] + "," + guardCol[1] + "," + guardCol[2] + ")";
        c.fill();

        c.restore();
        drawRuneBadge();
        return;
    }

    // ---------------------------------------------------------
    // E. WANDS (Ornate shaft + glowing crystal orb tip)
    // ---------------------------------------------------------
    if (_isWandId(itemId)) {
        var wd = _getWandDef(itemId);
        var inferW = _inferTierColors(itemId);
        var orbCol = (wd && (wd.orbCol || wd.gemCol || wd.color || wd.bladeCol)) || inferW.main;
        var shaftCol = (wd && (wd.shaftCol || wd.handleCol)) || inferW.handle;
        var orbLight = _shadeRgb(orbCol, 72);

        c.save();
        c.translate(cx, cy);
        c.rotate(-Math.PI / 4);

        // Shaft
        var shW = Math.max(3.5, size * 0.085);
        var shStart = -size * 0.40;
        var shEnd = size * 0.16;
        c.fillStyle = "rgb(0,0,0)";
        c.fillRect(shStart - 2, -shW / 2 - 2, (shEnd - shStart) + 4, shW + 4);
        c.fillStyle = "rgb(" + shaftCol[0] + "," + shaftCol[1] + "," + shaftCol[2] + ")";
        c.fillRect(shStart, -shW / 2, shEnd - shStart, shW);
        var shHi = _shadeRgb(shaftCol, 36);
        c.fillStyle = "rgb(" + shHi[0] + "," + shHi[1] + "," + shHi[2] + ")";
        c.fillRect(shStart, -shW / 2, shEnd - shStart, shW * 0.4);

        // Ornate golden collar rings holding crystal
        c.fillStyle = "rgb(0,0,0)";
        c.fillRect(shEnd - 5, -shW * 0.95 - 1.5, 9, shW * 1.9 + 3);
        c.fillStyle = "rgb(232, 192, 56)";
        c.fillRect(shEnd - 3.5, -shW * 0.95, 6, shW * 1.9);

        // Soft glowing aura around crystal orb
        var orbX = size * 0.27;
        var orbR = Math.max(5.5, size * 0.165);
        c.beginPath();
        c.arc(orbX, 0, orbR * 1.45, 0, Math.PI * 2);
        c.fillStyle = "rgba(" + orbCol[0] + "," + orbCol[1] + "," + orbCol[2] + ",0.30)";
        c.fill();

        // Outlined glowing crystal orb
        c.beginPath();
        c.arc(orbX, 0, orbR + 2.2, 0, Math.PI * 2);
        c.fillStyle = "rgb(0,0,0)";
        c.fill();
        c.beginPath();
        c.arc(orbX, 0, orbR, 0, Math.PI * 2);
        c.fillStyle = "rgb(" + orbCol[0] + "," + orbCol[1] + "," + orbCol[2] + ")";
        c.fill();
        // Inner crystalline sheen + glint
        c.beginPath();
        c.arc(orbX - orbR * 0.24, -orbR * 0.24, orbR * 0.48, 0, Math.PI * 2);
        c.fillStyle = "rgb(" + orbLight[0] + "," + orbLight[1] + "," + orbLight[2] + ")";
        c.fill();
        c.beginPath();
        c.arc(orbX - orbR * 0.34, -orbR * 0.34, orbR * 0.20, 0, Math.PI * 2);
        c.fillStyle = "rgba(255,255,255,0.95)";
        c.fill();

        c.restore();
        drawRuneBadge();
        return;
    }

    // ---------------------------------------------------------
    // F. BOWS (Curved stave + taut string + fletched arrow)
    // ---------------------------------------------------------
    if (_isBowId(itemId)) {
        var bd = _getBowDef(itemId);
        var inferB = _inferTierColors(itemId);
        var bowCol = (bd && (bd.bowCol || bd.staveCol || bd.color || bd.handleCol)) || inferB.main;
        var arrowTipCol = (bd && (bd.arrowCol || bd.tipCol || bd.accent)) || inferB.accent;
        var bowHi = _shadeRgb(bowCol, 42);

        c.save();
        c.translate(cx, cy);
        c.rotate(-Math.PI / 4);

        var arcR = size * 0.36;
        var arcSpan = 1.24;
        var arcCx = -size * 0.08;
        var topX = arcCx + Math.cos(-arcSpan) * arcR;
        var topY = Math.sin(-arcSpan) * arcR;
        var botX = arcCx + Math.cos(arcSpan) * arcR;
        var botY = Math.sin(arcSpan) * arcR;

        // Taut bowstring
        c.beginPath();
        c.moveTo(topX, topY);
        c.lineTo(botX, botY);
        c.lineWidth = Math.max(1.8, size * 0.042);
        c.strokeStyle = "rgb(236, 232, 220)";
        c.stroke();

        // Curved bow stave with crisp black border + highlight
        c.beginPath();
        c.arc(arcCx, 0, arcR, -arcSpan, arcSpan);
        c.lineCap = "round";
        c.lineWidth = Math.max(5.5, size * 0.14);
        c.strokeStyle = "rgb(0,0,0)";
        c.stroke();
        c.lineWidth = Math.max(3.2, size * 0.082);
        c.strokeStyle = "rgb(" + bowCol[0] + "," + bowCol[1] + "," + bowCol[2] + ")";
        c.stroke();
        c.beginPath();
        c.arc(arcCx + 0.8, 0, arcR, -arcSpan * 0.85, arcSpan * 0.85);
        c.lineWidth = Math.max(1.4, size * 0.032);
        c.strokeStyle = "rgb(" + bowHi[0] + "," + bowHi[1] + "," + bowHi[2] + ")";
        c.stroke();

        // Nocked fletched arrow
        var aStart = -size * 0.34;
        var aEnd = size * 0.42;
        c.beginPath();
        c.moveTo(aStart, 0);
        c.lineTo(aEnd - size * 0.10, 0);
        c.lineWidth = Math.max(3.8, size * 0.085);
        c.strokeStyle = "rgb(0,0,0)";
        c.stroke();
        c.lineWidth = Math.max(1.8, size * 0.042);
        c.strokeStyle = "rgb(206, 168, 114)";
        c.stroke();

        // Arrowhead triangle
        fillPoly([
            [aEnd, 0],
            [aEnd - size * 0.14, -size * 0.09],
            [aEnd - size * 0.11, 0],
            [aEnd - size * 0.14, size * 0.09]
        ], arrowTipCol, 1.5);

        // Tail fletching feathers
        fillPoly([
            [aStart, 0], [aStart + size * 0.10, -size * 0.08], [aStart + size * 0.14, 0], [aStart + size * 0.10, size * 0.08]
        ], [230, 72, 68], 1.2);

        c.restore();
        drawRuneBadge();
        return;
    }

    // ---------------------------------------------------------
    // G. SHIELDS (Crest kite/tower shield with rim & emblem)
    // ---------------------------------------------------------
    if (_isShieldId(itemId)) {
        var sd = _getShieldDef(itemId);
        var inferS = _inferTierColors(itemId);
        var bodyCol = (sd && (sd.color || sd.shieldCol || sd.bodyCol)) || inferS.main;
        var rimCol = (sd && (sd.trimCol || sd.rimCol || sd.accent)) || inferS.accent;
        var bodyLight = _shadeRgb(bodyCol, 28);
        var bodyDark = _shadeRgb(bodyCol, -28);

        c.save();
        var shW = size * 0.66;
        var topY = iy + size * 0.14;
        var midY = iy + size * 0.50;
        var botY = iy + size * 0.88;

        var outerPts = [
            [cx, topY - size * 0.03],
            [cx + shW / 2, topY + size * 0.05],
            [cx + shW * 0.44, midY],
            [cx, botY],
            [cx - shW * 0.44, midY],
            [cx - shW / 2, topY + size * 0.05]
        ];
        // Outer metallic rim + black border
        fillPoly(outerPts, rimCol, Math.max(2.4, size * 0.06));

        // Inner shield face (two-tone left-light / right-shade)
        var inS = 0.78;
        function shrinkPt(p) { return [cx + (p[0] - cx) * inS, cy + (p[1] - cy) * inS]; }
        var innerPts = outerPts.map(shrinkPt);
        fillPoly([innerPts[0], innerPts[3], innerPts[4], innerPts[5]], bodyLight, 0);
        fillPoly([innerPts[0], innerPts[1], innerPts[2], innerPts[3]], bodyDark, 0);
        // Inner border line
        c.beginPath();
        c.moveTo(innerPts[0][0], innerPts[0][1]);
        for (var ii = 1; ii < innerPts.length; ii++) c.lineTo(innerPts[ii][0], innerPts[ii][1]);
        c.closePath();
        c.lineWidth = 1.4;
        c.strokeStyle = "rgba(0,0,0,0.65)";
        c.stroke();

        // Crisp center crest diamond boss
        var emR = size * 0.125;
        fillPoly([
            [cx, cy - emR], [cx + emR * 0.85, cy],
            [cx, cy + emR], [cx - emR * 0.85, cy]
        ], rimCol, 1.5);
        c.restore();
        drawRuneBadge();
        return;
    }

    // ---------------------------------------------------------
    // H. PICKAXE & AXE TOOLS (Two-tone beveled head + shaft)
    // ---------------------------------------------------------
    if (typeof TOOL_STATS !== "undefined" && TOOL_STATS[itemId]) {
        var tl = TOOL_STATS[itemId];
        var hc2 = tl.handleCol || [104, 68, 34];
        var hdCol = tl.headCol || [165, 172, 182];
        var hdLight = _shadeRgb(hdCol, 46);

        c.save();
        c.translate(cx, cy);
        c.rotate(-Math.PI / 4);

        // Wooden handle shaft
        var tW = Math.max(3.5, size * 0.088);
        var tStart = -size * 0.40;
        var tEnd = size * 0.32;
        c.fillStyle = "rgb(0,0,0)";
        c.fillRect(tStart - 2, -tW / 2 - 2, (tEnd - tStart) + 4, tW + 4);
        c.fillStyle = "rgb(" + hc2[0] + "," + hc2[1] + "," + hc2[2] + ")";
        c.fillRect(tStart, -tW / 2, tEnd - tStart, tW);

        if (tl.kind === "pickaxe") {
            // Curved twin-point pickaxe head
            var px0 = size * 0.20;
            var pickPts = [
                [px0 - size * 0.12, -size * 0.38],
                [px0 + size * 0.06, -size * 0.22],
                [px0 + size * 0.12, 0],
                [px0 + size * 0.06, size * 0.22],
                [px0 - size * 0.12, size * 0.38],
                [px0 - size * 0.03, size * 0.14],
                [px0 - size * 0.02, 0],
                [px0 - size * 0.03, -size * 0.14]
            ];
            fillPoly(pickPts, hdCol, Math.max(2.0, size * 0.052));
            // Gleaming leading edge strip
            fillPoly([pickPts[0], pickPts[1], pickPts[2], pickPts[3], pickPts[4], [px0 + size * 0.04, 0]], hdLight, 0);
        } else {
            // Sweeping bearded axe blade head
            var ax0 = size * 0.16;
            var axePts = [
                [ax0 - size * 0.08, -size * 0.08],
                [ax0 + size * 0.12, -size * 0.08],
                [ax0 + size * 0.18, size * 0.16],
                [ax0 + size * 0.04, size * 0.34],
                [ax0 - size * 0.14, size * 0.26],
                [ax0 - size * 0.08, size * 0.08]
            ];
            fillPoly(axePts, hdCol, Math.max(2.0, size * 0.052));
            // Sharp gleaming cutting edge bevel
            fillPoly([axePts[2], axePts[3], axePts[4], [ax0 - size * 0.02, size * 0.20]], hdLight, 0);
        }
        c.restore();
        drawRuneBadge();
        return;
    }

    // ---------------------------------------------------------
    // I. ARMOR PIECES (Distinct Helm, Cuirass, Greaves silhouettes)
    // ---------------------------------------------------------
    if (typeof ARMOR_STATS !== "undefined" && ARMOR_STATS[itemId]) {
        var ar = ARMOR_STATS[itemId];
        var ac = ar.color || [180, 185, 195];
        var aLight = _shadeRgb(ac, 44);
        var aDark = _shadeRgb(ac, -34);
        var bw2 = Math.max(2.2, size * 0.055);

        c.save();
        if (ar.slot === "helmet") {
            // Knight domed helm with cheek guards & crisp T-visor
            var hPts = [
                [cx - size * 0.32, cy + size * 0.30],
                [cx - size * 0.34, cy - size * 0.06],
                [cx - size * 0.22, cy - size * 0.32],
                [cx, cy - size * 0.38],
                [cx + size * 0.22, cy - size * 0.32],
                [cx + size * 0.34, cy - size * 0.06],
                [cx + size * 0.32, cy + size * 0.30],
                [cx + size * 0.12, cy + size * 0.30],
                [cx + size * 0.10, cy + size * 0.06],
                [cx - size * 0.10, cy + size * 0.06],
                [cx - size * 0.12, cy + size * 0.30]
            ];
            fillPoly(hPts, ac, bw2);
            // Left-half highlight sheen
            fillPoly([hPts[1], hPts[2], hPts[3], [cx, cy - size * 0.04]], aLight, 0);
            // Dark recessed T-visor slit
            c.fillStyle = "rgb(18, 20, 26)";
            c.fillRect(cx - size * 0.22, cy - size * 0.05, size * 0.44, size * 0.11);
            c.fillRect(cx - size * 0.06, cy - size * 0.05, size * 0.12, size * 0.28);
            // Re-stroke outline
            c.beginPath();
            c.moveTo(hPts[0][0], hPts[0][1]);
            for (var hi = 1; hi < hPts.length; hi++) c.lineTo(hPts[hi][0], hPts[hi][1]);
            c.closePath();
            c.lineWidth = bw2;
            c.lineJoin = "round";
            c.strokeStyle = "rgb(0,0,0)";
            c.stroke();
        } else if (ar.slot === "chestplate") {
            // Sculpted cuirass with flared pauldrons & waist taper
            var cPts = [
                [cx - size * 0.14, cy - size * 0.34],
                [cx - size * 0.40, cy - size * 0.26],
                [cx - size * 0.38, cy - size * 0.02],
                [cx - size * 0.24, cy - size * 0.04],
                [cx - size * 0.22, cy + size * 0.34],
                [cx, cy + size * 0.40],
                [cx + size * 0.22, cy + size * 0.34],
                [cx + size * 0.24, cy - size * 0.04],
                [cx + size * 0.38, cy - size * 0.02],
                [cx + size * 0.40, cy - size * 0.26],
                [cx + size * 0.14, cy - size * 0.34],
                [cx, cy - size * 0.20]
            ];
            fillPoly(cPts, ac, bw2);
            // Left highlight / right shade split
            fillPoly([cPts[0], cPts[1], cPts[2], cPts[3], cPts[4], cPts[5], cPts[11]], aLight, 0);
            fillPoly([cPts[11], cPts[10], cPts[9], cPts[8], cPts[7], cPts[6], cPts[5]], aDark, 0);
            // Center plate ridge line
            c.beginPath();
            c.moveTo(cx, cy - size * 0.20);
            c.lineTo(cx, cy + size * 0.36);
            c.lineWidth = 1.5;
            c.strokeStyle = "rgba(0,0,0,0.45)";
            c.stroke();
            // Outer border
            c.beginPath();
            c.moveTo(cPts[0][0], cPts[0][1]);
            for (var ci = 1; ci < cPts.length; ci++) c.lineTo(cPts[ci][0], cPts[ci][1]);
            c.closePath();
            c.lineWidth = bw2;
            c.lineJoin = "round";
            c.strokeStyle = "rgb(0,0,0)";
            c.stroke();
        } else {
            // Plated greaves with waist belt & knee guards
            var lPts = [
                [cx - size * 0.28, cy - size * 0.34],
                [cx + size * 0.28, cy - size * 0.34],
                [cx + size * 0.26, cy + size * 0.38],
                [cx + size * 0.06, cy + size * 0.38],
                [cx + size * 0.04, cy - size * 0.06],
                [cx - size * 0.04, cy - size * 0.06],
                [cx - size * 0.06, cy + size * 0.38],
                [cx - size * 0.26, cy + size * 0.38]
            ];
            fillPoly(lPts, ac, bw2);
            // Waist belt band + buckle
            c.fillStyle = "rgb(" + aDark[0] + "," + aDark[1] + "," + aDark[2] + ")";
            c.fillRect(cx - size * 0.26, cy - size * 0.33, size * 0.52, size * 0.14);
            c.fillStyle = "rgb(235, 198, 66)";
            c.fillRect(cx - size * 0.07, cy - size * 0.31, size * 0.14, size * 0.10);
            // Shin highlight bars
            c.fillStyle = "rgb(" + aLight[0] + "," + aLight[1] + "," + aLight[2] + ")";
            c.fillRect(cx - size * 0.21, cy - size * 0.08, size * 0.08, size * 0.40);
            c.fillRect(cx + size * 0.09, cy - size * 0.08, size * 0.08, size * 0.40);
            // Outer border
            c.beginPath();
            c.moveTo(lPts[0][0], lPts[0][1]);
            for (var li = 1; li < lPts.length; li++) c.lineTo(lPts[li][0], lPts[li][1]);
            c.closePath();
            c.lineWidth = bw2;
            c.lineJoin = "round";
            c.strokeStyle = "rgb(0,0,0)";
            c.stroke();
        }
        c.restore();
        drawRuneBadge();
        return;
    }

    // ---------------------------------------------------------
    // J. ARTIFACTS & RINGS (Jeweled Ring / Fang / Storm Core / Totem)
    // ---------------------------------------------------------
    if (_isArtifactId(itemId) || (typeof isRingItem === "function" && isRingItem(itemId))) {
        var ad = _getArtifactDef(itemId);
        var inferA = _inferTierColors(itemId);
        var aCol = (ad && (ad.color || ad.gemCol)) || inferA.main;
        var aAcc = (ad && ad.accent) || inferA.accent;
        var low = String(itemId).toLowerCase();

        c.save();
        if (low.indexOf("fang") !== -1) {
            // Curved gleaming fang pendant
            c.beginPath();
            c.arc(cx, cy - size * 0.20, size * 0.16, Math.PI * 0.9, Math.PI * 2.1);
            c.lineWidth = 2.5;
            c.strokeStyle = "rgb(40, 36, 44)";
            c.stroke();
            var fPts = [
                [cx - size * 0.16, cy - size * 0.22],
                [cx + size * 0.14, cy - size * 0.24],
                [cx + size * 0.16, cy + size * 0.08],
                [cx + size * 0.04, cy + size * 0.38],
                [cx - size * 0.10, cy + size * 0.12]
            ];
            fillPoly(fPts, [242, 236, 224], 2.2);
            // Crimson or colored tip accent
            fillPoly([[cx + size * 0.12, cy + size * 0.14], [cx + size * 0.04, cy + size * 0.36], [cx - size * 0.06, cy + size * 0.16]], aCol, 0);
            // Gold collar wrap
            c.fillStyle = "rgb(0,0,0)";
            c.fillRect(cx - size * 0.18, cy - size * 0.25, size * 0.34, size * 0.11);
            c.fillStyle = "rgb(228, 186, 52)";
            c.fillRect(cx - size * 0.15, cy - size * 0.23, size * 0.28, size * 0.07);
        } else if (low.indexOf("core") !== -1 || low.indexOf("orb") !== -1) {
            // Glowing faceted Storm / Energy Core
            var cr = size * 0.32;
            c.beginPath();
            c.arc(cx, cy, cr * 1.32, 0, Math.PI * 2);
            c.fillStyle = "rgba(" + aCol[0] + "," + aCol[1] + "," + aCol[2] + ",0.28)";
            c.fill();
            // Octagonal energy shell
            var oct = [];
            for (var oi = 0; oi < 8; oi++) {
                var oa = (Math.PI * 2 * oi) / 8 + Math.PI / 8;
                oct.push([cx + Math.cos(oa) * cr, cy + Math.sin(oa) * cr]);
            }
            fillPoly(oct, aCol, 2.4);
            // Inner bright lightning / energy bolt
            fillPoly([
                [cx + size * 0.04, cy - size * 0.18],
                [cx - size * 0.10, cy + size * 0.02],
                [cx + size * 0.01, cy + size * 0.02],
                [cx - size * 0.05, cy + size * 0.20],
                [cx + size * 0.12, cy - size * 0.03],
                [cx, cy - size * 0.03]
            ], [255, 255, 240], 1.2);
        } else if (low.indexOf("cloak") !== -1) {
            // Draped Shadow Cloak silhouette with violet clasp
            var clPts = [
                [cx, cy - size * 0.36],
                [cx + size * 0.22, cy - size * 0.16],
                [cx + size * 0.36, cy + size * 0.36],
                [cx + size * 0.14, cy + size * 0.28],
                [cx, cy + size * 0.38],
                [cx - size * 0.14, cy + size * 0.28],
                [cx - size * 0.36, cy + size * 0.36],
                [cx - size * 0.22, cy - size * 0.16]
            ];
            fillPoly(clPts, aCol, 2.2);
            // Dark inner hood shadow
            fillPoly([[cx, cy - size * 0.26], [cx + size * 0.12, cy - size * 0.08], [cx - size * 0.12, cy - size * 0.08]], [24, 18, 38], 0);
            // Glowing clasp gem
            var clR = size * 0.09;
            fillPoly([[cx, cy - clR], [cx + clR, cy], [cx, cy + clR], [cx - clR, cy]], aAcc, 1.4);
        } else if (low.indexOf("emblem") !== -1) {
            // Miner's Emblem: golden hexagonal guild crest with sparkling ore gem
            var hex = [];
            var hr = size * 0.36;
            for (var hi2 = 0; hi2 < 6; hi2++) {
                var ha = (Math.PI * 2 * hi2) / 6 - Math.PI / 2;
                hex.push([cx + Math.cos(ha) * hr, cy + Math.sin(ha) * hr]);
            }
            fillPoly(hex, aCol, 2.2);
            // Inner crossed pick lines + bright gem
            c.beginPath();
            c.moveTo(cx - size * 0.17, cy + size * 0.17);
            c.lineTo(cx + size * 0.17, cy - size * 0.17);
            c.moveTo(cx - size * 0.17, cy - size * 0.17);
            c.lineTo(cx + size * 0.17, cy + size * 0.17);
            c.lineWidth = Math.max(2.2, size * 0.065);
            c.strokeStyle = "rgb(48, 44, 52)";
            c.stroke();
            var emG = size * 0.13;
            fillPoly([[cx, cy - emG], [cx + emG, cy], [cx, cy + emG], [cx - emG, cy]], [96, 212, 250], 1.5);
        } else if (low.indexOf("charm") !== -1 || low.indexOf("amulet") !== -1) {
            // Fiery Berserker Charm medallion on chain
            c.beginPath();
            c.arc(cx, cy - size * 0.24, size * 0.14, Math.PI, Math.PI * 2);
            c.lineWidth = 2.4;
            c.strokeStyle = "rgb(220, 182, 68)";
            c.stroke();
            var chR = size * 0.28;
            fillPoly([
                [cx, cy - chR + 4], [cx + chR, cy + 4],
                [cx + chR * 0.65, cy + chR + 4], [cx, cy + chR * 0.72 + 4],
                [cx - chR * 0.65, cy + chR + 4], [cx - chR, cy + 4]
            ], [228, 176, 48], 2.2);
            var cgR = size * 0.16;
            fillPoly([[cx, cy - cgR + 4], [cx + cgR * 0.85, cy + 4], [cx, cy + cgR + 4], [cx - cgR * 0.85, cy + 4]], aCol, 1.5);
        } else if (low.indexOf("totem") !== -1 || low.indexOf("relic") !== -1) {
            // Carved geometric winged Totem idol
            var tPts = [
                [cx - size * 0.22, cy - size * 0.36],
                [cx + size * 0.22, cy - size * 0.36],
                [cx + size * 0.24, cy - size * 0.14],
                [cx + size * 0.38, cy - size * 0.06],
                [cx + size * 0.32, cy + size * 0.10],
                [cx + size * 0.20, cy + size * 0.12],
                [cx + size * 0.22, cy + size * 0.38],
                [cx - size * 0.22, cy + size * 0.38],
                [cx - size * 0.20, cy + size * 0.12],
                [cx - size * 0.32, cy + size * 0.10],
                [cx - size * 0.38, cy - size * 0.06],
                [cx - size * 0.24, cy - size * 0.14]
            ];
            fillPoly(tPts, [224, 180, 56], 2.2);
            // Glowing totem eyes + chest gem
            c.fillStyle = "rgb(0,0,0)";
            c.fillRect(cx - size * 0.15, cy - size * 0.24, size * 0.10, size * 0.10);
            c.fillRect(cx + size * 0.05, cy - size * 0.24, size * 0.10, size * 0.10);
            c.fillStyle = "rgb(" + aCol[0] + "," + aCol[1] + "," + aCol[2] + ")";
            c.fillRect(cx - size * 0.13, cy - size * 0.22, size * 0.06, size * 0.06);
            c.fillRect(cx + size * 0.07, cy - size * 0.22, size * 0.06, size * 0.06);
            var gr = size * 0.11;
            fillPoly([[cx, cy - gr + 4], [cx + gr, cy + 4], [cx, cy + gr + 4], [cx - gr, cy + 4]], aCol, 1.4);
        } else {
            // Glowing Jeweled Ring (Mana Shield Ring, Ring of Slimes, etc.)
            var ringCol = low.indexOf("slime") !== -1 ? [46, 128, 245] : [232, 194, 58];
            var gemCol = low.indexOf("slime") !== -1 ? [86, 210, 255] : aCol;
            var rr = size * 0.27;
            var ringY = cy + size * 0.08;

            // Band outline + metallic ring
            c.beginPath();
            c.arc(cx, ringY, rr, 0, Math.PI * 2);
            c.lineWidth = Math.max(6.2, size * 0.16);
            c.strokeStyle = "rgb(0,0,0)";
            c.stroke();
            c.lineWidth = Math.max(3.6, size * 0.095);
            c.strokeStyle = "rgb(" + ringCol[0] + "," + ringCol[1] + "," + ringCol[2] + ")";
            c.stroke();

            // Glowing top faceted gemstone
            var gemY = ringY - rr - size * 0.02;
            var gemR = size * 0.17;
            c.beginPath();
            c.arc(cx, gemY, gemR * 1.45, 0, Math.PI * 2);
            c.fillStyle = "rgba(" + gemCol[0] + "," + gemCol[1] + "," + gemCol[2] + ",0.32)";
            c.fill();
            fillPoly([
                [cx, gemY - gemR], [cx + gemR * 0.92, gemY],
                [cx, gemY + gemR * 0.85], [cx - gemR * 0.92, gemY]
            ], gemCol, 2.0);
            fillPoly([
                [cx, gemY - gemR * 0.78], [cx, gemY], [cx - gemR * 0.72, gemY]
            ], aAcc, 0);
            c.fillStyle = "rgba(255,255,255,0.92)";
            c.fillRect(cx - size * 0.05, gemY - size * 0.08, size * 0.05, size * 0.05);
        }
        c.restore();
        return;
    }

    // Fallback clean icon box
    c.save();
    c.fillStyle = "rgb(0,0,0)";
    c.fillRect(ix + 5, iy + 5, size - 10, size - 10);
    c.fillStyle = "rgb(140, 145, 160)";
    c.fillRect(ix + 7, iy + 7, size - 14, size - 14);
    c.restore();
}

function drawEmptyArmorSilhouette(x, y, size, slotType) {
    var cx = x + size / 2;
    var cy = y + size / 2;
    fill(118, 122, 134, 0.52);
    if (slotType === "helmet") {
        arc(cx, cy + 4, size * 0.30, size * 0.28, -Math.PI, 0);
        rect(cx - size * 0.10, cy, size * 0.20, size * 0.16);
    } else if (slotType === "chestplate") {
        rect(cx - size * 0.30, cy - size * 0.26, size * 0.60, size * 0.16);
        rect(cx - size * 0.19, cy - size * 0.26, size * 0.38, size * 0.54);
    } else if (slotType === "leggings") {
        rect(cx - size * 0.21, cy - size * 0.26, size * 0.42, size * 0.16);
        rect(cx - size * 0.21, cy - size * 0.10, size * 0.14, size * 0.38);
        rect(cx + size * 0.07, cy - size * 0.10, size * 0.14, size * 0.38);
    } else if (slotType === "artifact") {
        // Crisp ring + top diamond gem silhouette
        strokeWeight(Math.max(3, size * 0.09));
        stroke(118, 122, 134, 0.56);
        eEllipse(cx, cy + size * 0.08, size * 0.24, size * 0.24, 0);
        fill(135, 142, 158, 0.62);
        var gr = size * 0.13;
        var gy = cy - size * 0.18;
        triangle(cx, gy - gr, cx + gr, gy, cx, gy + gr);
        triangle(cx, gy - gr, cx - gr, gy, cx, gy + gr);
    }
}

// ---------------------------------------------------------
// 2. DRAG-AND-DROP INVENTORY OVERLAY (WITH 4TH ARTIFACT SLOT)
// ---------------------------------------------------------

function getSlotValue(group, index) {
    if (!player) return null;
    if (group === "armor") return (player.armorSlots && player.armorSlots[index]) || null;
    if (group === "hotbar") return (player.hotbarSlots && player.hotbarSlots[index]) || null;
    return (player.invSlots && player.invSlots[index]) || null;
}

function setSlotValue(group, index, val) {
    if (!player) return;
    if (group === "armor") {
        if (!player.armorSlots) player.armorSlots = { helmet: null, chestplate: null, leggings: null, artifact: null };
        player.armorSlots[index] = val || null;
    } else if (group === "hotbar") {
        player.hotbarSlots[index] = val || null;
    } else {
        player.invSlots[index] = val || null;
    }
}

function canAcceptInSlot(slotDesc, item) {
    if (!item) return true;
    if (slotDesc.group === "armor") {
        if (slotDesc.index === "artifact") {
            return _isArtifactId(item.id);
        }
        return isArmorItem(item.id) && ARMOR_STATS[item.id].slot === slotDesc.index;
    }
    return true;
}

function returnDraggedItemToOrigin() {
    if (!invDrag.item) return;
    var existing = getSlotValue(invDrag.fromGroup, invDrag.fromIndex);
    if (!existing) {
        setSlotValue(invDrag.fromGroup, invDrag.fromIndex, invDrag.item);
    } else {
        addItemToPlayerInventory(player, invDrag.item.id, invDrag.item.qty || 1, false, invDrag.item.rune);
    }
    invDrag.item = null;
    invDrag.fromGroup = null;
    invDrag.fromIndex = null;
    invDrag.movedFar = false;
    syncPlayerDerivedStats(player);
    savePlayerInventoryState(player);
}

function cancelInventoryDrag() {
    returnDraggedItemToOrigin();
}

function tryQuickMoveSlot(slotDesc) {
    var item = getSlotValue(slotDesc.group, slotDesc.index);
    if (!item) return;

    // Artifact -> equip directly into Artifact / Ring slot!
    if (slotDesc.group !== "armor" && _isArtifactId(item.id)) {
        if (!player.armorSlots) player.armorSlots = { helmet: null, chestplate: null, leggings: null, artifact: null };
        var curArt = player.armorSlots.artifact || null;
        player.armorSlots.artifact = item;
        setSlotValue(slotDesc.group, slotDesc.index, curArt);
        syncPlayerDerivedStats(player);
        savePlayerInventoryState(player);
        return;
    }

    // Armor piece -> equip directly into its matching armor slot
    if (slotDesc.group !== "armor" && isArmorItem(item.id)) {
        var targetArmorKey = ARMOR_STATS[item.id].slot;
        var currentArmor = player.armorSlots[targetArmorKey];
        player.armorSlots[targetArmorKey] = item;
        setSlotValue(slotDesc.group, slotDesc.index, currentArmor || null);
        syncPlayerDerivedStats(player);
        savePlayerInventoryState(player);
        return;
    }

    // Unequip armor / artifact -> move to first empty main inventory slot
    if (slotDesc.group === "armor") {
        for (var i = 0; i < player.invSlots.length; i++) {
            if (!player.invSlots[i]) {
                player.invSlots[i] = item;
                player.armorSlots[slotDesc.index] = null;
                syncPlayerDerivedStats(player);
                savePlayerInventoryState(player);
                return;
            }
        }
        return;
    }

    // Hotbar <-> Main inventory quick-move
    var destGroup = slotDesc.group === "hotbar" ? "inv" : "hotbar";
    var destArr = destGroup === "inv" ? player.invSlots : player.hotbarSlots;
    if (isStackableItem(item.id)) {
        for (var i = 0; i < destArr.length; i++) {
            if (destArr[i] && destArr[i].id === item.id) {
                destArr[i].qty = (destArr[i].qty || 1) + (item.qty || 1);
                setSlotValue(slotDesc.group, slotDesc.index, null);
                syncPlayerDerivedStats(player);
                savePlayerInventoryState(player);
                return;
            }
        }
    }
    for (var i = 0; i < destArr.length; i++) {
        if (!destArr[i]) {
            destArr[i] = item;
            setSlotValue(slotDesc.group, slotDesc.index, null);
            syncPlayerDerivedStats(player);
            savePlayerInventoryState(player);
            return;
        }
    }
}

function placeCarriedItemIntoSlot(targetSlot, keepSwappedOnCursor) {
    if (!invDrag.item) return;
    if (!canAcceptInSlot(targetSlot, invDrag.item)) {
        returnDraggedItemToOrigin();
        return;
    }

    var targetItem = getSlotValue(targetSlot.group, targetSlot.index);

    if (!targetItem) {
        setSlotValue(targetSlot.group, targetSlot.index, invDrag.item);
        invDrag.item = null;
        invDrag.fromGroup = null;
        invDrag.fromIndex = null;
        invDrag.movedFar = false;
        syncPlayerDerivedStats(player);
        savePlayerInventoryState(player);
        return;
    }

    if (isStackableItem(invDrag.item.id) && targetItem.id === invDrag.item.id) {
        targetItem.qty = (targetItem.qty || 1) + (invDrag.item.qty || 1);
        invDrag.item = null;
        invDrag.fromGroup = null;
        invDrag.fromIndex = null;
        invDrag.movedFar = false;
        syncPlayerDerivedStats(player);
        savePlayerInventoryState(player);
        return;
    }

    if (keepSwappedOnCursor) {
        setSlotValue(targetSlot.group, targetSlot.index, invDrag.item);
        invDrag.item = targetItem;
        invDrag.fromGroup = targetSlot.group;
        invDrag.fromIndex = targetSlot.index;
        invDrag.movedFar = false;
        syncPlayerDerivedStats(player);
        savePlayerInventoryState(player);
        return;
    }

    var originDesc = { group: invDrag.fromGroup, index: invDrag.fromIndex };
    if (canAcceptInSlot(originDesc, targetItem)) {
        setSlotValue(targetSlot.group, targetSlot.index, invDrag.item);
        setSlotValue(invDrag.fromGroup, invDrag.fromIndex, targetItem);
        invDrag.item = null;
        invDrag.fromGroup = null;
        invDrag.fromIndex = null;
        invDrag.movedFar = false;
        syncPlayerDerivedStats(player);
        savePlayerInventoryState(player);
    } else {
        returnDraggedItemToOrigin();
    }
}

function getCleanInventoryLayout() {
    var eqSlotSize = 48;
    var eqGap = 6;
    var invSlotSize = 46;
    var invGap = 6;
    var pw = 580;
    var ph = 602;
    var px = Math.round((canvas.width - pw) / 2);
    var py = Math.round((canvas.height - ph) / 2);
    var slots = [];

    // 4 Equipment Slots (Left column: Helmet, Chestplate, Leggings, Artifact/Ring)
    var armorKeys = ["helmet", "chestplate", "leggings", "artifact"];
    var armorLabels = ["Helm", "Chest", "Legs", "Ring"];
    for (var a = 0; a < 4; a++) {
        slots.push({
            group: "armor",
            index: armorKeys[a],
            label: armorLabels[a],
            x: px + 22,
            y: py + 54 + a * (eqSlotSize + eqGap),
            w: eqSlotSize,
            h: eqSlotSize
        });
    }

    // 5x4 Main Bag Grid (20 slots)
    var gridW = 5 * invSlotSize + 4 * invGap;
    var gridStartX = px + Math.round((pw - gridW) / 2);
    var gridStartY = py + 286;
    for (var r = 0; r < 4; r++) {
        for (var c = 0; c < 5; c++) {
            slots.push({
                group: "inv",
                index: r * 5 + c,
                label: "",
                x: gridStartX + c * (invSlotSize + invGap),
                y: gridStartY + r * (invSlotSize + invGap),
                w: invSlotSize,
                h: invSlotSize
            });
        }
    }

    // 6 Hotbar Slots (Bottom row)
    var hbCount = (player && player.hotbarSlots) ? player.hotbarSlots.length : 6;
    var hbW = hbCount * invSlotSize + (hbCount - 1) * invGap;
    var hbStartX = px + Math.round((pw - hbW) / 2);
    var hbY = py + 508;
    for (var h = 0; h < hbCount; h++) {
        slots.push({
            group: "hotbar",
            index: h,
            label: String(h + 1),
            x: hbStartX + h * (invSlotSize + invGap),
            y: hbY,
            w: invSlotSize,
            h: invSlotSize
        });
    }

    return {
        px: px, py: py, pw: pw, ph: ph, slots: slots,
        gridStartX: gridStartX, gridStartY: gridStartY,
        hbStartX: hbStartX, hbY: hbY,
        eqEndY: py + 54 + 4 * eqSlotSize + 3 * eqGap
    };
}

function drawInventoryOverlay() {
    if (typeof inventoryOpen === "undefined" || !inventoryOpen) {
        if (invDrag.item) returnDraggedItemToOrigin();
        return;
    }
    if (player && player.armorSlots && player.armorSlots.artifact === undefined) {
        player.armorSlots.artifact = null;
    }

    var lay = getCleanInventoryLayout();
    var px = lay.px;
    var py = lay.py;
    var pw = lay.pw;
    var ph = lay.ph;
    var slots = lay.slots;

    // Dim backdrop
    fill(0, 0, 0, 0.58);
    rect(0, 0, canvas.width, canvas.height);

    // Main panel frame
    fill(0, 0, 0);
    rect(px - 4, py - 4, pw + 8, ph + 8);
    fill(58, 58, 66);
    rect(px, py, pw, ph);

    // Header
    fill(36, 36, 44);
    rect(px, py, pw, 44);
    fill(0, 0, 0);
    rect(px, py + 44, pw, 3);
    fill(255, 255, 255);
    textAlign("left");
    text("Inventory", px + 16, py + 29, 22);

    button(px + pw - 38, py + 7, 28, 28, [130, 45, 45], function() {
        cancelInventoryDrag();
        inventoryOpen = false;
        clicked = false;
    }, ["X", 16]);

    // Character Preview Box next to the 4 equipment slots
    var prevX = px + 84;
    var prevY = py + 54;
    var prevW = 152;
    var prevH = lay.eqEndY - prevY;
    fill(0, 0, 0);
    rect(prevX - 2, prevY - 2, prevW + 4, prevH + 4);
    fill(40, 44, 52);
    rect(prevX, prevY, prevW, prevH);

    var charCx = prevX + prevW / 2;
    var charCy = prevY + prevH / 2 - 12;
    var charWorldX = cam.x + charCx;
    var charWorldY = cam.y + charCy;

    // Subtle cyan ring in preview if Artifact equipped
    var artPiece = player.armorSlots && player.armorSlots.artifact;
    if (artPiece) {
        strokeWeight(2.5);
        stroke(74, 218, 248, 0.65);
        eEllipse(charCx, charCy, 34, 34, 0);
    }

    fill(0, 0, 0);
    ellipse(charCx, charCy, 27, 27, 0);
    fill(255, 200, 155);
    ellipse(charCx, charCy, 24, 24, 0);
    if (typeof drawPlayerArmor === "function") {
        drawPlayerArmor(charWorldX, charWorldY, player.armorSlots);
    }
    fill(230, 232, 242);
    textAlign("center");
    text("Lv." + round(player.upgrades || 1), charCx, prevY + prevH - 28, 14);
    if (player.chosenClass) {
        var clsCap = player.chosenClass.charAt(0).toUpperCase() + player.chosenClass.slice(1);
        fill(145, 195, 245);
        text(clsCap, charCx, prevY + prevH - 11, 12);
    }

    // Crisp uncluttered Stats Box (Top-Right)
    var statX = px + 248;
    var statY = py + 54;
    var statW = pw - 270;
    var statH = prevH;
    fill(0, 0, 0);
    rect(statX - 2, statY - 2, statW + 4, statH + 4);
    fill(44, 46, 54);
    rect(statX, statY, statW, statH);

    var heldId = player.inventory && player.inventory[player.selectedInventory];
    var heldLabel = "Weapon DMG: -";
    if (isSwordItem(heldId)) heldLabel = "Sword DMG: " + round(player.weponDamage || SWORD_STATS[heldId].dmg);
    else if (_getWandDef(heldId)) heldLabel = "Wand DMG: " + (_getWandDef(heldId).dmg || _getWandDef(heldId).damage || 6);
    else if (_getBowDef(heldId)) heldLabel = "Bow DMG: " + (_getBowDef(heldId).dmg || _getBowDef(heldId).damage || 7);
    else if (_getShieldDef(heldId)) heldLabel = "Shield DMG: " + (_getShieldDef(heldId).dmg || _getShieldDef(heldId).bashDmg || 5);

    textAlign("left");
    fill(255, 255, 255);
    text("Stats", statX + 14, statY + 24, 16);
    fill(140, 232, 145);
    text("Defense: " + round(player.armorPoint || 0), statX + 14, statY + 50, 14);
    fill(248, 178, 108);
    text(heldLabel, statX + 14, statY + 73, 14);
    fill(142, 206, 250);
    text("HP " + round(player.maxHp || 100) + "  •  MP " + round(player.maxMana || 100), statX + 14, statY + 96, 14);
    fill(245, 220, 105);
    text("Gems: " + round(gems), statX + 14, statY + 119, 14);
    fill(artPiece ? 102 : 145, artPiece ? 232 : 150, artPiece ? 250 : 162);
    text("Artifact: " + (artPiece ? artPiece.id : "None"), statX + 14, statY + 146, 13);

    fill(175, 178, 192);
    text("Drag or Shift+Click to equip.", statX + 14, statY + statH - 14, 12);

    // Find hovered slot
    var hoveredSlot = null;
    for (var i = 0; i < slots.length; i++) {
        var sl = slots[i];
        if (mouseX >= sl.x && mouseX <= sl.x + sl.w && mouseY >= sl.y && mouseY <= sl.y + sl.h) {
            hoveredSlot = sl;
            break;
        }
    }

    // Handle drag-and-drop + Shift-click interactions
    if (invDrag.item && dragged && dist(mouseX, mouseY, invDrag.startX, invDrag.startY) > 6) {
        invDrag.movedFar = true;
    }

    if (mouseJustPressed && hoveredSlot) {
        if (!invDrag.item) {
            if (keys[16]) {
                tryQuickMoveSlot(hoveredSlot);
            } else {
                var picked = getSlotValue(hoveredSlot.group, hoveredSlot.index);
                if (picked) {
                    invDrag.item = picked;
                    invDrag.fromGroup = hoveredSlot.group;
                    invDrag.fromIndex = hoveredSlot.index;
                    invDrag.startX = mouseX;
                    invDrag.startY = mouseY;
                    invDrag.movedFar = false;
                    setSlotValue(hoveredSlot.group, hoveredSlot.index, null);
                    syncPlayerDerivedStats(player);
                }
            }
        } else {
            placeCarriedItemIntoSlot(hoveredSlot, true);
        }
    } else if (mouseJustReleased && invDrag.item && invDrag.movedFar) {
        if (hoveredSlot) {
            placeCarriedItemIntoSlot(hoveredSlot, false);
        } else {
            returnDraggedItemToOrigin();
        }
    }

    // Section labels
    fill(218, 220, 230);
    textAlign("left");
    text("Bag", lay.gridStartX, lay.gridStartY - 6, 13);
    text("Hotbar [1 - 6]", lay.hbStartX, lay.hbY - 6, 13);

    // Render every slot
    for (var i = 0; i < slots.length; i++) {
        var sl = slots[i];
        var isHover = hoveredSlot === sl;
        var item = getSlotValue(sl.group, sl.index);
        var isSelectedHotbar = sl.group === "hotbar" && player.selectedInventory === sl.index;
        var isArtSlot = sl.group === "armor" && sl.index === "artifact";

        fill(isArtSlot && !isHover ? 36 : 0, isArtSlot && !isHover ? 74 : 0, isArtSlot && !isHover ? 96 : 0);
        rect(sl.x - 2, sl.y - 2, sl.w + 4, sl.h + 4);

        if (isHover) {
            if (invDrag.item && !canAcceptInSlot(sl, invDrag.item)) fill(135, 55, 55);
            else fill(108, 112, 126);
        } else if (isSelectedHotbar) {
            fill(86, 118, 88);
        } else if (isArtSlot) {
            fill(62, 74, 88);
        } else {
            fill(74, 76, 86);
        }
        rect(sl.x, sl.y, sl.w, sl.h);

        if (item) {
            drawItemIcon(sl.x + 3, sl.y + 3, sl.w - 6, item.id, item.rune);
            if (item.qty > 1) {
                fill(0, 0, 0, 0.72);
                rect(sl.x + sl.w - 22, sl.y + sl.h - 15, 20, 13);
                fill(255, 255, 255);
                textAlign("right");
                text(String(item.qty), sl.x + sl.w - 3, sl.y + sl.h - 4, 11);
            }
        } else if (sl.group === "armor") {
            drawEmptyArmorSilhouette(sl.x + 4, sl.y + 4, sl.w - 8, sl.index);
        }

        if (sl.label) {
            fill(210, 215, 228, 0.85);
            textAlign("left");
            text(sl.label, sl.x + 3, sl.y + 11, 10);
        }
    }

    // Bottom tooltip bar
    fill(36, 36, 44);
    rect(px, py + ph - 36, pw, 36);
    fill(0, 0, 0);
    rect(px, py + ph - 38, pw, 2);

    var tipItem = invDrag.item || (hoveredSlot ? getSlotValue(hoveredSlot.group, hoveredSlot.index) : null);
    fill(240, 240, 248);
    textAlign("left");
    if (tipItem) {
        text(tipItem.id + (tipItem.qty > 1 ? " (x" + tipItem.qty + ")" : "") + " — " + _safeItemDesc(tipItem.id, tipItem.rune), px + 14, py + ph - 13, 12);
    } else if (hoveredSlot && hoveredSlot.group === "armor") {
        var slotHint = hoveredSlot.index === "artifact" ? "Artifact / Ring Slot — Drag an Artifact here." : ("Armor Slot (" + hoveredSlot.index + ")");
        text(slotHint, px + 14, py + ph - 13, 12);
    } else {
        text("Press [I] or [Esc] to close.", px + 14, py + ph - 13, 12);
    }

    // Floating dragged item under cursor
    if (invDrag.item) {
        drawItemIcon(mouseX - 22, mouseY - 22, 44, invDrag.item.id, invDrag.item.rune);
        if (invDrag.item.qty > 1) {
            fill(0, 0, 0, 0.8);
            rect(mouseX + 2, mouseY + 6, 22, 15);
            fill(255, 255, 255);
            textAlign("right");
            text(String(invDrag.item.qty), mouseX + 22, mouseY + 18, 12);
        }
    }
}

// ---------------------------------------------------------
// 3. CLASS SELECTION MODAL (FRESH LOAD STARTER CLASS PICKER)
// ---------------------------------------------------------

var CLASS_PICKER_CARDS = [
    { id: "Warrior",  name: "Warrior",  weapon: "Iron Sword",      tag: "Melee",         accent: [220, 74, 62]  },
    { id: "Mage",     name: "Mage",     weapon: "Apprentice Wand", tag: "Mana Pellets",  accent: [72, 152, 245] },
    { id: "Ranger",   name: "Ranger",   weapon: "Hunter Bow",      tag: "Ranged Arrows", accent: [68, 198, 108] },
    { id: "Guardian", name: "Guardian", weapon: "Oak Shield",      tag: "Bash & Block",  accent: [232, 178, 52] }
];

var _checkedSavedChosenClass = false;

function isClassSelectOpen() {
    if (typeof player === "undefined" || !player) return false;
    if (player.chosenClass || player.starterClass) {
        if (!player.chosenClass) player.chosenClass = player.starterClass;
        if (!player.starterClass) player.starterClass = player.chosenClass;
        return false;
    }
    if (!_checkedSavedChosenClass) {
        _checkedSavedChosenClass = true;
        try {
            if (typeof localStorage !== "undefined" && localStorage && typeof localStorage.getItem === "function") {
                var savedCls = localStorage.getItem("chosenClass") || localStorage.getItem("starterClass");
                if (savedCls) {
                    player.chosenClass = savedCls;
                    player.starterClass = savedCls;
                    return false;
                }
            }
        } catch (e) {}
    }
    return !player.chosenClass;
}

function selectStarterClass(classId) {
    if (typeof player === "undefined" || !player) return false;
    var chosen = null;
    var low = String(classId || "").toLowerCase();
    for (var i = 0; i < CLASS_PICKER_CARDS.length; i++) {
        if (CLASS_PICKER_CARDS[i].id.toLowerCase() === low) {
            chosen = CLASS_PICKER_CARDS[i];
            break;
        }
    }
    if (!chosen) return false;

    // Delegate to items.js applyStarterClass when available (grants starter skill, kit & bonuses!)
    if (typeof applyStarterClass === "function") {
        applyStarterClass(player, chosen.id);
    } else {
        if (Array.isArray(player.hotbarSlots)) {
            player.hotbarSlots[0] = { id: chosen.weapon, qty: 1 };
        }
        if (Array.isArray(player.inventory)) {
            player.inventory[0] = chosen.weapon;
        }
        player.selectedInventory = 0;
        player.wepon = chosen.weapon;
        if (typeof syncPlayerDerivedStats === "function") syncPlayerDerivedStats(player);
        if (typeof savePlayerInventoryState === "function") savePlayerInventoryState(player);
    }

    player.chosenClass = chosen.id;
    player.starterClass = chosen.id;
    try {
        if (typeof localStorage !== "undefined" && localStorage && typeof localStorage.setItem === "function") {
            localStorage.setItem("chosenClass", chosen.id);
            localStorage.setItem("starterClass", chosen.id);
        }
    } catch (e) {}

    _invPlayUpgradeSfx();

    if (typeof popUps !== "undefined" && Array.isArray(popUps) && typeof popUp === "function" && typeof canvas !== "undefined") {
        popUps.push(new popUp(chosen.name + " Chosen!", canvas.width / 2, canvas.height / 3, 30, 180));
    }
    if (typeof scene !== "undefined") scene = "adventure";
    return true;
}

function drawClassSelectOverlay() {
    if (!isClassSelectOpen()) return;
    if (typeof canvas === "undefined" || !canvas || typeof ctx === "undefined" || !ctx) return;

    // Dim backdrop
    fill(0, 0, 0, 0.72);
    rect(0, 0, canvas.width, canvas.height);

    var gap = 16;
    var cardW = Math.min(188, Math.floor((canvas.width - 100 - gap * 3) / 4));
    cardW = Math.max(132, cardW);
    var cardH = 266;
    var totalW = cardW * 4 + gap * 3;
    var panelPad = 24;
    var pw = totalW + panelPad * 2;
    var ph = cardH + 114;
    var px = Math.round((canvas.width - pw) / 2);
    var py = Math.round((canvas.height - ph) / 2);

    // Outer dark panel
    fill(0, 0, 0);
    rect(px - 4, py - 4, pw + 8, ph + 8);
    fill(38, 40, 48);
    rect(px, py, pw, ph);

    // Header
    fill(26, 28, 35);
    rect(px, py, pw, 62);
    fill(0, 0, 0);
    rect(px, py + 62, pw, 3);

    fill(255, 255, 255);
    textAlign("center");
    text("Choose Your Class", px + pw / 2, py + 39, 24);

    // 4 Crisp Side-by-Side Class Cards
    var cardsY = py + 84;
    for (var i = 0; i < CLASS_PICKER_CARDS.length; i++) {
        var cls = CLASS_PICKER_CARDS[i];
        var cx = px + panelPad + i * (cardW + gap);
        var cy = cardsY;
        var isHover = mouseX >= cx && mouseX <= cx + cardW && mouseY >= cy && mouseY <= cy + cardH;

        if (isHover && clicked) {
            selectStarterClass(cls.id);
            clicked = false;
            return;
        }

        var lift = isHover ? -4 : 0;
        var ac = cls.accent;

        // Crisp 3px black border (glows in class accent on hover)
        fill(isHover ? ac[0] : 0, isHover ? ac[1] : 0, isHover ? ac[2] : 0);
        rect(cx - 3, cy + lift - 3, cardW + 6, cardH + 6);
        fill(isHover ? 58 : 48, isHover ? 62 : 50, isHover ? 74 : 60);
        rect(cx, cy + lift, cardW, cardH);

        // Class top color strip
        fill(ac[0], ac[1], ac[2]);
        rect(cx, cy + lift, cardW, 7);

        // Class Name
        fill(255, 255, 255);
        textAlign("center");
        text(cls.name, cx + cardW / 2, cy + lift + 36, 20);

        // Large Crisp Weapon Icon frame
        var iconBox = 86;
        var ibx = cx + Math.round((cardW - iconBox) / 2);
        var iby = cy + lift + 50;
        fill(0, 0, 0);
        rect(ibx - 2, iby - 2, iconBox + 4, iconBox + 4);
        fill(34, 36, 44);
        rect(ibx, iby, iconBox, iconBox);
        drawItemIcon(ibx + 7, iby + 7, iconBox - 14, cls.weapon);

        // Weapon Name
        fill(236, 238, 246);
        textAlign("center");
        text(cls.weapon, cx + cardW / 2, iby + iconBox + 24, 14);

        // Concise 2-3 word Role Tag
        fill(ac[0], ac[1], ac[2]);
        text(cls.tag, cx + cardW / 2, iby + iconBox + 46, 13);

        // Choose Pill
        var btnW = cardW - 28;
        var btnH = 34;
        var bx = cx + 14;
        var by = cy + lift + cardH - 46;
        fill(0, 0, 0);
        rect(bx - 2, by - 2, btnW + 4, btnH + 4);
        fill(isHover ? ac[0] : Math.round(ac[0] * 0.72), isHover ? ac[1] : Math.round(ac[1] * 0.72), isHover ? ac[2] : Math.round(ac[2] * 0.72));
        rect(bx, by, btnW, btnH);
        fill(255, 255, 255);
        textAlign("center");
        text("Play", bx + btnW / 2, by + 22, 15);
    }
}

// ---------------------------------------------------------
// 4. VILLAGE MERCHANT UI (SELL UNUSED GEAR, TOOLS, RESOURCES & RUNES)
// ---------------------------------------------------------

var RESOURCE_SELL_VALUES = {
    "Wood": 4,
    "Stone": 5,
    "Copper Ore": 16,
    "Coal": 24,
    "Iron Ore": 34,
    "Frostium Ore": 82,
    "Mythril Ore": 195,
    "Magma Ore": 420
};

function getItemSellPrice(itemId, runeId) {
    if (!itemId) return 0;
    var base = 0;

    if (typeof getItemSellValue === "function") {
        base = getItemSellValue(itemId) || 0;
    }

    if (base <= 0) {
        if (RESOURCE_SELL_VALUES[itemId] !== undefined) {
            base = RESOURCE_SELL_VALUES[itemId];
        } else if (typeof CONSUMABLE_ITEMS !== "undefined" && CONSUMABLE_ITEMS[itemId]) {
            base = Math.max(8, Math.round((CONSUMABLE_ITEMS[itemId].price || 30) * 0.45));
        } else if (typeof RUNE_DEFS !== "undefined" && RUNE_DEFS[itemId]) {
            base = Math.max(80, Math.round((RUNE_DEFS[itemId].price || 400) * 0.45));
        } else {
            for (var p = 0; p < PREMADE_SWORDS.length; p++) {
                if (PREMADE_SWORDS[p].id === itemId) {
                    base = Math.round(PREMADE_SWORDS[p].cost * 0.40);
                    break;
                }
            }
            if (base === 0) {
                var defObj = _getWandDef(itemId) || _getBowDef(itemId) || _getShieldDef(itemId) || _getArtifactDef(itemId);
                if (defObj && (defObj.sellValue || defObj.price)) {
                    base = defObj.sellValue ? defObj.sellValue : Math.round(defObj.price * 0.45);
                } else {
                    base = 25;
                }
            }
        }
    }

    // Imbued gear gets extra payout for its Rune
    if (runeId && typeof RUNE_DEFS !== "undefined" && RUNE_DEFS[runeId]) {
        base += Math.round((RUNE_DEFS[runeId].price || 400) * 0.35);
    }
    return Math.max(1, Math.round(base));
}

function _matchesMerchantFilter(itemId, filter) {
    if (filter === "all") return true;
    if (filter === "resources") return Boolean(typeof RESOURCE_ITEMS !== "undefined" && RESOURCE_ITEMS[itemId]);
    if (filter === "runes") return Boolean(typeof RUNE_DEFS !== "undefined" && RUNE_DEFS[itemId]);
    if (filter === "gear") {
        return !(typeof RESOURCE_ITEMS !== "undefined" && RESOURCE_ITEMS[itemId]) &&
               !(typeof RUNE_DEFS !== "undefined" && RUNE_DEFS[itemId]) &&
               !(typeof CONSUMABLE_ITEMS !== "undefined" && CONSUMABLE_ITEMS[itemId]);
    }
    return true;
}

function sellInventorySlot(group, index, sellAll) {
    if (!player) return 0;
    var item = getSlotValue(group, index);
    if (!item) return 0;
    var count = sellAll ? (item.qty || 1) : 1;
    var unitVal = getItemSellPrice(item.id, item.rune);
    var totalVal = unitVal * count;

    if (sellAll || (item.qty || 1) <= 1) {
        setSlotValue(group, index, null);
    } else {
        item.qty -= 1;
    }

    if (typeof changeGems === "function") changeGems(totalVal);
    if (typeof syncPlayerDerivedStats === "function") syncPlayerDerivedStats(player);
    if (typeof savePlayerInventoryState === "function") savePlayerInventoryState(player);
    _invPlayPurchaseSfx();

    if (typeof popUps !== "undefined" && Array.isArray(popUps) && typeof popUp === "function" && typeof canvas !== "undefined") {
        popUps.push(new popUp("+" + totalVal + " Gems", canvas.width / 2, canvas.height / 3, 28, 150));
    }
    return totalVal;
}

function drawMerchantScene() {
    fill(44, 42, 36);
    rect(0, 0, canvas.width, canvas.height);

    // Header Bar
    fill(30, 28, 24);
    rect(0, 0, canvas.width, 60);
    fill(0, 0, 0);
    rect(0, 60, canvas.width, 3);
    fill(255, 255, 255);
    textAlign("left");
    text("Merchant", 22, 39, 26);

    var tabs = [
        { id: "all",       label: "All",       x: 162, w: 72  },
        { id: "gear",      label: "Gear",      x: 244, w: 84  },
        { id: "resources", label: "Resources", x: 338, w: 112 },
        { id: "runes",     label: "Runes",     x: 460, w: 88  }
    ];
    for (var ti = 0; ti < tabs.length; ti++) {
        (function(tb) {
            button(tb.x, 13, tb.w, 34, merchantFilter === tb.id ? [168, 118, 34] : [64, 58, 48], function() {
                merchantFilter = tb.id;
                merchantSelected = null;
                clicked = false;
            }, [tb.label, 14]);
        })(tabs[ti]);
    }

    fill(245, 220, 105);
    textAlign("right");
    text("Gems: " + round(gems), canvas.width - 24, 38, 18);

    // Collect sellable entries from Bag + Hotbar
    var entries = [];
    if (player && player.invSlots) {
        for (var i = 0; i < player.invSlots.length; i++) {
            var it = player.invSlots[i];
            if (it && _matchesMerchantFilter(it.id, merchantFilter)) {
                entries.push({ group: "inv", index: i, tag: "Bag", item: it });
            }
        }
    }
    if (player && player.hotbarSlots) {
        for (var h = 0; h < player.hotbarSlots.length; h++) {
            var hit = player.hotbarSlots[h];
            if (hit && _matchesMerchantFilter(hit.id, merchantFilter)) {
                entries.push({ group: "hotbar", index: h, tag: "Hotbar " + (h + 1), item: hit });
            }
        }
    }

    // Validate current selection still exists
    if (merchantSelected) {
        var curLive = getSlotValue(merchantSelected.group, merchantSelected.index);
        if (!curLive || !_matchesMerchantFilter(curLive.id, merchantFilter)) {
            merchantSelected = null;
        } else {
            merchantSelected.item = curLive;
        }
    }

    var sidebarW = merchantSelected ? 296 : 0;
    var availW = canvas.width - 40 - (sidebarW ? sidebarW + 20 : 0);
    var cols = Math.max(1, Math.min(3, Math.floor((availW + 12) / 228)));
    var tileW = Math.min(266, Math.floor((availW - (cols - 1) * 12) / cols));
    var tileH = 56;
    var topY = 84;

    if (entries.length === 0) {
        fill(185, 180, 168);
        textAlign("left");
        text("No items to sell in this category.", 26, topY + 28, 16);
    }

    for (var i = 0; i < entries.length; i++) {
        var ent = entries[i];
        var col = i % cols;
        var row = Math.floor(i / cols);
        var tx = 20 + col * (tileW + 12);
        var ty = topY + row * (tileH + 10);
        if (ty + tileH > canvas.height - 72) continue;

        var isSel = merchantSelected && merchantSelected.group === ent.group && merchantSelected.index === ent.index;
        var isHover = mouseX >= tx && mouseX <= tx + tileW && mouseY >= ty && mouseY <= ty + tileH;
        if (isHover && clicked) {
            merchantSelected = ent;
            clicked = false;
        }

        var unitP = getItemSellPrice(ent.item.id, ent.item.rune);
        fill(isSel ? 235 : 0, isSel ? 185 : 0, isSel ? 65 : 0);
        rect(tx - 2, ty - 2, tileW + 4, tileH + 4);
        fill(isSel ? 76 : (isHover ? 66 : 54), isSel ? 68 : (isHover ? 60 : 50), isSel ? 50 : (isHover ? 48 : 42));
        rect(tx, ty, tileW, tileH);

        drawItemIcon(tx + 8, ty + 8, 40, ent.item.id, ent.item.rune);
        fill(255, 255, 255);
        textAlign("left");
        var nm = ent.item.id + ((ent.item.qty || 1) > 1 ? (" x" + ent.item.qty) : "");
        text(nm, tx + 56, ty + 25, 14);
        fill(245, 218, 102);
        text("+" + unitP + " Gems", tx + 56, ty + 44, 12);
        if (ent.group === "hotbar") {
            fill(155, 195, 230);
            textAlign("right");
            text(ent.tag, tx + tileW - 8, ty + 44, 11);
        }
    }

    // Right Detail Sidebar — Sell 1 / Sell All + Gem payout
    if (merchantSelected && merchantSelected.item) {
        var ms = merchantSelected;
        var itm = ms.item;
        var qty = itm.qty || 1;
        var unitVal = getItemSellPrice(itm.id, itm.rune);
        var totalVal = unitVal * qty;

        var sx = canvas.width - sidebarW - 20;
        var sy = topY;
        var sh = 356;

        fill(0, 0, 0);
        rect(sx - 3, sy - 3, sidebarW + 6, sh + 6);
        fill(34, 32, 28);
        rect(sx, sy, sidebarW, sh);

        button(sx + sidebarW - 34, sy + 8, 26, 26, [85, 46, 46], function() {
            merchantSelected = null;
            clicked = false;
        }, ["X", 14]);

        drawItemIcon(sx + Math.round((sidebarW - 64) / 2), sy + 20, 64, itm.id, itm.rune);
        fill(255, 255, 255);
        textAlign("center");
        text(itm.id, sx + sidebarW / 2, sy + 106, 19);

        fill(74, 68, 56);
        rect(sx + 18, sy + 118, sidebarW - 36, 2);

        textAlign("left");
        fill(200, 195, 185);
        text("Location: " + ms.tag + "  •  Qty: " + qty, sx + 22, sy + 148, 14);
        if (itm.rune && typeof RUNE_DEFS !== "undefined" && RUNE_DEFS[itm.rune]) {
            var rdc = RUNE_DEFS[itm.rune].color;
            fill(rdc[0], rdc[1], rdc[2]);
            text("Imbued: " + RUNE_DEFS[itm.rune].short, sx + 22, sy + 174, 14);
        }
        fill(245, 220, 105);
        text("Sell 1: +" + unitVal + " Gems", sx + 22, sy + 206, 16);
        if (qty > 1) {
            fill(145, 238, 155);
            text("Sell All: +" + totalVal + " Gems", sx + 22, sy + 232, 16);
        }

        var btnY1 = qty > 1 ? (sy + sh - 106) : (sy + sh - 58);
        button(sx + 22, btnY1, sidebarW - 44, 40, [52, 138, 72], function() {
            sellInventorySlot(ms.group, ms.index, false);
            if (!getSlotValue(ms.group, ms.index)) merchantSelected = null;
            clicked = false;
        }, ["Sell 1 (+" + unitVal + "g)", 15]);

        if (qty > 1) {
            button(sx + 22, sy + sh - 56, sidebarW - 44, 40, [178, 120, 30], function() {
                sellInventorySlot(ms.group, ms.index, true);
                merchantSelected = null;
                clicked = false;
            }, ["Sell All (+" + totalVal + "g)", 15]);
        }
    }

    button(20, canvas.height - 58, 106, 44, [102, 51, 0], function() {
        merchantSelected = null;
        scene = "adventure";
        _invPlayPurchaseSfx();
        clicked = false;
    }, ["Back", 17]);

    for (var pi = popUps.length - 1; pi >= 0; pi--) {
        popUps[pi].draw();
        popUps[pi].update();
        if (popUps[pi].lifeTime <= 0) popUps.splice(pi, 1);
    }
}

// ---------------------------------------------------------
// 5. VILLAGE STORAGE CHEST UI (30-SLOT STASH <-> BAG & HOTBAR)
// ---------------------------------------------------------

function _getStorageSlots(p) {
    if (!p) return [];
    if (typeof ensurePlayerStorageSlots === "function") {
        ensurePlayerStorageSlots(p);
    }
    if (!Array.isArray(p.storageSlots) || p.storageSlots.length !== 30) {
        var loaded = null;
        try {
            if (typeof localStorage !== "undefined" && localStorage && typeof localStorage.getItem === "function") {
                loaded = JSON.parse(localStorage.getItem("storageSlots") || "null");
            }
        } catch (e) {}
        p.storageSlots = [];
        for (var i = 0; i < 30; i++) {
            p.storageSlots.push((Array.isArray(loaded) && loaded[i]) ? loaded[i] : null);
        }
    }
    return p.storageSlots;
}

function savePlayerStorageSlots(p) {
    if (!p) return;
    _getStorageSlots(p);
    try {
        if (typeof localStorage !== "undefined" && localStorage && typeof localStorage.setItem === "function") {
            localStorage.setItem("storageSlots", JSON.stringify(p.storageSlots));
        }
    } catch (e) {}
    if (typeof savePlayerInventoryState === "function") {
        savePlayerInventoryState(p);
    }
}

function transferItemToStorage(p, fromGroup, fromIndex) {
    if (!p) return false;
    var stash = _getStorageSlots(p);
    var srcArr = fromGroup === "hotbar" ? p.hotbarSlots : p.invSlots;
    if (!srcArr || !srcArr[fromIndex]) return false;
    var item = srcArr[fromIndex];

    // Merge into existing stack in storage if stackable
    if (isStackableItem(item.id)) {
        for (var i = 0; i < stash.length; i++) {
            if (stash[i] && stash[i].id === item.id) {
                stash[i].qty = (stash[i].qty || 1) + (item.qty || 1);
                srcArr[fromIndex] = null;
                syncPlayerDerivedStats(p);
                savePlayerStorageSlots(p);
                return true;
            }
        }
    }
    for (var i = 0; i < stash.length; i++) {
        if (!stash[i]) {
            stash[i] = item;
            srcArr[fromIndex] = null;
            syncPlayerDerivedStats(p);
            savePlayerStorageSlots(p);
            return true;
        }
    }
    if (typeof popUps !== "undefined" && Array.isArray(popUps) && typeof popUp === "function" && typeof canvas !== "undefined") {
        popUps.push(new popUp("Storage Chest is full!", canvas.width / 2, canvas.height / 3, 24, 120));
    }
    return false;
}

function transferItemFromStorage(p, storageIndex) {
    if (!p) return false;
    var stash = _getStorageSlots(p);
    var item = stash[storageIndex];
    if (!item) return false;

    var targets = [p.invSlots, p.hotbarSlots];
    if (isStackableItem(item.id)) {
        for (var g = 0; g < targets.length; g++) {
            for (var i = 0; i < targets[g].length; i++) {
                if (targets[g][i] && targets[g][i].id === item.id) {
                    targets[g][i].qty = (targets[g][i].qty || 1) + (item.qty || 1);
                    stash[storageIndex] = null;
                    syncPlayerDerivedStats(p);
                    savePlayerStorageSlots(p);
                    return true;
                }
            }
        }
    }
    for (var g = 0; g < targets.length; g++) {
        for (var i = 0; i < targets[g].length; i++) {
            if (!targets[g][i]) {
                targets[g][i] = item;
                stash[storageIndex] = null;
                syncPlayerDerivedStats(p);
                savePlayerStorageSlots(p);
                return true;
            }
        }
    }
    if (typeof popUps !== "undefined" && Array.isArray(popUps) && typeof popUp === "function" && typeof canvas !== "undefined") {
        popUps.push(new popUp("Inventory is full!", canvas.width / 2, canvas.height / 3, 24, 120));
    }
    return false;
}

function drawStorageScene() {
    var stash = _getStorageSlots(player);

    fill(40, 38, 44);
    rect(0, 0, canvas.width, canvas.height);

    // Header bar
    fill(28, 26, 32);
    rect(0, 0, canvas.width, 60);
    fill(0, 0, 0);
    rect(0, 60, canvas.width, 3);
    fill(255, 255, 255);
    textAlign("left");
    text("Storage Chest", 22, 39, 26);

    var usedCount = 0;
    for (var u = 0; u < stash.length; u++) {
        if (stash[u]) usedCount++;
    }
    fill(195, 200, 215);
    text(usedCount + " / 30 Stored", 215, 37, 15);

    // One-click Deposit Resources helper
    button(342, 13, 168, 34, [66, 118, 86], function() {
        var moved = 0;
        if (player && player.invSlots) {
            for (var ri = 0; ri < player.invSlots.length; ri++) {
                var rit = player.invSlots[ri];
                if (rit && typeof RESOURCE_ITEMS !== "undefined" && RESOURCE_ITEMS[rit.id]) {
                    if (transferItemToStorage(player, "inv", ri)) moved++;
                }
            }
        }
        if (moved > 0 && typeof GameSFX !== "undefined" && GameSFX.playGem) GameSFX.playGem();
        clicked = false;
    }, ["Deposit Ores/Wood", 13]);

    fill(185, 190, 205);
    textAlign("right");
    text("Click any item to transfer", canvas.width - 24, 37, 14);

    // Responsive Side-by-Side Panels: Left = 30-Slot Chest (6x5), Right = 20-Slot Bag (5x4) + 6-Slot Hotbar
    var slotSize = Math.min(54, Math.max(42, Math.floor((canvas.width - 130) / 13.5)));
    var gap = 7;

    var chestGridW = 6 * slotSize + 5 * gap;
    var chestGridH = 5 * slotSize + 4 * gap;
    var chestPanelW = chestGridW + 32;
    var chestPanelH = chestGridH + 54;

    var hbGridW = 6 * slotSize + 5 * gap;
    var bagGridW = 5 * slotSize + 4 * gap;
    var bagGridH = 4 * slotSize + 3 * gap;
    var bagPanelW = Math.max(hbGridW, bagGridW) + 32;
    var bagPanelH = bagGridH + slotSize + 88;

    var panelGap = 24;
    var totalW = chestPanelW + panelGap + bagPanelW;
    var startX = Math.max(18, Math.round((canvas.width - totalW) / 2));
    var panelY = Math.max(82, Math.round((canvas.height - Math.max(chestPanelH, bagPanelH)) / 2) - 4);

    // Left Panel Frame: Storage Chest
    fill(0, 0, 0);
    rect(startX - 3, panelY - 3, chestPanelW + 6, chestPanelH + 6);
    fill(52, 46, 42);
    rect(startX, panelY, chestPanelW, chestPanelH);
    fill(245, 208, 125);
    textAlign("left");
    text("Village Chest (30)", startX + 16, panelY + 26, 16);

    // Right Panel Frame: Your Bag + Hotbar
    var rightX = startX + chestPanelW + panelGap;
    fill(0, 0, 0);
    rect(rightX - 3, panelY - 3, bagPanelW + 6, bagPanelH + 6);
    fill(48, 50, 58);
    rect(rightX, panelY, bagPanelW, bagPanelH);
    fill(230, 236, 248);
    textAlign("left");
    text("Your Bag & Hotbar", rightX + 16, panelY + 26, 16);

    var hoveredItem = null;

    // Render 30 Storage Chest Slots (6 cols x 5 rows)
    var cx0 = startX + 16;
    var cy0 = panelY + 38;
    for (var s = 0; s < 30; s++) {
        var scol = s % 6;
        var srow = Math.floor(s / 6);
        var sx = cx0 + scol * (slotSize + gap);
        var sy = cy0 + srow * (slotSize + gap);
        var stItem = stash[s];
        var sHover = mouseX >= sx && mouseX <= sx + slotSize && mouseY >= sy && mouseY <= sy + slotSize;

        if (sHover && stItem) {
            hoveredItem = stItem;
            if (clicked) {
                transferItemFromStorage(player, s);
                clicked = false;
            }
        }

        fill(0, 0, 0);
        rect(sx - 2, sy - 2, slotSize + 4, slotSize + 4);
        fill(sHover ? 104 : 74, sHover ? 96 : 66, sHover ? 86 : 60);
        rect(sx, sy, slotSize, slotSize);

        if (stItem) {
            drawItemIcon(sx + 3, sy + 3, slotSize - 6, stItem.id, stItem.rune);
            if ((stItem.qty || 1) > 1) {
                fill(0, 0, 0, 0.72);
                rect(sx + slotSize - 22, sy + slotSize - 15, 20, 13);
                fill(255, 255, 255);
                textAlign("right");
                text(String(stItem.qty), sx + slotSize - 3, sy + slotSize - 4, 11);
            }
        }
    }

    // Render 20 Bag Slots (5 cols x 4 rows)
    var bx0 = rightX + Math.round((bagPanelW - bagGridW) / 2);
    var by0 = panelY + 38;
    for (var b = 0; b < 20; b++) {
        var bcol = b % 5;
        var brow = Math.floor(b / 5);
        var bx = bx0 + bcol * (slotSize + gap);
        var by = by0 + brow * (slotSize + gap);
        var bItem = player.invSlots ? player.invSlots[b] : null;
        var bHover = mouseX >= bx && mouseX <= bx + slotSize && mouseY >= by && mouseY <= by + slotSize;

        if (bHover && bItem) {
            hoveredItem = bItem;
            if (clicked) {
                transferItemToStorage(player, "inv", b);
                clicked = false;
            }
        }

        fill(0, 0, 0);
        rect(bx - 2, by - 2, slotSize + 4, slotSize + 4);
        fill(bHover ? 104 : 72, bHover ? 108 : 74, bHover ? 122 : 84);
        rect(bx, by, slotSize, slotSize);

        if (bItem) {
            drawItemIcon(bx + 3, by + 3, slotSize - 6, bItem.id, bItem.rune);
            if ((bItem.qty || 1) > 1) {
                fill(0, 0, 0, 0.72);
                rect(bx + slotSize - 22, by + slotSize - 15, 20, 13);
                fill(255, 255, 255);
                textAlign("right");
                text(String(bItem.qty), bx + slotSize - 3, by + slotSize - 4, 11);
            }
        }
    }

    // Render 6 Hotbar Slots right below Bag
    var hx0 = rightX + Math.round((bagPanelW - hbGridW) / 2);
    var hy0 = by0 + bagGridH + 26;
    fill(195, 200, 214);
    textAlign("left");
    text("Hotbar [1 - 6]", hx0, hy0 - 7, 12);

    for (var h = 0; h < 6; h++) {
        var hx = hx0 + h * (slotSize + gap);
        var hy = hy0;
        var hItem = player.hotbarSlots ? player.hotbarSlots[h] : null;
        var hHover = mouseX >= hx && mouseX <= hx + slotSize && mouseY >= hy && mouseY <= hy + slotSize;
        var isSelHb = player.selectedInventory === h;

        if (hHover && hItem) {
            hoveredItem = hItem;
            if (clicked) {
                transferItemToStorage(player, "hotbar", h);
                clicked = false;
            }
        }

        fill(0, 0, 0);
        rect(hx - 2, hy - 2, slotSize + 4, slotSize + 4);
        fill(hHover ? 106 : (isSelHb ? 84 : 72), hHover ? 112 : (isSelHb ? 112 : 74), hHover ? 124 : (isSelHb ? 86 : 84));
        rect(hx, hy, slotSize, slotSize);

        if (hItem) {
            drawItemIcon(hx + 3, hy + 3, slotSize - 6, hItem.id, hItem.rune);
            if ((hItem.qty || 1) > 1) {
                fill(0, 0, 0, 0.72);
                rect(hx + slotSize - 22, hy + slotSize - 15, 20, 13);
                fill(255, 255, 255);
                textAlign("right");
                text(String(hItem.qty), hx + slotSize - 3, hy + slotSize - 4, 11);
            }
        }
        fill(210, 214, 224, 0.8);
        textAlign("left");
        text(String(h + 1), hx + 3, hy + 11, 10);
    }

    // Bottom tooltip strip
    if (hoveredItem) {
        var tipW = Math.min(680, canvas.width - 160);
        var tipX = Math.round((canvas.width - tipW) / 2);
        var tipY = canvas.height - 54;
        fill(0, 0, 0);
        rect(tipX - 2, tipY - 2, tipW + 4, 38);
        fill(28, 28, 34);
        rect(tipX, tipY, tipW, 34);
        fill(242, 244, 250);
        textAlign("left");
        text(hoveredItem.id + ((hoveredItem.qty || 1) > 1 ? (" (x" + hoveredItem.qty + ")") : "") + " — " + _safeItemDesc(hoveredItem.id, hoveredItem.rune), tipX + 12, tipY + 22, 13);
    }

    button(20, canvas.height - 58, 106, 44, [102, 51, 0], function() {
        scene = "adventure";
        _invPlayPurchaseSfx();
        clicked = false;
    }, ["Back", 17]);

    for (var pi = popUps.length - 1; pi >= 0; pi--) {
        popUps[pi].draw();
        popUps[pi].update();
        if (popUps[pi].lifeTime <= 0) popUps.splice(pi, 1);
    }
}

// ---------------------------------------------------------
// 6. BLISKANA THE BLACKSMITH UI (PREMADE + ROTATING + FORGE)
// ---------------------------------------------------------

function buyOrEquipPremadeSword(swordId, cost, ownIdx) {
    if (owns[ownIdx] == "0") {
        if (gems >= cost) {
            changeGems(-cost);
            owns[ownIdx] = "1";
            addItemToPlayerInventory(player, swordId, 1, true);
            popUps.push(new popUp("Purchased " + swordId, canvas.width / 2 + random(-80, 80), canvas.height / 2 + random(-40, 40), 34, 220));
            _invPlayPurchaseSfx();
        } else {
            popUps.push(new popUp("Not enough Gems!", canvas.width / 2, canvas.height / 3, 30, 150));
        }
    } else {
        if (!playerHasItemAnywhere(player, swordId)) {
            addItemToPlayerInventory(player, swordId, 1, true);
        }
        var hbLen = (player.hotbarSlots && player.hotbarSlots.length) || 6;
        for (var i = 0; i < hbLen; i++) {
            if (player.hotbarSlots[i] && player.hotbarSlots[i].id === swordId) {
                player.selectedInventory = i;
                break;
            }
        }
        syncPlayerDerivedStats(player);
        popUps.push(new popUp("Equipped " + swordId, canvas.width / 2 + random(-60, 60), canvas.height / 2 + random(-40, 40), 34, 180));
        _invPlayPurchaseSfx();
    }
}

// Re-scaled to slower exponential economy
var PREMADE_SWORDS = [
    { id: "Long Sword",    cost: 650,    ownIdx: 0 },
    { id: "Penatrator",    cost: 4200,   ownIdx: 1 },
    { id: "Dagmor",        cost: 28000,  ownIdx: 8 },
    { id: "Dragon Slayer", cost: 260000, ownIdx: 9 }
];

function drawBlacksmithScene() {
    fill(44, 40, 38);
    rect(0, 0, canvas.width, canvas.height);

    // Clean top bar
    fill(30, 27, 26);
    rect(0, 0, canvas.width, 60);
    fill(0, 0, 0);
    rect(0, 60, canvas.width, 3);
    fill(255, 255, 255);
    textAlign("left");
    text("Blacksmith", 22, 39, 26);

    // Simple flat tabs right in the header row
    button(166, 13, 98, 34, blacksmithTab === "premade" ? [140, 82, 26] : [68, 56, 48], function() {
        blacksmithTab = "premade";
        blacksmithSelected = null;
        clicked = false;
    }, ["Premade", 14]);
    button(272, 13, 124, 34, blacksmithTab === "rotating" ? [140, 82, 26] : [68, 56, 48], function() {
        blacksmithTab = "rotating";
        blacksmithSelected = null;
        clicked = false;
    }, ["Rotating (5m)", 13]);
    button(404, 13, 110, 34, blacksmithTab === "weapons" ? [140, 82, 26] : [68, 56, 48], function() {
        blacksmithTab = "weapons";
        blacksmithSelected = null;
        clicked = false;
    }, ["Forge Gear", 13]);
    button(522, 13, 114, 34, blacksmithTab === "armor" ? [140, 82, 26] : [68, 56, 48], function() {
        blacksmithTab = "armor";
        blacksmithSelected = null;
        clicked = false;
    }, ["Forge Armor", 13]);
    var hasArtifactRecipes = typeof BLACKSMITH_RECIPES !== "undefined" && Array.isArray(BLACKSMITH_RECIPES.artifacts) && BLACKSMITH_RECIPES.artifacts.length > 0;
    if (hasArtifactRecipes) {
        button(644, 13, 100, 34, blacksmithTab === "artifacts" ? [140, 82, 26] : [68, 56, 48], function() {
            blacksmithTab = "artifacts";
            blacksmithSelected = null;
            clicked = false;
        }, ["Relics", 13]);
    }

    fill(245, 220, 105);
    textAlign("left");
    text("Gems: " + round(gems), hasArtifactRecipes ? 760 : 652, 37, 16);
    if (blacksmithTab === "rotating" && typeof getShopRotationCountdownText === "function") {
        fill(215, 195, 175);
        textAlign("right");
        text(getShopRotationCountdownText(), canvas.width - 24, 37, 15);
    }

    // Slim active-forging strip
    var contentTop = 82;
    if (player.blacksmithJob) {
        var job = player.blacksmithJob;
        var remMs = Math.max(0, job.finishAt - Date.now());
        var pct = constrain(1 - remMs / Math.max(1, job.durationMs), 0, 1);
        var barW = Math.min(620, canvas.width - 40);

        fill(0, 0, 0);
        rect(18, 74, barW + 4, 48);
        fill(34, 30, 28);
        rect(20, 76, barW, 44);
        drawItemIcon(28, 80, 36, job.itemId);

        if (remMs > 0) {
            fill(245, 200, 110);
            textAlign("left");
            text(job.itemId + "  (" + Math.ceil(remMs / 1000) + "s)", 74, 96, 15);
            fill(0, 0, 0);
            rect(74, 103, barW - 94, 10);
            fill(225, 125, 30);
            rect(76, 105, (barW - 98) * pct, 6);
        } else {
            fill(110, 240, 125);
            textAlign("left");
            text(job.itemId + " ready", 74, 104, 16);
            button(20 + barW - 122, 82, 110, 32, [45, 138, 55], function() {
                var res = collectBlacksmithJob(player);
                if (res.ok) {
                    _invPlayUpgradeSfx();
                } else {
                    popUps.push(new popUp(res.reason, canvas.width / 2, canvas.height / 2, 26, 140));
                }
                clicked = false;
            }, ["Collect", 15]);
        }
        contentTop = 138;
    }

    // Sub-category filter bar when forging gear (Swords / Wands / Bows / Shields / Tools)
    if (blacksmithTab === "weapons" && typeof BLACKSMITH_RECIPES !== "undefined" && BLACKSMITH_RECIPES.swords) {
        var subCats = [
            { id: "swords",  label: "Swords"  },
            { id: "wands",   label: "Wands"   },
            { id: "bows",    label: "Bows"    },
            { id: "shields", label: "Shields" },
            { id: "tools",   label: "Tools"   }
        ];
        for (var sc = 0; sc < subCats.length; sc++) {
            (function(cat, idx) {
                button(20 + idx * 96, contentTop - 4, 88, 28, blacksmithSubTab === cat.id ? [168, 98, 30] : [58, 50, 44], function() {
                    blacksmithSubTab = cat.id;
                    blacksmithSelected = null;
                    clicked = false;
                }, [cat.label, 13]);
            })(subCats[sc], sc);
        }
        contentTop += 38;
    }

    // Build item entries for current tab
    var entries = [];
    if (blacksmithTab === "premade") {
        for (var i = 0; i < PREMADE_SWORDS.length; i++) {
            entries.push({ kind: "premade", id: PREMADE_SWORDS[i].id, data: PREMADE_SWORDS[i] });
        }
    } else if (blacksmithTab === "rotating" && typeof getBlacksmithRotatingStock === "function") {
        var rotList = getBlacksmithRotatingStock();
        for (var i = 0; i < rotList.length; i++) {
            entries.push({ kind: "rotating", id: rotList[i].id, preRune: rotList[i].preRune, data: rotList[i] });
        }
        if (blacksmithSelected && blacksmithSelected.kind === "rotating" && !rotList.some(function(r) { return r.key === blacksmithSelected.data.key; })) {
            blacksmithSelected = null;
        }
    } else if (blacksmithTab === "artifacts" && hasArtifactRecipes) {
        var aList = BLACKSMITH_RECIPES.artifacts;
        for (var i = 0; i < aList.length; i++) {
            entries.push({ kind: "recipe", id: aList[i].id, data: aList[i] });
        }
    } else {
        var rList = [];
        if (blacksmithTab === "weapons") {
            rList = (BLACKSMITH_RECIPES[blacksmithSubTab]) ? BLACKSMITH_RECIPES[blacksmithSubTab] : BLACKSMITH_RECIPES.weapons;
        } else {
            rList = BLACKSMITH_RECIPES.armor;
        }
        for (var i = 0; i < rList.length; i++) {
            entries.push({ kind: "recipe", id: rList[i].id, data: rList[i] });
        }
    }

    // Left clean item grid
    var sidebarW = blacksmithSelected ? 290 : 0;
    var availW = canvas.width - 40 - (sidebarW ? sidebarW + 20 : 0);
    var cols = Math.max(1, Math.min(3, Math.floor((availW + 12) / 225)));
    var tileW = Math.min(260, Math.floor((availW - (cols - 1) * 12) / cols));
    var tileH = 50;
    var tileGap = 10;

    for (var i = 0; i < entries.length; i++) {
        var ent = entries[i];
        var col = i % cols;
        var row = Math.floor(i / cols);
        var tx = 20 + col * (tileW + tileGap);
        var ty = contentTop + row * (tileH + tileGap);
        if (ty + tileH > canvas.height - 70) continue;

        var isSel = blacksmithSelected && blacksmithSelected.id === ent.id;
        var isHover = mouseX >= tx && mouseX <= tx + tileW && mouseY >= ty && mouseY <= ty + tileH;
        if (isHover && clicked) {
            blacksmithSelected = ent;
            clicked = false;
        }

        fill(isSel ? 230 : 0, isSel ? 175 : 0, isSel ? 65 : 0);
        rect(tx - 2, ty - 2, tileW + 4, tileH + 4);
        fill(isSel ? 76 : (isHover ? 66 : 54), isSel ? 64 : (isHover ? 58 : 48), isSel ? 54 : (isHover ? 52 : 44));
        rect(tx, ty, tileW, tileH);

        drawItemIcon(tx + 10, ty + 6, 38, ent.id, ent.preRune);
        fill(255, 255, 255);
        textAlign("left");
        text(ent.id, tx + 58, ty + 31, 15);
    }

    // On-select Right Detail Sidebar
    if (blacksmithSelected) {
        var sx = canvas.width - sidebarW - 20;
        var sy = contentTop;
        var sh = Math.min(430, canvas.height - contentTop - 24);
        var itemId = blacksmithSelected.id;

        fill(0, 0, 0);
        rect(sx - 3, sy - 3, sidebarW + 6, sh + 6);
        fill(36, 33, 32);
        rect(sx, sy, sidebarW, sh);

        button(sx + sidebarW - 34, sy + 8, 26, 26, [80, 44, 44], function() {
            blacksmithSelected = null;
            clicked = false;
        }, ["X", 14]);

        drawItemIcon(sx + Math.round((sidebarW - 64) / 2), sy + 20, 64, itemId, blacksmithSelected.preRune);
        fill(255, 255, 255);
        textAlign("center");
        text(itemId, sx + sidebarW / 2, sy + 106, 20);

        fill(70, 64, 60);
        rect(sx + 18, sy + 118, sidebarW - 36, 2);

        // Simple stats for ALL weapon/tool/armor/artifact categories
        var cy = sy + 146;
        textAlign("left");
        if (typeof SWORD_STATS !== "undefined" && SWORD_STATS[itemId]) {
            fill(235, 225, 215);
            text("Damage: " + SWORD_STATS[itemId].dmg, sx + 22, cy, 16);
            cy += 26;
        } else if (_getWandDef(itemId)) {
            var wInfo = _getWandDef(itemId);
            fill(140, 206, 255);
            text("Wand DMG: " + (wInfo.dmg || wInfo.damage || 6), sx + 22, cy, 16);
            cy += 24;
            if (wInfo.manaCost) {
                fill(185, 195, 215);
                text("Mana: " + wInfo.manaCost, sx + 22, cy, 14);
                cy += 22;
            }
        } else if (_getBowDef(itemId)) {
            var bInfo = _getBowDef(itemId);
            fill(150, 236, 165);
            text("Bow DMG: " + (bInfo.dmg || bInfo.damage || 7), sx + 22, cy, 16);
            cy += 24;
            if (bInfo.staminaCost) {
                fill(235, 200, 115);
                text("Stamina: " + bInfo.staminaCost, sx + 22, cy, 14);
                cy += 22;
            }
        } else if (_getShieldDef(itemId)) {
            var sInfo = _getShieldDef(itemId);
            fill(245, 212, 128);
            text("Bash DMG: " + (sInfo.dmg || sInfo.bashDmg || 5), sx + 22, cy, 16);
            cy += 24;
            if (sInfo.blockDef || sInfo.defense) {
                fill(150, 232, 165);
                text("Block DEF: +" + (sInfo.blockDef || sInfo.defense), sx + 22, cy, 14);
                cy += 22;
            }
        } else if (_getArtifactDef(itemId)) {
            var aInfo = _getArtifactDef(itemId);
            fill(115, 232, 250);
            text("Artifact Slot", sx + 22, cy, 15);
            cy += 22;
            fill(220, 225, 235);
            text(aInfo.statLine || aInfo.desc || "Passive Relic", sx + 22, cy, 13);
            cy += 24;
        } else if (typeof TOOL_STATS !== "undefined" && TOOL_STATS[itemId]) {
            fill(235, 225, 215);
            text("Power: " + TOOL_STATS[itemId].power, sx + 22, cy, 16);
            cy += 26;
        } else if (typeof ARMOR_STATS !== "undefined" && ARMOR_STATS[itemId]) {
            fill(235, 225, 215);
            text("Defense: +" + ARMOR_STATS[itemId].defense, sx + 22, cy, 16);
            cy += 24;
            fill(185, 180, 175);
            text("Slot: " + ARMOR_STATS[itemId].slot, sx + 22, cy, 14);
            cy += 24;
        }

        cy += 8;
        if (blacksmithSelected.kind === "premade") {
            var pr = blacksmithSelected.data;
            var isOwned = owns[pr.ownIdx] != "0";
            fill(isOwned ? 120 : (gems >= pr.cost ? 245 : 230), isOwned ? 235 : (gems >= pr.cost ? 215 : 115), isOwned ? 130 : 100);
            text(isOwned ? "Owned" : ("Cost: " + pr.cost + " Gems"), sx + 22, cy, 16);

            button(sx + 22, sy + sh - 58, sidebarW - 44, 42, isOwned ? [62, 115, 62] : [132, 74, 22], function() {
                buyOrEquipPremadeSword(pr.id, pr.cost, pr.ownIdx);
                clicked = false;
            }, [isOwned ? "Equip" : "Buy", 17]);
        } else if (blacksmithSelected.kind === "rotating") {
            var rotEnt = blacksmithSelected.data;
            var soldOut = typeof _boughtRotatingBlacksmith !== "undefined" && _boughtRotatingBlacksmith[rotEnt.key];
            if (rotEnt.preRune && typeof RUNE_DEFS !== "undefined" && RUNE_DEFS[rotEnt.preRune]) {
                var rdc = RUNE_DEFS[rotEnt.preRune].color;
                fill(rdc[0], rdc[1], rdc[2]);
                text("Imbued: " + RUNE_DEFS[rotEnt.preRune].short, sx + 22, cy, 15);
                cy += 22;
                fill(195, 190, 195);
                text(RUNE_DEFS[rotEnt.preRune].statLine, sx + 22, cy, 12);
                cy += 26;
            }
            fill(soldOut ? 140 : (gems >= rotEnt.price ? 245 : 230), soldOut ? 190 : (gems >= rotEnt.price ? 215 : 115), soldOut ? 140 : 100);
            text(soldOut ? "Purchased" : ("Cost: " + rotEnt.price + " Gems"), sx + 22, cy, 16);

            button(sx + 22, sy + sh - 58, sidebarW - 44, 42, soldOut ? [72, 72, 72] : (gems >= rotEnt.price ? [132, 74, 22] : [86, 52, 48]), function() {
                if (typeof buyRotatingBlacksmithItem === "function") buyRotatingBlacksmithItem(rotEnt);
                clicked = false;
            }, [soldOut ? "Sold" : "Buy Now", 17]);
        } else {
            var rec = blacksmithSelected.data;
            var canAfford = !player.blacksmithJob && gems >= rec.gems;

            fill(190, 185, 180);
            text("Time: " + rec.durationSec + "s", sx + 22, cy, 14);
            cy += 24;

            fill(gems >= rec.gems ? 150 : 235, gems >= rec.gems ? 235 : 120, gems >= rec.gems ? 150 : 115);
            text("Gems: " + rec.gems, sx + 22, cy, 15);
            cy += 22;

            for (var mKey in rec.materials) {
                var have = getInventoryItemCount(player, mKey);
                var need = rec.materials[mKey];
                var ok = have >= need;
                if (!ok) canAfford = false;
                fill(ok ? 150 : 235, ok ? 235 : 120, ok ? 150 : 115);
                text(mKey + ": " + have + " / " + need, sx + 22, cy, 15);
                cy += 22;
            }

            var btnLabel = player.blacksmithJob ? "Busy" : "Forge";
            var btnCol = player.blacksmithJob ? [72, 72, 72] : (canAfford ? [146, 80, 22] : [86, 52, 48]);
            button(sx + 22, sy + sh - 58, sidebarW - 44, 42, btnCol, function() {
                var res = startBlacksmithJob(player, rec);
                if (res.ok) {
                    _invPlayPurchaseSfx();
                } else {
                    popUps.push(new popUp(res.reason, canvas.width / 2, canvas.height / 2, 26, 140));
                }
                clicked = false;
            }, [btnLabel, 17]);
        }
    }

    // Back button
    button(20, canvas.height - 58, 106, 44, [102, 51, 0], function() {
        blacksmithSelected = null;
        scene = "adventure";
        _invPlayPurchaseSfx();
        clicked = false;
    }, ["Back", 17]);

    for (var i = popUps.length - 1; i >= 0; i--) {
        popUps[i].draw();
        popUps[i].update();
        if (popUps[i].lifeTime <= 0) popUps.splice(i, 1);
    }
}

// Mirror key exports onto window if distinct
if (typeof window !== "undefined" && window && window !== (typeof globalThis !== "undefined" ? globalThis : null)) {
    window.drawItemIcon = drawItemIcon;
    window.drawEmptyArmorSilhouette = drawEmptyArmorSilhouette;
    window.drawInventoryOverlay = drawInventoryOverlay;
    window.drawClassSelectOverlay = drawClassSelectOverlay;
    window.selectStarterClass = selectStarterClass;
    window.isClassSelectOpen = isClassSelectOpen;
    window.CLASS_PICKER_CARDS = CLASS_PICKER_CARDS;
    window.drawMerchantScene = drawMerchantScene;
    window.getItemSellPrice = getItemSellPrice;
    window.sellInventorySlot = sellInventorySlot;
    window.drawStorageScene = drawStorageScene;
    window.savePlayerStorageSlots = savePlayerStorageSlots;
    window.transferItemToStorage = transferItemToStorage;
    window.transferItemFromStorage = transferItemFromStorage;
    window.drawBlacksmithScene = drawBlacksmithScene;
    window.PREMADE_SWORDS = PREMADE_SWORDS;
}
