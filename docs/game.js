
// pop up function
function popUp(txt, x, y, size, lifetime) {
    this.txt = txt;
    this.x = x;
    this.y = y;
    this.aX = (random(-100, 100)/100);
    this.aY = (random(0, 700)/100);
    this.size = size;
    this.lifeTime = lifetime
};
popUp.prototype.draw = function() {
    fill(25, 25, 25, this.lifeTime/100);
    text(this.txt, this.x, this.y, this.size);
};
popUp.prototype.update = function() {
    this.lifeTime-=1;
    this.y-=this.aY;
    this.x+=this.aX;
    this.aX*=0.95;
    this.aY*=0.95;
};

// rectangular button
function button(x, y, w, h, col, d, txt) {
    fill(0, 0, 0);
    rect(x - 3, y - 3, w + 6, h + 6);
    if(mouseX > x && mouseY > y && mouseX < x + w && mouseY < y + h) {
        fill(col[0] + 10, col[1] + 10, col[2] + 10)
        if(clicked) {
            d();
        }
    } else {
        fill(col[0], col[1], col[2])
    }
    rect(x, y, w, h);
    fill(255, 255, 255);
    textAlign("center")
    text(txt[0], x + w/2, y + h/2 + txt[1]/2 - 3, txt[1]);
};

