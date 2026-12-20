// =========================================================
// CENTRAL ITEM, EQUIPMENT, ARMOR, ARTIFACT, CLASS & BLACKSMITH REGISTRY
// =========================================================

var RESOURCE_ITEMS = {
    "Wood":         { name: "Wood",         color: [130, 82, 38],   biome: "All Biomes", sellValue: 6,   desc: "Sturdy timber chopped from trees." },
    "Stone":        { name: "Stone",        color: [130, 130, 136], biome: "All Biomes", sellValue: 8,   desc: "Solid rock mined from boulders." },
    "Copper Ore":   { name: "Copper Ore",   color: [214, 114, 52],  biome: "Plains",     sellValue: 14,  desc: "Warm orange ore found in the Slime Plains." },
    "Coal":         { name: "Coal",         color: [45, 45, 50],    biome: "Desert",     sellValue: 18,  desc: "Fuel ore used to smelt Iron into Steel." },
    "Iron Ore":     { name: "Iron Ore",     color: [185, 192, 200], biome: "Desert",     sellValue: 28,  desc: "Strong metallic ore mined across the Desert." },
    "Frostium Ore": { name: "Frostium Ore", color: [96, 196, 245],  biome: "Snow",       sellValue: 65,  desc: "Glacial crystal ore from the Snow biome." },
    "Mythril Ore":  { name: "Mythril Ore",  color: [52, 212, 152],  biome: "Forest",     sellValue: 140, desc: "Radiant green ore from the Elf Forest." },
    "Magma Ore":    { name: "Magma Ore",    color: [242, 82, 24],   biome: "Molten",     sellValue: 280, desc: "Volcanic ore from the Molten biome." }
};

var RESOURCE_ORDER = [
    "Wood", "Stone", "Copper Ore", "Coal",
    "Iron Ore", "Frostium Ore", "Mythril Ore", "Magma Ore"
];

// Exponential 5-Tier Swords (Plains -> Desert -> Snow -> Elf -> Molten, gentler knockback)
var SWORD_STATS = {
    // Tier 1 — Plains
    "Iron Sword":       { dmg: 18,    kb: 0.65, tier: 1, sellValue: 40,    collision: [30, 45, 60, 75],                                           bladeCol: [110, 112, 118], handleCol: [101, 67, 33],  len: 85,  tip: 105, width: 10, desc: "Reliable starter iron blade." },
    "Copper Blade":     { dmg: 34,    kb: 0.70, tier: 1, sellValue: 85,    collision: [30, 45, 60, 75, 90, 105],                                  bladeCol: [214, 114, 52],  handleCol: [101, 67, 33],  len: 105, tip: 124, width: 11, desc: "Forged from Plains Copper Ore & Wood." },
    "Long Sword":       { dmg: 55,    kb: 0.75, tier: 1, sellValue: 175,   collision: [30, 45, 60, 75, 90, 105, 120],                             bladeCol: [125, 128, 136], handleCol: [101, 67, 33],  len: 125, tip: 145, width: 10, desc: "Longer reach premade blade." },
    // Tier 2 — Desert
    "Penatrator":       { dmg: 140,   kb: 0.80, tier: 2, sellValue: 700,   collision: [30, 45, 60, 75, 90, 105, 120, 135],                        bladeCol: [158, 162, 170], handleCol: [88, 54, 26],   len: 140, tip: 160, width: 20, desc: "Wide heavy crossguard sword." },
    "Steel Greatsword": { dmg: 240,   kb: 0.85, tier: 2, sellValue: 500,   collision: [30, 45, 60, 75, 90, 105, 120, 135, 150],                   bladeCol: [165, 175, 188], handleCol: [78, 50, 26],   len: 148, tip: 170, width: 16, desc: "Smelted from Desert Iron & Coal." },
    "Dagmor":           { dmg: 520,   kb: 0.90, tier: 2, sellValue: 2250,  collision: [30, 45, 60, 75, 90, 105, 120, 135, 150, 165, 180],         bladeCol: [38, 38, 44],    handleCol: [215, 180, 20], len: 155, tip: 175, width: 20, desc: "Dark gold-hilted champion blade." },
    // Tier 3 — Snow
    "Frostium Saber":   { dmg: 1400,  kb: 0.95, tier: 3, sellValue: 1600,  collision: [30, 45, 60, 75, 90, 105, 120, 135, 150, 165],              bladeCol: [96, 196, 245],  handleCol: [70, 95, 120],  len: 162, tip: 184, width: 13, desc: "Keen glacial saber forged from Frostium." },
    // Tier 4 — Elf Forest
    "Mythril Katana":   { dmg: 4800,  kb: 1.00, tier: 4, sellValue: 4500,  collision: [30, 45, 60, 75, 90, 105, 120, 135, 150, 165, 180],         bladeCol: [52, 212, 152],  handleCol: [42, 74, 58],   len: 176, tip: 198, width: 10, desc: "Razor-light emerald blade of Mythril." },
    // Tier 5 — Molten
    "Dragon Slayer":    { dmg: 13000, kb: 1.05, tier: 5, sellValue: 14000, collision: [30, 45, 60, 75, 90, 105, 120, 135, 150, 165, 180, 195, 210], bladeCol: [168, 22, 22],   handleCol: [88, 54, 26],   len: 190, tip: 215, width: 20, desc: "Colossal crimson-forged greatsword." },
    "Magma Cleaver":    { dmg: 18500, kb: 1.10, tier: 5, sellValue: 11500, collision: [30, 45, 60, 75, 90, 105, 120, 135, 150, 165, 180, 195, 210], bladeCol: [242, 82, 24],   handleCol: [52, 34, 34],   len: 195, tip: 220, width: 20, desc: "Volcanic blade forged from Magma Ore." }
};

// NEW 5-Tier Wands — left-click fires Mana Pellets directly!
var WAND_STATS = {
    "Apprentice Wand": { dmg: 24,    manaCost: 4,  reload: 16, spd: 6.5, range: 460, kb: 0.45, tier: 1, sellValue: 70,    color: [75, 168, 248],  shaftCol: [122, 84, 46],  desc: "Carved oak wand firing swift Mana Pellets." },
    "Sandstone Staff": { dmg: 165,   manaCost: 7,  reload: 15, spd: 7.2, range: 520, kb: 0.55, tier: 2, sellValue: 460,   color: [225, 168, 72],  shaftCol: [164, 126, 68], desc: "Desert-forged staff channeling radiant mana bolts." },
    "Frostbite Wand":  { dmg: 1250,  manaCost: 12, reload: 14, spd: 7.8, range: 580, kb: 0.65, tier: 3, sellValue: 1500,  color: [110, 224, 255], shaftCol: [74, 108, 136], desc: "Frostium wand loosing biting glacial mana pellets." },
    "Druid Staff":     { dmg: 4200,  manaCost: 18, reload: 13, spd: 8.4, range: 640, kb: 0.72, tier: 4, sellValue: 4400,  color: [62, 232, 142],  shaftCol: [56, 98, 66],   desc: "Mythril forest staff surging with verdant arcane energy." },
    "Magma Scepter":   { dmg: 15500, manaCost: 26, reload: 12, spd: 9.0, range: 700, kb: 0.80, tier: 5, sellValue: 11000, color: [255, 110, 34],  shaftCol: [66, 38, 36],   desc: "Volcanic scepter firing scorching molten mana orbs." }
};

