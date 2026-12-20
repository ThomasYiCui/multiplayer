// =========================================================
// CENTRAL ITEM, EQUIPMENT, ARMOR & BLACKSMITH RECIPE REGISTRY
// =========================================================

var RESOURCE_ITEMS = {
    "Wood":         { name: "Wood",         color: [130, 82, 38],   biome: "All Biomes", desc: "Sturdy timber chopped from trees." },
    "Stone":        { name: "Stone",        color: [130, 130, 136], biome: "All Biomes", desc: "Solid rock mined from boulders." },
    "Copper Ore":   { name: "Copper Ore",   color: [214, 114, 52],  biome: "Plains",     desc: "Warm orange ore found in the Slime Plains." },
    "Coal":         { name: "Coal",         color: [45, 45, 50],    biome: "Desert",     desc: "Fuel ore used to smelt Iron into Steel." },
    "Iron Ore":     { name: "Iron Ore",     color: [185, 192, 200], biome: "Desert",     desc: "Strong metallic ore mined across the Desert." },
    "Frostium Ore": { name: "Frostium Ore", color: [96, 196, 245],  biome: "Snow",       desc: "Glacial crystal ore from the Snow biome." },
    "Mythril Ore":  { name: "Mythril Ore",  color: [52, 212, 152],  biome: "Forest",     desc: "Radiant green ore from the Elf Forest." },
    "Magma Ore":    { name: "Magma Ore",    color: [242, 82, 24],   biome: "Molten",     desc: "Volcanic ore from the Molten biome." }
};

var RESOURCE_ORDER = [
    "Wood", "Stone", "Copper Ore", "Coal",
    "Iron Ore", "Frostium Ore", "Mythril Ore", "Magma Ore"
];

var SWORD_STATS = {
    // Classic Premade Swords (Balanced 5-Tier Curve)
    "Iron Sword":       { dmg: 4,   kb: 1.0,  collision: [30, 45, 60, 75],                                           bladeCol: [110, 112, 118], handleCol: [101, 67, 33],  len: 85,  tip: 105, width: 10, desc: "Reliable starter iron blade." },
    "Long Sword":       { dmg: 8,   kb: 1.2,  collision: [30, 45, 60, 75, 90, 105, 120],                             bladeCol: [125, 128, 136], handleCol: [101, 67, 33],  len: 125, tip: 145, width: 10, desc: "Longer reach premade blade." },
    "Penatrator":       { dmg: 13,  kb: 1.35, collision: [30, 45, 60, 75, 90, 105, 120, 135],                        bladeCol: [158, 162, 170], handleCol: [88, 54, 26],   len: 140, tip: 160, width: 20, desc: "Wide heavy crossguard sword." },
    "Dagmor":           { dmg: 26,  kb: 1.5,  collision: [30, 45, 60, 75, 90, 105, 120, 135, 150, 165, 180],         bladeCol: [38, 38, 44],    handleCol: [215, 180, 20], len: 155, tip: 175, width: 20, desc: "Dark gold-hilted champion blade." },
    "Dragon Slayer":    { dmg: 92,  kb: 1.9,  collision: [30, 45, 60, 75, 90, 105, 120, 135, 150, 165, 180, 195, 210], bladeCol: [168, 22, 22], handleCol: [88, 54, 26],   len: 190, tip: 215, width: 20, desc: "Colossal crimson-forged greatsword." },
    // Blacksmith Custom Forged Biome Swords (Slightly stronger & cheaper in Gems than shop equivalents!)
    "Copper Blade":     { dmg: 7,   kb: 1.25, collision: [30, 45, 60, 75, 90, 105],                                  bladeCol: [214, 114, 52],  handleCol: [101, 67, 33],  len: 105, tip: 124, width: 11, desc: "Forged from Plains Copper Ore & Wood." },
    "Steel Greatsword": { dmg: 14,  kb: 1.45, collision: [30, 45, 60, 75, 90, 105, 120, 135, 150],                   bladeCol: [165, 175, 188], handleCol: [78, 50, 26],   len: 148, tip: 170, width: 16, desc: "Smelted from Desert Iron & Coal." },
    "Frostium Saber":   { dmg: 28,  kb: 1.6,  collision: [30, 45, 60, 75, 90, 105, 120, 135, 150, 165],              bladeCol: [96, 196, 245],  handleCol: [70, 95, 120],  len: 162, tip: 184, width: 13, desc: "Keen glacial saber forged from Frostium." },
    "Mythril Katana":   { dmg: 52,  kb: 1.75, collision: [30, 45, 60, 75, 90, 105, 120, 135, 150, 165, 180],         bladeCol: [52, 212, 152],  handleCol: [42, 74, 58],   len: 176, tip: 198, width: 10, desc: "Razor-light emerald blade of Mythril." },
    "Magma Cleaver":    { dmg: 105, kb: 2.05, collision: [30, 45, 60, 75, 90, 105, 120, 135, 150, 165, 180, 195, 210], bladeCol: [242, 82, 24], handleCol: [52, 34, 34],   len: 195, tip: 220, width: 20, desc: "Volcanic blade forged from Magma Ore." }
};

