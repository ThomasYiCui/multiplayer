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
    this.atkE = localStorage.getItem("atkE") || "None";
    this.atkF = localStorage.getItem("atkF") || "None";
    this.atkC = localStorage.getItem("atkC") || "None";
    this.atkQ = localStorage.getItem("atkQ") || "None";
    this.aX = 0;
    this.aY = 0;

    this.baseMaxHp = parseFloat(localStorage.getItem("baseMaxHp")) || parseInt(localStorage.getItem("maxHp")) || 100;
    this.baseMaxMana = parseFloat(localStorage.getItem("baseMaxMana")) || parseInt(localStorage.getItem("maxMana")) || 100;
    this.baseMaxStamina = parseFloat(localStorage.getItem("baseMaxStamina")) || parseInt(localStorage.getItem("maxStamina")) || 100;
    this.baseSpd = parseFloat(localStorage.getItem("baseSpd")) || parseFloat(localStorage.getItem("spd")) || 1;
    this.baseHpRegen = parseFloat(localStorage.getItem("baseHpRegen")) || parseFloat(localStorage.getItem("hpRegen")) || 0.02;
    this.baseManaRegen = parseFloat(localStorage.getItem("baseManaRegen")) || parseFloat(localStorage.getItem("manaRegen")) || 0.01;
    this.baseStaminaRegen = parseFloat(localStorage.getItem("baseStaminaRegen")) || parseFloat(localStorage.getItem("staminaRegen")) || 0.04;

    this.hp = parseInt(localStorage.getItem("hp")) || this.baseMaxHp;
    this.maxHp = this.baseMaxHp;
    this.mana = parseInt(localStorage.getItem("mana")) || this.baseMaxMana;
    this.maxMana = this.baseMaxMana;
    this.manaRegen = this.baseManaRegen;
    this.lvl = parseInt(localStorage.getItem("lvl")) || 1;
    this.exp = parseInt(localStorage.getItem("exp")) || 0;
    this.strength = parseInt(localStorage.getItem("strength")) || 100;
    this.hpRegen = this.baseHpRegen;
    this.weponDamage = parseInt(localStorage.getItem("weponDamage")) || 3;
    this.wepon = localStorage.getItem("wepon") || "Iron Sword"
    this.weponCollision = localStorage.getItem("weponCollision") || "30,45,60,75";
    this.weponCollision = this.weponCollision.split(",");
    this.weponKnockback = 1;
    this.inventory = localStorage.getItem("inventory") || "Iron Sword,none,Wood Pickaxe,Wood Axe"
    this.inventory = this.inventory.split(",")
    this.inventory[0] = this.inventory[0].replace("[", "");
    if(!this.inventory[2] || this.inventory[2] === "none") this.inventory[2] = "Wood Pickaxe";
    if(!this.inventory[3] || this.inventory[3] === "none") this.inventory[3] = "Wood Axe";
    try {
        this.bag = JSON.parse(localStorage.getItem("playerBag") || "{}");
        if(!this.bag || typeof this.bag !== "object") this.bag = {};
    } catch(e) {
        this.bag = {};
    }

    // Minecraft-style 6-slot Hotbar (Weapons, Tools, Ring & Usable Potions/Bandages!), 20-slot Main Grid, 3 Armor Slots
    this.hotbarSlots = [null, null, null, null, null, null];
    try {
        var savedHb = JSON.parse(localStorage.getItem("hotbarSlots") || "null");
        if(Array.isArray(savedHb) && savedHb.length >= 4) {
            for(var hi = 0; hi < 6; hi++) {
                this.hotbarSlots[hi] = savedHb[hi] || null;
            }
        } else {
            for(var hi = 0; hi < 4; hi++) {
                this.hotbarSlots[hi] = (this.inventory[hi] && this.inventory[hi] !== "none") ? { id: this.inventory[hi], qty: 1 } : null;
            }
        }
    } catch(e) {
        for(var hi = 0; hi < 4; hi++) {
            this.hotbarSlots[hi] = (this.inventory[hi] && this.inventory[hi] !== "none") ? { id: this.inventory[hi], qty: 1 } : null;
        }
    }
    this.activeBuffs = {};
    this.lightningArcs = [];

    this.invSlots = [];
    for(var iv = 0; iv < 20; iv++) this.invSlots.push(null);
    try {
        var savedInv = JSON.parse(localStorage.getItem("invSlots") || "null");
        if(Array.isArray(savedInv) && savedInv.length === 20) {
            this.invSlots = savedInv;
        } else {
            // Migrate any previously gathered resources from playerBag into storage slots
            var slotCursor = 0;
            for(var bKey in this.bag) {
                if(this.bag[bKey] > 0 && slotCursor < 20) {
                    this.invSlots[slotCursor++] = { id: bKey, qty: this.bag[bKey] };
                }
            }
        }
    } catch(e) {}

    this.armorSlots = { helmet: null, chestplate: null, leggings: null };
    try {
        var savedArmor = JSON.parse(localStorage.getItem("armorSlots") || "null");
        if(savedArmor && typeof savedArmor === "object") {
            this.armorSlots = {
                helmet: savedArmor.helmet || null,
                chestplate: savedArmor.chestplate || null,
                leggings: savedArmor.leggings || null
            };
        } else if(this.armor && this.armor !== "none") {
            // Migrate legacy single-string armor into full 3-piece set
            var legacyMap = { "bronze armor": "Bronze", "iron armor": "Iron", "gold armor": "Gold", "diamond armor": "Diamond" };
            var pref = legacyMap[this.armor];
            if(pref) {
                this.armorSlots = {
                    helmet: { id: pref + " Helmet", qty: 1 },
                    chestplate: { id: pref + " Chestplate", qty: 1 },
                    leggings: { id: pref + " Leggings", qty: 1 }
                };
            }
        }
    } catch(e) {}

    this.blacksmithJob = null;
    try {
        var savedJob = JSON.parse(localStorage.getItem("blacksmithJob") || "null");
        if(savedJob && savedJob.itemId && savedJob.finishAt) {
            this.blacksmithJob = savedJob;
        }
    } catch(e) {}

    this.upgradeOn = parseInt(localStorage.getItem("upgradeOn")) || 1;
    this.upgrades = parseInt(localStorage.getItem("upgrades")) || 1;
    this.skills = {};
    try {
        var savedSkills = JSON.parse(localStorage.getItem("playerSkills") || "null");
        if(savedSkills && typeof savedSkills === "object") {
            this.skills = savedSkills;
        }
    } catch(e) {}
    var savedSpRaw = localStorage.getItem("skillPoints");
    if(savedSpRaw !== null && savedSpRaw !== "" && !isNaN(parseInt(savedSpRaw))) {
        this.skillPoints = Math.max(0, parseInt(savedSpRaw));
    } else {
        // Fresh players start with 1 point; existing saves migrate their earned levels
        this.skillPoints = Math.max(1, this.upgrades);
    }
    this.supportHealCoolUntil = 0;
    this.selectedInventory = 0;
    this.spellInventory = localStorage.getItem("spellInventory") || "None,None,None,None,None,None,None,None,None,None,None,None";
    this.spellInventory = this.spellInventory.split(",");
    for(var i = 0; i < this.weponCollision.length; i+=1) {
        this.weponCollision[i] = parseInt(this.weponCollision[i]);
    }
    this.attacking = false;
    this.weponSpd = 0;
    this.swingVel = 0;
    this.swingDir = 1;
    this._lastAimTime = Date.now();
    this.chooseUpgrade = false;
    this.dashCool = 100;
    this.invulnFrames = 0;
    this.dodgeTrail = [];
    this.gatherCool = 0;
    if(typeof syncPlayerDerivedStats === "function") {
        syncPlayerDerivedStats(this);
    }
};
player = new Player();

