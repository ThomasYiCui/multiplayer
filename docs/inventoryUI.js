// =========================================================
// MINECRAFT-STYLE DRAG-AND-DROP INVENTORY & BLACKSMITH UI
// =========================================================

var blacksmithTab = "premade"; // "premade" | "weapons" | "armor"
var blacksmithSelected = null; // { kind: "premade"|"recipe", id, data }

var invDrag = {
    item: null,
    fromGroup: null,
    fromIndex: null,
    startX: 0,
    startY: 0,
    movedFar: false
};

// ---------------------------------------------------------
// 1. SIMPLE 1.0-STYLE GEOMETRIC ITEM ICONS
// ---------------------------------------------------------

function drawItemIcon(ix, iy, size, itemId, runeId) {
    if (!itemId) return;
    var cx = ix + size / 2;
    var cy = iy + size / 2;

    // Enchant Runes (outlined diamond rune tablet)
    if (typeof RUNE_DEFS !== "undefined" && RUNE_DEFS[itemId]) {
        var rc = RUNE_DEFS[itemId].color;
        if (typeof drawRotatedBox === "function") {
            drawRotatedBox(cx, cy, size * 0.56, size * 0.56, Math.PI / 4, [52, 48, 66], 1, 2.5, 0);
            drawRotatedBox(cx, cy, size * 0.30, size * 0.30, Math.PI / 4, rc, 1, 2, 0);
        } else {
            fill(0, 0, 0);
            rect(ix + 6, iy + 6, size - 12, size - 12);
            fill(rc[0], rc[1], rc[2]);
            rect(ix + 10, iy + 10, size - 20, size - 20);
        }
        return;
    }

    // Usable Consumables (Bandages & Potions)
    if (typeof CONSUMABLE_ITEMS !== "undefined" && CONSUMABLE_ITEMS[itemId]) {
        var cDef = CONSUMABLE_ITEMS[itemId];
        if (cDef.kind === "bandage") {
            fill(0, 0, 0);
            rect(ix + size * 0.16, iy + size * 0.28, size * 0.68, size * 0.44);
            fill(cDef.color[0], cDef.color[1], cDef.color[2]);
            rect(ix + size * 0.21, iy + size * 0.33, size * 0.58, size * 0.34);
            fill(cDef.accent[0], cDef.accent[1], cDef.accent[2]);
            rect(cx - size * 0.13, cy - size * 0.04, size * 0.26, size * 0.08);
            rect(cx - size * 0.04, cy - size * 0.13, size * 0.08, size * 0.26);
        } else {
            // Crisp geometric potion flask
            fill(0, 0, 0);
            rect(cx - size * 0.13, iy + size * 0.12, size * 0.26, size * 0.18);
            ellipse(cx, cy + size * 0.12, size * 0.31, size * 0.29, 0);
            fill(140, 92, 48);
            rect(cx - size * 0.08, iy + size * 0.15, size * 0.16, size * 0.11);
            fill(cDef.color[0], cDef.color[1], cDef.color[2]);
            ellipse(cx, cy + size * 0.12, size * 0.25, size * 0.23, 0);
            fill(cDef.accent[0], cDef.accent[1], cDef.accent[2]);
            rect(cx - size * 0.12, cy + size * 0.02, size * 0.09, size * 0.09);
        }
        return;
    }

    // Helper for enchanted gear corner gem badge
    function drawRuneBadge() {
        if (runeId && typeof RUNE_DEFS !== "undefined" && RUNE_DEFS[runeId]) {
            var bc = RUNE_DEFS[runeId].color;
            fill(0, 0, 0);
            ellipse(ix + size - 5, iy + 6, 5.5, 5.5, 0);
            fill(bc[0], bc[1], bc[2]);
            ellipse(ix + size - 5, iy + 6, 3.8, 3.8, 0);
        }
    }

    // Stackable Resources
    if (RESOURCE_ITEMS[itemId]) {
        var rc = RESOURCE_ITEMS[itemId].color;
        fill(0, 0, 0);
        rect(ix + 3, iy + 3, size - 6, size - 6);
        if (itemId === "Wood") {
            fill(rc[0], rc[1], rc[2]);
            rect(ix + 5, iy + size * 0.25, size - 10, size * 0.5);
        } else if (itemId === "Stone") {
            fill(rc[0], rc[1], rc[2]);
            rect(ix + 5, iy + 5, size - 10, size - 10);
        } else {
            fill(100, 100, 106);
            rect(ix + 5, iy + 5, size - 10, size - 10);
            fill(rc[0], rc[1], rc[2]);
            rect(ix + 10, iy + 10, size - 20, size - 20);
        }
        return;
    }

    // Swords
    if (SWORD_STATS[itemId]) {
        var sw = SWORD_STATS[itemId];
        var bc = sw.bladeCol;
        var hc = sw.handleCol;
        strokeWeight(8);
        stroke(0, 0, 0);
        line(ix + size * 0.26, iy + size * 0.74, ix + size * 0.82, iy + size * 0.18);
        strokeWeight(5);
        stroke(bc[0], bc[1], bc[2]);
        line(ix + size * 0.3, iy + size * 0.7, ix + size * 0.8, iy + size * 0.2);
        strokeWeight(5);
        stroke(hc[0], hc[1], hc[2]);
        line(ix + size * 0.18, iy + size * 0.82, ix + size * 0.36, iy + size * 0.64);
        strokeWeight(4);
        stroke(0, 0, 0);
        line(ix + size * 0.24, iy + size * 0.54, ix + size * 0.46, iy + size * 0.76);
        drawRuneBadge();
        return;
    }

    // Pickaxe & Axe Tools
    if (TOOL_STATS[itemId]) {
        var tl = TOOL_STATS[itemId];
        strokeWeight(6);
        stroke(0, 0, 0);
        line(ix + size * 0.2, iy + size * 0.8, ix + size * 0.74, iy + size * 0.26);
        strokeWeight(3.5);
        stroke(tl.handleCol[0], tl.handleCol[1], tl.handleCol[2]);
        line(ix + size * 0.2, iy + size * 0.8, ix + size * 0.74, iy + size * 0.26);

        if (tl.kind === "pickaxe") {
            strokeWeight(7);
            stroke(0, 0, 0);
            line(ix + size * 0.44, iy + size * 0.18, ix + size * 0.82, iy + size * 0.56);
            strokeWeight(4.5);
            stroke(tl.headCol[0], tl.headCol[1], tl.headCol[2]);
            line(ix + size * 0.44, iy + size * 0.18, ix + size * 0.82, iy + size * 0.56);
        } else {
            fill(0, 0, 0);
            rect(ix + size * 0.52, iy + size * 0.14, size * 0.34, size * 0.32);
            fill(tl.headCol[0], tl.headCol[1], tl.headCol[2]);
            rect(ix + size * 0.55, iy + size * 0.17, size * 0.28, size * 0.26);
        }
        drawRuneBadge();
        return;
    }

    // 3-Slot Armor Pieces (Helmet, Chestplate, Leggings)
    if (ARMOR_STATS[itemId]) {
        var ar = ARMOR_STATS[itemId];
        var ac = ar.color;
        if (ar.slot === "helmet") {
            fill(0, 0, 0);
            arc(cx, cy + 5, size * 0.38, size * 0.34, -Math.PI, 0);
            rect(cx - size * 0.16, cy - 2, size * 0.32, size * 0.24);
            fill(ac[0], ac[1], ac[2]);
            arc(cx, cy + 3, size * 0.32, size * 0.28, -Math.PI, 0);
            rect(cx - size * 0.1, cy - 1, size * 0.2, size * 0.18);
        } else if (ar.slot === "chestplate") {
            fill(0, 0, 0);
            rect(cx - size * 0.36, cy - size * 0.32, size * 0.72, size * 0.24);
            rect(cx - size * 0.24, cy - size * 0.32, size * 0.48, size * 0.66);
            fill(ac[0], ac[1], ac[2]);
            rect(cx - size * 0.32, cy - size * 0.28, size * 0.64, size * 0.17);
            rect(cx - size * 0.2, cy - size * 0.28, size * 0.4, size * 0.58);
        } else {
            fill(0, 0, 0);
            rect(cx - size * 0.26, cy - size * 0.32, size * 0.52, size * 0.24);
            rect(cx - size * 0.26, cy - size * 0.12, size * 0.22, size * 0.48);
            rect(cx + size * 0.04, cy - size * 0.12, size * 0.22, size * 0.48);
            fill(ac[0], ac[1], ac[2]);
            rect(cx - size * 0.22, cy - size * 0.28, size * 0.44, size * 0.18);
            rect(cx - size * 0.22, cy - size * 0.12, size * 0.15, size * 0.42);
            rect(cx + size * 0.07, cy - size * 0.12, size * 0.15, size * 0.42);
        }
        drawRuneBadge();
        return;
    }

    // Ring of Slimes
    if (isRingItem(itemId)) {
        strokeWeight(5);
        stroke(0, 0, 0);
        eEllipse(cx, cy, size * 0.26, size * 0.26, 0);
        strokeWeight(3);
        stroke(30, 100, 240);
        eEllipse(cx, cy, size * 0.26, size * 0.26, 0);
    }
}

