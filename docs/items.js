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
    // Classic Premade Swords
    "Iron Sword":       { dmg: 3,  kb: 1.0,  collision: [30, 45, 60, 75],                                           bladeCol: [100, 100, 100], handleCol: [101, 67, 33],  len: 85,  tip: 105, width: 10, desc: "Reliable starter iron blade." },
    "Long Sword":       { dmg: 5,  kb: 1.2,  collision: [30, 45, 60, 75, 90, 105, 120],                             bladeCol: [100, 100, 100], handleCol: [101, 67, 33],  len: 125, tip: 145, width: 10, desc: "Longer reach premade steel blade." },
    "Penatrator":       { dmg: 7,  kb: 1.3,  collision: [30, 45, 60, 75, 90, 105, 120, 135],                        bladeCol: [150, 150, 150], handleCol: [88, 54, 26],   len: 140, tip: 160, width: 20, desc: "Wide heavy crossguard sword." },
    "Dagmor":           { dmg: 15, kb: 1.5,  collision: [30, 45, 60, 75, 90, 105, 120, 135, 150, 165, 180],         bladeCol: [30, 30, 30],    handleCol: [200, 175, 0],  len: 155, tip: 175, width: 20, desc: "Dark gold-hilted champion blade." },
    "Dragon Slayer":    { dmg: 50, kb: 2.0,  collision: [30, 45, 60, 75, 90, 105, 120, 135, 150, 165, 180, 195, 210], bladeCol: [150, 0, 0],   handleCol: [88, 54, 26],   len: 190, tip: 215, width: 20, desc: "Colossal crimson-forged greatsword." },
    // Blacksmith Custom Forged Biome Swords
    "Copper Blade":     { dmg: 5,  kb: 1.25, collision: [30, 45, 60, 75, 90, 105],                                  bladeCol: [214, 114, 52],  handleCol: [101, 67, 33],  len: 105, tip: 124, width: 11, desc: "Forged from Plains Copper Ore & Wood." },
    "Steel Greatsword": { dmg: 10, kb: 1.45, collision: [30, 45, 60, 75, 90, 105, 120, 135, 150],                   bladeCol: [165, 175, 188], handleCol: [78, 50, 26],   len: 148, tip: 170, width: 16, desc: "Smelted from Desert Iron & Coal." },
    "Frostium Saber":   { dmg: 20, kb: 1.6,  collision: [30, 45, 60, 75, 90, 105, 120, 135, 150, 165],              bladeCol: [96, 196, 245],  handleCol: [70, 95, 120],  len: 162, tip: 184, width: 13, desc: "Keen glacial saber forged from Frostium." },
    "Mythril Katana":   { dmg: 35, kb: 1.75, collision: [30, 45, 60, 75, 90, 105, 120, 135, 150, 165, 180],         bladeCol: [52, 212, 152],  handleCol: [42, 74, 58],   len: 176, tip: 198, width: 10, desc: "Razor-light emerald blade of Mythril." },
    "Magma Cleaver":    { dmg: 65, kb: 2.15, collision: [30, 45, 60, 75, 90, 105, 120, 135, 150, 165, 180, 195, 210], bladeCol: [242, 82, 24], handleCol: [52, 34, 34],   len: 195, tip: 220, width: 20, desc: "Volcanic blade forged from Magma Ore." }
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
    // Classic Shop Sets (from Todd)
    "Bronze Helmet":      { slot: "helmet",     defense: 60,    color: [209, 132, 23],  desc: "Bronze headgear (+60 DEF)." },
    "Bronze Chestplate":  { slot: "chestplate", defense: 90,    color: [209, 132, 23],  desc: "Bronze breastplate (+90 DEF)." },
    "Bronze Leggings":    { slot: "leggings",   defense: 50,    color: [209, 132, 23],  desc: "Bronze greaves (+50 DEF)." },
    "Iron Helmet":        { slot: "helmet",     defense: 550,   color: [220, 220, 225], desc: "Iron helmet (+550 DEF)." },
    "Iron Chestplate":    { slot: "chestplate", defense: 900,   color: [220, 220, 225], desc: "Iron chestplate (+900 DEF)." },
    "Iron Leggings":      { slot: "leggings",   defense: 550,   color: [220, 220, 225], desc: "Iron leggings (+550 DEF)." },
    "Gold Helmet":        { slot: "helmet",     defense: 2800,  color: [224, 191, 0],   desc: "Golden helmet (+2800 DEF)." },
    "Gold Chestplate":    { slot: "chestplate", defense: 4500,  color: [224, 191, 0],   desc: "Golden chestplate (+4500 DEF)." },
    "Gold Leggings":      { slot: "leggings",   defense: 2700,  color: [224, 191, 0],   desc: "Golden leggings (+2700 DEF)." },
    "Diamond Helmet":     { slot: "helmet",     defense: 14000, color: [50, 90, 220],   desc: "Diamond helmet (+14000 DEF)." },
    "Diamond Chestplate": { slot: "chestplate", defense: 22000, color: [50, 90, 220],   desc: "Diamond chestplate (+22000 DEF)." },
    "Diamond Leggings":   { slot: "leggings",   defense: 14000, color: [50, 90, 220],   desc: "Diamond leggings (+14000 DEF)." },
    // Blacksmith Custom Forged Biome Armor Pieces
    "Copper Helmet":      { slot: "helmet",     defense: 90,    color: [214, 114, 52],  desc: "Forged copper helm (+90 DEF)." },
    "Copper Chestplate":  { slot: "chestplate", defense: 160,   color: [214, 114, 52],  desc: "Forged copper plate (+160 DEF)." },
    "Copper Leggings":    { slot: "leggings",   defense: 110,   color: [214, 114, 52],  desc: "Forged copper greaves (+110 DEF)." },
    "Steel Helmet":       { slot: "helmet",     defense: 750,   color: [130, 144, 158], desc: "Smelted steel helm (+750 DEF)." },
    "Steel Chestplate":   { slot: "chestplate", defense: 1350,  color: [130, 144, 158], desc: "Smelted steel plate (+1350 DEF)." },
    "Steel Leggings":     { slot: "leggings",   defense: 900,   color: [130, 144, 158], desc: "Smelted steel greaves (+900 DEF)." },
    "Frostium Helmet":    { slot: "helmet",     defense: 4000,  color: [96, 196, 245],  desc: "Glacial Frostium helm (+4000 DEF)." },
    "Frostium Chestplate":{ slot: "chestplate", defense: 7500,  color: [96, 196, 245],  desc: "Glacial Frostium plate (+7500 DEF)." },
    "Frostium Leggings":  { slot: "leggings",   defense: 5000,  color: [96, 196, 245],  desc: "Glacial Frostium greaves (+5000 DEF)." },
    "Mythril Helmet":     { slot: "helmet",     defense: 12000, color: [52, 212, 152],  desc: "Elf Mythril helm (+12000 DEF)." },
    "Mythril Chestplate": { slot: "chestplate", defense: 22000, color: [52, 212, 152],  desc: "Elf Mythril plate (+22000 DEF)." },
    "Mythril Leggings":   { slot: "leggings",   defense: 15000, color: [52, 212, 152],  desc: "Elf Mythril greaves (+15000 DEF)." },
    "Magma Helmet":       { slot: "helmet",     defense: 35000, color: [242, 82, 24],   desc: "Volcanic Magma helm (+35000 DEF)." },
    "Magma Chestplate":   { slot: "chestplate", defense: 65000, color: [242, 82, 24],   desc: "Volcanic Magma plate (+65000 DEF)." },
    "Magma Leggings":     { slot: "leggings",   defense: 45000, color: [242, 82, 24],   desc: "Volcanic Magma greaves (+45000 DEF)." }
};

