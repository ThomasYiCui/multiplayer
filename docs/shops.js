// =========================================================
// 5-MINUTE ROTATING SHOPS — ZEMINIA (RUNES/IMBUE/SPELLS),
// TODD (POTIONS/ARMOR), BLISKANA ROTATING GEAR STOCK &
// SKILL BOOK MERCHANT (scene === "skillShop")
// =========================================================

var SHOP_ROTATION_MS = 5 * 60 * 1000; // 5 minutes (synced deterministically across all players)

var magicShopTab = "runes";      // "runes" | "imbue" | "spells"
var magicSelectedRune = null;    // runeId when browsing Rune Shop or picking Rune to imbue
var magicSelectedGear = null;    // { group, index, item } when imbuing equipment

var potionShopTab = "potions";   // "potions" | "armor"
var potionSelected = null;       // { kind: "potion"|"armor", id, data }

var skillShopSelected = null;    // skillId when browsing Skill Book Merchant

var _boughtRotatingBlacksmith = {}; // cycleKey -> true for unique rotating pieces bought this cycle

// ---------------------------------------------------------
// INTERNAL SFX HELPERS (NO OLD buy.mp3!)
// ---------------------------------------------------------

function _shopPlayPurchase() {
    if (typeof GameSFX !== "undefined" && GameSFX && typeof GameSFX.playPurchase === "function") {
        GameSFX.playPurchase();
    } else if (typeof GameSFX !== "undefined" && GameSFX && typeof GameSFX.playGem === "function") {
        GameSFX.playGem();
    }
}

function _shopPlayUpgrade() {
    if (typeof GameSFX !== "undefined" && GameSFX && typeof GameSFX.playUpgrade === "function") {
        GameSFX.playUpgrade();
    } else {
        _shopPlayPurchase();
    }
}

function getShopCycleIndex(nowMs) {
    return Math.floor((nowMs || Date.now()) / SHOP_ROTATION_MS);
}

function getShopRotationRemainingMs(nowMs) {
    var t = nowMs || Date.now();
    return SHOP_ROTATION_MS - (t % SHOP_ROTATION_MS);
}

function getShopRotationCountdownText(nowMs) {
    var remSec = Math.max(0, Math.ceil(getShopRotationRemainingMs(nowMs) / 1000));
    var mins = Math.floor(remSec / 60);
    var secs = remSec % 60;
    return "Restocks in " + mins + ":" + (secs < 10 ? "0" : "") + secs;
}

function createShopRng(seed) {
    var s = (seed >>> 0) || 1;
    return function() {
        s = (s * 1664525 + 1013904223) >>> 0;
        return s / 4294967296;
    };
}

function pickUniqueFromPool(pool, count, rng) {
    var copy = pool.slice();
    var out = [];
    for (var i = 0; i < count && copy.length > 0; i++) {
        var idx = Math.floor(rng() * copy.length);
        out.push(copy.splice(idx, 1)[0]);
    }
    return out;
}

// ---------------------------------------------------------
// 1. DETERMINISTIC 5-MINUTE ROTATING STOCK GENERATORS
// ---------------------------------------------------------

// Exponential economy Rune prices at Zeminia
var ZEMINIA_RUNE_PRICES = {
    "Vitality Rune":  900,
    "Swiftness Rune": 950,
    "Harvest Rune":   950,
    "Warden Rune":    1100,
    "Thorns Rune":    1250,
    "Flame Rune":     1400,
    "Luck Rune":      1600,
    "Lightning Rune": 1950,
    "Lifesteal Rune": 2200
};

function getRuneShopPrice(runeId) {
    if (ZEMINIA_RUNE_PRICES[runeId] !== undefined) return ZEMINIA_RUNE_PRICES[runeId];
    if (typeof RUNE_DEFS !== "undefined" && RUNE_DEFS[runeId]) return RUNE_DEFS[runeId].price || 1000;
    return 1000;
}

function getMagicShopRotatingRunes(nowMs) {
    var cycle = getShopCycleIndex(nowMs);
    var rng = createShopRng(cycle * 2654435761 + 101);
    var picked = pickUniqueFromPool(RUNE_ORDER, 4, rng);
    return picked.map(function(id) {
        var def = RUNE_DEFS[id];
        return { id: id, price: getRuneShopPrice(id), slot: def.slot, statLine: def.statLine, desc: def.desc };
    });
}

var SPECIALTY_POTION_POOL = [
    "Health Potion", "Regen Potion", "Damage Potion",
    "Mining Potion", "Swift Potion", "Ironhide Potion"
];

function getPotionShopRotatingStock(nowMs) {
    var cycle = getShopCycleIndex(nowMs);
    var rng = createShopRng(cycle * 2246822519 + 307);
    var rotating = pickUniqueFromPool(SPECIALTY_POTION_POOL, 4, rng);
    // Core Bandage + Mana Potion always available, plus 4 rotating specialty brews
    var list = ["Bandage", "Mana Potion"].concat(rotating);
    return list.map(function(id, idx) {
        var def = CONSUMABLE_ITEMS[id];
        return {
            id: id,
            price: def.price,
            rotating: idx >= 2,
            statLine: def.statLine,
            desc: def.desc
        };
    });
}

