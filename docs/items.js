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

var RUNE_DEFS = {
    "Warden Rune":    { name: "Warden Rune",    short: "Warden",    slot: "armor",  color: [95, 165, 240],  price: 550, applyFee: 240, statLine: "+10% Damage Reduction",          desc: "Imbue onto Armor for +10% damage reduction per piece." },
    "Thorns Rune":    { name: "Thorns Rune",    short: "Thorns",    slot: "armor",  color: [175, 92, 225],  price: 600, applyFee: 250, statLine: "Reflects 35% Melee DMG",         desc: "Imbue onto Armor to reflect melee damage back at attackers." },
    "Vitality Rune":  { name: "Vitality Rune",  short: "Vitality",  slot: "armor",  color: [72, 215, 118],  price: 500, applyFee: 200, statLine: "+45 Max HP & +25% Regen",        desc: "Imbue onto Armor to boost maximum health and regeneration." },
    "Swiftness Rune": { name: "Swiftness Rune", short: "Swiftness", slot: "armor",  color: [110, 225, 245], price: 520, applyFee: 200, statLine: "+0.35 Speed & +25% Stam Regen",  desc: "Imbue onto Armor for swift footwork and stamina recovery." },
    "Lightning Rune": { name: "Lightning Rune", short: "Lightning", slot: "weapon", color: [248, 226, 62],  price: 780, applyFee: 300, statLine: "30% Chain Shock (+45% DMG)",     desc: "Imbue onto a Sword to call down chain lightning arcs on hit." },
    "Lifesteal Rune": { name: "Lifesteal Rune", short: "Lifesteal", slot: "weapon", color: [225, 58, 78],   price: 820, applyFee: 320, statLine: "Heal 12% of Sword DMG",          desc: "Imbue onto a Sword to siphon enemy vitality with every strike." },
    "Flame Rune":     { name: "Flame Rune",     short: "Flame",     slot: "weapon", color: [248, 122, 34],  price: 650, applyFee: 260, statLine: "Ignites Enemies (Burn DoT)",     desc: "Imbue onto a Sword to scorch foes with lingering fire damage." },
    "Harvest Rune":   { name: "Harvest Rune",   short: "Harvest",   slot: "tool",   color: [224, 178, 52],  price: 520, applyFee: 200, statLine: "+35% Gather & 40% Bonus Ore",    desc: "Imbue onto a Pickaxe or Axe for faster gathering and bonus drops." },
    "Luck Rune":      { name: "Luck Rune",      short: "Luck",      slot: "any",    color: [72, 232, 168],  price: 680, applyFee: 280, statLine: "+25% Bonus Gems from Drops",     desc: "Imbue onto any Weapon, Tool, or Armor to boost Gem drops." }
};

var RUNE_ORDER = [
    "Warden Rune", "Thorns Rune", "Vitality Rune", "Swiftness Rune",
    "Lightning Rune", "Lifesteal Rune", "Flame Rune", "Harvest Rune", "Luck Rune"
];

var CONSUMABLE_ITEMS = {
    "Bandage":        { name: "Bandage",        kind: "bandage",  color: [232, 232, 238], accent: [215, 52, 58],  price: 50,  effect: "heal",     pct: 0.25, durationSec: 0,  statLine: "Restores 25% HP",                     desc: "Quick field wrap. Put in hotbar [1-6] or press [B]." },
    "Health Potion":  { name: "Health Potion",  kind: "potion",   color: [225, 48, 62],   accent: [255, 165, 170],price: 140, effect: "heal",     pct: 0.50, durationSec: 0,  statLine: "Restores 50% HP",                     desc: "Concentrated crimson brew for heavy healing." },
    "Mana Potion":    { name: "Mana Potion",    kind: "potion",   color: [52, 130, 242],  accent: [160, 210, 255],price: 60,  effect: "mana",     pct: 0.35, durationSec: 0,  statLine: "Restores 35% Mana",                   desc: "Arcane elixir. Put in hotbar [1-6] or press [M]." },
    "Regen Potion":   { name: "Regen Potion",   kind: "potion",   color: [76, 222, 126],  accent: [185, 255, 205],price: 180, effect: "regen",    mult: 3.2, durationSec: 25, statLine: "25s: +220% HP & Mana Regen",          desc: "Rapidly restores health and mana over 25 seconds." },
    "Damage Potion":  { name: "Damage Potion",  kind: "potion",   color: [242, 114, 34],  accent: [255, 208, 120],price: 220, effect: "damage",   mult: 1.35,durationSec: 30, statLine: "30s: +35% Sword & Spell DMG",         desc: "Fierce tonic that surges weapon and spell power." },
    "Mining Potion":  { name: "Mining Potion",  kind: "potion",   color: [238, 198, 52],  accent: [255, 242, 170],price: 160, effect: "mining",   mult: 1.55,durationSec: 45, statLine: "45s: +55% Mining & Chopping",         desc: "Sharpens focus to shatter ores and timber rapidly." },
    "Swift Potion":   { name: "Swift Potion",   kind: "potion",   color: [98, 224, 248],  accent: [210, 248, 255],price: 170, effect: "swift",    spd: 0.75, durationSec: 30, statLine: "30s: +0.75 Speed & +60% Stam",        desc: "Wind-infused draught for speed and stamina recovery." },
    "Ironhide Potion":{ name: "Ironhide Potion",kind: "potion",   color: [164, 176, 194], accent: [225, 232, 242],price: 210, effect: "ironhide", dr: 0.25,  durationSec: 30, statLine: "30s: +25% DMG Reduction & +20 DEF",   desc: "Hardens your guard against dungeon and boss hits." }
};

