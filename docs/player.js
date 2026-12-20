var player = 0;
// player function
function Player() {
    /**
    localStorage.setItem("hp", 100);
    localStorage.setItem("maxHp", 100);
    localStorage.setItem("exp", 0);
    localStorage.setItem("lvl", 0);
    localStorage.setItem("mana", 100);
    localStorage.setItem("maxMana", 100);
    localStorage.setItem("manaRegen", 0.01);
    localStorage.setItem("atkE", "boltOrb 1");
    localStorage.setItem("strength", 0);
    localStorage.setItem("spd", 1);
    localStorage.setItem("maxStamina", 100);
    localStorage.setItem("staminaRegen", 0.02);
    localStorage.setItem("hpRegen", 0.02);
    localStorage.setItem("upgrades", 1);
    localStorage.setItem("upgradeOn", 1);
    localStorage.setItem("reload", 100);
    localStorage.setItem("inventory", "Iron Sword,none,none,none");
    localStorage.setItem("wepon", "Iron Sword")
    localStorage.setItem("weponCollision", "30,45,60,75")
    localStorage.setItem("weponDamage", 3);
    localStorage.setItem("armor", "none");
    localStorage.setItem("spellInventory", "boltOrb 1,None,None,None,None,None,None,None,None,None,None,None")
    gems = 0;
    **/
    
    this.x = parseInt(localStorage.getItem("x")) || 200;
    this.y = parseInt(localStorage.getItem("y")) || 0;
    this.armor = localStorage.getItem("armor") || "none";
    this.armorPoint = parseFloat(localStorage.getItem("armorPoint")) || 0;
    this.spd = parseFloat(localStorage.getItem("spd")) || 1;
    this.maxStamina = parseInt(localStorage.getItem("maxStamina")) || 100;
    this.staminaRegen = parseFloat(localStorage.getItem("staminaRegen")) || 0.04;
    this.team = "ally";
    this.player = true;
    this.stamina = parseInt(localStorage.getItem("stamina")) || 100;
    this.size = 20;
    this.atkCoolE = 0;
    this.atkCoolF = 0;
    this.atkCoolQ = 0;
    this.atkCoolC = 0;
    this.atacking = false;
    this.reload = localStorage.getItem("reload") || 100;
    this.r = 0;
    this.reach = 60;
    this.atkSize = 50;
    this.atkE = localStorage.getItem("atkE") || "boltOrb 1";
    this.atkF = localStorage.getItem("atkF") || "None";
    this.atkC = localStorage.getItem("atkC") || "None";
    this.atkQ = localStorage.getItem("atkQ") || "None";
    this.aX = 0;
    this.aY = 0;

    this.hp = parseInt(localStorage.getItem("hp")) || 100;
    this.maxHp = parseInt(localStorage.getItem("maxHp")) || 100;
    this.mana = parseInt(localStorage.getItem("mana")) || 100;
    this.maxMana = parseInt(localStorage.getItem("maxMana")) || 100;
    this.manaRegen = parseFloat(localStorage.getItem("manaRegen")) || 0.01;
    this.lvl = parseInt(localStorage.getItem("lvl")) || 1;
    this.exp = parseInt(localStorage.getItem("exp")) || 0;
    this.strength = parseInt(localStorage.getItem("strength")) || 100;
    this.hpRegen = parseFloat(localStorage.getItem("hpRegen")) || 0.02;
    this.weponDamage = parseInt(localStorage.getItem("weponDamage")) || 3;
    this.wepon = localStorage.getItem("wepon") || "Iron Sword"
    this.weponCollision = localStorage.getItem("weponCollision") || "30,45,60,75";
    this.weponCollision = this.weponCollision.split(",");
    this.weponKnockback = 1;
    this.inventory = localStorage.getItem("inventory") || "Iron Sword,none,none,none"
    this.inventory = this.inventory.split(",")
    this.inventory[0] = this.inventory[0].replace("[", "");
    this.upgradeOn = parseInt(localStorage.getItem("upgradeOn")) || 1;
    this.upgrades = parseInt(localStorage.getItem("upgrades")) || 1;
    this.selectedInventory = 0;
    this.spellInventory = localStorage.getItem("spellInventory") || "boltOrb 1,None,None,None,None,None,None,None,None,None,None,None";
    this.spellInventory = this.spellInventory.split(",");
    for(var i = 0; i < this.weponCollision.length; i+=1) {
        this.weponCollision[i] = parseInt(this.weponCollision[i]);
    }
    this.attacking = false;
    this.weponSpd = 0;
    this.chooseUpgrade = false;
    this.dashCool = 100;
};
player = new Player();