// Re-scaled Bliskana Rotating Gear Pool (Swords, Wands, Bows, Shields, Tools, Armor & occasional Artifacts!)
var BLACKSMITH_ROTATING_POOL = [
    // Tier 1 — Plains
    { id: "Copper Blade",       price: 420,   possibleRunes: ["Flame Rune", "Lifesteal Rune", "Luck Rune"] },
    { id: "Apprentice Wand",    price: 380,   possibleRunes: ["Flame Rune", "Lightning Rune", "Luck Rune"] },
    { id: "Hunter Bow",         price: 380,   possibleRunes: ["Flame Rune", "Lightning Rune", "Lifesteal Rune"] },
    { id: "Oak Shield",         price: 380,   possibleRunes: ["Lifesteal Rune", "Flame Rune", "Luck Rune"] },
    { id: "Copper Pickaxe",     price: 320,   possibleRunes: ["Harvest Rune", "Luck Rune"] },
    { id: "Copper Axe",         price: 320,   possibleRunes: ["Harvest Rune", "Luck Rune"] },
    { id: "Copper Chestplate",  price: 360,   possibleRunes: ["Warden Rune", "Vitality Rune", "Thorns Rune"] },
    // Tier 2 — Desert
    { id: "Steel Greatsword",   price: 3400,  possibleRunes: ["Lightning Rune", "Flame Rune", "Lifesteal Rune"] },
    { id: "Sandstone Staff",    price: 3100,  possibleRunes: ["Lightning Rune", "Flame Rune", "Lifesteal Rune"] },
    { id: "Desert Recurve",     price: 3200,  possibleRunes: ["Lightning Rune", "Flame Rune", "Lifesteal Rune"] },
    { id: "Steel Bulwark",      price: 3100,  possibleRunes: ["Lifesteal Rune", "Flame Rune", "Luck Rune"] },
    { id: "Iron Pickaxe",       price: 1800,  possibleRunes: ["Harvest Rune", "Luck Rune"] },
    { id: "Iron Axe",           price: 1800,  possibleRunes: ["Harvest Rune", "Luck Rune"] },
    { id: "Steel Helmet",       price: 2200,  possibleRunes: ["Warden Rune", "Swiftness Rune", "Vitality Rune"] },
    { id: "Steel Chestplate",   price: 3200,  possibleRunes: ["Warden Rune", "Thorns Rune", "Vitality Rune"] },
    // Tier 3 — Snow
    { id: "Frostium Saber",     price: 16500, possibleRunes: ["Lightning Rune", "Lifesteal Rune", "Luck Rune"] },
    { id: "Frostbite Wand",     price: 15200, possibleRunes: ["Lightning Rune", "Lifesteal Rune", "Flame Rune"] },
    { id: "Glacier Longbow",    price: 16000, possibleRunes: ["Lightning Rune", "Lifesteal Rune", "Flame Rune"] },
    { id: "Frost Aegis",        price: 15000, possibleRunes: ["Lifesteal Rune", "Flame Rune", "Luck Rune"] },
    { id: "Steel Pickaxe",      price: 6800,  possibleRunes: ["Harvest Rune", "Luck Rune"] },
    { id: "Frostium Helmet",    price: 11500, possibleRunes: ["Warden Rune", "Swiftness Rune", "Luck Rune"] },
    { id: "Frostium Leggings",  price: 13500, possibleRunes: ["Swiftness Rune", "Vitality Rune", "Thorns Rune"] },
    // Tier 4 — Elf Forest
    { id: "Mythril Katana",     price: 68000, possibleRunes: ["Lightning Rune", "Lifesteal Rune", "Flame Rune"] },
    { id: "Druid Staff",        price: 64000, possibleRunes: ["Lightning Rune", "Lifesteal Rune", "Flame Rune"] },
    { id: "Elven Warbow",       price: 66000, possibleRunes: ["Lightning Rune", "Lifesteal Rune", "Flame Rune"] },
    { id: "Mythril Buckler",    price: 62000, possibleRunes: ["Lifesteal Rune", "Flame Rune", "Luck Rune"] },
    { id: "Mythril Chestplate", price: 65000, possibleRunes: ["Warden Rune", "Thorns Rune", "Vitality Rune"] }
];

// Occasional Artifacts stocked by Bliskana in the 4th rotating slot (~50% of cycles!)
var BLACKSMITH_ROTATING_ARTIFACTS = [
    { id: "Miner's Emblem",   price: 1800, possibleRunes: null },
    { id: "Mana Shield Ring", price: 2600, possibleRunes: null },
    { id: "Regen Totem",      price: 2800, possibleRunes: null },
    { id: "Shadow Cloak",     price: 3400, possibleRunes: null },
    { id: "Vampire Fang",     price: 4200, possibleRunes: null },
    { id: "Berserker Charm",  price: 4600, possibleRunes: null },
    { id: "Storm Core",       price: 5800, possibleRunes: null }
];

function getBlacksmithRotatingStock(nowMs) {
    var cycle = getShopCycleIndex(nowMs);
    var rng = createShopRng(cycle * 3266489917 + 719);
    var includeArtifact = (typeof ARTIFACT_STATS !== "undefined") && rng() < 0.55;
    var gearCount = includeArtifact ? 3 : 4;
    var picked = pickUniqueFromPool(BLACKSMITH_ROTATING_POOL, gearCount, rng);
    if (includeArtifact) {
        var artPick = pickUniqueFromPool(BLACKSMITH_ROTATING_ARTIFACTS, 1, rng);
        if (artPick.length > 0) picked.push(artPick[0]);
    }

    return picked.map(function(entry, idx) {
        // First 2 rotating gear pieces come pre-imbued with a matching Enchant Rune for a slight surcharge
        var preRune = null;
        var cost = entry.price;
        if (idx < 2 && entry.possibleRunes && entry.possibleRunes.length > 0) {
            preRune = entry.possibleRunes[Math.floor(rng() * entry.possibleRunes.length)];
            cost = Math.round(cost * 1.25);
        }
        return {
            key: cycle + "_" + idx + "_" + entry.id,
            id: entry.id,
            price: cost,
            preRune: preRune
        };
    });
}

function buyRotatingBlacksmithItem(entry) {
    if (!entry) return false;
    if (_boughtRotatingBlacksmith[entry.key]) {
        popUps.push(new popUp("Already bought this cycle", canvas.width / 2, canvas.height / 3, 24, 130));
        return false;
    }
    if (gems < entry.price) {
        popUps.push(new popUp("Not enough Gems!", canvas.width / 2, canvas.height / 3, 26, 130));
        return false;
    }
    var added = addItemToPlayerInventory(player, entry.id, 1, true, entry.preRune);
    if (!added) {
        popUps.push(new popUp("Inventory is full!", canvas.width / 2, canvas.height / 3, 26, 130));
        return false;
    }
    changeGems(-entry.price);
    _boughtRotatingBlacksmith[entry.key] = true;
    _shopPlayPurchase();
    popUps.push(new popUp("Bought " + entry.id, canvas.width / 2, canvas.height / 3, 28, 160));
    return true;
}

// ---------------------------------------------------------
// 1B. ROTATING 5-MINUTE SKILL BOOK MERCHANT POOL
// ---------------------------------------------------------