function spellButton(x, y, inv, name, cost) {
  if(player.spellInventory[inv] == "None") {
      button((canvas.width/2 * x) + 20, 150 + (70 * y), canvas.width/2 - 35, 50, [102, 51, 0], function() {
          if(gems >= cost) {
              changeGems(-cost)
              popUps.push(new popUp("Skill Learned", canvas.width/2 - random(-canvas.width/3, canvas.width/3), canvas.height/2 + random(-canvas.height/3, canvas.height/3), 50, 300))
              player.spellInventory[inv] = name;
              buy.play();
          }
      }, [name + " [" + cost + " Gems]", 20]);
    } else {
      button((canvas.width/2 * x) + 20, 150 + (70 * y), canvas.width/2 - 35, 50, [102, 51, 0], function() {
        popUps.push(new popUp("Skill Already Learned", canvas.width/2 - random(-canvas.width/3, canvas.width/3), canvas.height/2 + random(-canvas.height/3, canvas.height/3), 50, 300))
        player.spellInventory[inv] = name;
      }, [name + " [LEARNED]", 20]);
    }
}
// collision function
function collisionRect(x, y, w, h, t) {
  if(t.x + t.size > x && t.x - t.size < x + w && t.y + t.size > y && t.y - t.size < y + h) {
      t.x -= t.aX;
      t.y -= t.aY;
      if(!(t.x + t.size < x + t.spd * 2 || t.x - t.size > x + w - t.spd * 2)) {
          if(t.y < y + h/2) {
              t.y = y - t.size;
          } else {
              t.y = y + h + t.size;
          }
      }
      if(!(t.y + t.size < y + t.spd * 2 || t.y - t.size > y + h - t.spd * 2)) {
          if(t.x < x + w/2) {
              t.x = x - t.size;
          } else {
              t.x = x + w + t.size;
          }
      }
  }
}
function collideRect(x, y, w, h, t, loop) {
    if(loop) {
      for(let i = 0; i < t.length; i++) {
        collisionRect(x, y, w, h, t[i])
      }
    } else {
      collisionRect(x, y, w, h, t)
    }
};
for(var i = 0; i < 10; i+=1) {
    grass.push([random(0, canvas.width) + cam.x, random(0, canvas.height) + cam.y])
}
function wall(x, y, w, h) {
  rect(x - cam.x, y - cam.y, w, h);
  collideRect(x, y, w, h, player);
  collideRect(x, y, w, h, dNpcs, true);
  collideRect(x, y, w, h, npcs, true)
}
function tpingblock(x, y, w, h, t) {
  if(t.x > x && t.x < x + w && t.y > y && t.y < y + h) {
      t.inDungeon = true;
  }
}
function tpblock(x, y, w, h) {
  //fill(0, 0, 0)
  tpingblock(x, y, w, h, player)
  for(let i = 0; i < dNpcs.length; i++) {
    tpingblock(x, y, w, h, dNpcs[i])
  }
  for(let i = 0; i < npcs.length; i++) {
    tpingblock(x, y, w, h, npcs[i])
  }
}
var CLIENT_DUNGEON_REWARDS = {
  "Desert Dungeon": { gems: 1500,  exp: 600,   exitX: -18550, exitY: 0 },
  "Snow Dungeon":   { gems: 4500,  exp: 1800,  exitX: 16550,  exitY: 0 },
  "Elf Dungeon":    { gems: 12000, exp: 4500,  exitX: 0,      exitY: -19550 },
  "Molten Dungeon": { gems: 30000, exp: 12000, exitX: 0,      exitY: 17550 }
};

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
  if(dist(x, y + 50, player.x, player.y) < 200 && !inventoryOpen && !skillTreeOpen) {
      textAlign("center");
      fill(0, 0, 0);
      text("Spacebar to enter " + to, canvas.width/2, canvas.height - 30, 30);
      if(keys[32]) {
          scene = to;
          dNpcs = [];
          projectiles = [];
          if(window.mp && window.mp.isOnline()) {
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
  for(var i = dNpcs.length - 1; i >= 0; i-=1) {
      if(dNpcs[i].x - cam.x >= -dNpcs[i].size - 160 && dNpcs[i].y - cam.y >= -dNpcs[i].size - 160 && dNpcs[i].x - cam.x <= canvas.width + dNpcs[i].size + 160 && dNpcs[i].y - cam.y <= canvas.height + dNpcs[i].size + 160) {
          dNpcs[i].draw();
      }
      dNpcs[i].update();
      if(!online) {
          for(var j = 0; j < dNpcs.length; j+=1) {
              if(i !== j) {
                  dNpcs[i].collide(dNpcs[j], i, j);
              }
          }
      }
      if(dNpcs[i].hp <= 0) {
          var deadD = dNpcs[i];
          if(typeof spawnEnemyDeathBurst === "function") {
              spawnEnemyDeathBurst(deadD.x, deadD.y, deadD.team === "ally" ? [65, 165, 245] : [225, 78, 62], deadD.size || 24);
          }
          if(!online) {
              var luckM = typeof getPlayerRuneBonuses === "function" ? getPlayerRuneBonuses(player).luckGemMult : 1;
              changeGems(Math.round(deadD.gems * luckM));
              if(typeof GameSFX !== "undefined") GameSFX.playGem();
              if(deadD.team === "enemy") {
                  player.exp += deadD.exp;
                  if(typeof spawnEnemyLootDrop === "function") spawnEnemyLootDrop(deadD.x, deadD.y, deadD.type, deadD.team);
                  if(typeof recordGameEvent === "function") recordGameEvent("kill", deadD.type);
              }
          }
          dNpcs.splice(i, 1);
          continue;
      }
      if(dNpcs[i].team === "enemy") {
          remainingEnemies += 1;
      }
  }
  for(var i = projectiles.length - 1; i >= 0; i-=1) {
      projectiles[i].draw();
      projectiles[i].update();
      for(var j = 0; j < dNpcs.length; j+=1) {
          projectiles[i].collide(dNpcs[j]);
      }
      projectiles[i].collide(player);
      if(projectiles[i].life <= 0) {
          projectiles.splice(i, 1);
      }
  }
  textAlign("center");
  for(var i = popUps.length - 1; i >= 0; i-=1) {
      popUps[i].draw();
      popUps[i].update();
      if(popUps[i].lifeTime <= 0) {
          popUps.splice(i, 1);
      }
  }
  if(typeof drawNpcHealRings === "function") {
      drawNpcHealRings();
  }
  if(typeof updateAndDrawCombatVfx === "function") {
      updateAndDrawCombatVfx();
  }
  if(window.mp) {
      window.mp.drawRemotePlayers(scene);
  }
  if(typeof drawWorldSpeechBubbles === "function") {
      drawWorldSpeechBubbles();
  }
  player.draw();
  cam = {
      x: lerp(cam.x, player.x - canvas.width/2, 0.05),
      y: lerp(cam.y, player.y - canvas.height/2, 0.05),
  };
  var hasMoreWaves = typeof hasMoreSoloWaves === "function" && hasMoreSoloWaves();
  if(!online && remainingEnemies === 0 && !hasMoreWaves) {
      var rew = CLIENT_DUNGEON_REWARDS[scene] || { gems: 1500, exp: 600, exitX: 200, exitY: 0 };
      player.x = rew.exitX;
      player.y = rew.exitY;
      popUps.push(new popUp("Dungeon Cleared [+" + rew.gems + " Gems]", canvas.width/2 - random(-canvas.width/6, canvas.width/6), canvas.height/2 + random(-canvas.height/6, canvas.height/6), 44, 280));
      changeGems(rew.gems);
      player.exp += rew.exp;
      if(typeof recordGameEvent === "function") recordGameEvent("dungeon_clear", scene);
      if(typeof GameSFX !== "undefined") GameSFX.playAchievement();
      scene = "adventure";
      dNpcs = [];
      grass = [];
      for(var i = 0; i < 10; i+=1) {
          grass.push([random(0, canvas.width) + cam.x, random(0, canvas.height) + cam.y]);
      }
      if(quest[0] == "C" && quest[1] == "l" && quest[6] == "3" && quest[8] == "D" && quest[9] == "o") {
          doungensCleared += 1;
          quest = "Clear 3 Doungens: " + doungensCleared + "/3";
          if(doungensCleared >= 3) {
              popUps.push(new popUp("Quest Complete [+15000 Gems]", canvas.width/2 - random(-canvas.width/6, canvas.width/6), canvas.height/2 + random(-canvas.height/6, canvas.height/6), 44, 280));
              changeGems(15000);
              player.exp += 5000;
              quest = "None";
          }
      }
  }
  if(player.hp <= 0) {
      player.x = 200;
      player.y = 0;
      player.hp = player.maxHp;
      scene = "adventure";
      dNpcs = [];
      if(online) window.mp.leaveDungeon(200, 0);
      grass = [];
      for(var i = 0; i < 10; i+=1) {
          grass.push([random(0, canvas.width) + cam.x, random(0, canvas.height) + cam.y]);
      }
  }
}

function loadDungeon(to) {
  dNpcs = [];
  projectiles = [];
  var seed = Math.floor(Math.random() * 1000000);
  if(typeof initClientDungeon === "function") {
      var dObj = initClientDungeon(to, seed);
      player.x = dObj.spawn.x;
      player.y = dObj.spawn.y;
      cam.x = player.x - canvas.width / 2;
      cam.y = player.y - canvas.height / 2;
      for(var i = 0; i < dObj.encounters.length; i++) {
          var enc = dObj.encounters[i];
          var newNpc = new npc(enc.x, enc.y, enc.type, "enemy");
          newNpc.spawnX = enc.x;
          newNpc.spawnY = enc.y;
          dNpcs.push(newNpc);
      }
      if(dObj.waves && dObj.waves.length > 0) {
          popUps.push(new popUp("Wave 1 / " + dObj.waves.length, canvas.width / 2, canvas.height / 3, 28, 150));
      }
  }
}
// enery thing
function draw() {
    var nowPerf = typeof performance !== "undefined" ? performance.now() : Date.now();
    frameDt = Math.min(0.05, Math.max(0.0005, (nowPerf - _lastFramePerf) / 1000));
    _lastFramePerf = nowPerf;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    fill(46, 135, 30)
    rect(0, 0, canvas.width, canvas.height)
    var _shk = (typeof getScreenShakeOffset === "function" && (scene === "adventure" || scene.indexOf("Dungeon") !== -1)) ? getScreenShakeOffset() : { x: 0, y: 0 };
    cam.x += _shk.x;
    cam.y += _shk.y;
    switch(scene) {
        case "adventure":
            setting();

            dungeon(-18550, 0, [120, 105, 75], "Desert Dungeon")
            
            dungeon(16550, 0, [205, 205, 245], "Snow Dungeon")

            dungeon(0, -19550, [51, 102, 0], "Elf Dungeon")

            dungeon(0, 17550, [255, 102, 0], "Molten Dungeon")

            // World POIs (Goblin Camps, Wolf Dens, Oasis, Watchtower, Moonwell Grove, Obsidian Forge)
            if(typeof drawWorldPois === "function") {
                drawWorldPois();
            }

            // Unified village walls, buildings, trees, rocks & ores (collision + behind-transparency)
            if(typeof drawWorldBase === "function") {
                drawWorldBase();
            }

            if(dist(100, 80, player.x, player.y) < 100 && !talking) {
                textAlign("center")
                fill(0, 0, 0);
                text("Spacebar to talk to Bob the Gaurd", canvas.width/2, canvas.height - 30, 30)
                if(keys[32]) {
                    talking = true;
                    if(player.upgrades < 6) {
                        talkingTo = "Gaurd 1";
                    } else if(player.upgrades < 12) {
                        talkingTo = "Gaurd 2";
                    } else {
                        talkingTo = "Gaurd 3";
                    }
                }
            } 

            if(dist(350, 80, player.x, player.y) < 100) {
                textAlign("center")
                fill(0, 0, 0);
                text("Spacebar to buy with Todd", canvas.width/2, canvas.height - 30, 30)
                if(keys[32]) {
                    scene = "shop"
                }
            }

            if(dist(100, -220, player.x, player.y) < 100) {
                textAlign("center")
                fill(0, 0, 0);
                text("Spacebar to buy with Zeminia", canvas.width/2, canvas.height - 30, 30)
                if(keys[32]) {
                    scene = "enchant"
                }
            }

            if(dist(350, -220, player.x, player.y) < 100) {
                textAlign("center")
                fill(0, 0, 0);
                var blkPrompt = "Spacebar to talk to Bliskana (Blacksmith)";
                if(player.blacksmithJob && Date.now() >= player.blacksmithJob.finishAt) {
                    blkPrompt = "Spacebar to collect " + player.blacksmithJob.itemId + " from Bliskana!";
                }
                text(blkPrompt, canvas.width/2, canvas.height - 30, 30)
                if(keys[32]) {
                    scene = "swordShop"
                }
            }
            textAlign("center")
            var isOnlineAdv = window.mp && window.mp.isOnline();
            for(var i = npcs.length - 1; i >= 0; i-=1) {
                if(npcs[i].x - cam.x >= -npcs[i].size && npcs[i].y - cam.y >= -npcs[i].size && npcs[i].x - cam.x <= canvas.width + npcs[i].size && npcs[i].y - cam.y <= canvas.height + npcs[i].size) {
                    npcs[i].draw();
                }
                npcs[i].update();
                if(!isOnlineAdv) {
                    for(var j = 0; j < npcs.length; j+=1) {
                        if(i !== j) {
                            npcs[i].collide(npcs[j], i, j)
                        }
                    }
                }
                if(npcs[i].hp <= 0) {
                    var deadA = npcs[i];
                    if(typeof spawnEnemyDeathBurst === "function") {
                        spawnEnemyDeathBurst(deadA.x, deadA.y, deadA.team === "ally" ? [65, 165, 245] : [225, 78, 62], deadA.size || 24);
                    }
                    if(!isOnlineAdv) {
                        var luckAdv = typeof getPlayerRuneBonuses === "function" ? getPlayerRuneBonuses(player).luckGemMult : 1;
                        changeGems(Math.round(deadA.gems * luckAdv));
                        if(typeof GameSFX !== "undefined") GameSFX.playGem();
                        if(deadA.team === "enemy") {
                            if(typeof spawnEnemyLootDrop === "function") spawnEnemyLootDrop(deadA.x, deadA.y, deadA.type, deadA.team);
                            if(typeof recordGameEvent === "function") recordGameEvent("kill", deadA.type);
                        }
                        if(quest[5] === "6" && quest[7] === "S" && quest[8] == "l" && quest[9] == "i" && npcs[i].type === "Slime Lv. 1") {
                            slimesKilled+=1;
                            quest = "Kill 6 Slimes || " + slimesKilled + "/" + 6
                            if(slimesKilled >= 6) {
                                quest = "None";
                                slimesKilled = 0;
                                changeGems(250);
                                player.hp = constrain(player.hp + 100, 0, player.maxHp);
                                player.exp += 150;
                                popUps.push(new popUp("Quest Complete", canvas.width/2 - random(-10, 10), canvas.height/4 + random(-20, 20), 
 50, 300))
                                popUps.push(new popUp("+250 Gems", canvas.width/2 - random(-10, 10), canvas.height/4 + random(70, 90), 
 20, 300))
                            }
                        } else if(quest[5] === "1" && quest[6] === "0" && quest[8] == "G" && quest[9] === "o" && quest[10] === "b" && npcs[i].type === "Goblin") {
                            goblinsKilled+=1;
                            quest = "Kill 10 Goblins || " + goblinsKilled + "/" + 10
                            if(goblinsKilled >= 10) {
                                quest = "None";
                                goblinsKilled = 0;
                                changeGems(1200);
                                player.exp += 500;
                                player.hp = constrain(player.hp + 200, 0, player.maxHp);
                                popUps.push(new popUp("Quest Complete", canvas.width/2 - random(-10, 10), canvas.height/4 + random(-20, 20), 
 50, 300))
                                popUps.push(new popUp("+1200 Gems", canvas.width/2 - random(-10, 10), canvas.height/4 + random(70, 90), 
 20, 300))
                            }
                        }
                        if(npcs[i].team === "enemy") {
                            player.exp+=npcs[i].exp;
                        }
                    }
                    npcs.splice(i, 1);
                }
            }
            for(var i = projectiles.length - 1; i >= 0; i-=1) {
                projectiles[i].draw();
                projectiles[i].update();
                projectiles[i].collide(player);
                for(var j = 0; j < npcs.length; j+=1) {
                    projectiles[i].collide(npcs[j])
                }
                if(projectiles[i].life <= 0) {
                    projectiles.splice(i, 1)
                }
            }
            if(typeof drawNpcHealRings === "function") {
                drawNpcHealRings();
            }
            if(typeof updateAndDrawCombatVfx === "function") {
                updateAndDrawCombatVfx();
            }
            if(typeof updateAndDrawCampfireHealing === "function") {
                updateAndDrawCampfireHealing();
            }
            if(window.mp) {
                window.mp.drawRemotePlayers(scene);
            }
            if(typeof drawWorldSpeechBubbles === "function") {
                drawWorldSpeechBubbles();
            }
            if(typeof updateAndDrawAtmosphere === "function") {
                updateAndDrawAtmosphere();
            }
            if(typeof updateExplorerProgress === "function") {
                updateExplorerProgress();
            }
            player.draw();
            textAlign("center");
            for(var i = popUps.length - 1; i >= 0; i-=1) {
                popUps[i].draw();
                popUps[i].update();
                if(popUps[i].lifeTime <= 0) {
                    popUps.splice(i, 1);
                }
            }
            cam = {
                x: lerp(cam.x, player.x - canvas.width/2, 0.04),
                y: lerp(cam.y, player.y - canvas.height/2, 0.04),
            }
            if(player.hp <= 0) {
                player.x = 200;
                player.y = 0;
                player.hp = player.maxHp;
            }
            if(!isOnlineAdv) {
                spawn();
            }
            if(talking) {
                fill(0, 0, 0);
                rect(canvas.width/2 - 503, canvas.height/2 - 203, 1006, 406.5);
                fill(60, 60, 60);
                rect(canvas.width/2 - 500, canvas.height/2 - 200, 1000, 400);
                fill(0, 0, 0);
                rect(canvas.width/2 - 500, canvas.height/2 - 200, 1000, 39);
                fill(70, 70, 70);
                rect(canvas.width/2 - 500, canvas.height/2 - 200, 1000, 36);
                fill(0, 0, 0);
                rect(canvas.width/2 - 500, canvas.height/2 + 141, 1000, 59);
                button(canvas.width/2 + 470, canvas.height/2 - 195, 25, 25, [70, 70, 70], function() {
                    talking = false;
                    dialougeLayer = 1;
                }, ["X", 20])
                fill(65, 65, 65);
                rect(canvas.width/2 - 500, canvas.height/2 + 144, 1000, 56);
                if(talkingTo === "Gaurd 1" || talkingTo === "Gaurd 2" || talkingTo === "Gaurd 3" || talkingTo === "Gaurd 4") {
                    button(canvas.width/2 - 490, canvas.height/2 + 150, 90, 44, [80, 80, 80], function() {
                        talkingTo = "Gaurd 1";
                    }, ["Quest 1", 20]);
                    if(player.upgrades >= 6) {
                        button(canvas.width/2 - 390, canvas.height/2 + 150, 90, 44, [80, 80, 80], function() {
                            talkingTo = "Gaurd 2";
                        }, ["Quest 2", 20]);
                    }
                    if(player.upgrades >= 12) {
                        button(canvas.width/2 - 290, canvas.height/2 + 150, 90, 44, [80, 80, 80], function() {
                            talkingTo = "Gaurd 3";
                        }, ["Quest 3", 20]);
                    }
                }
                fill(0, 0, 0);
                textAlign("left");
                text(dialouges[talkingTo][dialougeLayer.toString()].says, canvas.width/2 - 455, canvas.height/2 - 170, 30);
                for(var i = 0; i < dialouges[talkingTo][dialougeLayer.toString()].canSay.length; i+=1) {
                    button(canvas.width/2 - 475, canvas.height/2 - 150 + i * 55, 250, 40, [50, 50, 50], function() {
                        if(dialouges[talkingTo][dialougeLayer.toString()].canSay[i][1] === "next") {
                            dialougeLayer += 1;
                        } else if(dialouges[talkingTo][dialougeLayer.toString()].canSay[i][1] === "exit") {
                            talking = false;
                            dialougeLayer = 1;
                        } else if(dialouges[talkingTo][dialougeLayer.toString()].canSay[i][1] === "q1") {
                            quest = "Kill 6 Slimes"
                            slimesKilled = 0;
                            goblinsKilled = 0;
                            ghostsKilled = 0;
                            talking = false;
                            dialougeLayer = 1;
                        } else if(dialouges[talkingTo][dialougeLayer.toString()].canSay[i][1] === "q2") {
                            quest = "Kill 10 Goblins"
                            slimesKilled = 0;
                            goblinsKilled = 0;
                            ghostsKilled = 0;
                            talking = false;
                            dialougeLayer = 1;
                        } else if(dialouges[talkingTo][dialougeLayer.toString()].canSay[i][1] === "q3") {
                            quest = "Clear 3 Doungens"
                            slimesKilled = 0;
                            goblinsKilled = 0;
                            ghostsKilled = 0;
                            talking = false;
                            dialougeLayer = 1;
                        }
                    }, [dialouges[talkingTo][dialougeLayer.toString()].canSay[i][0], 20])
                }
            }
            fill(0, 0, 0);
            textAlign("center");
            text("Base", canvas.width/2 - cos(atan2(player.y - 15, player.x - 95)) * 400, canvas.height/2 - sin(atan2(player.y - 15, player.x - 195)) * 200, 15)
            text("Desert Dungeon", canvas.width/2 - cos(atan2(player.y - 0, player.x + 18550)) * 200, canvas.height/2 - sin(atan2(player.y - 0, player.x + 18550)) * 200 + 7.5, 15)
            text("Snow Dungeon", canvas.width/2 - cos(atan2(player.y - 0, player.x - 16550)) * 200, canvas.height/2 - sin(atan2(player.y - 0, player.x - 16550)) * 200 + 7.5, 15)
            text("Molten Dungeon", canvas.width/2 - cos(atan2(player.y - 17550, player.x + 0)) * 200, canvas.height/2 - sin(atan2(player.y - 17550, player.x + 0)) * 200 + 7.5, 15)
            text("Elf Dungeon", canvas.width/2 - cos(atan2(player.y + 19550, player.x + 0)) * 200, canvas.height/2 - sin(atan2(player.y + 19550, player.x + 0)) * 200 + 7.5, 15)
        break;
        case "shop":
            if(typeof drawPotionShopScene === "function") {
                drawPotionShopScene();
            }
        break;
        case "enchant":
            if(typeof drawMagicShopScene === "function") {
                drawMagicShopScene();
            }
        break;
        case "swordShop":
            drawBlacksmithScene();
        break;
        case "Desert Dungeon":
        case "Snow Dungeon":
        case "Elf Dungeon":
        case "Molten Dungeon":
            if(typeof drawActiveDungeonScene === "function") {
                drawActiveDungeonScene(scene);
            }
        break;
        case "spellbook":
            if(typeof drawSpellBookScene === "function") {
                drawSpellBookScene();
            }
        break;
    }
    cam.x -= _shk.x;
    cam.y -= _shk.y;
    if(scene == "spellbook") {
        if((typeof spellEquipPopupOpen === "undefined" || !spellEquipPopupOpen) && !skillTreeOpen) {
            button(canvas.width - 110, 10, 100, 44, [100, 100, 100], function() {
                if(typeof spellEquipPopupOpen !== "undefined") spellEquipPopupOpen = false;
                scene = lastS || "adventure";
            }, ["Exit", 17])
        }
    } else {
        var inPlayableScene = (scene === "adventure" || scene === "Desert Dungeon" || scene === "Snow Dungeon" || scene === "Elf Dungeon" || scene === "Molten Dungeon");
        var isMapOpenNow = typeof mapOpen !== "undefined" && mapOpen;
        var isSocialBlock = typeof isSocialModalBlocking === "function" && isSocialModalBlocking();
        if(inPlayableScene && !inventoryOpen && !skillTreeOpen && !isMapOpenNow && !isSocialBlock) {
            button(canvas.width - 110, 10, 100, 46, [100, 100, 100], function() {
                if(typeof cancelInventoryDrag === "function") cancelInventoryDrag();
                inventoryOpen = false;
                skillTreeOpen = false;
                if(typeof mapOpen !== "undefined") mapOpen = false;
                if(typeof spellEquipPopupOpen !== "undefined") spellEquipPopupOpen = false;
                lastS = scene;
                scene = "spellbook";
            }, ["Spell Book", 16]);
            button(canvas.width - 110, 66, 100, 40, [100, 100, 100], function() {
                if(inventoryOpen && typeof cancelInventoryDrag === "function") cancelInventoryDrag();
                inventoryOpen = !inventoryOpen;
                if(inventoryOpen) { skillTreeOpen = false; if(typeof mapOpen !== "undefined") mapOpen = false; }
            }, ["Inventory [I]", 14]);
            var spCount = player.skillPoints || 0;
            button(canvas.width - 110, 116, 100, 40, spCount > 0 ? [45, 138, 62] : [90, 90, 100], function() {
                if(typeof cancelInventoryDrag === "function") cancelInventoryDrag();
                inventoryOpen = false;
                if(typeof mapOpen !== "undefined") mapOpen = false;
                skillTreeOpen = !skillTreeOpen;
            }, [spCount > 0 ? ("Skills (+" + spCount + ")") : "Skills [K]", 14]);
            if(typeof drawWorldMapOverlay === "function") {
                button(canvas.width - 110, 166, 100, 38, [72, 96, 118], function() {
                    if(typeof cancelInventoryDrag === "function") cancelInventoryDrag();
                    inventoryOpen = false;
                    skillTreeOpen = false;
                    mapOpen = !mapOpen;
                }, ["Map [Tab]", 14]);
            }
            if(typeof drawJournalOverlay === "function") {
                var bountyReady = typeof hasClaimableBounty === "function" && hasClaimableBounty();
                button(canvas.width - 110, 214, 100, 38, bountyReady ? [186, 128, 32] : [86, 78, 108], function() {
                    if(typeof cancelInventoryDrag === "function") cancelInventoryDrag();
                    inventoryOpen = false;
                    skillTreeOpen = false;
                    if(typeof mapOpen !== "undefined") mapOpen = false;
                    journalOpen = !journalOpen;
                }, [bountyReady ? "Bounties (!)" : "Bounties [J]", 13]);
            }
            if(typeof GameSFX !== "undefined") {
                button(canvas.width - 110, 262, 100, 32, GameSFX.muted ? [112, 52, 52] : [64, 88, 74], function() {
                    GameSFX.toggleMute();
                }, [GameSFX.muted ? "SFX: OFF" : "SFX: ON [V]", 12]);
            }
        }
    }
    if(typeof drawCornerMinimap === "function") {
        drawCornerMinimap();
    }
    if(typeof drawTimeOfDayBadge === "function") {
        drawTimeOfDayBadge();
    }
    if(typeof drawPoiBanner === "function") {
        drawPoiBanner();
    }
    if(typeof drawInventoryOverlay === "function") {
        drawInventoryOverlay();
    }
    if(typeof drawSkillTreeOverlay === "function") {
        drawSkillTreeOverlay();
    }
    if(typeof drawWorldMapOverlay === "function") {
        drawWorldMapOverlay();
    }
    if(typeof drawSocialHudAndOverlays === "function") {
        drawSocialHudAndOverlays();
    }
    var hideCornerHud = (scene === "swordShop" || scene === "spellbook" || scene === "shop" || scene === "enchant");
    if(window.mp) {
        window.mp.tick(player, scene);
        if(!hideCornerHud) {
            window.mp.drawHUD();
        }
    }
    clicked = false;
    mouseJustPressed = false;
    mouseJustReleased = false;
    gemCounter = lerp(gemCounter, gems, 0.05);
    if(!hideCornerHud) {
        fill(10, 5, 7);
        textAlign("left");
        text("Gems: " + round(gemCounter) + " Lvl: " + round(player.upgrades), 10, 35, 20);
        text("Quest: " + quest, 10, 55, 20);
        text("Position: " + round(player.x/10) + ", " + round(player.y/10), 10, 75, 20)
        text("Base Position: 195, 15", 10, 95, 20);
        if(player.blacksmithJob) {
            var blkRem = Math.max(0, player.blacksmithJob.finishAt - Date.now());
            if(blkRem > 0) {
                fill(140, 65, 10);
                text("Blacksmith: " + player.blacksmithJob.itemId + " (" + Math.ceil(blkRem / 1000) + "s)", 10, 117, 17);
            } else {
                fill(10, 110, 20);
                text("Blacksmith: " + player.blacksmithJob.itemId + " READY! (Visit Bliskana)", 10, 117, 17);
            }
        }
    }
    var mapBlocked = (typeof mapOpen !== "undefined" && mapOpen) || (typeof isSocialModalBlocking === "function" && isSocialModalBlocking());
    if(!inventoryOpen && !skillTreeOpen && !mapBlocked && keys[77] && itemCoolDown <= 0) {
        if(typeof useConsumableItem === "function" && useConsumableItem(player, "Mana Potion")) {
            itemCoolDown = 70;
        }
    }
    if(!inventoryOpen && !skillTreeOpen && !mapBlocked && keys[66] && itemCoolDown <= 0) {
        if(typeof useConsumableItem === "function") {
            if(useConsumableItem(player, "Bandage") || useConsumableItem(player, "Health Potion")) {
                itemCoolDown = 70;
            }
        }
    }
    if(frameCount % 500 === 0) {
        localStorage.setItem("x", parseInt(player.x));
        localStorage.setItem("y", parseInt(player.y));       
        localStorage.setItem("hp", parseInt(player.hp));
        localStorage.setItem("maxHp", parseInt(player.maxHp));
        localStorage.setItem("mana", parseInt(player.mana));
        localStorage.setItem("maxMana", parseInt(player.maxMana));
        localStorage.setItem("manaRegen", player.manaRegen);
        localStorage.setItem("maxStamina", parseInt(player.maxStamina));
        localStorage.setItem("stamina", parseInt(player.stamina));
        localStorage.setItem("staminaRegen", player.staminaRegen);
        localStorage.setItem("lvl", parseInt(player.lvl));
        localStorage.setItem("exp", parseInt(player.exp));
        localStorage.setItem("strength", parseInt(player.strength));
        localStorage.setItem("hpRegen", player.hpRegen);
        localStorage.setItem("atkE", player.atkE);
        localStorage.setItem("atkC", player.atkC);
        localStorage.setItem("atkF", player.atkF);
        localStorage.setItem("atkQ", player.atkQ);
        localStorage.setItem("spd", player.spd);
        localStorage.setItem("bandagesT1", bandagesT1);
        localStorage.setItem("manaPotionT1", manaPotionT1)
        localStorage.setItem("weponDamage", player.weponDamage);
        localStorage.setItem("wepon", player.wepon);
        localStorage.setItem("reload", player.reload)
        localStorage.setItem("weponCollision", player.weponCollision);
        localStorage.setItem("armor", player.armor);
        localStorage.setItem("armorPoint", player.armorPoint)
        localStorage.setItem("inventory", player.inventory);
        localStorage.setItem("upgrades", player.upgrades);
        localStorage.setItem("upgradeOn", player.upgradeOn);
        localStorage.setItem("owned", owns);
        localStorage.setItem("version", version);
        localStorage.setItem("spellInventory", player.spellInventory)
        if(typeof savePlayerInventoryState === "function") {
            savePlayerInventoryState(player);
        }
        if(typeof savePlayerSkillState === "function") {
            savePlayerSkillState(player);
        }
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
    itemCoolDown-=1;
    frameCount+=1;
    eD = 0;
};
if(typeof addItemToPlayerInventory === "function") {
    // Migrate any legacy bandagesT1 / manaPotionT1 counts cleanly into real hotbar/inventory items!
    if(bandagesT1 > 0) {
        addItemToPlayerInventory(player, "Bandage", bandagesT1, true);
        bandagesT1 = 0;
        localStorage.setItem("bandagesT1", 0);
    }
    if(manaPotionT1 > 0) {
        addItemToPlayerInventory(player, "Mana Potion", manaPotionT1, true);
        manaPotionT1 = 0;
        localStorage.setItem("manaPotionT1", 0);
    }
    // Give fresh adventurers 2 starter Bandages on their hotbar so they can test hotbar healing immediately
    if(!localStorage.getItem("starterPotionsGiven")) {
        addItemToPlayerInventory(player, "Bandage", 2, true);
        localStorage.setItem("starterPotionsGiven", "1");
    }
}
if(typeof generateLocalWorldNodes === "function") {
    generateLocalWorldNodes();
}
if(window.mp) {
    window.mp.connect();
}
start();