function drawPlayerArmor(px, py, armor) {
    if(armor == "bronze armor") {
        fill(0, 0, 0);
        arc(px - cam.x, py - cam.y + 2, 22, 20, -Math.PI, 0);
        rect(px - cam.x - 8, py - cam.y - 2, 16, 19);
        fill(209, 132, 23);
        arc(px - cam.x, py - cam.y - 2, 20, 18, -Math.PI, 0);
        rect(px - cam.x - 5, py - cam.y - 2, 10, 15);
    } else if(armor == "iron armor") {
        fill(0, 0, 0);
        arc(px - cam.x, py - cam.y + 2, 22, 20, -Math.PI, 0);
        rect(px - cam.x - 8, py - cam.y - 2, 16, 19);
        fill(227, 227, 227);
        arc(px - cam.x, py - cam.y - 2, 20, 18, -Math.PI, 0);
        rect(px - cam.x - 5, py - cam.y - 2, 10, 15);
    } else if(armor == "gold armor") {
        fill(0, 0, 0);
        arc(px - cam.x, py - cam.y + 2, 22, 20, -Math.PI, 0);
        rect(px - cam.x - 8, py - cam.y - 2, 16, 19);
        fill(224, 191, 0);
        arc(px - cam.x, py - cam.y - 2, 20, 18, -Math.PI, 0);
        rect(px - cam.x - 5, py - cam.y - 2, 10, 15);
    } else if(armor == "diamond armor") {
        fill(0, 0, 0);
        arc(px - cam.x, py - cam.y + 2, 22, 20, -Math.PI, 0);
        rect(px - cam.x - 8, py - cam.y - 2, 16, 19);
        fill(50, 50, 200);
        arc(px - cam.x, py - cam.y - 2, 20, 18, -Math.PI, 0);
        rect(px - cam.x - 5, py - cam.y - 2, 10, 15);
    }
}

