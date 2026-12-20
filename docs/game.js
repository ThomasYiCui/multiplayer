
// pop up function
function popUp(txt, x, y, size, lifetime) {
    this.txt = txt;
    this.x = x;
    this.y = y;
    this.aX = (random(-100, 100) / 100);
    this.aY = (random(0, 700) / 100);
    this.size = size;
    this.lifeTime = lifetime;
}
popUp.prototype.draw = function() {
    fill(25, 25, 25, this.lifeTime / 100);
    text(this.txt, this.x, this.y, this.size);
};
popUp.prototype.update = function() {
    this.lifeTime -= 1;
    this.y -= this.aY;
    this.x += this.aX;
    this.aX *= 0.95;
    this.aY *= 0.95;
};

// rectangular button
function button(x, y, w, h, col, d, txt) {
    fill(0, 0, 0);
    rect(x - 3, y - 3, w + 6, h + 6);
    if (mouseX > x && mouseY > y && mouseX < x + w && mouseY < y + h) {
        fill(col[0] + 10, col[1] + 10, col[2] + 10);
        if (clicked) {
            d();
        }
    } else {
        fill(col[0], col[1], col[2]);
    }
    rect(x, y, w, h);
    fill(255, 255, 255);
    textAlign("center");
    text(txt[0], x + w / 2, y + h / 2 + txt[1] / 2 - 3, txt[1]);
}

function spellButton(x, y, inv, name, cost) {
    if (player.spellInventory[inv] == "None") {
        button((canvas.width / 2 * x) + 20, 150 + (70 * y), canvas.width / 2 - 35, 50, [102, 51, 0], function() {
            if (gems >= cost) {
                changeGems(-cost);
                popUps.push(new popUp("Skill Learned", canvas.width / 2 - random(-canvas.width / 3, canvas.width / 3), canvas.height / 2 + random(-canvas.height / 3, canvas.height / 3), 50, 300));
                player.spellInventory[inv] = name;
                if (typeof GameSFX !== "undefined" && GameSFX.playUpgrade) GameSFX.playUpgrade();
            }
        }, [name + " [" + cost + " Gems]", 20]);
    } else {
        button((canvas.width / 2 * x) + 20, 150 + (70 * y), canvas.width / 2 - 35, 50, [102, 51, 0], function() {
            popUps.push(new popUp("Skill Already Learned", canvas.width / 2 - random(-canvas.width / 3, canvas.width / 3), canvas.height / 2 + random(-canvas.height / 3, canvas.height / 3), 50, 300));
            player.spellInventory[inv] = name;
        }, [name + " [LEARNED]", 20]);
    }
}

// collision function
function collisionRect(x, y, w, h, t) {
    if (t.x + t.size > x && t.x - t.size < x + w && t.y + t.size > y && t.y - t.size < y + h) {
        t.x -= t.aX;
        t.y -= t.aY;
        if (!(t.x + t.size < x + t.spd * 2 || t.x - t.size > x + w - t.spd * 2)) {
            if (t.y < y + h / 2) {
                t.y = y - t.size;
            } else {
                t.y = y + h + t.size;
            }
        }
        if (!(t.y + t.size < y + t.spd * 2 || t.y - t.size > y + h - t.spd * 2)) {
            if (t.x < x + w / 2) {
                t.x = x - t.size;
            } else {
                t.x = x + w + t.size;
            }
        }
    }
}
function collideRect(x, y, w, h, t, loop) {
    if (loop) {
        for (let i = 0; i < t.length; i++) {
            collisionRect(x, y, w, h, t[i]);
        }
    } else {
        collisionRect(x, y, w, h, t);
    }
}
for (var i = 0; i < 10; i += 1) {
    grass.push([random(0, canvas.width) + cam.x, random(0, canvas.height) + cam.y]);
}
function wall(x, y, w, h) {
    rect(x - cam.x, y - cam.y, w, h);
    collideRect(x, y, w, h, player);
    collideRect(x, y, w, h, dNpcs, true);
    collideRect(x, y, w, h, npcs, true);
}
function tpingblock(x, y, w, h, t) {
    if (t.x > x && t.x < x + w && t.y > y && t.y < y + h) {
        t.inDungeon = true;
    }
}
function tpblock(x, y, w, h) {
    tpingblock(x, y, w, h, player);
    for (let i = 0; i < dNpcs.length; i++) {
        tpingblock(x, y, w, h, dNpcs[i]);
    }
    for (let i = 0; i < npcs.length; i++) {
        tpingblock(x, y, w, h, npcs[i]);
    }
}

// Exponential Dungeon Clear Rewards (exact parity with server/server.js)
var CLIENT_DUNGEON_REWARDS = {
    "Desert Dungeon": { gems: 4000,   exp: 5000,   exitX: -18550, exitY: 0 },
    "Snow Dungeon":   { gems: 18000,  exp: 22000,  exitX: 16550,  exitY: 0 },
    "Elf Dungeon":    { gems: 65000,  exp: 75000,  exitX: 0,      exitY: -19550 },
    "Molten Dungeon": { gems: 180000, exp: 220000, exitX: 0,      exitY: 17550 }
};