// NEW 5-Tier Bows — left-click draws & fires arrows!
var BOW_STATS = {
    "Hunter Bow":      { dmg: 28,    staminaCost: 4,  reload: 24, spd: 8.5,  range: 540, kb: 0.55, tier: 1, sellValue: 70,    color: [145, 92, 42],   desc: "Light recurve bow firing crisp wooden arrows." },
    "Desert Recurve":  { dmg: 195,   staminaCost: 6,  reload: 22, spd: 9.5,  range: 620, kb: 0.65, tier: 2, sellValue: 470,   color: [208, 148, 68],  desc: "Iron-backed desert recurve with fast draw speed." },
    "Glacier Longbow": { dmg: 1450,  staminaCost: 8,  reload: 20, spd: 10.5, range: 700, kb: 0.75, tier: 3, sellValue: 1550,  color: [118, 212, 248], desc: "Frostium longbow loosing razor-cold shafts." },
    "Elven Warbow":    { dmg: 4900,  staminaCost: 10, reload: 18, spd: 11.5, range: 780, kb: 0.82, tier: 4, sellValue: 4500,  color: [58, 218, 128],  desc: "Masterwork Mythril warbow of the Elf Forest." },
    "Obsidian Bow":    { dmg: 17500, staminaCost: 12, reload: 17, spd: 12.2, range: 860, kb: 0.90, tier: 5, sellValue: 11200, color: [242, 92, 34],   desc: "Volcanic heavy bow firing blazing magma-tipped arrows." }
};

// NEW 5-Tier Shields — left-click/swing bashes enemies with heavy block/def bonus!
var SHIELD_STATS = {
    "Oak Shield":         { dmg: 20,    blockDef: 12,   kb: 1.10, tier: 1, sellValue: 70,    collision: [28, 42, 56], color: [148, 98, 48],   trimCol: [96, 62, 30],   desc: "Sturdy oak shield for bashing & blocking (+12 DEF held)." },
    "Steel Bulwark":      { dmg: 180,   blockDef: 85,   kb: 1.25, tier: 2, sellValue: 460,   collision: [28, 44, 60], color: [146, 158, 174], trimCol: [88, 98, 112],  desc: "Reinforced steel bulwark with forceful bash (+85 DEF held)." },
    "Frost Aegis":        { dmg: 1100,  blockDef: 420,  kb: 1.35, tier: 3, sellValue: 1500,  collision: [28, 46, 64], color: [105, 205, 248], trimCol: [56, 118, 156], desc: "Glacial Frostium aegis deflecting fierce hits (+420 DEF held)." },
    "Mythril Buckler":    { dmg: 3800,  blockDef: 1500, kb: 1.40, tier: 4, sellValue: 4400,  collision: [28, 46, 64], color: [52, 214, 150],  trimCol: [32, 116, 86],  desc: "Radiant Mythril shield built for guardians (+1500 DEF held)." },
    "Magma Tower Shield": { dmg: 14000, blockDef: 4800, kb: 1.50, tier: 5, sellValue: 11000, collision: [30, 48, 66], color: [242, 86, 26],   trimCol: [94, 34, 24],   desc: "Colossal volcanic tower shield (+4800 DEF held)." }
};

var TOOL_STATS = {
    "Wood Pickaxe":     { kind: "pickaxe", power: 18, tier: 1, sellValue: 20,   headCol: [148, 96, 46],   handleCol: [101, 67, 33], desc: "Basic wooden pickaxe for rocks & ores." },
    "Copper Pickaxe":   { kind: "pickaxe", power: 30, tier: 2, sellValue: 65,   headCol: [214, 114, 52],  handleCol: [101, 67, 33], desc: "Faster copper pickaxe." },
    "Iron Pickaxe":     { kind: "pickaxe", power: 46, tier: 3, sellValue: 360,  headCol: [185, 192, 200], handleCol: [101, 67, 33], desc: "Sturdy iron pickaxe for tough ores." },
    "Steel Pickaxe":    { kind: "pickaxe", power: 68, tier: 4, sellValue: 1100, headCol: [116, 132, 148], handleCol: [88, 56, 28],  desc: "Heavy steel pickaxe for rare biome ores." },
    "Frostium Pickaxe": { kind: "pickaxe", power: 92, tier: 5, sellValue: 2200, headCol: [96, 196, 245],  handleCol: [70, 95, 120], desc: "Chilled pickaxe that shatters stone fast." },
    "Wood Axe":         { kind: "axe",     power: 20, tier: 1, sellValue: 20,   headCol: [148, 96, 46],   handleCol: [101, 67, 33], desc: "Basic wooden axe for chopping trees." },
    "Copper Axe":       { kind: "axe",     power: 34, tier: 2, sellValue: 65,   headCol: [214, 114, 52],  handleCol: [101, 67, 33], desc: "Sharp copper axe." },
    "Iron Axe":         { kind: "axe",     power: 52, tier: 3, sellValue: 360,  headCol: [185, 192, 200], handleCol: [101, 67, 33], desc: "Heavy iron axe for rapid felling." },
    "Steel Axe":        { kind: "axe",     power: 74, tier: 4, sellValue: 1100, headCol: [116, 132, 148], handleCol: [88, 56, 28],  desc: "Masterwork steel woodsman axe." }
};