var SKILL_BOOK_SHOP_POOL = [
    { id: "Invisibility",  name: "Invisibility",  costType: "stamina", cost: 35,  cd: 1800, price: 750,   color: [132, 92, 204],  desc: "Turn invisible to enemies for 10s." },
    { id: "Heal",          name: "Heal",          costType: "mana",    cost: 35,  cd: 600,  price: 450,   color: [68, 218, 120],  desc: "Channel mana to restore 30% HP." },
    { id: "Blade Dance",   name: "Blade Dance",   costType: "stamina", cost: 30,  cd: 420,  price: 1800,  color: [232, 78, 64],   desc: "Spin a lethal whirlwind of blades around you." },
    { id: "Vein Shatter",  name: "Vein Shatter",  costType: "stamina", cost: 25,  cd: 360,  price: 850,   color: [228, 178, 54],  desc: "Shockwave that shatters nearby ores and rocks." },
    { id: "Timber Cleave", name: "Timber Cleave", costType: "stamina", cost: 25,  cd: 360,  price: 850,   color: [112, 186, 68],  desc: "Wide cleaving arc that fells trees and foes." },
    { id: "Power Slash",   name: "Power Slash",   costType: "stamina", cost: 22,  cd: 260,  price: 550,   color: [245, 148, 48],  desc: "Launch a piercing melee shockwave forward." },
    { id: "War Cry",       name: "War Cry",       costType: "stamina", cost: 25,  cd: 800,  price: 1100,  color: [218, 134, 42],  desc: "Taunt nearby foes and gain +25% DR for 8s." },
    { id: "Frost Nova",    name: "Frost Nova",    costType: "mana",    cost: 45,  cd: 450,  price: 2400,  color: [92, 208, 252],  desc: "Freeze-burst around you dealing AoE frost damage." },
    { id: "Mana Burst",    name: "Mana Burst",    costType: "mana",    cost: 65,  cd: 240,  price: 3200,  color: [100, 195, 255], desc: "Unleash a wide fan of 24 arcane bolts." },
    { id: "Red",           name: "Red",           costType: "mana",    cost: 85,  cd: 520,  price: 9500,  color: [235, 45, 45],   desc: "Growing crimson blast sphere that explodes forward." },
    { id: "Blue",          name: "Blue",          costType: "mana",    cost: 95,  cd: 700,  price: 28000, color: [55, 95, 255],   desc: "Spiraling vortex that pulls enemies inward." },
    { id: "Purple",        name: "Purple",        costType: "mana",    cost: 140, cd: 900,  price: 85000, color: [160, 65, 255],  desc: "Colossal void orb that obliterates enemies in its path." }
];

function getSkillShopRotatingStock(nowMs) {
    var cycle = getShopCycleIndex(nowMs);
    var rng = createShopRng(cycle * 2038074743 + 521);
    var picked = pickUniqueFromPool(SKILL_BOOK_SHOP_POOL, 4, rng);
    return picked.map(function(entry) {
        var live = (typeof ACTIVE_SKILLS !== "undefined" && ACTIVE_SKILLS[entry.id]) ? ACTIVE_SKILLS[entry.id] : null;
        return {
            id: entry.id,
            name: (live && live.name) || entry.name,
            costType: (live && live.costType) || entry.costType,
            cost: (live && live.cost !== undefined) ? live.cost : entry.cost,
            cd: (live && live.cd !== undefined) ? live.cd : entry.cd,
            price: entry.price,
            color: (live && live.color) || entry.color,
            dmgLabel: (live && live.dmgLabel) || "",
            desc: (live && live.desc) || entry.desc
        };
    });
}

function isSkillBookLearned(p, skillId) {
    if (!p || !skillId) return false;
    if (typeof isSpellUnlocked === "function") return isSpellUnlocked(p, skillId);
    return Array.isArray(p.spellInventory) && p.spellInventory.indexOf(skillId) !== -1;
}

function buySkillBook(entry) {
    if (!entry || !player) return false;
    if (isSkillBookLearned(player, entry.id)) {
        popUps.push(new popUp("Already learned " + entry.name, canvas.width / 2, canvas.height / 3, 24, 130));
        return false;
    }
    if (gems < entry.price) {
        popUps.push(new popUp("Not enough Gems!", canvas.width / 2, canvas.height / 3, 26, 130));
        return false;
    }
    changeGems(-entry.price);
    if (typeof learnActiveSkill === "function") {
        learnActiveSkill(player, entry.id);
    } else {
        if (!Array.isArray(player.spellInventory)) player.spellInventory = [];
        if (player.spellInventory.indexOf(entry.id) === -1) {
            var emptyIdx = player.spellInventory.indexOf("None");
            if (emptyIdx !== -1) player.spellInventory[emptyIdx] = entry.id;
            else player.spellInventory.push(entry.id);
        }
    }
    // Auto-equip into first empty active skill slot if one is open
    var slotProps = ["atkE", "atkF", "atkQ", "atkC"];
    for (var i = 0; i < slotProps.length; i++) {
        if (!player[slotProps[i]] || player[slotProps[i]] === "None") {
            player[slotProps[i]] = entry.id;
            break;
        }
    }
    if (typeof savePlayerSkillState === "function") savePlayerSkillState(player);
    if (typeof recordGameEvent === "function") recordGameEvent("skill_buy", entry.id);
    _shopPlayUpgrade();
    popUps.push(new popUp("Learned " + entry.name + "!", canvas.width / 2, canvas.height / 3, 28, 170));
    return true;
}

function _drawSkillShopIconSafe(x, y, size, entry) {
    if (typeof drawSkillIcon === "function") {
        drawSkillIcon(x, y, size, entry.id);
        return;
    }
    // Clean geometric fallback when drawSkillIcon isn't loaded
    var col = entry.color || [120, 165, 235];
    var cx = x + size / 2;
    var cy = y + size / 2;
    var r = size * 0.42;
    fill(0, 0, 0);
    ellipse(cx, cy, r + 2.5, r + 2.5, 0);
    fill(col[0], col[1], col[2]);
    ellipse(cx, cy, r, r, 0);
}

// Helper to collect all enchantable equipment items currently owned by player
function getPlayerEnchantableGear(p) {
    var list = [];
    if (!p) return list;
    var armorKeys = ["helmet", "chestplate", "leggings"];
    for (var i = 0; i < armorKeys.length; i++) {
        var piece = p.armorSlots && p.armorSlots[armorKeys[i]];
        if (piece && isEnchantableItem(piece.id)) {
            list.push({ group: "armor", index: armorKeys[i], tag: "Equipped", item: piece });
        }
    }
    if (p.hotbarSlots) {
        for (var i = 0; i < p.hotbarSlots.length; i++) {
            var it = p.hotbarSlots[i];
            if (it && isEnchantableItem(it.id)) {
                list.push({ group: "hotbar", index: i, tag: "Hotbar " + (i + 1), item: it });
            }
        }
    }
    if (p.invSlots) {
        for (var i = 0; i < p.invSlots.length; i++) {
            var it = p.invSlots[i];
            if (it && isEnchantableItem(it.id)) {
                list.push({ group: "inv", index: i, tag: "Bag", item: it });
            }
        }
    }
    return list;
}

function getPlayerOwnedRunes(p) {
    var out = [];
    if (!p) return out;
    for (var i = 0; i < RUNE_ORDER.length; i++) {
        var rId = RUNE_ORDER[i];
        var cnt = getInventoryItemCount(p, rId);
        if (cnt > 0) out.push({ id: rId, qty: cnt });
    }
    return out;
}

// ---------------------------------------------------------
// 2. SKILL BOOK MERCHANT SCENE (scene === "skillShop")
// ---------------------------------------------------------

