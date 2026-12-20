// =========================================================
// SHARED WORLD POIs, GOBLIN CAMPS, WOLF DENS, PACK SPAWNS,
// FAST-TRAVEL WAYPOINTS & INTERACTIVE WORLD MAP
// (ISOMORPHIC: BROWSER + NODE SERVER)
// =========================================================

(function(exports) {
    var DEFAULT_GROUP_RESPAWN_DELAY_MS = 25000;

    var WORLD_POIS = [
        {
            id: "starter_village",
            name: "Starter Village",
            kind: "village",
            biome: "Plains",
            tier: "Safe Hub",
            x: 200, y: 0, radius: 520,
            waypoint: true,
            wpOffsetX: 75, wpOffsetY: 210,
            labelAbove: true,
            color: [90, 215, 110],
            desc: "Shops, Blacksmith Bliskana, Enchanter Zeminia, Merchant, Storage & Skill Master."
        },
        {
            id: "slime_plains",
            name: "Slime Plains",
            kind: "slime_plains",
            biome: "Plains",
            tier: "Tier 1",
            x: -1550, y: 200, radius: 580,
            waypoint: true,
            wpOffsetX: 0, wpOffsetY: 0,
            color: [86, 224, 96],
            desc: "Breezy western meadows bouncing with starter Slimes and occasional King Slimes."
        },
        {
            id: "wolf_den",
            name: "Timberwolf Den",
            kind: "wolf_den",
            biome: "Plains",
            tier: "Tier 1",
            x: 1200, y: -4800, radius: 440,
            waypoint: true,
            wpOffsetX: 0, wpOffsetY: 145,
            color: [168, 154, 138],
            desc: "Northern rocky den prowled by flanking Wolf packs and an Alpha Wolf."
        },
        {
            id: "goblin_outpost",
            name: "Goblin Outpost",
            kind: "goblin_camp",
            biome: "Desert",
            tier: "Tier 2",
            x: -6800, y: 2400, radius: 480,
            waypoint: true,
            wpOffsetX: 0, wpOffsetY: 410,
            color: [120, 205, 78],
            desc: "Desert timber palisade camp guarded by Goblins, Archers & a healing Shaman."
        },
        {
            id: "sandfang_camp",
            name: "Sandfang Warcamp",
            kind: "goblin_camp",
            biome: "Desert",
            tier: "Tier 2",
            x: -10800, y: -2600, radius: 540,
            waypoint: true,
            wpOffsetX: 0, wpOffsetY: 460,
            color: [228, 152, 66],
            desc: "Fortified desert warcamp of Raiders, Goblin Archers, Shamans & Orcs."
        },
        {
            id: "sunstone_oasis",
            name: "Sunstone Oasis",
            kind: "oasis",
            biome: "Desert",
            tier: "Tier 2",
            x: -15200, y: 3200, radius: 480,
            waypoint: true,
            wpOffsetX: 0, wpOffsetY: 185,
            color: [72, 198, 224],
            desc: "Desert water spring flanked by sandstone ruins, Raiders & Stone Golems."
        },
        {
            id: "frostfang_den",
            name: "Frostfang Den",
            kind: "ice_den",
            biome: "Snow",
            tier: "Tier 3",
            x: 6800, y: -3400, radius: 440,
            waypoint: true,
            wpOffsetX: 0, wpOffsetY: 145,
            color: [152, 214, 245],
            desc: "Frozen cavern ridge hunted by Frost Wolf packs and Snowmen."
        },
        {
            id: "glacial_watchtower",
            name: "Glacial Watchtower",
            kind: "ice_fort",
            biome: "Snow",
            tier: "Tier 3",
            x: 12800, y: 2800, radius: 500,
            waypoint: true,
            wpOffsetX: 0, wpOffsetY: 220,
            color: [110, 196, 250],
            desc: "Icy fortress bastion guarded by Frost Mages, Snowmen & Yetis."
        },
        {
            id: "moonwell_grove",
            name: "Moonwell Grove",
            kind: "grove",
            biome: "Elf Forest",
            tier: "Tier 4",
            x: 2600, y: -14800, radius: 500,
            waypoint: true,
            wpOffsetX: 0, wpOffsetY: 175,
            color: [62, 232, 148],
            desc: "Sacred emerald shrine guarded by Elf Warriors, Archers & Elf Mystics."
        },
        {
            id: "treant_glade",
            name: "Ancient Treant Glade",
            kind: "treant_glade",
            biome: "Elf Forest",
            tier: "Tier 4",
            x: -2200, y: -17200, radius: 500,
            waypoint: true,
            wpOffsetX: 0, wpOffsetY: 175,
            color: [74, 196, 88],
            desc: "Moss-draped woodland clearing guarded by Treants, Forest Beetles & Forest Druids."
        },
        {
            id: "obsidian_forge",
            name: "Obsidian Forge",
            kind: "forge",
            biome: "Molten",
            tier: "Tier 5",
            x: -1800, y: 13800, radius: 500,
            waypoint: true,
            wpOffsetX: 0, wpOffsetY: 195,
            color: [250, 114, 34],
            desc: "Volcanic basalt altar surrounded by Molten Monsters & Magma veins."
        },
        // 4 Dungeon Portals marked clearly on the Map (each with its own Waypoint!)
        {
            id: "desert_dungeon",
            name: "Desert Dungeon",
            kind: "dungeon",
            biome: "Desert",
            tier: "Tier 2 Boss",
            x: -18550, y: 0, radius: 260,
            waypoint: true,
            wpOffsetX: 0, wpOffsetY: 155,
            color: [215, 168, 86],
            desc: "Procedural corridors leading to Charlie, Warlord of the Sands."
        },
        {
            id: "snow_dungeon",
            name: "Snow Dungeon",
            kind: "dungeon",
            biome: "Snow",
            tier: "Tier 3 Boss",
            x: 16550, y: 0, radius: 260,
            waypoint: true,
            wpOffsetX: 0, wpOffsetY: 155,
            color: [140, 212, 255],
            desc: "4-wave icy cavern arena culminating in Timothy, Frost Yeti King."
        },
        {
            id: "elf_dungeon",
            name: "Elf Dungeon",
            kind: "dungeon",
            biome: "Elf Forest",
            tier: "Tier 4 Boss",
            x: 0, y: -19550, radius: 260,
            waypoint: true,
            wpOffsetX: 0, wpOffsetY: 155,
            labelAbove: true,
            color: [56, 224, 128],
            desc: "Branching sacred tree paths to the Heart & Elder Tree Guardian."
        },
        {
            id: "molten_dungeon",
            name: "Molten Dungeon",
            kind: "dungeon",
            biome: "Molten",
            tier: "Tier 5 Boss",
            x: 0, y: 17550, radius: 260,
            waypoint: true,
            wpOffsetX: 0, wpOffsetY: 155,
            color: [255, 98, 28],
            desc: "Volcanic caldera & obsidian bridges leading to Gabe, Magma Sovereign."
        }
    ];

    // Coordinated Group / Pack Spawns anchored around spaced-out POIs with respawn cooldowns!
    var WORLD_GROUP_SPAWNS = [
        {
            id: "pack_slime_plains",
            poiId: "slime_plains",
            x: -1550, y: 200, spread: 260,
            respawnDelayMs: DEFAULT_GROUP_RESPAWN_DELAY_MS,
            members: ["Slime Lv. 1", "Slime Lv. 1", "Slime Lv. 1", "Slime Lv. 1"]
        },
        {
            id: "pack_wolf_den",
            poiId: "wolf_den",
            x: 1200, y: -4800, spread: 220,
            respawnDelayMs: DEFAULT_GROUP_RESPAWN_DELAY_MS,
            members: ["Wolf", "Wolf", "Wolf", "Alpha Wolf"]
        },
        {
            id: "camp_goblin_outpost",
            poiId: "goblin_outpost",
            x: -6800, y: 2400, spread: 250,
            respawnDelayMs: DEFAULT_GROUP_RESPAWN_DELAY_MS,
            members: ["Goblin", "Goblin", "Goblin", "Goblin Archer", "Goblin Archer", "Goblin Shaman"]
        },
        {
            id: "camp_sandfang",
            poiId: "sandfang_camp",
            x: -10800, y: -2600, spread: 290,
            respawnDelayMs: DEFAULT_GROUP_RESPAWN_DELAY_MS,
            members: ["Raider", "Raider", "Goblin", "Goblin", "Goblin Archer", "Goblin Archer", "Goblin Shaman", "Orc"]
        },
        {
            id: "oasis_guard",
            poiId: "sunstone_oasis",
            x: -15200, y: 3200, spread: 250,
            respawnDelayMs: DEFAULT_GROUP_RESPAWN_DELAY_MS,
            members: ["Raider", "Raider", "Rock Person Lv. 1", "Goblin Archer"]
        },
        {
            id: "pack_frostfang",
            poiId: "frostfang_den",
            x: 6800, y: -3400, spread: 240,
            respawnDelayMs: DEFAULT_GROUP_RESPAWN_DELAY_MS,
            members: ["Frost Wolf", "Frost Wolf", "Frost Wolf", "Snowman"]
        },
        {
            id: "fort_glacial",
            poiId: "glacial_watchtower",
            x: 12800, y: 2800, spread: 270,
            respawnDelayMs: DEFAULT_GROUP_RESPAWN_DELAY_MS,
            members: ["Yeti", "Yeti", "Snowman", "Frost Mage", "Frost Wolf"]
        },
        {
            id: "grove_moonwell",
            poiId: "moonwell_grove",
            x: 2600, y: -14800, spread: 280,
            respawnDelayMs: DEFAULT_GROUP_RESPAWN_DELAY_MS,
            members: ["Elf Warrior", "Elf Warrior", "Elf", "Elf", "Elf Mystic"]
        },
        {
            id: "glade_treants",
            poiId: "treant_glade",
            x: -2200, y: -17200, spread: 270,
            respawnDelayMs: DEFAULT_GROUP_RESPAWN_DELAY_MS,
            members: ["Treant", "Forest Beetle", "Forest Beetle", "Forest Druid"]
        },
        {
            id: "forge_obsidian",
            poiId: "obsidian_forge",
            x: -1800, y: 13800, spread: 270,
            respawnDelayMs: DEFAULT_GROUP_RESPAWN_DELAY_MS,
            members: ["Molten Monster", "Molten Monster", "Molten Monster", "Molten Monster"]
        }
    ];

    function getPoiWaypointPos(poi) {
        if (!poi) return { x: 275, y: 210 };
        return {
            x: poi.x + (typeof poi.wpOffsetX === "number" ? poi.wpOffsetX : 0),
            y: poi.y + (typeof poi.wpOffsetY === "number" ? poi.wpOffsetY : 0)
        };
    }

    function findPoiById(poiId) {
        for (var i = 0; i < WORLD_POIS.length; i++) {
            if (WORLD_POIS[i].id === poiId) return WORLD_POIS[i];
        }
        return null;
    }

    // Solid architectural walls & breakable supply crates generated deterministically per POI
    function buildPoiStructures() {
        var walls = [];
        var crates = [];
        for (var i = 0; i < WORLD_POIS.length; i++) {
            var p = WORLD_POIS[i];
            if (p.kind === "goblin_camp") {
                var r = p.radius * 0.72;
                // Palisade timber wall segments leaving wide north/south/east/west camp entrances
                walls.push({ x: p.x - r, y: p.y - r, w: r * 0.72, h: 28, style: "wood" });
                walls.push({ x: p.x + r * 0.28, y: p.y - r, w: r * 0.72, h: 28, style: "wood" });
                walls.push({ x: p.x - r, y: p.y + r - 28, w: r * 0.72, h: 28, style: "wood" });
                walls.push({ x: p.x + r * 0.28, y: p.y + r - 28, w: r * 0.72, h: 28, style: "wood" });
                walls.push({ x: p.x - r, y: p.y - r, w: 28, h: r * 0.72, style: "wood" });
                walls.push({ x: p.x - r, y: p.y + r * 0.28, w: 28, h: r * 0.72, style: "wood" });
                walls.push({ x: p.x + r - 28, y: p.y - r, w: 28, h: r * 0.72, style: "wood" });
                walls.push({ x: p.x + r - 28, y: p.y + r * 0.28, w: 28, h: r * 0.72, style: "wood" });
                crates.push({ x: p.x - 135, y: p.y - 120, r: 18, broken: false, respawnAt: 0, gems: 45, dropsBandage: true, style: "crate" });
                crates.push({ x: p.x + 145, y: p.y + 110, r: 18, broken: false, respawnAt: 0, gems: 55, dropsBandage: false, style: "crate" });
                crates.push({ x: p.x + 125, y: p.y - 130, r: 18, broken: false, respawnAt: 0, gems: 50, dropsBandage: true, style: "crate" });
            } else if (p.kind === "ice_fort") {
                var r = p.radius * 0.7;
                walls.push({ x: p.x - r, y: p.y - r, w: 42, h: 42, style: "ice" });
                walls.push({ x: p.x + r - 42, y: p.y - r, w: 42, h: 42, style: "ice" });
                walls.push({ x: p.x - r, y: p.y + r - 42, w: 42, h: 42, style: "ice" });
                walls.push({ x: p.x + r - 42, y: p.y + r - 42, w: 42, h: 42, style: "ice" });
                crates.push({ x: p.x - 120, y: p.y + 120, r: 18, broken: false, respawnAt: 0, gems: 120, dropsBandage: true, style: "ice" });
                crates.push({ x: p.x + 120, y: p.y - 120, r: 18, broken: false, respawnAt: 0, gems: 140, dropsBandage: false, style: "ice" });
            } else if (p.kind === "oasis") {
                walls.push({ x: p.x - 210, y: p.y - 170, w: 44, h: 44, style: "sand" });
                walls.push({ x: p.x + 170, y: p.y - 170, w: 44, h: 44, style: "sand" });
                walls.push({ x: p.x - 210, y: p.y + 140, w: 44, h: 44, style: "sand" });
                walls.push({ x: p.x + 170, y: p.y + 140, w: 44, h: 44, style: "sand" });
                crates.push({ x: p.x - 160, y: p.y + 10, r: 18, broken: false, respawnAt: 0, gems: 90, dropsBandage: true, style: "sand" });
            } else if (p.kind === "treant_glade") {
                walls.push({ x: p.x - 210, y: p.y - 200, w: 44, h: 44, style: "moss" });
                walls.push({ x: p.x + 166, y: p.y - 200, w: 44, h: 44, style: "moss" });
                walls.push({ x: p.x - 210, y: p.y + 150, w: 44, h: 44, style: "moss" });
                walls.push({ x: p.x + 166, y: p.y + 150, w: 44, h: 44, style: "moss" });
                crates.push({ x: p.x - 140, y: p.y - 110, r: 18, broken: false, respawnAt: 0, gems: 180, dropsBandage: true, style: "moss" });
                crates.push({ x: p.x + 140, y: p.y + 95, r: 18, broken: false, respawnAt: 0, gems: 195, dropsBandage: false, style: "moss" });
            } else if (p.kind === "forge") {
                walls.push({ x: p.x - 210, y: p.y - 210, w: 48, h: 48, style: "obsidian" });
                walls.push({ x: p.x + 162, y: p.y - 210, w: 48, h: 48, style: "obsidian" });
                walls.push({ x: p.x - 210, y: p.y + 162, w: 48, h: 48, style: "obsidian" });
                walls.push({ x: p.x + 162, y: p.y + 162, w: 48, h: 48, style: "obsidian" });
                crates.push({ x: p.x + 150, y: p.y, r: 18, broken: false, respawnAt: 0, gems: 260, dropsBandage: true, style: "obsidian" });
            }
        }
        return { walls: walls, crates: crates };
    }

    var POI_STRUCTURES = buildPoiStructures();

    exports.DEFAULT_GROUP_RESPAWN_DELAY_MS = DEFAULT_GROUP_RESPAWN_DELAY_MS;
    exports.WORLD_POIS = WORLD_POIS;
    exports.WORLD_GROUP_SPAWNS = WORLD_GROUP_SPAWNS;
    exports.POI_WALLS = POI_STRUCTURES.walls;
    exports.getPoiWaypointPos = getPoiWaypointPos;
    exports.findPoiById = findPoiById;

    // =========================================================
    // BROWSER-ONLY POI RENDERING, WAYPOINTS, CRATES, BANNER & MAP
    // =========================================================
    if (typeof window !== "undefined") {
        window.mapOpen = false;
        var WAYPOINT_STORAGE_KEY = "discoveredWaypointsV1";
        var poiCrates = POI_STRUCTURES.crates;
        var lastPoiBannerId = "starter_village";
        var poiBannerText = "";
        var poiBannerSub = "";
        var poiBannerTimer = 0;

        // Load persisted discovered waypoints ("starter_village" always unlocked by default)
        var discoveredWaypoints = { starter_village: true };
        function loadDiscoveredWaypoints() {
            discoveredWaypoints = { starter_village: true };
            try {
                if (typeof localStorage !== "undefined" && localStorage && typeof localStorage.getItem === "function") {
                    var raw = localStorage.getItem(WAYPOINT_STORAGE_KEY);
                    if (raw) {
                        var parsed = JSON.parse(raw);
                        if (parsed && typeof parsed === "object") {
                            for (var k in parsed) {
                                if (parsed[k]) discoveredWaypoints[k] = true;
                            }
                        }
                    }
                }
            } catch (e) {}
            discoveredWaypoints.starter_village = true;
            return discoveredWaypoints;
        }

        function saveDiscoveredWaypoints() {
            try {
                if (typeof localStorage !== "undefined" && localStorage && typeof localStorage.setItem === "function") {
                    localStorage.setItem(WAYPOINT_STORAGE_KEY, JSON.stringify(discoveredWaypoints));
                }
            } catch (e) {}
        }

        loadDiscoveredWaypoints();

        function isWaypointDiscovered(poiId) {
            return Boolean(poiId && discoveredWaypoints[poiId]);
        }

        function discoverWaypoint(poiOrId, silent) {
            var poi = typeof poiOrId === "string" ? findPoiById(poiOrId) : poiOrId;
            if (!poi || !poi.waypoint) return false;
            if (discoveredWaypoints[poi.id]) return false;

            discoveredWaypoints[poi.id] = true;
            saveDiscoveredWaypoints();

            if (!silent) {
                poiBannerText = "Waypoint Discovered: " + poi.name;
                poiBannerSub = poi.biome + " • Click on World Map [Tab] to Fast Travel";
                poiBannerTimer = 220;
                lastPoiBannerId = poi.id;

                var wpPos = getPoiWaypointPos(poi);
                if (typeof spawnChipBurst === "function") {
                    spawnChipBurst(wpPos.x, wpPos.y - 12, [70, 238, 255], 12, 6);
                }
                if (typeof GameSFX !== "undefined" && GameSFX && typeof GameSFX.playAchievement === "function") {
                    GameSFX.playAchievement();
                } else if (typeof GameSFX !== "undefined" && GameSFX && typeof GameSFX.playHeal === "function") {
                    GameSFX.playHeal();
                }
            }
            return true;
        }

        function fastTravelToWaypoint(poiId) {
            var poi = findPoiById(poiId);
            if (!poi || !poi.waypoint || !isWaypointDiscovered(poi.id)) return false;
            if (typeof player === "undefined" || !player) return false;

            var dest = getPoiWaypointPos(poi);
            var wasInDungeon = (typeof scene === "string" && scene !== "adventure" && scene.indexOf("Dungeon") !== -1);

            player.x = dest.x;
            player.y = dest.y;
            if (typeof player.aX === "number") player.aX = 0;
            if (typeof player.aY === "number") player.aY = 0;

            if (typeof scene === "string" && scene !== "adventure") {
                scene = "adventure";
                if (typeof dNpcs !== "undefined" && Array.isArray(dNpcs)) dNpcs.length = 0;
                if (typeof projectiles !== "undefined" && Array.isArray(projectiles)) projectiles.length = 0;
            }

            if (typeof cam !== "undefined" && cam && typeof canvas !== "undefined" && canvas) {
                cam.x = player.x - canvas.width / 2;
                cam.y = player.y - canvas.height / 2;
            }

            if (typeof grass !== "undefined" && Array.isArray(grass) && typeof canvas !== "undefined" && canvas && typeof cam !== "undefined" && cam) {
                grass.length = 0;
                for (var g = 0; g < 10; g++) {
                    grass.push([random(0, canvas.width) + cam.x, random(0, canvas.height) + cam.y]);
                }
            }

            window.mapOpen = false;
            try { mapOpen = false; } catch (e) {}

            poiBannerText = "Fast Traveled: " + poi.name;
            poiBannerSub = poi.biome + " • " + poi.tier;
            poiBannerTimer = 150;
            lastPoiBannerId = poi.id;

            if (typeof spawnChipBurst === "function") {
                spawnChipBurst(dest.x, dest.y, [72, 238, 255], 12, 5);
            }
            if (typeof GameSFX !== "undefined" && GameSFX && typeof GameSFX.playHeal === "function") {
                GameSFX.playHeal();
            } else {
                try {
                    if (typeof GameSFX !== "undefined" && GameSFX && typeof GameSFX.playUpgrade === "function") {
                        GameSFX.playUpgrade();
                    }
                } catch (e) {}
            }

            // Immediately sync teleport position to multiplayer server if online
            if (window.mp && typeof window.mp.isOnline === "function" && window.mp.isOnline()) {
                if (wasInDungeon && typeof window.mp.leaveDungeon === "function") {
                    window.mp.leaveDungeon(dest.x, dest.y);
                }
                var client = typeof window.mp.getClient === "function" ? window.mp.getClient() : null;
                if (client && typeof client.send_packet === "function") {
                    var activeWeapon = (player.inventory && player.inventory[player.selectedInventory]) || player.wepon || "Iron Sword";
                    var activeArmorSlots = player.armorSlots ? {
                        helmet: player.armorSlots.helmet ? player.armorSlots.helmet.id : null,
                        chestplate: player.armorSlots.chestplate ? player.armorSlots.chestplate.id : null,
                        leggings: player.armorSlots.leggings ? player.armorSlots.leggings.id : null
                    } : { helmet: null, chestplate: null, leggings: null };
                    client.send_packet({
                        type: "player_state",
                        scene: "adventure",
                        x: Math.round(player.x * 10) / 10,
                        y: Math.round(player.y * 10) / 10,
                        r: Math.round((player.r || 0) * 1000) / 1000,
                        hp: Math.round((player.hp || 100) * 10) / 10,
                        maxHp: Math.round((player.maxHp || 100) * 10) / 10,
                        lvl: player.lvl || 1,
                        upgrades: player.upgrades || 1,
                        armor: player.armor || "none",
                        armorSlots: activeArmorSlots,
                        weapon: activeWeapon,
                        attacking: Boolean(player.attacking),
                        invuln: Boolean(player.invulnFrames > 0),
                        swingDir: player.swingDir === -1 ? -1 : 1
                    });
                }
            }

            return true;
        }

        function drawPoiWaypointPad(poi, now) {
            if (!poi || !poi.waypoint) return;
            var wp = getPoiWaypointPos(poi);
            var sx = wp.x - cam.x;
            var sy = wp.y - cam.y;
            if (sx < -90 || sy < -90 || sx > canvas.width + 90 || sy > canvas.height + 90) return;

            var unlocked = isWaypointDiscovered(poi.id);
            var pulse = 0.5 + 0.5 * Math.sin(now * 0.005 + wp.x * 0.01);

            // Outer glowing rune aura when unlocked
            if (unlocked) {
                fill(56, 232, 255, 0.14 + pulse * 0.10);
                ellipse(sx, sy, 38 + pulse * 4, 24 + pulse * 2.5, 0);
            }

            // Geometric stone waypoint pad (3px crisp black border)
            fill(0, 0, 0);
            rect(sx - 27, sy - 17, 54, 34);
            fill(112, 118, 128);
            rect(sx - 24, sy - 14, 48, 28);
            fill(142, 148, 160);
            rect(sx - 18, sy - 9, 36, 18);

            // Inner glowing/dormant rune ring
            strokeWeight(2.5);
            if (unlocked) {
                stroke(72, 242, 255, 0.72 + pulse * 0.25);
            } else {
                stroke(82, 90, 102, 0.65);
            }
            eEllipse(sx, sy, 13, 7.5, 0);

            // Geometric stone obelisk on the north edge of the waypoint pad
            var ox = sx;
            var oy = sy - 20;
            fill(0, 0, 0);
            rect(ox - 10, oy - 22, 20, 26);
            fill(124, 130, 142);
            rect(ox - 7, oy - 19, 14, 20);
            fill(158, 164, 176);
            rect(ox - 4, oy - 19, 5, 18);

            // Floating diamond crystal atop obelisk
            var bob = unlocked ? Math.sin(now * 0.006 + wp.y * 0.01) * 2.5 : 0;
            if (typeof drawRotatedBox === "function") {
                drawRotatedBox(
                    ox, oy - 28 + bob, 11, 11, Math.PI / 4,
                    unlocked ? [68, 240, 255] : [96, 104, 116],
                    1, 2.5, unlocked ? pulse * 0.35 : 0
                );
            } else {
                fill(0, 0, 0);
                ellipse(ox, oy - 28 + bob, 8, 8, 0);
                if (unlocked) fill(68, 240, 255);
                else fill(96, 104, 116);
                ellipse(ox, oy - 28 + bob, 5.5, 5.5, 0);
            }
        }

        function drawPoiCampfire(sx, sy, now) {
            var flick = Math.sin(now * 0.016 + sx) * 3;
            fill(255, 130, 30, 0.16);
            ellipse(sx, sy, 68 + flick, 68 + flick, 0);
            // Stone ring
            for (var k = 0; k < 6; k++) {
                var a = (k / 6) * Math.PI * 2;
                fill(0, 0, 0);
                ellipse(sx + Math.cos(a) * 20, sy + Math.sin(a) * 20, 8, 8, 0);
                fill(118, 114, 112);
                ellipse(sx + Math.cos(a) * 20, sy + Math.sin(a) * 20, 5.5, 5.5, 0);
            }
            // Logs + glowing flame blocks
            if (typeof drawRotatedBox === "function") {
                drawRotatedBox(sx, sy, 28, 8, 0.5, [105, 62, 28], 1, 2, 0);
                drawRotatedBox(sx, sy, 28, 8, -0.5, [105, 62, 28], 1, 2, 0);
                drawRotatedBox(sx, sy - 2, 16 + flick * 0.4, 16 + flick * 0.4, Math.PI / 4, [245, 112, 24], 1, 2.5, 0);
                drawRotatedBox(sx, sy - 4, 8, 8, Math.PI / 4, [255, 226, 82], 1, 0, 0);
            }
        }

        function drawPoiTent(sx, sy, w, h, rot, col) {
            if (typeof drawRotatedBox === "function") {
                drawRotatedBox(sx + 4, sy + 6, w, h, rot, [0, 0, 0], 0.22, 0, 0);
                drawRotatedBox(sx, sy, w, h, rot, col, 1, 3, 0);
                drawRotatedBox(sx, sy, w * 0.22, h * 0.92, rot, [col[0] - 32, col[1] - 28, col[2] - 24], 1, 2, 0);
            }
        }

        function drawWorldPois() {
            var now = Date.now();

            // 1. POI Ground Landmarks (cleared ground, tents, campfires, oasis water, shrines, glades)
            for (var i = 0; i < WORLD_POIS.length; i++) {
                var p = WORLD_POIS[i];
                if (p.kind !== "village" && p.kind !== "dungeon") {
                    var sx = p.x - cam.x;
                    var sy = p.y - cam.y;
                    if (sx >= -p.radius - 160 && sy >= -p.radius - 160 && sx <= canvas.width + p.radius + 160 && sy <= canvas.height + p.radius + 160) {
                        if (p.kind === "slime_plains") {
                            // Subtle bright meadow clearing + decorative translucent lime slime puddles
                            fill(72, 164, 48, 0.32);
                            ellipse(sx, sy, 260, 210, 0);
                            fill(54, 214, 72, 0.28);
                            ellipse(sx - 92, sy - 46, 36, 22, 0);
                            ellipse(sx + 104, sy + 52, 42, 26, 0);
                            ellipse(sx + 68, sy - 74, 24, 15, 0);
                        } else if (p.kind === "goblin_camp") {
                            // Packed dirt camp clearing
                            fill(134, 102, 62, 0.55);
                            ellipse(sx, sy, p.radius * 0.72, p.radius * 0.72, 0);
                            drawPoiTent(sx - 155, sy - 125, 92, 68, -0.35, [158, 92, 54]);
                            drawPoiTent(sx + 155, sy - 115, 92, 68, 0.38, [142, 76, 48]);
                            drawPoiTent(sx - 140, sy + 140, 88, 66, 0.42, [152, 86, 52]);
                            drawPoiCampfire(sx, sy, now);
                        } else if (p.kind === "wolf_den" || p.kind === "ice_den") {
                            var isIce = p.kind === "ice_den";
                            fill(isIce ? 132 : 82, isIce ? 176 : 74, isIce ? 204 : 62, 0.45);
                            ellipse(sx, sy, p.radius * 0.58, p.radius * 0.52, 0);
                            // Den mouth cave arch
                            fill(0, 0, 0);
                            arc(sx, sy - 50, 96, 86, -Math.PI, 0);
                            fill(isIce ? 128 : 108, isIce ? 168 : 106, isIce ? 196 : 112);
                            arc(sx, sy - 50, 90, 80, -Math.PI, 0);
                            fill(22, 22, 28);
                            arc(sx, sy - 48, 54, 50, -Math.PI, 0);
                            // Bone markers outside den
                            strokeWeight(4);
                            stroke(232, 228, 215);
                            line(sx - 62, sy + 32, sx - 38, sy + 44);
                            line(sx + 48, sy + 50, sx + 74, sy + 38);
                        } else if (p.kind === "oasis") {
                            fill(44, 152, 64, 0.48);
                            ellipse(sx, sy, 265, 225, 0);
                            fill(0, 0, 0);
                            ellipse(sx, sy, 166, 126, 0);
                            fill(46, 172, 212);
                            ellipse(sx, sy, 160, 120, 0);
                            fill(112, 218, 242, 0.55);
                            var rip = Math.sin(now * 0.003) * 8;
                            ellipse(sx - 24, sy - 14, 72 + rip, 42 + rip * 0.5, 0);
                        } else if (p.kind === "ice_fort") {
                            fill(158, 198, 228, 0.48);
                            rect(sx - 260, sy - 260, 520, 520);
                            strokeWeight(3);
                            stroke(220, 244, 255, 0.7);
                            if (typeof ctx !== "undefined" && ctx && typeof ctx.strokeRect === "function") {
                                ctx.strokeRect(sx - 245, sy - 245, 490, 490);
                            }
                            drawPoiCampfire(sx - 110, sy, now);
                            drawPoiCampfire(sx + 110, sy, now);
                        } else if (p.kind === "grove") {
                            var pulse = 1 + Math.sin(now * 0.004) * 0.08;
                            fill(26, 168, 98, 0.25);
                            ellipse(sx, sy, 240 * pulse, 240 * pulse, 0);
                            fill(0, 0, 0);
                            ellipse(sx, sy, 114, 114, 0);
                            fill(58, 232, 156);
                            ellipse(sx, sy, 108, 108, 0);
                            fill(185, 255, 224, 0.7);
                            ellipse(sx, sy, 58 * pulse, 58 * pulse, 0);
                        } else if (p.kind === "treant_glade") {
                            // Ancient Treant Glade: mossy stone circle + ancient heartwood stump & emerald runes
                            var gPulse = 1 + Math.sin(now * 0.0035) * 0.06;
                            fill(32, 138, 56, 0.34);
                            ellipse(sx, sy, 255, 235, 0);
                            strokeWeight(4);
                            stroke(74, 212, 112, 0.48);
                            eEllipse(sx, sy, 150 * gPulse, 135 * gPulse, 0);
                            // Ancient gnarled stump altar at glade center
                            fill(0, 0, 0);
                            ellipse(sx, sy, 56, 48, 0);
                            fill(86, 54, 30);
                            ellipse(sx, sy, 50, 42, 0);
                            fill(132, 92, 54);
                            ellipse(sx, sy - 2, 36, 30, 0);
                            fill(62, 226, 128, 0.75);
                            ellipse(sx, sy - 2, 14 * gPulse, 12 * gPulse, 0);
                        } else if (p.kind === "forge") {
                            var p2 = 1 + Math.sin(now * 0.006) * 0.08;
                            fill(48, 36, 44);
                            rect(sx - 220, sy - 220, 440, 440);
                            fill(255, 104, 24, 0.35);
                            ellipse(sx, sy, 130 * p2, 130 * p2, 0);
                            if (typeof drawRotatedBox === "function") {
                                drawRotatedBox(sx, sy, 66, 42, 0, [74, 66, 78], 1, 3, 0);
                                drawRotatedBox(sx, sy, 28, 16, 0, [255, 158, 42], 1, 2, 0);
                            }
                        }
                    }
                }

                // Draw glowing/dormant Waypoint Stone Obelisk & Pad at every POI!
                if (p.waypoint) {
                    drawPoiWaypointPad(p, now);
                }
            }

            // 2. POI Walls & Pillars (exact circle-rect collision matching village walls)
            var npcList = (typeof npcs !== "undefined" && Array.isArray(npcs)) ? npcs : [];
            for (var wi = 0; wi < POI_STRUCTURES.walls.length; wi++) {
                var w = POI_STRUCTURES.walls[wi];
                if (typeof collideCircleRect === "function") {
                    if (typeof player !== "undefined" && player) collideCircleRect(w.x, w.y, w.w, w.h, player);
                    for (var ni = 0; ni < npcList.length; ni++) {
                        collideCircleRect(w.x, w.y, w.w, w.h, npcList[ni]);
                    }
                }
                var wx = w.x - cam.x;
                var wy = w.y - cam.y;
                if (wx > canvas.width + 60 || wy > canvas.height + 60 || wx + w.w < -60 || wy + w.h < -60) continue;
                var wCol = w.style === "ice" ? [142, 194, 232]
                    : (w.style === "sand" ? [196, 158, 96]
                    : (w.style === "moss" ? [68, 128, 76]
                    : (w.style === "obsidian" ? [58, 44, 64] : [118, 76, 38])));
                fill(0, 0, 0);
                rect(wx - 3, wy - 3, w.w + 6, w.h + 6);
                fill(wCol[0], wCol[1], wCol[2]);
                rect(wx, wy, w.w, w.h);
            }

            // 3. Breakable POI Supply Crates (drop Gems & occasional Bandage, respawn after 45s)
            var uiBlocked = (typeof inventoryOpen !== "undefined" && inventoryOpen) || (typeof skillTreeOpen !== "undefined" && skillTreeOpen) || window.mapOpen;
            var swinging = !uiBlocked && typeof player !== "undefined" && player && (player.swingVel >= 1.4 || (typeof clicked !== "undefined" && clicked));
            for (var ci = 0; ci < poiCrates.length; ci++) {
                var cr = poiCrates[ci];
                if (cr.broken) {
                    if (now >= cr.respawnAt) cr.broken = false;
                    continue;
                }
                if (swinging && dist(player.x, player.y, cr.x, cr.y) < 110) {
                    var pts = [35, 60, 85];
                    var hit = false;
                    for (var k = 0; k < pts.length; k++) {
                        if (dist(cr.x, cr.y, player.x + cos(player.r) * pts[k], player.y + sin(player.r) * pts[k]) < cr.r + 22) {
                            hit = true;
                            break;
                        }
                    }
                    if (hit) {
                        cr.broken = true;
                        cr.respawnAt = now + 45000;
                        var luckM = typeof getPlayerRuneBonuses === "function" ? getPlayerRuneBonuses(player).luckGemMult : 1;
                        if (typeof changeGems === "function") changeGems(Math.round((cr.gems || 50) * luckM));
                        if (cr.dropsBandage && typeof addItemToPlayerInventory === "function") {
                            addItemToPlayerInventory(player, "Bandage", 1, true);
                        }
                        if (typeof spawnChipBurst === "function") spawnChipBurst(cr.x, cr.y, [148, 98, 48], 8, 6);
                        continue;
                    }
                }
                var cx = cr.x - cam.x;
                var cy = cr.y - cam.y;
                if (cx < -40 || cy < -40 || cx > canvas.width + 40 || cy > canvas.height + 40) continue;
                var cCol = cr.style === "ice" ? [126, 206, 242]
                    : (cr.style === "moss" ? [74, 134, 72]
                    : (cr.style === "obsidian" ? [74, 52, 78] : [156, 102, 48]));
                fill(0, 0, 0, 0.22);
                ellipse(cx, cy + 10, cr.r, cr.r * 0.42, 0);
                fill(0, 0, 0);
                rect(cx - cr.r - 2, cy - cr.r - 2, cr.r * 2 + 4, cr.r * 2 + 4);
                fill(cCol[0], cCol[1], cCol[2]);
                rect(cx - cr.r, cy - cr.r, cr.r * 2, cr.r * 2);
                strokeWeight(2.5);
                stroke(0, 0, 0, 0.55);
                line(cx - cr.r + 3, cy - cr.r + 3, cx + cr.r - 3, cy + cr.r - 3);
                line(cx + cr.r - 3, cy - cr.r + 3, cx - cr.r + 3, cy + cr.r - 3);
            }

            // 4. Waypoint Discovery (radius + 140) & POI Arrival Banner
            if (typeof player !== "undefined" && player) {
                var insidePoi = null;
                for (var di = 0; di < WORLD_POIS.length; di++) {
                    var dp = WORLD_POIS[di];
                    var dCenter = dist(player.x, player.y, dp.x, dp.y);
                    var wpPos = getPoiWaypointPos(dp);
                    var dWp = dist(player.x, player.y, wpPos.x, wpPos.y);

                    if (dp.waypoint && !isWaypointDiscovered(dp.id) && (dCenter < dp.radius + 140 || dWp < 180)) {
                        discoverWaypoint(dp, false);
                    }
                    if (!insidePoi && dCenter < dp.radius + 80) {
                        insidePoi = dp;
                    }
                }
                if (insidePoi && insidePoi.id !== lastPoiBannerId) {
                    lastPoiBannerId = insidePoi.id;
                    poiBannerText = insidePoi.name;
                    poiBannerSub = insidePoi.biome + " • " + insidePoi.tier;
                    poiBannerTimer = 180;
                } else if (!insidePoi) {
                    lastPoiBannerId = null;
                }
            }
        }

        function drawPoiBanner() {
            if (poiBannerTimer <= 0 || (typeof scene !== "undefined" && scene !== "adventure")) return;
            poiBannerTimer -= 1;
            var alpha = Math.min(1, poiBannerTimer / 35);
            var bw = Math.max(350, poiBannerText.length * 12 + 48);
            fill(0, 0, 0, 0.66 * alpha);
            rect(canvas.width / 2 - bw / 2, 16, bw, 52);
            fill(255, 255, 255, alpha);
            textAlign("center");
            text(poiBannerText, canvas.width / 2, 40, 20);
            fill(195, 232, 245, alpha);
            text(poiBannerSub, canvas.width / 2, 59, 13);
        }

        // ---------------------------------------------------------
        // INTERACTIVE WORLD MAP OVERLAY WITH FAST-TRAVEL WAYPOINTS
        // ([Tab] or HUD [Map] button — Click any Cyan Waypoint!)
        // ---------------------------------------------------------
        function drawWorldMapOverlay() {
            if (!window.mapOpen) return;

            fill(0, 0, 0, 0.68);
            rect(0, 0, canvas.width, canvas.height);

            var pw = Math.min(800, canvas.width - 48);
            var ph = Math.min(610, canvas.height - 48);
            var px = Math.round((canvas.width - pw) / 2);
            var py = Math.round((canvas.height - ph) / 2);

            fill(0, 0, 0);
            rect(px - 4, py - 4, pw + 8, ph + 8);
            fill(34, 38, 42);
            rect(px, py, pw, ph);

            // Header
            fill(24, 28, 32);
            rect(px, py, pw, 46);
            fill(0, 0, 0);
            rect(px, py + 46, pw, 3);
            fill(255, 255, 255);
            textAlign("left");
            var unlockedCount = 0;
            for (var uc = 0; uc < WORLD_POIS.length; uc++) {
                if (WORLD_POIS[uc].waypoint && isWaypointDiscovered(WORLD_POIS[uc].id)) unlockedCount++;
            }
            text("World Map  •  Waypoints: " + unlockedCount + "/" + WORLD_POIS.length, px + 18, py + 30, 20);

            button(px + pw - 38, py + 8, 28, 28, [130, 45, 45], function() {
                window.mapOpen = false;
                try { mapOpen = false; } catch (e) {}
            }, ["X", 15]);
            if (!window.mapOpen) return;

            // Map viewport coordinates: X in [-20500, 18500], Y in [-25500, 25500]
            var mx = px + 18;
            var my = py + 58;
            var mw = pw - 36;
            var mh = ph - 118;
            var minWX = -20500, maxWX = 18500;
            var minWY = -25500, maxWY = 25500;

            function toMapX(wx) { return mx + ((wx - minWX) / (maxWX - minWX)) * mw; }
            function toMapY(wy) { return my + ((wy - minWY) / (maxWY - minWY)) * mh; }
            function drawBiomeRect(bx, by, bw, bh, col) {
                var x1 = Math.max(mx, toMapX(bx));
                var y1 = Math.max(my, toMapY(by));
                var x2 = Math.min(mx + mw, toMapX(bx + bw));
                var y2 = Math.min(my + mh, toMapY(by + bh));
                if (x2 > x1 && y2 > y1) {
                    fill(col[0], col[1], col[2]);
                    rect(x1, y1, x2 - x1, y2 - y1);
                }
            }

            // Base Plains backdrop
            fill(0, 0, 0);
            rect(mx - 2, my - 2, mw + 4, mh + 4);
            fill(56, 138, 44);
            rect(mx, my, mw, mh);

            // Biomes matching world.js setting()
            drawBiomeRect(-19500, -8000, 15000, 16000, [196, 150, 68]);  // Desert
            drawBiomeRect(-4500, -25000, 15000, 16000, [22, 112, 48]);   // Elf Forest
            drawBiomeRect(2650, -8000, 15000, 16000, [194, 212, 224]);   // Snow
            drawBiomeRect(-4500, 9000, 15000, 16000, [196, 98, 28]);     // Molten

            // Subtle Biome labels
            textAlign("center");
            fill(0, 0, 0, 0.52);
            text("DESERT", toMapX(-12200), toMapY(-6100), 14);
            text("SNOW", toMapX(11200), toMapY(-6100), 14);
            text("ELF FOREST", toMapX(5200), toMapY(-22500), 14);
            text("MOLTEN LANDS", toMapX(4600), toMapY(22000), 14);
            text("PLAINS", toMapX(-400), toMapY(5200), 13);

            // Detect closest hovered POI first (generous 16px click radius)
            var hoveredPoi = null;
            var bestDist = 17;
            for (var hi = 0; hi < WORLD_POIS.length; hi++) {
                var hp = WORLD_POIS[hi];
                var dHov = dist(mouseX, mouseY, toMapX(hp.x), toMapY(hp.y));
                if (dHov < bestDist) {
                    bestDist = dHov;
                    hoveredPoi = hp;
                }
            }

            var pulse = 0.5 + 0.5 * Math.sin(Date.now() * 0.006);

            // Draw all POIs & Glowing Cyan Waypoint Rings
            for (var i = 0; i < WORLD_POIS.length; i++) {
                var p = WORLD_POIS[i];
                var pxm = toMapX(p.x);
                var pym = toMapY(p.y);
                var isHov = hoveredPoi === p;
                var unlocked = p.waypoint && isWaypointDiscovered(p.id);

                // Glowing cyan Waypoint ring around every discovered POI!
                if (unlocked) {
                    var ringR = (isHov ? 14.5 : 11.5) + pulse * 1.4;
                    fill(64, 238, 255, isHov ? 0.34 : 0.18);
                    ellipse(pxm, pym, ringR, ringR, 0);
                    strokeWeight(isHov ? 2.6 : 1.9);
                    stroke(76, 244, 255, isHov ? 1 : (0.72 + pulse * 0.25));
                    eEllipse(pxm, pym, ringR, ringR, 0);
                }

                if (p.kind === "dungeon") {
                    fill(0, 0, 0);
                    arc(pxm, pym + 5, 11, 11, -Math.PI, 0);
                    fill(p.color[0], p.color[1], p.color[2]);
                    arc(pxm, pym + 4, 8, 8, -Math.PI, 0);
                    fill(0, 0, 0);
                    arc(pxm, pym + 4, 4, 4, -Math.PI, 0);
                } else if (p.kind === "village") {
                    fill(0, 0, 0);
                    rect(pxm - 8, pym - 8, 16, 16);
                    fill(95, 225, 115);
                    rect(pxm - 6, pym - 6, 12, 12);
                } else {
                    fill(0, 0, 0);
                    ellipse(pxm, pym, isHov ? 9 : 7, isHov ? 9 : 7, 0);
                    fill(p.color[0], p.color[1], p.color[2]);
                    ellipse(pxm, pym, isHov ? 6.5 : 5, isHov ? 6.5 : 5, 0);
                }

                // Short crisp map label (positioned cleanly above or below so zero overlap!)
                var lblY = p.labelAbove ? (pym - 14) : (pym + 18);
                fill(0, 0, 0, 0.78);
                textAlign("center");
                text(p.name, pxm + 1, lblY + 1, 11);
                if (unlocked && isHov) fill(120, 250, 255);
                else fill(255, 255, 255);
                text(p.name, pxm, lblY, 11);
            }

            // Click any discovered Waypoint on the Map to Fast Travel!
            if (hoveredPoi && hoveredPoi.waypoint && isWaypointDiscovered(hoveredPoi.id) && typeof clicked !== "undefined" && clicked) {
                clicked = false;
                fastTravelToWaypoint(hoveredPoi.id);
                return;
            }

            // Online teammates markers
            if (window.mp && typeof window.mp.getRemotePlayers === "function") {
                var mates = window.mp.getRemotePlayers("adventure");
                for (var m = 0; m < mates.length; m++) {
                    var rm = mates[m];
                    var rmx = constrain(toMapX(rm.x), mx + 6, mx + mw - 6);
                    var rmy = constrain(toMapY(rm.y), my + 6, my + mh - 6);
                    fill(0, 0, 0);
                    ellipse(rmx, rmy, 6, 6, 0);
                    fill(70, 175, 255);
                    ellipse(rmx, rmy, 4, 4, 0);
                }
            }

            // Local Player Marker (crisp glowing directional chevron!)
            if (typeof player !== "undefined" && player) {
                var pmx = constrain(toMapX(player.x), mx + 6, mx + mw - 6);
                var pmy = constrain(toMapY(player.y), my + 6, my + mh - 6);
                fill(0, 0, 0);
                ellipse(pmx, pmy, 8, 8, 0);
                fill(255, 240, 65);
                ellipse(pmx, pmy, 5.5, 5.5, 0);
                strokeWeight(3);
                stroke(0, 0, 0);
                line(pmx, pmy, pmx + cos(player.r) * 12, pmy + sin(player.r) * 12);
                strokeWeight(1.8);
                stroke(255, 245, 110);
                line(pmx, pmy, pmx + cos(player.r) * 12, pmy + sin(player.r) * 12);
            }

            // Bottom info strip (hovered POI details + Fast-Travel prompt or legend)
            fill(24, 28, 32);
            rect(px, py + ph - 50, pw, 50);
            fill(0, 0, 0);
            rect(px, py + ph - 52, pw, 2);
            textAlign("left");
            if (hoveredPoi) {
                var hovUnlocked = hoveredPoi.waypoint && isWaypointDiscovered(hoveredPoi.id);
                var statusSuffix = hovUnlocked ? "  •  [CLICK TO FAST TRAVEL]" : "  •  (Undiscovered Waypoint)";
                fill(hovUnlocked ? 112 : 255, hovUnlocked ? 248 : 255, hovUnlocked ? 255 : 255);
                text(
                    hoveredPoi.name + " (" + hoveredPoi.biome + " • " + hoveredPoi.tier + ") [" + Math.round(hoveredPoi.x / 10) + ", " + Math.round(hoveredPoi.y / 10) + "]" + statusSuffix,
                    px + 16, py + ph - 29, 13
                );
                fill(195, 205, 215);
                text(hoveredPoi.desc, px + 16, py + ph - 10, 12);
            } else {
                fill(112, 244, 255);
                text("Cyan Ring = Discovered Waypoint (Click to Fast Travel)", px + 16, py + ph - 29, 13);
                fill(210, 218, 226);
                text("Explore near any landmark to unlock its Waypoint  •  Yellow = You  •  Blue = Teammates  •  [Tab] / [Esc] Close", px + 16, py + ph - 10, 12);
            }
        }

        exports.discoveredWaypoints = discoveredWaypoints;
        exports.isWaypointDiscovered = isWaypointDiscovered;
        exports.discoverWaypoint = discoverWaypoint;
        exports.fastTravelToWaypoint = fastTravelToWaypoint;
        exports.drawWorldPois = drawWorldPois;
        exports.drawPoiBanner = drawPoiBanner;
        exports.drawWorldMapOverlay = drawWorldMapOverlay;
    }
})(typeof module !== "undefined" && module.exports ? module.exports : window);