// Exponential 5-Tier Armor Defense:
// Plains (Copper 14 / Bronze 22) -> Desert (Iron 95 / Steel 165) ->
// Snow (Gold 580 / Frostium 920) -> Elf (Diamond 2600 / Mythril 4200) -> Molten (Magma 12000)
var ARMOR_STATS = {
    // Classic Shop Sets (Todd)
    "Bronze Helmet":       { slot: "helmet",     defense: 6,    tier: 1, sellValue: 55,    color: [209, 132, 23],  desc: "Bronze headgear (+6 DEF)." },
    "Bronze Chestplate":   { slot: "chestplate", defense: 10,   tier: 1, sellValue: 80,    color: [209, 132, 23],  desc: "Bronze breastplate (+10 DEF)." },
    "Bronze Leggings":     { slot: "leggings",   defense: 6,    tier: 1, sellValue: 60,    color: [209, 132, 23],  desc: "Bronze greaves (+6 DEF)." },
    "Iron Helmet":         { slot: "helmet",     defense: 26,   tier: 2, sellValue: 160,   color: [220, 220, 225], desc: "Iron helmet (+26 DEF)." },
    "Iron Chestplate":     { slot: "chestplate", defense: 43,   tier: 2, sellValue: 240,   color: [220, 220, 225], desc: "Iron chestplate (+43 DEF)." },
    "Iron Leggings":       { slot: "leggings",   defense: 26,   tier: 2, sellValue: 180,   color: [220, 220, 225], desc: "Iron leggings (+26 DEF)." },
    "Gold Helmet":         { slot: "helmet",     defense: 160,  tier: 3, sellValue: 520,   color: [224, 191, 0],   desc: "Golden helmet (+160 DEF)." },
    "Gold Chestplate":     { slot: "chestplate", defense: 260,  tier: 3, sellValue: 760,   color: [224, 191, 0],   desc: "Golden chestplate (+260 DEF)." },
    "Gold Leggings":       { slot: "leggings",   defense: 160,  tier: 3, sellValue: 560,   color: [224, 191, 0],   desc: "Golden leggings (+160 DEF)." },
    "Diamond Helmet":      { slot: "helmet",     defense: 720,  tier: 4, sellValue: 1350,  color: [50, 90, 220],   desc: "Diamond helmet (+720 DEF)." },
    "Diamond Chestplate":  { slot: "chestplate", defense: 1160, tier: 4, sellValue: 2000,  color: [50, 90, 220],   desc: "Diamond chestplate (+1160 DEF)." },
    "Diamond Leggings":    { slot: "leggings",   defense: 720,  tier: 4, sellValue: 1500,  color: [50, 90, 220],   desc: "Diamond leggings (+720 DEF)." },
    // Blacksmith Custom Forged Biome Armor Pieces
    "Copper Helmet":       { slot: "helmet",     defense: 4,    tier: 1, sellValue: 45,    color: [214, 114, 52],  desc: "Forged copper helm (+4 DEF)." },
    "Copper Chestplate":   { slot: "chestplate", defense: 6,    tier: 1, sellValue: 75,    color: [214, 114, 52],  desc: "Forged copper plate (+6 DEF)." },
    "Copper Leggings":     { slot: "leggings",   defense: 4,    tier: 1, sellValue: 55,    color: [214, 114, 52],  desc: "Forged copper greaves (+4 DEF)." },
    "Steel Helmet":        { slot: "helmet",     defense: 45,   tier: 2, sellValue: 260,   color: [130, 144, 158], desc: "Smelted steel helm (+45 DEF)." },
    "Steel Chestplate":    { slot: "chestplate", defense: 75,   tier: 2, sellValue: 430,   color: [130, 144, 158], desc: "Smelted steel plate (+75 DEF)." },
    "Steel Leggings":      { slot: "leggings",   defense: 45,   tier: 2, sellValue: 330,   color: [130, 144, 158], desc: "Smelted steel greaves (+45 DEF)." },
    "Frostium Helmet":     { slot: "helmet",     defense: 255,  tier: 3, sellValue: 920,   color: [96, 196, 245],  desc: "Glacial Frostium helm (+255 DEF)." },
    "Frostium Chestplate": { slot: "chestplate", defense: 410,  tier: 3, sellValue: 1550,  color: [96, 196, 245],  desc: "Glacial Frostium plate (+410 DEF)." },
    "Frostium Leggings":   { slot: "leggings",   defense: 255,  tier: 3, sellValue: 1150,  color: [96, 196, 245],  desc: "Glacial Frostium greaves (+255 DEF)." },
    "Mythril Helmet":      { slot: "helmet",     defense: 1160, tier: 4, sellValue: 2600,  color: [52, 212, 152],  desc: "Elf Mythril helm (+1160 DEF)." },
    "Mythril Chestplate":  { slot: "chestplate", defense: 1880, tier: 4, sellValue: 4100,  color: [52, 212, 152],  desc: "Elf Mythril plate (+1880 DEF)." },
    "Mythril Leggings":    { slot: "leggings",   defense: 1160, tier: 4, sellValue: 3100,  color: [52, 212, 152],  desc: "Elf Mythril greaves (+1160 DEF)." },
    "Magma Helmet":        { slot: "helmet",     defense: 3300, tier: 5, sellValue: 6200,  color: [242, 82, 24],   desc: "Volcanic Magma helm (+3300 DEF)." },
    "Magma Chestplate":    { slot: "chestplate", defense: 5400, tier: 5, sellValue: 10200, color: [242, 82, 24],   desc: "Volcanic Magma plate (+5400 DEF)." },
    "Magma Leggings":      { slot: "leggings",   defense: 3300, tier: 5, sellValue: 7600,  color: [242, 82, 24],   desc: "Volcanic Magma greaves (+3300 DEF)." }
};

// NEW Artifacts / Rings — equipable into player.armorSlots.artifact!
var ARTIFACT_STATS = {
    "Mana Shield Ring": {
        name: "Mana Shield Ring",
        passive: "mana_shield",
        color: [75, 168, 248],
        accent: [200, 236, 255],
        price: 1600,
        sellValue: 720,
        statLine: "Mana absorbs damage before HP",
        desc: "Channels incoming damage into your Mana pool before draining HP."
    },
    "Vampire Fang": {
        name: "Vampire Fang",
        passive: "vampire",
        lifestealPct: 0.06,
        color: [215, 42, 62],
        accent: [255, 220, 225],
        price: 2400,
        sellValue: 1080,
        statLine: "+6% Lifesteal on all hits",
        desc: "Crimson relic that heals you for 6% of all damage dealt."
    },
    "Storm Core": {
        name: "Storm Core",
        passive: "storm",
        everyNHits: 4,
        color: [248, 224, 58],
        accent: [145, 225, 255],
        price: 3200,
        sellValue: 1440,
        statLine: "Every 4th hit triggers Chain Lightning",
        desc: "Crackling storm relic that calls down chain lightning every 4th hit."
    },
    "Berserker Charm": {
        name: "Berserker Charm",
        passive: "berserker",
        lowHpThresh: 0.50,
        dmgMult: 1.30,
        color: [235, 76, 36],
        accent: [255, 198, 92],
        price: 2600,
        sellValue: 1170,
        statLine: "+30% DMG below 50% HP",
        desc: "Ignites battle fury, boosting all damage by 30% when under half HP."
    },
    "Miner's Emblem": {
        name: "Miner's Emblem",
        passive: "miner",
        gatherMult: 1.40,
        bonusOreChance: 0.35,
        color: [224, 174, 52],
        accent: [155, 168, 184],
        price: 1400,
        sellValue: 630,
        statLine: "+40% Gather Power & +35% Bonus Ore",
        desc: "Guild crest that speeds up gathering and grants bonus ore drops."
    },
    "Shadow Cloak": {
        name: "Shadow Cloak",
        passive: "shadow",
        bonusSpd: 0.25,
        dodgeBurstSpd: 0.65,
        color: [108, 72, 168],
        accent: [192, 158, 248],
        price: 2000,
        sellValue: 900,
        statLine: "+0.25 Speed & burst after dodge",
        desc: "Dark silk cloak granting swiftness and a speed surge after dodging."
    },
    "Regen Totem": {
        name: "Regen Totem",
        passive: "regen",
        flatHpRegen: 2.0,
        flatManaRegen: 1.5,
        color: [66, 214, 118],
        accent: [182, 252, 204],
        price: 1800,
        sellValue: 810,
        statLine: "+2 HP/s & +1.5 Mana/s regen",
        desc: "Carved vitality totem supplying steady flat HP and Mana regeneration."
    }
};

var ARTIFACT_ORDER = [
    "Mana Shield Ring", "Vampire Fang", "Storm Core",
    "Berserker Charm", "Miner's Emblem", "Shadow Cloak", "Regen Totem"
];