function drawEmptyArmorSilhouette(x, y, size, slotType) {
    var cx = x + size / 2;
    var cy = y + size / 2;
    fill(110, 110, 118, 0.55);
    if (slotType === "helmet") {
        arc(cx, cy + 4, size * 0.32, size * 0.28, -Math.PI, 0);
        rect(cx - size * 0.1, cy, size * 0.2, size * 0.16);
    } else if (slotType === "chestplate") {
        rect(cx - size * 0.3, cy - size * 0.26, size * 0.6, size * 0.16);
        rect(cx - size * 0.19, cy - size * 0.26, size * 0.38, size * 0.54);
    } else {
        rect(cx - size * 0.21, cy - size * 0.26, size * 0.42, size * 0.16);
        rect(cx - size * 0.21, cy - size * 0.1, size * 0.14, size * 0.38);
        rect(cx + size * 0.07, cy - size * 0.1, size * 0.14, size * 0.38);
    }
}

// ---------------------------------------------------------
// 2. MINECRAFT-STYLE DRAG-AND-DROP INVENTORY OVERLAY
// ---------------------------------------------------------

function getSlotValue(group, index) {
    if (group === "armor") return player.armorSlots[index] || null;
    if (group === "hotbar") return player.hotbarSlots[index] || null;
    return player.invSlots[index] || null;
}