var TOOL_STATS = {
    "Wood Pickaxe":     { kind: "pickaxe", power: 18, tier: 1, headCol: [148, 96, 46],   handleCol: [101, 67, 33], desc: "Basic wooden pickaxe for rocks & ores." },
    "Copper Pickaxe":   { kind: "pickaxe", power: 30, tier: 2, headCol: [214, 114, 52],  handleCol: [101, 67, 33], desc: "Faster copper pickaxe." },
    "Iron Pickaxe":     { kind: "pickaxe", power: 46, tier: 3, headCol: [185, 192, 200], handleCol: [101, 67, 33], desc: "Sturdy iron pickaxe for tough ores." },
    "Steel Pickaxe":    { kind: "pickaxe", power: 68, tier: 4, headCol: [116, 132, 148], handleCol: [88, 56, 28],  desc: "Heavy steel pickaxe for rare biome ores." },
    "Frostium Pickaxe": { kind: "pickaxe", power: 92, tier: 5, headCol: [96, 196, 245],  handleCol: [70, 95, 120], desc: "Chilled pickaxe that shatters stone fast." },
    "Wood Axe":         { kind: "axe",     power: 20, tier: 1, headCol: [148, 96, 46],   handleCol: [101, 67, 33], desc: "Basic wooden axe for chopping trees." },
    "Copper Axe":       { kind: "axe",     power: 34, tier: 2, headCol: [214, 114, 52],  handleCol: [101, 67, 33], desc: "Sharp copper axe." },
    "Iron Axe":         { kind: "axe",     power: 52, tier: 3, headCol: [185, 192, 200], handleCol: [101, 67, 33], desc: "Heavy iron axe for rapid felling." },
    "Steel Axe":        { kind: "axe",     power: 74, tier: 4, headCol: [116, 132, 148], handleCol: [88, 56, 28],  desc: "Masterwork steel woodsman axe." }
};