// Starter Classes (New Character Selection)
var STARTER_CLASSES = {
    "Warrior": {
        id: "Warrior",
        name: "Warrior",
        color: [215, 68, 56],
        weapon: "Iron Sword",
        starterItems: ["Iron Sword", "Wood Pickaxe", "Wood Axe"],
        starterSkills: ["Power Slash"],
        bonusHp: 20,
        bonusMana: 0,
        bonusStamina: 10,
        bonusSpd: 0,
        statSummary: "Iron Sword • +20 HP • +10 Stamina • Power Slash",
        desc: "Balanced melee fighter wielding an Iron Sword and Power Slash."
    },
    "Mage": {
        id: "Mage",
        name: "Mage",
        color: [68, 152, 245],
        weapon: "Apprentice Wand",
        starterItems: ["Apprentice Wand", "Wood Pickaxe", "Wood Axe"],
        starterSkills: ["Heal"],
        bonusHp: 0,
        bonusMana: 40,
        bonusStamina: 0,
        bonusSpd: 0,
        statSummary: "Apprentice Wand • +40 Mana • Heal",
        desc: "Arcane caster firing Mana Pellets with an Apprentice Wand and Heal."
    },
    "Ranger": {
        id: "Ranger",
        name: "Ranger",
        color: [62, 198, 108],
        weapon: "Hunter Bow",
        starterItems: ["Hunter Bow", "Wood Pickaxe", "Wood Axe"],
        starterSkills: ["Invisibility"],
        bonusHp: 0,
        bonusMana: 0,
        bonusStamina: 30,
        bonusSpd: 0.15,
        statSummary: "Hunter Bow • +30 Stamina • +0.15 SPD • Invisibility",
        desc: "Swift marksman loosing arrows with a Hunter Bow and Invisibility."
    },
    "Guardian": {
        id: "Guardian",
        name: "Guardian",
        color: [232, 174, 48],
        weapon: "Oak Shield",
        starterItems: ["Oak Shield", "Iron Sword", "Wood Pickaxe", "Wood Axe"],
        starterArmor: { helmet: "Copper Helmet" },
        starterSkills: ["War Cry"],
        bonusHp: 45,
        bonusMana: 0,
        bonusStamina: 10,
        bonusSpd: 0,
        statSummary: "Oak Shield • Copper Helm • +45 HP • War Cry",
        desc: "Stalwart defender bashing foes with an Oak Shield and War Cry."
    }
};

var STARTER_CLASS_ORDER = ["Warrior", "Mage", "Ranger", "Guardian"];

var _BS_SWORDS = [
    { id: "Copper Blade",       durationSec: 12, gems: 150,   materials: { "Copper Ore": 6, "Wood": 4 } },
    { id: "Steel Greatsword",   durationSec: 20, gems: 900,   materials: { "Iron Ore": 8, "Coal": 6, "Wood": 5 } },
    { id: "Frostium Saber",     durationSec: 30, gems: 3000,  materials: { "Frostium Ore": 10, "Wood": 6 } },
    { id: "Mythril Katana",     durationSec: 40, gems: 8500,  materials: { "Mythril Ore": 10, "Wood": 8 } },
    { id: "Magma Cleaver",      durationSec: 50, gems: 22000, materials: { "Magma Ore": 12, "Coal": 8, "Wood": 10 } }
];

var _BS_WANDS = [
    { id: "Apprentice Wand",    durationSec: 10, gems: 140,   materials: { "Wood": 6, "Copper Ore": 4 } },
    { id: "Sandstone Staff",    durationSec: 18, gems: 880,   materials: { "Iron Ore": 6, "Stone": 8, "Wood": 5 } },
    { id: "Frostbite Wand",     durationSec: 28, gems: 2900,  materials: { "Frostium Ore": 8, "Wood": 8 } },
    { id: "Druid Staff",        durationSec: 38, gems: 8400,  materials: { "Mythril Ore": 9, "Wood": 10 } },
    { id: "Magma Scepter",      durationSec: 48, gems: 21500, materials: { "Magma Ore": 10, "Coal": 8, "Wood": 8 } }
];

var _BS_BOWS = [
    { id: "Hunter Bow",         durationSec: 10, gems: 140,   materials: { "Wood": 8, "Stone": 3 } },
    { id: "Desert Recurve",     durationSec: 18, gems: 900,   materials: { "Iron Ore": 6, "Wood": 10, "Coal": 4 } },
    { id: "Glacier Longbow",    durationSec: 28, gems: 3000,  materials: { "Frostium Ore": 9, "Wood": 10 } },
    { id: "Elven Warbow",       durationSec: 38, gems: 8600,  materials: { "Mythril Ore": 10, "Wood": 12 } },
    { id: "Obsidian Bow",       durationSec: 48, gems: 22000, materials: { "Magma Ore": 11, "Stone": 12, "Wood": 10 } }
];

var _BS_SHIELDS = [
    { id: "Oak Shield",         durationSec: 10, gems: 140,   materials: { "Wood": 8, "Copper Ore": 4 } },
    { id: "Steel Bulwark",      durationSec: 20, gems: 880,   materials: { "Iron Ore": 10, "Coal": 6 } },
    { id: "Frost Aegis",        durationSec: 30, gems: 2900,  materials: { "Frostium Ore": 10, "Iron Ore": 6 } },
    { id: "Mythril Buckler",    durationSec: 40, gems: 8400,  materials: { "Mythril Ore": 11, "Wood": 6 } },
    { id: "Magma Tower Shield", durationSec: 50, gems: 21500, materials: { "Magma Ore": 12, "Coal": 10, "Iron Ore": 8 } }
];

var _BS_TOOLS = [
    { id: "Copper Pickaxe",     durationSec: 10, gems: 120,   materials: { "Copper Ore": 5, "Wood": 3 } },
    { id: "Iron Pickaxe",       durationSec: 16, gems: 700,   materials: { "Iron Ore": 6, "Wood": 4 } },
    { id: "Steel Pickaxe",      durationSec: 24, gems: 2200,  materials: { "Iron Ore": 8, "Coal": 6, "Wood": 4 } },
    { id: "Frostium Pickaxe",   durationSec: 32, gems: 4400,  materials: { "Frostium Ore": 8, "Wood": 5 } },
    { id: "Copper Axe",         durationSec: 10, gems: 120,   materials: { "Copper Ore": 5, "Wood": 3 } },
    { id: "Iron Axe",           durationSec: 16, gems: 700,   materials: { "Iron Ore": 6, "Wood": 4 } },
    { id: "Steel Axe",          durationSec: 24, gems: 2200,  materials: { "Iron Ore": 8, "Coal": 6, "Wood": 4 } }
];

var _BS_ARTIFACTS = [
    { id: "Miner's Emblem",     durationSec: 16, gems: 900,   materials: { "Copper Ore": 8, "Iron Ore": 6, "Stone": 10 } },
    { id: "Mana Shield Ring",   durationSec: 20, gems: 1400,  materials: { "Copper Ore": 6, "Frostium Ore": 5 } },
    { id: "Regen Totem",        durationSec: 20, gems: 1500,  materials: { "Wood": 12, "Copper Ore": 6, "Mythril Ore": 4 } },
    { id: "Shadow Cloak",       durationSec: 22, gems: 1800,  materials: { "Coal": 10, "Iron Ore": 8, "Wood": 8 } },
    { id: "Vampire Fang",       durationSec: 26, gems: 2400,  materials: { "Iron Ore": 10, "Frostium Ore": 6, "Coal": 8 } },
    { id: "Berserker Charm",    durationSec: 28, gems: 2600,  materials: { "Iron Ore": 10, "Magma Ore": 5, "Coal": 8 } },
    { id: "Storm Core",         durationSec: 32, gems: 3200,  materials: { "Frostium Ore": 8, "Mythril Ore": 6, "Magma Ore": 4 } }
];