var CONSUMABLE_ORDER = [
    "Bandage", "Health Potion", "Mana Potion", "Regen Potion",
    "Damage Potion", "Mining Potion", "Swift Potion", "Ironhide Potion"
];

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

function isRuneItem(id) {
    return Boolean(id && RUNE_DEFS[id]);
}

function isConsumableItem(id) {
    return Boolean(id && CONSUMABLE_ITEMS[id]);
}

function isStackableItem(id) {
    return Boolean(id && (RESOURCE_ITEMS[id] || RUNE_DEFS[id] || CONSUMABLE_ITEMS[id]));
}

function isEnchantableItem(id) {
    return Boolean(isSwordItem(id) || isToolItem(id) || isArmorItem(id));
}

function canApplyRuneToItem(runeId, itemId) {
    var rd = RUNE_DEFS[runeId];
    if (!rd || !isEnchantableItem(itemId)) return false;
    if (rd.slot === "any") return true;
    if (rd.slot === "weapon") return isSwordItem(itemId);
    if (rd.slot === "tool") return isToolItem(itemId);
    if (rd.slot === "armor") return isArmorItem(itemId);
    return false;
}

function getItemDescription(id, runeId) {
    if (!id) return "";
    var base = id;
    if (RESOURCE_ITEMS[id]) base = RESOURCE_ITEMS[id].biome + " — " + RESOURCE_ITEMS[id].desc;
    else if (RUNE_DEFS[id]) base = "Enchant Rune (" + RUNE_DEFS[id].slot + ") • " + RUNE_DEFS[id].statLine;
    else if (CONSUMABLE_ITEMS[id]) base = CONSUMABLE_ITEMS[id].statLine + " — " + CONSUMABLE_ITEMS[id].desc;
    else if (SWORD_STATS[id]) base = "Sword • DMG " + SWORD_STATS[id].dmg + " • KB " + SWORD_STATS[id].kb;
    else if (TOOL_STATS[id]) base = (TOOL_STATS[id].kind === "pickaxe" ? "Pickaxe" : "Axe") + " • Power " + TOOL_STATS[id].power;
    else if (ARMOR_STATS[id]) base = "Armor (" + ARMOR_STATS[id].slot + ") • +" + ARMOR_STATS[id].defense + " DEF";
    else if (isRingItem(id)) base = "Summon Ring — Click to summon allied Slimes using Mana.";
    if (runeId && RUNE_DEFS[runeId]) {
        base += "  [" + RUNE_DEFS[runeId].short + ": " + RUNE_DEFS[runeId].statLine + "]";
    }
    return base;
}

