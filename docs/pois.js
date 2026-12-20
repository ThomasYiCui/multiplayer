// =========================================================
// SHARED WORLD POIs, GOBLIN CAMPS, WOLF DENS, PACK SPAWNS
// & INTERACTIVE WORLD MAP (ISOMORPHIC: BROWSER + NODE SERVER)
// =========================================================

(function(exports) {
    var WORLD_POIS = [
        {
            id: "starter_village",
            name: "Starter Village",
            kind: "village",
            biome: "Plains",
            tier: "Safe Hub",
            x: 200, y: 0, radius: 520,
            color: [90, 215, 110],
            desc: "Shops, Blacksmith Bliskana, Enchanter Zeminia & Todd."
        },
        {
            id: "wolf_den",
            name: "Timberwolf Den",
            kind: "wolf_den",
            biome: "Plains",
            tier: "Tier 1",
            x: -1600, y: -1500, radius: 420,
            color: [168, 154, 138],
            desc: "Rocky den prowled by flanking Wolf packs and an Alpha Wolf."
        },
        {
            id: "goblin_outpost",
            name: "Goblin Outpost",
            kind: "goblin_camp",
            biome: "Plains Border",
            tier: "Tier 2",
            x: -3600, y: 950, radius: 460,
            color: [120, 205, 78],
            desc: "Palisade camp guarded by Goblins, Archers & a healing Shaman."
        },
        {
            id: "sandfang_camp",
            name: "Sandfang Warcamp",
            kind: "goblin_camp",
            biome: "Desert",
            tier: "Tier 2",
            x: -8200, y: -1150, radius: 540,
            color: [228, 152, 66],
            desc: "Fortified desert warcamp of Raiders, Goblin Archers, Shamans & Orcs."
        },
        {
            id: "sunstone_oasis",
            name: "Sunstone Oasis",
            kind: "oasis",
            biome: "Desert",
            tier: "Tier 2",
            x: -13200, y: 1200, radius: 480,
            color: [72, 198, 224],
            desc: "Desert water spring flanked by sandstone ruins, Raiders & Stone Golems."
        },
        {
            id: "frostfang_den",
            name: "Frostfang Den",
            kind: "ice_den",
            biome: "Snow",
            tier: "Tier 3",
            x: 6800, y: -1400, radius: 440,
            color: [152, 214, 245],
            desc: "Frozen cavern ridge hunted by Frost Wolf packs."
        },
        {
            id: "glacial_watchtower",
            name: "Glacial Watchtower",
            kind: "ice_fort",
            biome: "Snow",
            tier: "Tier 3",
            x: 11800, y: 1100, radius: 500,
            color: [110, 196, 250],
            desc: "Icy fortress bastion guarded by Frost Mages, Snowmen & Yetis."
        },
        {
            id: "moonwell_grove",
            name: "Moonwell Grove",
            kind: "grove",
            biome: "Elf Forest",
            tier: "Tier 4",
            x: 1400, y: -12800, radius: 500,
            color: [62, 232, 148],
            desc: "Sacred emerald shrine guarded by Elf Warriors, Archers & Elf Mystics."
        },
        {
            id: "obsidian_forge",
            name: "Obsidian Forge",
            kind: "forge",
            biome: "Molten",
            tier: "Tier 5",
            x: -1600, y: 12600, radius: 500,
            color: [250, 114, 34],
            desc: "Volcanic basalt altar surrounded by Molten Monsters & Magma veins."
        },
        // 4 Dungeon Portals marked clearly on the Map!
        {
            id: "desert_dungeon",
            name: "Desert Dungeon",
            kind: "dungeon",
            biome: "Desert",
            tier: "Tier 2 Boss",
            x: -18550, y: 0, radius: 260,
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
            color: [255, 98, 28],
            desc: "Volcanic caldera & obsidian bridges leading to Gabe, Magma Sovereign."
        }
    ];

    // Coordinated Group / Pack Spawns anchored around POIs & Wilderness!
    var WORLD_GROUP_SPAWNS = [
        {
            id: "pack_wolf_den",
            x: -1600, y: -1500, spread: 210,
            members: ["Wolf", "Wolf", "Wolf", "Alpha Wolf"]
        },
        {
            id: "pack_plains_wolves",
            x: -1350, y: 1250, spread: 220,
            members: ["Wolf", "Wolf", "Wolf"]
        },
        {
            id: "camp_goblin_outpost",
            x: -3600, y: 950, spread: 240,
            members: ["Goblin", "Goblin", "Goblin", "Goblin Archer", "Goblin Archer", "Goblin Shaman"]
        },
        {
            id: "camp_sandfang",
            x: -8200, y: -1150, spread: 290,
            members: ["Raider", "Raider", "Goblin", "Goblin", "Goblin Archer", "Goblin Archer", "Goblin Shaman", "Orc"]
        },
        {
            id: "oasis_guard",
            x: -13200, y: 1200, spread: 250,
            members: ["Raider", "Raider", "Rock Person Lv. 1", "Goblin Archer"]
        },
        {
            id: "pack_frostfang",
            x: 6800, y: -1400, spread: 240,
            members: ["Frost Wolf", "Frost Wolf", "Frost Wolf", "Snowman"]
        },
        {
            id: "fort_glacial",
            x: 11800, y: 1100, spread: 270,
            members: ["Yeti", "Yeti", "Snowman", "Frost Mage", "Frost Wolf"]
        },
        {
            id: "grove_moonwell",
            x: 1400, y: -12800, spread: 280,
            members: ["Elf Warrior", "Elf Warrior", "Elf", "Elf", "Elf Mystic"]
        },
        {
            id: "forge_obsidian",
            x: -1600, y: 12600, spread: 270,
            members: ["Molten Monster", "Molten Monster", "Molten Monster", "Molten Monster"]
        }
    ];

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

    exports.WORLD_POIS = WORLD_POIS;
    exports.WORLD_GROUP_SPAWNS = WORLD_GROUP_SPAWNS;
    exports.POI_WALLS = POI_STRUCTURES.walls;

    // =========================================================
    // BROWSER-ONLY POI RENDERING, CRATES, BANNER & WORLD MAP
    // =========================================================
    if (typeof window !== "undefined") {
        window.mapOpen = false;
        var poiCrates = POI_STRUCTURES.crates;
        var lastPoiBannerId = "starter_village";
        var poiBannerText = "";
        var poiBannerSub = "";
        var poiBannerTimer = 0;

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

            // 1. POI Ground Landmarks (cleared ground, tents, campfires, oasis water, shrines)
            for (var i = 0; i < WORLD_POIS.length; i++) {
                var p = WORLD_POIS[i];
                if (p.kind === "village" || p.kind === "dungeon") continue;
                var sx = p.x - cam.x;
                var sy = p.y - cam.y;
                if (sx < -p.radius - 160 || sy < -p.radius - 160 || sx > canvas.width + p.radius + 160 || sy > canvas.height + p.radius + 160) continue;

                if (p.kind === "goblin_camp") {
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
                    ctx.strokeRect(sx - 245, sy - 245, 490, 490);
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

            // 2. POI Walls & Pillars (exact circle-rect collision matching village walls)
            for (var wi = 0; wi < POI_STRUCTURES.walls.length; wi++) {
                var w = POI_STRUCTURES.walls[wi];
                if (typeof collideCircleRect === "function") {
                    collideCircleRect(w.x, w.y, w.w, w.h, player);
                    for (var ni = 0; ni < npcs.length; ni++) {
                        collideCircleRect(w.x, w.y, w.w, w.h, npcs[ni]);
                    }
                }
                var wx = w.x - cam.x;
                var wy = w.y - cam.y;
                if (wx > canvas.width + 60 || wy > canvas.height + 60 || wx + w.w < -60 || wy + w.h < -60) continue;
                var wCol = w.style === "ice" ? [142, 194, 232] : (w.style === "sand" ? [196, 158, 96] : (w.style === "obsidian" ? [58, 44, 64] : [118, 76, 38]));
                fill(0, 0, 0);
                rect(wx - 3, wy - 3, w.w + 6, w.h + 6);
                fill(wCol[0], wCol[1], wCol[2]);
                rect(wx, wy, w.w, w.h);
            }

            // 3. Breakable POI Supply Crates (drop Gems & occasional Bandage, respawn after 45s)
            var uiBlocked = (typeof inventoryOpen !== "undefined" && inventoryOpen) || (typeof skillTreeOpen !== "undefined" && skillTreeOpen) || mapOpen;
            var swinging = !uiBlocked && player && (player.swingVel >= 1.4 || clicked);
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
                        changeGems(Math.round((cr.gems || 50) * luckM));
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
                var cCol = cr.style === "ice" ? [126, 206, 242] : (cr.style === "obsidian" ? [74, 52, 78] : [156, 102, 48]);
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

            // 4. POI Discovery Banner when walking into a landmark
            var insidePoi = null;
            for (var i = 0; i < WORLD_POIS.length; i++) {
                var p = WORLD_POIS[i];
                if (dist(player.x, player.y, p.x, p.y) < p.radius + 80) {
                    insidePoi = p;
                    break;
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

        function drawPoiBanner() {
            if (poiBannerTimer <= 0 || scene !== "adventure") return;
            poiBannerTimer -= 1;
            var alpha = Math.min(1, poiBannerTimer / 35);
            fill(0, 0, 0, 0.62 * alpha);
            rect(canvas.width / 2 - 175, 16, 350, 52);
            fill(255, 255, 255, alpha);
            textAlign("center");
            text(poiBannerText, canvas.width / 2, 40, 20);
            fill(215, 225, 235, alpha);
            text(poiBannerSub, canvas.width / 2, 59, 13);
        }

        // ---------------------------------------------------------
        // INTERACTIVE WORLD MAP OVERLAY ([Tab] or HUD [Map] button)
        // ---------------------------------------------------------
        function drawWorldMapOverlay() {
            if (!mapOpen) return;

            fill(0, 0, 0, 0.68);
            rect(0, 0, canvas.width, canvas.height);

            var pw = Math.min(780, canvas.width - 48);
            var ph = Math.min(600, canvas.height - 48);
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
            text("World Map", px + 18, py + 30, 22);

            button(px + pw - 38, py + 8, 28, 28, [130, 45, 45], function() {
                mapOpen = false;
            }, ["X", 15]);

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
            fill(0, 0, 0, 0.55);
            text("DESERT", toMapX(-12000), toMapY(-5600), 14);
            text("SNOW", toMapX(11000), toMapY(-5600), 14);
            text("ELF FOREST", toMapX(3000), toMapY(-21800), 14);
            text("MOLTEN LANDS", toMapX(3000), toMapY(22000), 14);
            text("PLAINS", toMapX(-800), toMapY(3800), 13);

            // Draw all POIs & detect hover
            var hoveredPoi = null;
            for (var i = 0; i < WORLD_POIS.length; i++) {
                var p = WORLD_POIS[i];
                var pxm = toMapX(p.x);
                var pym = toMapY(p.y);
                var isHov = dist(mouseX, mouseY, pxm, pym) <= 13;
                if (isHov) hoveredPoi = p;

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

                // Short crisp map label
                fill(0, 0, 0, 0.72);
                textAlign("center");
                text(p.name, pxm + 1, pym + 18, 11);
                fill(255, 255, 255);
                text(p.name, pxm, pym + 17, 11);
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
            if (player) {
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

            // Bottom info strip (hovered POI details or legend)
            fill(24, 28, 32);
            rect(px, py + ph - 48, pw, 48);
            fill(0, 0, 0);
            rect(px, py + ph - 50, pw, 2);
            textAlign("left");
            if (hoveredPoi) {
                fill(255, 255, 255);
                text(hoveredPoi.name + " (" + hoveredPoi.biome + " • " + hoveredPoi.tier + ")  [" + Math.round(hoveredPoi.x / 10) + ", " + Math.round(hoveredPoi.y / 10) + "]", px + 16, py + ph - 28, 14);
                fill(195, 205, 215);
                text(hoveredPoi.desc, px + 16, py + ph - 10, 12);
            } else {
                fill(225, 230, 235);
                text("Hover any landmark for details • Yellow dot = You • Blue dots = Teammates • Press [Tab] or [Esc] to close", px + 16, py + ph - 19, 13);
            }
        }

        exports.drawWorldPois = drawWorldPois;
        exports.drawPoiBanner = drawPoiBanner;
        exports.drawWorldMapOverlay = drawWorldMapOverlay;
    }
})(typeof module !== "undefined" && module.exports ? module.exports : window);