var ARMOR_STATS = {
    // Classic Shop Sets (from Todd — balanced to 5-tier enemy damage!)
    "Bronze Helmet":      { slot: "helmet",     defense: 4,   color: [209, 132, 23],  desc: "Bronze headgear (+4 DEF)." },
    "Bronze Chestplate":  { slot: "chestplate", defense: 7,   color: [209, 132, 23],  desc: "Bronze breastplate (+7 DEF)." },
    "Bronze Leggings":    { slot: "leggings",   defense: 4,   color: [209, 132, 23],  desc: "Bronze greaves (+4 DEF)." },
    "Iron Helmet":        { slot: "helmet",     defense: 10,  color: [220, 220, 225], desc: "Iron helmet (+10 DEF)." },
    "Iron Chestplate":    { slot: "chestplate", defense: 16,  color: [220, 220, 225], desc: "Iron chestplate (+16 DEF)." },
    "Iron Leggings":      { slot: "leggings",   defense: 10,  color: [220, 220, 225], desc: "Iron leggings (+10 DEF)." },
    "Gold Helmet":        { slot: "helmet",     defense: 22,  color: [224, 191, 0],   desc: "Golden helmet (+22 DEF)." },
    "Gold Chestplate":    { slot: "chestplate", defense: 34,  color: [224, 191, 0],   desc: "Golden chestplate (+34 DEF)." },
    "Gold Leggings":      { slot: "leggings",   defense: 22,  color: [224, 191, 0],   desc: "Golden leggings (+22 DEF)." },
    "Diamond Helmet":     { slot: "helmet",     defense: 42,  color: [50, 90, 220],   desc: "Diamond helmet (+42 DEF)." },
    "Diamond Chestplate": { slot: "chestplate", defense: 66,  color: [50, 90, 220],   desc: "Diamond chestplate (+66 DEF)." },
    "Diamond Leggings":   { slot: "leggings",   defense: 42,  color: [50, 90, 220],   desc: "Diamond leggings (+42 DEF)." },
    // Blacksmith Custom Forged Biome Armor Pieces
    "Copper Helmet":      { slot: "helmet",     defense: 3,   color: [214, 114, 52],  desc: "Forged copper helm (+3 DEF)." },
    "Copper Chestplate":  { slot: "chestplate", defense: 5,   color: [214, 114, 52],  desc: "Forged copper plate (+5 DEF)." },
    "Copper Leggings":    { slot: "leggings",   defense: 4,   color: [214, 114, 52],  desc: "Forged copper greaves (+4 DEF)." },
    "Steel Helmet":       { slot: "helmet",     defense: 12,  color: [130, 144, 158], desc: "Smelted steel helm (+12 DEF)." },
    "Steel Chestplate":   { slot: "chestplate", defense: 21,  color: [130, 144, 158], desc: "Smelted steel plate (+21 DEF)." },
    "Steel Leggings":     { slot: "leggings",   defense: 12,  color: [130, 144, 158], desc: "Smelted steel greaves (+12 DEF)." },
    "Frostium Helmet":    { slot: "helmet",     defense: 26,  color: [96, 196, 245],  desc: "Glacial Frostium helm (+26 DEF)." },
    "Frostium Chestplate":{ slot: "chestplate", defense: 44,  color: [96, 196, 245],  desc: "Glacial Frostium plate (+44 DEF)." },
    "Frostium Leggings":  { slot: "leggings",   defense: 26,  color: [96, 196, 245],  desc: "Glacial Frostium greaves (+26 DEF)." },
    "Mythril Helmet":     { slot: "helmet",     defense: 50,  color: [52, 212, 152],  desc: "Elf Mythril helm (+50 DEF)." },
    "Mythril Chestplate": { slot: "chestplate", defense: 80,  color: [52, 212, 152],  desc: "Elf Mythril plate (+80 DEF)." },
    "Mythril Leggings":   { slot: "leggings",   defense: 50,  color: [52, 212, 152],  desc: "Elf Mythril greaves (+50 DEF)." },
    "Magma Helmet":       { slot: "helmet",     defense: 85,  color: [242, 82, 24],   desc: "Volcanic Magma helm (+85 DEF)." },
    "Magma Chestplate":   { slot: "chestplate", defense: 140, color: [242, 82, 24],   desc: "Volcanic Magma plate (+140 DEF)." },
    "Magma Leggings":     { slot: "leggings",   defense: 85,  color: [242, 82, 24],   desc: "Volcanic Magma greaves (+85 DEF)." }
};

var BLACKSMITH_RECIPES = {
    weapons: [
        { id: "Copper Blade",     durationSec: 12, gems: 150,   materials: { "Copper Ore": 6, "Wood": 4 } },
        { id: "Steel Greatsword", durationSec: 20, gems: 900,   materials: { "Iron Ore": 8, "Coal": 6, "Wood": 5 } },
        { id: "Frostium Saber",   durationSec: 30, gems: 3000,  materials: { "Frostium Ore": 10, "Wood": 6 } },
        { id: "Mythril Katana",   durationSec: 40, gems: 8500,  materials: { "Mythril Ore": 10, "Wood": 8 } },
        { id: "Magma Cleaver",    durationSec: 50, gems: 22000, materials: { "Magma Ore": 12, "Coal": 8, "Wood": 10 } },
        { id: "Copper Pickaxe",   durationSec: 10, gems: 120,   materials: { "Copper Ore": 5, "Wood": 3 } },
        { id: "Iron Pickaxe",     durationSec: 16, gems: 700,   materials: { "Iron Ore": 6, "Wood": 4 } },
        { id: "Steel Pickaxe",    durationSec: 24, gems: 2200,  materials: { "Iron Ore": 8, "Coal": 6, "Wood": 4 } },
        { id: "Copper Axe",       durationSec: 10, gems: 120,   materials: { "Copper Ore": 5, "Wood": 3 } },
        { id: "Iron Axe",         durationSec: 16, gems: 700,   materials: { "Iron Ore": 6, "Wood": 4 } }
    ],
    armor: [
        { id: "Copper Helmet",       durationSec: 8,  gems: 90,    materials: { "Copper Ore": 4 } },
        { id: "Copper Chestplate",   durationSec: 12, gems: 150,   materials: { "Copper Ore": 6 } },
        { id: "Copper Leggings",     durationSec: 10, gems: 110,   materials: { "Copper Ore": 5 } },
        { id: "Steel Helmet",        durationSec: 15, gems: 500,   materials: { "Iron Ore": 5, "Coal": 4 } },
        { id: "Steel Chestplate",    durationSec: 22, gems: 850,   materials: { "Iron Ore": 8, "Coal": 6 } },
        { id: "Steel Leggings",      durationSec: 18, gems: 650,   materials: { "Iron Ore": 6, "Coal": 5 } },
        { id: "Frostium Helmet",     durationSec: 22, gems: 1800,  materials: { "Frostium Ore": 6 } },
        { id: "Frostium Chestplate", durationSec: 30, gems: 3000,  materials: { "Frostium Ore": 10 } },
        { id: "Frostium Leggings",   durationSec: 26, gems: 2200,  materials: { "Frostium Ore": 8 } },
        { id: "Mythril Helmet",      durationSec: 30, gems: 5000,  materials: { "Mythril Ore": 6 } },
        { id: "Mythril Chestplate",  durationSec: 40, gems: 8000,  materials: { "Mythril Ore": 10 } },
        { id: "Mythril Leggings",    durationSec: 34, gems: 6000,  materials: { "Mythril Ore": 8 } },
        { id: "Magma Helmet",        durationSec: 40, gems: 12000, materials: { "Magma Ore": 7, "Coal": 5 } },
        { id: "Magma Chestplate",    durationSec: 50, gems: 20000, materials: { "Magma Ore": 12, "Coal": 8 } },
        { id: "Magma Leggings",      durationSec: 44, gems: 15000, materials: { "Magma Ore": 9, "Coal": 6 } }
    ]
};