var BLACKSMITH_RECIPES = {
    weapons: _BS_SWORDS.concat(_BS_WANDS, _BS_BOWS, _BS_SHIELDS, _BS_TOOLS),
    swords: _BS_SWORDS,
    wands: _BS_WANDS,
    bows: _BS_BOWS,
    shields: _BS_SHIELDS,
    tools: _BS_TOOLS,
    artifacts: _BS_ARTIFACTS,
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
    "Lightning Rune": { name: "Lightning Rune", short: "Lightning", slot: "weapon", color: [248, 226, 62],  price: 780, applyFee: 300, statLine: "30% Chain Shock (+45% DMG)",     desc: "Imbue onto any Weapon to call down chain lightning arcs on hit." },
    "Lifesteal Rune": { name: "Lifesteal Rune", short: "Lifesteal", slot: "weapon", color: [225, 58, 78],   price: 820, applyFee: 320, statLine: "Heal 12% of Weapon DMG",         desc: "Imbue onto any Weapon to siphon enemy vitality with every strike." },
    "Flame Rune":     { name: "Flame Rune",     short: "Flame",     slot: "weapon", color: [248, 122, 34],  price: 650, applyFee: 260, statLine: "Ignites Enemies (Burn DoT)",     desc: "Imbue onto any Weapon to scorch foes with lingering fire damage." },
    "Harvest Rune":   { name: "Harvest Rune",   short: "Harvest",   slot: "tool",   color: [224, 178, 52],  price: 520, applyFee: 200, statLine: "+35% Gather & 40% Bonus Ore",    desc: "Imbue onto a Pickaxe or Axe for faster gathering and bonus drops." },
    "Luck Rune":      { name: "Luck Rune",      short: "Luck",      slot: "any",    color: [72, 232, 168],  price: 680, applyFee: 280, statLine: "+25% Bonus Gems from Drops",     desc: "Imbue onto any Weapon, Tool, or Armor to boost Gem drops." }
};

var RUNE_ORDER = [
    "Warden Rune", "Thorns Rune", "Vitality Rune", "Swiftness Rune",
    "Lightning Rune", "Lifesteal Rune", "Flame Rune", "Harvest Rune", "Luck Rune"
];

var CONSUMABLE_ITEMS = {
    "Bandage":         { name: "Bandage",         kind: "bandage", color: [232, 232, 238], accent: [215, 52, 58],   price: 50,  effect: "heal",     pct: 0.25, durationSec: 0,  statLine: "Restores 25% HP",                     desc: "Quick field wrap. Put in hotbar [1-6] or press [B]." },
    "Health Potion":   { name: "Health Potion",   kind: "potion",  color: [225, 48, 62],   accent: [255, 165, 170], price: 140, effect: "heal",     pct: 0.50, durationSec: 0,  statLine: "Restores 50% HP",                     desc: "Concentrated crimson brew for heavy healing." },
    "Mana Potion":     { name: "Mana Potion",     kind: "potion",  color: [52, 130, 242],  accent: [160, 210, 255], price: 60,  effect: "mana",     pct: 0.35, durationSec: 0,  statLine: "Restores 35% Mana",                   desc: "Arcane elixir. Put in hotbar [1-6] or press [M]." },
    "Regen Potion":    { name: "Regen Potion",    kind: "potion",  color: [76, 222, 126],  accent: [185, 255, 205], price: 180, effect: "regen",    mult: 3.2, durationSec: 25, statLine: "25s: +220% HP & Mana Regen",          desc: "Rapidly restores health and mana over 25 seconds." },
    "Damage Potion":   { name: "Damage Potion",   kind: "potion",  color: [242, 114, 34],  accent: [255, 208, 120], price: 220, effect: "damage",   mult: 1.35,durationSec: 30, statLine: "30s: +35% Weapon & Spell DMG",        desc: "Fierce tonic that surges weapon and spell power." },
    "Mining Potion":   { name: "Mining Potion",   kind: "potion",  color: [238, 198, 52],  accent: [255, 242, 170], price: 160, effect: "mining",   mult: 1.55,durationSec: 45, statLine: "45s: +55% Mining & Chopping",         desc: "Sharpens focus to shatter ores and timber rapidly." },
    "Swift Potion":    { name: "Swift Potion",    kind: "potion",  color: [98, 224, 248],  accent: [210, 248, 255], price: 170, effect: "swift",    spd: 0.75, durationSec: 30, statLine: "30s: +0.75 Speed & +60% Stam",        desc: "Wind-infused draught for speed and stamina recovery." },
    "Ironhide Potion": { name: "Ironhide Potion", kind: "potion",  color: [164, 176, 194], accent: [225, 232, 242], price: 210, effect: "ironhide", dr: 0.25,  durationSec: 30, statLine: "30s: +25% DMG Reduction & +20 DEF",   desc: "Hardens your guard against dungeon and boss hits." }
};

var CONSUMABLE_ORDER = [
    "Bandage", "Health Potion", "Mana Potion", "Regen Potion",
    "Damage Potion", "Mining Potion", "Swift Potion", "Ironhide Potion"
];

var STORAGE_SLOT_COUNT = 30;

// ---------------------------------------------------------
// ITEM HELPERS & UNIFIED INVENTORY OPERATIONS
// ---------------------------------------------------------

function isSwordItem(id) {
    return Boolean(id && SWORD_STATS[id]);
}

function isWandItem(id) {
    return Boolean(id && WAND_STATS[id]);
}

function isBowItem(id) {
    return Boolean(id && BOW_STATS[id]);
}

function isShieldItem(id) {
    return Boolean(id && SHIELD_STATS[id]);
}

function isArtifactItem(id) {
    return Boolean(id && ARTIFACT_STATS[id]);
}

function isWeaponItem(id) {
    return Boolean(isSwordItem(id) || isWandItem(id) || isBowItem(id) || isShieldItem(id));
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
    return Boolean(isWeaponItem(id) || isToolItem(id) || isArmorItem(id));
}

function canApplyRuneToItem(runeId, itemId) {
    var rd = RUNE_DEFS[runeId];
    if (!rd || !isEnchantableItem(itemId)) return false;
    if (rd.slot === "any") return true;
    if (rd.slot === "weapon") return isWeaponItem(itemId);
    if (rd.slot === "tool") return isToolItem(itemId);
    if (rd.slot === "armor") return isArmorItem(itemId);
    return false;
}

function getItemSellValue(itemId) {
    if (!itemId || itemId === "none" || itemId === "None") return 0;
    if (RESOURCE_ITEMS[itemId]) return RESOURCE_ITEMS[itemId].sellValue || 5;
    if (SWORD_STATS[itemId]) return SWORD_STATS[itemId].sellValue || 40;
    if (WAND_STATS[itemId]) return WAND_STATS[itemId].sellValue || 70;
    if (BOW_STATS[itemId]) return BOW_STATS[itemId].sellValue || 70;
    if (SHIELD_STATS[itemId]) return SHIELD_STATS[itemId].sellValue || 70;
    if (TOOL_STATS[itemId]) return TOOL_STATS[itemId].sellValue || 20;
    if (ARMOR_STATS[itemId]) return ARMOR_STATS[itemId].sellValue || 50;
    if (ARTIFACT_STATS[itemId]) return ARTIFACT_STATS[itemId].sellValue || Math.round((ARTIFACT_STATS[itemId].price || 1400) * 0.45);
    if (RUNE_DEFS[itemId]) return Math.max(50, Math.round((RUNE_DEFS[itemId].price || 500) * 0.45));
    if (CONSUMABLE_ITEMS[itemId]) return Math.max(5, Math.round((CONSUMABLE_ITEMS[itemId].price || 50) * 0.45));
    if (isRingItem(itemId)) {
        var ringVals = {
            "Ring of Slimes Lv. 1": 175,
            "Ring of Slimes Lv. 2": 600,
            "Ring of Slimes Lv. 3": 1750,
            "Ring of Slimes Lv. 4": 4500,
            "Ring of Slimes Lv. 5": 11000,
            "Ring of Slimes Lv. 6": 22500
        };
        return ringVals[itemId] || 175;
    }
    return 20;
}