function _isAnyGameModalBlocking() {
    return Boolean(
        (typeof inventoryOpen !== "undefined" && inventoryOpen) ||
        (typeof skillTreeOpen !== "undefined" && skillTreeOpen) ||
        (typeof mapOpen !== "undefined" && mapOpen) ||
        (typeof settingsOpen !== "undefined" && settingsOpen) ||
        (typeof isSettingsBlocking === "function" && isSettingsBlocking()) ||
        (typeof isClassSelectOpen === "function" && isClassSelectOpen()) ||
        (typeof isSocialModalBlocking === "function" && isSocialModalBlocking())
    );
}

function dungeon(x, y, color, to) {
    fill(0, 0, 0);
    arc(x - cam.x, y - cam.y, 154, 154, -Math.PI, 0);
    fill(color[0], color[1], color[2]);
    arc(x - cam.x, y - cam.y, 148, 148, -Math.PI, 0);
    fill(0, 0, 0);
    arc(x - cam.x, y - cam.y, 90, 90, -Math.PI, 0);
    fill(0, 0, 0, 0.2);
    arc(x - cam.x, y - cam.y, 96, 96, -Math.PI, 0);
    arc(x - cam.x, y - cam.y, 102, 102, -Math.PI, 0);
    if (dist(x, y + 50, player.x, player.y) < 200 && !_isAnyGameModalBlocking()) {
        textAlign("center");
        fill(0, 0, 0);
        text("Spacebar to enter " + to, canvas.width / 2, canvas.height - 30, 30);
        if (keys[32]) {
            keys[32] = false;
            scene = to;
            dNpcs = [];
            projectiles = [];
            if (window.mp && window.mp.isOnline()) {
                player.x = 0;
                player.y = 0;
                window.mp.enterDungeon(to);
            } else {
                loadDungeon(to);
            }
        }
    }
}

function runDungeon() {
    let online = window.mp && window.mp.isOnline();
    textAlign("center");
    let remainingEnemies = 0;
    for (var i = dNpcs.length - 1; i >= 0; i -= 1) {
        if (dNpcs[i].x - cam.x >= -dNpcs[i].size - 160 && dNpcs[i].y - cam.y >= -dNpcs[i].size - 160 && dNpcs[i].x - cam.x <= canvas.width + dNpcs[i].size + 160 && dNpcs[i].y - cam.y <= canvas.height + dNpcs[i].size + 160) {
            dNpcs[i].draw();
        }
        dNpcs[i].update();
        if (!online) {
            for (var j = 0; j < dNpcs.length; j += 1) {
                if (i !== j) {
                    dNpcs[i].collide(dNpcs[j], i, j);
                }
            }
        }
        if (dNpcs[i].hp <= 0) {
            var deadD = dNpcs[i];
            if (typeof spawnEnemyDeathBurst === "function") {
                spawnEnemyDeathBurst(deadD.x, deadD.y, deadD.team === "ally" ? [65, 165, 245] : [225, 78, 62], deadD.size || 24);
            }
            if (!online) {
                var luckM = typeof getPlayerRuneBonuses === "function" ? getPlayerRuneBonuses(player).luckGemMult : 1;
                changeGems(Math.round(deadD.gems * luckM));
                if (typeof GameSFX !== "undefined") GameSFX.playGem();
                if (deadD.team === "enemy") {
                    player.exp += deadD.exp;
                    if (typeof spawnEnemyLootDrop === "function") spawnEnemyLootDrop(deadD.x, deadD.y, deadD.type, deadD.team);
                    if (typeof recordGameEvent === "function") recordGameEvent("kill", deadD.type);
                }
            }
            dNpcs.splice(i, 1);
            continue;
        }
        if (dNpcs[i].team === "enemy") {
            remainingEnemies += 1;
        }
    }
    for (var i = projectiles.length - 1; i >= 0; i -= 1) {
        projectiles[i].draw();
        projectiles[i].update();
        for (var j = 0; j < dNpcs.length; j += 1) {
            projectiles[i].collide(dNpcs[j]);
        }
        projectiles[i].collide(player);
        if (projectiles[i].life <= 0) {
            projectiles.splice(i, 1);
        }
    }
    textAlign("center");
    for (var i = popUps.length - 1; i >= 0; i -= 1) {
        popUps[i].draw();
        popUps[i].update();
        if (popUps[i].lifeTime <= 0) {
            popUps.splice(i, 1);
        }
    }
    if (typeof drawNpcHealRings === "function") {
        drawNpcHealRings();
    }
    if (typeof updateAndDrawCombatVfx === "function") {
        updateAndDrawCombatVfx();
    }
    if (window.mp) {
        window.mp.drawRemotePlayers(scene);
    }
    if (typeof drawWorldSpeechBubbles === "function") {
        drawWorldSpeechBubbles();
    }
    player.draw(false);
    cam = {
        x: lerp(cam.x, player.x - canvas.width / 2, 0.05),
        y: lerp(cam.y, player.y - canvas.height / 2, 0.05)
    };
    var hasMoreWaves = typeof hasMoreSoloWaves === "function" && hasMoreSoloWaves();
    if (!online && remainingEnemies === 0 && !hasMoreWaves) {
        var rew = CLIENT_DUNGEON_REWARDS[scene] || { gems: 4000, exp: 5000, exitX: 200, exitY: 0 };
        player.x = rew.exitX;
        player.y = rew.exitY;
        popUps.push(new popUp("Dungeon Cleared [+" + rew.gems + " Gems]", canvas.width / 2 - random(-canvas.width / 6, canvas.width / 6), canvas.height / 2 + random(-canvas.height / 6, canvas.height / 6), 44, 280));
        changeGems(rew.gems);
        player.exp += rew.exp;
        if (typeof recordGameEvent === "function") recordGameEvent("dungeon_clear", scene);
        if (typeof GameSFX !== "undefined") GameSFX.playAchievement();
        scene = "adventure";
        dNpcs = [];
        grass = [];
        for (var i = 0; i < 10; i += 1) {
            grass.push([random(0, canvas.width) + cam.x, random(0, canvas.height) + cam.y]);
        }
        if (quest[0] == "C" && quest[1] == "l" && quest[6] == "3" && quest[8] == "D" && quest[9] == "o") {
            doungensCleared += 1;
            quest = "Clear 3 Doungens: " + doungensCleared + "/3";
            if (doungensCleared >= 3) {
                popUps.push(new popUp("Quest Complete [+25000 Gems]", canvas.width / 2 - random(-canvas.width / 6, canvas.width / 6), canvas.height / 2 + random(-canvas.height / 6, canvas.height / 6), 44, 280));
                changeGems(25000);
                player.exp += 20000;
                quest = "None";
            }
        }
    }
    if (player.hp <= 0) {
        player.x = 200;
        player.y = 0;
        player.hp = player.maxHp;
        scene = "adventure";
        dNpcs = [];
        if (online) window.mp.leaveDungeon(200, 0);
        grass = [];
        for (var i = 0; i < 10; i += 1) {
            grass.push([random(0, canvas.width) + cam.x, random(0, canvas.height) + cam.y]);
        }
    }
}

