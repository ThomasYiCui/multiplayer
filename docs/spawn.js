// =========================================================
// SOLO OVERWORLD SPAWNER (COORDINATED PACKS, CAMPS & BOSSES)
// =========================================================

function spawn() {
  if(frameCount % 10 === 0) {
    if(slimes < 10) {
        npcs.push(new npc(random(-2000, -400), random(-750, 750), "Slime Lv. 1", "enemy"));
    }
    if(Goblins < 6) {
        // Spawn Goblins in small warbands instead of lonely singles!
        var gx = random(-6300, -5400);
        var gy = random(-1000, 1000);
        npcs.push(new npc(gx, gy, "Goblin", "enemy"));
        npcs.push(new npc(gx + random(-90, 90), gy + random(-90, 90), "Goblin", "enemy"));
        npcs.push(new npc(gx + random(-110, 110), gy + random(-110, 110), "Goblin Archer", "enemy"));
    }
    if(ghosts < 5) {
        npcs.push(new npc(random(3000, 9600), random(-1500, 1500), "ghost", "enemy"));
    }
    if(rockPeople < 2) {
        npcs.push(new npc(random(-15500, -10600), random(-1500, 1500), "Rock Person Lv. 1", "enemy"));
    }
    if(orcs < 5) {
        npcs.push(new npc(random(-10500, -7600), random(-500, 500), "Orc", "enemy"));
    }
    if(yetis < 5) {
        npcs.push(new npc(random(2500, 15600), random(-1500, 1500), "Yeti", "enemy"));
    }
    if(snowmen < 6) {
        npcs.push(new npc(random(2500, 15600), random(-1500, 1500), "Snowman", "enemy"));
    }
    if(elves < 6) {
        npcs.push(new npc(random(-2000, 2000), random(-10000, -11000), "Elf", "enemy"));
    }
    if(swordElves < 6) {
        npcs.push(new npc(random(-2000, 2000), random(-11000, -12000), "Elf Warrior", "enemy"));
    }
    if(moltenMonsters < 16) {
        npcs.push(new npc(random(-2000, 2000), random(10000, 15000), "Molten Monster", "enemy"));
    }
  }

  // Coordinated POI Camps & Wolf Packs (refill cleanly when depleted!)
  if(frameCount % 120 === 0 && typeof WORLD_GROUP_SPAWNS !== "undefined") {
    for(var gi = 0; gi < WORLD_GROUP_SPAWNS.length; gi++) {
        var grp = WORLD_GROUP_SPAWNS[gi];
        var aliveInGroup = 0;
        for(var ni = 0; ni < npcs.length; ni++) {
            if(npcs[ni] && npcs[ni].groupId === grp.id) aliveInGroup++;
        }
        if(aliveInGroup === 0) {
            for(var mi = 0; mi < grp.members.length; mi++) {
                var ang = (mi / grp.members.length) * Math.PI * 2 + random(-0.3, 0.3);
                var rad = random(45, grp.spread);
                var member = new npc(grp.x + cos(ang) * rad, grp.y + sin(ang) * rad, grp.members[mi], "enemy");
                member.groupId = grp.id;
                npcs.push(member);
            }
        }
    }
  }

  if(frameCount % 500 === 0) {
    if(GoblinBoss < 2 && player.upgrades >= 10) {
        npcs.push(new npc(random(-10350, -9550), random(-100, 100), "GoblinBoss", "enemy"));
    }
    if(rockGiants < 2 && player.upgrades >= 15) {
        npcs.push(new npc(random(-10950, -9050), random(-100, 100), "Rock Giant Lv. 1", "enemy"));
    }
    if(kingSlimes < 2 && player.upgrades >= 5) {
        npcs.push(new npc(random(-1500, -900), random(-600, 600), "KingSlime Lv. 1", "enemy"));
    }
  }
}