function getItemDescription(id, runeId) {
    if (!id) return "";
    var base = id;
    if (RESOURCE_ITEMS[id]) base = RESOURCE_ITEMS[id].biome + " — " + RESOURCE_ITEMS[id].desc;
    else if (RUNE_DEFS[id]) base = "Enchant Rune (" + RUNE_DEFS[id].slot + ") • " + RUNE_DEFS[id].statLine;
    else if (CONSUMABLE_ITEMS[id]) base = CONSUMABLE_ITEMS[id].statLine + " — " + CONSUMABLE_ITEMS[id].desc;
    else if (SWORD_STATS[id]) base = "Sword • DMG " + SWORD_STATS[id].dmg + " • KB " + SWORD_STATS[id].kb;
    else if (WAND_STATS[id]) base = "Wand • DMG " + WAND_STATS[id].dmg + " • Mana " + WAND_STATS[id].manaCost + " • Pellet SPD " + WAND_STATS[id].spd;
    else if (BOW_STATS[id]) base = "Bow • DMG " + BOW_STATS[id].dmg + " • Stam " + BOW_STATS[id].staminaCost + " • Arrow SPD " + BOW_STATS[id].spd;
    else if (SHIELD_STATS[id]) base = "Shield • Bash DMG " + SHIELD_STATS[id].dmg + " • +" + SHIELD_STATS[id].blockDef + " DEF • KB " + SHIELD_STATS[id].kb;
    else if (ARTIFACT_STATS[id]) base = "Artifact • " + ARTIFACT_STATS[id].statLine;
    else if (TOOL_STATS[id]) base = (TOOL_STATS[id].kind === "pickaxe" ? "Pickaxe" : "Axe") + " • Power " + TOOL_STATS[id].power;
    else if (ARMOR_STATS[id]) base = "Armor (" + ARMOR_STATS[id].slot + ") • +" + ARMOR_STATS[id].defense + " DEF";
    else if (isRingItem(id)) base = "Summon Ring — Click to summon allied Slimes using Mana.";
    if (runeId && RUNE_DEFS[runeId]) {
        base += "  [" + RUNE_DEFS[runeId].short + ": " + RUNE_DEFS[runeId].statLine + "]";
    }
    return base;
}

function getPlayerArtifactDef(p) {
    if (!p || !p.armorSlots || !p.armorSlots.artifact) return null;
    var art = p.armorSlots.artifact;
    var artId = (typeof art === "object") ? art.id : art;
    return (artId && ARTIFACT_STATS[artId]) ? ARTIFACT_STATS[artId] : null;
}

function getPlayerArtifactPassive(p) {
    var def = getPlayerArtifactDef(p);
    return def ? def.passive : null;
}