function loadDungeon(to) {
    dNpcs = [];
    projectiles = [];
    var seed = Math.floor(Math.random() * 1000000);
    if (typeof initClientDungeon === "function") {
        var dObj = initClientDungeon(to, seed);
        player.x = dObj.spawn.x;
        player.y = dObj.spawn.y;
        cam.x = player.x - canvas.width / 2;
        cam.y = player.y - canvas.height / 2;
        for (var i = 0; i < dObj.encounters.length; i++) {
            var enc = dObj.encounters[i];
            var newNpc = new npc(enc.x, enc.y, enc.type, "enemy");
            newNpc.spawnX = enc.x;
            newNpc.spawnY = enc.y;
            dNpcs.push(newNpc);
        }
        if (dObj.waves && dObj.waves.length > 0) {
            popUps.push(new popUp("Wave 1 / " + dObj.waves.length, canvas.width / 2, canvas.height / 3, 28, 150));
        }
    }
}

// Main game loop
function draw() {
    var nowPerf = typeof performance !== "undefined" ? performance.now() : Date.now();
    frameDt = Math.min(0.05, Math.max(0.0005, (nowPerf - _lastFramePerf) / 1000));
    _lastFramePerf = nowPerf;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    fill(46, 135, 30);
    rect(0, 0, canvas.width, canvas.height);
    var _shk = (typeof getScreenShakeOffset === "function" && (scene === "adventure" || scene.indexOf("Dungeon") !== -1)) ? getScreenShakeOffset() : { x: 0, y: 0 };
    cam.x += _shk.x;
    cam.y += _shk.y;

    switch (scene) {
        case "adventure": {
            setting();

            dungeon(-18550, 0, [120, 105, 75], "Desert Dungeon");
            dungeon(16550, 0, [205, 205, 245], "Snow Dungeon");
            dungeon(0, -19550, [51, 102, 0], "Elf Dungeon");
            dungeon(0, 17550, [255, 102, 0], "Molten Dungeon");

            // World POIs & Fast-Travel Waypoint Obelisks
            if (typeof drawWorldPois === "function") {
                drawWorldPois();
            }

            // Update all overworld NPCs before unified Y-sorted world render
            textAlign("center");
            var isOnlineAdv = window.mp && window.mp.isOnline();
            for (var i = npcs.length - 1; i >= 0; i -= 1) {
                npcs[i].update();
                if (!isOnlineAdv) {
                    for (var j = 0; j < npcs.length; j += 1) {
                        if (i !== j) {
                            npcs[i].collide(npcs[j], i, j);
                        }
                    }
                }
                if (npcs[i].hp <= 0) {
                    var deadA = npcs[i];
                    if (typeof spawnEnemyDeathBurst === "function") {
                        spawnEnemyDeathBurst(deadA.x, deadA.y, deadA.team === "ally" ? [65, 165, 245] : [225, 78, 62], deadA.size || 24);
                    }
                    if (!isOnlineAdv) {
                        var luckAdv = typeof getPlayerRuneBonuses === "function" ? getPlayerRuneBonuses(player).luckGemMult : 1;
                        changeGems(Math.round(deadA.gems * luckAdv));
                        if (typeof GameSFX !== "undefined") GameSFX.playGem();
                        if (deadA.team === "enemy") {
                            if (typeof spawnEnemyLootDrop === "function") spawnEnemyLootDrop(deadA.x, deadA.y, deadA.type, deadA.team);
                            if (typeof recordGameEvent === "function") recordGameEvent("kill", deadA.type);
                        }
                        if (quest[5] === "6" && quest[7] === "S" && quest[8] == "l" && quest[9] == "i" && deadA.type === "Slime Lv. 1") {
                            slimesKilled += 1;
                            quest = "Kill 6 Slimes || " + slimesKilled + "/" + 6;
                            if (slimesKilled >= 6) {
                                quest = "None";
                                slimesKilled = 0;
                                changeGems(350);
                                player.hp = constrain(player.hp + 100, 0, player.maxHp);
                                player.exp += 300;
                                popUps.push(new popUp("Quest Complete", canvas.width / 2 - random(-10, 10), canvas.height / 4 + random(-20, 20), 46, 260));
                                popUps.push(new popUp("+350 Gems", canvas.width / 2 - random(-10, 10), canvas.height / 4 + random(70, 90), 22, 260));
                            }
                        } else if (quest[5] === "1" && quest[6] === "0" && quest[8] == "G" && quest[9] == "o" && quest[10] === "b" && deadA.type === "Goblin") {
                            goblinsKilled += 1;
                            quest = "Kill 10 Goblins || " + goblinsKilled + "/" + 10;
                            if (goblinsKilled >= 10) {
                                quest = "None";
                                goblinsKilled = 0;
                                changeGems(2500);
                                player.exp += 2500;
                                player.hp = constrain(player.hp + 200, 0, player.maxHp);
                                popUps.push(new popUp("Quest Complete", canvas.width / 2 - random(-10, 10), canvas.height / 4 + random(-20, 20), 46, 260));
                                popUps.push(new popUp("+2500 Gems", canvas.width / 2 - random(-10, 10), canvas.height / 4 + random(70, 90), 22, 260));
                            }
                        }
                        if (deadA.team === "enemy") {
                            player.exp += deadA.exp;
                        }
                    }
                    npcs.splice(i, 1);
                }
            }

            // Unified Y-Sorted World Render Pass!
            // Sorts ALL village walls, buildings, landmarks, rocks/ores, tree trunks,
            // NPCs, remote players & local player back-to-front by Y, then draws canopies & drops on top!
            var usedUnifiedSort = false;
            if (typeof drawAdventureWorldSorted === "function") {
                var advRemotes = (window.mp && typeof window.mp.getRemotePlayers === "function")
                    ? window.mp.getRemotePlayers("adventure")
                    : [];
                drawAdventureWorldSorted(npcs, advRemotes, player);
                usedUnifiedSort = true;
            } else {
                if (typeof drawWorldBase === "function") drawWorldBase();
                for (var ni = 0; ni < npcs.length; ni++) {
                    if (npcs[ni].x - cam.x >= -npcs[ni].size && npcs[ni].y - cam.y >= -npcs[ni].size && npcs[ni].x - cam.x <= canvas.width + npcs[ni].size && npcs[ni].y - cam.y <= canvas.height + npcs[ni].size) {
                        npcs[ni].draw();
                    }
                }
                if (window.mp) window.mp.drawRemotePlayers(scene);
            }

            for (var pi = projectiles.length - 1; pi >= 0; pi -= 1) {
                projectiles[pi].draw();
                projectiles[pi].update();
                projectiles[pi].collide(player);
                for (var pj = 0; pj < npcs.length; pj += 1) {
                    projectiles[pi].collide(npcs[pj]);
                }
                if (projectiles[pi].life <= 0) {
                    projectiles.splice(pi, 1);
                }
            }
            if (typeof drawNpcHealRings === "function") drawNpcHealRings();
            if (typeof updateAndDrawCombatVfx === "function") updateAndDrawCombatVfx();
            if (typeof updateAndDrawCampfireHealing === "function") updateAndDrawCampfireHealing();
            if (typeof drawWorldSpeechBubbles === "function") drawWorldSpeechBubbles();
            if (typeof updateAndDrawAtmosphere === "function") updateAndDrawAtmosphere();
            if (typeof updateExplorerProgress === "function") updateExplorerProgress();

            // Village Hub Interactions (Classic 4 + New Merchant, Storage Chest, Skill Master & Bounty Board!)
            var modalBlock = _isAnyGameModalBlocking();
            if (!modalBlock) {
                if (dist(100, 80, player.x, player.y) < 100 && !talking) {
                    textAlign("center");
                    fill(0, 0, 0);
                    text("Spacebar to talk to Bob the Guard", canvas.width / 2, canvas.height - 30, 28);
                    if (keys[32]) {
                        keys[32] = false;
                        talking = true;
                        if (player.upgrades < 6) talkingTo = "Gaurd 1";
                        else if (player.upgrades < 12) talkingTo = "Gaurd 2";
                        else talkingTo = "Gaurd 3";
                    }
                } else if (dist(350, 80, player.x, player.y) < 100) {
                    textAlign("center");
                    fill(0, 0, 0);
                    text("Spacebar to shop with Todd (Potions & Armor)", canvas.width / 2, canvas.height - 30, 28);
                    if (keys[32]) { keys[32] = false; scene = "shop"; }
                } else if (dist(100, -220, player.x, player.y) < 100) {
                    textAlign("center");
                    fill(0, 0, 0);
                    text("Spacebar to imbue with Zeminia (Runes & Magic)", canvas.width / 2, canvas.height - 30, 28);
                    if (keys[32]) { keys[32] = false; scene = "enchant"; }
                } else if (dist(350, -220, player.x, player.y) < 100) {
                    textAlign("center");
                    fill(0, 0, 0);
                    var blkPrompt = "Spacebar to forge with Bliskana (Blacksmith)";
                    if (player.blacksmithJob && Date.now() >= player.blacksmithJob.finishAt) {
                        blkPrompt = "Spacebar to collect " + player.blacksmithJob.itemId + " from Bliskana!";
                    }
                    text(blkPrompt, canvas.width / 2, canvas.height - 30, 28);
                    if (keys[32]) { keys[32] = false; scene = "swordShop"; }
                } else if (dist(-95, -220, player.x, player.y) < 105) {
                    textAlign("center");
                    fill(0, 0, 0);
                    text("Spacebar to sell gear at Village Merchant", canvas.width / 2, canvas.height - 30, 28);
                    if (keys[32]) { keys[32] = false; scene = "merchant"; }
                } else if (dist(575, -220, player.x, player.y) < 105) {
                    textAlign("center");
                    fill(0, 0, 0);
                    text("Spacebar to open Storage Chest", canvas.width / 2, canvas.height - 30, 28);
                    if (keys[32]) { keys[32] = false; scene = "storage"; }
                } else if (dist(575, 80, player.x, player.y) < 105) {
                    textAlign("center");
                    fill(0, 0, 0);
                    text("Spacebar to learn books from Skill Master", canvas.width / 2, canvas.height - 30, 28);
                    if (keys[32]) { keys[32] = false; scene = "skillShop"; }
                } else if (dist(-95, 80, player.x, player.y) < 105) {
                    textAlign("center");
                    fill(0, 0, 0);
                    var bReady = typeof hasClaimableBounty === "function" && hasClaimableBounty();
                    text(bReady ? "Spacebar to claim Bounty Board Rewards (!)" : "Spacebar to inspect Bounty Board", canvas.width / 2, canvas.height - 30, 28);
                    if (keys[32]) {
                        keys[32] = false;
                        if (typeof journalOpen !== "undefined") {
                            journalOpen = true;
                            if (typeof journalTab !== "undefined") journalTab = "bounties";
                        }
                    }
                }
            }

            // Player update + HUD (skip duplicate world sprite if drawAdventureWorldSorted already drew it!)
            player.draw(usedUnifiedSort);

            textAlign("center");
            for (var pui = popUps.length - 1; pui >= 0; pui -= 1) {
                popUps[pui].draw();
                popUps[pui].update();
                if (popUps[pui].lifeTime <= 0) {
                    popUps.splice(pui, 1);
                }
            }
            cam = {
                x: lerp(cam.x, player.x - canvas.width / 2, 0.04),
                y: lerp(cam.y, player.y - canvas.height / 2, 0.04)
            };
            if (player.hp <= 0) {
                player.x = 200;
                player.y = 0;
                player.hp = player.maxHp;
            }
            if (!isOnlineAdv) {
                spawn();
            }
            if (talking) {
                fill(0, 0, 0);
                rect(canvas.width / 2 - 503, canvas.height / 2 - 203, 1006, 406.5);
                fill(60, 60, 60);
                rect(canvas.width / 2 - 500, canvas.height / 2 - 200, 1000, 400);
                fill(0, 0, 0);
                rect(canvas.width / 2 - 500, canvas.height / 2 - 200, 1000, 39);
                fill(70, 70, 70);
                rect(canvas.width / 2 - 500, canvas.height / 2 - 200, 1000, 36);
                fill(0, 0, 0);
                rect(canvas.width / 2 - 500, canvas.height / 2 + 141, 1000, 59);
                button(canvas.width / 2 + 470, canvas.height / 2 - 195, 25, 25, [70, 70, 70], function() {
                    talking = false;
                    dialougeLayer = 1;
                }, ["X", 20]);
                fill(65, 65, 65);
                rect(canvas.width / 2 - 500, canvas.height / 2 + 144, 1000, 56);
                if (talkingTo === "Gaurd 1" || talkingTo === "Gaurd 2" || talkingTo === "Gaurd 3" || talkingTo === "Gaurd 4") {
                    button(canvas.width / 2 - 490, canvas.height / 2 + 150, 90, 44, [80, 80, 80], function() {
                        talkingTo = "Gaurd 1";
                    }, ["Quest 1", 20]);
                    if (player.upgrades >= 6) {
                        button(canvas.width / 2 - 390, canvas.height / 2 + 150, 90, 44, [80, 80, 80], function() {
                            talkingTo = "Gaurd 2";
                        }, ["Quest 2", 20]);
                    }
                    if (player.upgrades >= 12) {
                        button(canvas.width / 2 - 290, canvas.height / 2 + 150, 90, 44, [80, 80, 80], function() {
                            talkingTo = "Gaurd 3";
                        }, ["Quest 3", 20]);
                    }
                }
                fill(0, 0, 0);
                textAlign("left");
                text(dialouges[talkingTo][dialougeLayer.toString()].says, canvas.width / 2 - 455, canvas.height / 2 - 170, 30);
                for (var di = 0; di < dialouges[talkingTo][dialougeLayer.toString()].canSay.length; di += 1) {
                    button(canvas.width / 2 - 475, canvas.height / 2 - 150 + di * 55, 250, 40, [50, 50, 50], function() {
                        if (dialouges[talkingTo][dialougeLayer.toString()].canSay[di][1] === "next") {
                            dialougeLayer += 1;
                        } else if (dialouges[talkingTo][dialougeLayer.toString()].canSay[di][1] === "exit") {
                            talking = false;
                            dialougeLayer = 1;
                        } else if (dialouges[talkingTo][dialougeLayer.toString()].canSay[di][1] === "q1") {
                            quest = "Kill 6 Slimes";
                            slimesKilled = 0;
                            goblinsKilled = 0;
                            ghostsKilled = 0;
                            talking = false;
                            dialougeLayer = 1;
                        } else if (dialouges[talkingTo][dialougeLayer.toString()].canSay[di][1] === "q2") {
                            quest = "Kill 10 Goblins";
                            slimesKilled = 0;
                            goblinsKilled = 0;
                            ghostsKilled = 0;
                            talking = false;
                            dialougeLayer = 1;
                        } else if (dialouges[talkingTo][dialougeLayer.toString()].canSay[di][1] === "q3") {
                            quest = "Clear 3 Doungens";
                            slimesKilled = 0;
                            goblinsKilled = 0;
                            ghostsKilled = 0;
                            talking = false;
                            dialougeLayer = 1;
                        }
                    }, [dialouges[talkingTo][dialougeLayer.toString()].canSay[di][0], 20]);
                }
            }

            // Subtle compass pointers
            fill(0, 0, 0, 0.72);
            textAlign("center");
            text("Village", canvas.width / 2 - cos(atan2(player.y - 15, player.x - 195)) * 400, canvas.height / 2 - sin(atan2(player.y - 15, player.x - 195)) * 200, 14);
            text("Desert Dungeon", canvas.width / 2 - cos(atan2(player.y - 0, player.x + 18550)) * 200, canvas.height / 2 - sin(atan2(player.y - 0, player.x + 18550)) * 200 + 7.5, 14);
            text("Snow Dungeon", canvas.width / 2 - cos(atan2(player.y - 0, player.x - 16550)) * 200, canvas.height / 2 - sin(atan2(player.y - 0, player.x - 16550)) * 200 + 7.5, 14);
            text("Molten Dungeon", canvas.width / 2 - cos(atan2(player.y - 17550, player.x + 0)) * 200, canvas.height / 2 - sin(atan2(player.y - 17550, player.x + 0)) * 200 + 7.5, 14);
            text("Elf Dungeon", canvas.width / 2 - cos(atan2(player.y + 19550, player.x + 0)) * 200, canvas.height / 2 - sin(atan2(player.y + 19550, player.x + 0)) * 200 + 7.5, 14);
            break;
        }
        case "shop":
            if (typeof drawPotionShopScene === "function") drawPotionShopScene();
            break;
        case "enchant":
            if (typeof drawMagicShopScene === "function") drawMagicShopScene();
            break;
        case "swordShop":
            if (typeof drawBlacksmithScene === "function") drawBlacksmithScene();
            break;
        case "merchant":
            if (typeof drawMerchantScene === "function") drawMerchantScene();
            break;
        case "storage":
            if (typeof drawStorageScene === "function") drawStorageScene();
            break;
        case "skillShop":
            if (typeof drawSkillShopScene === "function") drawSkillShopScene();
            break;
        case "Desert Dungeon":
        case "Snow Dungeon":
        case "Elf Dungeon":
        case "Molten Dungeon":
            if (typeof drawActiveDungeonScene === "function") drawActiveDungeonScene(scene);
            break;
        case "spellbook":
            if (typeof drawSpellBookScene === "function") drawSpellBookScene();
            break;
    }

    cam.x -= _shk.x;
    cam.y -= _shk.y;

    // ---------------------------------------------------------
    // DECLUTTERED TOP-RIGHT HUD (4 CRISP BUTTONS ONLY:
    // Skills, Inventory, Skill Tree, Settings — NO junk Map/Bounties/SFX buttons!)
    // ---------------------------------------------------------
    if (scene == "spellbook") {
        if ((typeof spellEquipPopupOpen === "undefined" || !spellEquipPopupOpen) && !skillTreeOpen) {
            button(canvas.width - 110, 10, 100, 44, [100, 100, 100], function() {
                if (typeof spellEquipPopupOpen !== "undefined") spellEquipPopupOpen = false;
                scene = lastS || "adventure";
            }, ["Exit", 17]);
        }
    } else {
        var inPlayableScene = (scene === "adventure" || scene === "Desert Dungeon" || scene === "Snow Dungeon" || scene === "Elf Dungeon" || scene === "Molten Dungeon");
        if (inPlayableScene && !_isAnyGameModalBlocking()) {
            var invKeyLbl = typeof getKeybindLabel === "function" ? getKeybindLabel("inventory") : "I";
            var skKeyLbl  = typeof getKeybindLabel === "function" ? getKeybindLabel("skills") : "K";
            button(canvas.width - 110, 10, 100, 42, [84, 88, 102], function() {
                if (typeof cancelInventoryDrag === "function") cancelInventoryDrag();
                inventoryOpen = false;
                skillTreeOpen = false;
                if (typeof mapOpen !== "undefined") mapOpen = false;
                if (typeof spellEquipPopupOpen !== "undefined") spellEquipPopupOpen = false;
                lastS = scene;
                scene = "spellbook";
            }, ["Skills", 16]);
            button(canvas.width - 110, 62, 100, 40, [84, 88, 102], function() {
                if (inventoryOpen && typeof cancelInventoryDrag === "function") cancelInventoryDrag();
                inventoryOpen = !inventoryOpen;
                if (inventoryOpen) { skillTreeOpen = false; if (typeof mapOpen !== "undefined") mapOpen = false; }
            }, ["Bag [" + invKeyLbl + "]", 14]);
            var spCount = player.skillPoints || 0;
            button(canvas.width - 110, 112, 100, 40, spCount > 0 ? [45, 138, 62] : [84, 88, 102], function() {
                if (typeof cancelInventoryDrag === "function") cancelInventoryDrag();
                inventoryOpen = false;
                if (typeof mapOpen !== "undefined") mapOpen = false;
                skillTreeOpen = !skillTreeOpen;
            }, [spCount > 0 ? ("Tree (+" + spCount + ")") : ("Tree [" + skKeyLbl + "]"), 14]);
            button(canvas.width - 110, 162, 100, 36, [66, 72, 86], function() {
                if (typeof cancelInventoryDrag === "function") cancelInventoryDrag();
                inventoryOpen = false;
                skillTreeOpen = false;
                if (typeof mapOpen !== "undefined") mapOpen = false;
                if (typeof settingsOpen !== "undefined") settingsOpen = !settingsOpen;
            }, ["Settings", 14]);
        }
    }

    // Minimap (IS the Map button!), Day/Night Badge, POI Banner, Modals & Overlays
    if (typeof drawCornerMinimap === "function") drawCornerMinimap();
    if (typeof drawTimeOfDayBadge === "function") drawTimeOfDayBadge();
    if (typeof drawPoiBanner === "function") drawPoiBanner();
    if (typeof drawInventoryOverlay === "function") drawInventoryOverlay();
    if (typeof drawSkillTreeOverlay === "function") drawSkillTreeOverlay();
    if (typeof drawWorldMapOverlay === "function") drawWorldMapOverlay();
    if (typeof drawSocialHudAndOverlays === "function") drawSocialHudAndOverlays();
    if (typeof drawSettingsOverlay === "function") drawSettingsOverlay();
    if (typeof drawClassSelectOverlay === "function") drawClassSelectOverlay();

    var hideCornerHud = (
        scene === "swordShop" || scene === "spellbook" || scene === "shop" ||
        scene === "enchant" || scene === "merchant" || scene === "storage" || scene === "skillShop"
    );
    if (window.mp) {
        window.mp.tick(player, scene);
        if (!hideCornerHud) {
            window.mp.drawHUD();
        }
    }
    clicked = false;
    mouseJustPressed = false;
    mouseJustReleased = false;
    gemCounter = lerp(gemCounter, gems, 0.05);
    if (!hideCornerHud) {
        fill(10, 5, 7);
        textAlign("left");
        text("Gems: " + round(gemCounter) + "   Lv. " + round(player.lvl), 10, 32, 20);
        if (quest && quest !== "None") {
            text("Quest: " + quest, 10, 54, 17);
        }
        text("Pos: " + round(player.x / 10) + ", " + round(player.y / 10), 10, quest && quest !== "None" ? 74 : 54, 16);
        if (player.blacksmithJob) {
            var blkRem = Math.max(0, player.blacksmithJob.finishAt - Date.now());
            var blkY = quest && quest !== "None" ? 96 : 76;
            if (blkRem > 0) {
                fill(140, 65, 10);
                text("Forge: " + player.blacksmithJob.itemId + " (" + Math.ceil(blkRem / 1000) + "s)", 10, blkY, 16);
            } else {
                fill(10, 110, 20);
                text("Forge Ready: " + player.blacksmithJob.itemId + "!", 10, blkY, 16);
            }
        }
    }

    if (frameCount % 500 === 0) {
        localStorage.setItem("x", parseInt(player.x, 10));
        localStorage.setItem("y", parseInt(player.y, 10));
        localStorage.setItem("hp", parseInt(player.hp, 10));
        localStorage.setItem("maxHp", parseInt(player.maxHp, 10));
        localStorage.setItem("mana", parseInt(player.mana, 10));
        localStorage.setItem("maxMana", parseInt(player.maxMana, 10));
        localStorage.setItem("manaRegen", player.manaRegen);
        localStorage.setItem("maxStamina", parseInt(player.maxStamina, 10));
        localStorage.setItem("stamina", parseInt(player.stamina, 10));
        localStorage.setItem("staminaRegen", player.staminaRegen);
        localStorage.setItem("lvl", parseInt(player.lvl, 10));
        localStorage.setItem("exp", parseInt(player.exp, 10));
        localStorage.setItem("strength", parseInt(player.strength, 10));
        localStorage.setItem("hpRegen", player.hpRegen);
        localStorage.setItem("atkE", player.atkE);
        localStorage.setItem("atkC", player.atkC);
        localStorage.setItem("atkF", player.atkF);
        localStorage.setItem("atkQ", player.atkQ);
        localStorage.setItem("spd", player.spd);
        localStorage.setItem("bandagesT1", bandagesT1);
        localStorage.setItem("manaPotionT1", manaPotionT1);
        localStorage.setItem("weponDamage", player.weponDamage);
        localStorage.setItem("wepon", player.wepon);
        localStorage.setItem("reload", player.reload);
        localStorage.setItem("weponCollision", player.weponCollision);
        localStorage.setItem("armor", player.armor);
        localStorage.setItem("armorPoint", player.armorPoint);
        localStorage.setItem("inventory", player.inventory);
        localStorage.setItem("upgrades", player.upgrades);
        localStorage.setItem("upgradeOn", player.upgradeOn);
        localStorage.setItem("owned", owns);
        localStorage.setItem("version", version);
        localStorage.setItem("spellInventory", player.spellInventory);
        if (typeof savePlayerInventoryState === "function") savePlayerInventoryState(player);
        if (typeof savePlayerSkillState === "function") savePlayerSkillState(player);
    }

    slimes = 0;
    Goblins = 0;
    orcs = 0;
    elves = 0;
    yetis = 0;
    ghosts = 0;
    allySlimes = 0;
    GoblinBoss = 0;
    rockPeople = 0;
    rockGiants = 0;
    kingSlimes = 0;
    snowmen = 0;
    guards = 0;
    moltenMonsters = 0;
    swordElves = 0;
    forestBeetles = 0;
    treants = 0;
    forestDruids = 0;
    itemCoolDown -= 1;
    frameCount += 1;
    eD = 0;
}

if (typeof addItemToPlayerInventory === "function") {
    if (bandagesT1 > 0) {
        addItemToPlayerInventory(player, "Bandage", bandagesT1, true);
        bandagesT1 = 0;
        localStorage.setItem("bandagesT1", 0);
    }
    if (manaPotionT1 > 0) {
        addItemToPlayerInventory(player, "Mana Potion", manaPotionT1, true);
        manaPotionT1 = 0;
        localStorage.setItem("manaPotionT1", 0);
    }
    if (!localStorage.getItem("starterPotionsGiven")) {
        addItemToPlayerInventory(player, "Bandage", 2, true);
        localStorage.setItem("starterPotionsGiven", "1");
    }
}
if (typeof generateLocalWorldNodes === "function") {
    generateLocalWorldNodes();
}
if (window.mp) {
    window.mp.connect();
}
start();
