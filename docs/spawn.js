// =========================================================
// SOLO OVERWORLD SPAWNER (SEPARATED BIOMES, COORDINATED PACKS
// & 25-SECOND RESPAWN COOLDOWN SO PLAYERS AREN'T BUMRUSHED)
// =========================================================

var groupRespawnAt = {};
var _groupInitialized = {};
var _ambientRespawnAt = {};

function _isInVillageSafeZone(x, y) {
    return x > -460 && x < 980 && y > -860 && y < 860;
}

function _countLiveEnemyType(typeName) {
    var count = 0;
    if (typeof npcs === "undefined" || !Array.isArray(npcs)) return 0;
    for (var i = 0; i < npcs.length; i++) {
        var n = npcs[i];
        if (n && n.team === "enemy" && n.hp > 0 && n.type === typeName) {
            count += 1;
        }
    }
    return count;
}

function _pickSeparatedSpawnPos(minX, maxX, minY, maxY, minPlayerDist, minMobDist, matchType) {
    var hasP = typeof player !== "undefined" && player;
    var pDist = minPlayerDist || 460;
    var mDist = minMobDist || 170;

    for (var attempt = 0; attempt < 14; attempt++) {
        var cx = random(minX, maxX);
        var cy = random(minY, maxY);
        if (_isInVillageSafeZone(cx, cy)) continue;
        if (hasP && dist(cx, cy, player.x, player.y) < pDist) continue;

        var tooClose = false;
        if (typeof npcs !== "undefined" && Array.isArray(npcs)) {
            for (var i = 0; i < npcs.length; i++) {
                var n = npcs[i];
                if (!n || n.hp <= 0) continue;
                if (matchType && n.type !== matchType) continue;
                if (dist(cx, cy, n.x, n.y) < mDist) {
                    tooClose = true;
                    break;
                }
            }
        }
        if (!tooClose) return { x: cx, y: cy };
    }
    return null;
}

function _spawnAmbientIfReady(key, now, cooldownMs, currentCount, cap, spawnFn) {
    if (currentCount >= cap) {
        _ambientRespawnAt[key] = 0;
        return;
    }
    if (_ambientRespawnAt[key] && now < _ambientRespawnAt[key]) {
        return;
    }
    var spawned = spawnFn();
    if (spawned) {
        _ambientRespawnAt[key] = now + cooldownMs;
    }
}