function getPlayerArtifactBonuses(p) {
    var def = getPlayerArtifactDef(p);
    var passive = def ? def.passive : null;
    var hpRatio = (p && p.maxHp > 0) ? (p.hp / p.maxHp) : 1;
    return {
        passive: passive,
        manaShield: passive === "mana_shield",
        lifestealPct: passive === "vampire" ? (def.lifestealPct || 0.06) : 0,
        stormEveryN: passive === "storm" ? (def.everyNHits || 4) : 0,
        berserkerActive: passive === "berserker" && hpRatio < (def.lowHpThresh || 0.50),
        berserkerDmgMult: (passive === "berserker" && hpRatio < (def.lowHpThresh || 0.50)) ? (def.dmgMult || 1.30) : 1,
        gatherPowerMult: passive === "miner" ? (def.gatherMult || 1.40) : 1,
        bonusOreChance: passive === "miner" ? (def.bonusOreChance || 0.35) : 0,
        bonusSpd: passive === "shadow" ? (def.bonusSpd || 0.25) : 0,
        dodgeBurstSpd: passive === "shadow" ? (def.dodgeBurstSpd || 0.65) : 0,
        flatHpRegen: passive === "regen" ? (def.flatHpRegen || 2.0) : 0,
        flatManaRegen: passive === "regen" ? (def.flatManaRegen || 1.5) : 0
    };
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

    // 1. Check all equipped armor slots (and artifact slot if imbued with Luck Rune)
    var armorKeys = ["helmet", "chestplate", "leggings", "artifact"];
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

    // 2. Check currently selected hotbar weapon (Sword, Wand, Bow, Shield) or tool
    var heldObj = p.hotbarSlots && p.hotbarSlots[p.selectedInventory];
    if (heldObj && heldObj.rune) {
        var hr = heldObj.rune;
        if (hr === "Lightning Rune" && isWeaponItem(heldObj.id)) out.lightningChance = 0.30;
        else if (hr === "Lifesteal Rune" && isWeaponItem(heldObj.id)) out.lifestealPct = 0.12;
        else if (hr === "Flame Rune" && isWeaponItem(heldObj.id)) out.flameOnHit = true;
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
        spdMult: 1,
        staminaRegenMult: 1,
        dmgReduction: 0,
        bonusDef: 0,
        invisible: false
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
        else if (key === "ironhide") { out.dmgReduction += (bf.dr || 0.25); out.bonusDef += (bf.bonusDef || 20); }
        else if (key === "rage") { out.dmgReduction += (bf.dr || 0.60); out.dmgMult *= (bf.mult || 1.25); out.spdMult *= (bf.spdMult || 1.50); }
        else if (key === "warcry") { out.dmgReduction += (bf.dr || 0.25); }
        else if (key === "shadow_burst") { out.bonusSpd += (bf.spd || 0.65); }
        else if (key === "invisible") { out.invisible = true; }
    }
    out.dmgReduction = Math.min(0.85, out.dmgReduction);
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

    var healMult = typeof getPlayerSkillBonuses === "function" ? (getPlayerSkillBonuses(p).healBoostMult || 1) : 1;
    if (def.effect === "heal") {
        var newHp = p.hp + p.maxHp * def.pct * healMult;
        p.hp = typeof constrain === "function" ? constrain(newHp, 0, p.maxHp) : Math.max(0, Math.min(p.maxHp, newHp));
    } else if (def.effect === "mana") {
        var newMana = p.mana + p.maxMana * def.pct * healMult;
        p.mana = typeof constrain === "function" ? constrain(newMana, 0, p.maxMana) : Math.max(0, Math.min(p.maxMana, newMana));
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

    if (typeof GameSFX !== "undefined" && GameSFX && typeof GameSFX.playPotion === "function") GameSFX.playPotion();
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
    else if (targetGroup === "storage") targetItem = p.storageSlots && p.storageSlots[targetIndex];

    if (!targetItem || !canApplyRuneToItem(runeId, targetItem.id)) {
        return { ok: false, reason: "Incompatible item for " + runeId };
    }
    var rd = RUNE_DEFS[runeId];
    if (getInventoryItemCount(p, runeId) < 1) {
        return { ok: false, reason: "You don't own " + runeId };
    }
    var curGems = typeof gems !== "undefined" ? gems : 0;
    if (curGems < rd.applyFee) {
        return { ok: false, reason: "Need " + rd.applyFee + " Gems to imbue" };
    }
    var mats = {};
    mats[runeId] = 1;
    consumeInventoryResources(p, mats);
    if (typeof changeGems === "function") changeGems(-rd.applyFee);
    targetItem.rune = runeId;
    if (typeof recordGameEvent === "function") recordGameEvent("imbue", runeId);
    if (typeof GameSFX !== "undefined" && GameSFX && typeof GameSFX.playAchievement === "function") GameSFX.playAchievement();
    syncPlayerDerivedStats(p);
    savePlayerInventoryState(p);
    return { ok: true, item: targetItem };
}

function ensurePlayerStorageSlots(p) {
    if (!p) return;
    if (!p.armorSlots || typeof p.armorSlots !== "object") {
        p.armorSlots = { helmet: null, chestplate: null, leggings: null, artifact: null };
    }
    if (!p._extraSlotsHydrated) {
        p._extraSlotsHydrated = true;
        // Hydrate 30-slot Storage Chest from localStorage
        if (!Array.isArray(p.storageSlots) || p.storageSlots.length !== STORAGE_SLOT_COUNT) {
            p.storageSlots = [];
            for (var si = 0; si < STORAGE_SLOT_COUNT; si++) p.storageSlots.push(null);
            try {
                if (typeof localStorage !== "undefined") {
                    var rawSt = JSON.parse(localStorage.getItem("storageSlots") || "null");
                    if (Array.isArray(rawSt)) {
                        for (var sj = 0; sj < Math.min(STORAGE_SLOT_COUNT, rawSt.length); sj++) {
                            p.storageSlots[sj] = rawSt[sj] || null;
                        }
                    }
                }
            } catch (e) {}
        }
        // Hydrate artifact slot if player.js loaded armorSlots without artifact key
        if (p.armorSlots.artifact === undefined) {
            p.armorSlots.artifact = null;
            try {
                if (typeof localStorage !== "undefined") {
                    var rawArm = JSON.parse(localStorage.getItem("armorSlots") || "null");
                    if (rawArm && rawArm.artifact) {
                        p.armorSlots.artifact = rawArm.artifact;
                    } else {
                        var rawArt = JSON.parse(localStorage.getItem("artifactSlot") || "null");
                        if (rawArt) p.armorSlots.artifact = rawArt;
                    }
                }
            } catch (e) {}
        }
        // Hydrate starterClass if unset
        if (p.starterClass === undefined) {
            try {
                if (typeof localStorage !== "undefined") {
                    p.starterClass = localStorage.getItem("starterClass") || null;
                } else {
                    p.starterClass = null;
                }
            } catch (e) {
                p.starterClass = null;
            }
        }
    } else {
        if (!Array.isArray(p.storageSlots) || p.storageSlots.length !== STORAGE_SLOT_COUNT) {
            var fixed = [];
            for (var fk = 0; fk < STORAGE_SLOT_COUNT; fk++) {
                fixed.push((Array.isArray(p.storageSlots) && p.storageSlots[fk]) ? p.storageSlots[fk] : null);
            }
            p.storageSlots = fixed;
        }
        if (p.armorSlots.artifact === undefined) {
            p.armorSlots.artifact = null;
        }
    }
}

function applyStarterClass(p, classId) {
    if (!p || !classId) return false;
    var resolvedKey = null;
    if (STARTER_CLASSES[classId]) {
        resolvedKey = classId;
    } else {
        var lower = String(classId).toLowerCase();
        for (var i = 0; i < STARTER_CLASS_ORDER.length; i++) {
            if (STARTER_CLASS_ORDER[i].toLowerCase() === lower) {
                resolvedKey = STARTER_CLASS_ORDER[i];
                break;
            }
        }
    }
    if (!resolvedKey) return false;
    var cls = STARTER_CLASSES[resolvedKey];

    ensurePlayerStorageSlots(p);
    p.starterClass = cls.id;
    try {
        if (typeof localStorage !== "undefined") {
            localStorage.setItem("starterClass", cls.id);
        }
    } catch (e) {}

    // Equip class starter weapon in hotbar slot 0 & starter kit
    if (!Array.isArray(p.hotbarSlots)) p.hotbarSlots = [null, null, null, null, null, null];
    p.hotbarSlots[0] = { id: cls.weapon, qty: 1 };
    p.selectedInventory = 0;

    if (Array.isArray(cls.starterItems)) {
        for (var j = 1; j < cls.starterItems.length; j++) {
            var itemId = cls.starterItems[j];
            if (!playerHasItemAnywhere(p, itemId)) {
                addItemToPlayerInventory(p, itemId, 1, true);
            }
        }
    }

    if (cls.starterArmor) {
        for (var slotKey in cls.starterArmor) {
            if (!p.armorSlots[slotKey]) {
                p.armorSlots[slotKey] = { id: cls.starterArmor[slotKey], qty: 1 };
            }
        }
    }

    // Unlock starter active skill and bind to Slot 1 [E] if empty
    if (Array.isArray(cls.starterSkills)) {
        for (var s = 0; s < cls.starterSkills.length; s++) {
            var skId = cls.starterSkills[s];
            if (typeof learnActiveSkill === "function") {
                learnActiveSkill(p, skId);
            } else {
                if (!Array.isArray(p.spellInventory)) p.spellInventory = [];
                if (p.spellInventory.indexOf(skId) === -1) {
                    var emptyIdx = p.spellInventory.indexOf("None");
                    if (emptyIdx !== -1) p.spellInventory[emptyIdx] = skId;
                    else p.spellInventory.push(skId);
                }
            }
            if (!p.atkE || p.atkE === "None") {
                p.atkE = skId;
            }
        }
    }

    syncPlayerDerivedStats(p);
    p.hp = p.maxHp;
    p.mana = p.maxMana;
    p.stamina = p.maxStamina;
    savePlayerInventoryState(p);
    if (typeof savePlayerSkillState === "function") savePlayerSkillState(p);
    return true;
}

function getAllPlayerSlotArrays(p) {
    return [p.hotbarSlots, p.invSlots];
}

function savePlayerInventoryState(p) {
    if (!p) return;
    ensurePlayerStorageSlots(p);
    try {
        if (typeof localStorage === "undefined") return;
        localStorage.setItem("hotbarSlots", JSON.stringify(p.hotbarSlots || []));
        localStorage.setItem("invSlots", JSON.stringify(p.invSlots || []));
        localStorage.setItem("storageSlots", JSON.stringify(p.storageSlots || []));
        localStorage.setItem("armorSlots", JSON.stringify(p.armorSlots || { helmet: null, chestplate: null, leggings: null, artifact: null }));
        localStorage.setItem("artifactSlot", JSON.stringify((p.armorSlots && p.armorSlots.artifact) || null));
        localStorage.setItem("playerBag", JSON.stringify(p.bag || {}));
        localStorage.setItem("blacksmithJob", JSON.stringify(p.blacksmithJob || null));
        if (p.starterClass) localStorage.setItem("starterClass", p.starterClass);
    } catch (e) {}
}

function syncPlayerDerivedStats(p) {
    if (!p) return;
    ensurePlayerStorageSlots(p);

    // 1. Sync 6-slot hotbar string array so all legacy & new code stays in lockstep
    if (!Array.isArray(p.inventory)) p.inventory = ["none", "none", "none", "none", "none", "none"];
    var hbLen = (p.hotbarSlots && p.hotbarSlots.length) || 6;
    for (var i = 0; i < hbLen; i++) {
        p.inventory[i] = (p.hotbarSlots && p.hotbarSlots[i] && p.hotbarSlots[i].id) ? p.hotbarSlots[i].id : "none";
    }

    // 2. Sync active weapon stats for Sword, Shield, Wand, or Bow in the selected hotbar slot
    var held = p.inventory[p.selectedInventory];
    var heldShieldDef = 0;
    if (isSwordItem(held)) {
        var st = SWORD_STATS[held];
        p.wepon = held;
        p.weponDamage = st.dmg;
        p.weponCollision = st.collision.slice();
        p.weponKnockback = st.kb;
    } else if (isShieldItem(held)) {
        var sh = SHIELD_STATS[held];
        p.wepon = held;
        p.weponDamage = sh.dmg;
        p.weponCollision = sh.collision.slice();
        p.weponKnockback = sh.kb;
        heldShieldDef = sh.blockDef || 0;
    } else if (isWandItem(held)) {
        var wn = WAND_STATS[held];
        p.wepon = held;
        p.weponDamage = wn.dmg;
        p.weponKnockback = wn.kb || 0.5;
    } else if (isBowItem(held)) {
        var bw = BOW_STATS[held];
        p.wepon = held;
        p.weponDamage = bw.dmg;
        p.weponKnockback = bw.kb || 0.6;
    }

    // 3. Recompute total armorPoint from the 3 armor slots + held Shield blockDef + skills + Ironhide buff
    var totalDef = heldShieldDef;
    var slots = ["helmet", "chestplate", "leggings"];
    for (var s = 0; s < slots.length; s++) {
        var piece = p.armorSlots && p.armorSlots[slots[s]];
        if (piece && ARMOR_STATS[piece.id]) {
            totalDef += ARMOR_STATS[piece.id].defense;
        }
    }
    if (typeof getPlayerSkillBonuses === "function") {
        totalDef += (getPlayerSkillBonuses(p).bonusDefense || 0);
    }
    totalDef += getPlayerBuffBonuses(p).bonusDef;
    p.armorPoint = totalDef;

    // 3b. Recompute skill-tree + artifact + rune + potion buff derived pools, speed & flat regen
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

function getStorageItemCount(p, itemId) {
    if (!p || !itemId || !Array.isArray(p.storageSlots)) return 0;
    var total = 0;
    for (var i = 0; i < p.storageSlots.length; i++) {
        if (p.storageSlots[i] && p.storageSlots[i].id === itemId) {
            total += (p.storageSlots[i].qty || 1);
        }
    }
    return total;
}

function playerHasItemAnywhere(p, itemId) {
    if (getInventoryItemCount(p, itemId) > 0) return true;
    if (getStorageItemCount(p, itemId) > 0) return true;
    if (p && p.armorSlots) {
        if (p.armorSlots.helmet && p.armorSlots.helmet.id === itemId) return true;
        if (p.armorSlots.chestplate && p.armorSlots.chestplate.id === itemId) return true;
        if (p.armorSlots.leggings && p.armorSlots.leggings.id === itemId) return true;
        if (p.armorSlots.artifact && p.armorSlots.artifact.id === itemId) return true;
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
            if (!arr) continue;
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
    ensurePlayerStorageSlots(p);
    var count = qty || 1;

    // 1. Stackable item (resources, runes, consumables): merge into existing stack first
    if (isStackableItem(itemId)) {
        // Consumables prefer hotbar if preferEquip is true
        var groups = (isConsumableItem(itemId) && preferEquip) ? [p.hotbarSlots, p.invSlots] : [p.invSlots, p.hotbarSlots];
        for (var g = 0; g < groups.length; g++) {
            if (!groups[g]) continue;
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
            if (!groups[g]) continue;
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

    // 2b. Artifact: if preferEquip and artifact slot is empty, auto-equip directly!
    if (isArtifactItem(itemId) && preferEquip) {
        if (!p.armorSlots.artifact) {
            p.armorSlots.artifact = newObj;
            syncPlayerDerivedStats(p);
            savePlayerInventoryState(p);
            return true;
        }
    }

    // 3. Non-stackable gear/tool/weapon: prefer empty hotbar if preferEquip, else main inventory
    var targetOrder = preferEquip ? [p.hotbarSlots, p.invSlots] : [p.invSlots, p.hotbarSlots];
    for (var g = 0; g < targetOrder.length; g++) {
        if (!targetOrder[g]) continue;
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

function addItemToStorage(p, itemId, qty, preRune) {
    if (!p || !itemId) return false;
    ensurePlayerStorageSlots(p);
    var count = qty || 1;
    if (isStackableItem(itemId)) {
        for (var i = 0; i < p.storageSlots.length; i++) {
            if (p.storageSlots[i] && p.storageSlots[i].id === itemId) {
                p.storageSlots[i].qty = (p.storageSlots[i].qty || 1) + count;
                savePlayerInventoryState(p);
                return true;
            }
        }
    }
    for (var j = 0; j < p.storageSlots.length; j++) {
        if (!p.storageSlots[j]) {
            var obj = { id: itemId, qty: isStackableItem(itemId) ? count : 1 };
            if (preRune && RUNE_DEFS[preRune]) obj.rune = preRune;
            p.storageSlots[j] = obj;
            savePlayerInventoryState(p);
            return true;
        }
    }
    return false;
}

function sellItemFromSlot(p, group, index, qty) {
    if (!p) return { ok: false, gemsEarned: 0 };
    var arr = group === "hotbar" ? p.hotbarSlots : (group === "storage" ? p.storageSlots : p.invSlots);
    if (!arr || !arr[index]) return { ok: false, gemsEarned: 0 };
    var slot = arr[index];
    var unitVal = getItemSellValue(slot.id);
    if (unitVal <= 0) return { ok: false, gemsEarned: 0 };
    var sellQty = Math.max(1, Math.min(slot.qty || 1, qty || 1));
    var totalVal = unitVal * sellQty;
    slot.qty = (slot.qty || 1) - sellQty;
    if (slot.qty <= 0) arr[index] = null;
    if (typeof changeGems === "function") changeGems(totalVal);
    syncPlayerDerivedStats(p);
    savePlayerInventoryState(p);
    return { ok: true, gemsEarned: totalVal, itemId: slot.id, qty: sellQty };
}

function equipOrStoreArmorSet(p, tierPrefix) {
    ensurePlayerStorageSlots(p);
    var pieces = [tierPrefix + " Helmet", tierPrefix + " Chestplate", tierPrefix + " Leggings"];
    for (var i = 0; i < pieces.length; i++) {
        var pieceId = pieces[i];
        var info = ARMOR_STATS[pieceId];
        if (!info) continue;
        var current = p.armorSlots[info.slot];
        if (current && current.id === pieceId) continue;
        // Move old equipped piece safely into inventory if present
        if (current) {
            addItemToPlayerInventory(p, current.id, 1, false, current.rune);
        }
        p.armorSlots[info.slot] = { id: pieceId, qty: 1 };
    }
    syncPlayerDerivedStats(p);
    savePlayerInventoryState(p);
}

function replaceOrAddRing(p, newRingId) {
    var groups = [p.hotbarSlots, p.invSlots];
    for (var g = 0; g < groups.length; g++) {
        if (!groups[g]) continue;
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
    var curGems = typeof gems !== "undefined" ? gems : 0;
    if (curGems < recipe.gems) return { ok: false, reason: "Not enough Gems!" };
    for (var mat in recipe.materials) {
        if (getInventoryItemCount(p, mat) < recipe.materials[mat]) {
            return { ok: false, reason: "Need more " + mat + "!" };
        }
    }
    if (typeof changeGems === "function") changeGems(-recipe.gems);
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
