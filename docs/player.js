var player = 0;

// =========================================================
// PLAYER ENTITY, CLEAN ARMOR & WEAPON MODELS, ACTIVE SKILLS,
// CLASS ARCHETYPES, RAGE / FLASHSTEP, & STREAMLINED HUD
// =========================================================

function Player() {
    this.x = parseInt(localStorage.getItem("x"), 10) || 200;
    this.y = parseInt(localStorage.getItem("y"), 10) || 0;
    this.armor = localStorage.getItem("armor") || "none";
    this.armorPoint = parseFloat(localStorage.getItem("armorPoint")) || 0;
    this.spd = parseFloat(localStorage.getItem("spd")) || 1;
    this.maxStamina = parseInt(localStorage.getItem("maxStamina"), 10) || 100;
    this.staminaRegen = parseFloat(localStorage.getItem("staminaRegen")) || 0.04;
    this.team = "ally";
    this.player = true;
    this.stamina = parseInt(localStorage.getItem("stamina"), 10) || 100;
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

    // Clean flat base pools & flat real-number regens (level scaling is +3%/lvl in recomputePlayerSkillStats!)
    this.baseMaxHp = 100;
    this.baseMaxMana = 100;
    this.baseMaxStamina = 100;
    this.baseSpd = 1;
    this.baseHpRegen = 0.01;
    this.baseManaRegen = 0.015;
    this.baseStaminaRegen = 0.04;

    this.lvl = Math.max(1, parseInt(localStorage.getItem("lvl"), 10) || 1);
    this.exp = Math.max(0, parseInt(localStorage.getItem("exp"), 10) || 0);
    this.strength = parseInt(localStorage.getItem("strength"), 10) || 100;
    this.hp = parseInt(localStorage.getItem("hp"), 10) || this.baseMaxHp;
    this.maxHp = this.baseMaxHp;
    this.mana = parseInt(localStorage.getItem("mana"), 10) || this.baseMaxMana;
    this.maxMana = this.baseMaxMana;
    this.manaRegen = this.baseManaRegen;
    this.hpRegen = this.baseHpRegen;
    this.weponDamage = parseInt(localStorage.getItem("weponDamage"), 10) || 18;
    this.wepon = localStorage.getItem("wepon") || "Iron Sword";
    this.weponCollision = (localStorage.getItem("weponCollision") || "30,45,60,75").split(",");
    this.weponKnockback = 0.7;
    this.inventory = (localStorage.getItem("inventory") || "Iron Sword,none,Wood Pickaxe,Wood Axe").split(",");
    this.inventory[0] = this.inventory[0].replace("[", "");
    if (!this.inventory[2] || this.inventory[2] === "none") this.inventory[2] = "Wood Pickaxe";
    if (!this.inventory[3] || this.inventory[3] === "none") this.inventory[3] = "Wood Axe";

    try {
        this.bag = JSON.parse(localStorage.getItem("playerBag") || "{}");
        if (!this.bag || typeof this.bag !== "object") this.bag = {};
    } catch (e) {
        this.bag = {};
    }

    // 6-slot Hotbar, 20-slot Main Grid, 30-slot Village Storage Chest, 4 Equipment Slots (Helm/Chest/Legs/Artifact)
    this.hotbarSlots = [null, null, null, null, null, null];
    try {
        var savedHb = JSON.parse(localStorage.getItem("hotbarSlots") || "null");
        if (Array.isArray(savedHb) && savedHb.length >= 4) {
            for (var hi = 0; hi < 6; hi++) {
                this.hotbarSlots[hi] = savedHb[hi] || null;
            }
        } else {
            for (var hi2 = 0; hi2 < 4; hi2++) {
                this.hotbarSlots[hi2] = (this.inventory[hi2] && this.inventory[hi2] !== "none") ? { id: this.inventory[hi2], qty: 1 } : null;
            }
        }
    } catch (e) {
        for (var hi3 = 0; hi3 < 4; hi3++) {
            this.hotbarSlots[hi3] = (this.inventory[hi3] && this.inventory[hi3] !== "none") ? { id: this.inventory[hi3], qty: 1 } : null;
        }
    }
    this.activeBuffs = {};
    this.lightningArcs = [];
    this.skillRings = [];

    this.invSlots = [];
    for (var iv = 0; iv < 20; iv++) this.invSlots.push(null);
    try {
        var savedInv = JSON.parse(localStorage.getItem("invSlots") || "null");
        if (Array.isArray(savedInv) && savedInv.length === 20) {
            this.invSlots = savedInv;
        } else {
            var slotCursor = 0;
            for (var bKey in this.bag) {
                if (this.bag[bKey] > 0 && slotCursor < 20) {
                    this.invSlots[slotCursor++] = { id: bKey, qty: this.bag[bKey] };
                }
            }
        }
    } catch (e) {}

    this.armorSlots = { helmet: null, chestplate: null, leggings: null, artifact: null };
    try {
        var savedArmor = JSON.parse(localStorage.getItem("armorSlots") || "null");
        if (savedArmor && typeof savedArmor === "object") {
            this.armorSlots = {
                helmet: savedArmor.helmet || null,
                chestplate: savedArmor.chestplate || null,
                leggings: savedArmor.leggings || null,
                artifact: savedArmor.artifact || null
            };
        } else if (this.armor && this.armor !== "none") {
            var legacyMap = { "bronze armor": "Bronze", "iron armor": "Iron", "gold armor": "Gold", "diamond armor": "Diamond" };
            var pref = legacyMap[this.armor];
            if (pref) {
                this.armorSlots = {
                    helmet: { id: pref + " Helmet", qty: 1 },
                    chestplate: { id: pref + " Chestplate", qty: 1 },
                    leggings: { id: pref + " Leggings", qty: 1 },
                    artifact: null
                };
            }
        }
    } catch (e) {}

    this.starterClass = localStorage.getItem("starterClass") || localStorage.getItem("chosenClass") || null;
    this.chosenClass = this.starterClass;
    if (typeof ensurePlayerStorageSlots === "function") {
        ensurePlayerStorageSlots(this);
    } else {
        this.storageSlots = [];
        for (var st = 0; st < 30; st++) this.storageSlots.push(null);
    }

    this.blacksmithJob = null;
    try {
        var savedJob = JSON.parse(localStorage.getItem("blacksmithJob") || "null");
        if (savedJob && savedJob.itemId && savedJob.finishAt) {
            this.blacksmithJob = savedJob;
        }
    } catch (e) {}

    this.upgradeOn = parseInt(localStorage.getItem("upgradeOn"), 10) || 1;
    this.upgrades = parseInt(localStorage.getItem("upgrades"), 10) || this.lvl;
    this.skills = {};
    try {
        var savedSkills = JSON.parse(localStorage.getItem("playerSkills") || "null");
        if (savedSkills && typeof savedSkills === "object") {
            this.skills = savedSkills;
        }
    } catch (e) {}
    var savedSpRaw = localStorage.getItem("skillPoints");
    if (savedSpRaw !== null && savedSpRaw !== "" && !isNaN(parseInt(savedSpRaw, 10))) {
        this.skillPoints = Math.max(0, parseInt(savedSpRaw, 10));
    } else {
        this.skillPoints = Math.max(1, this.upgrades);
    }

    this.supportHealCoolUntil = 0;
    this.invisibleUntil = 0;
    this.rageUntil = 0;
    this.rageCoolUntil = 0;
    this._rageNeedsCooldown = false;
    this.warCryUntil = 0;
    this.bladeDanceUntil = 0;
    this.bladeDanceNextTick = 0;
    this.weaponShootCool = 0;
    this.shieldBashCool = 0;
    this.shieldBashAnim = 0;
    this.attackCounter = 0;

    this.selectedInventory = 0;
    this.spellInventory = (localStorage.getItem("spellInventory") || "None,None,None,None,None,None,None,None,None,None,None,None").split(",");
    for (var i = 0; i < this.weponCollision.length; i += 1) {
        this.weponCollision[i] = parseInt(this.weponCollision[i], 10) || 45;
    }
    this.attacking = false;
    this.weponSpd = 0;
    this.swingVel = 0;
    this.swingDir = 1;
    this._lastAimTime = Date.now();
    this.chooseUpgrade = false;
    this.dashCool = 0;
    this.invulnFrames = 0;
    this.dodgeTrail = [];
    this.gatherCool = 0;

    if (typeof syncPlayerDerivedStats === "function") {
        syncPlayerDerivedStats(this);
    }
    this.hp = constrain(this.hp, 1, this.maxHp);
    this.mana = constrain(this.mana, 0, this.maxMana);
    this.stamina = constrain(this.stamina, 0, this.maxStamina);
}
player = new Player();

// =========================================================
// CLEAN ARMOR RENDERING — HELMET ON TOP, CHEST & LEGS AS
// CRISP CHARACTER OUTLINE RINGS (ZERO FACE CLUTTER!)
// =========================================================