function drawSkillShopScene() {
    fill(34, 38, 50);
    rect(0, 0, canvas.width, canvas.height);

    // Header bar
    fill(24, 27, 38);
    rect(0, 0, canvas.width, 60);
    fill(0, 0, 0);
    rect(0, 60, canvas.width, 3);
    fill(255, 255, 255);
    textAlign("left");
    text("Skill Books (5m)", 22, 39, 25);

    fill(245, 220, 105);
    text("Gems: " + round(gems), 265, 37, 17);

    fill(170, 198, 238);
    textAlign("right");
    text(getShopRotationCountdownText(), canvas.width - 24, 37, 15);

    var stock = getSkillShopRotatingStock();
    if (skillShopSelected && !stock.some(function(s) { return s.id === skillShopSelected; })) {
        skillShopSelected = null;
    }

    var selEntry = null;
    for (var s = 0; s < stock.length; s++) {
        if (stock[s].id === skillShopSelected) {
            selEntry = stock[s];
            break;
        }
    }

    var sidebarW = selEntry ? 308 : 0;
    var availW = canvas.width - 40 - (sidebarW ? sidebarW + 20 : 0);
    var cols = Math.max(1, Math.min(2, Math.floor((availW + 14) / 280)));
    var tileW = Math.min(346, Math.floor((availW - (cols - 1) * 14) / cols));
    var tileH = 70;

    for (var i = 0; i < stock.length; i++) {
        var st = stock[i];
        var col = i % cols;
        var row = Math.floor(i / cols);
        var tx = 20 + col * (tileW + 14);
        var ty = 86 + row * (tileH + 12);

        var learned = isSkillBookLearned(player, st.id);
        var isSel = skillShopSelected === st.id;
        var isHover = mouseX >= tx && mouseX <= tx + tileW && mouseY >= ty && mouseY <= ty + tileH;
        if (isHover && clicked) {
            skillShopSelected = st.id;
            selEntry = st;
            clicked = false;
        }

        fill(isSel ? 110 : 0, isSel ? 195 : 0, isSel ? 255 : 0);
        rect(tx - 2, ty - 2, tileW + 4, tileH + 4);
        fill(isSel ? 54 : (isHover ? 48 : 42), isSel ? 64 : (isHover ? 54 : 46), isSel ? 86 : (isHover ? 72 : 62));
        rect(tx, ty, tileW, tileH);

        _drawSkillShopIconSafe(tx + 12, ty + 14, 42, st);

        fill(255, 255, 255);
        textAlign("left");
        text(st.name, tx + 64, ty + 31, 16);

        if (learned) {
            fill(115, 238, 138);
            text("Learned", tx + 64, ty + 52, 13);
        } else {
            fill(245, 220, 105);
            text(st.price + " Gems", tx + 64, ty + 52, 13);
        }

        // Compact resource pill on right
        var isStam = st.costType === "stamina";
        fill(isStam ? 245 : 120, isStam ? 198 : 192, isStam ? 86 : 252);
        textAlign("right");
        text((isStam ? "Stam " : "Mana ") + st.cost, tx + tileW - 12, ty + 52, 12);
    }

    // On-select Right Detail Sidebar
    if (selEntry) {
        var sx = canvas.width - sidebarW - 20;
        var sy = 86;
        var sh = 382;
        var learnedSel = isSkillBookLearned(player, selEntry.id);
        var isStamSel = selEntry.costType === "stamina";
        var cdSec = ((selEntry.cd || 200) / 100).toFixed(1);

        fill(0, 0, 0);
        rect(sx - 3, sy - 3, sidebarW + 6, sh + 6);
        fill(26, 30, 42);
        rect(sx, sy, sidebarW, sh);

        button(sx + sidebarW - 34, sy + 8, 26, 26, [85, 46, 52], function() {
            skillShopSelected = null;
            clicked = false;
        }, ["X", 14]);

        _drawSkillShopIconSafe(sx + Math.round((sidebarW - 64) / 2), sy + 20, 64, selEntry);

        fill(255, 255, 255);
        textAlign("center");
        text(selEntry.name, sx + sidebarW / 2, sy + 108, 20);

        fill(64, 74, 98);
        rect(sx + 18, sy + 120, sidebarW - 36, 2);

        textAlign("left");
        // Cost + Cooldown
        fill(isStamSel ? 245 : 120, isStamSel ? 198 : 192, isStamSel ? 86 : 252);
        text((isStamSel ? "Stamina Cost: " : "Mana Cost: ") + selEntry.cost, sx + 22, sy + 150, 15);
        fill(190, 200, 218);
        text("Cooldown: " + cdSec + "s", sx + 22, sy + 176, 15);

        // Brief 1-line effect (wrapped cleanly if needed)
        fill(228, 232, 242);
        if (typeof drawWrappedText === "function") {
            drawWrappedText(selEntry.desc, sx + 22, sy + 208, sidebarW - 44, 20, 14);
        } else {
            text(selEntry.desc, sx + 22, sy + 208, 13);
        }

        // Price / Learned status
        fill(learnedSel ? 120 : (gems >= selEntry.price ? 245 : 230), learnedSel ? 238 : (gems >= selEntry.price ? 220 : 115), learnedSel ? 135 : 105);
        text(learnedSel ? "Already Learned" : ("Cost: " + selEntry.price + " Gems"), sx + 22, sy + 292, 16);

        var btnCol = learnedSel ? [68, 86, 74] : (gems >= selEntry.price ? [54, 126, 212] : [82, 52, 58]);
        button(sx + 22, sy + sh - 58, sidebarW - 44, 42, btnCol, function() {
            buySkillBook(selEntry);
            clicked = false;
        }, [learnedSel ? "Learned" : "Learn Skill", 17]);
    }

    button(20, canvas.height - 58, 106, 44, [102, 51, 0], function() {
        skillShopSelected = null;
        scene = "adventure";
        _shopPlayPurchase();
        clicked = false;
    }, ["Back", 17]);

    for (var i = popUps.length - 1; i >= 0; i--) {
        popUps[i].draw();
        popUps[i].update();
        if (popUps[i].lifeTime <= 0) popUps.splice(i, 1);
    }
}

// ---------------------------------------------------------
// 3. ZEMINIA — MAGIC SHOPKEEPER (RUNES / IMBUE / SPELLS)
// ---------------------------------------------------------