function setSlotValue(group, index, val) {
    if (group === "armor") player.armorSlots[index] = val || null;
    else if (group === "hotbar") player.hotbarSlots[index] = val || null;
    else player.invSlots[index] = val || null;
}

function canAcceptInSlot(slotDesc, item) {
    if (!item) return true;
    if (slotDesc.group === "armor") {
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
        addItemToPlayerInventory(player, invDrag.item.id, invDrag.item.qty || 1, false);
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

    // Unequip armor -> move to first empty main inventory slot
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

    // Empty target slot -> place cleanly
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

    // Merge identical stackable resources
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

    // Swap items cleanly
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

    // Drag-release swap: verify origin slot can hold targetItem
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
    var slotSize = 52;
    var gap = 8;
    var pw = 560;
    var ph = 568;
    var px = Math.round((canvas.width - pw) / 2);
    var py = Math.round((canvas.height - ph) / 2);
    var slots = [];

    // 3 Armor Slots (Top-Left: Helmet, Chestplate, Leggings)
    var armorKeys = ["helmet", "chestplate", "leggings"];
    var armorLabels = ["Helmet", "Chest", "Legs"];
    for (var a = 0; a < 3; a++) {
        slots.push({
            group: "armor",
            index: armorKeys[a],
            label: armorLabels[a],
            x: px + 26,
            y: py + 58 + a * (slotSize + 6),
            w: slotSize,
            h: slotSize
        });
    }

    // 5x3 Main Inventory Grid + 5 extra (6 cols x 3 rows = 18? Let's do 5 cols x 4 rows = 20 clean!)
    // Actually 5 cols x 3 rows + 5 = 20 -> 4 rows of 48px = 216px!
    // Let's use 5 cols x 4 rows of 48px slots: 4 * 54 = 216px!
    var invSlotSize = 48;
    var invGap = 7;
    var gridW = 5 * invSlotSize + 4 * invGap;
    var gridStartX = px + Math.round((pw - gridW) / 2);
    var gridStartY = py + 242;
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

    // 6 Hotbar Slots (Bottom row — Swords, Tools, Ring & Potions/Bandages!)
    var hbCount = (player && player.hotbarSlots) ? player.hotbarSlots.length : 6;
    var hbW = hbCount * invSlotSize + (hbCount - 1) * invGap;
    var hbStartX = px + Math.round((pw - hbW) / 2);
    var hbY = py + 474;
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

    return { px: px, py: py, pw: pw, ph: ph, slots: slots, gridStartY: gridStartY, hbY: hbY };
}

function drawInventoryOverlay() {
    if (!inventoryOpen) {
        if (invDrag.item) returnDraggedItemToOrigin();
        return;
    }

    var lay = getCleanInventoryLayout();
    var px = lay.px;
    var py = lay.py;
    var pw = lay.pw;
    var ph = lay.ph;
    var slots = lay.slots;

    // Dim backdrop
    fill(0, 0, 0, 0.55);
    rect(0, 0, canvas.width, canvas.height);

    // Main panel frame (simple flat Adventure Game 1.0 borders)
    fill(0, 0, 0);
    rect(px - 4, py - 4, pw + 8, ph + 8);
    fill(62, 62, 68);
    rect(px, py, pw, ph);

    // Header
    fill(38, 38, 44);
    rect(px, py, pw, 44);
    fill(0, 0, 0);
    rect(px, py + 44, pw, 3);
    fill(255, 255, 255);
    textAlign("left");
    text("Inventory", px + 16, py + 29, 22);

    button(px + pw - 38, py + 7, 28, 28, [130, 45, 45], function() {
        cancelInventoryDrag();
        inventoryOpen = false;
    }, ["X", 16]);

    // Character Preview Box next to the 3 armor slots
    var prevX = px + 92;
    var prevY = py + 58;
    var prevW = 148;
    var prevH = 168;
    fill(0, 0, 0);
    rect(prevX - 2, prevY - 2, prevW + 4, prevH + 4);
    fill(42, 46, 52);
    rect(prevX, prevY, prevW, prevH);

    // Draw live player preview wearing actual Helmet, Chestplate, Leggings!
    var charWorldX = cam.x + prevX + prevW / 2;
    var charWorldY = cam.y + prevY + prevH / 2 - 4;
    fill(0, 0, 0);
    ellipse(prevX + prevW / 2, prevY + prevH / 2 - 4, 27, 27, 0);
    fill(255, 200, 155);
    ellipse(prevX + prevW / 2, prevY + prevH / 2 - 4, 24, 24, 0);
    if (typeof drawPlayerArmor === "function") {
        drawPlayerArmor(charWorldX, charWorldY, player.armorSlots);
    }
    fill(210, 210, 220);
    textAlign("center");
    text("Lv." + round(player.upgrades), prevX + prevW / 2, prevY + prevH - 12, 14);

    // Stats & Controls summary box (Top-Right)
    var statX = px + 256;
    var statY = py + 58;
    var statW = pw - 282;
    var statH = 168;
    fill(0, 0, 0);
    rect(statX - 2, statY - 2, statW + 4, statH + 4);
    fill(48, 48, 54);
    rect(statX, statY, statW, statH);

    fill(255, 255, 255);
    textAlign("left");
    text("Equipment Stats", statX + 12, statY + 24, 17);
    fill(140, 230, 140);
    text("Defense (DEF): " + round(player.armorPoint || 0), statX + 12, statY + 50, 15);
    fill(245, 175, 110);
    text("Sword DMG: " + (isSwordItem(player.inventory[player.selectedInventory]) ? player.weponDamage : "-"), statX + 12, statY + 72, 15);
    fill(245, 220, 100);
    text("Gems: " + round(gems), statX + 12, statY + 94, 15);
    fill(195, 195, 205);
    text("Drag & drop items to", statX + 12, statY + 124, 13);
    text("rearrange or equip armor.", statX + 12, statY + 141, 13);
    text("Shift+Click to quick-move.", statX + 12, statY + 158, 13);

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
            // Minecraft click-to-place / swap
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
    fill(220, 220, 225);
    textAlign("left");
    text("Storage", px + 142, lay.gridStartY - 6, 14);
    text("Hotbar [1 - 6]", px + 118, lay.hbY - 6, 14);

    // Render every slot
    for (var i = 0; i < slots.length; i++) {
        var sl = slots[i];
        var isHover = hoveredSlot === sl;
        var item = getSlotValue(sl.group, sl.index);
        var isSelectedHotbar = sl.group === "hotbar" && player.selectedInventory === sl.index;

        fill(0, 0, 0);
        rect(sl.x - 2, sl.y - 2, sl.w + 4, sl.h + 4);

        if (isHover) {
            if (invDrag.item && !canAcceptInSlot(sl, invDrag.item)) fill(135, 55, 55);
            else fill(108, 108, 118);
        } else if (isSelectedHotbar) {
            fill(94, 116, 94);
        } else {
            fill(76, 76, 84);
        }
        rect(sl.x, sl.y, sl.w, sl.h);

        if (item) {
            drawItemIcon(sl.x + 4, sl.y + 4, sl.w - 8, item.id, item.rune);
            if (item.qty > 1) {
                fill(0, 0, 0, 0.7);
                rect(sl.x + sl.w - 22, sl.y + sl.h - 16, 20, 14);
                fill(255, 255, 255);
                textAlign("right");
                text(String(item.qty), sl.x + sl.w - 3, sl.y + sl.h - 4, 12);
            }
        } else if (sl.group === "armor") {
            drawEmptyArmorSilhouette(sl.x + 4, sl.y + 4, sl.w - 8, sl.index);
        }

        if (sl.label) {
            fill(210, 210, 215, 0.85);
            textAlign("left");
            text(sl.label, sl.x + 3, sl.y + 12, 10);
        }
    }

    // Bottom tooltip bar
    fill(38, 38, 44);
    rect(px, py + ph - 38, pw, 38);
    fill(0, 0, 0);
    rect(px, py + ph - 40, pw, 2);

    var tipItem = invDrag.item || (hoveredSlot ? getSlotValue(hoveredSlot.group, hoveredSlot.index) : null);
    fill(240, 240, 245);
    textAlign("left");
    if (tipItem) {
        text(tipItem.id + (tipItem.qty > 1 ? " (x" + tipItem.qty + ")" : "") + " — " + getItemDescription(tipItem.id, tipItem.rune), px + 14, py + ph - 14, 12);
    } else if (hoveredSlot && hoveredSlot.group === "armor") {
        text("Armor Slot (" + hoveredSlot.index + ") — Drag a " + hoveredSlot.index + " here to equip.", px + 14, py + ph - 14, 13);
    } else {
        text("Press [I] or [Esc] to close inventory.", px + 14, py + ph - 14, 13);
    }

    // Draw floating dragged item attached to cursor
    if (invDrag.item) {
        drawItemIcon(mouseX - 22, mouseY - 22, 44, invDrag.item.id, invDrag.item.rune);
        if (invDrag.item.qty > 1) {
            fill(0, 0, 0, 0.8);
            rect(mouseX + 2, mouseY + 6, 22, 15);
            fill(255, 255, 255);
            textAlign("right");
            text(String(invDrag.item.qty), mouseX + 22, mouseY + 18, 13);
        }
    }
}

// ---------------------------------------------------------
// 3. BLISKANA THE BLACKSMITH UI (PREMADE + TIMED CUSTOM FORGE)
// ---------------------------------------------------------

function buyOrEquipPremadeSword(swordId, cost, ownIdx) {
    if (owns[ownIdx] == "0") {
        if (gems >= cost) {
            changeGems(-cost);
            owns[ownIdx] = "1";
            addItemToPlayerInventory(player, swordId, 1, true);
            popUps.push(new popUp("Purchased " + swordId, canvas.width / 2 + random(-80, 80), canvas.height / 2 + random(-40, 40), 34, 220));
            buy.play();
        } else {
            popUps.push(new popUp("Not enough Gems!", canvas.width / 2, canvas.height / 3, 30, 150));
        }
    } else {
        if (!playerHasItemAnywhere(player, swordId)) {
            addItemToPlayerInventory(player, swordId, 1, true);
        }
        // Also select it if already in hotbar
        for (var i = 0; i < 4; i++) {
            if (player.hotbarSlots[i] && player.hotbarSlots[i].id === swordId) {
                player.selectedInventory = i;
                break;
            }
        }
        syncPlayerDerivedStats(player);
        popUps.push(new popUp("Equipped " + swordId, canvas.width / 2 + random(-60, 60), canvas.height / 2 + random(-40, 40), 34, 180));
        buy.play();
    }
}

var PREMADE_SWORDS = [
    { id: "Long Sword",    cost: 350,   ownIdx: 0 },
    { id: "Penatrator",    cost: 1400,  ownIdx: 1 },
    { id: "Dagmor",        cost: 4500,  ownIdx: 8 },
    { id: "Dragon Slayer", cost: 28000, ownIdx: 9 }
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

    // 4 simple flat tabs right in the header row
    button(176, 13, 108, 34, blacksmithTab === "premade" ? [140, 82, 26] : [68, 56, 48], function() {
        blacksmithTab = "premade";
        blacksmithSelected = null;
    }, ["Premade", 15]);
    button(294, 13, 132, 34, blacksmithTab === "rotating" ? [140, 82, 26] : [68, 56, 48], function() {
        blacksmithTab = "rotating";
        blacksmithSelected = null;
    }, ["Rotating (5m)", 14]);
    button(436, 13, 120, 34, blacksmithTab === "weapons" ? [140, 82, 26] : [68, 56, 48], function() {
        blacksmithTab = "weapons";
        blacksmithSelected = null;
    }, ["Forge Gear", 14]);
    button(566, 13, 124, 34, blacksmithTab === "armor" ? [140, 82, 26] : [68, 56, 48], function() {
        blacksmithTab = "armor";
        blacksmithSelected = null;
    }, ["Forge Armor", 14]);

    fill(245, 220, 105);
    textAlign("left");
    text("Gems: " + round(gems), 710, 37, 17);
    if (blacksmithTab === "rotating" && typeof getShopRotationCountdownText === "function") {
        fill(215, 195, 175);
        textAlign("right");
        text(getShopRotationCountdownText(), canvas.width - 24, 37, 15);
    }

    // Slim active-forging strip (ONLY rendered when Bliskana is actively working on an item)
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
                    buy.play();
                } else {
                    popUps.push(new popUp(res.reason, canvas.width / 2, canvas.height / 2, 26, 140));
                }
            }, ["Collect", 15]);
        }
        contentTop = 138;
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
    } else {
        var rList = blacksmithTab === "weapons" ? BLACKSMITH_RECIPES.weapons : BLACKSMITH_RECIPES.armor;
        for (var i = 0; i < rList.length; i++) {
            entries.push({ kind: "recipe", id: rList[i].id, data: rList[i] });
        }
    }

    // Left clean item grid (just icon + name — no stat spam!)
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

    // On-select Right Detail Sidebar (ONLY appears when an item is selected!)
    if (blacksmithSelected) {
        var sx = canvas.width - sidebarW - 20;
        var sy = contentTop;
        var sh = Math.min(430, canvas.height - contentTop - 24);
        var itemId = blacksmithSelected.id;

        fill(0, 0, 0);
        rect(sx - 3, sy - 3, sidebarW + 6, sh + 6);
        fill(36, 33, 32);
        rect(sx, sy, sidebarW, sh);

        // Close sidebar button
        button(sx + sidebarW - 34, sy + 8, 26, 26, [80, 44, 44], function() {
            blacksmithSelected = null;
        }, ["X", 14]);

        // Icon + Name
        drawItemIcon(sx + Math.round((sidebarW - 64) / 2), sy + 20, 64, itemId, blacksmithSelected.preRune);
        fill(255, 255, 255);
        textAlign("center");
        text(itemId, sx + sidebarW / 2, sy + 106, 20);

        fill(70, 64, 60);
        rect(sx + 18, sy + 118, sidebarW - 36, 2);

        // Simple stats (only the 1-2 numbers that matter)
        var cy = sy + 146;
        textAlign("left");
        if (SWORD_STATS[itemId]) {
            fill(235, 225, 215);
            text("Damage: " + SWORD_STATS[itemId].dmg, sx + 22, cy, 16);
            cy += 26;
        } else if (TOOL_STATS[itemId]) {
            fill(235, 225, 215);
            text("Power: " + TOOL_STATS[itemId].power, sx + 22, cy, 16);
            cy += 26;
        } else if (ARMOR_STATS[itemId]) {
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
            }, [isOwned ? "Equip" : "Buy", 17]);
        } else if (blacksmithSelected.kind === "rotating") {
            var rotEnt = blacksmithSelected.data;
            var soldOut = typeof _boughtRotatingBlacksmith !== "undefined" && _boughtRotatingBlacksmith[rotEnt.key];
            if (rotEnt.preRune && RUNE_DEFS[rotEnt.preRune]) {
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
                    buy.play();
                } else {
                    popUps.push(new popUp(res.reason, canvas.width / 2, canvas.height / 2, 26, 140));
                }
            }, [btnLabel, 17]);
        }
    }

    // Back button
    button(20, canvas.height - 58, 106, 44, [102, 51, 0], function() {
        blacksmithSelected = null;
        scene = "adventure";
        buy.play();
    }, ["Back", 17]);

    for (var i = popUps.length - 1; i >= 0; i--) {
        popUps[i].draw();
        popUps[i].update();
        if (popUps[i].lifeTime <= 0) popUps.splice(i, 1);
    }
}