function drawPlayerWeapon(px, py, pr, item, attacking) {
    if(item === "Iron Sword") {
        strokeWeight(7);
        if(attacking) {
            stroke(101, 67, 33);
        } else {
            stroke(101, 67, 33, 0.5);
        }
        line(px + cos(pr) * 45 - cam.x, py + sin(pr) * 45 - cam.y, px + cos(pr) * 25 - cam.x, py + sin(pr) * 25 - cam.y);
        strokeWeight(10)
        if(attacking) {
            stroke(100, 100, 100);
        } else {
            stroke(100, 100, 100, 0.5);
        }
        fill(100, 100, 100)
        triangle(px + cos(pr) * 105 - cam.x, py + sin(pr) * 105 - cam.y,
                px + cos(pr) * 84 - cam.x + cos(pr + 1.5) * 5, py + sin(pr) * 84 - cam.y + sin(pr + 1.5) * 5,
                px + cos(pr) * 84 - cam.x + cos(pr - 1.5) * 5, py + sin(pr) * 84 - cam.y + sin(pr - 1.5) * 5);
        line(px + cos(pr) * 45 - cam.x, py + sin(pr) * 45 - cam.y, px + cos(pr) * 85 - cam.x, py + sin(pr) * 85 - cam.y);
        fill(255, 200, 155);
        ellipse(px + cos(pr) * 30 - cam.x, py + sin(pr) * 30 - cam.y, 10, 10, 0)
    } else if(item === "Long Sword") {
        strokeWeight(7);
        if(attacking) {
            stroke(101, 67, 33);
        } else {
            stroke(101, 67, 33, 0.5);
        }
        line(px + cos(pr) * 55 - cam.x, py + sin(pr) * 55 - cam.y, px + cos(pr) * 25 - cam.x, py + sin(pr) * 25 - cam.y);
        strokeWeight(10);
        if(attacking) {
            stroke(100, 100, 100);
        } else {
            stroke(100, 100, 100, 0.5);
        }
        fill(220, 175, 120);
        ellipse(px + cos(pr) * 35 - cam.x, py + sin(pr) * 35 - cam.y, 10, 10, 0);
        fill(100, 100, 100)
        triangle(px + cos(pr) * 145 - cam.x, py + sin(pr) * 145 - cam.y,
                px + cos(pr) * 124 - cam.x + cos(pr + 1.5) * 5, py + sin(pr) * 124 - cam.y + sin(pr + 1.5) * 5,
                px + cos(pr) * 124 - cam.x + cos(pr - 1.5) * 5, py + sin(pr) * 124 - cam.y + sin(pr - 1.5) * 5);
        line(px + cos(pr) * 55 - cam.x, py + sin(pr) * 55 - cam.y, px + cos(pr) * 125 - cam.x, py + sin(pr) * 125 - cam.y);
        fill(255, 200, 155);
        ellipse(px + cos(pr) * 40 - cam.x, py + sin(pr) * 40 - cam.y, 10, 10, 0)
    } else if(item === "Dragon Slayer") {
        strokeWeight(10);
        if(attacking) {
            stroke(88, 53.6, 26.4);
        } else {
            stroke(101, 67, 33, 0.5);
        }
        line(px + cos(pr) * 60 - cam.x, py + sin(pr) * 60 - cam.y, px + cos(pr) * 30 - cam.x, py + sin(pr) * 30 - cam.y);
        if(attacking) {
            stroke(10, 10, 10);
        } else {
            stroke(10, 10, 10, 0.5);
        }
        fill(220, 175, 120);
        ellipse(px + cos(pr) * 40 - cam.x, py + sin(pr) * 40 - cam.y, 10, 10, 0)
        strokeWeight(20);
        line(px + cos(pr) * 60 - cam.x, py + sin(pr) * 60 - cam.y, px + cos(pr) * 190 - cam.x, py + sin(pr) * 190 - cam.y);
        fill(10, 10, 10)
        triangle(px + cos(pr) * 215 - cam.x, py + sin(pr) * 215 - cam.y,
                px + cos(pr) * 189 - cam.x + cos(pr + 1.5) * 12, py + sin(pr) * 189 - cam.y + sin(pr + 1.5) * 12,
                px + cos(pr) * 189 - cam.x + cos(pr - 1.5) * 12, py + sin(pr) * 189 - cam.y + sin(pr - 1.5) * 12);
        fill(150, 0, 0)
        triangle(px + cos(pr) * 206 - cam.x, py + sin(pr) * 206 - cam.y,
                px + cos(pr) * 189 - cam.x + cos(pr + 1.5) * 8, py + sin(pr) * 189 - cam.y + sin(pr + 1.5) * 8,
                px + cos(pr) * 189 - cam.x + cos(pr - 1.5) * 8, py + sin(pr) * 189 - cam.y + sin(pr - 1.5) * 8);
        strokeWeight(10);
        stroke(150, 0, 0)
        line(px + cos(pr) * 65 - cam.x, py + sin(pr) * 65 - cam.y, px + cos(pr) * 190 - cam.x, py + sin(pr) * 190 - cam.y);
        fill(100, 0, 0)
        triangle(px + cos(pr) * 200 - cam.x, py + sin(pr) * 200 - cam.y,
                px + cos(pr) * 189 - cam.x + cos(pr + 1.5) * 5, py + sin(pr) * 189 - cam.y + sin(pr + 1.5) * 5,
                px + cos(pr) * 189 - cam.x + cos(pr - 1.5) * 5, py + sin(pr) * 189 - cam.y + sin(pr - 1.5) * 5);
        strokeWeight(5);
        stroke(100, 0, 0)
        line(px + cos(pr) * 70 - cam.x, py + sin(pr) * 70 - cam.y, px + cos(pr) * 190 - cam.x, py + sin(pr) * 190 - cam.y);
        fill(255, 200, 155);
        ellipse(px + cos(pr) * 45 - cam.x, py + sin(pr) * 45 - cam.y, 10, 10, 0)
    } else if(item === "Dagmor") {
        strokeWeight(10);
        if(attacking) {
            stroke(200, 175, 0);
        } else {
            stroke(101, 67, 33, 0.5);
        }
        line(px + cos(pr) * 60 - cam.x, py + sin(pr) * 60 - cam.y, px + cos(pr) * 30 - cam.x, py + sin(pr) * 30 - cam.y);
        if(attacking) {
            stroke(30, 30, 30);
        } else {
            stroke(30, 30, 30, 0.5);
        }
        fill(220, 175, 120);
        ellipse(px + cos(pr) * 40 - cam.x, py + sin(pr) * 40 - cam.y, 10, 10, 0)
        strokeWeight(20);
        line(px + cos(pr) * 60 - cam.x, py + sin(pr) * 60 - cam.y, px + cos(pr) * 155 - cam.x, py + sin(pr) * 155 - cam.y);
        fill(30, 30, 30)
        triangle(px + cos(pr) * 175 - cam.x, py + sin(pr) * 175 - cam.y,
                px + cos(pr) * 154 - cam.x + cos(pr + 1.5) * 10, py + sin(pr) * 154 - cam.y + sin(pr + 1.5) * 10,
                px + cos(pr) * 154 - cam.x + cos(pr - 1.5) * 10, py + sin(pr) * 154 - cam.y + sin(pr - 1.5) * 10);
        fill(255, 215, 0)
        triangle(px + cos(pr) * 70 - cam.x, py + sin(pr) * 70 - cam.y,
                px + cos(pr) * 59 - cam.x + cos(pr + 1.5) * 10, py + sin(pr) * 59 - cam.y + sin(pr + 1.5) * 10,
                px + cos(pr) * 59 - cam.x + cos(pr - 1.5) * 10, py + sin(pr) * 59 - cam.y + sin(pr - 1.5) * 10);
        fill(255, 200, 155);
        ellipse(px + cos(pr) * 45 - cam.x, py + sin(pr) * 45 - cam.y, 10, 10, 0)
    } else if(item === "Penatrator") {
        strokeWeight(10);
        if(attacking) {
            stroke(88, 53.6, 26.4);
        } else {
            stroke(101, 67, 33, 0.5);
        }
        line(px + cos(pr) * 60 - cam.x, py + sin(pr) * 60 - cam.y, px + cos(pr) * 30 - cam.x, py + sin(pr) * 30 - cam.y);
        if(attacking) {
            stroke(150, 150, 150);
        } else {
            stroke(150, 150, 150, 0.5);
        }
        fill(220, 175, 120);
        ellipse(px + cos(pr) * 40 - cam.x, py + sin(pr) * 40 - cam.y, 10, 10, 0)
        strokeWeight(20);
        line(px + cos(pr) * 60 - cam.x, py + sin(pr) * 60 - cam.y, px + cos(pr) * 140 - cam.x, py + sin(pr) * 140 - cam.y);
        fill(150, 150, 150)
        triangle(px + cos(pr) * 160 - cam.x, py + sin(pr) * 160 - cam.y,
                px + cos(pr) * 139 - cam.x + cos(pr + 1.5) * 10, py + sin(pr) * 139 - cam.y + sin(pr + 1.5) * 10,
                px + cos(pr) * 139 - cam.x + cos(pr - 1.5) * 10, py + sin(pr) * 139 - cam.y + sin(pr - 1.5) * 10);
        fill(255, 200, 155);
        ellipse(px + cos(pr) * 45 - cam.x, py + sin(pr) * 45 - cam.y, 10, 10, 0)
        stroke(88, 53.6, 26.4);
        strokeWeight(8)
        line(px + cos(pr) * 60 - cam.x + cos(pr + Math.PI/2) * 20,
        py + sin(pr) * 60 - cam.y + sin(pr + Math.PI/2) * 20,
        px + cos(pr) * 60 - cam.x - cos(pr + Math.PI/2) * 20,
          py + sin(pr) * 60 - cam.y - sin(pr + Math.PI/2) * 20);
    } else if(item === "Ring of Slimes Lv. 1") {
        stroke(0, 0, 200);
        strokeWeight(3);
        eEllipse(px + cos(pr) * 30 - cam.x, py + sin(pr) * 30 - cam.y, 5, 5, 0);
    } else if(item === "Ring of Slimes Lv. 2") {
        stroke(0, 0, 200);
        strokeWeight(3);
        eEllipse(px + cos(pr) * 32.5 - cam.x, py + sin(pr) * 32.5 - cam.y, 7.5, 7.5, 0);
    } else if(item === "Ring of Slimes Lv. 3") {
        stroke(0, 0, 250);
        strokeWeight(4);
        eEllipse(px + cos(pr) * 32.5 - cam.x, py + sin(pr) * 32.5 - cam.y, 7.5, 7.5, 0);
    } else if(item === "Ring of Slimes Lv. 4") {
        stroke(0, 0, 200);
        strokeWeight(4);
        eEllipse(px + cos(pr) * 32.5 - cam.x, py + sin(pr) * 32.5 - cam.y, 7.5, 7.5, 0);
    } else if(item === "Ring of Slimes Lv. 5") {
        stroke(0, 0, 250);
        strokeWeight(4);
        eEllipse(px + cos(pr) * 32.5 - cam.x, py + sin(pr) * 32.5 - cam.y, 5, 5, 0);
    } else if(item === "Ring of Slimes Lv. 6") {
        stroke(0, 0, 250);
        strokeWeight(7);
        eEllipse(px + cos(pr) * 37.5 - cam.x, py + sin(pr) * 37.5 - cam.y, 15, 15, 0);
    }
}