// ---------------------------------------------------------
// ITEM HELPERS & UNIFIED INVENTORY OPERATIONS
// ---------------------------------------------------------

function isSwordItem(id) {
    return Boolean(id && SWORD_STATS[id]);
}

function isToolItem(id) {
    return Boolean(id && TOOL_STATS[id]);
}

function isArmorItem(id) {
    return Boolean(id && ARMOR_STATS[id]);
}

function isRingItem(id) {
    return Boolean(id && typeof id === "string" && id.indexOf("Ring of Slimes") === 0);
}

function isStackableItem(id) {
    return Boolean(id && RESOURCE_ITEMS[id]);
}

function getItemDescription(id) {
    if (!id) return "";
    if (RESOURCE_ITEMS[id]) return RESOURCE_ITEMS[id].biome + " — " + RESOURCE_ITEMS[id].desc;
    if (SWORD_STATS[id]) return "Sword • DMG " + SWORD_STATS[id].dmg + " • KB " + SWORD_STATS[id].kb + " — " + SWORD_STATS[id].desc;
    if (TOOL_STATS[id]) return (TOOL_STATS[id].kind === "pickaxe" ? "Pickaxe" : "Axe") + " • Power " + TOOL_STATS[id].power + " — " + TOOL_STATS[id].desc;
    if (ARMOR_STATS[id]) return "Armor (" + ARMOR_STATS[id].slot + ") • +" + ARMOR_STATS[id].defense + " DEF — " + ARMOR_STATS[id].desc;
    if (isRingItem(id)) return "Summon Ring — Click to summon allied Slimes using Mana.";
    return id;
}

function getAllPlayerSlotArrays(p) {
    return [p.hotbarSlots, p.invSlots];
}

function savePlayerInventoryState(p) {
    if (!p) return;
    try {
        localStorage.setItem("hotbarSlots", JSON.stringify(p.hotbarSlots || []));
        localStorage.setItem("invSlots", JSON.stringify(p.invSlots || []));
        localStorage.setItem("armorSlots", JSON.stringify(p.armorSlots || { helmet: null, chestplate: null, leggings: null }));
        localStorage.setItem("playerBag", JSON.stringify(p.bag || {}));
        localStorage.setItem("blacksmithJob", JSON.stringify(p.blacksmithJob || null));
    } catch (e) {}
}