function resolveArmorSlotColor(armorInput, slotName) {
    if (!armorInput) return null;
    if (typeof armorInput === "string") {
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
    if (pieceId && typeof ARMOR_STATS !== "undefined" && ARMOR_STATS[pieceId]) {
        return ARMOR_STATS[pieceId].color;
    }
    return null;
}

function drawPlayerArmor(px, py, armorInput) {
    var sx = px - cam.x;
    var sy = py - cam.y;

    // 1. Chestplate — crisp colored character outline ring around body perimeter (no center clutter!)
    var chestCol = resolveArmorSlotColor(armorInput, "chestplate");
    if (chestCol) {
        strokeWeight(8);
        stroke(0, 0, 0);
        eEllipse(sx, sy, 22.5, 22.5, 0);
        strokeWeight(4.5);
        stroke(chestCol[0], chestCol[1], chestCol[2]);
        eEllipse(sx, sy, 22.5, 22.5, 0);
    }

    // 2. Leggings — crisp colored lower-hem outline arc (distinct from chest rim!)
    var legCol = resolveArmorSlotColor(armorInput, "leggings");
    if (legCol) {
        var legR = chestCol ? 25.5 : 22.5;
        strokeWeight(7);
        stroke(0, 0, 0);
        eArc(sx, sy, legR, legR, 0.22, Math.PI - 0.22);
        strokeWeight(4);
        stroke(legCol[0], legCol[1], legCol[2]);
        eArc(sx, sy, legR, legR, 0.22, Math.PI - 0.22);
    }

    // 3. Helmet — clean geometric cap seated neatly on crown (keeps face open & recognizable)
    var helmCol = resolveArmorSlotColor(armorInput, "helmet");
    if (helmCol) {
        fill(0, 0, 0);
        arc(sx, sy - 2, 23, 21, -Math.PI, 0);
        rect(sx - 5.5, sy - 4, 11, 10);
        fill(helmCol[0], helmCol[1], helmCol[2]);
        arc(sx, sy - 3, 19.5, 17.5, -Math.PI, 0);
        rect(sx - 3.5, sy - 4, 7, 7);
    }
}

// =========================================================
// WEAPON & ITEM HAND RENDERER (SWORDS, WANDS, BOWS, SHIELDS,
// TOOLS, ARTIFACTS, CONSUMABLES — WITH SPECIES HAND COLOR!)
// =========================================================

function drawPlayerWeapon(px, py, pr, item, attacking, swingDir, handCol) {
    var hcHand = Array.isArray(handCol) ? handCol : [255, 200, 155];
    var sx = px - cam.x;
    var sy = py - cam.y;

    if (item === "Iron Sword") {
        strokeWeight(7);
        if (attacking) stroke(101, 67, 33);
        else stroke(101, 67, 33, 0.5);
        line(sx + cos(pr) * 45, sy + sin(pr) * 45, sx + cos(pr) * 25, sy + sin(pr) * 25);
        strokeWeight(10);
        if (attacking) stroke(100, 100, 100);
        else stroke(100, 100, 100, 0.5);
        fill(100, 100, 100);
        triangle(
            sx + cos(pr) * 105, sy + sin(pr) * 105,
            sx + cos(pr) * 84 + cos(pr + 1.5) * 5, sy + sin(pr) * 84 + sin(pr + 1.5) * 5,
            sx + cos(pr) * 84 + cos(pr - 1.5) * 5, sy + sin(pr) * 84 + sin(pr - 1.5) * 5
        );
        line(sx + cos(pr) * 45, sy + sin(pr) * 45, sx + cos(pr) * 85, sy + sin(pr) * 85);
        fill(0, 0, 0);
        ellipse(sx + cos(pr) * 30, sy + sin(pr) * 30, 11.5, 11.5, 0);
        fill(hcHand[0], hcHand[1], hcHand[2]);
        ellipse(sx + cos(pr) * 30, sy + sin(pr) * 30, 9.5, 9.5, 0);
    } else if (item === "Long Sword") {
        strokeWeight(7);
        if (attacking) stroke(101, 67, 33);
        else stroke(101, 67, 33, 0.5);
        line(sx + cos(pr) * 55, sy + sin(pr) * 55, sx + cos(pr) * 25, sy + sin(pr) * 25);
        strokeWeight(10);
        if (attacking) stroke(100, 100, 100);
        else stroke(100, 100, 100, 0.5);
        fill(Math.max(0, hcHand[0] - 25), Math.max(0, hcHand[1] - 25), Math.max(0, hcHand[2] - 25));
        ellipse(sx + cos(pr) * 35, sy + sin(pr) * 35, 10, 10, 0);
        fill(100, 100, 100);
        triangle(
            sx + cos(pr) * 145, sy + sin(pr) * 145,
            sx + cos(pr) * 124 + cos(pr + 1.5) * 5, sy + sin(pr) * 124 + sin(pr + 1.5) * 5,
            sx + cos(pr) * 124 + cos(pr - 1.5) * 5, sy + sin(pr) * 124 + sin(pr - 1.5) * 5
        );
        line(sx + cos(pr) * 55, sy + sin(pr) * 55, sx + cos(pr) * 125, sy + sin(pr) * 125);
        fill(hcHand[0], hcHand[1], hcHand[2]);
        ellipse(sx + cos(pr) * 40, sy + sin(pr) * 40, 10, 10, 0);
    } else if (item === "Dragon Slayer") {
        strokeWeight(10);
        if (attacking) stroke(88, 53.6, 26.4);
        else stroke(101, 67, 33, 0.5);
        line(sx + cos(pr) * 60, sy + sin(pr) * 60, sx + cos(pr) * 30, sy + sin(pr) * 30);
        if (attacking) stroke(10, 10, 10);
        else stroke(10, 10, 10, 0.5);
        fill(Math.max(0, hcHand[0] - 25), Math.max(0, hcHand[1] - 25), Math.max(0, hcHand[2] - 25));
        ellipse(sx + cos(pr) * 40, sy + sin(pr) * 40, 10, 10, 0);
        strokeWeight(20);
        line(sx + cos(pr) * 60, sy + sin(pr) * 60, sx + cos(pr) * 190, sy + sin(pr) * 190);
        fill(10, 10, 10);
        triangle(
            sx + cos(pr) * 215, sy + sin(pr) * 215,
            sx + cos(pr) * 189 + cos(pr + 1.5) * 12, sy + sin(pr) * 189 + sin(pr + 1.5) * 12,
            sx + cos(pr) * 189 + cos(pr - 1.5) * 12, sy + sin(pr) * 189 + sin(pr - 1.5) * 12
        );
        fill(150, 0, 0);
        triangle(
            sx + cos(pr) * 206, sy + sin(pr) * 206,
            sx + cos(pr) * 189 + cos(pr + 1.5) * 8, sy + sin(pr) * 189 + sin(pr + 1.5) * 8,
            sx + cos(pr) * 189 + cos(pr - 1.5) * 8, sy + sin(pr) * 189 + sin(pr - 1.5) * 8
        );
        strokeWeight(10);
        stroke(150, 0, 0);
        line(sx + cos(pr) * 65, sy + sin(pr) * 65, sx + cos(pr) * 190, sy + sin(pr) * 190);
        fill(100, 0, 0);
        triangle(
            sx + cos(pr) * 200, sy + sin(pr) * 200,
            sx + cos(pr) * 189 + cos(pr + 1.5) * 5, sy + sin(pr) * 189 + sin(pr + 1.5) * 5,
            sx + cos(pr) * 189 + cos(pr - 1.5) * 5, sy + sin(pr) * 189 + sin(pr - 1.5) * 5
        );
        strokeWeight(5);
        stroke(100, 0, 0);
        line(sx + cos(pr) * 70, sy + sin(pr) * 70, sx + cos(pr) * 190, sy + sin(pr) * 190);
        fill(hcHand[0], hcHand[1], hcHand[2]);
        ellipse(sx + cos(pr) * 45, sy + sin(pr) * 45, 10, 10, 0);
    } else if (item === "Dagmor") {
        strokeWeight(10);
        if (attacking) stroke(200, 175, 0);
        else stroke(101, 67, 33, 0.5);
        line(sx + cos(pr) * 60, sy + sin(pr) * 60, sx + cos(pr) * 30, sy + sin(pr) * 30);
        if (attacking) stroke(30, 30, 30);
        else stroke(30, 30, 30, 0.5);
        fill(Math.max(0, hcHand[0] - 25), Math.max(0, hcHand[1] - 25), Math.max(0, hcHand[2] - 25));
        ellipse(sx + cos(pr) * 40, sy + sin(pr) * 40, 10, 10, 0);
        strokeWeight(20);
        line(sx + cos(pr) * 60, sy + sin(pr) * 60, sx + cos(pr) * 155, sy + sin(pr) * 155);
        fill(30, 30, 30);
        triangle(
            sx + cos(pr) * 175, sy + sin(pr) * 175,
            sx + cos(pr) * 154 + cos(pr + 1.5) * 10, sy + sin(pr) * 154 + sin(pr + 1.5) * 10,
            sx + cos(pr) * 154 + cos(pr - 1.5) * 10, sy + sin(pr) * 154 + sin(pr - 1.5) * 10
        );
        fill(255, 215, 0);
        triangle(
            sx + cos(pr) * 70, sy + sin(pr) * 70,
            sx + cos(pr) * 59 + cos(pr + 1.5) * 10, sy + sin(pr) * 59 + sin(pr + 1.5) * 10,
            sx + cos(pr) * 59 + cos(pr - 1.5) * 10, sy + sin(pr) * 59 + sin(pr - 1.5) * 10
        );
        fill(hcHand[0], hcHand[1], hcHand[2]);
        ellipse(sx + cos(pr) * 45, sy + sin(pr) * 45, 10, 10, 0);
    } else if (item === "Penatrator") {
        strokeWeight(10);
        if (attacking) stroke(88, 53.6, 26.4);
        else stroke(101, 67, 33, 0.5);
        line(sx + cos(pr) * 60, sy + sin(pr) * 60, sx + cos(pr) * 30, sy + sin(pr) * 30);
        if (attacking) stroke(150, 150, 150);
        else stroke(150, 150, 150, 0.5);
        fill(Math.max(0, hcHand[0] - 25), Math.max(0, hcHand[1] - 25), Math.max(0, hcHand[2] - 25));
        ellipse(sx + cos(pr) * 40, sy + sin(pr) * 40, 10, 10, 0);
        strokeWeight(20);
        line(sx + cos(pr) * 60, sy + sin(pr) * 60, sx + cos(pr) * 140, sy + sin(pr) * 140);
        fill(150, 150, 150);
        triangle(
            sx + cos(pr) * 160, sy + sin(pr) * 160,
            sx + cos(pr) * 139 + cos(pr + 1.5) * 10, sy + sin(pr) * 139 + sin(pr + 1.5) * 10,
            sx + cos(pr) * 139 + cos(pr - 1.5) * 10, sy + sin(pr) * 139 + sin(pr - 1.5) * 10
        );
        fill(hcHand[0], hcHand[1], hcHand[2]);
        ellipse(sx + cos(pr) * 45, sy + sin(pr) * 45, 10, 10, 0);
        stroke(88, 53.6, 26.4);
        strokeWeight(8);
        line(
            sx + cos(pr) * 60 + cos(pr + Math.PI / 2) * 20,
            sy + sin(pr) * 60 + sin(pr + Math.PI / 2) * 20,
            sx + cos(pr) * 60 - cos(pr + Math.PI / 2) * 20,
            sy + sin(pr) * 60 - sin(pr + Math.PI / 2) * 20
        );
    } else if (typeof WAND_STATS !== "undefined" && WAND_STATS[item]) {
        // Mage Wand / Staff with glowing faceted crystal orb tip
        var wd = WAND_STATS[item];
        var shaftCol = wd.shaftCol || [130, 88, 48];
        var orbCol = wd.orbCol || [72, 198, 255];
        var perpW = pr + Math.PI / 2;
        var tipDist = 72;

        strokeWeight(10);
        stroke(0, 0, 0);
        line(sx + cos(pr) * 24, sy + sin(pr) * 24, sx + cos(pr) * (tipDist - 4), sy + sin(pr) * (tipDist - 4));
        strokeWeight(6);
        stroke(shaftCol[0], shaftCol[1], shaftCol[2]);
        line(sx + cos(pr) * 25, sy + sin(pr) * 25, sx + cos(pr) * (tipDist - 4), sy + sin(pr) * (tipDist - 4));

        // Decorative collar prong
        strokeWeight(4);
        stroke(0, 0, 0);
        line(
            sx + cos(pr) * (tipDist - 12) + cos(perpW) * 8, sy + sin(pr) * (tipDist - 12) + sin(perpW) * 8,
            sx + cos(pr) * (tipDist - 12) - cos(perpW) * 8, sy + sin(pr) * (tipDist - 12) - sin(perpW) * 8
        );

        // Glowing crystal orb tip
        var ox = sx + cos(pr) * tipDist;
        var oy = sy + sin(pr) * tipDist;
        var pulse = 1 + Math.sin(Date.now() * 0.008) * 0.14;
        fill(orbCol[0], orbCol[1], orbCol[2], 0.28);
        ellipse(ox, oy, 14 * pulse, 14 * pulse, 0);
        fill(0, 0, 0);
        ellipse(ox, oy, 10.5, 10.5, 0);
        fill(orbCol[0], orbCol[1], orbCol[2]);
        ellipse(ox, oy, 8, 8, 0);
        fill(245, 252, 255);
        ellipse(ox - 2, oy - 2, 2.8, 2.8, 0);

        fill(0, 0, 0);
        ellipse(sx + cos(pr) * 34, sy + sin(pr) * 34, 11, 11, 0);
        fill(hcHand[0], hcHand[1], hcHand[2]);
        ellipse(sx + cos(pr) * 34, sy + sin(pr) * 34, 9, 9, 0);
    } else if (typeof BOW_STATS !== "undefined" && BOW_STATS[item]) {
        // Ranger Bow with curved wooden/metal limbs, bowstring & nocked arrow!
        var bw = BOW_STATS[item];
        var limbCol = bw.limbCol || [145, 92, 42];
        var accCol = bw.accentCol || [235, 222, 185];
        var perpB = pr + Math.PI / 2;
        var gripX = sx + cos(pr) * 34;
        var gripY = sy + sin(pr) * 34;
        var topX = sx + cos(pr) * 20 + cos(perpB) * 26;
        var topY = sy + sin(pr) * 20 + sin(perpB) * 26;
        var botX = sx + cos(pr) * 20 - cos(perpB) * 26;
        var botY = sy + sin(pr) * 20 - sin(perpB) * 26;
        var nockX = sx + cos(pr) * 14;
        var nockY = sy + sin(pr) * 14;

        // Taut bowstring
        strokeWeight(2.4);
        stroke(235, 232, 220);
        line(topX, topY, nockX, nockY);
        line(nockX, nockY, botX, botY);

        // Curved bow limbs (black outline + flat color fill)
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(topX, topY);
        ctx.quadraticCurveTo(sx + cos(pr) * 44, sy + sin(pr) * 44, botX, botY);
        ctx.lineCap = "round";
        ctx.lineWidth = 9;
        ctx.strokeStyle = "rgb(0,0,0)";
        ctx.stroke();
        ctx.lineWidth = 5;
        ctx.strokeStyle = "rgb(" + limbCol[0] + "," + limbCol[1] + "," + limbCol[2] + ")";
        ctx.stroke();
        ctx.restore();

        // Nocked arrow resting across grip
        strokeWeight(3.5);
        stroke(0, 0, 0);
        line(nockX, nockY, sx + cos(pr) * 52, sy + sin(pr) * 52);
        strokeWeight(2);
        stroke(accCol[0], accCol[1], accCol[2]);
        line(nockX, nockY, sx + cos(pr) * 50, sy + sin(pr) * 50);
        fill(220, 228, 238);
        triangle(
            sx + cos(pr) * 58, sy + sin(pr) * 58,
            sx + cos(pr) * 47 + cos(perpB) * 4.5, sy + sin(pr) * 47 + sin(perpB) * 4.5,
            sx + cos(pr) * 47 - cos(perpB) * 4.5, sy + sin(pr) * 47 - sin(perpB) * 4.5
        );

        // Grip hand
        fill(0, 0, 0);
        ellipse(gripX, gripY, 10.5, 10.5, 0);
        fill(hcHand[0], hcHand[1], hcHand[2]);
        ellipse(gripX, gripY, 8.5, 8.5, 0);
    } else if (typeof SHIELD_STATS !== "undefined" && SHIELD_STATS[item]) {
        // Guardian Shield held in front along aim angle (lunges forward on Shield Bash!)
        var sh = SHIELD_STATS[item];
        var shCol = sh.color || [142, 92, 46];
        var rimCol = sh.rimCol || [190, 195, 205];
        var bashOff = (typeof player !== "undefined" && player && px === player.x && py === player.y && player.shieldBashAnim > 0)
            ? (Math.sin((player.shieldBashAnim / 14) * Math.PI) * 20)
            : 0;
        var distSh = 30 + bashOff;
        var shX = sx + cos(pr) * distSh;
        var shY = sy + sin(pr) * distSh;

        ctx.save();
        ctx.translate(shX, shY);
        ctx.rotate(pr);
        // Flat geometric shield plate (wide across perpendicular, thick along facing)
        fill(0, 0, 0);
        ctx.fillRect(-9, -25, 18, 50);
        fill(rimCol[0], rimCol[1], rimCol[2]);
        ctx.fillRect(-6, -22, 12, 44);
        fill(shCol[0], shCol[1], shCol[2]);
        ctx.fillRect(-4, -17, 8, 34);
        // Center boss stud
        fill(0, 0, 0);
        ctx.fillRect(-2, -6, 6, 12);
        fill(rimCol[0], rimCol[1], rimCol[2]);
        ctx.fillRect(-1, -4, 4, 8);
        ctx.restore();

        // Grip hand behind shield
        fill(0, 0, 0);
        ellipse(sx + cos(pr) * (distSh - 10), sy + sin(pr) * (distSh - 10), 10, 10, 0);
        fill(hcHand[0], hcHand[1], hcHand[2]);
        ellipse(sx + cos(pr) * (distSh - 10), sy + sin(pr) * (distSh - 10), 8, 8, 0);
    } else if (item === "Ring of Slimes Lv. 1") {
        stroke(0, 0, 200);
        strokeWeight(3);
        eEllipse(sx + cos(pr) * 30, sy + sin(pr) * 30, 5, 5, 0);
    } else if (item === "Ring of Slimes Lv. 2") {
        stroke(0, 0, 200);
        strokeWeight(3);
        eEllipse(sx + cos(pr) * 32.5, sy + sin(pr) * 32.5, 7.5, 7.5, 0);
    } else if (item === "Ring of Slimes Lv. 3") {
        stroke(0, 0, 250);
        strokeWeight(4);
        eEllipse(sx + cos(pr) * 32.5, sy + sin(pr) * 32.5, 7.5, 7.5, 0);
    } else if (item === "Ring of Slimes Lv. 4") {
        stroke(0, 0, 200);
        strokeWeight(4);
        eEllipse(sx + cos(pr) * 32.5, sy + sin(pr) * 32.5, 7.5, 7.5, 0);
    } else if (item === "Ring of Slimes Lv. 5") {
        stroke(0, 0, 250);
        strokeWeight(4);
        eEllipse(sx + cos(pr) * 32.5, sy + sin(pr) * 32.5, 5, 5, 0);
    } else if (item === "Ring of Slimes Lv. 6") {
        stroke(0, 0, 250);
        strokeWeight(7);
        eEllipse(sx + cos(pr) * 37.5, sy + sin(pr) * 37.5, 15, 15, 0);
    } else if (typeof TOOL_STATS !== "undefined" && TOOL_STATS[item]) {
        var tool = TOOL_STATS[item];
        var dir = swingDir === -1 ? -1 : 1;
        var perp = pr + (Math.PI / 2) * dir;

        strokeWeight(10);
        stroke(0, 0, 0);
        line(sx + cos(pr) * 24, sy + sin(pr) * 24, sx + cos(pr) * 76, sy + sin(pr) * 76);
        strokeWeight(6);
        stroke(tool.handleCol[0], tool.handleCol[1], tool.handleCol[2]);
        line(sx + cos(pr) * 25, sy + sin(pr) * 25, sx + cos(pr) * 75, sy + sin(pr) * 75);

        if (tool.kind === "pickaxe") {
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
        } else if (tool.kind === "axe") {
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

        fill(0, 0, 0);
        ellipse(sx + cos(pr) * 34, sy + sin(pr) * 34, 11, 11, 0);
        fill(hcHand[0], hcHand[1], hcHand[2]);
        ellipse(sx + cos(pr) * 34, sy + sin(pr) * 34, 9, 9, 0);
    } else if (typeof SWORD_STATS !== "undefined" && SWORD_STATS[item]) {
        var sw = SWORD_STATS[item];
        var hc = sw.handleCol;
        var bc = sw.bladeCol;
        var perpS = pr + Math.PI / 2;

        strokeWeight(8);
        stroke(hc[0], hc[1], hc[2]);
        line(sx + cos(pr) * 52, sy + sin(pr) * 52, sx + cos(pr) * 26, sy + sin(pr) * 26);

        strokeWeight(7);
        stroke(0, 0, 0);
        line(
            sx + cos(pr) * 52 + cos(perpS) * 16, sy + sin(pr) * 52 + sin(perpS) * 16,
            sx + cos(pr) * 52 - cos(perpS) * 16, sy + sin(pr) * 52 - sin(perpS) * 16
        );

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
            sx + cos(pr) * (sw.len - 1) + cos(perpS) * hw, sy + sin(pr) * (sw.len - 1) + sin(perpS) * hw,
            sx + cos(pr) * (sw.len - 1) - cos(perpS) * hw, sy + sin(pr) * (sw.len - 1) - sin(perpS) * hw
        );

        fill(0, 0, 0);
        ellipse(sx + cos(pr) * 35, sy + sin(pr) * 35, 11.5, 11.5, 0);
        fill(hcHand[0], hcHand[1], hcHand[2]);
        ellipse(sx + cos(pr) * 35, sy + sin(pr) * 35, 9.5, 9.5, 0);
    } else if (typeof CONSUMABLE_ITEMS !== "undefined" && CONSUMABLE_ITEMS[item]) {
        var cDef = CONSUMABLE_ITEMS[item];
        var cx = sx + cos(pr) * 32;
        var cy = sy + sin(pr) * 32;
        if (cDef.kind === "bandage") {
            fill(0, 0, 0);
            rect(cx - 10, cy - 7, 20, 14);
            fill(cDef.color[0], cDef.color[1], cDef.color[2]);
            rect(cx - 8, cy - 5, 16, 10);
            fill(cDef.accent[0], cDef.accent[1], cDef.accent[2]);
            rect(cx - 4, cy - 1.5, 8, 3);
            rect(cx - 1.5, cy - 4, 3, 8);
        } else {
            fill(0, 0, 0);
            ellipse(cx, cy, 10, 10, 0);
            fill(cDef.color[0], cDef.color[1], cDef.color[2]);
            ellipse(cx, cy, 7.5, 7.5, 0);
            fill(140, 92, 48);
            rect(cx - 3, cy - 10, 6, 4);
        }
    } else if (typeof ARTIFACT_STATS !== "undefined" && ARTIFACT_STATS[item]) {
        var artD = ARTIFACT_STATS[item];
        var ax = sx + cos(pr) * 32;
        var ay = sy + sin(pr) * 32;
        fill(0, 0, 0);
        ellipse(ax, ay, 11, 11, 0);
        fill(artD.color[0], artD.color[1], artD.color[2]);
        ellipse(ax, ay, 8, 8, 0);
    } else if (typeof RUNE_DEFS !== "undefined" && RUNE_DEFS[item]) {
        var rDef = RUNE_DEFS[item];
        var rx = sx + cos(pr) * 32;
        var ry = sy + sin(pr) * 32;
        fill(0, 0, 0);
        ellipse(rx, ry, 10, 10, 0);
        fill(rDef.color[0], rDef.color[1], rDef.color[2]);
        ellipse(rx, ry, 7, 7, 0);
    } else if (typeof RESOURCE_ITEMS !== "undefined" && RESOURCE_ITEMS[item]) {
        var rc = RESOURCE_ITEMS[item].color;
        var mx = sx + cos(pr) * 34;
        var my = sy + sin(pr) * 34;
        fill(0, 0, 0);
        rect(mx - 9, my - 9, 18, 18);
        fill(rc[0], rc[1], rc[2]);
        rect(mx - 7, my - 7, 14, 14);
    }
}

function summonSlimesForPlayer(summonSpecs) {
    if (window.mp && window.mp.isOnline()) {
        window.mp.sendSummonAlly(scene, summonSpecs);
    } else if (scene == "adventure") {
        for (var i = 0; i < summonSpecs.length; i += 1) {
            npcs.push(new npc(summonSpecs[i].x, summonSpecs[i].y, summonSpecs[i].type, "ally"));
        }
    } else {
        for (var i = 0; i < summonSpecs.length; i += 1) {
            dNpcs.push(new npc(summonSpecs[i].x, summonSpecs[i].y, summonSpecs[i].type, "ally"));
        }
    }
}

// Helper: clean AoE / Bash damage hit against an enemy NPC (supports Marker, Lifesteal, Flame, Storm Core, online sync!)
function _applyPlayerDirectHitToEnemy(p, target, rawDmg, kbForce, effectList, isCrit) {
    if (!p || !target || target.team === "ally" || target.hp <= 0) return 0;
    var now = Date.now();
    var skillB = typeof getPlayerSkillBonuses === "function" ? getPlayerSkillBonuses(p) : null;
    var runeB = typeof getPlayerRuneBonuses === "function" ? getPlayerRuneBonuses(p) : null;
    var artB = typeof getPlayerArtifactBonuses === "function" ? getPlayerArtifactBonuses(p) : null;
    var dmg = rawDmg;

    if (target.markedUntil && target.markedUntil > now) dmg *= 1.25;
    var appliedMark = null;
    if (skillB && skillB.hasMarker) {
        target.markedUntil = now + 5000;
        target.markBonus = 0.25;
        appliedMark = { marked: 5000, markBonus: 0.25 };
    }

    var ang = atan2(target.y - p.y, target.x - p.x);
    var kbScale = target.type && target.type.indexOf("Boss") !== -1 ? 0.35 : 1;
    var kbX = constrain(cos(ang) * (kbForce || 0) * kbScale, -26, 26);
    var kbY = constrain(sin(ang) * (kbForce || 0) * kbScale, -26, 26);

    var sendEffects = Array.isArray(effectList) ? effectList.slice() : [];
    var statusPot = skillB ? (skillB.statusPotMult || 1) : 1;
    var statusDur = skillB ? (skillB.statusDurMult || 1) : 1;
    if (runeB && runeB.flameOnHit) {
        var fEf = ["fire", Math.max(20, Math.round(60 * statusDur)), Math.max(0.5, dmg * 0.018 * statusPot)];
        sendEffects.push(fEf);
    }
    if (!Array.isArray(target.effects)) target.effects = [];
    for (var ei = 0; ei < sendEffects.length; ei++) {
        target.effects.push(sendEffects[ei]);
    }

    // Combined Lifesteal
    var lsPct = (runeB ? (runeB.lifestealPct || 0) : 0) + (skillB ? (skillB.lifestealPct || 0) : 0) + (artB ? (artB.lifestealPct || 0) : 0);
    if (lsPct > 0) {
        var lsH = dmg * lsPct;
        p.hp = constrain(p.hp + lsH, 0, p.maxHp);
        if (typeof spawnLifestealOrb === "function") spawnLifestealOrb(target.x, target.y, p.x, p.y);
        else if (typeof spawnLifestealOrbs === "function") spawnLifestealOrbs(target.x, target.y, 2);
        if (typeof spawnDamageNumber === "function" && lsH >= 1) spawnDamageNumber(p.x, p.y - 24, Math.round(lsH), "heal");
    }

    // Storm Core every-4th-hit chain lightning
    if (artB && artB.stormEveryN > 0) {
        p.attackCounter = (p.attackCounter || 0) + 1;
        if (p.attackCounter % artB.stormEveryN === 0) {
            var shock = dmg * 0.45;
            dmg += shock;
            if (typeof GameSFX !== "undefined") GameSFX.playLightning();
            if (typeof spawnDamageNumber === "function") spawnDamageNumber(target.x + 12, target.y - (target.size || 20) - 14, Math.round(shock), "lightning");
            if (p.lightningArcs) p.lightningArcs.push({ x1: p.x, y1: p.y, x2: target.x, y2: target.y, jx: random(-20, 20), jy: random(-20, 20), life: 14 });
        }
    }

    target.hp -= dmg;
    target.hitFlash = 8;
    if (isCrit) target.critFlash = 10;
    target.playerHit = 100;
    target.returningHome = false;
    target.provokedUntil = now + 6000;
    if (kbForce > 0) {
        target.aX = kbX;
        target.aY = kbY;
        target.errX = 0;
        target.errY = 0;
    }
    if (typeof spawnDamageNumber === "function") {
        spawnDamageNumber(target.x, target.y - (target.size || 20) - 8, Math.round(dmg), isCrit ? "crit" : "normal");
    }
    if (window.mp && window.mp.isOnline()) {
        window.mp.reportEnemyHit(target, scene, dmg, kbX, kbY, sendEffects.length > 0 ? sendEffects : undefined, appliedMark);
    }
    return dmg;
}

// =========================================================
// WORLD-SPACE SPRITE DRAW (CALLED BY Y-SORTED WORLD RENDERER!)
// =========================================================

Player.prototype.drawWorldBody = function() {
    var nowMs = Date.now();
    var isInvis = Boolean(this.invisibleUntil && this.invisibleUntil > nowMs);
    var sx = this.x - cam.x;
    var sy = this.y - cam.y;

    // Dodge / Flashstep afterimage rings
    for (var dtIdx = this.dodgeTrail.length - 1; dtIdx >= 0; dtIdx -= 1) {
        var tr = this.dodgeTrail[dtIdx];
        var ta = (tr.life / 16) * 0.45;
        fill(175, 240, 255, ta);
        ellipse(tr.x - cam.x, tr.y - cam.y, 19, 19, 0);
        tr.life -= 1;
        if (tr.life <= 0) this.dodgeTrail.splice(dtIdx, 1);
    }

    var bodyAlpha = isInvis ? 0.30 : (this.invulnFrames > 0 ? 0.65 : 1);
    ctx.save();
    if (bodyAlpha < 0.99) ctx.globalAlpha = bodyAlpha;

    // Ground shadow
    fill(0, 0, 0, 0.22);
    ellipse(sx, sy + 15, 22, 9, 0);
    // Core character circle
    fill(0, 0, 0);
    ellipse(sx, sy, 23, 23, 0);
    fill(255, 200, 155);
    ellipse(sx, sy, 20, 20, 0);

    // Clean Armor (Chest & Legs outline + Helmet on top)
    drawPlayerArmor(this.x, this.y, this.armorSlots);

    if (this.invulnFrames > 0) {
        strokeWeight(3);
        stroke(170, 245, 255, 0.85);
        eEllipse(sx, sy, 27, 27, 0);
    }

    // Held Weapon + Enchant Imbue / Artifact / Rage Aura VFX
    drawPlayerWeapon(this.x, this.y, this.r, this.inventory[this.selectedInventory], this.attacking, this.swingDir);
    if (typeof drawPlayerImbueAura === "function") {
        drawPlayerImbueAura(this.x, this.y, this.r, this);
    }

    // Blade Dance spinning whirlwind blades visual
    if (this.bladeDanceUntil && this.bladeDanceUntil > nowMs) {
        var spinA = nowMs * 0.018;
        strokeWeight(4);
        stroke(215, 242, 255, 0.65);
        eEllipse(sx, sy, 108, 108, 0);
        for (var bi = 0; bi < 3; bi++) {
            var ba = spinA + bi * (Math.PI * 2 / 3);
            var bx1 = sx + cos(ba) * 44;
            var by1 = sy + sin(ba) * 44;
            var bx2 = sx + cos(ba) * 110;
            var by2 = sy + sin(ba) * 110;
            strokeWeight(9);
            stroke(0, 0, 0);
            line(bx1, by1, bx2, by2);
            strokeWeight(5);
            stroke(230, 242, 255);
            line(bx1, by1, bx2, by2);
        }
    }

    ctx.restore();

    // Compact world health bar beneath player
    fill(0, 0, 0);
    rect(sx - this.size - 2, sy + this.size + 10, this.size * 2 + 4, 9);
    fill(210, 34, 34);
    rect(sx - this.size, sy + this.size + 12, this.size * 2, 5);
    fill(44, 215, 68);
    rect(sx - this.size, sy + this.size + 12, constrain(this.hp / Math.max(1, this.maxHp), 0, 1) * (this.size * 2), 5);

    // Active skill AoE pulse rings (War Cry, Frost Nova, Vein Shatter, Timber Cleave)
    if (this.skillRings && this.skillRings.length > 0) {
        for (var sr = this.skillRings.length - 1; sr >= 0; sr--) {
            var rg = this.skillRings[sr];
            var prog = 1 - (rg.life / rg.maxLife);
            var rad = rg.radius * (0.25 + prog * 0.75);
            var a = (rg.life / rg.maxLife) * 0.85;
            strokeWeight(5);
            stroke(rg.color[0], rg.color[1], rg.color[2], a);
            eEllipse(rg.x - cam.x, rg.y - cam.y, rad, rad, 0);
            fill(rg.color[0], rg.color[1], rg.color[2], a * 0.16);
            ellipse(rg.x - cam.x, rg.y - cam.y, rad, rad, 0);
            rg.life -= 1;
            if (rg.life <= 0) this.skillRings.splice(sr, 1);
        }
    }

    // Lightning chain arcs VFX
    if (this.lightningArcs && this.lightningArcs.length > 0) {
        for (var li = this.lightningArcs.length - 1; li >= 0; li--) {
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
            if (arcObj.life <= 0) this.lightningArcs.splice(li, 1);
        }
    }
};

// =========================================================
// ACTIVE SKILL EXECUTION (ALL 12 SKILLS + LEGACY SPELLS)
// =========================================================

Player.prototype.executeActiveSkill = function(skillId, coolProp, skillB) {
    if (!skillId || skillId === "None") return false;
    if (this[coolProp] > 0) return false;
    if (typeof canUseSpell === "function" && !canUseSpell(this, skillId)) return false;

    var nowMs = Date.now();
    var meta = typeof getActiveSkillMeta === "function" ? getActiveSkillMeta(skillId) : null;
    var cdMult = skillB ? (skillB.spellCooldownMult || 1) : 1;
    var spellPot = skillB ? (skillB.spellDmgMult || 1) : 1;
    var globalMult = skillB ? (skillB.globalDmgMult || 1) : 1;
    var meleeMult = skillB ? (skillB.meleeDmgMult || 1) : 1;
    var buffB = typeof getPlayerBuffBonuses === "function" ? getPlayerBuffBonuses(this) : null;
    var artB = typeof getPlayerArtifactBonuses === "function" ? getPlayerArtifactBonuses(this) : null;
    var dmgMultAll = globalMult * (buffB ? (buffB.dmgMult || 1) : 1) * (artB ? (artB.dmgMult || 1) : 1);
    var costType = meta ? meta.costType : "mana";
    var costVal = (meta && typeof meta.cost === "number")
        ? meta.cost
        : ((typeof projectileStats !== "undefined" && projectileStats[skillId]) ? projectileStats[skillId].cost : 20);

    if (costType === "stamina") {
        if (this.stamina < costVal) return false;
    } else {
        if (this.mana < costVal) return false;
    }

    var baseCd = typeof getActiveSkillCooldown === "function"
        ? getActiveSkillCooldown(skillId)
        : ((typeof projectileStats !== "undefined" && projectileStats[skillId]) ? projectileStats[skillId].reload : 120);
    var poolArr = scene === "adventure" ? npcs : dNpcs;
    var lvlScale = Math.pow(1.03, Math.max(0, (this.lvl || 1) - 1));

    if (skillId === "Invisibility") {
        this.stamina -= costVal;
        this[coolProp] = Math.round(baseCd * cdMult);
        this.invisibleUntil = nowMs + 10000;
        if (!this.activeBuffs) this.activeBuffs = {};
        this.activeBuffs.invisible = { name: "Invisible", color: [132, 162, 232], expiresAt: nowMs + 10000 };
        if (typeof spawnChipBurst === "function") spawnChipBurst(this.x, this.y, [160, 190, 245], 8, 6);
        if (typeof GameSFX !== "undefined") GameSFX.playDodge();
        return true;
    }

    if (skillId === "Heal") {
        this.mana -= costVal;
        this[coolProp] = Math.round(baseCd * cdMult);
        var healPct = Math.min(0.65, 0.28 * spellPot);
        var healAmt = Math.max(20, Math.round(this.maxHp * healPct));
        this.hp = constrain(this.hp + healAmt, 0, this.maxHp);
        if (typeof GameSFX !== "undefined") GameSFX.playHeal();
        if (typeof spawnDamageNumber === "function") spawnDamageNumber(this.x, this.y - 28, healAmt, "heal");
        if (typeof spawnSupportHealRing === "function") spawnSupportHealRing(this.x, this.y, 320);
        if (window.mp && window.mp.isOnline()) window.mp.sendSupportHeal(scene, 320, healPct);
        return true;
    }

    if (skillId === "Blade Dance") {
        this.stamina -= costVal;
        this[coolProp] = Math.round(baseCd * cdMult);
        this.bladeDanceUntil = nowMs + 3500;
        this.bladeDanceNextTick = nowMs;
        if (!this.activeBuffs) this.activeBuffs = {};
        this.activeBuffs.bladedance = { name: "Blade Dance", color: [228, 86, 86], expiresAt: nowMs + 3500 };
        if (typeof GameSFX !== "undefined") GameSFX.playSwordHit(true);
        return true;
    }

    if (skillId === "Vein Shatter" || skillId === "Timber Cleave") {
        this.stamina -= costVal;
        this[coolProp] = Math.round(baseCd * cdMult);
        var wantTree = skillId === "Timber Cleave";
        this.skillRings.push({ x: this.x, y: this.y, radius: 225, color: wantTree ? [108, 208, 92] : [238, 178, 56], life: 22, maxLife: 22 });
        if (typeof GameSFX !== "undefined") {
            if (wantTree) GameSFX.playChop();
            else GameSFX.playMine();
        }
        if (typeof addScreenShake === "function") addScreenShake(4.2, 120);

        if (typeof worldNodes !== "undefined" && scene === "adventure") {
            var runeB = typeof getPlayerRuneBonuses === "function" ? getPlayerRuneBonuses(this) : null;
            var bestPower = 18;
            // Scale by best owned matching tool
            var allSlots = [this.hotbarSlots || [], this.invSlots || []];
            for (var g = 0; g < allSlots.length; g++) {
                for (var si = 0; si < allSlots[g].length; si++) {
                    var sl = allSlots[g][si];
                    if (sl && typeof TOOL_STATS !== "undefined" && TOOL_STATS[sl.id]) {
                        var td = TOOL_STATS[sl.id];
                        if ((wantTree && td.kind === "axe") || (!wantTree && td.kind === "pickaxe")) {
                            bestPower = Math.max(bestPower, td.power);
                        }
                    }
                }
            }
            var gatherMult = (runeB ? runeB.harvestPowerMult : 1) * (buffB ? buffB.miningMult : 1) * (artB ? artB.gatherMult : 1);
            var hitPwr = Math.round(bestPower * 2.6 * gatherMult);
            for (var ni = 0; ni < worldNodes.length; ni++) {
                var nd = worldNodes[ni];
                if (!nd || nd.depleted) continue;
                var match = wantTree ? (nd.category === "tree") : (nd.category === "rock" || nd.category === "ore");
                if (!match) continue;
                if (dist(this.x, this.y, nd.x, nd.y) > 235) continue;
                nd.hp -= hitPwr;
                if (typeof nd.triggerHitPop === "function") nd.triggerHitPop(1.25);
                var pal = typeof NODE_PALETTES !== "undefined" && NODE_PALETTES[nd.kind];
                if (typeof spawnChipBurst === "function" && pal) spawnChipBurst(nd.x, nd.y - 16, pal.chip, 6, 6);
                if (window.mp && window.mp.isOnline()) {
                    window.mp.reportNodeHit(nd, hitPwr);
                } else if (nd.hp <= 0) {
                    nd.depleted = true;
                    nd.respawnAt = nowMs + (nd.category === "ore" ? 40000 : 28000);
                    var bonusOre = ((runeB && runeB.harvestBonusDropChance > 0 && Math.random() < runeB.harvestBonusDropChance) || (artB && artB.bonusOreChance > 0 && Math.random() < artB.bonusOreChance)) ? 1 : 0;
                    if (typeof recordGameEvent === "function") recordGameEvent("gather", nd.dropItem, nd.dropQty + bonusOre);
                    if (typeof spawnDroppedItems === "function") spawnDroppedItems(nd.x, nd.y, nd.dropItem, nd.dropQty + bonusOre, true);
                }
            }
        }
        return true;
    }

    if (skillId === "Power Slash") {
        this.stamina -= costVal;
        this[coolProp] = Math.round(baseCd * cdMult);
        var pSlash = new projectile(this.x, this.y, this.r, "power slash", "ally");
        var baseWep = Math.max(24, this.weponDamage || 24);
        pSlash.dmg = Math.round(baseWep * (this.strength / 100) * 3.8);
        pSlash.knockback = 4.6;
        projectiles.push(pSlash);
        if (typeof GameSFX !== "undefined") GameSFX.playSwordHit(true);
        if (window.mp && window.mp.isOnline()) window.mp.sendProjectile(scene, this.x, this.y, this.r, "power slash", false);
        return true;
    }

    if (skillId === "War Cry") {
        this.stamina -= costVal;
        this[coolProp] = Math.round(baseCd * cdMult);
        this.warCryUntil = nowMs + 8000;
        if (!this.activeBuffs) this.activeBuffs = {};
        this.activeBuffs.warcry = { name: "War Cry", color: [242, 166, 48], dr: 0.25, expiresAt: nowMs + 8000 };
        this.skillRings.push({ x: this.x, y: this.y, radius: 210, color: [245, 178, 52], life: 24, maxLife: 24 });
        if (typeof GameSFX !== "undefined") GameSFX.playBossBoom();
        if (typeof addScreenShake === "function") addScreenShake(4.8, 135);
        var cryDmg = Math.max(25, Math.round((this.weponDamage || 20) * 1.9 * dmgMultAll * meleeMult));
        for (var wi = 0; wi < poolArr.length; wi++) {
            var wn = poolArr[wi];
            if (!wn || wn.team === "ally" || wn.hp <= 0) continue;
            if (dist(this.x, this.y, wn.x, wn.y) <= 210 + (wn.size || 20)) {
                _applyPlayerDirectHitToEnemy(this, wn, cryDmg, 7.2, null, false);
            }
        }
        return true;
    }

    if (skillId === "Frost Nova") {
        this.mana -= costVal;
        this[coolProp] = Math.round(baseCd * cdMult);
        this.skillRings.push({ x: this.x, y: this.y, radius: 205, color: [108, 224, 255], life: 26, maxLife: 26 });
        if (typeof GameSFX !== "undefined") GameSFX.playWandCast();
        if (typeof addScreenShake === "function") addScreenShake(3.8, 110);
        var statusDur = skillB ? (skillB.statusDurMult || 1) : 1;
        var novaDmg = Math.max(55, Math.round(Math.max(45 * lvlScale, (this.weponDamage || 20) * 2.4) * dmgMultAll * spellPot));
        var slowEf = [["slow", Math.round(180 * statusDur), 0.45]];
        for (var fi = 0; fi < poolArr.length; fi++) {
            var fn = poolArr[fi];
            if (!fn || fn.team === "ally" || fn.hp <= 0) continue;
            if (dist(this.x, this.y, fn.x, fn.y) <= 205 + (fn.size || 20)) {
                _applyPlayerDirectHitToEnemy(this, fn, novaDmg, 4.2, slowEf, false);
            }
        }
        return true;
    }

    if (skillId === "Mana Burst") {
        this.mana -= costVal;
        this[coolProp] = Math.round(baseCd * cdMult);
        this.atacking = true;
        var pelletBase = Math.max(24, Math.round(Math.max(22 * lvlScale, (this.weponDamage || 18) * 1.15)));
        for (var i = -4; i <= 4; i++) {
            var bp = new projectile(this.x, this.y, this.r + (i * 0.13), "wand pellet", "ally");
            bp.dmg = pelletBase;
            bp.color = [115, 205, 255];
            projectiles.push(bp);
        }
        if (typeof GameSFX !== "undefined") GameSFX.playWandCast();
        if (window.mp && window.mp.isOnline()) window.mp.sendProjectile(scene, this.x, this.y, this.r, "minigun", true);
        return true;
    }

    if (typeof projectileStats !== "undefined" && projectileStats[skillId]) {
        this.mana -= costVal;
        this[coolProp] = Math.round(baseCd * cdMult);
        this.atacking = true;
        var shotR = this.r + random(-0.07, 0.07);
        var spProj = new projectile(this.x, this.y, shotR, skillId, "ally");
        spProj.dmg = Math.max(spProj.dmg, Math.round(spProj.dmg * lvlScale));
        projectiles.push(spProj);
        if (typeof GameSFX !== "undefined") GameSFX.playWandCast();
        if (window.mp && window.mp.isOnline()) window.mp.sendProjectile(scene, this.x, this.y, shotR, skillId, false);
        return true;
    }

    return false;
};

// =========================================================
// MAIN PLAYER FRAME UPDATE + STREAMLINED HUD
// (skipWorldSprite = true when drawAdventureWorldSorted already drew player body!)
// =========================================================

Player.prototype.draw = function(skipWorldSprite) {
    var expNeeded = Math.round(110 * Math.pow(1.045, Math.max(0, (this.lvl || 1) - 1)) + (this.lvl || 1) * 35);
    this.attacking = true;

    var nowMs = Date.now();
    var aimDt = Math.min(0.05, Math.max(0.004, (nowMs - this._lastAimTime) / 1000));
    this._lastAimTime = nowMs;
    var prevAimR = this.r;
    var nextR = atan2((this.y - cam.y) - mouseY, (this.x - cam.x) - mouseX) + Math.PI;
    var signedDiff = nextR - this.r;
    while (signedDiff > Math.PI) signedDiff -= Math.PI * 2;
    while (signedDiff < -Math.PI) signedDiff += Math.PI * 2;
    if (signedDiff > 0.015) this.swingDir = 1;
    else if (signedDiff < -0.015) this.swingDir = -1;
    this.weponSpd = Math.abs(signedDiff);
    var instantVel = Math.abs(signedDiff) / aimDt;
    this.swingVel = Math.max(instantVel, this.swingVel * 0.85);
    if (this.swingVel < 0.05) this.swingVel = 0;
    this.r = nextR;

    var uiOpen = (typeof inventoryOpen !== "undefined" && inventoryOpen) ||
        (typeof skillTreeOpen !== "undefined" && skillTreeOpen) ||
        (typeof mapOpen !== "undefined" && mapOpen) ||
        (typeof isSettingsBlocking === "function" && isSettingsBlocking()) ||
        (typeof isClassSelectOpen === "function" && isClassSelectOpen()) ||
        (typeof isSocialModalBlocking === "function" && isSocialModalBlocking());

    var activeItem = this.inventory[this.selectedInventory];

    if (!uiOpen && Math.abs(signedDiff) > 0.16 && typeof spawnSlashTrail === "function" && typeof SWORD_STATS !== "undefined") {
        var heldSw = SWORD_STATS[activeItem];
        if (heldSw) spawnSlashTrail(this.x, this.y, nextR, prevAimR, heldSw.len || 105, heldSw.bladeCol);
    }

    var skillB = typeof getPlayerSkillBonuses === "function" ? getPlayerSkillBonuses(this) : null;
    var buffB = typeof getPlayerBuffBonuses === "function" ? getPlayerBuffBonuses(this) : null;
    var runeB = typeof getPlayerRuneBonuses === "function" ? getPlayerRuneBonuses(this) : null;
    var artB = typeof getPlayerArtifactBonuses === "function" ? getPlayerArtifactBonuses(this) : null;
    var artPassive = typeof getPlayerArtifactPassive === "function" ? getPlayerArtifactPassive(this) : null;

    // ---------------------------------------------------------
    // TANK RAGE & ADRENALINE AUTO-TRIGGER (EXACT USER SPEC!)
    // Below 30% HP (50% Adrenaline): +60% DR, +25% DMG, +50% SPD for 10s (20s Adrenaline).
    // Once HP rises above threshold, begins 60s (30s Adrenaline) cooldown!
    // ---------------------------------------------------------
    if (skillB && skillB.hasRage && this.maxHp > 0) {
        var hpFrac = this.hp / this.maxHp;
        var rageThresh = skillB.hasAdrenaline ? 0.50 : 0.30;
        var rageDurMs = skillB.hasAdrenaline ? 20000 : 10000;
        var rageCdMs = skillB.hasAdrenaline ? 30000 : 60000;
        var rageActiveNow = Boolean(this.rageUntil && this.rageUntil > nowMs);

        if (this.hp > 0 && hpFrac <= rageThresh && !rageActiveNow && !this._rageNeedsCooldown && nowMs >= (this.rageCoolUntil || 0)) {
            this.rageUntil = nowMs + rageDurMs;
            this._rageNeedsCooldown = true;
            if (!this.activeBuffs) this.activeBuffs = {};
            this.activeBuffs.rage = {
                name: skillB.hasAdrenaline ? "Adrenaline Rage" : "Rage",
                color: [235, 58, 42],
                dr: 0.60,
                mult: 1.25,
                spdMult: 1.50,
                expiresAt: nowMs + rageDurMs
            };
            if (typeof syncPlayerDerivedStats === "function") syncPlayerDerivedStats(this);
            if (typeof GameSFX !== "undefined") GameSFX.playBossBoom();
            if (typeof addScreenShake === "function") addScreenShake(5.0, 140);
            popUps.push(new popUp(skillB.hasAdrenaline ? "ADRENALINE RAGE!" : "RAGE!", canvas.width / 2, canvas.height / 3, 28, 120));
        } else if (hpFrac > rageThresh && this._rageNeedsCooldown) {
            this._rageNeedsCooldown = false;
            this.rageCoolUntil = nowMs + rageCdMs;
        }
    }

    // ---------------------------------------------------------
    // ROGUE DODGE ROLL & FLASHSTEP (CUSTOM KEYBIND + SHADOW CLOAK!)
    // ---------------------------------------------------------
    var dodgeKey = typeof getKeybindCode === "function" ? getKeybindCode("dodge") : 16;
    var dodgeCost = Math.max(5, Math.round(25 * (skillB ? (skillB.dodgeCostMult || 1) : 1)));
    if (!uiOpen && skillB && skillB.canDodge && keys[dodgeKey] && this.dashCool <= 0 && this.stamina >= dodgeCost) {
        this.stamina -= dodgeCost;
        var dashX = (keys[68] || keys[39] ? 1 : 0) - (keys[65] || keys[37] ? 1 : 0);
        var dashY = (keys[83] || keys[40] ? 1 : 0) - (keys[87] || keys[38] ? 1 : 0);
        var dashAngle = (dashX !== 0 || dashY !== 0) ? atan2(dashY, dashX) : this.r;

        if (skillB.hasFlashstep) {
            // Instant blink with cyan afterimages & i-frames (clamped safely against obstacles!)
            var blinkTotal = 165;
            var steps = 5;
            var stepLen = blinkTotal / steps;
            var prevX = this.x;
            var prevY = this.y;
            for (var bs = 0; bs < steps; bs++) {
                this.dodgeTrail.push({ x: this.x, y: this.y, life: 16 - bs * 2 });
                this.x += cos(dashAngle) * stepLen;
                this.y += sin(dashAngle) * stepLen;
                if (scene === "adventure" && typeof VILLAGE_WALLS !== "undefined") {
                    for (var vw = 0; vw < VILLAGE_WALLS.length; vw++) {
                        var w = VILLAGE_WALLS[vw];
                        if (this.x + this.size > w.x && this.x - this.size < w.x + w.w && this.y + this.size > w.y && this.y - this.size < w.y + w.h) {
                            this.x = prevX;
                            this.y = prevY;
                            bs = steps;
                            break;
                        }
                    }
                }
                prevX = this.x;
                prevY = this.y;
            }
            this.aX = cos(dashAngle) * 4;
            this.aY = sin(dashAngle) * 4;
        } else {
            this.aX = cos(dashAngle) * 17;
            this.aY = sin(dashAngle) * 17;
        }
        this.dashCool = skillB.dodgeCooldown || 220;
        this.invulnFrames = skillB.dodgeIframes || 45;
        if (artPassive === "shadow") {
            if (!this.activeBuffs) this.activeBuffs = {};
            this.activeBuffs.shadow_burst = { name: "Shadow Burst", color: [138, 92, 212], spd: 0.65, expiresAt: nowMs + 2500 };
            if (typeof syncPlayerDerivedStats === "function") syncPlayerDerivedStats(this);
        }
        if (typeof GameSFX !== "undefined") GameSFX.playDodge();
    }

    // Blade Dance periodic whirlwind damage ticks
    if (this.bladeDanceUntil && this.bladeDanceUntil > nowMs && nowMs >= (this.bladeDanceNextTick || 0)) {
        this.bladeDanceNextTick = nowMs + 240;
        var bdPool = scene === "adventure" ? npcs : dNpcs;
        var bdMult = (skillB ? (skillB.swordDmgMult || 1) : 1) * (buffB ? (buffB.dmgMult || 1) : 1) * (artB ? (artB.dmgMult || 1) : 1);
        var bdDmg = Math.max(20, Math.round((this.weponDamage || 20) * (this.strength / 100) * 1.85 * bdMult));
        for (var bdi = 0; bdi < bdPool.length; bdi++) {
            var bn = bdPool[bdi];
            if (!bn || bn.team === "ally" || bn.hp <= 0) continue;
            if (dist(this.x, this.y, bn.x, bn.y) <= 122 + (bn.size || 20)) {
                _applyPlayerDirectHitToEnemy(this, bn, bdDmg, 3.2, null, false);
            }
        }
    }

    this.dashCool -= 1;
    if (this.weaponShootCool > 0) this.weaponShootCool -= 1;
    if (this.shieldBashCool > 0) this.shieldBashCool -= 1;
    if (this.shieldBashAnim > 0) this.shieldBashAnim -= 1;
    if (this.invulnFrames > 0) {
        this.invulnFrames -= 1;
        if (this.invulnFrames % 4 === 0) {
            this.dodgeTrail.push({ x: this.x, y: this.y, life: 16 });
        }
    }
    if (this.gatherCool > 0) this.gatherCool -= 1;

    this.x += this.aX;
    this.y += this.aY;
    this.aX *= 0.94;
    this.aY *= 0.94;

    // Draw world sprite here if NOT already drawn inside unified Y-sorted world pass!
    if (!skipWorldSprite) {
        this.drawWorldBody();
        if (scene === "adventure" && typeof drawWorldForeground === "function") {
            drawWorldForeground();
        }
    }
    if (typeof drawSupportHealRings === "function") {
        drawSupportHealRings();
    }

    // ---------------------------------------------------------
    // STREAMLINED BOTTOM-LEFT HUD (HP WITH NUMBERS + EXP/STAMINA/MANA +
    // SKILL ICON SLOTS — ZERO CLUTTERED [M]/[B] BUTTONS!)
    // ---------------------------------------------------------
    var overHotbar = mouseX >= canvas.width - 220 && mouseY >= canvas.height - 355;
    var overTopBtns = mouseX >= canvas.width - 260 && mouseY <= 230;

    // Active Timed Buff Pills (cleanly positioned above the 4 skill icon boxes)
    if (this.activeBuffs) {
        var bKeys = Object.keys(this.activeBuffs);
        var bX = 16;
        var bY = canvas.height - 236;
        for (var bi = 0; bi < bKeys.length; bi++) {
            var bfObj = this.activeBuffs[bKeys[bi]];
            if (!bfObj) continue;
            var remS = Math.max(0, Math.ceil((bfObj.expiresAt - nowMs) / 1000));
            if (remS <= 0) continue;
            var bLbl = bfObj.name.replace(" Potion", "") + " " + remS + "s";
            fill(0, 0, 0, 0.72);
            rect(bX - 2, bY - 2, 114, 24);
            fill(bfObj.color[0], bfObj.color[1], bfObj.color[2], 0.92);
            rect(bX, bY, 6, 20);
            fill(245, 245, 250);
            textAlign("left");
            text(bLbl, bX + 12, bY + 15, 12);
            bX += 120;
        }
    }

    // 4 Skill Slot Boxes (y = canvas.height - 196, crisp Skill Icons + live custom keybind badge + CD sweep!)
    var slotProps = ["atkE", "atkF", "atkQ", "atkC"];
    var coolProps = ["atkCoolE", "atkCoolF", "atkCoolQ", "atkCoolC"];
    var slotDefaults = ["E", "F", "Q", "C"];
    var slotBaseY = canvas.height - 196;
    for (var si = 0; si < 4; si++) {
        var sbx = 16 + si * 52;
        var sId = this[slotProps[si]];
        var hasSkill = sId && sId !== "None";
        var sCdMax = hasSkill && typeof getActiveSkillCooldown === "function"
            ? getActiveSkillCooldown(sId)
            : (((typeof projectileStats !== "undefined" && projectileStats[sId]) ? projectileStats[sId].reload : 1) || 1);
        var cdFrac = constrain(Math.max(0, this[coolProps[si]]) / Math.max(1, sCdMax), 0, 1);
        var keyLbl = typeof getSkillSlotKeyLabel === "function" ? getSkillSlotKeyLabel(si) : slotDefaults[si];

        fill(0, 0, 0);
        rect(sbx - 2, slotBaseY - 2, 46, 46);
        fill(hasSkill ? 42 : 76, hasSkill ? 46 : 78, hasSkill ? 56 : 84);
        rect(sbx, slotBaseY, 42, 42);

        if (hasSkill && typeof drawSkillIcon === "function") {
            drawSkillIcon(sbx + 3, slotBaseY + 3, 36, sId);
        }

        // Cooldown curtain overlay
        if (cdFrac > 0.005) {
            fill(0, 0, 0, 0.58);
            rect(sbx, slotBaseY + 42, 42, -42 * cdFrac);
        }

        // Crisp keybind pill in bottom-right corner of icon box
        fill(0, 0, 0, 0.80);
        rect(sbx + 2, slotBaseY + 26, Math.min(38, 12 + keyLbl.length * 6), 14);
        fill(255, 232, 122);
        textAlign("left");
        text(keyLbl, sbx + 5, slotBaseY + 37, 11);
    }

    // 4 Stat Bars (HP with real numbers, EXP, Stamina, Mana)
    var barX = 15;
    var barW = 200;
    var barH = 24;
    var barGap = 33;
    var manaY = canvas.height - 30;
    var stamY = manaY - barGap;
    var expY  = stamY - barGap;
    var hpY   = expY - barGap;

    fill(0, 0, 0);
    rect(barX - 3, hpY - 3, barW + 6, barH + 6);
    rect(barX - 3, expY - 3, barW + 6, barH + 6);
    rect(barX - 3, stamY - 3, barW + 6, barH + 6);
    rect(barX - 3, manaY - 3, barW + 6, barH + 6);

    fill(65, 68, 76);
    rect(barX, hpY, barW, barH);
    rect(barX, expY, barW, barH);
    rect(barX, stamY, barW, barH);
    rect(barX, manaY, barW, barH);

    // HP Fill (crimson -> vibrant emerald health bar)
    fill(182, 36, 36);
    rect(barX, hpY, barW, barH);
    fill(46, 198, 76);
    rect(barX, hpY, constrain(this.hp / Math.max(1, this.maxHp), 0, 1) * barW, barH);

    // EXP, Stamina, Mana Fills
    fill(238, 190, 44);
    rect(barX, expY, constrain(this.exp / Math.max(1, expNeeded), 0, 1) * barW, barH);
    fill(205, 146, 36);
    rect(barX, stamY, constrain(this.stamina / Math.max(1, this.maxStamina), 0, 1) * barW, barH);
    fill(42, 112, 224);
    rect(barX, manaY, constrain(this.mana / Math.max(1, this.maxMana), 0, 1) * barW, barH);

    // Crisp bar numbers (actual HP number always visible!)
    textAlign("center");
    fill(255, 255, 255);
    text("HP " + Math.max(0, Math.round(this.hp)) + " / " + Math.round(this.maxHp), barX + barW / 2, hpY + 17, 15);
    fill(20, 20, 24);
    text("XP " + Math.round(Math.min(this.exp, expNeeded)) + " / " + Math.round(expNeeded), barX + barW / 2, expY + 17, 14);
    text(Math.round(Math.min(this.stamina, this.maxStamina)) + " / " + Math.round(this.maxStamina), barX + barW / 2, stamY + 17, 14);
    fill(255, 255, 255);
    text(Math.round(Math.min(this.mana, this.maxMana)) + " / " + Math.round(this.maxMana), barX + barW / 2, manaY + 17, 14);

    // ---------------------------------------------------------
    // LEFT-CLICK CONSUMABLES, WANDS, BOWS, SHIELDS & SLIME RINGS
    // ---------------------------------------------------------
    if (typeof isConsumableItem === "function" && isConsumableItem(activeItem) && clicked && !uiOpen && itemCoolDown <= 0) {
        if (!overHotbar && !overTopBtns && useConsumableItem(this, activeItem, this.selectedInventory)) {
            itemCoolDown = 55;
        }
    }

    // Mage Wand left-click: fires reliable Mana Pellets!
    if (typeof WAND_STATS !== "undefined" && WAND_STATS[activeItem] && (dragged || clicked) && !uiOpen && !overHotbar && !overTopBtns && this.weaponShootCool <= 0) {
        var wd = WAND_STATS[activeItem];
        if (this.mana >= (wd.manaCost || 4)) {
            this.mana -= (wd.manaCost || 4);
            this.weaponShootCool = wd.reload || 24;
            var wProj = new projectile(this.x + cos(this.r) * 32, this.y + sin(this.r) * 32, this.r + random(-0.03, 0.03), "wand pellet", "ally");
            wProj.dmg = Math.round(wd.dmg * (this.strength / 100) * 1.45);
            wProj.spd = wd.projSpd || 11;
            wProj.knockback = (wd.kb || 0.7) * 5.2;
            wProj.color = wd.orbCol || [72, 198, 255];
            projectiles.push(wProj);
            if (typeof GameSFX !== "undefined") GameSFX.playWandCast();
            if (window.mp && window.mp.isOnline()) {
                window.mp.sendProjectile(scene, wProj.x, wProj.y, wProj.r, "wand pellet", false);
            }
        }
    }

    // Ranger Bow left-click: looses crisp fast arrows!
    if (typeof BOW_STATS !== "undefined" && BOW_STATS[activeItem] && (dragged || clicked) && !uiOpen && !overHotbar && !overTopBtns && this.weaponShootCool <= 0) {
        var bw = BOW_STATS[activeItem];
        if (this.stamina >= (bw.staminaCost || 5)) {
            this.stamina -= (bw.staminaCost || 5);
            this.weaponShootCool = bw.reload || 32;
            var bProj = new projectile(this.x + cos(this.r) * 30, this.y + sin(this.r) * 30, this.r + random(-0.025, 0.025), "player arrow", "ally");
            bProj.dmg = Math.round(bw.dmg * (this.strength / 100) * 1.6);
            bProj.spd = bw.projSpd || 13;
            bProj.knockback = (bw.kb || 0.85) * 5.0;
            projectiles.push(bProj);
            if (typeof GameSFX !== "undefined") GameSFX.playBowShot();
            if (window.mp && window.mp.isOnline()) {
                window.mp.sendProjectile(scene, bProj.x, bProj.y, bProj.r, "player arrow", false);
            }
        }
    }

    // Guardian Shield left-click / swing bash: bashes enemies in front with stun & knockback!
    if (typeof SHIELD_STATS !== "undefined" && SHIELD_STATS[activeItem] && !uiOpen && !overHotbar && !overTopBtns && this.shieldBashCool <= 0 && (clicked || this.swingVel >= 3.2)) {
        var shDef = SHIELD_STATS[activeItem];
        if (this.stamina >= 8) {
            this.stamina -= 8;
            this.shieldBashCool = 36;
            this.shieldBashAnim = 14;
            if (typeof GameSFX !== "undefined") GameSFX.playShieldBash();
            var shPool = scene === "adventure" ? npcs : dNpcs;
            var shMult = (skillB ? (skillB.swordDmgMult || 1) : 1) * (buffB ? (buffB.dmgMult || 1) : 1) * (artB ? (artB.dmgMult || 1) : 1);
            var shCritC = Math.min(0.85, (skillB ? (skillB.critChance || 0) : 0) + Math.min(0.20, Math.max(0, (this.swingVel - 4) * 0.02)));
            var hitAny = false;
            for (var shi = 0; shi < shPool.length; shi++) {
                var sn = shPool[shi];
                if (!sn || sn.team === "ally" || sn.hp <= 0) continue;
                var dTo = dist(this.x, this.y, sn.x, sn.y);
                if (dTo > 95 + (sn.size || 20)) continue;
                var angDiff = atan2(sn.y - this.y, sn.x - this.x) - this.r;
                while (angDiff > Math.PI) angDiff -= Math.PI * 2;
                while (angDiff < -Math.PI) angDiff += Math.PI * 2;
                if (Math.abs(angDiff) <= 1.25) {
                    var shCrit = shCritC > 0 && Math.random() < shCritC;
                    var critM = (skillB && skillB.critDmgMult) ? skillB.critDmgMult : 1.5;
                    var shDmg = Math.round(shDef.bashDmg * (this.strength / 100) * 2.2 * shMult * (shCrit ? critM : 1));
                    _applyPlayerDirectHitToEnemy(this, sn, shDmg, (shDef.kb || 1.2) * 5.2, [["slow", 50, 0.35]], shCrit);
                    hitAny = true;
                }
            }
            if (hitAny && typeof addScreenShake === "function") addScreenShake(3.8, 95);
        }
    }

    // Chopping / Mining mechanic (with Miner's Emblem bonus!)
    var activeTool = typeof TOOL_STATS !== "undefined" ? TOOL_STATS[activeItem] : null;
    if (activeTool && typeof worldNodes !== "undefined" && scene === "adventure" && !uiOpen && this.stamina >= 1) {
        var toolPoints = [38, 56, 74, 88];
        var swingReach = Math.min(this.weponSpd * 10, 18);
        var hitNode = null;
        var wrongKindNode = null;

        for (var nIdx = 0; nIdx < worldNodes.length; nIdx += 1) {
            var nd = worldNodes[nIdx];
            if (!nd || nd.depleted) continue;
            if (Math.abs(nd.x - this.x) > 150 || Math.abs(nd.y - this.y) > 150) continue;
            var hitR = (nd.category === "tree" ? nd.size * 1.05 : nd.size * 1.15) + 12 + swingReach;
            var touched = false;
            for (var tp = 0; tp < toolPoints.length; tp += 1) {
                var tx = this.x + cos(this.r) * toolPoints[tp];
                var ty = this.y + sin(this.r) * toolPoints[tp];
                if (dist(nd.x, nd.y, tx, ty) < hitR) {
                    touched = true;
                    break;
                }
            }
            if (!touched) continue;

            var validMatch =
                (activeTool.kind === "axe" && nd.category === "tree") ||
                (activeTool.kind === "pickaxe" && (nd.category === "rock" || nd.category === "ore"));

            if (validMatch) {
                hitNode = nd;
                break;
            } else {
                wrongKindNode = nd;
            }
        }

        var nowGather = Date.now();
        var swingingEnough = this.swingVel >= 1.8 || clicked;
        if (hitNode && nowGather >= (hitNode.invulnUntil || 0) && swingingEnough) {
            var effectiveVel = Math.max(this.swingVel, clicked ? 6.5 : 0);
            var swingScale = constrain(effectiveVel / 8.0, 0.35, 2.2);
            var harvestMult = (runeB ? runeB.harvestPowerMult : 1) * (buffB ? buffB.miningMult : 1) * (artB ? artB.gatherMult : 1);
            var gatherDmg = Math.max(2, Math.round(activeTool.power * swingScale * harvestMult));
            gatherDmg = Math.min(gatherDmg, Math.round(hitNode.maxHp * 0.48));
            hitNode.hp -= gatherDmg;
            if (typeof hitNode.triggerHitPop === "function") hitNode.triggerHitPop(1.0);
            else { hitNode.hitFlash = 8; hitNode.shake = 9; }
            hitNode.invulnUntil = nowGather + (buffB && buffB.miningMult > 1 ? 185 : 260);
            hitNode._lastLocalHitAt = nowGather;

            var pal = typeof NODE_PALETTES !== "undefined" && NODE_PALETTES[hitNode.kind];
            if (typeof spawnChipBurst === "function" && pal) {
                spawnChipBurst(hitNode.x, hitNode.y - (hitNode.category === "tree" ? 28 : 8), pal.chip, 5, 6);
                if (pal.leafChip) spawnChipBurst(hitNode.x, hitNode.y - hitNode.size * 2.4, pal.leafChip, 3, 7);
            }

            if (typeof GameSFX !== "undefined") {
                if (activeTool.kind === "axe") GameSFX.playChop();
                else GameSFX.playMine();
            }
            if (window.mp && window.mp.isOnline()) {
                window.mp.reportNodeHit(hitNode, gatherDmg);
            } else if (hitNode.hp <= 0) {
                hitNode.depleted = true;
                hitNode.respawnAt = Date.now() + (hitNode.category === "ore" ? 40000 : 28000);
                if (typeof spawnChipBurst === "function" && pal) spawnChipBurst(hitNode.x, hitNode.y - 16, pal.chip, 10, 6);
                var bonusDropChance = (runeB ? (runeB.harvestBonusDropChance || 0) : 0) + (artB ? (artB.bonusOreChance || 0) : 0);
                var dropBonus = (bonusDropChance > 0 && Math.random() < bonusDropChance) ? 1 : 0;
                if (typeof recordGameEvent === "function") recordGameEvent("gather", hitNode.dropItem, hitNode.dropQty + dropBonus);
                if (typeof spawnDroppedItems === "function") spawnDroppedItems(hitNode.x, hitNode.y, hitNode.dropItem, hitNode.dropQty + dropBonus, true);
            }
        } else if (wrongKindNode && swingingEnough && (Date.now() - wrongToolNoticeAt) > 1800) {
            wrongToolNoticeAt = Date.now();
            var hint = wrongKindNode.category === "tree" ? "Use Axe for Trees" : "Use Pickaxe for Ores & Rocks";
            popUps.push(new popUp(hint, canvas.width / 2, canvas.height / 3, 24, 120));
        }
    }

    // Ring of Slimes summoning
    if (activeItem === "Ring of Slimes Lv. 1" && clicked && !uiOpen && !overHotbar && !overTopBtns) {
        if (this.mana >= 60) {
            if (allySlimes < 6) {
                this.mana -= 60;
                summonSlimesForPlayer([{ x: player.x + random(-100, 100), y: player.y + random(-100, 100), type: "Slime Lv. 1" }]);
            } else popUps.push(new popUp("Reached unit cap", canvas.width / 2, canvas.height / 4, 30, 120));
        } else popUps.push(new popUp("Not enough mana", canvas.width / 2, canvas.height / 4, 30, 120));
    } else if (activeItem === "Ring of Slimes Lv. 2" && clicked && !uiOpen && !overHotbar && !overTopBtns) {
        if (this.mana >= 110) {
            if (allySlimes < 10) {
                this.mana -= 110;
                summonSlimesForPlayer([
                    { x: player.x + random(-100, 100), y: player.y + random(-100, 100), type: "Slime Lv. 2" },
                    { x: player.x + random(-100, 100), y: player.y + random(-100, 100), type: "Slime Lv. 2" }
                ]);
            } else popUps.push(new popUp("Reached unit cap", canvas.width / 2, canvas.height / 4, 30, 120));
        } else popUps.push(new popUp("Not enough mana", canvas.width / 2, canvas.height / 4, 30, 120));
    } else if (activeItem === "Ring of Slimes Lv. 3" && clicked && !uiOpen && !overHotbar && !overTopBtns) {
        if (this.mana >= 180) {
            if (allySlimes < 10) {
                this.mana -= 180;
                summonSlimesForPlayer([
                    { x: player.x + random(-100, 100), y: player.y + random(-100, 100), type: "Slime Lv. 2" },
                    { x: player.x + random(-100, 100), y: player.y + random(-100, 100), type: "Slime Lv. 2" },
                    { x: player.x + random(-100, 100), y: player.y + random(-100, 100), type: "KingSlime Lv. 1" }
                ]);
            } else popUps.push(new popUp("Reached unit cap", canvas.width / 2, canvas.height / 4, 30, 120));
        } else popUps.push(new popUp("Not enough mana", canvas.width / 2, canvas.height / 4, 30, 120));
    } else if (activeItem === "Ring of Slimes Lv. 4" && clicked && !uiOpen && !overHotbar && !overTopBtns) {
        if (this.mana >= 280) {
            if (allySlimes < 12) {
                this.mana -= 280;
                var b4 = [];
                for (var r4 = 0; r4 < 4; r4++) b4.push({ x: player.x + random(-100, 100), y: player.y + random(-100, 100), type: "Slime Lv. 3" });
                b4.push({ x: player.x + random(-100, 100), y: player.y + random(-100, 100), type: "KingSlime Lv. 1" });
                summonSlimesForPlayer(b4);
            } else popUps.push(new popUp("Reached unit cap", canvas.width / 2, canvas.height / 4, 30, 120));
        } else popUps.push(new popUp("Not enough mana", canvas.width / 2, canvas.height / 4, 30, 120));
    } else if (activeItem === "Ring of Slimes Lv. 5" && clicked && !uiOpen && !overHotbar && !overTopBtns) {
        if (this.mana >= 420) {
            if (allySlimes < 10) {
                this.mana -= 420;
                var b5 = [];
                for (var r5 = 0; r5 < 3; r5++) b5.push({ x: player.x + random(-100, 100), y: player.y + random(-100, 100), type: "Slime Lv. 4" });
                summonSlimesForPlayer(b5);
            } else popUps.push(new popUp("Reached unit cap", canvas.width / 2, canvas.height / 4, 30, 120));
        } else popUps.push(new popUp("Not enough mana", canvas.width / 2, canvas.height / 4, 30, 120));
    } else if (activeItem === "Ring of Slimes Lv. 6" && clicked && !uiOpen && !overHotbar && !overTopBtns) {
        if (this.mana >= 600) {
            if (allySlimes < 6) {
                this.mana -= 600;
                summonSlimesForPlayer([{ x: player.x + random(-100, 100), y: player.y + random(-100, 100), type: "Slime Lv. 5" }]);
            } else popUps.push(new popUp("Reached unit cap", canvas.width / 2, canvas.height / 4, 30, 120));
        } else popUps.push(new popUp("Not enough mana", canvas.width / 2, canvas.height / 4, 30, 120));
    }

    // 6-Slot Hotbar (Bottom-Right)
    var prevSel = this.selectedInventory;
    var hbCount = (this.hotbarSlots && this.hotbarSlots.length) || 6;
    for (var i = 0; i < hbCount; i += 1) {
        var slotX = canvas.width - 216;
        var slotY = canvas.height - 52 - i * 50;
        var slotHover = mouseX >= slotX && mouseX <= slotX + 206 && mouseY >= slotY && mouseY <= slotY + 44;
        if (slotHover && clicked && !uiOpen) {
            this.selectedInventory = i;
        }
        if (this.selectedInventory !== i) {
            fill(0, 0, 0, slotHover ? 0.34 : 0.22);
        } else {
            fill(0, 0, 0, 0.52);
        }
        if (!uiOpen && keys[49 + i]) {
            this.selectedInventory = i;
        }
        rect(slotX, slotY, 206, 44);
        var hbObj = this.hotbarSlots && this.hotbarSlots[i];
        if (hbObj && typeof drawItemIcon === "function") {
            drawItemIcon(slotX + 5, slotY + 4, 36, hbObj.id, hbObj.rune);
        }
        textAlign("left");
        fill(255, 255, 255);
        var hbText = hbObj ? (hbObj.id + (hbObj.qty > 1 ? " x" + hbObj.qty : "")) : "empty";
        text((i + 1) + ". " + hbText, slotX + 45, slotY + 27, 14);
    }
    if (this.selectedInventory !== prevSel && typeof syncPlayerDerivedStats === "function") {
        syncPlayerDerivedStats(this);
    }

    // Level-Up (+3% multiplicative scaling via recomputePlayerSkillStats, strictly flat regen!)
    if (this.exp >= expNeeded) {
        this.exp -= expNeeded;
        this.lvl += 1;
        this.upgrades = this.lvl;
        this.skillPoints = (this.skillPoints || 0) + 1;
        if (typeof syncPlayerDerivedStats === "function") syncPlayerDerivedStats(this);
        this.mana = this.maxMana;
        this.stamina = this.maxStamina;
        this.hp = this.maxHp;
        if (typeof savePlayerSkillState === "function") savePlayerSkillState(this);
        if (typeof GameSFX !== "undefined") GameSFX.playLevelUp();
        popUps.push(new popUp("Level " + this.lvl + "! +1 Skill Point", canvas.width / 2, canvas.height / 4, 28, 190));
    }

    // Movement
    if (!uiOpen) {
        if (keys[87] || keys[38]) this.y -= this.spd;
        else if (keys[83] || keys[40]) this.y += this.spd;
        if (keys[65] || keys[37]) this.x -= this.spd;
        else if (keys[68] || keys[39]) this.x += this.spd;
    }

    // Flat real-number regeneration
    if (this.mana < this.maxMana) this.mana = Math.min(this.maxMana, this.mana + this.manaRegen);
    if (this.hp < this.maxHp) this.hp = Math.min(this.maxHp, this.hp + this.hpRegen);
    if (this.stamina < this.maxStamina) this.stamina = Math.min(this.maxStamina, this.stamina + this.staminaRegen);

    // Custom Keybind Skill Execution (Slot 1..4)
    if (!uiOpen) {
        var skKeys = [
            typeof getKeybindCode === "function" ? getKeybindCode("skill1") : 69,
            typeof getKeybindCode === "function" ? getKeybindCode("skill2") : 70,
            typeof getKeybindCode === "function" ? getKeybindCode("skill3") : 81,
            typeof getKeybindCode === "function" ? getKeybindCode("skill4") : 67
        ];
        for (var ksi = 0; ksi < 4; ksi++) {
            if (keys[skKeys[ksi]] && this[slotProps[ksi]] && this[slotProps[ksi]] !== "None") {
                this.executeActiveSkill(this[slotProps[ksi]], coolProps[ksi], skillB);
            }
        }
    }

    this.atkCoolC = Math.max(0, this.atkCoolC - 1);
    this.atkCoolQ = Math.max(0, this.atkCoolQ - 1);
    this.atkCoolF = Math.max(0, this.atkCoolF - 1);
    this.atkCoolE = Math.max(0, this.atkCoolE - 1);
    this.hp = constrain(this.hp, -1, this.maxHp);
};