function spawn() {
    var now = Date.now();
    var hasP = typeof player !== "undefined" && player;

    if (frameCount % 20 === 0) {
        // 1. PLAINS — Slimes well-separated strictly west of Starter Village
        var liveSlimes1 = _countLiveEnemyType("Slime Lv. 1");
        if (liveSlimes1 < 8) {
            var sp1 = _pickSeparatedSpawnPos(-2250, -680, -720, 720, 420, 195, "Slime Lv. 1");
            if (sp1) npcs.push(new npc(sp1.x, sp1.y, "Slime Lv. 1", "enemy"));
        }

        var liveSlimes2 = _countLiveEnemyType("Slime Lv. 2");
        if (liveSlimes2 < 4) {
            var sp2 = _pickSeparatedSpawnPos(-3750, -2350, -900, 900, 440, 220, "Slime Lv. 2");
            if (sp2) npcs.push(new npc(sp2.x, sp2.y, "Slime Lv. 2", "enemy"));
        }

        // 2. DESERT — Coordinated Goblin warbands strictly inside Desert + Orcs & Golems
        var liveGobs = _countLiveEnemyType("Goblin");
        _spawnAmbientIfReady("desert_warband", now, 12000, liveGobs, 6, function() {
            var gp = _pickSeparatedSpawnPos(-7900, -5200, -1250, 1250, 520, 320, "Goblin");
            if (!gp) return false;
            var squadTypes = ["Goblin", "Goblin", "Goblin Archer"];
            for (var si = 0; si < squadTypes.length; si++) {
                var ang = (si / squadTypes.length) * Math.PI * 2 + random(-0.25, 0.25);
                var m = new npc(gp.x + cos(ang) * 75, gp.y + sin(ang) * 75, squadTypes[si], "enemy");
                m.flankSide = (si % 2 === 0) ? -1 : 1;
                npcs.push(m);
            }
            return true;
        });

        if (_countLiveEnemyType("Rock Person Lv. 1") < 3) {
            var rp = _pickSeparatedSpawnPos(-15800, -10600, -1500, 1500, 520, 280, "Rock Person Lv. 1");
            if (rp) npcs.push(new npc(rp.x, rp.y, "Rock Person Lv. 1", "enemy"));
        }

        if (_countLiveEnemyType("Orc") < 5) {
            var op = _pickSeparatedSpawnPos(-10800, -7600, -900, 900, 500, 240, "Orc");
            if (op) npcs.push(new npc(op.x, op.y, "Orc", "enemy"));
        }

        // 3. SNOW — Ghosts, Yetis, Snowmen
        if (_countLiveEnemyType("ghost") < 5) {
            var ghp = _pickSeparatedSpawnPos(3400, 9600, -1500, 1500, 500, 240, "ghost");
            if (ghp) npcs.push(new npc(ghp.x, ghp.y, "ghost", "enemy"));
        }
        if (_countLiveEnemyType("Yeti") < 5) {
            var yp = _pickSeparatedSpawnPos(4000, 15400, -1500, 1500, 520, 260, "Yeti");
            if (yp) npcs.push(new npc(yp.x, yp.y, "Yeti", "enemy"));
        }
        if (_countLiveEnemyType("Snowman") < 6) {
            var smp = _pickSeparatedSpawnPos(3600, 15400, -1500, 1500, 500, 250, "Snowman");
            if (smp) npcs.push(new npc(smp.x, smp.y, "Snowman", "enemy"));
        }

        // 4. ELF FOREST — Forest Beetles, Treants, Forest Druids + Elves!
        var liveBeetles = _countLiveEnemyType("Forest Beetle");
        if (liveBeetles < 6) {
            var bp = _pickSeparatedSpawnPos(-3000, 3200, -13800, -9600, 500, 260, "Forest Beetle");
            if (bp) {
                var b1 = new npc(bp.x - 45, bp.y, "Forest Beetle", "enemy");
                var b2 = new npc(bp.x + 45, bp.y + 20, "Forest Beetle", "enemy");
                b1.flankSide = -1;
                b2.flankSide = 1;
                npcs.push(b1);
                npcs.push(b2);
            }
        }
        if (_countLiveEnemyType("Treant") < 4) {
            var tp = _pickSeparatedSpawnPos(-3000, 3200, -16800, -11000, 540, 340, "Treant");
            if (tp) npcs.push(new npc(tp.x, tp.y, "Treant", "enemy"));
        }
        if (_countLiveEnemyType("Forest Druid") < 4) {
            var dp = _pickSeparatedSpawnPos(-2600, 2800, -16200, -10600, 520, 300, "Forest Druid");
            if (dp) npcs.push(new npc(dp.x, dp.y, "Forest Druid", "enemy"));
        }
        if (_countLiveEnemyType("Elf") < 5) {
            var ep = _pickSeparatedSpawnPos(-2400, 2400, -12400, -9800, 500, 240, "Elf");
            if (ep) npcs.push(new npc(ep.x, ep.y, "Elf", "enemy"));
        }
        if (_countLiveEnemyType("Elf Warrior") < 5) {
            var ewp = _pickSeparatedSpawnPos(-2400, 2400, -15500, -11200, 500, 240, "Elf Warrior");
            if (ewp) npcs.push(new npc(ewp.x, ewp.y, "Elf Warrior", "enemy"));
        }
        if (_countLiveEnemyType("Elf Mystic") < 3) {
            var emp = _pickSeparatedSpawnPos(-2200, 2200, -16500, -12000, 520, 300, "Elf Mystic");
            if (emp) npcs.push(new npc(emp.x, emp.y, "Elf Mystic", "enemy"));
        }

        // 5. MOLTEN LANDS — Molten Monsters
        if (_countLiveEnemyType("Molten Monster") < 12) {
            var mpPos = _pickSeparatedSpawnPos(-2600, 2800, 9800, 15800, 540, 260, "Molten Monster");
            if (mpPos) npcs.push(new npc(mpPos.x, mpPos.y, "Molten Monster", "enemy"));
        }
    }

    // Coordinated POI Camps & Wolf Packs (Timberwolf Den, Desert Camps, Frostfang Den, Moonwell Grove, Obsidian Forge)
    // Cleared packs wait 25 seconds (`groupRespawnAt`) before respawning!
    if (frameCount % 30 === 0 && typeof WORLD_GROUP_SPAWNS !== "undefined" && Array.isArray(WORLD_GROUP_SPAWNS)) {
        for (var gi = 0; gi < WORLD_GROUP_SPAWNS.length; gi++) {
            var grp = WORLD_GROUP_SPAWNS[gi];
            if (!grp || !grp.id) continue;

            var aliveInGroup = 0;
            for (var ni = 0; ni < npcs.length; ni++) {
                if (npcs[ni] && npcs[ni].hp > 0 && npcs[ni].groupId === grp.id) aliveInGroup++;
            }

            if (aliveInGroup > 0) {
                _groupInitialized[grp.id] = true;
                groupRespawnAt[grp.id] = 0;
                continue;
            }

            // First-time world population spawns immediately; cleared packs wait 25 seconds!
            if (!_groupInitialized[grp.id]) {
                _groupInitialized[grp.id] = true;
                groupRespawnAt[grp.id] = 0;
            } else if (!groupRespawnAt[grp.id]) {
                groupRespawnAt[grp.id] = now + 25000;
                continue;
            } else if (now < groupRespawnAt[grp.id]) {
                continue;
            } else if (hasP && dist(player.x, player.y, grp.x, grp.y) < 360) {
                // Never ambush-spawn right on top of a player resting at a cleared camp!
                continue;
            }

            for (var mi = 0; mi < grp.members.length; mi++) {
                var ang = (mi / grp.members.length) * Math.PI * 2 + random(-0.25, 0.25);
                var rad = random(55, grp.spread || 220);
                var member = new npc(grp.x + cos(ang) * rad, grp.y + sin(ang) * rad, grp.members[mi], "enemy");
                member.groupId = grp.id;
                member.flankSide = (mi % 2 === 0) ? -1 : 1;
                npcs.push(member);
            }
            groupRespawnAt[grp.id] = 0;
        }
    }

    // Overworld Mini-Bosses (with 25s respawn cooldown & safe distance from player)
    if (frameCount % 120 === 0 && hasP) {
        if (player.upgrades >= 5) {
            _spawnAmbientIfReady("boss_kingslime", now, 25000, _countLiveEnemyType("KingSlime Lv. 1"), 1, function() {
                var kp = _pickSeparatedSpawnPos(-2150, -1100, -620, 620, 520, 260, "KingSlime Lv. 1");
                if (!kp) return false;
                npcs.push(new npc(kp.x, kp.y, "KingSlime Lv. 1", "enemy"));
                return true;
            });
        }
        if (player.upgrades >= 10) {
            _spawnAmbientIfReady("boss_goblin", now, 25000, _countLiveEnemyType("GoblinBoss"), 1, function() {
                var gbp = _pickSeparatedSpawnPos(-10350, -9550, -400, 400, 560, 300, "GoblinBoss");
                if (!gbp) return false;
                npcs.push(new npc(gbp.x, gbp.y, "GoblinBoss", "enemy"));
                return true;
            });
        }
        if (player.upgrades >= 15) {
            _spawnAmbientIfReady("boss_rockgiant", now, 25000, _countLiveEnemyType("Rock Giant Lv. 1"), 1, function() {
                var rgp = _pickSeparatedSpawnPos(-14600, -11200, -500, 500, 580, 340, "Rock Giant Lv. 1");
                if (!rgp) return false;
                npcs.push(new npc(rgp.x, rgp.y, "Rock Giant Lv. 1", "enemy"));
                return true;
            });
        }
    }
}