function drawMagicShopScene() {
    fill(38, 34, 48);
    rect(0, 0, canvas.width, canvas.height);

    // Header Bar
    fill(26, 22, 36);
    rect(0, 0, canvas.width, 60);
    fill(0, 0, 0);
    rect(0, 60, canvas.width, 3);
    fill(255, 255, 255);
    textAlign("left");
    text("Zeminia", 22, 39, 26);

    button(155, 13, 134, 34, magicShopTab === "runes" ? [112, 66, 178] : [58, 50, 74], function() {
        magicShopTab = "runes";
        magicSelectedRune = null;
        magicSelectedGear = null;
        clicked = false;
    }, ["Runes (5m)", 15]);
    button(301, 13, 134, 34, magicShopTab === "imbue" ? [112, 66, 178] : [58, 50, 74], function() {
        magicShopTab = "imbue";
        magicSelectedRune = null;
        magicSelectedGear = null;
        clicked = false;
    }, ["Imbue Gear", 15]);
    button(447, 13, 144, 34, magicShopTab === "spells" ? [112, 66, 178] : [58, 50, 74], function() {
        magicShopTab = "spells";
        magicSelectedRune = null;
        magicSelectedGear = null;
        clicked = false;
    }, ["Spells & Rings", 15]);

    fill(245, 220, 105);
    textAlign("left");
    text("Gems: " + round(gems), 614, 37, 17);

    if (magicShopTab === "runes") {
        // Countdown badge
        fill(185, 175, 215);
        textAlign("right");
        text(getShopRotationCountdownText(), canvas.width - 24, 37, 15);

        var stock = getMagicShopRotatingRunes();
        if (magicSelectedRune && !stock.some(function(s) { return s.id === magicSelectedRune; })) {
            magicSelectedRune = null;
        }

        var sidebarW = magicSelectedRune ? 300 : 0;
        var availW = canvas.width - 40 - (sidebarW ? sidebarW + 20 : 0);
        var cols = Math.max(1, Math.min(2, Math.floor((availW + 14) / 280)));
        var tileW = Math.min(340, Math.floor((availW - (cols - 1) * 14) / cols));
        var tileH = 66;

        for (var i = 0; i < stock.length; i++) {
            var st = stock[i];
            var col = i % cols;
            var row = Math.floor(i / cols);
            var tx = 20 + col * (tileW + 14);
            var ty = 86 + row * (tileH + 12);
            var isSel = magicSelectedRune === st.id;
            var isHover = mouseX >= tx && mouseX <= tx + tileW && mouseY >= ty && mouseY <= ty + tileH;
            if (isHover && clicked) {
                magicSelectedRune = st.id;
                clicked = false;
            }

            fill(isSel ? 180 : 0, isSel ? 120 : 0, isSel ? 255 : 0);
            rect(tx - 2, ty - 2, tileW + 4, tileH + 4);
            fill(isSel ? 66 : (isHover ? 58 : 48), isSel ? 54 : (isHover ? 50 : 42), isSel ? 88 : (isHover ? 74 : 62));
            rect(tx, ty, tileW, tileH);

            drawItemIcon(tx + 12, ty + 13, 40, st.id);
            fill(255, 255, 255);
            textAlign("left");
            text(st.id, tx + 64, ty + 31, 16);
            fill(245, 220, 105);
            text(st.price + " Gems", tx + 64, ty + 51, 13);
        }

        if (magicSelectedRune) {
            var rd = RUNE_DEFS[magicSelectedRune];
            var rPrice = getRuneShopPrice(magicSelectedRune);
            var sx = canvas.width - sidebarW - 20;
            var sy = 86;
            var sh = 360;
            fill(0, 0, 0);
            rect(sx - 3, sy - 3, sidebarW + 6, sh + 6);
            fill(30, 26, 40);
            rect(sx, sy, sidebarW, sh);

            button(sx + sidebarW - 34, sy + 8, 26, 26, [80, 44, 54], function() {
                magicSelectedRune = null;
                clicked = false;
            }, ["X", 14]);

            drawItemIcon(sx + Math.round((sidebarW - 64) / 2), sy + 20, 64, magicSelectedRune);
            fill(255, 255, 255);
            textAlign("center");
            text(magicSelectedRune, sx + sidebarW / 2, sy + 108, 20);

            fill(72, 62, 92);
            rect(sx + 18, sy + 120, sidebarW - 36, 2);

            textAlign("left");
            fill(rd.color[0], rd.color[1], rd.color[2]);
            text(rd.statLine, sx + 22, sy + 150, 15);
            fill(190, 185, 210);
            text("Fits: " + rd.slot.toUpperCase(), sx + 22, sy + 178, 14);
            text("Imbue Fee: " + rd.applyFee + " Gems", sx + 22, sy + 202, 14);
            text("Owned: " + getInventoryItemCount(player, magicSelectedRune), sx + 22, sy + 226, 14);

            fill(gems >= rPrice ? 245 : 230, gems >= rPrice ? 220 : 115, gems >= rPrice ? 105 : 105);
            text("Cost: " + rPrice + " Gems", sx + 22, sy + 266, 16);

            button(sx + 22, sy + sh - 58, sidebarW - 44, 42, gems >= rPrice ? [112, 66, 178] : [76, 50, 60], function() {
                if (gems < rPrice) {
                    popUps.push(new popUp("Not enough Gems!", canvas.width / 2, canvas.height / 3, 26, 130));
                    clicked = false;
                    return;
                }
                if (!addItemToPlayerInventory(player, magicSelectedRune, 1, false)) {
                    popUps.push(new popUp("Inventory is full!", canvas.width / 2, canvas.height / 3, 26, 130));
                    clicked = false;
                    return;
                }
                changeGems(-rPrice);
                _shopPlayPurchase();
                popUps.push(new popUp("Bought " + magicSelectedRune, canvas.width / 2, canvas.height / 3, 28, 150));
                clicked = false;
            }, ["Buy Rune", 17]);
        }
    } else if (magicShopTab === "imbue") {
        // Left column: Owned Runes | Middle column: Your Gear | Right sidebar: Imbue Action
        var ownedRunes = getPlayerOwnedRunes(player);
        var gearList = getPlayerEnchantableGear(player);

        if (magicSelectedRune && getInventoryItemCount(player, magicSelectedRune) <= 0) {
            magicSelectedRune = null;
        }
        if (!magicSelectedRune && ownedRunes.length > 0) {
            magicSelectedRune = ownedRunes[0].id;
        }

        // Left: Owned Runes
        var leftW = 220;
        fill(215, 205, 235);
        textAlign("left");
        text("1. Your Runes", 22, 86, 15);
        if (ownedRunes.length === 0) {
            fill(160, 150, 180);
            text("No runes owned.", 22, 118, 14);
            text("Buy some in Runes (5m).", 22, 138, 13);
        } else {
            for (var i = 0; i < ownedRunes.length; i++) {
                var rObj = ownedRunes[i];
                var ry = 98 + i * 54;
                if (ry + 48 > canvas.height - 70) break;
                var isSel = magicSelectedRune === rObj.id;
                var hov = mouseX >= 20 && mouseX <= 20 + leftW && mouseY >= ry && mouseY <= ry + 46;
                if (hov && clicked) {
                    magicSelectedRune = rObj.id;
                    magicSelectedGear = null;
                    clicked = false;
                }
                fill(isSel ? 180 : 0, isSel ? 120 : 0, isSel ? 255 : 0);
                rect(18, ry - 2, leftW + 4, 50);
                fill(isSel ? 66 : (hov ? 56 : 46), isSel ? 54 : (hov ? 48 : 40), isSel ? 88 : (hov ? 72 : 60));
                rect(20, ry, leftW, 46);
                drawItemIcon(26, ry + 5, 36, rObj.id);
                fill(255, 255, 255);
                textAlign("left");
                text(RUNE_DEFS[rObj.id].short + " x" + rObj.qty, 70, ry + 29, 15);
            }
        }

        // Middle: Gear List
        var midX = 260;
        var sidebarW = (magicSelectedRune && magicSelectedGear) ? 286 : 0;
        var midW = canvas.width - midX - 24 - (sidebarW ? sidebarW + 18 : 0);
        var cols = Math.max(1, Math.min(2, Math.floor((midW + 10) / 225)));
        var tileW = Math.min(265, Math.floor((midW - (cols - 1) * 10) / cols));

        fill(215, 205, 235);
        textAlign("left");
        text("2. Select Gear", midX, 86, 15);

        for (var i = 0; i < gearList.length; i++) {
            var g = gearList[i];
            var compat = magicSelectedRune ? canApplyRuneToItem(magicSelectedRune, g.item.id) : true;
            var col = i % cols;
            var row = Math.floor(i / cols);
            var gx = midX + col * (tileW + 10);
            var gy = 98 + row * 56;
            if (gy + 48 > canvas.height - 70) continue;

            var isSel = magicSelectedGear && magicSelectedGear.group === g.group && magicSelectedGear.index === g.index;
            var hov = mouseX >= gx && mouseX <= gx + tileW && mouseY >= gy && mouseY <= gy + 48;
            if (hov && clicked && compat && magicSelectedRune) {
                magicSelectedGear = g;
                clicked = false;
            }

            fill(isSel ? 180 : 0, isSel ? 120 : 0, isSel ? 255 : 0);
            rect(gx - 2, gy - 2, tileW + 4, 52);
            if (!compat) fill(36, 32, 42);
            else fill(isSel ? 66 : (hov ? 58 : 48), isSel ? 54 : (hov ? 50 : 42), isSel ? 88 : (hov ? 74 : 62));
            rect(gx, gy, tileW, 48);

            drawItemIcon(gx + 6, gy + 6, 36, g.item.id, g.item.rune);
            fill(compat ? 255 : 120, compat ? 255 : 115, compat ? 255 : 130);
            textAlign("left");
            text(g.item.id, gx + 48, gy + 24, 14);
            var subText = g.item.rune ? ("[" + RUNE_DEFS[g.item.rune].short + "]") : g.tag;
            var rc = g.item.rune ? RUNE_DEFS[g.item.rune].color : [165, 160, 185];
            fill(rc[0], rc[1], rc[2]);
            text(subText, gx + 48, gy + 41, 12);
        }

        // Right Sidebar: Confirm Imbue
        if (magicSelectedRune && magicSelectedGear) {
            var rd = RUNE_DEFS[magicSelectedRune];
            var it = magicSelectedGear.item;
            var sx = canvas.width - sidebarW - 20;
            var sy = 98;
            var sh = 330;

            fill(0, 0, 0);
            rect(sx - 3, sy - 3, sidebarW + 6, sh + 6);
            fill(30, 26, 40);
            rect(sx, sy, sidebarW, sh);

            drawItemIcon(sx + Math.round((sidebarW - 58) / 2), sy + 18, 58, it.id, magicSelectedRune);
            fill(255, 255, 255);
            textAlign("center");
            text(it.id, sx + sidebarW / 2, sy + 96, 18);

            fill(72, 62, 92);
            rect(sx + 18, sy + 108, sidebarW - 36, 2);

            textAlign("left");
            fill(rd.color[0], rd.color[1], rd.color[2]);
            text("New: " + rd.short, sx + 20, sy + 136, 16);
            fill(220, 215, 235);
            text(rd.statLine, sx + 20, sy + 160, 13);
            if (it.rune) {
                fill(210, 155, 145);
                text("Replaces: " + RUNE_DEFS[it.rune].short, sx + 20, sy + 188, 13);
            }
            fill(gems >= rd.applyFee ? 245 : 230, gems >= rd.applyFee ? 220 : 115, gems >= rd.applyFee ? 105 : 105);
            text("Fee: " + rd.applyFee + " Gems", sx + 20, sy + 228, 16);

            button(sx + 20, sy + sh - 56, sidebarW - 40, 42, gems >= rd.applyFee ? [112, 66, 178] : [76, 50, 60], function() {
                var res = applyRuneToEquipment(player, magicSelectedRune, magicSelectedGear.group, magicSelectedGear.index);
                if (res.ok) {
                    _shopPlayUpgrade();
                    popUps.push(new popUp("Imbued " + it.id + "!", canvas.width / 2, canvas.height / 3, 28, 160));
                    magicSelectedGear = null;
                } else {
                    popUps.push(new popUp(res.reason, canvas.width / 2, canvas.height / 3, 24, 140));
                }
                clicked = false;
            }, ["Imbue Gear", 17]);
        }
    } else {
        // Tab 3: Spells & Rings (re-scaled exponential prices + GameSFX!)
        if (typeof minigunUpgrade === "function") minigunUpgrade();

        var curRing = typeof getPlayerRingItem === "function" ? getPlayerRingItem(player) : player.inventory[1];
        if (curRing && curRing.substring(0, 14) === "Ring of Slimes") {
            var ringUpgrades = {
                "Ring of Slimes Lv. 1": { next: "Ring of Slimes Lv. 2", cost: 2400 },
                "Ring of Slimes Lv. 2": { next: "Ring of Slimes Lv. 3", cost: 8500 },
                "Ring of Slimes Lv. 3": { next: "Ring of Slimes Lv. 4", cost: 26000 },
                "Ring of Slimes Lv. 4": { next: "Ring of Slimes Lv. 5", cost: 72000 },
                "Ring of Slimes Lv. 5": { next: "Ring of Slimes Lv. 6", cost: 180000 }
            };
            var ru = ringUpgrades[curRing];
            if (ru) {
                button(canvas.width / 2 + 20, 150, canvas.width / 2 - 35, 50, [102, 51, 0], function() {
                    if (gems >= ru.cost) {
                        changeGems(-ru.cost);
                        popUps.push(new popUp("Upgraded " + ru.next, canvas.width / 2, canvas.height / 3, 34, 200));
                        replaceOrAddRing(player, ru.next);
                        _shopPlayUpgrade();
                    } else {
                        popUps.push(new popUp("Not enough Gems!", canvas.width / 2, canvas.height / 3, 26, 130));
                    }
                    clicked = false;
                }, [ru.next + " [" + ru.cost + " Gems]", 19]);
            } else {
                button(canvas.width / 2 + 20, 150, canvas.width / 2 - 35, 50, [75, 55, 40], function() {
                    _shopPlayPurchase();
                    clicked = false;
                }, ["Ring of Slimes [MAXED]", 19]);
            }
        } else {
            button(canvas.width / 2 + 20, 150, canvas.width / 2 - 35, 50, [102, 51, 0], function() {
                if (gems >= 650) {
                    changeGems(-650);
                    popUps.push(new popUp("Bought Ring of Slimes!", canvas.width / 2, canvas.height / 3, 34, 200));
                    replaceOrAddRing(player, "Ring of Slimes Lv. 1");
                    _shopPlayPurchase();
                } else {
                    popUps.push(new popUp("Not enough Gems!", canvas.width / 2, canvas.height / 3, 26, 130));
                }
                clicked = false;
            }, ["Ring of Slimes Lv. 1 [650 Gems]", 19]);
        }

        // Classic High-Tier Spells with re-scaled exponential prices & synthesized upgrade chime
        var zeminiaSpells = [
            { col: 0, row: 1, id: "Mana Burst", cost: 3200  },
            { col: 1, row: 1, id: "Red",        cost: 9500  },
            { col: 0, row: 2, id: "Blue",       cost: 28000 },
            { col: 1, row: 2, id: "Purple",     cost: 85000 }
        ];
        for (var zi = 0; zi < zeminiaSpells.length; zi++) {
            (function(zs) {
                var learned = isSkillBookLearned(player, zs.id);
                var bx = (canvas.width / 2 * zs.col) + 20;
                var by = 150 + 70 * zs.row;
                var bw = canvas.width / 2 - 35;
                button(bx, by, bw, 50, learned ? [64, 88, 66] : [102, 51, 0], function() {
                    if (learned) {
                        popUps.push(new popUp("Skill Already Learned", canvas.width / 2, canvas.height / 3, 28, 150));
                        clicked = false;
                        return;
                    }
                    if (gems >= zs.cost) {
                        changeGems(-zs.cost);
                        if (typeof learnActiveSkill === "function") {
                            learnActiveSkill(player, zs.id);
                        } else if (Array.isArray(player.spellInventory) && player.spellInventory.indexOf(zs.id) === -1) {
                            var ei = player.spellInventory.indexOf("None");
                            if (ei !== -1) player.spellInventory[ei] = zs.id;
                            else player.spellInventory.push(zs.id);
                        }
                        if (typeof savePlayerSkillState === "function") savePlayerSkillState(player);
                        popUps.push(new popUp("Skill Learned: " + zs.id, canvas.width / 2, canvas.height / 3, 34, 200));
                        _shopPlayUpgrade();
                    } else {
                        popUps.push(new popUp("Not enough Gems!", canvas.width / 2, canvas.height / 3, 26, 130));
                    }
                    clicked = false;
                }, [learned ? (zs.id + " [LEARNED]") : (zs.id + " [" + zs.cost + " Gems]"), 19]);
            })(zeminiaSpells[zi]);
        }
    }

    button(20, canvas.height - 58, 106, 44, [102, 51, 0], function() {
        magicSelectedRune = null;
        magicSelectedGear = null;
        scene = "adventure";
        _shopPlayPurchase();
        clicked = false;
    }, ["Back", 17]);

    for (var i = popUps.length - 1; i >= 0; i--) {
        popUps[i].draw();
        popUps[i].update();
        if (popUps[i].lifeTime <= 0) popUps.splice(i, 1);
    }
}

