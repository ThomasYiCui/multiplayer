function RemotePlayer(data) {
    this.id = data.id;
    this.name = data.name || "Player";
    this.color = data.color || "rgb(80, 170, 255)";
    this.scene = data.scene || "adventure";
    this.x = typeof data.x === "number" ? data.x : 200;
    this.y = typeof data.y === "number" ? data.y : 0;
    this.targetX = this.x;
    this.targetY = this.y;
    this.r = typeof data.r === "number" ? data.r : 0;
    this.targetR = this.r;
    this.hp = typeof data.hp === "number" ? data.hp : 100;
    this.maxHp = typeof data.maxHp === "number" ? data.maxHp : 100;
    this.lvl = typeof data.lvl === "number" ? data.lvl : 1;
    this.upgrades = typeof data.upgrades === "number" ? data.upgrades : 1;
    this.armor = data.armor || "none";
    this.armorSlots = data.armorSlots || { helmet: null, chestplate: null, leggings: null };
    this.weapon = data.weapon || "Iron Sword";
    this.artifact = data.artifact || null;
    this.attacking = data.attacking !== undefined ? data.attacking : true;
    this.invuln = Boolean(data.invuln);
    this.invisible = Boolean(data.invisible);
    this.aggroDelta = typeof data.aggroDelta === "number" ? data.aggroDelta : 0;
    this.swingDir = data.swingDir === -1 ? -1 : 1;
    this.size = 20;
}

RemotePlayer.prototype.updateFromServer = function(data) {
    let sceneChanged = typeof data.scene === "string" && data.scene !== this.scene;
    if (typeof data.scene === "string") this.scene = data.scene;
    if (typeof data.x === "number") {
        this.targetX = data.x;
        if (sceneChanged) this.x = data.x;
    }
    if (typeof data.y === "number") {
        this.targetY = data.y;
        if (sceneChanged) this.y = data.y;
    }
    if (typeof data.r === "number") {
        this.targetR = data.r;
        if (sceneChanged) this.r = data.r;
    }
    if (typeof data.hp === "number") this.hp = data.hp;
    if (typeof data.maxHp === "number") this.maxHp = data.maxHp;
    if (typeof data.lvl === "number") this.lvl = data.lvl;
    if (typeof data.upgrades === "number") this.upgrades = data.upgrades;
    if (typeof data.armor === "string") this.armor = data.armor;
    if (data.armorSlots && typeof data.armorSlots === "object") this.armorSlots = data.armorSlots;
    if (typeof data.weapon === "string") this.weapon = data.weapon;
    if (data.artifact === null || typeof data.artifact === "string") this.artifact = data.artifact;
    if (typeof data.attacking === "boolean") this.attacking = data.attacking;
    if (typeof data.invuln === "boolean") this.invuln = data.invuln;
    if (typeof data.invisible === "boolean") this.invisible = data.invisible;
    if (typeof data.aggroDelta === "number") this.aggroDelta = data.aggroDelta;
    if (data.swingDir === 1 || data.swingDir === -1) this.swingDir = data.swingDir;
    if (typeof data.name === "string") this.name = data.name;
    if (typeof data.color === "string") this.color = data.color;
};

RemotePlayer.prototype.update = function(dt) {
    let posAlpha = 1 - Math.exp(-16 * dt);
    let rotAlpha = 1 - Math.exp(-20 * dt);

    let dx = this.targetX - this.x;
    let dy = this.targetY - this.y;
    if (Math.hypot(dx, dy) > 450) {
        this.x = this.targetX;
        this.y = this.targetY;
    } else {
        this.x += dx * posAlpha;
        this.y += dy * posAlpha;
    }

    let dr = this.targetR - this.r;
    while (dr > Math.PI) dr -= Math.PI * 2;
    while (dr < -Math.PI) dr += Math.PI * 2;
    this.r += dr * rotAlpha;
};

RemotePlayer.prototype.draw = function() {
    let sx = this.x - cam.x;
    let sy = this.y - cam.y;
    if (sx < -260 || sy < -260 || sx > canvas.width + 260 || sy > canvas.height + 260) {
        return;
    }

    // Respect Rogue invisibility cleanly at 0.25 alpha for teammates
    let useCtxAlpha = Boolean(this.invisible && typeof ctx !== "undefined" && ctx && typeof ctx.save === "function");
    if (useCtxAlpha) {
        ctx.save();
        ctx.globalAlpha = (typeof ctx.globalAlpha === "number" ? ctx.globalAlpha : 1) * 0.25;
    }

    try {
        let ba = (!useCtxAlpha && this.invisible) ? 0.25 : (this.invuln ? 0.65 : 1);

        // Body (standardized shadow + Adventure Game 1.0 graphic + dodge i-frame visual)
        fill(0, 0, 0, 0.22 * ba);
        ellipse(sx, sy + 15, 22, 9, 0);
        fill(0, 0, 0, ba);
        ellipse(sx, sy, 23, 23, 0);
        fill(255, 200, 155, ba);
        ellipse(sx, sy, 20, 20, 0);

        // Clean Helmet + outline-indicated Chestplate/Leggings via drawPlayerArmor
        var hasSlots = Boolean(this.armorSlots && (this.armorSlots.helmet || this.armorSlots.chestplate || this.armorSlots.leggings));
        if (typeof drawPlayerArmor === "function") {
            drawPlayerArmor(this.x, this.y, hasSlots ? this.armorSlots : this.armor);
        } else if (hasSlots && typeof ARMOR_STATS !== "undefined") {
            var chDef = this.armorSlots.chestplate && ARMOR_STATS[this.armorSlots.chestplate];
            var lgDef = this.armorSlots.leggings && ARMOR_STATS[this.armorSlots.leggings];
            var hmDef = this.armorSlots.helmet && ARMOR_STATS[this.armorSlots.helmet];
            if (chDef && chDef.color) {
                strokeWeight(4);
                stroke(chDef.color[0], chDef.color[1], chDef.color[2], ba);
                eEllipse(sx, sy, 22, 22, 0);
            }
            if (lgDef && lgDef.color) {
                strokeWeight(3);
                stroke(lgDef.color[0], lgDef.color[1], lgDef.color[2], ba);
                eArc(sx, sy, 24.5, 24.5, 0.25, Math.PI - 0.25);
            }
            if (hmDef && hmDef.color) {
                fill(0, 0, 0, ba);
                arc(sx, sy + 2, 22, 20, -Math.PI, 0);
                rect(sx - 8, sy - 2, 16, 17);
                fill(hmDef.color[0], hmDef.color[1], hmDef.color[2], ba);
                arc(sx, sy - 2, 20, 18, -Math.PI, 0);
                rect(sx - 5, sy - 2, 10, 13);
            }
        }

        if (this.invuln) {
            strokeWeight(3);
            stroke(170, 245, 255, 0.85);
            eEllipse(sx, sy, 26, 26, 0);
        }

        // Health bar (exact 1.0 style)
        fill(0, 0, 0, ba);
        rect(sx - this.size - 2, sy + this.size + 10, this.size * 2 + 4, 9);
        fill(255, 0, 0, ba);
        rect(sx - this.size, sy + this.size + 12, this.size * 2, 5);
        fill(0, 255, 0, ba);
        rect(sx - this.size, sy + this.size + 12, constrain(this.hp / Math.max(1, this.maxHp), 0, 1) * (this.size * 2), 5);

        // Exact 1.0 weapon / ring / directional axe visual
        if (typeof drawPlayerWeapon === "function") {
            drawPlayerWeapon(this.x, this.y, this.r, this.weapon, this.attacking, this.swingDir);
        }

        // Teammate name & level cleanly below health bar (plain 1.0 text, no dark box background)
        textAlign("center");
        let label = this.name + " (Lv." + round(this.upgrades) + ")";
        fill(0, 0, 0, ba);
        text(label, sx, sy + this.size + 34, 15);
    } finally {
        if (useCtxAlpha && typeof ctx.restore === "function") {
            ctx.restore();
        }
    }
};