function syncPlayerDerivedStats(p) {
    if (!p) return;

    // 1. Sync legacy 4-slot hotbar string array so all original code works regardless of slot order
    for (var i = 0; i < 4; i++) {
        p.inventory[i] = (p.hotbarSlots[i] && p.hotbarSlots[i].id) ? p.hotbarSlots[i].id : "none";
    }

    // 2. Sync active sword stats if player is currently holding any sword in the selected hotbar slot
    var held = p.inventory[p.selectedInventory];
    if (isSwordItem(held)) {
        var st = SWORD_STATS[held];
        p.wepon = held;
        p.weponDamage = st.dmg;
        p.weponCollision = st.collision.slice();
        p.weponKnockback = st.kb;
    }

    // 3. Recompute total armorPoint from the 3 armor slots + Tank skill bonuses
    var totalDef = 0;
    var slots = ["helmet", "chestplate", "leggings"];
    for (var s = 0; s < slots.length; s++) {
        var piece = p.armorSlots && p.armorSlots[slots[s]];
        if (piece && ARMOR_STATS[piece.id]) {
            totalDef += ARMOR_STATS[piece.id].defense;
        }
    }
    if (typeof getPlayerSkillBonuses === "function") {
        totalDef += getPlayerSkillBonuses(p).bonusDefense;
    }
    p.armorPoint = totalDef;

    // 3b. Recompute skill-tree derived pools, speed, regen & spell unlocks
    if (typeof recomputePlayerSkillStats === "function") {
        recomputePlayerSkillStats(p);
    }

    // 4. Rebuild resource summary map (p.bag) across both hotbar and main 20-slot grid
    var bagSummary = {};
    var groups = getAllPlayerSlotArrays(p);
    for (var g = 0; g < groups.length; g++) {
        var arr = groups[g];
        if (!arr) continue;
        for (var idx = 0; idx < arr.length; idx++) {
            var item = arr[idx];
            if (item && isStackableItem(item.id)) {
                bagSummary[item.id] = (bagSummary[item.id] || 0) + (item.qty || 1);
            }
        }
    }
    p.bag = bagSummary;
}

function getInventoryItemCount(p, itemId) {
    if (!p || !itemId) return 0;
    var total = 0;
    var groups = getAllPlayerSlotArrays(p);
    for (var g = 0; g < groups.length; g++) {
        var arr = groups[g];
        if (!arr) continue;
        for (var i = 0; i < arr.length; i++) {
            if (arr[i] && arr[i].id === itemId) total += (arr[i].qty || 1);
        }
    }
    return total;
}

function playerHasItemAnywhere(p, itemId) {
    if (getInventoryItemCount(p, itemId) > 0) return true;
    if (p && p.armorSlots) {
        if (p.armorSlots.helmet && p.armorSlots.helmet.id === itemId) return true;
        if (p.armorSlots.chestplate && p.armorSlots.chestplate.id === itemId) return true;
        if (p.armorSlots.leggings && p.armorSlots.leggings.id === itemId) return true;
    }
    return false;
}

function consumeInventoryResources(p, materials) {
    if (!p || !materials) return true;
    // Verify availability first
    for (var key in materials) {
        if (getInventoryItemCount(p, key) < materials[key]) return false;
    }
    // Deduct from main inventory first, then hotbar if needed
    var order = [p.invSlots, p.hotbarSlots];
    for (var key in materials) {
        var rem = materials[key];
        for (var g = 0; g < order.length && rem > 0; g++) {
            var arr = order[g];
            for (var i = 0; i < arr.length && rem > 0; i++) {
                if (arr[i] && arr[i].id === key) {
                    var take = Math.min(arr[i].qty || 1, rem);
                    arr[i].qty -= take;
                    rem -= take;
                    if (arr[i].qty <= 0) arr[i] = null;
                }
            }
        }
    }
    syncPlayerDerivedStats(p);
    savePlayerInventoryState(p);
    return true;
}