function getPlayerRuneBonuses(p) {
    var out = {
        dmgReduction: 0,
        thornsPct: 0,
        bonusHp: 0,
        hpRegenMult: 1,
        bonusSpd: 0,
        staminaRegenMult: 1,
        lightningChance: 0,
        lifestealPct: 0,
        flameOnHit: false,
        harvestPowerMult: 1,
        harvestBonusDropChance: 0,
        luckGemMult: 1
    };
    if (!p) return out;

    // 1. Check all 3 equipped armor slots
    var armorKeys = ["helmet", "chestplate", "leggings"];
    for (var i = 0; i < armorKeys.length; i++) {
        var piece = p.armorSlots && p.armorSlots[armorKeys[i]];
        if (!piece || !piece.rune) continue;
        var r = piece.rune;
        if (r === "Warden Rune") out.dmgReduction += 0.10;
        else if (r === "Thorns Rune") out.thornsPct += 0.35;
        else if (r === "Vitality Rune") { out.bonusHp += 45; out.hpRegenMult += 0.25; }
        else if (r === "Swiftness Rune") { out.bonusSpd += 0.35; out.staminaRegenMult += 0.25; }
        else if (r === "Luck Rune") out.luckGemMult += 0.25;
    }

    // 2. Check currently selected hotbar weapon/tool
    var heldObj = p.hotbarSlots && p.hotbarSlots[p.selectedInventory];
    if (heldObj && heldObj.rune) {
        var hr = heldObj.rune;
        if (hr === "Lightning Rune" && isSwordItem(heldObj.id)) out.lightningChance = 0.30;
        else if (hr === "Lifesteal Rune" && isSwordItem(heldObj.id)) out.lifestealPct = 0.12;
        else if (hr === "Flame Rune" && isSwordItem(heldObj.id)) out.flameOnHit = true;
        else if (hr === "Harvest Rune" && isToolItem(heldObj.id)) {
            out.harvestPowerMult += 0.35;
            out.harvestBonusDropChance += 0.40;
        } else if (hr === "Luck Rune") {
            out.luckGemMult += 0.25;
        }
    }

    out.dmgReduction = Math.min(0.45, out.dmgReduction);
    return out;
}

function getPlayerBuffBonuses(p) {
    var out = {
        dmgMult: 1,
        miningMult: 1,
        hpRegenMult: 1,
        manaRegenMult: 1,
        bonusSpd: 0,
        staminaRegenMult: 1,
        dmgReduction: 0,
        bonusDef: 0
    };
    if (!p || !p.activeBuffs) return out;
    var now = Date.now();
    var anyExpired = false;
    for (var key in p.activeBuffs) {
        var bf = p.activeBuffs[key];
        if (!bf || now >= bf.expiresAt) {
            delete p.activeBuffs[key];
            anyExpired = true;
            continue;
        }
        if (key === "damage") out.dmgMult *= (bf.mult || 1.35);
        else if (key === "mining") out.miningMult *= (bf.mult || 1.55);
        else if (key === "regen") { out.hpRegenMult *= (bf.mult || 3.2); out.manaRegenMult *= (bf.mult || 3.2); }
        else if (key === "swift") { out.bonusSpd += (bf.spd || 0.75); out.staminaRegenMult *= 1.6; }
        else if (key === "ironhide") { out.dmgReduction += (bf.dr || 0.25); out.bonusDef += 20; }
    }
    if (anyExpired && typeof syncPlayerDerivedStats === "function") {
        syncPlayerDerivedStats(p);
    }
    return out;
}

function useConsumableItem(p, itemId, hotbarIdx) {
    if (!p || !isConsumableItem(itemId)) return false;
    var def = CONSUMABLE_ITEMS[itemId];
    var consumed = false;

    // If used from a specific hotbar slot, deduct from that exact slot first
    if (typeof hotbarIdx === "number" && p.hotbarSlots && p.hotbarSlots[hotbarIdx] && p.hotbarSlots[hotbarIdx].id === itemId) {
        p.hotbarSlots[hotbarIdx].qty = (p.hotbarSlots[hotbarIdx].qty || 1) - 1;
        if (p.hotbarSlots[hotbarIdx].qty <= 0) p.hotbarSlots[hotbarIdx] = null;
        consumed = true;
    } else {
        // Otherwise deduct 1 from hotbar first, then main inventory
        var groups = [p.hotbarSlots, p.invSlots];
        for (var g = 0; g < groups.length && !consumed; g++) {
            var arr = groups[g];
            if (!arr) continue;
            for (var i = 0; i < arr.length; i++) {
                if (arr[i] && arr[i].id === itemId) {
                    arr[i].qty = (arr[i].qty || 1) - 1;
                    if (arr[i].qty <= 0) arr[i] = null;
                    consumed = true;
                    break;
                }
            }
        }
    }
    if (!consumed) return false;

    var healMult = typeof getPlayerSkillBonuses === "function" ? getPlayerSkillBonuses(p).healBoostMult : 1;
    if (def.effect === "heal") {
        p.hp = constrain(p.hp + p.maxHp * def.pct * healMult, 0, p.maxHp);
    } else if (def.effect === "mana") {
        p.mana = constrain(p.mana + p.maxMana * def.pct * healMult, 0, p.maxMana);
    } else if (def.durationSec > 0) {
        if (!p.activeBuffs) p.activeBuffs = {};
        p.activeBuffs[def.effect] = {
            name: def.name,
            color: def.color,
            mult: def.mult,
            spd: def.spd,
            dr: def.dr,
            expiresAt: Date.now() + def.durationSec * 1000
        };
    }

    if (typeof GameSFX !== "undefined") GameSFX.playPotion();
    if (typeof recordGameEvent === "function") recordGameEvent("potion", itemId);
    syncPlayerDerivedStats(p);
    savePlayerInventoryState(p);
    return true;
}