function summonSlimesForPlayer(summonSpecs) {
    if(window.mp && window.mp.isOnline()) {
        window.mp.sendSummonAlly(scene, summonSpecs);
    } else if(scene == "adventure") {
        for(var i = 0; i < summonSpecs.length; i+=1) {
            npcs.push(new npc(summonSpecs[i].x, summonSpecs[i].y, summonSpecs[i].type, "ally"));
        }
    } else {
        for(var i = 0; i < summonSpecs.length; i+=1) {
            dNpcs.push(new npc(summonSpecs[i].x, summonSpecs[i].y, summonSpecs[i].type, "ally"));
        }
    }
}
Player.prototype.draw = function() {
    let expNeeded = (100 + (this.lvl * this.lvl));
    this.attacking = false;
    //if(dragged && this.stamina > 0.1) {
        this.attacking = true;
        //this.stamina-=0.1;
    //}
    if(keys[16] && this.dashCool <= 0 && this.stamina >= 25) {
        this.stamina-=25;
        player.aX = cos(player.r) * 20;
        player.aY = sin(player.r) * 20;
        this.dashCool = 250;
    }
    this.dashCool-=1;
    this.x+=this.aX;
    this.y+=this.aY;
    this.aX*=0.95;
    this.aY*=0.95;
    this.weponSpd = Math.abs(this.r - (atan2((this.y - cam.y) - mouseY, (this.x - cam.x) - mouseX) + Math.PI));
    this.r = atan2((this.y - cam.y) - mouseY, (this.x - cam.x) - mouseX) + Math.PI;
    fill(0, 0, 0);
    ellipse(this.x - cam.x, this.y - cam.y, 23, 23, 0);
    fill(255, 200, 155);
    ellipse(this.x - cam.x, this.y - cam.y, 20, 20, 0);
    drawPlayerArmor(this.x, this.y, this.armor);
    fill(0, 0, 0);
    rect(this.x - cam.x - this.size - 2, this.y - cam.y + this.size + 10, this.size * 2 + 4, 9)
    fill(255, 0, 0);
    rect(this.x - cam.x - this.size, this.y - cam.y + this.size + 12, this.size * 2, 5);
    fill(0, 255, 0);
    rect(this.x - cam.x - this.size, this.y - cam.y + this.size + 12, constrain((this.hp/this.maxHp), 0, 1) * (this.size * 2), 5)
    button(20, canvas.height - 215, 55, 55, [100, 100, 100], function() {
        if(manaPotionT1 > 0) {
            player.mana+=player.maxMana/10;
            manaPotionT1-=1;
            player.mana = constrain(player.mana, -1, player.maxMana)
            itemCoolDown = 100;
        }
    }, [manaPotionT1 + " [M]", 20])
    button(90, canvas.height - 215, 55, 55, [100, 100, 100], function() {
        if(bandagesT1 > 0) {
            player.hp+=player.maxHp/10;
            bandagesT1-=1;
            player.hp = constrain(player.hp, -1, player.maxHp)
            itemCoolDown = 100;
        }
    }, [bandagesT1 + " [B]", 20])
    fill(0, 0, 0);
    rect(12, canvas.height - 33, 206, 31)
    rect(12, canvas.height - 68, 206, 31);
    rect(12, canvas.height - 103, 206, 31);
    
    rect(20, canvas.height - 150, 40, 40)
    rect(70, canvas.height - 150, 40, 40);
    rect(120, canvas.height - 150, 40, 40);
    rect(170, canvas.height - 150, 40, 40);
    fill(100, 100, 100);
    rect(15, canvas.height - 30, 200, 25)
    rect(15, canvas.height - 65, 200, 25);
    rect(15, canvas.height - 100, 200, 25);
    
    rect(23, canvas.height - 147, 34, 34)
    rect(73, canvas.height - 147, 34, 34);
    rect(123, canvas.height - 147, 34, 34);
    rect(173, canvas.height - 147, 34, 34);
    
    fill(150, 150, 150);
    rect(23, canvas.height - 113, 34, -34 * (Math.max(0, this.atkCoolE)/projectileStats[this.atkE].reload))
    rect(73, canvas.height - 113, 34, -34 * (Math.max(0, this.atkCoolF)/projectileStats[this.atkF].reload));
    rect(123, canvas.height - 113, 34, -34 * (Math.max(0, this.atkCoolQ)/projectileStats[this.atkQ].reload));
    rect(173, canvas.height - 113, 34, -34 * (Math.max(0, this.atkCoolC)/projectileStats[this.atkC].reload));
    
    fill(0, 0, 0)
    text("E", 40, canvas.height - 123, 20);
    text("F", 90, canvas.height - 123, 20);
    text("Q", 140, canvas.height - 123, 20);
    text("C", 190, canvas.height - 123, 20);
    fill(0, 0, 200);
    rect(15, canvas.height - 30, (this.mana/this.maxMana) * 200, 25);
    fill(200, 150, 30);
    rect(15, canvas.height - 65, (this.stamina/this.maxStamina) * 200, 25);
    fill(250, 200, 40);
    rect(15, canvas.height - 100, (this.exp/expNeeded) * 200, 25);

    fill(0, 0, 0)
    text(Math.round(Math.min(this.mana, this.maxMana)) + "/" + Math.round(this.maxMana), 115, canvas.height - 10, 20);
    text(Math.round(Math.min(this.stamina, this.maxStamina)) + "/" + Math.round(this.maxStamina), 115, canvas.height - 45, 20);
    text(Math.round(Math.min(this.exp, expNeeded)) + "/" + Math.round(expNeeded), 115, canvas.height - 45, 20);
    drawPlayerWeapon(player.x, player.y, player.r, this.inventory[this.selectedInventory], this.attacking);
    if(this.inventory[this.selectedInventory] === "Ring of Slimes Lv. 1") {
        if(clicked) {
            if(this.mana >= 250) {
                if(allySlimes < 6) {
                    this.mana-=250;
                    summonSlimesForPlayer([{x: player.x + random(-100, 100), y: player.y + random(-100, 100), type: "Slime Lv. 1"}]);
                } else {
                    popUps.push(new popUp("Reached unit cap", canvas.width/2, canvas.height/4, 100, 200));
                }
            } else {
                popUps.push(new popUp("Not enough mana", canvas.width/2, canvas.height/4, 100, 200));
            }
        }
    } else if(this.inventory[this.selectedInventory] === "Ring of Slimes Lv. 2") {
        if(clicked) {
            if(this.mana >= 500) {
                if(allySlimes < 12) {
                    this.mana-=500;
                    var batch = [];
                    for(var i = 0; i < 3; i+=1) batch.push({x: player.x + random(-100, 100), y: player.y + random(-100, 100), type: "Slime Lv. 2"});
                    summonSlimesForPlayer(batch);
                } else {
                    popUps.push(new popUp("Reached unit cap", canvas.width/2, canvas.height/4, 100, 200));
                }
            } else {
                popUps.push(new popUp("Not enough mana", canvas.width/2, canvas.height/4, 100, 200));
            }
        }
    } else if(this.inventory[this.selectedInventory] === "Ring of Slimes Lv. 3") {
        if(clicked) {
            if(this.mana >= 1000) {
                if(allySlimes < 10) {
                    this.mana-=1000;
                    var batch = [];
                    for(var i = 0; i < 3; i+=1) batch.push({x: player.x + random(-100, 100), y: player.y + random(-100, 100), type: "Slime Lv. 2"});
                    for(var i = 0; i < 2; i+=1) batch.push({x: player.x + random(-100, 100), y: player.y + random(-100, 100), type: "Slime Lv. 1"});
                    batch.push({x: player.x + random(-100, 100), y: player.y + random(-100, 100), type: "KingSlime Lv. 1"});
                    summonSlimesForPlayer(batch);
                } else {
                    popUps.push(new popUp("Reached unit cap", canvas.width/2, canvas.height/4, 100, 200));
                }
            } else {
                popUps.push(new popUp("Not enough mana", canvas.width/2, canvas.height/4, 100, 200));
            }
        }
    } else if(this.inventory[this.selectedInventory] === "Ring of Slimes Lv. 4") {
        if(clicked) {
            if(this.mana >= 4000) {
                if(allySlimes < 15) {
                    this.mana-=4000;
                    var batch = [];
                    for(var i = 0; i < 12; i+=1) batch.push({x: player.x + random(-100, 100), y: player.y + random(-100, 100), type: "Slime Lv. 3"});
                    for(var i = 0; i < 3; i+=1) batch.push({x: player.x + random(-100, 100), y: player.y + random(-100, 100), type: "KingSlime Lv. 1"});
                    summonSlimesForPlayer(batch);
                } else {
                    popUps.push(new popUp("Reached unit cap", canvas.width/2, canvas.height/4, 100, 200));
                }
            } else {
                popUps.push(new popUp("Not enough mana", canvas.width/2, canvas.height/4, 100, 200));
            }
        }
    } else if(this.inventory[this.selectedInventory] === "Ring of Slimes Lv. 5") {
        if(clicked) {
            if(this.mana >= 8000) {
                if(allySlimes < 12) {
                    this.mana-=8000;
                    var batch = [];
                    for(var i = 0; i < 6; i+=1) batch.push({x: player.x + random(-100, 100), y: player.y + random(-100, 100), type: "Slime Lv. 4"});
                    summonSlimesForPlayer(batch);
                } else {
                    popUps.push(new popUp("Reached unit cap", canvas.width/2, canvas.height/4, 100, 200));
                }
            } else {
                popUps.push(new popUp("Not enough mana", canvas.width/2, canvas.height/4, 100, 200));
            }
        }
    } else if(this.inventory[this.selectedInventory] === "Ring of Slimes Lv. 6") {
        if(clicked) {
            if(this.mana >= 16000) {
                if(allySlimes < 5) {
                    this.mana-=16000;
                    summonSlimesForPlayer([{x: player.x + random(-100, 100), y: player.y + random(-100, 100), type: "Slime Lv. 5"}]);
                } else {
                    popUps.push(new popUp("Reached unit cap", canvas.width/2, canvas.height/4, 100, 200));
                }
            } else {
                popUps.push(new popUp("Not enough mana", canvas.width/2, canvas.height/4, 100, 200));
            }
        }
    }
    fill(0, 0, 0, 0.5);
    for(var i = 0; i < 4; i+=1) {
        if(this.selectedInventory !== i) {
            fill(0, 0, 0, 0.2);
        } else {
            fill(0, 0, 0, 0.4);
        }
        if(keys[49 + i]) {
            this.selectedInventory = i;
        }
        rect(canvas.width - 210, canvas.height - 60 - i * 60, 200, 50);
        textAlign("left")
        fill(255, 255, 255);
        text(this.inventory[i], canvas.width - 200, canvas.height - 25 - i * 60, 20)
    }
    if(this.exp > expNeeded) {
        this.exp-=expNeeded;
        this.lvl+=1;
        this.maxHp = parseInt(this.maxHp);
        this.maxHp+=(this.lvl * this.lvl) * 0.2;
        this.hpRegen += this.maxHp/3000;
        this.maxMana+=(this.lvl * this.lvl) * 0.2;
        this.mana = this.maxMana;
        this.manaRegen += this.maxMana/3000;
        this.stamina = this.maxStamina;
        this.hp = parseInt(this.maxHp);
        this.upgrades+=1;
    }
    if(keys[87] || keys[38]) {
        this.y-=this.spd;
    } else if(keys[83] || keys[40]) {
        this.y+=this.spd;
    }
    if(keys[65] || keys[37]) {
        this.x-=this.spd;
    } else if(keys[68] || keys[39]) {
        this.x+=this.spd;
    }
    if(this.mana < this.maxMana) {
        this.mana+=this.manaRegen;
    }
    if(this.hp < this.maxHp) {
        this.hp+=this.hpRegen;
    }
    if(this.stamina < this.maxStamina) {
        this.stamina+=this.staminaRegen;
    }
    var atk = "None"
    var use = 0;
    if(keys[69] && this.atkE !== "None") {
      atk = this.atkE;
      use = "atkCoolE"
    }
    if(keys[70] && this.atkF !== "None") {
      atk = this.atkF;
      use = "atkCoolF"
    }
    if(keys[81] && this.atkQ !== "None") {
      atk = this.atkQ;
      use = "atkCoolQ"
    }
    if(keys[67] && this.atkC !== "None") {
      atk = this.atkC;
      use = "atkCoolC"
    }
    if(atk != "None") {
      if(this[use] <= 0 && atk == "Mana Burst" && this.mana >= 200) {
        this.mana-=200;
        this[use] = 300;
        this.atacking = true;
        for(var j = 0; j < 3; j++) {
          for(var i = -10; i < 10; i++) {
            projectiles.push(new projectile(player.x, player.y, player.r + (i * 0.1), "minigun", "ally"))
          }
        }
        if(window.mp) window.mp.sendProjectile(scene, player.x, player.y, player.r, "minigun", true);
      } else if(this[use] <= 0 && this.mana >= projectileStats[atk].cost) {
          this.mana-= projectileStats[atk].cost;
          this[use] = projectileStats[atk].reload;
          this.atacking = true;
          var shotR = player.r + random(-0.1, 0.1);
          projectiles.push(new projectile(player.x, player.y, shotR, atk, "ally"))
          if(window.mp) window.mp.sendProjectile(scene, player.x, player.y, shotR, atk, false);
      }
    }
    this.atkCoolC-=1;
    this.atkCoolQ-=1;
    this.atkCoolF-=1;
    this.atkCoolE-=1;
    this.hp = constrain(this.hp, -1, this.maxHp)
};