(function() {
    const remotePlayers = new Map();
    const recentlyKilledLocally = new Map();
    const pendingHits = new Map(); // id -> { id, scene, dmg, kbX, kbY, effects, marked, markBonus, lastSentAt }

    let net = null;
    let connectAttempted = false;
    let lastTickTime = Date.now();
    let lastStateSentAt = 0;
    let lastSentScene = null;
    let lastSentWeapon = null;
    let lastSentArmor = null;
    let lastSentInvuln = false;
    let lastSentInvisible = false;
    let lastSentAggroDelta = 0;
    let lastSentArtifact = null;
    let selfDisplayName = null;
    let localHitSeq = 0;

    function resolveLocalArtifactId(localPlayer) {
        if (!localPlayer) return null;
        var raw = localPlayer.artifactSlot || (localPlayer.armorSlots && localPlayer.armorSlots.artifact) || localPlayer.artifact || null;
        if (!raw) return null;
        if (typeof raw === "string") return raw === "none" ? null : raw;
        if (typeof raw === "object" && typeof raw.id === "string") return raw.id;
        return null;
    }

    function applyBossRoomLockClient(dungeonName, showNotice) {
        if (typeof lockDungeonBossRoom === "function") {
            lockDungeonBossRoom(dungeonName);
        } else if (typeof lockActiveDungeonBossRoom === "function") {
            lockActiveDungeonBossRoom(dungeonName);
        } else if (typeof setBossRoomLocked === "function") {
            setBossRoomLocked(true);
        } else if (typeof getActiveDungeon === "function") {
            var ad = getActiveDungeon();
            if (ad && !ad.bossRoomLocked) {
                ad.bossRoomLocked = true;
                if (Array.isArray(ad.bossDoorWalls) && Array.isArray(ad.walls)) {
                    for (var bi = 0; bi < ad.bossDoorWalls.length; bi++) {
                        var dw = ad.bossDoorWalls[bi];
                        if (dw && ad.walls.indexOf(dw) === -1) {
                            ad.walls.push(dw);
                        }
                    }
                }
            }
        }
        if (showNotice && typeof popUps !== "undefined" && Array.isArray(popUps) && typeof popUp === "function" && typeof canvas !== "undefined") {
            popUps.push(new popUp("BOSS CHAMBER SEALED!", canvas.width / 2, canvas.height / 4, 30, 150));
        }
    }

    function findWorldNodeIndex(id) {
        if (typeof worldNodes === "undefined" || !Array.isArray(worldNodes)) return -1;
        for (let i = 0; i < worldNodes.length; i++) {
            if (worldNodes[i] && worldNodes[i].id === id) return i;
        }
        return -1;
    }

    function syncWorldNodes(serverNodes, fullReset) {
        if (typeof worldNodes === "undefined" || !Array.isArray(worldNodes) || !Array.isArray(serverNodes)) return;
        const now = Date.now();
        if (fullReset) {
            worldNodes.length = 0;
        }

        const byId = new Map();
        for (let i = 0; i < worldNodes.length; i++) {
            if (worldNodes[i] && worldNodes[i].id) byId.set(worldNodes[i].id, worldNodes[i]);
        }

        const seen = new Set();
        for (let i = 0; i < serverNodes.length; i++) {
            const sn = serverNodes[i];
            if (!sn || !sn.id) continue;
            seen.add(sn.id);
            let existing = byId.get(sn.id);
            if (existing) {
                existing.depleted = Boolean(sn.depleted);
                const hitGrace = (now - (existing._lastLocalHitAt || 0)) < 250;
                if (!hitGrace || sn.hp < existing.hp) {
                    existing.hp = sn.hp;
                }
            } else if (typeof WorldNode === "function") {
                worldNodes.push(new WorldNode(sn));
            }
        }

        for (let i = worldNodes.length - 1; i >= 0; i--) {
            if (!worldNodes[i] || !seen.has(worldNodes[i].id)) {
                worldNodes.splice(i, 1);
            }
        }
    }

    function getSavedName() {
        try {
            const n = localStorage.getItem("mpName");
            return n && n.trim() ? n.trim().slice(0, 20) : null;
        } catch (e) {
            return null;
        }
    }

    function normalizeRenderScene(s) {
        if (s === "shop" || s === "enchant" || s === "swordShop" || s === "spellbook") {
            return "adventure";
        }
        return s || "adventure";
    }

    function getNpcArrayForScene(sceneName) {
        return sceneName === "adventure" ? npcs : dNpcs;
    }

    function findNpcIndex(arr, id) {
        if (!Array.isArray(arr)) return -1;
        for (let i = 0; i < arr.length; i++) {
            if (arr[i] && arr[i].id === id) return i;
        }
        return -1;
    }

    function syncNpcsList(sceneName, serverNpcs, fullReset, ackHitSeq) {
        if (!Array.isArray(serverNpcs)) return;
        const targetArr = getNpcArrayForScene(sceneName);
        if (!Array.isArray(targetArr)) return;

        const now = Date.now();
        const serverAckSeq = typeof ackHitSeq === "number" ? ackHitSeq : 0;
        const rttSec = Math.min(0.18, Math.max(0.01, ((net && net.ping) || 20) / 1000));

        if (fullReset) {
            targetArr.length = 0;
            recentlyKilledLocally.clear();
        } else {
            for (const [eid, ts] of recentlyKilledLocally.entries()) {
                if (now - ts > 1800) recentlyKilledLocally.delete(eid);
            }
        }

        const byId = new Map();
        for (let i = 0; i < targetArr.length; i++) {
            if (targetArr[i] && targetArr[i].id) {
                byId.set(targetArr[i].id, targetArr[i]);
            }
        }

        const seenIds = new Set();
        for (let i = 0; i < serverNpcs.length; i++) {
            const sn = serverNpcs[i];
            if (!sn || !sn.id) continue;
            if (recentlyKilledLocally.has(sn.id)) continue;

            seenIds.add(sn.id);
            let existing = byId.get(sn.id);
            if (existing) {
                existing.netTargetR = sn.r;
                existing.rChange = sn.rChange;
                existing.maxHp = sn.maxHp;
                existing.spawnRoom = sn.spawnRoom;
                existing.netSwingOff = typeof sn.sw === "number" ? sn.sw : 0;
                existing.netBowCharge = typeof sn.bc === "number" ? sn.bc : 0;
                if (sn.marked) {
                    existing.markedUntil = Math.max(existing.markedUntil || 0, now + 1000);
                    existing.markBonus = typeof sn.markBonus === "number" ? sn.markBonus : (existing.markBonus || 0.25);
                }

                const sinceLocalHit = now - (existing._lastLocalHitAt || 0);
                // Ignore stale pre-hit server position/velocity until server acks our hitSeq
                const waitingForHitAck = existing._pendingHitSeq > 0 && serverAckSeq < existing._pendingHitSeq && sinceLocalHit < 650;
                if (!waitingForHitAck) {
                    if (existing._pendingHitSeq > 0 && serverAckSeq >= existing._pendingHitSeq) {
                        existing._pendingHitSeq = 0;
                    }
                    // Project server state forward using the exact shared analytical physics formula!
                    // Local hits are 1 RTT ahead of server snapshot; autonomous/teammate movement is 0.5 RTT ahead.
                    const projSec = (sinceLocalHit < 700) ? rttSec : (rttSec * 0.5);
                    const projSteps = projSec * 100;
                    const srvAx = typeof sn.aX === "number" ? sn.aX : 0;
                    const srvAy = typeof sn.aY === "number" ? sn.aY : 0;
                    const srvVx = typeof sn.vx === "number" ? sn.vx : 0;
                    const srvVy = typeof sn.vy === "number" ? sn.vy : 0;
                    const proj = typeof projectVelocityAnalytical === "function"
                        ? projectVelocityAnalytical(sn.x, sn.y, srvAx, srvAy, existing.weight, projSteps)
                        : { x: sn.x, y: sn.y, aX: srvAx, aY: srvAy };
                    const targetX = proj.x + srvVx * projSteps;
                    const targetY = proj.y + srvVy * projSteps;

                    existing.netTargetX = targetX;
                    existing.netTargetY = targetY;
                    existing.aX = proj.aX;
                    existing.aY = proj.aY;
                    existing.netVx = srvVx;
                    existing.netVy = srvVy;

                    const ex = targetX - existing.x;
                    const ey = targetY - existing.y;
                    if (Math.hypot(ex, ey) > 350) {
                        existing.x = targetX;
                        existing.y = targetY;
                        existing.errX = 0;
                        existing.errY = 0;
                    } else {
                        existing.errX = ex;
                        existing.errY = ey;
                    }
                }

                // Grace window avoids health bar flicker while local hits are in flight
                const hitGrace = sinceLocalHit < 220;
                if (!hitGrace || sn.hp < existing.hp) {
                    existing.hp = sn.hp;
                }
            } else {
                const created = new npc(sn.x, sn.y, sn.type, sn.team || "enemy");
                created.id = sn.id;
                created.hp = sn.hp;
                created.maxHp = sn.maxHp;
                created.r = sn.r;
                created.aX = typeof sn.aX === "number" ? sn.aX : 0;
                created.aY = typeof sn.aY === "number" ? sn.aY : 0;
                created.netVx = typeof sn.vx === "number" ? sn.vx : 0;
                created.netVy = typeof sn.vy === "number" ? sn.vy : 0;
                created.netTargetX = sn.x;
                created.netTargetY = sn.y;
                created.netTargetR = sn.r;
                created.netSwingOff = typeof sn.sw === "number" ? sn.sw : 0;
                created.netBowCharge = typeof sn.bc === "number" ? sn.bc : 0;
                created.swingOff = created.netSwingOff;
                created.bowCharge = created.netBowCharge;
                created.errX = 0;
                created.errY = 0;
                created.rChange = sn.rChange || 0;
                created.spawnX = sn.x;
                created.spawnY = sn.y;
                created.spawnRoom = sn.spawnRoom;
                targetArr.push(created);
            }
        }

        for (let i = targetArr.length - 1; i >= 0; i--) {
            const item = targetArr[i];
            if (!item || !item.id || !seenIds.has(item.id)) {
                targetArr.splice(i, 1);
            }
        }
    }

    function sendLocalPlayerState(localPlayer, currentScene) {
        if (!net || !net.connected || !localPlayer) return;
        const activeWeapon = (localPlayer.inventory && localPlayer.inventory[localPlayer.selectedInventory]) || localPlayer.wepon || "Iron Sword";
        const activeArmorSlots = localPlayer.armorSlots ? {
            helmet: localPlayer.armorSlots.helmet ? localPlayer.armorSlots.helmet.id : null,
            chestplate: localPlayer.armorSlots.chestplate ? localPlayer.armorSlots.chestplate.id : null,
            leggings: localPlayer.armorSlots.leggings ? localPlayer.armorSlots.leggings.id : null
        } : { helmet: null, chestplate: null, leggings: null };
        const activeArtifact = resolveLocalArtifactId(localPlayer);
        const invisibleNow = Boolean(localPlayer.invisibleUntil > Date.now());
        const sb = typeof getPlayerSkillBonuses === "function" ? getPlayerSkillBonuses(localPlayer) : null;
        const aggroDeltaNow = (sb && typeof sb.aggroDelta === "number" && isFinite(sb.aggroDelta)) ? sb.aggroDelta : 0;
        const armorKey = (activeArmorSlots.helmet || "") + "|" + (activeArmorSlots.chestplate || "") + "|" + (activeArmorSlots.leggings || "");
        lastStateSentAt = Date.now();
        lastSentScene = currentScene;
        lastSentWeapon = activeWeapon;
        lastSentArmor = armorKey;
        lastSentInvuln = Boolean(localPlayer.invulnFrames > 0);
        lastSentInvisible = invisibleNow;
        lastSentAggroDelta = aggroDeltaNow;
        lastSentArtifact = activeArtifact;

        net.send_packet({
            type: "player_state",
            scene: currentScene,
            x: Math.round(localPlayer.x * 10) / 10,
            y: Math.round(localPlayer.y * 10) / 10,
            r: Math.round(localPlayer.r * 1000) / 1000,
            hp: Math.round(localPlayer.hp * 10) / 10,
            maxHp: Math.round(localPlayer.maxHp * 10) / 10,
            lvl: localPlayer.lvl,
            upgrades: localPlayer.upgrades,
            armor: localPlayer.armor || "none",
            armorSlots: activeArmorSlots,
            weapon: activeWeapon,
            artifact: activeArtifact,
            attacking: Boolean(localPlayer.attacking),
            invuln: lastSentInvuln,
            invisible: invisibleNow,
            aggroDelta: aggroDeltaNow,
            swingDir: localPlayer.swingDir === -1 ? -1 : 1
        });
    }

    function flushHitEntry(entry) {
        if (!net || !net.connected || !entry || entry.dmg <= 0) return;
        const pkt = {
            type: "hit_enemy",
            id: entry.id,
            scene: entry.scene,
            dmg: entry.dmg,
            kbX: entry.kbX,
            kbY: entry.kbY,
            hitSeq: entry.hitSeq || 0,
            effects: entry.effects.length > 0 ? entry.effects : undefined
        };
        if (entry.marked) {
            pkt.marked = entry.marked;
            if (entry.markBonus > 0) pkt.markBonus = entry.markBonus;
        }
        net.send_packet(pkt);
        entry.dmg = 0;
        entry.kbX = 0;
        entry.kbY = 0;
        entry.effects = [];
        entry.marked = false;
        entry.markBonus = 0;
        entry.lastSentAt = Date.now();
    }

    function handleQuestKill(npcType) {
        if (typeof quest !== "string") return;
        if (quest[5] === "6" && quest[7] === "S" && quest[8] == "l" && quest[9] == "i" && npcType === "Slime Lv. 1") {
            slimesKilled += 1;
            quest = "Kill 6 Slimes || " + slimesKilled + "/" + 6;
            if (slimesKilled >= 6) {
                quest = "None";
                slimesKilled = 0;
                changeGems(250);
                player.hp = constrain(player.hp + 100, 0, player.maxHp);
                player.exp += 150;
                popUps.push(new popUp("Quest Complete", canvas.width / 2 - random(-10, 10), canvas.height / 4 + random(-20, 20), 50, 300));
                popUps.push(new popUp("+250 Gems", canvas.width / 2 - random(-10, 10), canvas.height / 4 + random(70, 90), 20, 300));
            }
        } else if (quest[5] === "1" && quest[6] === "0" && quest[8] == "G" && quest[9] === "o" && quest[10] === "b" && npcType === "Goblin") {
            goblinsKilled += 1;
            quest = "Kill 10 Goblins || " + goblinsKilled + "/" + 10;
            if (goblinsKilled >= 10) {
                quest = "None";
                goblinsKilled = 0;
                changeGems(1200);
                player.exp += 500;
                player.hp = constrain(player.hp + 200, 0, player.maxHp);
                popUps.push(new popUp("Quest Complete", canvas.width / 2 - random(-10, 10), canvas.height / 4 + random(-20, 20), 50, 300));
                popUps.push(new popUp("+1200 Gems", canvas.width / 2 - random(-10, 10), canvas.height / 4 + random(70, 90), 20, 300));
            }
        }
    }

    function connect() {
        if (connectAttempted) return;
        connectAttempted = true;

        if (typeof MultiplayerClient === "undefined" || typeof io === "undefined") {
            return;
        }

        net = new MultiplayerClient();

        net.on("disconnect", function() {
            remotePlayers.clear();
            recentlyKilledLocally.clear();
            pendingHits.clear();
        });

        net.on_recieve(function(json) {
            if (!json || !json.type) return;

            switch (json.type) {
                case "world_snapshot": {
                    remotePlayers.clear();
                    const selfId = json.selfId || net.clientId;
                    selfDisplayName = json.selfName || "Player";

                    const savedName = getSavedName();
                    if (savedName) {
                        selfDisplayName = savedName;
                        net.send_packet({ type: "set_name", name: savedName });
                    }

                    if (Array.isArray(json.players)) {
                        for (let i = 0; i < json.players.length; i++) {
                            const p = json.players[i];
                            if (p && p.id && p.id !== selfId) {
                                remotePlayers.set(p.id, new RemotePlayer(p));
                            }
                        }
                    }
                    if (Array.isArray(json.npcs)) {
                        syncNpcsList("adventure", json.npcs, true);
                    }
                    if (Array.isArray(json.nodes)) {
                        syncWorldNodes(json.nodes, true);
                    }
                    if (typeof player !== "undefined" && player) {
                        sendLocalPlayerState(player, typeof scene === "string" ? scene : "adventure");
                    }
                    break;
                }

                case "nodes_state": {
                    if (Array.isArray(json.nodes)) {
                        syncWorldNodes(json.nodes, false);
                    }
                    break;
                }

                case "node_hit": {
                    const idx = findWorldNodeIndex(json.id);
                    if (idx !== -1) {
                        const nd = worldNodes[idx];
                        if (json.attackerId === net.clientId) {
                            nd.hp = Math.min(nd.hp, json.hp);
                        } else {
                            nd.hp = json.hp;
                            if (typeof nd.triggerHitPop === "function") nd.triggerHitPop(0.9);
                            else { nd.hitFlash = 8; nd.shake = 9; }
                            const pal = typeof NODE_PALETTES !== "undefined" && NODE_PALETTES[nd.kind];
                            if (typeof spawnChipBurst === "function" && pal) {
                                spawnChipBurst(nd.x, nd.y - (nd.category === "tree" ? 28 : 8), pal.chip, 4, 6);
                            }
                        }
                    }
                    break;
                }

                case "node_destroyed": {
                    const idx = findWorldNodeIndex(json.id);
                    let dropX = typeof json.x === "number" ? json.x : 0;
                    let dropY = typeof json.y === "number" ? json.y : 0;
                    if (idx !== -1) {
                        const nd = worldNodes[idx];
                        dropX = nd.x;
                        dropY = nd.y;
                        const pal = typeof NODE_PALETTES !== "undefined" && NODE_PALETTES[nd.kind];
                        if (typeof spawnChipBurst === "function" && pal) {
                            spawnChipBurst(nd.x, nd.y - 16, pal.chip, 10, 6);
                            if (pal.leafChip) spawnChipBurst(nd.x, nd.y - nd.size * 2.2, pal.leafChip, 5, 7);
                        }
                        worldNodes.splice(idx, 1);
                    }
                    const participated =
                        json.killerId === net.clientId ||
                        (Array.isArray(json.participants) && json.participants.includes(net.clientId));
                    var bonusDrop = 0;
                    if (participated && typeof getPlayerRuneBonuses === "function" && typeof player !== "undefined") {
                        var rbNode = getPlayerRuneBonuses(player);
                        if (rbNode.harvestBonusDropChance > 0 && Math.random() < rbNode.harvestBonusDropChance) bonusDrop = 1;
                    }
                    if (participated && typeof recordGameEvent === "function") {
                        recordGameEvent("gather", json.dropItem, (json.dropQty || 1) + bonusDrop);
                    }
                    if (typeof spawnDroppedItems === "function") {
                        spawnDroppedItems(dropX, dropY, json.dropItem, (json.dropQty || 1) + bonusDrop, participated);
                    } else if (participated && typeof addResourceToBag === "function") {
                        addResourceToBag(json.dropItem, (json.dropQty || 1) + bonusDrop);
                    }
                    break;
                }

                case "node_respawned": {
                    if (json.node && typeof WorldNode === "function" && Array.isArray(worldNodes)) {
                        const idx = findWorldNodeIndex(json.node.id);
                        if (idx !== -1) {
                            worldNodes[idx].depleted = false;
                            worldNodes[idx].hp = json.node.maxHp;
                            worldNodes[idx].shake = 6;
                        } else {
                            const fresh = new WorldNode(json.node);
                            fresh.shake = 6;
                            worldNodes.push(fresh);
                        }
                    }
                    break;
                }

                case "player_joined": {
                    const p = json.player;
                    if (p && p.id && p.id !== net.clientId) {
                        remotePlayers.set(p.id, new RemotePlayer(p));
                    }
                    break;
                }

                case "player_state": {
                    const p = json.player;
                    if (p && p.id && p.id !== net.clientId) {
                        let rp = remotePlayers.get(p.id);
                        if (!rp) {
                            rp = new RemotePlayer(p);
                            remotePlayers.set(p.id, rp);
                        } else {
                            rp.updateFromServer(p);
                        }
                    }
                    break;
                }

                case "player_left": {
                    if (json.id) remotePlayers.delete(json.id);
                    break;
                }

                case "npcs_state": {
                    const targetScene = json.scene || "adventure";
                    if (targetScene === "adventure" || targetScene === scene) {
                        syncNpcsList(targetScene, json.npcs, false, json.ackHitSeq || 0);
                    }
                    break;
                }

                case "dungeon_state": {
                    if (json.dungeon === scene) {
                        if (typeof initClientDungeon === "function") {
                            initClientDungeon(json.dungeon, json.seed, json.waveCurrent || 1, json.waveTotal || 1);
                        }
                        if (json.bossRoomLocked) {
                            applyBossRoomLockClient(json.dungeon, false);
                        }
                        if (json.spawn && typeof player !== "undefined" && player) {
                            player.x = json.spawn.x;
                            player.y = json.spawn.y;
                            if (typeof cam !== "undefined" && typeof canvas !== "undefined") {
                                cam.x = player.x - canvas.width / 2;
                                cam.y = player.y - canvas.height / 2;
                            }
                        }
                        syncNpcsList(json.dungeon, json.npcs, true, localHitSeq);
                    }
                    break;
                }

                case "boss_room_lock": {
                    if (!json.dungeon || json.dungeon === scene) {
                        applyBossRoomLockClient(json.dungeon || scene, true);
                    }
                    break;
                }

                case "dungeon_wave": {
                    if (json.dungeon === scene) {
                        if (typeof setDungeonWaveInfo === "function") {
                            setDungeonWaveInfo(json.waveCurrent, json.waveTotal);
                        }
                        syncNpcsList(json.dungeon, json.npcs, false, localHitSeq);
                        var isBossW = json.waveCurrent >= json.waveTotal;
                        popUps.push(new popUp(
                            isBossW ? "BOSS WAVE: Timothy, Frost Yeti King!" : ("Wave " + json.waveCurrent + " / " + json.waveTotal),
                            canvas.width / 2,
                            canvas.height / 3,
                            28,
                            isBossW ? 190 : 140
                        ));
                    }
                    break;
                }

                case "boss_telegraph": {
                    if (json.scene === scene && typeof pushBossTelegraphs === "function") {
                        pushBossTelegraphs(json.telegraphs);
                    }
                    break;
                }

                case "enemy_hit": {
                    const arr = getNpcArrayForScene(json.scene || "adventure");
                    const idx = findNpcIndex(arr, json.id);
                    if (idx !== -1) {
                        const n = arr[idx];
                        if (json.attackerId === net.clientId) {
                            n.hp = Math.min(n.hp, json.hp);
                        } else {
                            n.hp = json.hp;
                            n.hitFlash = 8;
                            if (typeof json.kbX === "number" && json.kbX !== 0) n.aX = json.kbX;
                            if (typeof json.kbY === "number" && json.kbY !== 0) n.aY = json.kbY;
                            if (typeof json.x === "number" && typeof json.y === "number") {
                                n.errX = json.x - n.x;
                                n.errY = json.y - n.y;
                            }
                        }
                        if (json.marked) {
                            n.markedUntil = Math.max(n.markedUntil || 0, Date.now() + 5000);
                            n.markBonus = typeof json.markBonus === "number" ? json.markBonus : (n.markBonus || 0.25);
                        }
                    }
                    break;
                }

                case "npc_heal": {
                    if (normalizeRenderScene(json.scene) === normalizeRenderScene(scene) && typeof spawnNpcHealRing === "function") {
                        spawnNpcHealRing(json.x, json.y, json.radius || 380);
                    }
                    break;
                }

                case "support_heal": {
                    if (normalizeRenderScene(json.scene) !== normalizeRenderScene(scene)) break;
                    if (typeof spawnSupportHealRing === "function") {
                        spawnSupportHealRing(json.x, json.y, json.radius || 320);
                    }
                    if (typeof player !== "undefined" && player && dist(player.x, player.y, json.x, json.y) <= (json.radius || 320)) {
                        var healAmt = player.maxHp * (json.pct || 0.25);
                        player.hp = constrain(player.hp + healAmt, 0, player.maxHp);
                    }
                    break;
                }

                case "enemy_died": {
                    recentlyKilledLocally.delete(json.id);
                    pendingHits.delete(json.id);

                    const arr = getNpcArrayForScene(json.scene || "adventure");
                    const idx = findNpcIndex(arr, json.id);
                    let deadX = typeof player !== "undefined" ? player.x : 0;
                    let deadY = typeof player !== "undefined" ? player.y : 0;
                    let deadSize = 24;
                    if (idx !== -1) {
                        deadX = arr[idx].x;
                        deadY = arr[idx].y;
                        deadSize = arr[idx].size || 24;
                        arr.splice(idx, 1);
                    }

                    if (typeof spawnEnemyDeathBurst === "function") {
                        spawnEnemyDeathBurst(deadX, deadY, json.team === "ally" ? [65, 165, 245] : [225, 78, 62], deadSize);
                    }

                    const participated =
                        json.killerId === net.clientId ||
                        (Array.isArray(json.participants) && json.participants.includes(net.clientId));

                    if (participated && typeof player !== "undefined" && player) {
                        var luckMult = typeof getPlayerRuneBonuses === "function" ? getPlayerRuneBonuses(player).luckGemMult : 1;
                        if (json.gems) {
                            changeGems(Math.round(json.gems * luckMult));
                            if (typeof GameSFX !== "undefined") GameSFX.playGem();
                        }
                        if (json.team === "enemy" && json.exp) {
                            player.exp += json.exp;
                        }
                        if (typeof spawnEnemyLootDrop === "function") {
                            spawnEnemyLootDrop(deadX, deadY, json.npcType, json.team);
                        }
                        if (typeof recordGameEvent === "function" && json.team === "enemy") {
                            recordGameEvent("kill", json.npcType);
                        }
                        if (json.scene === "adventure") {
                            handleQuestKill(json.npcType);
                        }
                    }
                    break;
                }

                case "chat_msg": {
                    if (json.senderId === net.clientId) break;
                    if (typeof handleIncomingChatPacket === "function") {
                        handleIncomingChatPacket(json);
                    }
                    break;
                }

                case "trade_invite":
                case "trade_open":
                case "trade_update":
                case "trade_complete":
                case "trade_cancel": {
                    if (typeof handleIncomingTradePacket === "function") {
                        handleIncomingTradePacket(json);
                    }
                    break;
                }

                case "dungeon_cleared": {
                    if (scene === json.dungeon) {
                        player.x = json.exitX;
                        player.y = json.exitY;
                        popUps.push(new popUp(
                            "Doungen Cleared [+" + json.gems + " Gems]",
                            canvas.width / 2 - random(-canvas.width / 6, canvas.width / 6),
                            canvas.height / 2 + random(-canvas.height / 6, canvas.height / 6),
                            50,
                            300
                        ));
                        changeGems(json.gems);
                        player.exp += json.exp;
                        if (typeof recordGameEvent === "function") recordGameEvent("dungeon_clear", json.dungeon);
                        if (typeof GameSFX !== "undefined") GameSFX.playAchievement();
                        scene = "adventure";
                        dNpcs = [];
                        grass = [];
                        for (let i = 0; i < 10; i++) {
                            grass.push([random(0, canvas.width) + cam.x, random(0, canvas.height) + cam.y]);
                        }
                        if (quest[0] == "C" && quest[1] == "l" && quest[6] == "3" && quest[8] == "D" && quest[9] == "o") {
                            doungensCleared += 1;
                            quest = "Clear 3 Doungens: " + doungensCleared + "/3";
                            if (doungensCleared >= 3) {
                                popUps.push(new popUp(
                                    "Quest Complete [+15000 Gems]",
                                    canvas.width / 2 - random(-canvas.width / 6, canvas.width / 6),
                                    canvas.height / 2 + random(-canvas.height / 6, canvas.height / 6),
                                    50,
                                    300
                                ));
                                changeGems(15000);
                                player.exp += 5000;
                                quest = "None";
                            }
                        }
                        sendLocalPlayerState(player, "adventure");
                    }
                    break;
                }

                case "spawn_projectile": {
                    if (json.ownerId === net.clientId) break;
                    if (normalizeRenderScene(json.scene) !== normalizeRenderScene(scene)) break;
                    if (typeof projectile !== "function") break;

                    if (json.burst) {
                        for (let j = 0; j < 2; j++) {
                            for (let i = -6; i < 6; i++) {
                                let p = new projectile(json.x, json.y, json.r + (i * 0.12), "minigun", "ally");
                                p.remote = true;
                                projectiles.push(p);
                            }
                        }
                    } else if (projectileStats && projectileStats[json.projType]) {
                        let p = new projectile(json.x, json.y, json.r, json.projType, "ally");
                        p.remote = true;
                        projectiles.push(p);
                    }
                    break;
                }

                case "enemy_projectile": {
                    if (normalizeRenderScene(json.scene) !== normalizeRenderScene(scene)) break;
                    if (typeof projectile === "function" && projectileStats && projectileStats[json.projType]) {
                        projectiles.push(new projectile(json.x, json.y, json.r, json.projType, json.team || "enemy"));
                    }
                    break;
                }
            }
        });

        net.connect();
    }

    window.mp = {
        connect: connect,

        isOnline: function() {
            return Boolean(net && net.connected);
        },

        getClient: function() {
            return net;
        },

        getDt: function() {
            return Math.min(0.05, Math.max(0.001, (Date.now() - lastTickTime) / 1000));
        },

        getRemotePlayers: function(filterScene) {
            const list = [];
            const target = filterScene ? normalizeRenderScene(filterScene) : null;
            remotePlayers.forEach(function(rp) {
                if (!target || normalizeRenderScene(rp.scene) === target) {
                    list.push(rp);
                }
            });
            return list;
        },

        drawRemotePlayers: function(currentScene) {
            const target = normalizeRenderScene(currentScene);
            remotePlayers.forEach(function(rp) {
                if (normalizeRenderScene(rp.scene) === target) {
                    rp.draw();
                }
            });
        },

        enterDungeon: function(dungeonName) {
            if (!net || !net.connected) return;
            dNpcs = [];
            projectiles = [];
            net.send_packet({
                type: "enter_dungeon",
                dungeon: dungeonName
            });
        },

        leaveDungeon: function(x, y) {
            if (!net || !net.connected) return;
            dNpcs = [];
            net.send_packet({
                type: "leave_dungeon",
                x: x,
                y: y
            });
        },

        sendProjectile: function(currentScene, x, y, r, projType, burst) {
            if (!net || !net.connected) return;
            net.send_packet({
                type: "spawn_projectile",
                scene: normalizeRenderScene(currentScene),
                x: Math.round(x * 10) / 10,
                y: Math.round(y * 10) / 10,
                r: Math.round(r * 1000) / 1000,
                projType: projType,
                burst: Boolean(burst)
            });
        },

        sendSummonAlly: function(currentScene, summons) {
            if (!net || !net.connected || !Array.isArray(summons) || summons.length === 0) return;
            net.send_packet({
                type: "summon_ally",
                scene: normalizeRenderScene(currentScene),
                summons: summons
            });
        },

        reportNodeHit: function(node, dmg) {
            if (!node || !node.id || !dmg || dmg <= 0) return;
            if (!net || !net.connected) return;
            net.send_packet({
                type: "hit_node",
                id: node.id,
                dmg: dmg
            });
        },

        sendSupportHeal: function(currentScene, radius, pct) {
            if (!net || !net.connected) return;
            net.send_packet({
                type: "support_heal",
                scene: normalizeRenderScene(currentScene),
                radius: radius,
                pct: pct
            });
        },

        sendChat: function(text, isEmote) {
            if (!net || !net.connected || !text) return;
            net.send_packet({
                type: "chat_msg",
                text: String(text).slice(0, 140),
                isEmote: Boolean(isEmote)
            });
        },

        sendTrade: function(payload) {
            if (!net || !net.connected || !payload || !payload.type) return;
            net.send_packet(payload);
        },

        reportEnemyHit: function(enemy, currentScene, dmg, kbX, kbY, effects, markInfo) {
            if (!enemy || !enemy.id || !dmg || dmg <= 0) return;
            const now = Date.now();
            localHitSeq += 1;
            enemy._lastLocalHitAt = now;
            enemy._pendingHitSeq = localHitSeq;
            enemy.hitFlash = 8;

            const isKill = enemy.hp <= 0;
            if (isKill) {
                recentlyKilledLocally.set(enemy.id, now);
            }

            if (!net || !net.connected) return;

            let entry = pendingHits.get(enemy.id);
            if (!entry) {
                entry = {
                    id: enemy.id,
                    scene: normalizeRenderScene(currentScene),
                    dmg: 0,
                    kbX: 0,
                    kbY: 0,
                    hitSeq: localHitSeq,
                    effects: [],
                    marked: false,
                    markBonus: 0,
                    lastSentAt: 0
                };
                pendingHits.set(enemy.id, entry);
            }
            entry.dmg += dmg;
            entry.hitSeq = localHitSeq;
            const hasKb = Boolean(kbX || kbY);
            if (hasKb) {
                entry.kbX = kbX;
                entry.kbY = kbY;
            }
            if (Array.isArray(effects) && effects.length > 0 && entry.effects.length < 4) {
                for (let i = 0; i < effects.length; i++) {
                    entry.effects.push(effects[i]);
                }
            }
            if (markInfo && typeof markInfo === "object") {
                if (markInfo.marked) entry.marked = markInfo.marked;
                if (typeof markInfo.markBonus === "number" && markInfo.markBonus > 0) entry.markBonus = markInfo.markBonus;
            } else if (enemy.markedUntil && enemy.markedUntil > now) {
                entry.marked = Math.max(1000, enemy.markedUntil - now);
                if (typeof enemy.markBonus === "number" && enemy.markBonus > 0) entry.markBonus = enemy.markBonus;
            }

            // 0ms latency on kill, first hit, or any knockback impulse so client & server trajectories stay aligned
            if (isKill || hasKb || (now - entry.lastSentAt) >= 35) {
                flushHitEntry(entry);
                if (isKill) pendingHits.delete(enemy.id);
            }
        },

        tick: function(localPlayer, currentScene) {
            const now = Date.now();
            const dt = Math.min(0.05, Math.max(0.001, (now - lastTickTime) / 1000));
            lastTickTime = now;

            remotePlayers.forEach(function(rp) {
                rp.update(dt);
            });

            if (net && net.connected) {
                // Flush any batched rapid hits ready to send
                pendingHits.forEach(function(entry, id) {
                    if (entry.dmg > 0 && (now - entry.lastSentAt) >= 35) {
                        flushHitEntry(entry);
                    } else if (entry.dmg === 0 && (now - entry.lastSentAt) > 1000) {
                        pendingHits.delete(id);
                    }
                });

                if (localPlayer) {
                    const activeWeapon = (localPlayer.inventory && localPlayer.inventory[localPlayer.selectedInventory]) || localPlayer.wepon || "Iron Sword";
                    const invulnNow = Boolean(localPlayer.invulnFrames > 0);
                    const invisibleNow = Boolean(localPlayer.invisibleUntil > now);
                    const sbNow = typeof getPlayerSkillBonuses === "function" ? getPlayerSkillBonuses(localPlayer) : null;
                    const aggroDeltaNow = (sbNow && typeof sbNow.aggroDelta === "number" && isFinite(sbNow.aggroDelta)) ? sbNow.aggroDelta : 0;
                    const artifactNow = resolveLocalArtifactId(localPlayer);
                    const curArmorKey = localPlayer.armorSlots
                        ? ((localPlayer.armorSlots.helmet ? localPlayer.armorSlots.helmet.id : "") + "|" + (localPlayer.armorSlots.chestplate ? localPlayer.armorSlots.chestplate.id : "") + "|" + (localPlayer.armorSlots.leggings ? localPlayer.armorSlots.leggings.id : ""))
                        : "";
                    const urgent =
                        currentScene !== lastSentScene ||
                        activeWeapon !== lastSentWeapon ||
                        curArmorKey !== lastSentArmor ||
                        invulnNow !== lastSentInvuln ||
                        invisibleNow !== lastSentInvisible ||
                        aggroDeltaNow !== lastSentAggroDelta ||
                        artifactNow !== lastSentArtifact;
                    if (urgent || (now - lastStateSentAt) >= 33) {
                        sendLocalPlayerState(localPlayer, currentScene);
                    }
                }
            }
        },

        drawHUD: function() {
            if (typeof canvas === "undefined" || !canvas || typeof ctx === "undefined" || !ctx) return;
            const online = Boolean(net && net.connected);
            const totalPlayers = online ? remotePlayers.size + 1 : 1;
            const label = online
                ? "Online: " + totalPlayers + " | " + net.ping + "ms"
                : "Offline (Solo)";

            ctx.font = "13px Arial";
            const tw = typeof ctx.measureText === "function" ? ctx.measureText(label).width : (label.length * 7.2);
            const boxW = Math.max(130, Math.ceil(tw) + 28);
            const boxH = 26;
            // Cleanly aligned below the Corner Minimap (x: width-252..width-122, y: 12..142) in overworld,
            // and top-right left of Spell Book button when minimap is hidden in dungeons!
            const inAdventure = (typeof scene === "undefined" || scene === "adventure");
            const bx = canvas.width - 122 - boxW;
            const by = inAdventure ? 148 : 10;

            const hovered = typeof mouseX === "number" && typeof mouseY === "number" &&
                mouseX >= bx && mouseX <= bx + boxW && mouseY >= by && mouseY <= by + boxH;
            if (hovered && typeof clicked !== "undefined" && clicked && online && typeof prompt === "function") {
                const chosen = prompt("Display name for friends:", selfDisplayName || "");
                if (chosen && chosen.trim()) {
                    selfDisplayName = chosen.trim().slice(0, 20);
                    try { localStorage.setItem("mpName", selfDisplayName); } catch (e) {}
                    net.send_packet({ type: "set_name", name: selfDisplayName });
                }
            }

            fill(0, 0, 0, 0.82);
            rect(bx - 2, by - 2, boxW + 4, boxH + 4);
            fill(24, 28, 36, hovered ? 0.92 : 0.78);
            rect(bx, by, boxW, boxH);

            // Live status indicator dot
            if (online) fill(40, 220, 40);
            else fill(230, 180, 40);
            ellipse(bx + 12, by + boxH / 2, 4.2, 4.2, 0);

            fill(255, 255, 255);
            textAlign("left");
            text(label, bx + 22, by + 17, 13);
        }
    };
})();