function addItemToPlayerInventory(p, itemId, qty, preferEquip) {
    if (!p || !itemId) return false;
    var count = qty || 1;

    // 1. Stackable resource: merge into existing stack in main grid or hotbar first
    if (isStackableItem(itemId)) {
        var groups = [p.invSlots, p.hotbarSlots];
        for (var g = 0; g < groups.length; g++) {
            for (var i = 0; i < groups[g].length; i++) {
                if (groups[g][i] && groups[g][i].id === itemId) {
                    groups[g][i].qty = (groups[g][i].qty || 1) + count;
                    syncPlayerDerivedStats(p);
                    savePlayerInventoryState(p);
                    return true;
                }
            }
        }
        // Otherwise place into first empty main inventory slot (or hotbar fallback)
        for (var i = 0; i < p.invSlots.length; i++) {
            if (!p.invSlots[i]) {
                p.invSlots[i] = { id: itemId, qty: count };
                syncPlayerDerivedStats(p);
                savePlayerInventoryState(p);
                return true;
            }
        }
        for (var i = 0; i < p.hotbarSlots.length; i++) {
            if (!p.hotbarSlots[i]) {
                p.hotbarSlots[i] = { id: itemId, qty: count };
                syncPlayerDerivedStats(p);
                savePlayerInventoryState(p);
                return true;
            }
        }
        return false;
    }

    // 2. Armor piece: if preferEquip and matching armor slot is empty, auto-equip directly!
    if (isArmorItem(itemId) && preferEquip) {
        var slotName = ARMOR_STATS[itemId].slot;
        if (!p.armorSlots[slotName]) {
            p.armorSlots[slotName] = { id: itemId, qty: 1 };
            syncPlayerDerivedStats(p);
            savePlayerInventoryState(p);
            return true;
        }
    }

    // 3. Non-stackable gear/tool/weapon: prefer empty hotbar if preferEquip, else main inventory
    var targetOrder = preferEquip ? [p.hotbarSlots, p.invSlots] : [p.invSlots, p.hotbarSlots];
    for (var g = 0; g < targetOrder.length; g++) {
        for (var i = 0; i < targetOrder[g].length; i++) {
            if (!targetOrder[g][i]) {
                targetOrder[g][i] = { id: itemId, qty: 1 };
                syncPlayerDerivedStats(p);
                savePlayerInventoryState(p);
                return true;
            }
        }
    }
    return false;
}

function equipOrStoreArmorSet(p, tierPrefix) {
    var pieces = [tierPrefix + " Helmet", tierPrefix + " Chestplate", tierPrefix + " Leggings"];
    for (var i = 0; i < pieces.length; i++) {
        var pieceId = pieces[i];
        var info = ARMOR_STATS[pieceId];
        if (!info) continue;
        var current = p.armorSlots[info.slot];
        if (current && current.id === pieceId) continue;
        // Move old equipped piece safely into inventory if present
        if (current) {
            addItemToPlayerInventory(p, current.id, 1, false);
        }
        p.armorSlots[info.slot] = { id: pieceId, qty: 1 };
    }
    syncPlayerDerivedStats(p);
    savePlayerInventoryState(p);
}

function replaceOrAddRing(p, newRingId) {
    var groups = [p.hotbarSlots, p.invSlots];
    for (var g = 0; g < groups.length; g++) {
        for (var i = 0; i < groups[g].length; i++) {
            if (groups[g][i] && isRingItem(groups[g][i].id)) {
                groups[g][i] = { id: newRingId, qty: 1 };
                syncPlayerDerivedStats(p);
                savePlayerInventoryState(p);
                return true;
            }
        }
    }
    return addItemToPlayerInventory(p, newRingId, 1, true);
}

function getPlayerRingItem(p) {
    if (!p) return "none";
    var groups = [p.hotbarSlots, p.invSlots];
    for (var g = 0; g < groups.length; g++) {
        if (!groups[g]) continue;
        for (var i = 0; i < groups[g].length; i++) {
            if (groups[g][i] && isRingItem(groups[g][i].id)) return groups[g][i].id;
        }
    }
    return "none";
}

function startBlacksmithJob(p, recipe) {
    if (!p || !recipe) return { ok: false, reason: "Invalid recipe" };
    if (p.blacksmithJob) return { ok: false, reason: "Bliskana is busy forging!" };
    if (gems < recipe.gems) return { ok: false, reason: "Not enough Gems!" };
    for (var mat in recipe.materials) {
        if (getInventoryItemCount(p, mat) < recipe.materials[mat]) {
            return { ok: false, reason: "Need more " + mat + "!" };
        }
    }
    changeGems(-recipe.gems);
    consumeInventoryResources(p, recipe.materials);
    var now = Date.now();
    var durationMs = recipe.durationSec * 1000;
    p.blacksmithJob = {
        itemId: recipe.id,
        startedAt: now,
        durationMs: durationMs,
        finishAt: now + durationMs
    };
    savePlayerInventoryState(p);
    return { ok: true, job: p.blacksmithJob };
}

function collectBlacksmithJob(p) {
    if (!p || !p.blacksmithJob) return { ok: false, reason: "No item ready" };
    if (Date.now() < p.blacksmithJob.finishAt) return { ok: false, reason: "Still forging..." };
    var itemId = p.blacksmithJob.itemId;
    var added = addItemToPlayerInventory(p, itemId, 1, true);
    if (!added) return { ok: false, reason: "Inventory is full!" };
    p.blacksmithJob = null;
    savePlayerInventoryState(p);
    return { ok: true, itemId: itemId };
}