function resolveArmorSlotColor(armorInput, slotName) {
    if(!armorInput) return null;
    if(typeof armorInput === "string") {
        var legacyCols = {
            "bronze armor": [209, 132, 23],
            "iron armor": [227, 227, 227],
            "gold armor": [224, 191, 0],
            "diamond armor": [50, 90, 220]
        };
        return legacyCols[armorInput] || null;
    }
    var piece = armorInput[slotName];
    var pieceId = (piece && typeof piece === "object") ? piece.id : piece;
    if(pieceId && typeof ARMOR_STATS !== "undefined" && ARMOR_STATS[pieceId]) {
        return ARMOR_STATS[pieceId].color;
    }
    return null;
}

function drawPlayerArmor(px, py, armorInput) {
    var sx = px - cam.x;
    var sy = py - cam.y;

    // 1. Leggings (simple flat greaves accents at lower rim)
    var legCol = resolveArmorSlotColor(armorInput, "leggings");
    if(legCol) {
        fill(0, 0, 0);
        rect(sx - 13, sy + 10, 10, 10);
        rect(sx + 3, sy + 10, 10, 10);
        fill(legCol[0], legCol[1], legCol[2]);
        rect(sx - 11, sy + 12, 6, 6);
        rect(sx + 5, sy + 12, 6, 6);
    }

    // 2. Chestplate (simple flat armored torso band across middle)
    var chestCol = resolveArmorSlotColor(armorInput, "chestplate");
    if(chestCol) {
        fill(0, 0, 0);
        rect(sx - 17, sy + 1, 34, 12);
        fill(chestCol[0], chestCol[1], chestCol[2]);
        rect(sx - 15, sy + 3, 30, 8);
    }

    // 3. Helmet (classic Adventure Game 1.0 curved cap + center bar)
    var helmCol = resolveArmorSlotColor(armorInput, "helmet");
    if(helmCol) {
        fill(0, 0, 0);
        arc(sx, sy + 2, 22, 20, -Math.PI, 0);
        rect(sx - 8, sy - 2, 16, 17);
        fill(helmCol[0], helmCol[1], helmCol[2]);
        arc(sx, sy - 2, 20, 18, -Math.PI, 0);
        rect(sx - 5, sy - 2, 10, 13);
    }
}