function applyRuneToEquipment(p, runeId, targetGroup, targetIndex) {
    if (!p || !RUNE_DEFS[runeId]) return { ok: false, reason: "Invalid rune" };
    var targetItem = null;
    if (targetGroup === "armor") targetItem = p.armorSlots && p.armorSlots[targetIndex];
    else if (targetGroup === "hotbar") targetItem = p.hotbarSlots && p.hotbarSlots[targetIndex];
    else if (targetGroup === "inv") targetItem = p.invSlots && p.invSlots[targetIndex];

    if (!targetItem || !canApplyRuneToItem(runeId, targetItem.id)) {
        return { ok: false, reason: "Incompatible item for " + runeId };
    }
    var rd = RUNE_DEFS[runeId];
    if (getInventoryItemCount(p, runeId) < 1) {
        return { ok: false, reason: "You don't own " + runeId };
    }
    if (gems < rd.applyFee) {
        return { ok: false, reason: "Need " + rd.applyFee + " Gems to imbue" };
    }
    var mats = {};
    mats[runeId] = 1;
    consumeInventoryResources(p, mats);
    changeGems(-rd.applyFee);
    targetItem.rune = runeId;
    if (typeof recordGameEvent === "function") recordGameEvent("imbue", runeId);
    if (typeof GameSFX !== "undefined") GameSFX.playAchievement();
    syncPlayerDerivedStats(p);
    savePlayerInventoryState(p);
    return { ok: true, item: targetItem };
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

    // 1. Sync 6-slot hotbar string array so all legacy & new code stays in lockstep
    var hbLen = (p.hotbarSlots && p.hotbarSlots.length) || 6;
    for (var i = 0; i < hbLen; i++) {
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

    // 3. Recompute total armorPoint from the 3 armor slots + Tank skills + Ironhide potion buff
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
    totalDef += getPlayerBuffBonuses(p).bonusDef;
    p.armorPoint = totalDef;

    // 3b. Recompute skill-tree + rune + potion buff derived pools, speed, regen & spell unlocks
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
            if (item && RESOURCE_ITEMS[item.id]) {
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

function addItemToPlayerInventory(p, itemId, qty, preferEquip, preRune) {
    if (!p || !itemId) return false;
    var count = qty || 1;

    // 1. Stackable item (resources, runes, consumables): merge into existing stack first
    if (isStackableItem(itemId)) {
        // Consumables prefer hotbar if preferEquip is true!
        var groups = (isConsumableItem(itemId) && preferEquip) ? [p.hotbarSlots, p.invSlots] : [p.invSlots, p.hotbarSlots];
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
        for (var g = 0; g < groups.length; g++) {
            for (var i = 0; i < groups[g].length; i++) {
                if (!groups[g][i]) {
                    groups[g][i] = { id: itemId, qty: count };
                    syncPlayerDerivedStats(p);
                    savePlayerInventoryState(p);
                    return true;
                }
            }
        }
        return false;
    }

    var newObj = { id: itemId, qty: 1 };
    if (preRune && RUNE_DEFS[preRune]) newObj.rune = preRune;

    // 2. Armor piece: if preferEquip and matching armor slot is empty, auto-equip directly!
    if (isArmorItem(itemId) && preferEquip) {
        var slotName = ARMOR_STATS[itemId].slot;
        if (!p.armorSlots[slotName]) {
            p.armorSlots[slotName] = newObj;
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
                targetOrder[g][i] = newObj;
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
    if (typeof recordGameEvent === "function") recordGameEvent("forge", itemId);
    savePlayerInventoryState(p);
    return { ok: true, itemId: itemId };
}
