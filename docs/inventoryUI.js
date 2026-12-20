// =========================================================
// MINECRAFT-STYLE DRAG-AND-DROP INVENTORY & BLACKSMITH UI
// =========================================================

var blacksmithTab = "premade"; // "premade" | "weapons" | "armor"
var blacksmithScroll = 0;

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

function drawItemIcon(ix, iy, size, itemId) {
    if (!itemId) return;
    var cx = ix + size / 2;
    var cy = iy + size / 2;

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
        // Blade diagonal from bottom-left to top-right
        strokeWeight(8);
        stroke(0, 0, 0);
        line(ix + size * 0.26, iy + size * 0.74, ix + size * 0.82, iy + size * 0.18);
        strokeWeight(5);
        stroke(bc[0], bc[1], bc[2]);
        line(ix + size * 0.3, iy + size * 0.7, ix + size * 0.8, iy + size * 0.2);
        // Handle & guard
        strokeWeight(5);
        stroke(hc[0], hc[1], hc[2]);
        line(ix + size * 0.18, iy + size * 0.82, ix + size * 0.36, iy + size * 0.64);
        strokeWeight(4);
        stroke(0, 0, 0);
        line(ix + size * 0.24, iy + size * 0.54, ix + size * 0.46, iy + size * 0.76);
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
            // Simple axe head block
            fill(0, 0, 0);
            rect(ix + size * 0.52, iy + size * 0.14, size * 0.34, size * 0.32);
            fill(tl.headCol[0], tl.headCol[1], tl.headCol[2]);
            rect(ix + size * 0.55, iy + size * 0.17, size * 0.28, size * 0.26);
        }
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
            // Leggings
            fill(0, 0, 0);
            rect(cx - size * 0.26, cy - size * 0.32, size * 0.52, size * 0.24);
            rect(cx - size * 0.26, cy - size * 0.12, size * 0.22, size * 0.48);
            rect(cx + size * 0.04, cy - size * 0.12, size * 0.22, size * 0.48);
            fill(ac[0], ac[1], ac[2]);
            rect(cx - size * 0.22, cy - size * 0.28, size * 0.44, size * 0.18);
            rect(cx - size * 0.22, cy - size * 0.12, size * 0.15, size * 0.42);
            rect(cx + size * 0.07, cy - size * 0.12, size * 0.15, size * 0.42);
        }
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

    // 4 Hotbar Slots (Bottom row, below 242 + 4*55 = 462)
    var hbW = 4 * invSlotSize + 3 * invGap;
    var hbStartX = px + Math.round((pw - hbW) / 2);
    var hbY = py + 474;
    for (var h = 0; h < 4; h++) {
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
    text("Hotbar [1 - 4]", px + 168, lay.hbY - 6, 14);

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
            drawItemIcon(sl.x + 4, sl.y + 4, sl.w - 8, item.id);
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
        text(tipItem.id + (tipItem.qty > 1 ? " (x" + tipItem.qty + ")" : "") + " — " + getItemDescription(tipItem.id), px + 14, py + ph - 14, 13);
    } else if (hoveredSlot && hoveredSlot.group === "armor") {
        text("Armor Slot (" + hoveredSlot.index + ") — Drag a " + hoveredSlot.index + " here to equip.", px + 14, py + ph - 14, 13);
    } else {
        text("Press [I] or [Esc] to close inventory.", px + 14, py + ph - 14, 13);
    }

    // Draw floating dragged item attached to cursor
    if (invDrag.item) {
        drawItemIcon(mouseX - 22, mouseY - 22, 44, invDrag.item.id);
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

function drawBlacksmithScene() {
    fill(44, 38, 36);
    rect(0, 0, canvas.width, canvas.height);

    // Header
    fill(28, 24, 24);
    rect(0, 0, canvas.width, 64);
    fill(0, 0, 0);
    rect(0, 64, canvas.width, 3);
    fill(255, 255, 255);
    textAlign("left");
    text("Bliskana the Blacksmith", 20, 42, 28);

    // 3 Clean Tabs: Premade Swords | Forge Weapons & Tools | Forge Armor
    var tabY = 78;
    button(20, tabY, 210, 40, blacksmithTab === "premade" ? [142, 82, 24] : [82, 54, 32], function() {
        blacksmithTab = "premade";
    }, ["Premade Swords", 16]);
    button(242, tabY, 230, 40, blacksmithTab === "weapons" ? [142, 82, 24] : [82, 54, 32], function() {
        blacksmithTab = "weapons";
    }, ["Forge Weapons & Tools", 16]);
    button(484, tabY, 180, 40, blacksmithTab === "armor" ? [142, 82, 24] : [82, 54, 32], function() {
        blacksmithTab = "armor";
    }, ["Forge Armor", 16]);

    // Active Blacksmith Job Banner (Timer + Progress Bar + Collect Button!)
    var jobY = 130;
    var jobW = canvas.width - 40;
    fill(0, 0, 0);
    rect(18, jobY - 2, jobW + 4, 62);
    fill(36, 32, 32);
    rect(20, jobY, jobW, 58);

    if (!player.blacksmithJob) {
        fill(220, 215, 205);
        textAlign("left");
        text("Bliskana: \"Buy one of my premade blades, or bring me Ores, Wood & Gems and I'll forge custom gear!\"", 36, jobY + 35, 16);
    } else {
        var job = player.blacksmithJob;
        var now = Date.now();
        var remMs = Math.max(0, job.finishAt - now);
        var pct = constrain(1 - remMs / Math.max(1, job.durationMs), 0, 1);

        drawItemIcon(30, jobY + 7, 44, job.itemId);
        if (remMs > 0) {
            fill(255, 200, 100);
            textAlign("left");
            text("Forging " + job.itemId + "... " + Math.ceil(remMs / 1000) + "s remaining (you can explore and come back!)", 86, jobY + 24, 17);
            // Progress bar
            fill(0, 0, 0);
            rect(86, jobY + 33, Math.min(460, jobW - 120), 16);
            fill(230, 120, 30);
            rect(88, jobY + 35, (Math.min(460, jobW - 120) - 4) * pct, 12);
        } else {
            fill(100, 245, 120);
            textAlign("left");
            text(job.itemId + " is FINISHED and ready to pick up!", 86, jobY + 35, 19);
            button(canvas.width - 250, jobY + 9, 215, 40, [42, 138, 52], function() {
                var res = collectBlacksmithJob(player);
                if (res.ok) {
                    buy.play();
                    popUps.push(new popUp("Collected " + res.itemId + "!", canvas.width / 2, canvas.height / 2, 36, 220));
                } else {
                    popUps.push(new popUp(res.reason, canvas.width / 2, canvas.height / 2, 28, 160));
                }
            }, ["Collect " + job.itemId, 16]);
        }
    }

    // Tab Body
    var bodyY = 206;
    if (blacksmithTab === "premade") {
        var premades = [
            { id: "Long Sword",    cost: 500,      ownIdx: 0 },
            { id: "Penatrator",    cost: 10000,    ownIdx: 1 },
            { id: "Dagmor",        cost: 100000,   ownIdx: 8 },
            { id: "Dragon Slayer", cost: 15000000, ownIdx: 9 }
        ];
        var colW = Math.floor((canvas.width - 60) / 2);
        for (var i = 0; i < premades.length; i++) {
            var pr = premades[i];
            var col = i % 2;
            var row = Math.floor(i / 2);
            var cx = 20 + col * (colW + 20);
            var cy = bodyY + row * 92;
            var isOwned = owns[pr.ownIdx] != "0";
            var st = SWORD_STATS[pr.id];

            fill(0, 0, 0);
            rect(cx - 2, cy - 2, colW + 4, 80);
            fill(58, 48, 42);
            rect(cx, cy, colW, 76);
            drawItemIcon(cx + 12, cy + 14, 48, pr.id);

            fill(255, 255, 255);
            textAlign("left");
            text(pr.id + "  (DMG " + st.dmg + " • KB " + st.kb + ")", cx + 72, cy + 28, 17);
            fill(215, 210, 200);
            text(st.desc, cx + 72, cy + 52, 13);

            (function(item) {
                button(cx + colW - 185, cy + 16, 170, 44, isOwned ? [65, 110, 65] : [112, 62, 16], function() {
                    buyOrEquipPremadeSword(item.id, item.cost, item.ownIdx);
                }, [isOwned ? "Equip [OWNED]" : (item.cost + " Gems"), 15]);
            })(pr);
        }
    } else {
        var list = blacksmithTab === "weapons" ? BLACKSMITH_RECIPES.weapons : BLACKSMITH_RECIPES.armor;
        var colW = Math.floor((canvas.width - 60) / 2);
        var cardH = 64;
        var rowGap = 8;

        for (var i = 0; i < list.length; i++) {
            var rec = list[i];
            var col = i % 2;
            var row = Math.floor(i / 2);
            var cx = 20 + col * (colW + 20);
            var cy = bodyY + row * (cardH + rowGap);
            if (cy + cardH > canvas.height - 64) continue;

            var canAfford = !player.blacksmithJob && gems >= rec.gems;
            var matParts = [];
            for (var mKey in rec.materials) {
                var have = getInventoryItemCount(player, mKey);
                var need = rec.materials[mKey];
                if (have < need) canAfford = false;
                matParts.push(mKey + " " + have + "/" + need);
            }

            fill(0, 0, 0);
            rect(cx - 2, cy - 2, colW + 4, cardH + 4);
            fill(56, 48, 44);
            rect(cx, cy, colW, cardH);

            drawItemIcon(cx + 8, cy + 10, 42, rec.id);

            var statTxt = "";
            if (SWORD_STATS[rec.id]) statTxt = "DMG " + SWORD_STATS[rec.id].dmg;
            else if (TOOL_STATS[rec.id]) statTxt = "Power " + TOOL_STATS[rec.id].power;
            else if (ARMOR_STATS[rec.id]) statTxt = "+" + ARMOR_STATS[rec.id].defense + " DEF";

            fill(255, 255, 255);
            textAlign("left");
            text(rec.id + " (" + statTxt + ") • " + rec.durationSec + "s", cx + 60, cy + 23, 15);

            fill(canAfford ? 150 : 235, canAfford ? 240 : 145, canAfford ? 150 : 135);
            text(matParts.join("  •  ") + "  •  " + rec.gems + " Gems", cx + 60, cy + 47, 12);

            (function(recipe, affordable) {
                var btnLabel = player.blacksmithJob ? "Busy" : ("Forge (" + recipe.durationSec + "s)");
                var btnCol = player.blacksmithJob ? [70, 70, 70] : (affordable ? [152, 82, 22] : [90, 52, 46]);
                button(cx + colW - 118, cy + 11, 108, 42, btnCol, function() {
                    var res = startBlacksmithJob(player, recipe);
                    if (res.ok) {
                        buy.play();
                        popUps.push(new popUp("Forging " + recipe.id + " (" + recipe.durationSec + "s)", canvas.width / 2, canvas.height / 2, 30, 180));
                    } else {
                        popUps.push(new popUp(res.reason, canvas.width / 2, canvas.height / 2, 26, 150));
                    }
                }, [btnLabel, 14]);
            })(rec, canAfford);
        }
    }

    // Back button
    button(20, canvas.height - 58, 110, 46, [102, 51, 0], function() {
        scene = "adventure";
        buy.play();
    }, ["Back", 18]);

    for (var i = popUps.length - 1; i >= 0; i--) {
        popUps[i].draw();
        popUps[i].update();
        if (popUps[i].lifeTime <= 0) popUps.splice(i, 1);
    }
}