// ---------------------------------------------------------
// 4. TODD — POTIONS (5m ROTATING) & ARMOR SETS SHOP
// ---------------------------------------------------------

// Exponential economy Armor Sets (matched with items.js exponential DEF curve!)
var TODD_ARMOR_SETS = [
    { tier: "Bronze",  legacy: "bronze armor",  cost: 950,    ownIdx: 4, def: 22,   icon: "Bronze Chestplate"  },
    { tier: "Iron",    legacy: "iron armor",    cost: 5200,   ownIdx: 5, def: 95,   icon: "Iron Chestplate"    },
    { tier: "Gold",    legacy: "gold armor",    cost: 38000,  ownIdx: 6, def: 580,  icon: "Gold Chestplate"    },
    { tier: "Diamond", legacy: "diamond armor", cost: 185000, ownIdx: 7, def: 2600, icon: "Diamond Chestplate" }
];

function drawPotionShopScene() {
    fill(36, 42, 40);
    rect(0, 0, canvas.width, canvas.height);

    // Header bar
    fill(24, 30, 28);
    rect(0, 0, canvas.width, 60);
    fill(0, 0, 0);
    rect(0, 60, canvas.width, 3);
    fill(255, 255, 255);
    textAlign("left");
    text("Todd's Supplies", 22, 39, 25);

    button(225, 13, 140, 34, potionShopTab === "potions" ? [46, 132, 92] : [52, 64, 58], function() {
        potionShopTab = "potions";
        potionSelected = null;
        clicked = false;
    }, ["Potions (5m)", 15]);
    button(377, 13, 132, 34, potionShopTab === "armor" ? [46, 132, 92] : [52, 64, 58], function() {
        potionShopTab = "armor";
        potionSelected = null;
        clicked = false;
    }, ["Armor Sets", 15]);

    fill(245, 220, 105);
    textAlign("left");
    text("Gems: " + round(gems), 532, 37, 17);

    var entries = [];
    if (potionShopTab === "potions") {
        fill(175, 220, 195);
        textAlign("right");
        text(getShopRotationCountdownText(), canvas.width - 24, 37, 15);
        var pStock = getPotionShopRotatingStock();
        for (var i = 0; i < pStock.length; i++) {
            entries.push({ kind: "potion", id: pStock[i].id, data: pStock[i] });
        }
        if (potionSelected && potionSelected.kind === "potion" && !pStock.some(function(p) { return p.id === potionSelected.id; })) {
            potionSelected = null;
        }
    } else {
        for (var i = 0; i < TODD_ARMOR_SETS.length; i++) {
            var a = TODD_ARMOR_SETS[i];
            entries.push({ kind: "armor", id: a.tier + " Armor Set", iconId: a.icon, data: a });
        }
    }

    var sidebarW = potionSelected ? 296 : 0;
    var availW = canvas.width - 40 - (sidebarW ? sidebarW + 20 : 0);
    var cols = Math.max(1, Math.min(2, Math.floor((availW + 14) / 270)));
    var tileW = Math.min(340, Math.floor((availW - (cols - 1) * 14) / cols));
    var tileH = 62;

    for (var i = 0; i < entries.length; i++) {
        var ent = entries[i];
        var col = i % cols;
        var row = Math.floor(i / cols);
        var tx = 20 + col * (tileW + 14);
        var ty = 86 + row * (tileH + 12);

        var isSel = potionSelected && potionSelected.id === ent.id;
        var isHover = mouseX >= tx && mouseX <= tx + tileW && mouseY >= ty && mouseY <= ty + tileH;
        if (isHover && clicked) {
            potionSelected = ent;
            clicked = false;
        }

        fill(isSel ? 95 : 0, isSel ? 225 : 0, isSel ? 155 : 0);
        rect(tx - 2, ty - 2, tileW + 4, tileH + 4);
        fill(isSel ? 54 : (isHover ? 48 : 42), isSel ? 72 : (isHover ? 58 : 50), isSel ? 64 : (isHover ? 54 : 46));
        rect(tx, ty, tileW, tileH);

        drawItemIcon(tx + 12, ty + 11, 40, ent.iconId || ent.id);
        fill(255, 255, 255);
        textAlign("left");
        text(ent.id, tx + 62, ty + 29, 16);
        var priceTxt = ent.kind === "armor" && owns[ent.data.ownIdx] != "0" ? "Owned" : (ent.data.price || ent.data.cost) + " Gems";
        fill(245, 220, 105);
        text(priceTxt, tx + 62, ty + 49, 13);
    }

    // Right Detail Sidebar
    if (potionSelected) {
        var sx = canvas.width - sidebarW - 20;
        var sy = 86;
        var sh = 350;

        fill(0, 0, 0);
        rect(sx - 3, sy - 3, sidebarW + 6, sh + 6);
        fill(28, 34, 32);
        rect(sx, sy, sidebarW, sh);

        button(sx + sidebarW - 34, sy + 8, 26, 26, [80, 44, 44], function() {
            potionSelected = null;
            clicked = false;
        }, ["X", 14]);

        drawItemIcon(sx + Math.round((sidebarW - 64) / 2), sy + 20, 64, potionSelected.iconId || potionSelected.id);
        fill(255, 255, 255);
        textAlign("center");
        text(potionSelected.id, sx + sidebarW / 2, sy + 108, 20);

        fill(64, 76, 70);
        rect(sx + 18, sy + 120, sidebarW - 36, 2);

        textAlign("left");
        if (potionSelected.kind === "potion") {
            var pd = potionSelected.data;
            fill(150, 235, 185);
            text(pd.statLine, sx + 22, sy + 152, 15);
            fill(190, 205, 198);
            text("In Bag / Hotbar: " + getInventoryItemCount(player, pd.id), sx + 22, sy + 184, 14);
            text("Drag to Hotbar [1-6] to use.", sx + 22, sy + 208, 13);

            fill(gems >= pd.price ? 245 : 230, gems >= pd.price ? 220 : 115, gems >= pd.price ? 105 : 105);
            text("Cost: " + pd.price + " Gems", sx + 22, sy + 248, 16);

            button(sx + 22, sy + sh - 58, sidebarW - 44, 42, gems >= pd.price ? [46, 132, 92] : [76, 52, 52], function() {
                if (gems < pd.price) {
                    popUps.push(new popUp("Not enough Gems!", canvas.width / 2, canvas.height / 3, 26, 130));
                    clicked = false;
                    return;
                }
                if (!addItemToPlayerInventory(player, pd.id, 1, true)) {
                    popUps.push(new popUp("Inventory is full!", canvas.width / 2, canvas.height / 3, 26, 130));
                    clicked = false;
                    return;
                }
                changeGems(-pd.price);
                _shopPlayPurchase();
                popUps.push(new popUp("Bought " + pd.id, canvas.width / 2, canvas.height / 3, 26, 140));
                clicked = false;
            }, ["Buy", 17]);
        } else {
            var ad = potionSelected.data;
            var isOwned = owns[ad.ownIdx] != "0";
            fill(150, 235, 185);
            text("Full Set Defense: +" + ad.def, sx + 22, sy + 152, 16);
            fill(190, 205, 198);
            text("Helmet + Chest + Legs", sx + 22, sy + 180, 14);
            fill(isOwned ? 120 : (gems >= ad.cost ? 245 : 230), isOwned ? 235 : (gems >= ad.cost ? 220 : 115), isOwned ? 130 : 105);
            text(isOwned ? "Owned" : ("Cost: " + ad.cost + " Gems"), sx + 22, sy + 224, 16);

            button(sx + 22, sy + sh - 58, sidebarW - 44, 42, isOwned ? [62, 118, 72] : [46, 132, 92], function() {
                if (!isOwned) {
                    if (gems < ad.cost) {
                        popUps.push(new popUp("Not enough Gems!", canvas.width / 2, canvas.height / 3, 26, 130));
                        clicked = false;
                        return;
                    }
                    changeGems(-ad.cost);
                    owns[ad.ownIdx] = "1";
                }
                player.armor = ad.legacy;
                equipOrStoreArmorSet(player, ad.tier);
                if (isOwned) _shopPlayPurchase();
                else _shopPlayUpgrade();
                popUps.push(new popUp((isOwned ? "Equipped " : "Bought ") + ad.tier + " Set", canvas.width / 2, canvas.height / 3, 26, 160));
                clicked = false;
            }, [isOwned ? "Equip Set" : "Buy Set", 17]);
        }
    }

    button(20, canvas.height - 58, 106, 44, [102, 51, 0], function() {
        potionSelected = null;
        scene = "adventure";
        _shopPlayPurchase();
        clicked = false;
    }, ["Back", 17]);

    for (var i = popUps.length - 1; i >= 0; i--) {
        popUps[i].draw();
        popUps[i].update();
        if (popUps[i].lifeTime <= 0) popUps.splice(i, 1);
    }
}

// Mirror key shop exports onto window if distinct
if (typeof window !== "undefined" && window && window !== (typeof globalThis !== "undefined" ? globalThis : null)) {
    window.drawSkillShopScene = drawSkillShopScene;
    window.getSkillShopRotatingStock = getSkillShopRotatingStock;
    window.buySkillBook = buySkillBook;
    window.isSkillBookLearned = isSkillBookLearned;
    window.SKILL_BOOK_SHOP_POOL = SKILL_BOOK_SHOP_POOL;
    window.drawMagicShopScene = drawMagicShopScene;
    window.drawPotionShopScene = drawPotionShopScene;
    window.TODD_ARMOR_SETS = TODD_ARMOR_SETS;
    window.ZEMINIA_RUNE_PRICES = ZEMINIA_RUNE_PRICES;
    window.BLACKSMITH_ROTATING_POOL = BLACKSMITH_ROTATING_POOL;
    window.BLACKSMITH_ROTATING_ARTIFACTS = BLACKSMITH_ROTATING_ARTIFACTS;
    window.getBlacksmithRotatingStock = getBlacksmithRotatingStock;
    window.buyRotatingBlacksmithItem = buyRotatingBlacksmithItem;
}