function drawPlayerWeapon(px, py, pr, item, attacking, swingDir) {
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
    } else if(typeof TOOL_STATS !== "undefined" && TOOL_STATS[item]) {
        var tool = TOOL_STATS[item];
        var sx = px - cam.x;
        var sy = py - cam.y;
        var dir = swingDir === -1 ? -1 : 1;
        var perp = pr + (Math.PI / 2) * dir;

        // Simple flat handle with crisp black outline (matches 1.0 sword style)
        strokeWeight(10);
        stroke(0, 0, 0);
        line(sx + cos(pr) * 24, sy + sin(pr) * 24, sx + cos(pr) * 76, sy + sin(pr) * 76);
        strokeWeight(6);
        stroke(tool.handleCol[0], tool.handleCol[1], tool.handleCol[2]);
        line(sx + cos(pr) * 25, sy + sin(pr) * 25, sx + cos(pr) * 75, sy + sin(pr) * 75);

        if(tool.kind === "pickaxe") {
            var hx = sx + cos(pr) * 68;
            var hy = sy + sin(pr) * 68;
            var tip1x = sx + cos(pr) * 60 + cos(perp) * 25;
            var tip1y = sy + sin(pr) * 60 + sin(perp) * 25;
            var tip2x = sx + cos(pr) * 60 - cos(perp) * 25;
            var tip2y = sy + sin(pr) * 60 - sin(perp) * 25;

            strokeWeight(12);
            stroke(0, 0, 0);
            line(hx, hy, tip1x, tip1y);
            line(hx, hy, tip2x, tip2y);
            strokeWeight(7);
            stroke(tool.headCol[0], tool.headCol[1], tool.headCol[2]);
            line(hx, hy, tip1x, tip1y);
            line(hx, hy, tip2x, tip2y);
        } else if(tool.kind === "axe") {
            // Simple geometric axe blade that flips naturally to face the direction of swing
            var b1x = sx + cos(pr) * 56 + cos(perp) * 3;
            var b1y = sy + sin(pr) * 56 + sin(perp) * 3;
            var b2x = sx + cos(pr) * 76 + cos(perp) * 3;
            var b2y = sy + sin(pr) * 76 + sin(perp) * 3;
            var b3x = sx + cos(pr) * 80 + cos(perp) * 25;
            var b3y = sy + sin(pr) * 80 + sin(perp) * 25;
            var b4x = sx + cos(pr) * 52 + cos(perp) * 23;
            var b4y = sy + sin(pr) * 52 + sin(perp) * 23;

            ctx.beginPath();
            ctx.moveTo(b1x, b1y);
            ctx.lineTo(b2x, b2y);
            ctx.lineTo(b3x, b3y);
            ctx.lineTo(b4x, b4y);
            ctx.closePath();
            fill(tool.headCol[0], tool.headCol[1], tool.headCol[2]);
            ctx.fill();
            strokeWeight(3);
            stroke(0, 0, 0);
            ctx.stroke();
        }

        // Player hand gripping handle (exact 1.0 style)
        fill(0, 0, 0);
        ellipse(sx + cos(pr) * 34, sy + sin(pr) * 34, 11, 11, 0);
        fill(255, 200, 155);
        ellipse(sx + cos(pr) * 34, sy + sin(pr) * 34, 9, 9, 0);
    } else if(typeof SWORD_STATS !== "undefined" && SWORD_STATS[item]) {
        // Custom Blacksmith forged swords (exact simple Adventure Game 1.0 flat blade style!)
        var sw = SWORD_STATS[item];
        var sx = px - cam.x;
        var sy = py - cam.y;
        var hc = sw.handleCol;
        var bc = sw.bladeCol;
        var perp = pr + Math.PI / 2;

        // Handle
        strokeWeight(8);
        stroke(hc[0], hc[1], hc[2]);
        line(sx + cos(pr) * 52, sy + sin(pr) * 52, sx + cos(pr) * 26, sy + sin(pr) * 26);

        // Crossguard
        strokeWeight(7);
        stroke(0, 0, 0);
        line(sx + cos(pr) * 52 + cos(perp) * 16, sy + sin(pr) * 52 + sin(perp) * 16,
             sx + cos(pr) * 52 - cos(perp) * 16, sy + sin(pr) * 52 - sin(perp) * 16);

        // Blade outline + flat fill + triangle tip
        strokeWeight(sw.width + 4);
        stroke(0, 0, 0);
        line(sx + cos(pr) * 52, sy + sin(pr) * 52, sx + cos(pr) * sw.len, sy + sin(pr) * sw.len);
        strokeWeight(sw.width);
        stroke(bc[0], bc[1], bc[2]);
        line(sx + cos(pr) * 52, sy + sin(pr) * 52, sx + cos(pr) * sw.len, sy + sin(pr) * sw.len);

        fill(bc[0], bc[1], bc[2]);
        var hw = sw.width * 0.55;
        triangle(
            sx + cos(pr) * sw.tip, sy + sin(pr) * sw.tip,
            sx + cos(pr) * (sw.len - 1) + cos(perp) * hw, sy + sin(pr) * (sw.len - 1) + sin(perp) * hw,
            sx + cos(pr) * (sw.len - 1) - cos(perp) * hw, sy + sin(pr) * (sw.len - 1) - sin(perp) * hw
        );

        // Hand
        fill(255, 200, 155);
        ellipse(sx + cos(pr) * 35, sy + sin(pr) * 35, 10, 10, 0);
    } else if(typeof CONSUMABLE_ITEMS !== "undefined" && CONSUMABLE_ITEMS[item]) {
        // Holding a Bandage or Potion in your hand!
        var cDef = CONSUMABLE_ITEMS[item];
        var hx = px + cos(pr) * 32 - cam.x;
        var hy = py + sin(pr) * 32 - cam.y;
        if(cDef.kind === "bandage") {
            fill(0, 0, 0);
            rect(hx - 10, hy - 7, 20, 14);
            fill(cDef.color[0], cDef.color[1], cDef.color[2]);
            rect(hx - 8, hy - 5, 16, 10);
            fill(cDef.accent[0], cDef.accent[1], cDef.accent[2]);
            rect(hx - 4, hy - 1.5, 8, 3);
            rect(hx - 1.5, hy - 4, 3, 8);
        } else {
            fill(0, 0, 0);
            ellipse(hx, hy, 10, 10, 0);
            fill(cDef.color[0], cDef.color[1], cDef.color[2]);
            ellipse(hx, hy, 7.5, 7.5, 0);
            fill(140, 92, 48);
            rect(hx - 3, hy - 10, 6, 4);
        }
    } else if(typeof RUNE_DEFS !== "undefined" && RUNE_DEFS[item]) {
        var rDef = RUNE_DEFS[item];
        var hx = px + cos(pr) * 32 - cam.x;
        var hy = py + sin(pr) * 32 - cam.y;
        fill(0, 0, 0);
        ellipse(hx, hy, 10, 10, 0);
        fill(rDef.color[0], rDef.color[1], rDef.color[2]);
        ellipse(hx, hy, 7, 7, 0);
    } else if(typeof RESOURCE_ITEMS !== "undefined" && RESOURCE_ITEMS[item]) {
        // Holding a resource block/ore in your hand (Minecraft-like!)
        var rc = RESOURCE_ITEMS[item].color;
        var hx = px + cos(pr) * 34 - cam.x;
        var hy = py + sin(pr) * 34 - cam.y;
        fill(0, 0, 0);
        rect(hx - 9, hy - 9, 18, 18);
        fill(rc[0], rc[1], rc[2]);
        rect(hx - 7, hy - 7, 14, 14);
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
    var nowMs = Date.now();
    var aimDt = Math.min(0.05, Math.max(0.004, (nowMs - this._lastAimTime) / 1000));
    this._lastAimTime = nowMs;
    var prevAimR = this.r;
    var nextR = atan2((this.y - cam.y) - mouseY, (this.x - cam.x) - mouseX) + Math.PI;
    var signedDiff = nextR - this.r;
    while(signedDiff > Math.PI) signedDiff -= Math.PI * 2;
    while(signedDiff < -Math.PI) signedDiff += Math.PI * 2;
    if(signedDiff > 0.015) this.swingDir = 1;
    else if(signedDiff < -0.015) this.swingDir = -1;
    this.weponSpd = Math.abs(signedDiff);
    var instantVel = Math.abs(signedDiff) / aimDt;
    this.swingVel = Math.max(instantVel, this.swingVel * 0.85);
    if(this.swingVel < 0.05) this.swingVel = 0;
    this.r = nextR;

    var uiOpen = (typeof inventoryOpen !== "undefined" && inventoryOpen) || (typeof skillTreeOpen !== "undefined" && skillTreeOpen) || (typeof mapOpen !== "undefined" && mapOpen) || (typeof isSocialModalBlocking === "function" && isSocialModalBlocking());
    if(!uiOpen && Math.abs(signedDiff) > 0.16 && typeof spawnSlashTrail === "function" && typeof SWORD_STATS !== "undefined") {
        var heldSw = SWORD_STATS[this.inventory[this.selectedInventory]];
        if(heldSw) spawnSlashTrail(this.x, this.y, nextR, prevAimR, heldSw.len || 105, heldSw.bladeCol);
    }
    var skillB = typeof getPlayerSkillBonuses === "function" ? getPlayerSkillBonuses(this) : null;
    var buffB = typeof getPlayerBuffBonuses === "function" ? getPlayerBuffBonuses(this) : null;
    var runeB = typeof getPlayerRuneBonuses === "function" ? getPlayerRuneBonuses(this) : null;

    // Dodge in held WASD direction (or forward where facing if no movement key held) + i-frames
    // Locked behind Dodge Roll in the Stamina/Rogue Skill Tree!
    if(!uiOpen && skillB && skillB.canDodge && keys[16] && this.dashCool <= 0 && this.stamina >= 25) {
        this.stamina-=25;
        var dashX = (keys[68] || keys[39] ? 1 : 0) - (keys[65] || keys[37] ? 1 : 0);
        var dashY = (keys[83] || keys[40] ? 1 : 0) - (keys[87] || keys[38] ? 1 : 0);
        var dashAngle = (dashX !== 0 || dashY !== 0) ? atan2(dashY, dashX) : this.r;
        this.aX = cos(dashAngle) * 20;
        this.aY = sin(dashAngle) * 20;
        this.dashCool = skillB.dodgeCooldown || 250;
        this.invulnFrames = skillB.dodgeIframes || 45;
        if(typeof GameSFX !== "undefined") GameSFX.playDodge();
    }
    // Support Heal Pulse ([H] key) from Mage/Support Skill Tree
    if(!uiOpen && skillB && skillB.canSupportHeal && keys[72] && nowMs >= (this.supportHealCoolUntil || 0) && this.mana >= 35) {
        this.mana -= 35;
        this.supportHealCoolUntil = nowMs + 5000;
        var hPct = skillB.supportHealPct || 0.25;
        var healAmount = this.maxHp * hPct;
        this.hp = constrain(this.hp + healAmount, 0, this.maxHp);
        if(typeof GameSFX !== "undefined") GameSFX.playHeal();
        if(typeof spawnDamageNumber === "function") spawnDamageNumber(this.x, this.y - 26, Math.round(healAmount), "heal");
        if(typeof spawnSupportHealRing === "function") spawnSupportHealRing(this.x, this.y, 320);
        if(window.mp) window.mp.sendSupportHeal(scene, 320, hPct);
    }
    this.dashCool-=1;
    if(this.invulnFrames > 0) {
        this.invulnFrames -= 1;
        if(this.invulnFrames % 4 === 0) {
            this.dodgeTrail.push({ x: this.x, y: this.y, life: 16 });
        }
    }
    if(this.gatherCool > 0) {
        this.gatherCool -= 1;
    }
    this.x+=this.aX;
    this.y+=this.aY;
    this.aX*=0.95;
    this.aY*=0.95;

    // Dodge afterimage rings
    for(var dtIdx = this.dodgeTrail.length - 1; dtIdx >= 0; dtIdx -= 1) {
        var tr = this.dodgeTrail[dtIdx];
        var ta = (tr.life / 16) * 0.4;
        fill(180, 240, 255, ta);
        ellipse(tr.x - cam.x, tr.y - cam.y, 19, 19, 0);
        tr.life -= 1;
        if(tr.life <= 0) this.dodgeTrail.splice(dtIdx, 1);
    }

    var bodyAlpha = this.invulnFrames > 0 ? 0.65 : 1;
    fill(0, 0, 0, 0.22 * bodyAlpha);
    ellipse(this.x - cam.x, this.y - cam.y + 15, 22, 9, 0);
    fill(0, 0, 0, bodyAlpha);
    ellipse(this.x - cam.x, this.y - cam.y, 23, 23, 0);
    fill(255, 200, 155, bodyAlpha);
    ellipse(this.x - cam.x, this.y - cam.y, 20, 20, 0);
    drawPlayerArmor(this.x, this.y, this.armorSlots);
    if(this.invulnFrames > 0) {
        strokeWeight(3);
        stroke(170, 245, 255, 0.85);
        eEllipse(this.x - cam.x, this.y - cam.y, 26, 26, 0);
    }
    fill(0, 0, 0);
    rect(this.x - cam.x - this.size - 2, this.y - cam.y + this.size + 10, this.size * 2 + 4, 9)
    fill(255, 0, 0);
    rect(this.x - cam.x - this.size, this.y - cam.y + this.size + 12, this.size * 2, 5);
    fill(0, 255, 0);
    rect(this.x - cam.x - this.size, this.y - cam.y + this.size + 12, constrain((this.hp/this.maxHp), 0, 1) * (this.size * 2), 5)
    drawPlayerWeapon(player.x, player.y, player.r, this.inventory[this.selectedInventory], this.attacking, this.swingDir);

    // Draw Lightning Rune chain arcs VFX
    if(this.lightningArcs && this.lightningArcs.length > 0) {
        for(var li = this.lightningArcs.length - 1; li >= 0; li--) {
            var arcObj = this.lightningArcs[li];
            var la = arcObj.life / 14;
            strokeWeight(4);
            stroke(255, 240, 90, la);
            var mx = (arcObj.x1 + arcObj.x2) / 2 + arcObj.jx;
            var my = (arcObj.y1 + arcObj.y2) / 2 + arcObj.jy;
            line(arcObj.x1 - cam.x, arcObj.y1 - cam.y, mx - cam.x, my - cam.y);
            line(mx - cam.x, my - cam.y, arcObj.x2 - cam.x, arcObj.y2 - cam.y);
            strokeWeight(2);
            stroke(255, 255, 230, la);
            line(arcObj.x1 - cam.x, arcObj.y1 - cam.y, mx - cam.x, my - cam.y);
            line(mx - cam.x, my - cam.y, arcObj.x2 - cam.x, arcObj.y2 - cam.y);
            arcObj.life -= 1;
            if(arcObj.life <= 0) this.lightningArcs.splice(li, 1);
        }
    }

    // Draw bouncy ground drops, transparent village walls/buildings, swaying tree canopies & chips OVER players but UNDER HUD!
    if(scene === "adventure" && typeof drawWorldForeground === "function") {
        drawWorldForeground();
    }
    if(typeof drawSupportHealRings === "function") {
        drawSupportHealRings();
    }

    // Quick-access Mana Potion & Bandage HUD buttons synced directly with real inventory items!
    var manaPotCount = typeof getInventoryItemCount === "function" ? getInventoryItemCount(this, "Mana Potion") : manaPotionT1;
    var bandageCount = typeof getInventoryItemCount === "function" ? getInventoryItemCount(this, "Bandage") : bandagesT1;
    button(20, canvas.height - 215, 55, 55, [100, 100, 100], function() {
        if(!uiOpen && itemCoolDown <= 0 && manaPotCount > 0 && typeof useConsumableItem === "function") {
            useConsumableItem(player, "Mana Potion");
            itemCoolDown = 70;
        }
    }, [manaPotCount + " [M]", 18]);
    button(90, canvas.height - 215, 55, 55, [100, 100, 100], function() {
        if(!uiOpen && itemCoolDown <= 0 && bandageCount > 0 && typeof useConsumableItem === "function") {
            useConsumableItem(player, "Bandage");
            itemCoolDown = 70;
        }
    }, [bandageCount + " [B]", 18]);

    // Active Timed Potion Buff Badges (clean compact pills above quick-use buttons)
    if(this.activeBuffs) {
        var bKeys = Object.keys(this.activeBuffs);
        var bX = 20;
        var bY = canvas.height - 252;
        for(var bi = 0; bi < bKeys.length; bi++) {
            var bfObj = this.activeBuffs[bKeys[bi]];
            if(!bfObj) continue;
            var remS = Math.max(0, Math.ceil((bfObj.expiresAt - nowMs) / 1000));
            if(remS <= 0) continue;
            var bLbl = bfObj.name.replace(" Potion", "") + " " + remS + "s";
            fill(0, 0, 0, 0.72);
            rect(bX - 2, bY - 2, 106, 26);
            fill(bfObj.color[0], bfObj.color[1], bfObj.color[2], 0.9);
            rect(bX, bY, 6, 22);
            fill(245, 245, 250);
            textAlign("left");
            text(bLbl, bX + 12, bY + 16, 13);
            bX += 114;
        }
    }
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
    var cdE = (projectileStats[this.atkE] || projectileStats["None"]).reload || 1;
    var cdF = (projectileStats[this.atkF] || projectileStats["None"]).reload || 1;
    var cdQ = (projectileStats[this.atkQ] || projectileStats["None"]).reload || 1;
    var cdC = (projectileStats[this.atkC] || projectileStats["None"]).reload || 1;
    rect(23, canvas.height - 113, 34, -34 * constrain(Math.max(0, this.atkCoolE) / cdE, 0, 1));
    rect(73, canvas.height - 113, 34, -34 * constrain(Math.max(0, this.atkCoolF) / cdF, 0, 1));
    rect(123, canvas.height - 113, 34, -34 * constrain(Math.max(0, this.atkCoolQ) / cdQ, 0, 1));
    rect(173, canvas.height - 113, 34, -34 * constrain(Math.max(0, this.atkCoolC) / cdC, 0, 1));
    
    fill(0, 0, 0)
    textAlign("center");
    text("E", 40, canvas.height - 123, 20);
    text("F", 90, canvas.height - 123, 20);
    text("Q", 140, canvas.height - 123, 20);
    text("C", 190, canvas.height - 123, 20);
    if(skillB && skillB.canSupportHeal) {
        fill(0, 0, 0);
        rect(220, canvas.height - 150, 40, 40);
        fill(70, 120, 82);
        rect(223, canvas.height - 147, 34, 34);
        var healRem = Math.max(0, (this.supportHealCoolUntil || 0) - nowMs);
        fill(150, 150, 150);
        rect(223, canvas.height - 113, 34, -34 * constrain(healRem / 5000, 0, 1));
        fill(0, 0, 0);
        text("H", 240, canvas.height - 123, 20);
    }
    fill(0, 0, 200);
    rect(15, canvas.height - 30, constrain(this.mana/this.maxMana, 0, 1) * 200, 25);
    fill(200, 150, 30);
    rect(15, canvas.height - 65, constrain(this.stamina/this.maxStamina, 0, 1) * 200, 25);
    fill(250, 200, 40);
    rect(15, canvas.height - 100, constrain(this.exp/expNeeded, 0, 1) * 200, 25);

    fill(0, 0, 0)
    text(Math.round(Math.min(this.mana, this.maxMana)) + "/" + Math.round(this.maxMana), 115, canvas.height - 10, 18);
    text(Math.round(Math.min(this.stamina, this.maxStamina)) + "/" + Math.round(this.maxStamina), 115, canvas.height - 45, 18);
    text(Math.round(Math.min(this.exp, expNeeded)) + "/" + Math.round(expNeeded), 115, canvas.height - 80, 18);

    // Use consumable (Potion or Bandage) directly from selected Hotbar slot on left-click!
    var activeItem = this.inventory[this.selectedInventory];
    if(typeof isConsumableItem === "function" && isConsumableItem(activeItem) && clicked && !uiOpen && itemCoolDown <= 0) {
        // Avoid consuming when clicking a hotbar slot or HUD button in the right corner
        var overHotbar = mouseX >= canvas.width - 220 && mouseY >= canvas.height - 355;
        var overTopBtns = mouseX >= canvas.width - 260 && mouseY <= 305;
        if(!overHotbar && !overTopBtns && useConsumableItem(this, activeItem, this.selectedInventory)) {
            itemCoolDown = 55;
            if(typeof buy !== "undefined" && buy && buy.play) { try { buy.play(); } catch(e) {} }
        }
    }

    // Chopping / Mining mechanic: requires actual swing speed (no resting tool on node) + node i-frames!
    var activeTool = typeof TOOL_STATS !== "undefined" ? TOOL_STATS[activeItem] : null;
    if(activeTool && typeof worldNodes !== "undefined" && scene === "adventure" && !uiOpen && this.stamina >= 1) {
        var toolPoints = [38, 56, 74, 88];
        var swingReach = Math.min(this.weponSpd * 10, 18);
        var hitNode = null;
        var wrongKindNode = null;

        for(var nIdx = 0; nIdx < worldNodes.length; nIdx += 1) {
            var nd = worldNodes[nIdx];
            if(!nd || nd.depleted) continue;
            if(Math.abs(nd.x - this.x) > 150 || Math.abs(nd.y - this.y) > 150) continue;
            var hitR = (nd.category === "tree" ? nd.size * 1.05 : nd.size * 1.15) + 12 + swingReach;
            var touched = false;
            for(var tp = 0; tp < toolPoints.length; tp += 1) {
                var tx = this.x + cos(this.r) * toolPoints[tp];
                var ty = this.y + sin(this.r) * toolPoints[tp];
                if(dist(nd.x, nd.y, tx, ty) < hitR) {
                    touched = true;
                    break;
                }
            }
            if(!touched) continue;

            var validMatch =
                (activeTool.kind === "axe" && nd.category === "tree") ||
                (activeTool.kind === "pickaxe" && (nd.category === "rock" || nd.category === "ore"));

            if(validMatch) {
                hitNode = nd;
                break;
            } else {
                wrongKindNode = nd;
            }
        }

        // Only register a hit when actually swinging (or clicking) AND the node is not in i-frames!
        var nowGather = Date.now();
        var swingingEnough = this.swingVel >= 1.8 || clicked;
        if(hitNode && nowGather >= (hitNode.invulnUntil || 0) && swingingEnough) {
            var effectiveVel = Math.max(this.swingVel, clicked ? 6.5 : 0);
            var swingScale = constrain(effectiveVel / 8.0, 0.35, 2.2);
            var harvestMult = (runeB ? runeB.harvestPowerMult : 1) * (buffB ? buffB.miningMult : 1);
            var gatherDmg = Math.max(2, Math.round(activeTool.power * swingScale * harvestMult));
            // Cap single-hit damage so starter tools never 1-shot trees or rocks
            gatherDmg = Math.min(gatherDmg, Math.round(hitNode.maxHp * 0.48));
            hitNode.hp -= gatherDmg;
            if(typeof hitNode.triggerHitPop === "function") hitNode.triggerHitPop(1.0);
            else { hitNode.hitFlash = 8; hitNode.shake = 9; }
            hitNode.invulnUntil = nowGather + (buffB && buffB.miningMult > 1 ? 185 : 260);
            hitNode._lastLocalHitAt = nowGather;

            var pal = typeof NODE_PALETTES !== "undefined" && NODE_PALETTES[hitNode.kind];
            if(typeof spawnChipBurst === "function" && pal) {
                spawnChipBurst(hitNode.x, hitNode.y - (hitNode.category === "tree" ? 28 : 8), pal.chip, 5, 6);
                if(pal.leafChip) {
                    spawnChipBurst(hitNode.x, hitNode.y - hitNode.size * 2.4, pal.leafChip, 3, 7);
                }
            }

            if(typeof GameSFX !== "undefined") {
                if(activeTool.kind === "axe") GameSFX.playChop();
                else GameSFX.playMine();
            }
            if(window.mp && window.mp.isOnline()) {
                window.mp.reportNodeHit(hitNode, gatherDmg);
            } else if(hitNode.hp <= 0) {
                hitNode.depleted = true;
                hitNode.respawnAt = Date.now() + (hitNode.category === "ore" ? 40000 : 28000);
                if(typeof spawnChipBurst === "function" && pal) {
                    spawnChipBurst(hitNode.x, hitNode.y - 16, pal.chip, 10, 6);
                }
                var dropBonus = (runeB && runeB.harvestBonusDropChance > 0 && Math.random() < runeB.harvestBonusDropChance) ? 1 : 0;
                if(typeof recordGameEvent === "function") recordGameEvent("gather", hitNode.dropItem, hitNode.dropQty + dropBonus);
                if(typeof spawnDroppedItems === "function") {
                    spawnDroppedItems(hitNode.x, hitNode.y, hitNode.dropItem, hitNode.dropQty + dropBonus, true);
                }
            }
        } else if(wrongKindNode && swingingEnough && (Date.now() - wrongToolNoticeAt) > 1800) {
            wrongToolNoticeAt = Date.now();
            var hint = wrongKindNode.category === "tree" ? "Use Axe [4] for Trees" : "Use Pickaxe [3] for Ores & Rocks";
            popUps.push(new popUp(hint, canvas.width / 2, canvas.height / 3, 24, 120));
        }
    }
    if(this.inventory[this.selectedInventory] === "Ring of Slimes Lv. 1") {
        if(clicked && !uiOpen) {
            if(this.mana >= 60) {
                if(allySlimes < 6) {
                    this.mana-=60;
                    summonSlimesForPlayer([{x: player.x + random(-100, 100), y: player.y + random(-100, 100), type: "Slime Lv. 1"}]);
                } else {
                    popUps.push(new popUp("Reached unit cap", canvas.width/2, canvas.height/4, 34, 140));
                }
            } else {
                popUps.push(new popUp("Not enough mana", canvas.width/2, canvas.height/4, 34, 140));
            }
        }
    } else if(this.inventory[this.selectedInventory] === "Ring of Slimes Lv. 2") {
        if(clicked && !uiOpen) {
            if(this.mana >= 110) {
                if(allySlimes < 10) {
                    this.mana-=110;
                    var batch = [];
                    for(var i = 0; i < 2; i+=1) batch.push({x: player.x + random(-100, 100), y: player.y + random(-100, 100), type: "Slime Lv. 2"});
                    summonSlimesForPlayer(batch);
                } else {
                    popUps.push(new popUp("Reached unit cap", canvas.width/2, canvas.height/4, 34, 140));
                }
            } else {
                popUps.push(new popUp("Not enough mana", canvas.width/2, canvas.height/4, 34, 140));
            }
        }
    } else if(this.inventory[this.selectedInventory] === "Ring of Slimes Lv. 3") {
        if(clicked && !uiOpen) {
            if(this.mana >= 180) {
                if(allySlimes < 10) {
                    this.mana-=180;
                    var batch = [];
                    for(var i = 0; i < 2; i+=1) batch.push({x: player.x + random(-100, 100), y: player.y + random(-100, 100), type: "Slime Lv. 2"});
                    batch.push({x: player.x + random(-100, 100), y: player.y + random(-100, 100), type: "KingSlime Lv. 1"});
                    summonSlimesForPlayer(batch);
                } else {
                    popUps.push(new popUp("Reached unit cap", canvas.width/2, canvas.height/4, 34, 140));
                }
            } else {
                popUps.push(new popUp("Not enough mana", canvas.width/2, canvas.height/4, 34, 140));
            }
        }
    } else if(this.inventory[this.selectedInventory] === "Ring of Slimes Lv. 4") {
        if(clicked && !uiOpen) {
            if(this.mana >= 280) {
                if(allySlimes < 12) {
                    this.mana-=280;
                    var batch = [];
                    for(var i = 0; i < 4; i+=1) batch.push({x: player.x + random(-100, 100), y: player.y + random(-100, 100), type: "Slime Lv. 3"});
                    batch.push({x: player.x + random(-100, 100), y: player.y + random(-100, 100), type: "KingSlime Lv. 1"});
                    summonSlimesForPlayer(batch);
                } else {
                    popUps.push(new popUp("Reached unit cap", canvas.width/2, canvas.height/4, 34, 140));
                }
            } else {
                popUps.push(new popUp("Not enough mana", canvas.width/2, canvas.height/4, 34, 140));
            }
        }
    } else if(this.inventory[this.selectedInventory] === "Ring of Slimes Lv. 5") {
        if(clicked && !uiOpen) {
            if(this.mana >= 420) {
                if(allySlimes < 10) {
                    this.mana-=420;
                    var batch = [];
                    for(var i = 0; i < 3; i+=1) batch.push({x: player.x + random(-100, 100), y: player.y + random(-100, 100), type: "Slime Lv. 4"});
                    summonSlimesForPlayer(batch);
                } else {
                    popUps.push(new popUp("Reached unit cap", canvas.width/2, canvas.height/4, 34, 140));
                }
            } else {
                popUps.push(new popUp("Not enough mana", canvas.width/2, canvas.height/4, 34, 140));
            }
        }
    } else if(this.inventory[this.selectedInventory] === "Ring of Slimes Lv. 6") {
        if(clicked && !uiOpen) {
            if(this.mana >= 600) {
                if(allySlimes < 6) {
                    this.mana-=600;
                    summonSlimesForPlayer([{x: player.x + random(-100, 100), y: player.y + random(-100, 100), type: "Slime Lv. 5"}]);
                } else {
                    popUps.push(new popUp("Reached unit cap", canvas.width/2, canvas.height/4, 34, 140));
                }
            } else {
                popUps.push(new popUp("Not enough mana", canvas.width/2, canvas.height/4, 34, 140));
            }
        }
    }
    fill(0, 0, 0, 0.5);
    var prevSel = this.selectedInventory;
    var hbCount = (this.hotbarSlots && this.hotbarSlots.length) || 6;
    for(var i = 0; i < hbCount; i+=1) {
        var slotX = canvas.width - 216;
        var slotY = canvas.height - 52 - i * 50;
        var slotHover = mouseX >= slotX && mouseX <= slotX + 206 && mouseY >= slotY && mouseY <= slotY + 44;
        if(slotHover && clicked && !uiOpen) {
            this.selectedInventory = i;
        }
        if(this.selectedInventory !== i) {
            fill(0, 0, 0, slotHover ? 0.34 : 0.22);
        } else {
            fill(0, 0, 0, 0.5);
        }
        if(!uiOpen && keys[49 + i]) {
            this.selectedInventory = i;
        }
        rect(slotX, slotY, 206, 44);
        var hbObj = this.hotbarSlots && this.hotbarSlots[i];
        if(hbObj && typeof drawItemIcon === "function") {
            drawItemIcon(slotX + 5, slotY + 4, 36, hbObj.id, hbObj.rune);
        }
        textAlign("left");
        fill(255, 255, 255);
        var hbText = hbObj ? (hbObj.id + (hbObj.qty > 1 ? " x" + hbObj.qty : "")) : "empty";
        text((i + 1) + ". " + hbText, slotX + 45, slotY + 27, 14);
    }
    if(this.selectedInventory !== prevSel && typeof syncPlayerDerivedStats === "function") {
        syncPlayerDerivedStats(this);
    }
    if(this.exp > expNeeded) {
        this.exp -= expNeeded;
        this.lvl += 1;
        this.baseMaxHp = (this.baseMaxHp || 100) + (this.lvl * this.lvl) * 0.2;
        this.baseHpRegen = (this.baseHpRegen || 0.02) + this.baseMaxHp / 3000;
        this.baseMaxMana = (this.baseMaxMana || 100) + (this.lvl * this.lvl) * 0.2;
        this.baseManaRegen = (this.baseManaRegen || 0.01) + this.baseMaxMana / 3000;
        this.upgrades += 1;
        this.skillPoints = (this.skillPoints || 0) + 1;
        if(typeof syncPlayerDerivedStats === "function") syncPlayerDerivedStats(this);
        this.mana = this.maxMana;
        this.stamina = this.maxStamina;
        this.hp = this.maxHp;
        if(typeof savePlayerSkillState === "function") savePlayerSkillState(this);
        if(typeof GameSFX !== "undefined") GameSFX.playLevelUp();
        popUps.push(new popUp("Level Up! +1 Skill Point [K]", canvas.width / 2, canvas.height / 4, 28, 200));
    }
    if(!uiOpen) {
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
    if(!uiOpen) {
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
    }
    var spellAllowed = atk !== "None" && (typeof canUseSpell !== "function" || canUseSpell(this, atk));
    if(spellAllowed) {
      var cdMult = skillB ? skillB.spellCooldownMult : 1;
      if(this[use] <= 0 && atk == "Mana Burst" && this.mana >= 65) {
        this.mana-=65;
        this[use] = Math.round(180 * cdMult);
        this.atacking = true;
        for(var j = 0; j < 2; j++) {
          for(var i = -6; i < 6; i++) {
            projectiles.push(new projectile(player.x, player.y, player.r + (i * 0.12), "minigun", "ally"))
          }
        }
        if(window.mp) window.mp.sendProjectile(scene, player.x, player.y, player.r, "minigun", true);
      } else if(this[use] <= 0 && projectileStats[atk] && this.mana >= projectileStats[atk].cost) {
          this.mana-= projectileStats[atk].cost;
          this[use] = Math.round(projectileStats[atk].reload * cdMult);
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
