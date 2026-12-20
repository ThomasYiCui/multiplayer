// =========================================================
// SHARED PROCEDURAL DUNGEONS & BOSS TELEGRAPH SYSTEM
// Works identically in Browser (<script>) and Node (require)
// =========================================================

(function(exports) {
    function makeRng(seed) {
        var s = (seed >>> 0) || 123456;
        return function() {
            s = (s * 1664525 + 1013904223) >>> 0;
            return s / 4294967296;
        };
    }

    function addRoomWithOpenings(walls, rx, ry, rw, rh, openings, wallT) {
        var T = wallT || 64;
        var op = openings || {};

        // TOP wall
        if (op.top) {
            var ow = op.top.width || 240;
            var oc = op.top.center !== undefined ? op.top.center : (rx + rw / 2);
            var lW = Math.max(0, (oc - ow / 2) - (rx - T));
            var rX = oc + ow / 2;
            var rW = Math.max(0, (rx + rw + T) - rX);
            if (lW > 1) walls.push({ x: rx - T, y: ry - T, w: lW, h: T, kind: "wall", alpha: 1 });
            if (rW > 1) walls.push({ x: rX, y: ry - T, w: rW, h: T, kind: "wall", alpha: 1 });
        } else {
            walls.push({ x: rx - T, y: ry - T, w: rw + T * 2, h: T, kind: "wall", alpha: 1 });
        }

        // BOTTOM wall
        if (op.bottom) {
            var ow = op.bottom.width || 240;
            var oc = op.bottom.center !== undefined ? op.bottom.center : (rx + rw / 2);
            var lW = Math.max(0, (oc - ow / 2) - (rx - T));
            var rX = oc + ow / 2;
            var rW = Math.max(0, (rx + rw + T) - rX);
            if (lW > 1) walls.push({ x: rx - T, y: ry + rh, w: lW, h: T, kind: "wall", alpha: 1 });
            if (rW > 1) walls.push({ x: rX, y: ry + rh, w: rW, h: T, kind: "wall", alpha: 1 });
        } else {
            walls.push({ x: rx - T, y: ry + rh, w: rw + T * 2, h: T, kind: "wall", alpha: 1 });
        }

        // LEFT wall
        if (op.left) {
            var oh = op.left.width || 240;
            var oc = op.left.center !== undefined ? op.left.center : (ry + rh / 2);
            var tH = Math.max(0, (oc - oh / 2) - ry);
            var bY = oc + oh / 2;
            var bH = Math.max(0, (ry + rh) - bY);
            if (tH > 1) walls.push({ x: rx - T, y: ry, w: T, h: tH, kind: "wall", alpha: 1 });
            if (bH > 1) walls.push({ x: rx - T, y: bY, w: T, h: bH, kind: "wall", alpha: 1 });
        } else {
            walls.push({ x: rx - T, y: ry, w: T, h: rh, kind: "wall", alpha: 1 });
        }

        // RIGHT wall
        if (op.right) {
            var oh = op.right.width || 240;
            var oc = op.right.center !== undefined ? op.right.center : (ry + rh / 2);
            var tH = Math.max(0, (oc - oh / 2) - ry);
            var bY = oc + oh / 2;
            var bH = Math.max(0, (ry + rh) - bY);
            if (tH > 1) walls.push({ x: rx + rw, y: ry, w: T, h: tH, kind: "wall", alpha: 1 });
            if (bH > 1) walls.push({ x: rx + rw, y: bY, w: T, h: bH, kind: "wall", alpha: 1 });
        } else {
            walls.push({ x: rx + rw, y: ry, w: T, h: rh, kind: "wall", alpha: 1 });
        }
    }

    function addCorridor(walkRects, walls, x1, y1, x2, y2, width, wallT, label) {
        var T = wallT || 64;
        if (Math.abs(x1 - x2) < 1) {
            var topY = Math.min(y1, y2);
            var h = Math.abs(y2 - y1);
            if (h <= 2) return;
            var cx = x1 - width / 2;
            walkRects.push({ x: cx, y: topY, w: width, h: h, kind: "corridor", label: label || "" });
            walls.push({ x: cx - T, y: topY, w: T, h: h, kind: "wall", alpha: 1 });
            walls.push({ x: cx + width, y: topY, w: T, h: h, kind: "wall", alpha: 1 });
        } else {
            var leftX = Math.min(x1, x2);
            var w = Math.abs(x2 - x1);
            if (w <= 2) return;
            var cy = y1 - width / 2;
            walkRects.push({ x: leftX, y: cy, w: w, h: width, kind: "corridor", label: label || "" });
            walls.push({ x: leftX, y: cy - T, w: w, h: T, kind: "wall", alpha: 1 });
            walls.push({ x: leftX, y: cy + width, w: w, h: T, kind: "wall", alpha: 1 });
        }
    }

    // =========================================================
    // 1. DESERT DUNGEON — PROCEDURAL CORRIDORS, VARIED SQUADS & CHARLIE SANCTUM
    // =========================================================
    function buildDesertDungeon(seed) {
        var rng = makeRng(seed || 101);
        var GRID = 1080;
        var ROOM_S = 700;
        var BOSS_S = 940;
        var CORR_W = 240;
        var T = 64;

        var dirs = [
            { dx: 0, dy: -1, side: "top",    opp: "bottom" },
            { dx: 1, dy: 0,  side: "right",  opp: "left" },
            { dx: -1, dy: 0, side: "left",   opp: "right" },
            { dx: 0, dy: 1,  side: "bottom", opp: "top" }
        ];

        var cells = [{ gx: 0, gy: 0, openings: {} }];
        var visited = { "0,0": 0 };

        for (var step = 1; step < 6; step++) {
            var prev = cells[step - 1];
            var candidates = [];
            for (var d = 0; d < dirs.length; d++) {
                var nx = prev.gx + dirs[d].dx;
                var ny = prev.gy + dirs[d].dy;
                if (visited[nx + "," + ny] === undefined) {
                    candidates.push(dirs[d]);
                }
            }
            if (candidates.length === 0) break;
            var pick = candidates[Math.floor(rng() * candidates.length)];
            var nextCell = { gx: prev.gx + pick.dx, gy: prev.gy + pick.dy, openings: {} };
            prev.openings[pick.side] = { width: CORR_W };
            nextCell.openings[pick.opp] = { width: CORR_W };
            nextCell.fromDir = pick;
            cells.push(nextCell);
            visited[nextCell.gx + "," + nextCell.gy] = step;
        }

        // Rich escalating Desert Dungeon room rosters!
        var desertRoomSquads = [
            ["Dungeon Goblin", "Dungeon Goblin", "Dungeon Goblin Archer"],
            ["Dungeon Goblin", "Dungeon Raider", "Dungeon Goblin Archer", "Dungeon Goblin Shaman"],
            ["Dungeon Raider", "Dungeon Orc", "Dungeon Goblin Archer", "Dungeon Goblin Shaman"],
            ["Dungeon Raider", "Dungeon Orc", "Dungeon Orc", "Dungeon Goblin Archer", "Dungeon Goblin Shaman"]
        ];

        var walkRects = [];
        var walls = [];
        var decor = [];
        var pots = [];
        var encounters = [];
        var potId = 1;
        var bossRoom = null;

        for (var i = 0; i < cells.length; i++) {
            var c = cells[i];
            var isBoss = (i === cells.length - 1);
            var sz = isBoss ? BOSS_S : ROOM_S;
            var cx = c.gx * GRID;
            var cy = c.gy * GRID;
            var rx = cx - sz / 2;
            var ry = cy - sz / 2;

            walkRects.push({
                x: rx, y: ry, w: sz, h: sz,
                kind: isBoss ? "boss" : (i === 0 ? "start" : "room"),
                roomIdx: i,
                cx: cx, cy: cy
            });

            var opSpec = {};
            if (c.openings.top)    opSpec.top    = { center: cx, width: CORR_W };
            if (c.openings.bottom) opSpec.bottom = { center: cx, width: CORR_W };
            if (c.openings.left)   opSpec.left   = { center: cy, width: CORR_W };
            if (c.openings.right)  opSpec.right  = { center: cy, width: CORR_W };
            addRoomWithOpenings(walls, rx, ry, sz, sz, opSpec, T);

            if (i > 0) {
                var pCell = cells[i - 1];
                var pSz = ROOM_S;
                var px = pCell.gx * GRID;
                var py = pCell.gy * GRID;
                var dir = c.fromDir;
                if (dir.dx === 1) {
                    addCorridor(walkRects, walls, px + pSz / 2, py, cx - sz / 2, cy, CORR_W, T);
                    decor.push({ type: "torch", x: (px + cx) / 2, y: py - CORR_W / 2 - 22 });
                    decor.push({ type: "torch", x: (px + cx) / 2, y: py + CORR_W / 2 + 22 });
                } else if (dir.dx === -1) {
                    addCorridor(walkRects, walls, cx + sz / 2, cy, px - pSz / 2, py, CORR_W, T);
                    decor.push({ type: "torch", x: (px + cx) / 2, y: py - CORR_W / 2 - 22 });
                    decor.push({ type: "torch", x: (px + cx) / 2, y: py + CORR_W / 2 + 22 });
                } else if (dir.dy === 1) {
                    addCorridor(walkRects, walls, px, py + pSz / 2, cx, cy - sz / 2, CORR_W, T);
                    decor.push({ type: "torch", x: px - CORR_W / 2 - 22, y: (py + cy) / 2 });
                    decor.push({ type: "torch", x: px + CORR_W / 2 + 22, y: (py + cy) / 2 });
                } else if (dir.dy === -1) {
                    addCorridor(walkRects, walls, cx, cy + sz / 2, px, py - pSz / 2, CORR_W, T);
                    decor.push({ type: "torch", x: px - CORR_W / 2 - 22, y: (py + cy) / 2 });
                    decor.push({ type: "torch", x: px + CORR_W / 2 + 22, y: (py + cy) / 2 });
                }
            }

            decor.push({ type: "torch", x: rx + 34, y: ry + 34 });
            decor.push({ type: "torch", x: rx + sz - 34, y: ry + 34 });
            decor.push({ type: "torch", x: rx + 34, y: ry + sz - 34 });
            decor.push({ type: "torch", x: rx + sz - 34, y: ry + sz - 34 });

            if (i === 0) {
                pots.push({ id: "pot_" + (potId++), x: rx + 90, y: ry + 90, r: 18, broken: false, gems: 95, style: "clay" });
                pots.push({ id: "pot_" + (potId++), x: rx + sz - 90, y: ry + sz - 90, r: 18, broken: false, gems: 95, style: "clay" });
            } else if (!isBoss) {
                if (i % 2 === 1) {
                    walls.push({ x: cx - 190, y: cy - 190, w: 72, h: 72, kind: "pillar", alpha: 1 });
                    walls.push({ x: cx + 118, y: cy + 118, w: 72, h: 72, kind: "pillar", alpha: 1 });
                } else {
                    walls.push({ x: cx + 118, y: cy - 190, w: 72, h: 72, kind: "pillar", alpha: 1 });
                    walls.push({ x: cx - 190, y: cy + 118, w: 72, h: 72, kind: "pillar", alpha: 1 });
                }
                pots.push({ id: "pot_" + (potId++), x: rx + 76, y: ry + 84, r: 18, broken: false, gems: 120, style: "clay" });
                pots.push({ id: "pot_" + (potId++), x: rx + sz - 76, y: ry + 84, r: 18, broken: false, gems: 120, style: "clay" });

                var squad = desertRoomSquads[Math.min(desertRoomSquads.length - 1, i - 1)];
                for (var e = 0; e < squad.length; e++) {
                    var ang = (e / squad.length) * Math.PI * 2 + 0.35;
                    var distRad = (squad[e].indexOf("Archer") !== -1 || squad[e].indexOf("Shaman") !== -1) ? 155 : 105;
                    encounters.push({
                        roomIdx: i,
                        x: Math.round(cx + Math.cos(ang) * distRad),
                        y: Math.round(cy + Math.sin(ang) * distRad),
                        type: squad[e]
                    });
                }
            } else {
                // Boss Sanctum — compute exact doorway barrier + place Charlie at the back!
                var entrySide = (c.fromDir && c.fromDir.opp) ? c.fromDir.opp : "bottom";
                var bossDoor = null;
                if (entrySide === "bottom")      bossDoor = { x: cx - CORR_W / 2, y: ry + sz, w: CORR_W, h: T, kind: "boss_door", alpha: 1 };
                else if (entrySide === "top")    bossDoor = { x: cx - CORR_W / 2, y: ry - T,  w: CORR_W, h: T, kind: "boss_door", alpha: 1 };
                else if (entrySide === "left")   bossDoor = { x: rx - T,          y: cy - CORR_W / 2, w: T, h: CORR_W, kind: "boss_door", alpha: 1 };
                else if (entrySide === "right")  bossDoor = { x: rx + sz,         y: cy - CORR_W / 2, w: T, h: CORR_W, kind: "boss_door", alpha: 1 };

                bossRoom = { x: rx, y: ry, w: sz, h: sz, cx: cx, cy: cy, entrySide: entrySide, door: bossDoor };
                walls.push({ x: rx + 130, y: ry + 130, w: 78, h: 78, kind: "pillar", alpha: 1 });
                walls.push({ x: rx + sz - 208, y: ry + 130, w: 78, h: 78, kind: "pillar", alpha: 1 });
                walls.push({ x: rx + 130, y: ry + sz - 208, w: 78, h: 78, kind: "pillar", alpha: 1 });
                walls.push({ x: rx + sz - 208, y: ry + sz - 208, w: 78, h: 78, kind: "pillar", alpha: 1 });
                decor.push({ type: "bossRug", x: cx, y: cy, size: 220, color: [165, 62, 42] });
                pots.push({ id: "pot_" + (potId++), x: rx + 72, y: ry + 72, r: 20, broken: false, gems: 180, style: "clay" });
                pots.push({ id: "pot_" + (potId++), x: rx + sz - 72, y: ry + 72, r: 20, broken: false, gems: 180, style: "clay" });

                // Charlie waits at the back of the sanctum opposite the doorway!
                var backDx = c.fromDir ? c.fromDir.dx : 0;
                var backDy = c.fromDir ? c.fromDir.dy : -1;
                var perpDx = -backDy;
                var perpDy = backDx;
                var charlieX = Math.round(cx + backDx * 210);
                var charlieY = Math.round(cy + backDy * 210);

                encounters.push({ roomIdx: i, x: Math.round(charlieX + perpDx * 155 - backDx * 55), y: Math.round(charlieY + perpDy * 155 - backDy * 55), type: "Dungeon Raider" });
                encounters.push({ roomIdx: i, x: Math.round(charlieX - perpDx * 155 - backDx * 55), y: Math.round(charlieY - perpDy * 155 - backDy * 55), type: "Dungeon Goblin Shaman" });
                encounters.push({ roomIdx: i, x: charlieX, y: charlieY, type: "Dungeon Goblin Boss" });
            }
        }

        return {
            name: "Desert Dungeon",
            seed: seed,
            bossEngaged: false,
            theme: {
                bg: [58, 42, 28],
                floor: [176, 138, 84],
                floorAlt: [162, 124, 72],
                wall: [112, 78, 44],
                wallFront: [86, 56, 30],
                pillar: [134, 96, 56],
                accent: [242, 168, 48]
            },
            spawn: { x: 0, y: 0 },
            bossRoom: bossRoom,
            walkRects: walkRects,
            walls: walls,
            decor: decor,
            pots: pots,
            encounters: encounters,
            waves: null
        };
    }

    // =========================================================
    // 2. SNOW DUNGEON — BIG ICY CAVERN WAVE ARENA + YETI KING
    // =========================================================
    function buildSnowDungeon(seed) {
        var W = 1680;
        var H = 1240;
        var rx = -W / 2;
        var ry = -H / 2;
        var T = 84;

        var walkRects = [
            { x: rx, y: ry, w: W, h: H, kind: "boss", roomIdx: 0, cx: 0, cy: 0 }
        ];
        var walls = [];
        addRoomWithOpenings(walls, rx, ry, W, H, {}, T);

        walls.push({ x: rx, y: ry, w: 220, h: 170, kind: "wall", alpha: 1 });
        walls.push({ x: rx + W - 220, y: ry, w: 220, h: 170, kind: "wall", alpha: 1 });
        walls.push({ x: rx, y: ry + H - 170, w: 220, h: 170, kind: "wall", alpha: 1 });
        walls.push({ x: rx + W - 220, y: ry + H - 170, w: 220, h: 170, kind: "wall", alpha: 1 });

        walls.push({ x: -390, y: -280, w: 92, h: 92, kind: "pillar", alpha: 1 });
        walls.push({ x:  298, y: -280, w: 92, h: 92, kind: "pillar", alpha: 1 });
        walls.push({ x: -390, y:  188, w: 92, h: 92, kind: "pillar", alpha: 1 });
        walls.push({ x:  298, y:  188, w: 92, h: 92, kind: "pillar", alpha: 1 });

        var decor = [
            { type: "iceLake", x: 0, y: 0, size: 280 },
            { type: "crystal", x: -620, y: -340, size: 26, color: [105, 215, 255] },
            { type: "crystal", x:  620, y: -340, size: 26, color: [105, 215, 255] },
            { type: "crystal", x: -620, y:  340, size: 26, color: [105, 215, 255] },
            { type: "crystal", x:  620, y:  340, size: 26, color: [105, 215, 255] },
            { type: "crystal", x: 0,    y: -545, size: 32, color: [140, 230, 255] },
            { type: "crystal", x: 0,    y:  545, size: 32, color: [140, 230, 255] }
        ];

        var pots = [
            { id: "ice_1", x: -560, y: -120, r: 19, broken: false, gems: 320, style: "ice" },
            { id: "ice_2", x:  560, y: -120, r: 19, broken: false, gems: 320, style: "ice" },
            { id: "ice_3", x: -560, y:  120, r: 19, broken: false, gems: 320, style: "ice" },
            { id: "ice_4", x:  560, y:  120, r: 19, broken: false, gems: 320, style: "ice" }
        ];

        var waves = [
            [
                { x: -540, y: -260, type: "Dungeon Yeti" },
                { x:  540, y: -260, type: "Dungeon Yeti" },
                { x: -540, y:  260, type: "Dungeon Yeti" },
                { x:  540, y:  260, type: "Dungeon Yeti" },
                { x:  0,   y: -440, type: "Dungeon Snowman" },
                { x:  0,   y:  440, type: "Dungeon Snowman" }
            ],
            [
                { x: -640, y:    0, type: "Dungeon Yeti" },
                { x:  640, y:    0, type: "Dungeon Yeti" },
                { x: -420, y: -440, type: "Dungeon Yeti" },
                { x:  420, y: -440, type: "Dungeon Yeti" },
                { x:  0,   y:  450, type: "Dungeon Yeti" },
                { x: -560, y: -320, type: "Dungeon Snowman" },
                { x:  560, y: -320, type: "Dungeon Snowman" },
                { x: -560, y:  320, type: "Dungeon Snowman" },
                { x:  560, y:  320, type: "Dungeon Snowman" }
            ],
            [
                { x: -620, y: -200, type: "Dungeon Yeti" },
                { x:  620, y: -200, type: "Dungeon Yeti" },
                { x: -620, y:  200, type: "Dungeon Yeti" },
                { x:  620, y:  200, type: "Dungeon Yeti" },
                { x: -240, y: -470, type: "Dungeon Yeti" },
                { x:  240, y: -470, type: "Dungeon Yeti" },
                { x: -480, y:  420, type: "Dungeon Snowman" },
                { x:  480, y:  420, type: "Dungeon Snowman" },
                { x:  0,   y: -480, type: "Dungeon Snowman" },
                { x:  0,   y:  480, type: "Dungeon Snowman" }
            ],
            [
                { x:    0, y: -220, type: "Dungeon Yeti Boss" },
                { x: -460, y: -340, type: "Dungeon Snowman" },
                { x:  460, y: -340, type: "Dungeon Snowman" }
            ]
        ];

        return {
            name: "Snow Dungeon",
            seed: seed,
            bossEngaged: true,
            theme: {
                bg: [28, 40, 58],
                floor: [184, 210, 228],
                floorAlt: [164, 194, 216],
                wall: [86, 122, 152],
                wallFront: [58, 90, 118],
                pillar: [118, 174, 206],
                accent: [110, 225, 255]
            },
            spawn: { x: 0, y: 260 },
            bossRoom: { x: rx, y: ry, w: W, h: H, cx: 0, cy: 0 },
            walkRects: walkRects,
            walls: walls,
            decor: decor,
            pots: pots,
            encounters: waves[0],
            waves: waves
        };
    }

    // =========================================================
    // 3. ELF DUNGEON — BRANCHING TREE PATHS TO THE HEART OF THE TREE
    // =========================================================
    function buildElfDungeon(seed) {
        var rng = makeRng(seed || 303);
        var GRID = 1080;
        var ROOM_S = 680;
        var HEART_S = 960;
        var BOUGH_W = 240;
        var T = 64;

        var branchOrder = [-1, 0, 1];
        for (var k = branchOrder.length - 1; k > 0; k--) {
            var sw = Math.floor(rng() * (k + 1));
            var tmp = branchOrder[k];
            branchOrder[k] = branchOrder[sw];
            branchOrder[sw] = tmp;
        }
        var heartBranch = branchOrder[0];
        var sideBranchA = branchOrder[1];

        var nodes = [
            { id: "root", gx: 0, gy: 0,  kind: "start", openings: { top: { width: BOUGH_W } } },
            { id: "fork", gx: 0, gy: -1, kind: "fork",  openings: { bottom: { width: BOUGH_W } } }
        ];

        function addBranchNode(id, gx, gy, kind, fromNode, sideFrom, sideTo) {
            fromNode.openings[sideFrom] = { width: BOUGH_W };
            var n = { id: id, gx: gx, gy: gy, kind: kind, openings: {}, parent: fromNode, sideFrom: sideFrom };
            n.openings[sideTo] = { width: BOUGH_W };
            nodes.push(n);
            return n;
        }

        var forkNode = nodes[1];
        var branches = [
            { tag: -1, gx: -1, gy: -1, sideFrom: "left",  sideTo: "right",  nextDx: 0,  nextDy: -1, nextFrom: "top",   nextTo: "bottom" },
            { tag:  0, gx:  0, gy: -2, sideFrom: "top",   sideTo: "bottom", nextDx: 0,  nextDy: -1, nextFrom: "top",   nextTo: "bottom" },
            { tag:  1, gx:  1, gy: -1, sideFrom: "right", sideTo: "left",   nextDx: 0,  nextDy: -1, nextFrom: "top",   nextTo: "bottom" }
        ];

        for (var b = 0; b < branches.length; b++) {
            var br = branches[b];
            if (br.tag === heartBranch) {
                var mid = addBranchNode("heart_mid", br.gx, br.gy, "bough", forkNode, br.sideFrom, br.sideTo);
                addBranchNode("heart", br.gx + br.nextDx, br.gy + br.nextDy, "boss", mid, br.nextFrom, br.nextTo);
            } else if (br.tag === sideBranchA) {
                addBranchNode("glade_a", br.gx, br.gy, "glade", forkNode, br.sideFrom, br.sideTo);
            } else {
                var sb = addBranchNode("glade_b", br.gx, br.gy, "bough", forkNode, br.sideFrom, br.sideTo);
                var outSide = br.tag === -1 ? "left" : (br.tag === 1 ? "right" : "top");
                var outOpp  = br.tag === -1 ? "right" : (br.tag === 1 ? "left" : "bottom");
                var outDx   = br.tag === -1 ? -1 : (br.tag === 1 ? 1 : 0);
                var outDy   = br.tag === 0 ? -1 : 0;
                addBranchNode("glade_b2", br.gx + outDx, br.gy + outDy, "glade", sb, outSide, outOpp);
            }
        }

        var walkRects = [];
        var walls = [];
        var decor = [];
        var pots = [];
        var encounters = [];
        var potId = 1;
        var bossRoom = null;

        for (var i = 0; i < nodes.length; i++) {
            var nd = nodes[i];
            nd.sz = nd.kind === "boss" ? HEART_S : ROOM_S;
            nd.cx = nd.gx * GRID;
            nd.cy = nd.gy * GRID;
        }

        for (var i = 0; i < nodes.length; i++) {
            var nd = nodes[i];
            var sz = nd.sz;
            var rx = nd.cx - sz / 2;
            var ry = nd.cy - sz / 2;

            walkRects.push({ x: rx, y: ry, w: sz, h: sz, kind: nd.kind, roomIdx: i, cx: nd.cx, cy: nd.cy });

            var opSpec = {};
            if (nd.openings.top)    opSpec.top    = { center: nd.cx, width: BOUGH_W };
            if (nd.openings.bottom) opSpec.bottom = { center: nd.cx, width: BOUGH_W };
            if (nd.openings.left)   opSpec.left   = { center: nd.cy, width: BOUGH_W };
            if (nd.openings.right)  opSpec.right  = { center: nd.cy, width: BOUGH_W };
            addRoomWithOpenings(walls, rx, ry, sz, sz, opSpec, T);

            if (nd.parent) {
                var par = nd.parent;
                if (nd.gx > par.gx) {
                    addCorridor(walkRects, walls, par.cx + par.sz / 2, par.cy, nd.cx - sz / 2, nd.cy, BOUGH_W, T);
                } else if (nd.gx < par.gx) {
                    addCorridor(walkRects, walls, nd.cx + sz / 2, nd.cy, par.cx - par.sz / 2, par.cy, BOUGH_W, T);
                } else if (nd.gy < par.gy) {
                    addCorridor(walkRects, walls, nd.cx, nd.cy + sz / 2, par.cx, par.cy - par.sz / 2, BOUGH_W, T);
                }
            } else if (nd.id === "fork") {
                var root = nodes[0];
                addCorridor(walkRects, walls, nd.cx, nd.cy + sz / 2, root.cx, root.cy - root.sz / 2, BOUGH_W, T);
            }

            decor.push({ type: "lantern", x: rx + 36, y: ry + 36, color: [72, 235, 145] });
            decor.push({ type: "lantern", x: rx + sz - 36, y: ry + 36, color: [72, 235, 145] });
            decor.push({ type: "lantern", x: rx + 36, y: ry + sz - 36, color: [72, 235, 145] });
            decor.push({ type: "lantern", x: rx + sz - 36, y: ry + sz - 36, color: [72, 235, 145] });

            if (nd.kind === "fork") {
                decor.push({ type: "treeSign", x: nd.cx, y: nd.cy, size: 70 });
                encounters.push({ roomIdx: i, x: nd.cx - 110, y: nd.cy - 60, type: "Dungeon Elf Warrior" });
                encounters.push({ roomIdx: i, x: nd.cx + 110, y: nd.cy - 60, type: "Dungeon Elf" });
            } else if (nd.kind === "bough") {
                walls.push({ x: nd.cx - 165, y: nd.cy - 165, w: 68, h: 68, kind: "pillar", alpha: 1 });
                walls.push({ x: nd.cx + 97,  y: nd.cy + 97,  w: 68, h: 68, kind: "pillar", alpha: 1 });
                encounters.push({ roomIdx: i, x: nd.cx - 90, y: nd.cy + 40, type: "Dungeon Elf Warrior" });
                encounters.push({ roomIdx: i, x: nd.cx + 90, y: nd.cy - 40, type: "Dungeon Elf Warrior" });
                encounters.push({ roomIdx: i, x: nd.cx,      y: nd.cy - 110, type: "Dungeon Elf" });
                pots.push({ id: "sap_" + (potId++), x: rx + 82, y: ry + 82, r: 19, broken: false, gems: 650, style: "sap" });
            } else if (nd.kind === "glade") {
                decor.push({ type: "treeGlade", x: nd.cx, y: nd.cy, size: 120 });
                pots.push({ id: "sap_" + (potId++), x: nd.cx - 70, y: nd.cy - 50, r: 21, broken: false, gems: 900, style: "sap" });
                pots.push({ id: "sap_" + (potId++), x: nd.cx + 70, y: nd.cy - 50, r: 21, broken: false, gems: 900, style: "sap" });
                pots.push({ id: "sap_" + (potId++), x: nd.cx,      y: nd.cy + 65, r: 21, broken: false, gems: 900, style: "sap" });
                encounters.push({ roomIdx: i, x: nd.cx - 110, y: nd.cy + 90, type: "Dungeon Elf" });
                encounters.push({ roomIdx: i, x: nd.cx + 110, y: nd.cy + 90, type: "Dungeon Elf Warrior" });
            } else if (nd.kind === "boss") {
                bossRoom = {
                    x: rx, y: ry, w: sz, h: sz, cx: nd.cx, cy: nd.cy,
                    door: { x: nd.cx - BOUGH_W / 2, y: ry + sz, w: BOUGH_W, h: T, kind: "boss_door", alpha: 1 }
                };
                decor.push({ type: "treeHeart", x: nd.cx, y: nd.cy, size: 220 });
                walls.push({ x: rx + 135, y: ry + 135, w: 74, h: 74, kind: "pillar", alpha: 1 });
                walls.push({ x: rx + sz - 209, y: ry + 135, w: 74, h: 74, kind: "pillar", alpha: 1 });
                walls.push({ x: rx + 135, y: ry + sz - 209, w: 74, h: 74, kind: "pillar", alpha: 1 });
                walls.push({ x: rx + sz - 209, y: ry + sz - 209, w: 74, h: 74, kind: "pillar", alpha: 1 });
                encounters.push({ roomIdx: i, x: nd.cx - 180, y: nd.cy - 100, type: "Dungeon Elf" });
                encounters.push({ roomIdx: i, x: nd.cx + 180, y: nd.cy - 100, type: "Dungeon Elf" });
                encounters.push({ roomIdx: i, x: nd.cx, y: nd.cy - 140, type: "Dungeon Elf Boss" });
            }
        }

        return {
            name: "Elf Dungeon",
            seed: seed,
            bossEngaged: false,
            theme: {
                bg: [16, 44, 24],
                floor: [96, 70, 44],
                floorAlt: [84, 60, 36],
                wall: [58, 38, 22],
                wallFront: [42, 26, 14],
                pillar: [74, 52, 30],
                accent: [64, 232, 142]
            },
            spawn: { x: 0, y: 0 },
            bossRoom: bossRoom,
            walkRects: walkRects,
            walls: walls,
            decor: decor,
            pots: pots,
            encounters: encounters,
            waves: null
        };
    }

    // =========================================================
    // 4. MOLTEN DUNGEON — VOLCANIC CALDERA & OBSIDIAN BRIDGES
    // =========================================================
    function buildMoltenDungeon(seed) {
        var T = 56;
        var walkRects = [];
        var walls = [];
        var decor = [];
        var pots = [];
        var encounters = [];

        var p0 = { x: -270, y: -250, w: 540, h: 500 };
        walkRects.push({ x: p0.x, y: p0.y, w: p0.w, h: p0.h, kind: "start", roomIdx: 0, cx: 0, cy: 0 });
        addRoomWithOpenings(walls, p0.x, p0.y, p0.w, p0.h, { top: { center: 0, width: 220 } }, T);

        addCorridor(walkRects, walls, 0, -250, 0, -610, 220, T, "bridge");
        decor.push({ type: "brazier", x: -136, y: -430 });
        decor.push({ type: "brazier", x:  136, y: -430 });

        var p1 = { x: -420, y: -1250, w: 840, h: 640 };
        walkRects.push({ x: p1.x, y: p1.y, w: p1.w, h: p1.h, kind: "room", roomIdx: 1, cx: 0, cy: -930 });
        walls.push({ x: p1.x - T, y: p1.y - T, w: (-230 - 95) - (p1.x - T), h: T, kind: "wall", alpha: 1 });
        walls.push({ x: -230 + 95, y: p1.y - T, w: (230 - 95) - (-230 + 95), h: T, kind: "wall", alpha: 1 });
        walls.push({ x: 230 + 95, y: p1.y - T, w: (p1.x + p1.w + T) - (230 + 95), h: T, kind: "wall", alpha: 1 });
        walls.push({ x: p1.x - T, y: p1.y + p1.h, w: (-110) - (p1.x - T), h: T, kind: "wall", alpha: 1 });
        walls.push({ x: 110, y: p1.y + p1.h, w: (p1.x + p1.w + T) - 110, h: T, kind: "wall", alpha: 1 });
        walls.push({ x: p1.x - T, y: p1.y, w: T, h: p1.h, kind: "wall", alpha: 1 });
        walls.push({ x: p1.x + p1.w, y: p1.y, w: T, h: p1.h, kind: "wall", alpha: 1 });

        walls.push({ x: -200, y: -1000, w: 72, h: 72, kind: "pillar", alpha: 1 });
        walls.push({ x:  128, y: -1000, w: 72, h: 72, kind: "pillar", alpha: 1 });
        decor.push({ type: "lavaVent", x: 0, y: -930, size: 70 });
        pots.push({ id: "mag_1", x: -340, y: -710, r: 20, broken: false, gems: 1800, style: "obsidian" });
        pots.push({ id: "mag_2", x:  340, y: -710, r: 20, broken: false, gems: 1800, style: "obsidian" });
        encounters.push({ roomIdx: 1, x: -210, y: -820, type: "Dungeon Molten Monster" });
        encounters.push({ roomIdx: 1, x:  210, y: -820, type: "Dungeon Molten Monster" });
        encounters.push({ roomIdx: 1, x:    0, y: -1100, type: "Dungeon Molten Monster" });

        addCorridor(walkRects, walls, -230, -1250, -230, -1730, 190, T, "bridge");
        addCorridor(walkRects, walls,  230, -1250,  230, -1730, 190, T, "bridge");
        encounters.push({ roomIdx: 2, x: -230, y: -1490, type: "Dungeon Molten Monster" });
        encounters.push({ roomIdx: 2, x:  230, y: -1490, type: "Dungeon Molten Monster" });

        var p2 = { x: -440, y: -2370, w: 880, h: 640 };
        walkRects.push({ x: p2.x, y: p2.y, w: p2.w, h: p2.h, kind: "room", roomIdx: 3, cx: 0, cy: -2050 });
        walls.push({ x: p2.x - T, y: p2.y - T, w: (-130) - (p2.x - T), h: T, kind: "wall", alpha: 1 });
        walls.push({ x: 130, y: p2.y - T, w: (p2.x + p2.w + T) - 130, h: T, kind: "wall", alpha: 1 });
        walls.push({ x: p2.x - T, y: p2.y + p2.h, w: (-230 - 95) - (p2.x - T), h: T, kind: "wall", alpha: 1 });
        walls.push({ x: -230 + 95, y: p2.y + p2.h, w: (230 - 95) - (-230 + 95), h: T, kind: "wall", alpha: 1 });
        walls.push({ x: 230 + 95, y: p2.y + p2.h, w: (p2.x + p2.w + T) - (230 + 95), h: T, kind: "wall", alpha: 1 });
        walls.push({ x: p2.x - T, y: p2.y, w: T, h: p2.h, kind: "wall", alpha: 1 });
        walls.push({ x: p2.x + p2.w, y: p2.y, w: T, h: p2.h, kind: "wall", alpha: 1 });

        walls.push({ x: -36, y: -2090, w: 72, h: 72, kind: "pillar", alpha: 1 });
        pots.push({ id: "mag_3", x: -350, y: -2280, r: 20, broken: false, gems: 2400, style: "obsidian" });
        pots.push({ id: "mag_4", x:  350, y: -2280, r: 20, broken: false, gems: 2400, style: "obsidian" });
        encounters.push({ roomIdx: 3, x: -220, y: -2050, type: "Dungeon Molten Monster" });
        encounters.push({ roomIdx: 3, x:  220, y: -2050, type: "Dungeon Molten Monster" });
        encounters.push({ roomIdx: 3, x: -120, y: -2200, type: "Dungeon Molten Monster" });
        encounters.push({ roomIdx: 3, x:  120, y: -2200, type: "Dungeon Molten Monster" });

        addCorridor(walkRects, walls, 0, -2370, 0, -2750, 260, T, "bridge");
        decor.push({ type: "brazier", x: -158, y: -2560 });
        decor.push({ type: "brazier", x:  158, y: -2560 });

        var bw = 1060;
        var bh = 980;
        var bx = -bw / 2;
        var by = -2750 - bh;
        var bcx = 0;
        var bcy = by + bh / 2;
        walkRects.push({ x: bx, y: by, w: bw, h: bh, kind: "boss", roomIdx: 4, cx: bcx, cy: bcy });
        addRoomWithOpenings(walls, bx, by, bw, bh, { bottom: { center: 0, width: 260 } }, T);

        walls.push({ x: bx + 135, y: by + 135, w: 82, h: 82, kind: "pillar", alpha: 1 });
        walls.push({ x: bx + bw - 217, y: by + 135, w: 82, h: 82, kind: "pillar", alpha: 1 });
        walls.push({ x: bx + 135, y: by + bh - 217, w: 82, h: 82, kind: "pillar", alpha: 1 });
        walls.push({ x: bx + bw - 217, y: by + bh - 217, w: 82, h: 82, kind: "pillar", alpha: 1 });
        decor.push({ type: "magmaCore", x: bcx, y: bcy, size: 230 });
        decor.push({ type: "brazier", x: bx + 44, y: by + 44 });
        decor.push({ type: "brazier", x: bx + bw - 44, y: by + 44 });
        decor.push({ type: "brazier", x: bx + 44, y: by + bh - 44 });
        decor.push({ type: "brazier", x: bx + bw - 44, y: by + bh - 44 });

        encounters.push({ roomIdx: 4, x: bcx - 200, y: bcy - 120, type: "Dungeon Molten Monster" });
        encounters.push({ roomIdx: 4, x: bcx + 200, y: bcy - 120, type: "Dungeon Molten Monster" });
        encounters.push({ roomIdx: 4, x: bcx, y: bcy - 160, type: "Dungeon Molten Boss" });

        return {
            name: "Molten Dungeon",
            seed: seed,
            bossEngaged: false,
            isLavaWorld: true,
            theme: {
                bg: [224, 72, 16],
                floor: [58, 48, 56],
                floorAlt: [48, 38, 46],
                wall: [34, 28, 38],
                wallFront: [22, 18, 26],
                pillar: [44, 34, 48],
                accent: [255, 110, 25]
            },
            spawn: { x: 0, y: 0 },
            bossRoom: {
                x: bx, y: by, w: bw, h: bh, cx: bcx, cy: bcy,
                door: { x: -130, y: by + bh, w: 260, h: T, kind: "boss_door", alpha: 1 }
            },
            walkRects: walkRects,
            walls: walls,
            decor: decor,
            pots: pots,
            encounters: encounters,
            waves: null
        };
    }

    function buildDungeonLayout(dungeonName, seed) {
        var useSeed = (typeof seed === "number" && Number.isFinite(seed)) ? seed : 1337;
        if (dungeonName === "Desert Dungeon") return buildDesertDungeon(useSeed);
        if (dungeonName === "Snow Dungeon")   return buildSnowDungeon(useSeed);
        if (dungeonName === "Elf Dungeon")    return buildElfDungeon(useSeed);
        if (dungeonName === "Molten Dungeon") return buildMoltenDungeon(useSeed);
        return buildDesertDungeon(useSeed);
    }

    // =========================================================
    // 5. BOSS UNIQUE ATTACK PATTERN GENERATOR (EXPONENTIAL SCALING + STAND STILL LOCK!)
    // =========================================================
    function createBossAttackPattern(boss, targets, patternIdx, nowMs) {
        var enraged = boss.hp < boss.maxHp * 0.5;
        var speedMult = enraged ? 0.85 : 1.0;
        var target = (targets && targets.length > 0) ? targets[Math.floor(Math.random() * targets.length)] : { x: boss.x + 120, y: boss.y };
        var angToTarget = Math.atan2(target.y - boss.y, target.x - boss.x);
        var telegraphs = [];
        var dashPlan = null;
        var volleyPlan = null;

        if (boss.type === "Dungeon Goblin Boss") {
            var pat = patternIdx % 3;
            if (pat === 0) {
                var len = 430;
                var dur = Math.round(860 * speedMult);
                telegraphs.push({
                    shape: "line",
                    x: boss.x, y: boss.y,
                    x2: boss.x + Math.cos(angToTarget) * len,
                    y2: boss.y + Math.sin(angToTarget) * len,
                    width: 64,
                    durationMs: dur,
                    dmg: 1050, kb: 10, style: "sand"
                });
                dashPlan = { delayMs: dur - 60, aX: Math.cos(angToTarget) * 24, aY: Math.sin(angToTarget) * 24 };
            } else if (pat === 1) {
                var dur = Math.round(900 * speedMult);
                telegraphs.push({
                    shape: "circle",
                    x: boss.x, y: boss.y,
                    radius: enraged ? 205 : 175,
                    durationMs: dur,
                    dmg: 1150, kb: 11, style: "sand"
                });
            } else {
                var dur = Math.round(960 * speedMult);
                var baseA = enraged ? angToTarget : (angToTarget + Math.PI / 4);
                for (var k = 0; k < 4; k++) {
                    var a = baseA + k * (Math.PI / 2);
                    telegraphs.push({
                        shape: "line",
                        x: boss.x, y: boss.y,
                        x2: boss.x + Math.cos(a) * 390,
                        y2: boss.y + Math.sin(a) * 390,
                        width: 48,
                        durationMs: dur,
                        dmg: 960, kb: 9, style: "sand"
                    });
                }
            }
        } else if (boss.type === "Dungeon Yeti Boss") {
            var pat = patternIdx % 3;
            if (pat === 0) {
                var dur = Math.round(980 * speedMult);
                var count = enraged ? 7 : 5;
                for (var k = 0; k < count; k++) {
                    var tx = (k === 0) ? target.x : (boss.x + (Math.random() - 0.5) * 740);
                    var ty = (k === 0) ? target.y : (boss.y + (Math.random() - 0.5) * 560);
                    telegraphs.push({
                        shape: "circle",
                        x: Math.round(tx), y: Math.round(ty),
                        radius: 98,
                        durationMs: dur,
                        dmg: 3600, kb: 10, style: "ice"
                    });
                }
            } else if (pat === 1) {
                var dur = Math.round(1020 * speedMult);
                var lanes = enraged ? 3 : 2;
                for (var k = 0; k < lanes; k++) {
                    var a = angToTarget + (k - (lanes - 1) / 2) * 0.42;
                    telegraphs.push({
                        shape: "rect",
                        x: boss.x + Math.cos(a) * 310,
                        y: boss.y + Math.sin(a) * 310,
                        width: 620,
                        height: 98,
                        angle: a,
                        durationMs: dur,
                        dmg: 4000, kb: 11, style: "ice"
                    });
                }
            } else {
                var dur = Math.round(880 * speedMult);
                telegraphs.push({
                    shape: "circle",
                    x: boss.x, y: boss.y,
                    radius: 205,
                    durationMs: dur,
                    dmg: 3500, kb: 12, style: "ice"
                });
                volleyPlan = { delayMs: dur, count: enraged ? 12 : 8, projType: "snowball2", baseAngle: angToTarget };
            }
        } else if (boss.type === "Dungeon Elf Boss") {
            var pat = patternIdx % 3;
            if (pat === 0) {
                var dur = Math.round(980 * speedMult);
                for (var k = 0; k < 3; k++) {
                    var a = angToTarget + (k - 1) * (Math.PI / 3);
                    telegraphs.push({
                        shape: "rect",
                        x: boss.x + (k === 0 ? (target.x - boss.x) * 0.45 : (Math.random() - 0.5) * 180),
                        y: boss.y + (k === 0 ? (target.y - boss.y) * 0.45 : (Math.random() - 0.5) * 180),
                        width: 640,
                        height: 86,
                        angle: a,
                        durationMs: dur,
                        dmg: 9600, kb: 10, style: "root"
                    });
                }
            } else if (pat === 1) {
                var dur = Math.round(900 * speedMult);
                var beams = enraged ? 3 : 2;
                for (var k = 0; k < beams; k++) {
                    var a = angToTarget + (k - (beams - 1) / 2) * 0.28;
                    telegraphs.push({
                        shape: "line",
                        x: boss.x, y: boss.y,
                        x2: boss.x + Math.cos(a) * 620,
                        y2: boss.y + Math.sin(a) * 620,
                        width: 54,
                        durationMs: dur,
                        dmg: 10400, kb: 10, style: "root"
                    });
                }
                volleyPlan = { delayMs: dur, count: enraged ? 10 : 6, projType: "elf arrow", baseAngle: angToTarget };
            } else {
                var dur = Math.round(960 * speedMult);
                telegraphs.push({
                    shape: "circle",
                    x: boss.x, y: boss.y,
                    radius: 215,
                    durationMs: dur,
                    dmg: 10000, kb: 11, style: "root"
                });
                for (var k = 0; k < 4; k++) {
                    var a = angToTarget + k * (Math.PI / 2);
                    telegraphs.push({
                        shape: "circle",
                        x: Math.round(boss.x + Math.cos(a) * 320),
                        y: Math.round(boss.y + Math.sin(a) * 320),
                        radius: 118,
                        durationMs: dur + 220,
                        dmg: 9200, kb: 10, style: "root"
                    });
                }
            }
        } else if (boss.type === "Dungeon Molten Boss") {
            var pat = patternIdx % 3;
            if (pat === 0) {
                var dur = Math.round(920 * speedMult);
                var count = enraged ? 8 : 6;
                for (var k = 0; k < count; k++) {
                    var tx = (k === 0) ? target.x : (boss.x + (Math.random() - 0.5) * 760);
                    var ty = (k === 0) ? target.y : (boss.y + (Math.random() - 0.5) * 700);
                    telegraphs.push({
                        shape: "circle",
                        x: Math.round(tx), y: Math.round(ty),
                        radius: 108,
                        durationMs: dur,
                        dmg: 28000, kb: 11, style: "magma"
                    });
                }
            } else if (pat === 1) {
                var dur = Math.round(1040 * speedMult);
                var baseA = (patternIdx % 2 === 0) ? 0 : (Math.PI / 4);
                for (var k = 0; k < 2; k++) {
                    telegraphs.push({
                        shape: "rect",
                        x: boss.x, y: boss.y,
                        width: 820,
                        height: 112,
                        angle: baseA + k * (Math.PI / 2),
                        durationMs: dur,
                        dmg: 31000, kb: 12, style: "magma"
                    });
                }
            } else {
                var dur = Math.round(920 * speedMult);
                var distLen = 400;
                var endX = boss.x + Math.cos(angToTarget) * distLen;
                var endY = boss.y + Math.sin(angToTarget) * distLen;
                telegraphs.push({
                    shape: "line",
                    x: boss.x, y: boss.y,
                    x2: endX, y2: endY,
                    width: 68,
                    durationMs: dur,
                    dmg: 27000, kb: 10, style: "magma"
                });
                telegraphs.push({
                    shape: "circle",
                    x: Math.round(endX), y: Math.round(endY),
                    radius: 190,
                    durationMs: dur + 120,
                    dmg: 33000, kb: 13, style: "magma"
                });
                dashPlan = { delayMs: dur - 80, aX: Math.cos(angToTarget) * 26, aY: Math.sin(angToTarget) * 26 };
                volleyPlan = { delayMs: dur + 120, count: enraged ? 10 : 6, projType: "fireBall 1", baseAngle: angToTarget };
            }
        }

        var maxTelegraphDurationMs = 0;
        for (var i = 0; i < telegraphs.length; i++) {
            telegraphs[i].bossId = boss.id || "solo_boss";
            telegraphs[i].createdAt = nowMs;
            if ((telegraphs[i].durationMs || 0) > maxTelegraphDurationMs) {
                maxTelegraphDurationMs = telegraphs[i].durationMs;
            }
        }

        // ALL 4 Bosses stand still & play attack windup while telegraphing!
        var lockMs = (maxTelegraphDurationMs || 900) + 250;
        boss.actionLockUntil = nowMs + lockMs;

        return { telegraphs: telegraphs, dashPlan: dashPlan, volleyPlan: volleyPlan, actionLockMs: lockMs };
    }

    exports.buildDungeonLayout = buildDungeonLayout;
    exports.createBossAttackPattern = createBossAttackPattern;

    // =========================================================
    // 6. BROWSER-ONLY DUNGEON RENDERER, POTS, COINS, TRANSPARENT WALLS & BOSS TRIGGER
    // =========================================================
    if (typeof window !== "undefined") {
        var activeDungeon = null;
        var activeTelegraphs = [];
        var dungeonCoinDrops = [];
        var bossEntryBanner = null;
        var activeWaveInfo = { current: 1, total: 1 };
        var soloWaveIndex = 0;
        var soloBossState = { nextAttackAt: 0, patternIdx: 0, pendingDash: null, pendingVolley: null };

        function _dungHasManaShield(p) {
            if (!p) return false;
            if (typeof hasPlayerArtifactPassive === "function") {
                try { if (hasPlayerArtifactPassive(p, "mana_shield")) return true; } catch (e) {}
            }
            if (typeof getPlayerArtifactBonuses === "function") {
                try {
                    var ab = getPlayerArtifactBonuses(p);
                    if (ab && (ab.manaShield || ab.passive === "mana_shield" || (ab.passives && ab.passives.mana_shield))) return true;
                } catch (e) {}
            }
            var pools = [];
            if (Array.isArray(p.artifactSlots)) pools = pools.concat(p.artifactSlots);
            else if (p.artifactSlots && typeof p.artifactSlots === "object") {
                for (var ak in p.artifactSlots) pools.push(p.artifactSlots[ak]);
            }
            if (Array.isArray(p.artifacts)) pools = pools.concat(p.artifacts);
            else if (p.artifacts && typeof p.artifacts === "object") {
                for (var ak2 in p.artifacts) pools.push(p.artifacts[ak2]);
            }
            if (p.equippedArtifact) pools.push(p.equippedArtifact);
            if (p.armorSlots && p.armorSlots.artifact) pools.push(p.armorSlots.artifact);
            for (var i = 0; i < pools.length; i++) {
                var slot = pools[i];
                if (!slot) continue;
                if (typeof slot === "object" && slot.passive === "mana_shield") return true;
                var id = typeof slot === "string" ? slot : slot.id;
                if (!id) continue;
                if (id === "Mana Shield Ring") return true;
                if (typeof ARTIFACT_STATS !== "undefined" && ARTIFACT_STATS && ARTIFACT_STATS[id] && ARTIFACT_STATS[id].passive === "mana_shield") return true;
                if (typeof ARTIFACT_DEFS !== "undefined" && ARTIFACT_DEFS && ARTIFACT_DEFS[id] && ARTIFACT_DEFS[id].passive === "mana_shield") return true;
            }
            return false;
        }

        function triggerBossEntryBanner(dungeonName) {
            var now = Date.now();
            var title = "Charlie, Warlord of the Sands";
            var sub = "BOSS SANCTUM SEALED";
            var accent = [242, 176, 52];
            if (dungeonName === "Snow Dungeon") {
                title = "Timothy, Frost Yeti King";
                sub = "FINAL CAVERN WAVE";
                accent = [105, 220, 255];
            } else if (dungeonName === "Elf Dungeon") {
                title = "Elder Tree Guardian";
                sub = "HEART OF THE TREE";
                accent = [64, 236, 145];
            } else if (dungeonName === "Molten Dungeon") {
                title = "Gabe, Magma Sovereign";
                sub = "THE MAGMA CORE";
                accent = [255, 118, 32];
            }
            bossEntryBanner = {
                title: title,
                sub: sub,
                accent: accent,
                createdAt: now,
                expiresAt: now + 3400
            };
        }

        function drawBossEntryBanner(now) {
            if (!bossEntryBanner || now >= bossEntryBanner.expiresAt) {
                bossEntryBanner = null;
                return;
            }
            var age = now - bossEntryBanner.createdAt;
            var rem = bossEntryBanner.expiresAt - now;
            var alpha = Math.min(1, age / 280) * Math.min(1, rem / 550);
            var bw = Math.min(540, canvas.width - 120);
            var bx = Math.round((canvas.width - bw) / 2);
            var by = 84;
            var ac = bossEntryBanner.accent;

            fill(0, 0, 0, 0.82 * alpha);
            rect(bx - 3, by - 3, bw + 6, 68);
            fill(24, 20, 22, 0.92 * alpha);
            rect(bx, by, bw, 62);
            fill(ac[0], ac[1], ac[2], alpha);
            rect(bx, by, bw, 4);
            rect(bx, by + 58, bw, 4);

            textAlign("center");
            fill(ac[0], ac[1], ac[2], alpha);
            text(bossEntryBanner.sub, canvas.width / 2, by + 21, 12);
            fill(255, 250, 240, alpha);
            text(bossEntryBanner.title, canvas.width / 2, by + 48, 24);
        }

        function spawnDungeonCoins(x, y, totalGems, style) {
            var total = Math.max(10, Math.round(totalGems || 50));
            var luckM = (typeof player !== "undefined" && player && typeof getPlayerRuneBonuses === "function")
                ? (getPlayerRuneBonuses(player).luckGemMult || 1)
                : 1;
            total = Math.round(total * luckM);
            var count = Math.max(4, Math.min(7, Math.ceil(total / 25)));
            var per = Math.floor(total / count);
            var rem = total % count;
            var isGemStyle = (style === "ice" || style === "sap" || style === "obsidian");

            for (var i = 0; i < count; i++) {
                var ang = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.5;
                var spd = 2.6 + Math.random() * 2.8;
                dungeonCoinDrops.push({
                    x: x,
                    y: y,
                    vx: Math.cos(ang) * spd,
                    vy: Math.sin(ang) * spd,
                    z: 10 + Math.random() * 8,
                    vz: 4.5 + Math.random() * 2.2,
                    value: per + (i < rem ? 1 : 0),
                    kind: (isGemStyle && i % 2 === 0) ? "gem" : "gold",
                    age: 0,
                    bounces: 0,
                    squash: 0,
                    magnetSpeed: 0
                });
            }
        }

        function updateAndDrawDungeonCoins() {
            var now = Date.now();
            for (var i = dungeonCoinDrops.length - 1; i >= 0; i--) {
                var c = dungeonCoinDrops[i];
                c.age += 1;
                if (c.squash > 0) c.squash *= 0.82;

                if (c.z > 0 || c.vz !== 0) {
                    c.z += c.vz;
                    c.vz -= 0.34;
                    if (c.z <= 0) {
                        c.z = 0;
                        if (Math.abs(c.vz) > 1.2 && c.bounces < 3) {
                            c.vz = -c.vz * 0.56;
                            c.bounces += 1;
                            c.squash = 0.32;
                        } else {
                            c.vz = 0;
                        }
                    }
                }
                c.x += c.vx;
                c.y += c.vy;
                c.vx *= 0.93;
                c.vy *= 0.93;

                if (c.age >= 24 && typeof player !== "undefined" && player) {
                    var dx = player.x - c.x;
                    var dy = player.y - c.y;
                    var d = Math.hypot(dx, dy);
                    if (d < 440 || c.age >= 56) {
                        c.magnetSpeed = Math.min(18, c.magnetSpeed + 0.65);
                        if (d > 0.001) {
                            c.x += (dx / d) * c.magnetSpeed;
                            c.y += (dy / d) * c.magnetSpeed;
                        }
                        c.z = lerp(c.z, 10, 0.16);
                        if (d < (player.size || 20) + 16) {
                            if (typeof changeGems === "function") changeGems(c.value);
                            if (typeof GameSFX !== "undefined" && typeof GameSFX.playGem === "function") GameSFX.playGem();
                            if (typeof spawnDamageNumber === "function") {
                                spawnDamageNumber(player.x + (Math.random() - 0.5) * 16, player.y - 26, "+" + c.value + "g", "crit");
                            }
                            if (typeof spawnChipBurst === "function") {
                                spawnChipBurst(player.x, player.y, c.kind === "gem" ? [82, 232, 255] : [250, 208, 52], 3, 4);
                            }
                            dungeonCoinDrops.splice(i, 1);
                            continue;
                        }
                    }
                }

                // Draw bouncy physical Gold Coin / Gem pickup!
                var sx = c.x - cam.x;
                var sy = c.y - cam.y;
                if (sx < -40 || sy < -40 || sx > canvas.width + 40 || sy > canvas.height + 40) continue;

                var shScale = Math.max(0.45, 1 - c.z / 65);
                fill(0, 0, 0, 0.26);
                ellipse(sx, sy + 6, 8 * shScale, 3.6 * shScale, 0);

                var bob = c.z <= 0.1 ? Math.sin(now * 0.009 + c.x) * 2.2 : 0;
                var dyDraw = sy - c.z - bob;

                if (c.kind === "gem") {
                    if (typeof drawRotatedBox === "function") {
                        drawRotatedBox(sx, dyDraw, 11 * (1 + c.squash), 11 * (1 - c.squash * 0.5), Math.PI / 4, [72, 224, 245], 1, 2.5, 0);
                        drawRotatedBox(sx, dyDraw, 4.5, 4.5, Math.PI / 4, [230, 252, 255], 0.9, 0, 0);
                    } else {
                        fill(0, 0, 0);
                        ellipse(sx, dyDraw, 8.5, 8.5, 0);
                        fill(72, 224, 245);
                        ellipse(sx, dyDraw, 6, 6, 0);
                    }
                } else {
                    var rx = 7.8 * (1 + c.squash);
                    var ry = 7.8 * (1 - c.squash * 0.5);
                    fill(0, 0, 0);
                    ellipse(sx, dyDraw, rx + 2.5, ry + 2.5, 0);
                    fill(245, 198, 42);
                    ellipse(sx, dyDraw, rx, ry, 0);
                    fill(255, 240, 145);
                    ellipse(sx - 1.5, dyDraw - 1.5, rx * 0.42, ry * 0.42, 0);
                }
            }
        }

        function initClientDungeon(dungeonName, seed, waveCurrent, waveTotal) {
            activeDungeon = buildDungeonLayout(dungeonName, seed || Math.floor(Math.random() * 999999));
            activeDungeon.bossEngaged = (dungeonName === "Snow Dungeon");
            activeDungeon._doorSlammed = false;
            activeTelegraphs = [];
            dungeonCoinDrops = [];
            bossEntryBanner = null;
            activeWaveInfo = {
                current: waveCurrent || 1,
                total: waveTotal || (activeDungeon.waves ? activeDungeon.waves.length : 1)
            };
            soloWaveIndex = 0;
            soloBossState = { nextAttackAt: Date.now() + 1800, patternIdx: 0, pendingDash: null, pendingVolley: null };
            return activeDungeon;
        }

        function setDungeonWaveInfo(current, total) {
            activeWaveInfo = { current: current || 1, total: total || 1 };
        }

        function pushBossTelegraphs(list) {
            if (!Array.isArray(list)) return;
            if (list.length > 0 && typeof GameSFX !== "undefined") GameSFX.playBossWarn();
            var now = Date.now();
            var maxDur = 0;
            for (var i = 0; i < list.length; i++) {
                var tg = Object.assign({}, list[i]);
                tg.localCreatedAt = now;
                tg.detonated = false;
                tg.flashEndAt = 0;
                if ((tg.durationMs || 0) > maxDur) maxDur = tg.durationMs;
                activeTelegraphs.push(tg);
            }
            // Trigger boss windup animation & actionLockUntil so ALL 4 bosses stand still while attacking!
            if (typeof dNpcs !== "undefined" && Array.isArray(dNpcs)) {
                var lockUntil = now + (maxDur || 900) + 250;
                var animFrames = Math.max(48, Math.ceil(((maxDur || 900) + 200) / 16));
                for (var i = 0; i < dNpcs.length; i++) {
                    if ((list[0] && dNpcs[i].id === list[0].bossId) || (dNpcs[i].type && dNpcs[i].type.indexOf("Boss") !== -1)) {
                        dNpcs[i].bossCastAnim = animFrames;
                        dNpcs[i].actionLockUntil = Math.max(dNpcs[i].actionLockUntil || 0, lockUntil);
                    }
                }
            }
        }

        function pointHitTelegraph(px, py, pRad, tg) {
            if (tg.shape === "circle") {
                return Math.hypot(px - tg.x, py - tg.y) <= (tg.radius + pRad * 0.65);
            }
            if (tg.shape === "line") {
                var dx = tg.x2 - tg.x;
                var dy = tg.y2 - tg.y;
                var len2 = dx * dx + dy * dy;
                var t = len2 > 0.001 ? Math.max(0, Math.min(1, ((px - tg.x) * dx + (py - tg.y) * dy) / len2)) : 0;
                var cx = tg.x + dx * t;
                var cy = tg.y + dy * t;
                return Math.hypot(px - cx, py - cy) <= (tg.width / 2 + pRad * 0.6);
            }
            if (tg.shape === "rect") {
                var cosA = Math.cos(-(tg.angle || 0));
                var sinA = Math.sin(-(tg.angle || 0));
                var rx = px - tg.x;
                var ry = py - tg.y;
                var lx = rx * cosA - ry * sinA;
                var ly = rx * sinA + ry * cosA;
                return Math.abs(lx) <= (tg.width / 2 + pRad * 0.6) && Math.abs(ly) <= (tg.height / 2 + pRad * 0.6);
            }
            return false;
        }

        function spawnTelegraphBurst(tg) {
            if (typeof spawnChipBurst !== "function") return;
            var colMap = {
                sand:  [225, 165, 70],
                ice:   [130, 230, 255],
                root:  [68, 220, 120],
                magma: [255, 105, 25]
            };
            var col = colMap[tg.style] || [255, 70, 50];
            if (tg.shape === "circle") {
                spawnChipBurst(tg.x, tg.y, col, 14, 7);
            } else if (tg.shape === "line") {
                for (var s = 0.2; s <= 1.0; s += 0.25) {
                    spawnChipBurst(tg.x + (tg.x2 - tg.x) * s, tg.y + (tg.y2 - tg.y) * s, col, 5, 6);
                }
            } else if (tg.shape === "rect") {
                for (var s = -0.35; s <= 0.35; s += 0.35) {
                    spawnChipBurst(
                        tg.x + Math.cos(tg.angle || 0) * tg.width * s,
                        tg.y + Math.sin(tg.angle || 0) * tg.width * s,
                        col, 6, 7
                    );
                }
            }
        }

        function updateAndDrawTelegraphs() {
            var now = Date.now();
            for (var i = activeTelegraphs.length - 1; i >= 0; i--) {
                var tg = activeTelegraphs[i];
                var elapsed = now - tg.localCreatedAt;
                var prog = Math.max(0, Math.min(1, elapsed / Math.max(1, tg.durationMs)));

                if (!tg.detonated && elapsed >= tg.durationMs) {
                    tg.detonated = true;
                    tg.flashEndAt = now + 220;
                    spawnTelegraphBurst(tg);
                    if (typeof GameSFX !== "undefined") GameSFX.playBossBoom();
                    if (typeof addScreenShake === "function") addScreenShake(7.5, 200);

                    if (typeof player !== "undefined" && player && (!player.invulnFrames || player.invulnFrames <= 0)) {
                        if (pointHitTelegraph(player.x, player.y, player.size || 20, tg)) {
                            var sb = typeof getPlayerSkillBonuses === "function" ? getPlayerSkillBonuses(player) : null;
                            var rb = typeof getPlayerRuneBonuses === "function" ? getPlayerRuneBonuses(player) : null;
                            var bf = typeof getPlayerBuffBonuses === "function" ? getPlayerBuffBonuses(player) : null;
                            var hasRageBuff = Boolean(player.activeBuffs && player.activeBuffs.rage && player.activeBuffs.rage.expiresAt > now);
                            var rageActive = Boolean(player.rageUntil && player.rageUntil > now);
                            var rageDr = (!hasRageBuff && rageActive) ? ((sb && typeof sb.rageDrBonus === "number") ? sb.rageDrBonus : 0.60) : 0;
                            var totalDr = Math.min(0.85, (sb ? (sb.dmgReduction || 0) : 0) + (rb ? (rb.dmgReduction || 0) : 0) + (bf ? (bf.dmgReduction || 0) : 0) + rageDr);
                            var dr = 1 - totalDr;
                            var kbScale = (sb ? (sb.kbTakenMult || 1) : 1) * 0.65;
                            var afterArmor = Math.max(tg.dmg * 0.14, tg.dmg - (player.armorPoint || 0));
                            var bossDealt = Math.max(2, Math.round(afterArmor * dr));

                            // Mana Shield Ring artifact drains from player.mana BEFORE player.hp!
                            if (_dungHasManaShield(player) && (player.mana || 0) > 0) {
                                var manaAbs = Math.min(player.mana, bossDealt);
                                player.mana = Math.max(0, player.mana - manaAbs);
                                var hpRem = bossDealt - manaAbs;
                                if (manaAbs > 0 && typeof spawnDamageNumber === "function") {
                                    spawnDamageNumber(player.x, player.y - 34, "-" + Math.round(manaAbs) + " MP", "lightning");
                                }
                                if (hpRem > 0) {
                                    player.hp -= hpRem;
                                    if (typeof spawnDamageNumber === "function") spawnDamageNumber(player.x, player.y - 24, Math.round(hpRem), "player_hit");
                                }
                            } else {
                                player.hp -= bossDealt;
                                if (typeof spawnDamageNumber === "function") spawnDamageNumber(player.x, player.y - 24, bossDealt, "player_hit");
                            }

                            var pushAng = Math.atan2(player.y - tg.y, player.x - tg.x);
                            player.aX = constrain(Math.cos(pushAng) * (tg.kb || 11) * kbScale, -28, 28);
                            player.aY = constrain(Math.sin(pushAng) * (tg.kb || 11) * kbScale, -28, 28);
                        }
                    }
                }

                if (tg.detonated && now >= tg.flashEndAt) {
                    activeTelegraphs.splice(i, 1);
                    continue;
                }

                var isFlashing = tg.detonated;
                var flashFade = isFlashing ? Math.max(0, (tg.flashEndAt - now) / 220) : 1;
                var borderAlpha = isFlashing ? flashFade : (prog > 0.85 ? 1.0 : 0.9);
                var fillAlpha = isFlashing ? (0.55 * flashFade) : 0.16;
                var innerAlpha = isFlashing ? (0.4 * flashFade) : (0.28 + prog * 0.22);

                if (tg.shape === "circle") {
                    var sx = tg.x - cam.x;
                    var sy = tg.y - cam.y;
                    fill(isFlashing ? 255 : 235, isFlashing ? 110 : 30, isFlashing ? 80 : 30, fillAlpha);
                    ellipse(sx, sy, tg.radius, tg.radius, 0);
                    if (!isFlashing) {
                        fill(255, 45, 35, innerAlpha);
                        ellipse(sx, sy, tg.radius * prog, tg.radius * prog, 0);
                    }
                    strokeWeight(3);
                    stroke(255, prog > 0.85 ? 180 : 45, prog > 0.85 ? 140 : 45, borderAlpha);
                    eEllipse(sx, sy, tg.radius, tg.radius, 0);
                } else if (tg.shape === "line") {
                    var dx = tg.x2 - tg.x;
                    var dy = tg.y2 - tg.y;
                    var len = Math.hypot(dx, dy);
                    var ang = Math.atan2(dy, dx);
                    var mx = (tg.x + tg.x2) / 2 - cam.x;
                    var my = (tg.y + tg.y2) / 2 - cam.y;
                    ctx.save();
                    ctx.translate(mx, my);
                    ctx.rotate(ang);
                    fill(isFlashing ? 255 : 235, isFlashing ? 110 : 30, isFlashing ? 80 : 30, fillAlpha);
                    ctx.fillRect(-len / 2, -tg.width / 2, len, tg.width);
                    if (!isFlashing) {
                        fill(255, 45, 35, innerAlpha);
                        var ih = tg.width * prog;
                        ctx.fillRect(-len / 2, -ih / 2, len, ih);
                    }
                    strokeWeight(3);
                    stroke(255, prog > 0.85 ? 180 : 45, prog > 0.85 ? 140 : 45, borderAlpha);
                    ctx.strokeRect(-len / 2, -tg.width / 2, len, tg.width);
                    ctx.restore();
                } else if (tg.shape === "rect") {
                    var sx = tg.x - cam.x;
                    var sy = tg.y - cam.y;
                    ctx.save();
                    ctx.translate(sx, sy);
                    ctx.rotate(tg.angle || 0);
                    fill(isFlashing ? 255 : 235, isFlashing ? 110 : 30, isFlashing ? 80 : 30, fillAlpha);
                    ctx.fillRect(-tg.width / 2, -tg.height / 2, tg.width, tg.height);
                    if (!isFlashing) {
                        fill(255, 45, 35, innerAlpha);
                        var iw = tg.width * prog;
                        var ih = tg.height * prog;
                        ctx.fillRect(-iw / 2, -ih / 2, iw, ih);
                    }
                    strokeWeight(3);
                    stroke(255, prog > 0.85 ? 180 : 45, prog > 0.85 ? 140 : 45, borderAlpha);
                    ctx.strokeRect(-tg.width / 2, -tg.height / 2, tg.width, tg.height);
                    ctx.restore();
                }
            }
        }

        function drawDungeonDecorItem(d, theme, now) {
            var sx = d.x - cam.x;
            var sy = d.y - cam.y;
            if (sx < -350 || sy < -350 || sx > canvas.width + 350 || sy > canvas.height + 350) return;

            if (d.type === "torch" || d.type === "brazier") {
                var flick = Math.sin(now * 0.015 + d.x) * 2.5;
                fill(255, 140, 30, 0.14);
                ellipse(sx, sy, 48 + flick, 48 + flick, 0);
                fill(0, 0, 0);
                rect(sx - 11, sy - 11, 22, 22);
                fill(72, 62, 58);
                rect(sx - 8, sy - 8, 16, 16);
                fill(255, 130, 20);
                rect(sx - 6, sy - 6 + flick * 0.25, 12, 12);
                fill(255, 225, 80);
                rect(sx - 3, sy - 3, 6, 6);
            } else if (d.type === "crystal") {
                var c = d.color || [110, 220, 255];
                fill(c[0], c[1], c[2], 0.16);
                ellipse(sx, sy, d.size * 1.9, d.size * 1.9, 0);
                if (typeof drawRotatedBox === "function") {
                    drawRotatedBox(sx, sy, d.size, d.size, 0.45, c, 1, 3, 0);
                    drawRotatedBox(sx + 8, sy - 6, d.size * 0.58, d.size * 0.58, -0.35, [200, 245, 255], 1, 2.5, 0);
                }
            } else if (d.type === "lantern") {
                var c = d.color || [72, 235, 145];
                var glow = Math.sin(now * 0.005 + d.x) * 4;
                fill(c[0], c[1], c[2], 0.14);
                ellipse(sx, sy, 52 + glow, 52 + glow, 0);
                fill(0, 0, 0);
                rect(sx - 9, sy - 9, 18, 18);
                fill(c[0], c[1], c[2]);
                rect(sx - 6, sy - 6, 12, 12);
            } else if (d.type === "bossRug") {
                var s = d.size;
                fill(0, 0, 0, 0.25);
                rect(sx - s / 2 - 4, sy - s / 2 - 4, s + 8, s + 8);
                fill(d.color[0], d.color[1], d.color[2], 0.65);
                rect(sx - s / 2, sy - s / 2, s, s);
                fill(235, 185, 70, 0.5);
                rect(sx - s / 2 + 12, sy - s / 2 + 12, s - 24, s - 24);
                fill(d.color[0], d.color[1], d.color[2], 0.75);
                rect(sx - s / 2 + 22, sy - s / 2 + 22, s - 44, s - 44);
            } else if (d.type === "iceLake") {
                fill(130, 192, 228, 0.45);
                ellipse(sx, sy, d.size, d.size * 0.72, 0);
                strokeWeight(3);
                stroke(220, 245, 255, 0.6);
                line(sx - 120, sy - 30, sx + 40, sy + 20);
                line(sx + 40, sy + 20, sx + 110, sy - 45);
                line(sx - 40, sy + 60, sx + 60, sy - 10);
            } else if (d.type === "treeHeart") {
                var pulse = 1 + Math.sin(now * 0.004) * 0.08;
                fill(52, 225, 138, 0.16);
                ellipse(sx, sy, d.size * pulse, d.size * pulse, 0);
                fill(52, 225, 138, 0.28);
                ellipse(sx, sy, d.size * 0.55 * pulse, d.size * 0.55 * pulse, 0);
                if (typeof drawRotatedBox === "function") {
                    drawRotatedBox(sx, sy, 58 * pulse, 58 * pulse, Math.PI / 4, [52, 225, 138], 0.85, 3, 0);
                    drawRotatedBox(sx, sy, 30 * pulse, 30 * pulse, Math.PI / 4, [185, 255, 220], 0.9, 2, 0);
                }
            } else if (d.type === "treeGlade" || d.type === "treeSign") {
                fill(44, 155, 86, 0.25);
                ellipse(sx, sy, d.size, d.size, 0);
            } else if (d.type === "magmaCore" || d.type === "lavaVent") {
                var p = 1 + Math.sin(now * 0.006 + d.x) * 0.08;
                fill(255, 90, 20, 0.24);
                ellipse(sx, sy, d.size * p, d.size * p, 0);
                fill(255, 155, 35, 0.42);
                ellipse(sx, sy, d.size * 0.5 * p, d.size * 0.5 * p, 0);
            }
        }

        function updateAndDrawDungeonPots() {
            if (!activeDungeon || !activeDungeon.pots) return;
            var uiBlocked = (typeof inventoryOpen !== "undefined" && inventoryOpen) || (typeof skillTreeOpen !== "undefined" && skillTreeOpen);
            var swinging = !uiBlocked && typeof player !== "undefined" && player && (player.swingVel >= 1.4 || (typeof clicked !== "undefined" && clicked));

            for (var i = 0; i < activeDungeon.pots.length; i++) {
                var pot = activeDungeon.pots[i];
                if (pot.broken) continue;

                var hit = false;
                // Break pot on player sword/tool swing!
                if (swinging && dist(player.x, player.y, pot.x, pot.y) < 115) {
                    var pts = [35, 60, 85];
                    for (var k = 0; k < pts.length; k++) {
                        if (dist(pot.x, pot.y, player.x + cos(player.r) * pts[k], player.y + sin(player.r) * pts[k]) < pot.r + 22) {
                            hit = true;
                            break;
                        }
                    }
                }
                // Also allow player projectiles (arrows / wand pellets / spells) to smash pots!
                if (!hit && typeof projectiles !== "undefined" && Array.isArray(projectiles)) {
                    for (var pi = 0; pi < projectiles.length; pi++) {
                        var pr = projectiles[pi];
                        if (pr && pr.team === "ally" && pr.life > 0 && dist(pr.x, pr.y, pot.x, pot.y) < pot.r + (pr.size || 8)) {
                            hit = true;
                            pr.life -= pr.decayRate || 100;
                            break;
                        }
                    }
                }

                if (hit) {
                    pot.broken = true;
                    spawnDungeonCoins(pot.x, pot.y, pot.gems || 80, pot.style);
                    if (typeof GameSFX !== "undefined" && typeof GameSFX.playGem === "function") GameSFX.playGem();
                    var chipCol = pot.style === "ice" ? [150, 230, 255] : (pot.style === "sap" ? [80, 235, 145] : (pot.style === "obsidian" ? [255, 115, 30] : [186, 112, 62]));
                    if (typeof spawnChipBurst === "function") spawnChipBurst(pot.x, pot.y, chipCol, 9, 5.5);
                    continue;
                }

                var sx = pot.x - cam.x;
                var sy = pot.y - cam.y;
                if (sx < -40 || sy < -40 || sx > canvas.width + 40 || sy > canvas.height + 40) continue;

                fill(0, 0, 0, 0.22);
                ellipse(sx, sy + 10, pot.r * 0.9, pot.r * 0.4, 0);
                var pCol = pot.style === "ice" ? [130, 215, 248] : (pot.style === "sap" ? [72, 205, 128] : (pot.style === "obsidian" ? [72, 52, 76] : [178, 102, 54]));
                fill(0, 0, 0);
                rect(sx - pot.r * 0.72 - 3, sy - pot.r * 0.72 - 3, pot.r * 1.44 + 6, pot.r * 1.44 + 6);
                fill(pCol[0], pCol[1], pCol[2]);
                rect(sx - pot.r * 0.72, sy - pot.r * 0.72, pot.r * 1.44, pot.r * 1.44);
                fill(0, 0, 0);
                rect(sx - pot.r * 0.42 - 2, sy - pot.r * 0.98 - 2, pot.r * 0.84 + 4, 8);
                fill(Math.min(255, pCol[0] + 25), Math.min(255, pCol[1] + 25), Math.min(255, pCol[2] + 25));
                rect(sx - pot.r * 0.42, sy - pot.r * 0.98, pot.r * 0.84, 4);
            }
        }

        function isEntityBehindDungeonWall(w, ent) {
            if (!ent) return false;
            var r = ent.size || 20;
            return (
                ent.x + r > w.x - 10 &&
                ent.x - r < w.x + w.w + 10 &&
                ent.y < w.y + w.h + 6 &&
                ent.y > w.y - Math.max(48, r * 2.2)
            );
        }

        function drawDungeonWallShape(w, th, alpha) {
            var sx = w.x - cam.x;
            var sy = w.y - cam.y;
            if (sx > canvas.width + 60 || sy > canvas.height + 60 || sx + w.w < -60 || sy + w.h < -60) return;

            var a = alpha !== undefined ? alpha : 1;
            fill(0, 0, 0, a);
            rect(sx - 3, sy - 3, w.w + 6, w.h + 6);

            if (w.kind === "boss_door") {
                // Reinforced portcullis / sealed sandstone boss gate!
                fill(74, 52, 34, a);
                rect(sx, sy, w.w, w.h);
                fill(52, 34, 22, a);
                var lip = Math.min(16, Math.floor(w.h * 0.28));
                rect(sx, sy + w.h - lip, w.w, lip);
                // Iron gate bars across the doorway
                fill(165, 140, 88, a);
                if (w.w >= w.h) {
                    for (var bx = 18; bx < w.w - 14; bx += 32) {
                        rect(sx + bx, sy + 6, 8, w.h - 12);
                    }
                } else {
                    for (var by = 18; by < w.h - 14; by += 32) {
                        rect(sx + 6, sy + by, w.w - 12, 8);
                    }
                }
                return;
            }

            var col = w.kind === "pillar" ? th.pillar : th.wall;
            fill(col[0], col[1], col[2], a);
            rect(sx, sy, w.w, w.h);
            var lipH = Math.min(18, Math.floor(w.h * 0.28));
            fill(th.wallFront[0], th.wallFront[1], th.wallFront[2], a);
            rect(sx, sy + w.h - lipH, w.w, lipH);
        }

        function checkBossRoomEntryTrigger(d, now) {
            if (!d || d.bossEngaged !== false || !d.bossRoom || typeof player === "undefined" || !player) return;
            var br = d.bossRoom;
            var inset = 44;
            if (
                player.x > br.x + inset &&
                player.x < br.x + br.w - inset &&
                player.y > br.y + inset &&
                player.y < br.y + br.h - inset
            ) {
                d.bossEngaged = true;
                // Slam the boss room door shut behind the player!
                if (br.door && !d._doorSlammed) {
                    var doorWall = Object.assign({ alpha: 1 }, br.door);
                    d.walls.push(doorWall);
                    d._doorSlammed = true;
                    if (typeof spawnChipBurst === "function") {
                        spawnChipBurst(doorWall.x + doorWall.w / 2, doorWall.y + doorWall.h / 2, [215, 165, 86], 18, 7);
                    }
                }
                if (typeof GameSFX !== "undefined" && typeof GameSFX.playBossBoom === "function") GameSFX.playBossBoom();
                if (typeof addScreenShake === "function") addScreenShake(7.5, 240);
                triggerBossEntryBanner(d.name);
                soloBossState.nextAttackAt = now + 1500;
            }
        }

        function updateSoloDungeonSystems() {
            if (!activeDungeon) return;
            var online = window.mp && window.mp.isOnline();
            if (online) return;

            var now = Date.now();

            // 1. Snow Dungeon Wave Progression in Solo mode (ignore allied slimes!)
            if (activeDungeon.waves) {
                var remEnemies = 0;
                for (var ri = 0; ri < dNpcs.length; ri++) {
                    if (dNpcs[ri] && dNpcs[ri].team === "enemy") remEnemies++;
                }
                if (remEnemies === 0) {
                    var nextW = soloWaveIndex + 1;
                    if (nextW < activeDungeon.waves.length) {
                        soloWaveIndex = nextW;
                        activeWaveInfo = { current: nextW + 1, total: activeDungeon.waves.length };
                        var waveSpecs = activeDungeon.waves[nextW];
                        for (var i = 0; i < waveSpecs.length; i++) {
                            var sp = new npc(waveSpecs[i].x, waveSpecs[i].y, waveSpecs[i].type, "enemy");
                            sp.spawnX = waveSpecs[i].x;
                            sp.spawnY = waveSpecs[i].y;
                            sp.flankSide = (i % 2 === 0) ? -1 : 1;
                            dNpcs.push(sp);
                        }
                        if (nextW === activeDungeon.waves.length - 1) {
                            triggerBossEntryBanner("Snow Dungeon");
                        } else if (typeof popUp === "function" && typeof popUps !== "undefined") {
                            popUps.push(new popUp("Wave " + (nextW + 1) + " / " + activeDungeon.waves.length, canvas.width / 2, canvas.height / 3, 28, 140));
                        }
                    }
                }
            }

            // 2. Solo Boss Telegraph Attack Scheduler (waits until bossEngaged!)
            if (activeDungeon.bossEngaged === false) return;

            var boss = null;
            for (var i = 0; i < dNpcs.length; i++) {
                if (dNpcs[i] && dNpcs[i].type && dNpcs[i].type.indexOf("Boss") !== -1) {
                    boss = dNpcs[i];
                    break;
                }
            }
            if (!boss) return;

            if (soloBossState.pendingDash && now >= soloBossState.pendingDash.at) {
                boss.aX = soloBossState.pendingDash.aX;
                boss.aY = soloBossState.pendingDash.aY;
                soloBossState.pendingDash = null;
            }
            if (soloBossState.pendingVolley && now >= soloBossState.pendingVolley.at) {
                var vp = soloBossState.pendingVolley;
                for (var k = 0; k < vp.count; k++) {
                    var a = vp.baseAngle + (k / vp.count) * Math.PI * 2;
                    projectiles.push(new projectile(boss.x, boss.y, a, vp.projType, "enemy"));
                }
                soloBossState.pendingVolley = null;
            }

            if (dist(boss.x, boss.y, player.x, player.y) < 1100 && now >= soloBossState.nextAttackAt) {
                var plan = createBossAttackPattern(boss, [player], soloBossState.patternIdx++, now);
                pushBossTelegraphs(plan.telegraphs);
                if (plan.dashPlan) {
                    soloBossState.pendingDash = { at: now + plan.dashPlan.delayMs, aX: plan.dashPlan.aX, aY: plan.dashPlan.aY };
                }
                if (plan.volleyPlan) {
                    soloBossState.pendingVolley = {
                        at: now + plan.volleyPlan.delayMs,
                        count: plan.volleyPlan.count,
                        projType: plan.volleyPlan.projType,
                        baseAngle: plan.volleyPlan.baseAngle
                    };
                }
                var cd = boss.hp < boss.maxHp * 0.5 ? 2350 : 2950;
                soloBossState.nextAttackAt = now + cd;
            }
        }

        function drawActiveDungeonScene(dungeonName) {
            if (!activeDungeon || activeDungeon.name !== dungeonName) {
                initClientDungeon(dungeonName, 1337);
            }
            var d = activeDungeon;
            var th = d.theme;
            var now = Date.now();

            // Check Boss Room Entry Trigger (slams boss door + reveals Charlie & banner!)
            checkBossRoomEntryTrigger(d, now);

            // 1. Background
            fill(th.bg[0], th.bg[1], th.bg[2]);
            rect(0, 0, canvas.width, canvas.height);

            if (d.isLavaWorld) {
                var cell = 110;
                var startX = Math.floor(cam.x / cell) * cell;
                var startY = Math.floor(cam.y / cell) * cell;
                for (var gx = startX; gx < cam.x + canvas.width + cell; gx += cell) {
                    for (var gy = startY; gy < cam.y + canvas.height + cell; gy += cell) {
                        var h = Math.sin(gx * 0.013 + gy * 0.017 + now * 0.0018);
                        if (h > 0.2) {
                            fill(255, 140, 28, (h - 0.2) * 0.55);
                            rect(gx - cam.x + 12, gy - cam.y + 12, cell - 24, cell - 24);
                        } else if (h < -0.35) {
                            fill(165, 36, 10, 0.45);
                            rect(gx - cam.x + 18, gy - cam.y + 18, cell - 36, cell - 36);
                        }
                    }
                }
            }

            // 2. Walkable Rooms, Corridors & Obsidian Bridges
            for (var i = 0; i < d.walkRects.length; i++) {
                var wr = d.walkRects[i];
                var sx = wr.x - cam.x;
                var sy = wr.y - cam.y;
                if (sx > canvas.width + 80 || sy > canvas.height + 80 || sx + wr.w < -80 || sy + wr.h < -80) continue;

                if (d.isLavaWorld) {
                    fill(255, 135, 30, 0.7);
                    rect(sx - 6, sy - 6, wr.w + 12, wr.h + 12);
                }
                fill(0, 0, 0);
                rect(sx - 3, sy - 3, wr.w + 6, wr.h + 6);
                fill(th.floor[0], th.floor[1], th.floor[2]);
                rect(sx, sy, wr.w, wr.h);

                fill(th.floorAlt[0], th.floorAlt[1], th.floorAlt[2], 0.5);
                var tile = 120;
                for (var tx = 20; tx < wr.w - 40; tx += tile) {
                    for (var ty = 20; ty < wr.h - 40; ty += tile) {
                        if (((Math.floor(tx / tile) + Math.floor(ty / tile)) % 2) === 0) {
                            rect(sx + tx, sy + ty, 84, 84);
                        }
                    }
                }
            }

            // 3. Floor Decor
            for (var i = 0; i < d.decor.length; i++) {
                drawDungeonDecorItem(d.decor[i], th, now);
            }

            // 4. Red Boss Attack Telegraphs
            updateAndDrawTelegraphs();

            // 5. Walls & Pillars Collision + Behind-Wall Transparency Split (exact 0.36 alpha across ALL 4 dungeons!)
            var foregroundWalls = [];
            for (var i = 0; i < d.walls.length; i++) {
                var w = d.walls[i];
                if (typeof collideCircleRect === "function") {
                    collideCircleRect(w.x, w.y, w.w, w.h, player);
                    for (var j = 0; j < dNpcs.length; j++) {
                        collideCircleRect(w.x, w.y, w.w, w.h, dNpcs[j]);
                    }
                }
                var behind = isEntityBehindDungeonWall(w, player);
                if (!behind && Array.isArray(dNpcs)) {
                    for (var ej = 0; ej < dNpcs.length; ej++) {
                        if (dNpcs[ej] && dNpcs[ej].hp > 0 && isEntityBehindDungeonWall(w, dNpcs[ej])) {
                            behind = true;
                            break;
                        }
                    }
                }
                w.alpha = lerp(w.alpha !== undefined ? w.alpha : 1, behind ? 0.36 : 1, 0.18);
                if (behind || w.alpha < 0.96) {
                    foregroundWalls.push(w);
                } else {
                    drawDungeonWallShape(w, th, 1);
                }
            }

            // 6. Breakable Dungeon Pots
            updateAndDrawDungeonPots();

            // 7. Solo Wave & Boss Telegraph Updates
            updateSoloDungeonSystems();

            // 8. Run Entities, Projectiles, Remote Players & Local Player
            runDungeon();

            // 8b. Semi-Transparent Foreground Walls (0.36 alpha when player or enemy stands behind!)
            for (var fi = 0; fi < foregroundWalls.length; fi++) {
                drawDungeonWallShape(foregroundWalls[fi], th, foregroundWalls[fi].alpha);
            }

            // 9. Bouncy Gold/Gem Coins, Physical Boss Loot Drops & Chip Particles!
            updateAndDrawDungeonCoins();
            if (typeof updateAndDrawDungeonDrops === "function") {
                updateAndDrawDungeonDrops();
            }
            if (typeof chipParticles !== "undefined") {
                for (var i = chipParticles.length - 1; i >= 0; i--) {
                    chipParticles[i].update();
                    chipParticles[i].draw();
                    if (chipParticles[i].life <= 0) chipParticles.splice(i, 1);
                }
            }

            // 10. Boss Entry Banner & Snow Cavern Wave Counter
            drawBossEntryBanner(now);
            if (d.waves && activeWaveInfo.current < activeWaveInfo.total) {
                fill(0, 0, 0, 0.55);
                rect(canvas.width / 2 - 86, 12, 172, 32);
                fill(200, 240, 255);
                textAlign("center");
                text("Wave " + activeWaveInfo.current + " / " + activeWaveInfo.total, canvas.width / 2, 34, 18);
            }
        }

        exports.initClientDungeon = initClientDungeon;
        exports.setDungeonWaveInfo = setDungeonWaveInfo;
        exports.pushBossTelegraphs = pushBossTelegraphs;
        exports.drawActiveDungeonScene = drawActiveDungeonScene;
        exports.getActiveDungeon = function() { return activeDungeon; };
        exports.getActiveTelegraphs = function() { return activeTelegraphs; };
        exports.hasMoreSoloWaves = function() {
            return Boolean(activeDungeon && activeDungeon.waves && (soloWaveIndex + 1) < activeDungeon.waves.length);
        };
    }
})(typeof module !== "undefined" && module.exports ? module.exports : window);