var BLACKSMITH_RECIPES = {
    weapons: [
        { id: "Copper Blade",     durationSec: 15, gems: 250,    materials: { "Copper Ore": 6, "Wood": 4 } },
        { id: "Steel Greatsword", durationSec: 25, gems: 2500,   materials: { "Iron Ore": 8, "Coal": 6, "Wood": 5 } },
        { id: "Frostium Saber",   durationSec: 35, gems: 18000,  materials: { "Frostium Ore": 10, "Wood": 6 } },
        { id: "Mythril Katana",   durationSec: 45, gems: 80000,  materials: { "Mythril Ore": 10, "Wood": 8 } },
        { id: "Magma Cleaver",    durationSec: 60, gems: 400000, materials: { "Magma Ore": 12, "Coal": 8, "Wood": 10 } },
        { id: "Copper Pickaxe",   durationSec: 12, gems: 200,    materials: { "Copper Ore": 5, "Wood": 3 } },
        { id: "Iron Pickaxe",     durationSec: 20, gems: 1500,   materials: { "Iron Ore": 6, "Wood": 4 } },
        { id: "Steel Pickaxe",    durationSec: 30, gems: 6000,   materials: { "Iron Ore": 8, "Coal": 6, "Wood": 4 } },
        { id: "Copper Axe",       durationSec: 12, gems: 200,    materials: { "Copper Ore": 5, "Wood": 3 } },
        { id: "Iron Axe",         durationSec: 20, gems: 1500,   materials: { "Iron Ore": 6, "Wood": 4 } }
    ],
    armor: [
        { id: "Copper Helmet",       durationSec: 10, gems: 150,    materials: { "Copper Ore": 4 } },
        { id: "Copper Chestplate",   durationSec: 15, gems: 250,    materials: { "Copper Ore": 6 } },
        { id: "Copper Leggings",     durationSec: 12, gems: 200,    materials: { "Copper Ore": 5 } },
        { id: "Steel Helmet",        durationSec: 18, gems: 2000,   materials: { "Iron Ore": 5, "Coal": 4 } },
        { id: "Steel Chestplate",    durationSec: 25, gems: 3500,   materials: { "Iron Ore": 8, "Coal": 6 } },
        { id: "Steel Leggings",      durationSec: 20, gems: 2500,   materials: { "Iron Ore": 6, "Coal": 5 } },
        { id: "Frostium Helmet",     durationSec: 25, gems: 12000,  materials: { "Frostium Ore": 6 } },
        { id: "Frostium Chestplate", durationSec: 35, gems: 20000,  materials: { "Frostium Ore": 10 } },
        { id: "Frostium Leggings",   durationSec: 30, gems: 15000,  materials: { "Frostium Ore": 8 } },
        { id: "Mythril Chestplate",  durationSec: 45, gems: 75000,  materials: { "Mythril Ore": 10 } },
        { id: "Magma Chestplate",    durationSec: 60, gems: 300000, materials: { "Magma Ore": 12, "Coal": 8 } }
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
