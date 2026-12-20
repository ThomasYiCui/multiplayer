// =========================================================
// PROJECTILES — SPELLS, WAND PELLETS, ARROWS, DEFLECTION,
// MANA SHIELD, MARKER & STATUS SCALING
// =========================================================

function _projHasManaShield(p) {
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

function _projApplyDamageToPlayer(targetPlayer, rawDmg, now) {
    if (!targetPlayer) return 0;
    var skillB = typeof getPlayerSkillBonuses === "function" ? getPlayerSkillBonuses(targetPlayer) : null;
    var runeB = typeof getPlayerRuneBonuses === "function" ? getPlayerRuneBonuses(targetPlayer) : null;
    var buffB = typeof getPlayerBuffBonuses === "function" ? getPlayerBuffBonuses(targetPlayer) : null;
    var skDr = skillB ? (skillB.dmgReduction || 0) : 0;
    var ruDr = runeB ? (runeB.dmgReduction || 0) : 0;
    var bfDr = buffB ? (buffB.dmgReduction || 0) : 0;
    var hasRageBuff = Boolean(targetPlayer.activeBuffs && targetPlayer.activeBuffs.rage && targetPlayer.activeBuffs.rage.expiresAt > now);
    var rageActive = Boolean(targetPlayer.rageUntil && targetPlayer.rageUntil > now);
    var rageDr = (!hasRageBuff && rageActive) ? ((skillB && typeof skillB.rageDrBonus === "number") ? skillB.rageDrBonus : 0.60) : 0;
    var totalDr = Math.min(0.85, skDr + ruDr + bfDr + rageDr);

    var afterArmor = Math.max(rawDmg * 0.12, rawDmg - (targetPlayer.armorPoint || 0));
    var finalDmg = Math.max(1, Math.round(afterArmor * (1 - totalDr)));

    // Mana Shield Ring artifact: drain from player.mana BEFORE player.hp!
    if (_projHasManaShield(targetPlayer) && (targetPlayer.mana || 0) > 0) {
        var manaAbsorb = Math.min(targetPlayer.mana, finalDmg);
        targetPlayer.mana = Math.max(0, targetPlayer.mana - manaAbsorb);
        var hpRemain = finalDmg - manaAbsorb;
        if (manaAbsorb > 0 && typeof spawnDamageNumber === "function") {
            spawnDamageNumber(targetPlayer.x, targetPlayer.y - 34, "-" + Math.round(manaAbsorb) + " MP", "lightning");
        }
        if (hpRemain > 0) {
            targetPlayer.hp -= hpRemain;
            if (typeof spawnDamageNumber === "function") {
                spawnDamageNumber(targetPlayer.x, targetPlayer.y - 24, Math.round(hpRemain), "player_hit");
            }
        }
    } else {
        targetPlayer.hp -= finalDmg;
        if (typeof spawnDamageNumber === "function") {
            spawnDamageNumber(targetPlayer.x, targetPlayer.y - 24, finalDmg, "player_hit");
        }
    }
    return finalDmg;
}

// projectile function
function projectile(x, y, r, type, team) {
    var statsTable = (typeof projectileStats !== "undefined" && projectileStats) ? projectileStats : {};
    var st = statsTable[type] || statsTable["boltOrb 1"] || {
        size: 8, dmg: 20, range: 400, decayRate: 400, spd: 6, cost: 0, knockback: 2, effect: [], reload: 30
    };
    this.x = x;
    this.y = y;
    this.r = r;
    this.type = type;
    this.size = st.size;
    this.dmg = st.dmg;
    this.life = st.range;
    this.maxLife = st.range;
    this.decayRate = st.decayRate;
    this.spd = st.spd;
    this.cost = st.cost;
    this.effects = Array.isArray(st.effect) ? st.effect.map(function(ef) { return ef.slice(); }) : [];
    this.knockback = st.knockback;
    this.team = team;
    this.remote = false;
    this.pierce = (type === "power slash" || type === "frost nova");
    this._hitTargets = [];
    this.color = null;
    this.isCrit = false;
    this.markTarget = false;
    if (this.type === "decayParticle" || this.type === "fireParticle1" || this.type === "fireParticle2" || this.type === "fireParticle3") {
        this.spd += random(-0.1, 0.1);
    }
}

projectile.prototype.draw = function() {
    var sx = this.x - cam.x;
    var sy = this.y - cam.y;

    if (this.type === "wand pellet") {
        var wc = this.color || [72, 198, 255];
        strokeWeight(this.size * 0.9);
        stroke(wc[0], wc[1], wc[2], 0.32);
        line(sx - cos(this.r) * (this.size * 2.1), sy - sin(this.r) * (this.size * 2.1), sx, sy);
        fill(0, 0, 0);
        ellipse(sx, sy, this.size + 3, this.size + 3, 0);
        fill(wc[0], wc[1], wc[2]);
        ellipse(sx, sy, this.size, this.size, 0);
        fill(235, 250, 255);
        ellipse(sx, sy, this.size * 0.45, this.size * 0.45, 0);
    } else if (this.type === "player arrow") {
        var ac = this.color || [222, 178, 92];
        var backX = sx - cos(this.r) * this.size * 1.05;
        var backY = sy - sin(this.r) * this.size * 1.05;
        var tipX = sx + cos(this.r) * this.size * 1.05;
        var tipY = sy + sin(this.r) * this.size * 1.05;
        stroke(0, 0, 0);
        strokeWeight(6);
        line(backX, backY, tipX, tipY);
        stroke(ac[0], ac[1], ac[2]);
        strokeWeight(3);
        line(backX, backY, tipX, tipY);
        // Bright tip & fletching accent
        fill(0, 0, 0);
        ellipse(tipX, tipY, 4.5, 4.5, 0);
        fill(235, 240, 248);
        ellipse(tipX, tipY, 2.8, 2.8, 0);
    } else if (this.type === "power slash") {
        var sc = this.color || [255, 118, 52];
        var arcR = Math.max(22, this.size * 1.25);
        var fade = constrain(this.life / Math.max(1, this.maxLife || 240), 0.25, 1);
        strokeWeight(12);
        stroke(0, 0, 0, 0.8 * fade);
        eArc(sx - cos(this.r) * arcR * 0.45, sy - sin(this.r) * arcR * 0.45, arcR, arcR, this.r - 0.85, this.r + 0.85);
        strokeWeight(7);
        stroke(sc[0], sc[1], sc[2], 0.95 * fade);
        eArc(sx - cos(this.r) * arcR * 0.45, sy - sin(this.r) * arcR * 0.45, arcR, arcR, this.r - 0.85, this.r + 0.85);
        strokeWeight(3);
        stroke(255, 248, 210, 0.95 * fade);
        eArc(sx - cos(this.r) * arcR * 0.42, sy - sin(this.r) * arcR * 0.42, arcR + 1, arcR + 1, this.r - 0.72, this.r + 0.72);
    } else if (this.type === "frost nova") {
        var fc = this.color || [105, 224, 255];
        var fAlpha = constrain(this.life / Math.max(1, this.maxLife || 240), 0.25, 1);
        fill(fc[0], fc[1], fc[2], 0.22 * fAlpha);
        ellipse(sx, sy, this.size * 1.2, this.size * 1.2, 0);
        strokeWeight(5);
        stroke(0, 0, 0, 0.75 * fAlpha);
        eEllipse(sx, sy, this.size, this.size, 0);
        strokeWeight(3);
        stroke(fc[0], fc[1], fc[2], 0.95 * fAlpha);
        eEllipse(sx, sy, this.size, this.size, 0);
        if (typeof drawRotatedBox === "function") {
            drawRotatedBox(sx, sy, this.size * 0.65, this.size * 0.65, Math.PI / 4 + this.life * 0.06, [220, 248, 255], 0.9 * fAlpha, 2.5, 0);
        }
    } else if (this.type === "boltOrb 1" || this.type === "boltOrb 2" || this.type === "minigun" || this.type === "minigun2" || this.type === "minigun3") {
        fill(0, 0, 0);
        ellipse(sx, sy, this.size + 3, this.size + 3, 0);
        fill(0, 125, 200);
        ellipse(sx, sy, this.size, this.size, 0);
    } else if (this.type === "minigun4") {
        fill(0, 0, 0);
        ellipse(sx, sy, this.size + 3, this.size + 3, 0);
        fill(250, 180, 60);
        ellipse(sx, sy, this.size, this.size, 0);
    } else if (this.type === "snowball" || this.type === "snowball2") {
        fill(0, 0, 0);
        ellipse(sx, sy, this.size + 3, this.size + 3, 0);
        fill(220, 232, 245);
        ellipse(sx, sy, this.size, this.size, 0);
    } else if (this.type === "fireBall 1") {
        fill(0, 0, 0);
        ellipse(sx, sy, this.size + 3, this.size + 3, 0);
        fill(235, 120, 24);
        ellipse(sx, sy, this.size, this.size, 0);
        fill(255, 220, 85);
        ellipse(sx, sy, this.size * 0.48, this.size * 0.48, 0);
    } else if (this.type === "decayParticle") {
        stroke(0, 0, 0, this.life / 130);
        strokeWeight(3);
        line(sx + random(-20, 20), sy + random(-20, 20), sx + random(-20, 20), sy + random(-20, 20));
    } else if (this.type === "fireParticle1") {
        stroke(0, 0, 0, this.life / 400);
        strokeWeight(3);
        eEllipse(sx, sy, this.size + 3, this.size + 3, 0);
        fill(250, 0, 0, this.life / 400);
        ellipse(sx, sy, Math.max(1, this.size - this.life / 250), Math.max(1, this.size - this.life / 250), 0);
    } else if (this.type === "fireParticle2") {
        stroke(0, 0, 0, this.life / 400);
        strokeWeight(3);
        eEllipse(sx, sy, this.size + 3, this.size + 3, 0);
        fill(250, 200, 0, this.life / 400);
        ellipse(sx, sy, Math.max(1, this.size - this.life / 250), Math.max(1, this.size - this.life / 250), 0);
    } else if (this.type === "fireParticle3") {
        stroke(0, 0, 0, this.life / 400);
        strokeWeight(3);
        eEllipse(sx, sy, this.size + 3, this.size + 3, 0);
        fill(250, 250, 100, this.life / 400);
        ellipse(sx, sy, Math.max(1, this.size - this.life / 250), Math.max(1, this.size - this.life / 250), 0);
    } else if (this.type === "elf arrow" || this.type === "goblin arrow" || this.type === "arrow") {
        stroke(0, 0, 0);
        strokeWeight(6);
        line(sx - cos(this.r) * this.size * 0.9, sy - sin(this.r) * this.size * 0.9, sx + cos(this.r) * this.size * 0.9, sy + sin(this.r) * this.size * 0.9);
        stroke(this.type === "elf arrow" ? 72 : 148, this.type === "elf arrow" ? 225 : 96, this.type === "elf arrow" ? 132 : 44);
        strokeWeight(3);
        line(sx - cos(this.r) * this.size * 0.8, sy - sin(this.r) * this.size * 0.8, sx + cos(this.r) * this.size * 0.8, sy + sin(this.r) * this.size * 0.8);
    } else if (this.type === "shaman bolt") {
        fill(0, 0, 0);
        ellipse(sx, sy, this.size + 3, this.size + 3, 0);
        fill(168, 72, 232);
        ellipse(sx, sy, this.size, this.size, 0);
        fill(110, 245, 165);
        ellipse(sx, sy, this.size * 0.45, this.size * 0.45, 0);
    } else if (this.type === "frost bolt") {
        fill(0, 0, 0);
        ellipse(sx, sy, this.size + 3, this.size + 3, 0);
        fill(92, 204, 252);
        ellipse(sx, sy, this.size, this.size, 0);
        fill(225, 248, 255);
        ellipse(sx, sy, this.size * 0.48, this.size * 0.48, 0);
    } else if (this.type === "spirit orb") {
        fill(0, 0, 0);
        ellipse(sx, sy, this.size + 3, this.size + 3, 0);
        fill(52, 232, 142);
        ellipse(sx, sy, this.size, this.size, 0);
        fill(220, 255, 232);
        ellipse(sx, sy, this.size * 0.48, this.size * 0.48, 0);
    } else if (this.type === "Blue") {
        var bScale = Math.min(1, (2000 - this.life) / 200);
        fill(0, 0, 250, 0.7);
        ellipse(sx, sy, 100 * bScale, 100 * bScale, 0);
        fill(0, 0, 255, 0.8);
        ellipse(sx, sy, 70 * bScale, 70 * bScale, 0);
        fill(0, 0, 255, 0.9);
        ellipse(sx, sy, 40 * bScale, 40 * bScale, 0);
    } else if (this.type === "Red") {
        fill(250, 0, 0, 0.6);
        ellipse(sx, sy, this.size, this.size, 0);
        stroke(250, 0, 0, 1);
        eEllipse(sx, sy, this.size, this.size, 0);
    } else if (this.type === "Purple") {
        var pScale = Math.min(1, (300 - this.life) / 50);
        fill(153, 51, 255, 0.7);
        ellipse(sx, sy, 150 * pScale, 150 * pScale, 0);
        fill(153, 51, 255, 0.8);
        ellipse(sx, sy, 120 * pScale, 120 * pScale, 0);
        fill(153, 51, 255, 0.9);
        ellipse(sx, sy, 100 * pScale, 100 * pScale, 0);
    }
};

projectile.prototype.update = function() {
    this.x += cos(this.r) * this.spd;
    this.y += sin(this.r) * this.spd;
    if (this.type === "Blue") {
        this.r += Math.round(this.life / 3500) / (10.8 + ((2001 - this.life) / 12));
    } else if (this.type === "Red") {
        this.size += 0.5;
        if (this.life <= 100) {
            this.size += 20;
        }
    } else if (this.type === "frost nova") {
        this.size = Math.min(44, this.size + 0.35);
    }
    this.life -= 1;

    // Sword projectile parrying strictly gated behind DPS Deflection skill!
    if (typeof player === "undefined" || !player) return;
    var skillB = typeof getPlayerSkillBonuses === "function" ? getPlayerSkillBonuses(player) : null;
    if (!skillB || !skillB.hasDeflection) return;

    var uiBlocked = (typeof inventoryOpen !== "undefined" && inventoryOpen) ||
        (typeof skillTreeOpen !== "undefined" && skillTreeOpen) ||
        (typeof mapOpen !== "undefined" && mapOpen) ||
        (typeof isSettingsBlocking === "function" && isSettingsBlocking()) ||
        (typeof isClassSelectOpen === "function" && isClassSelectOpen()) ||
        (typeof isSocialModalBlocking === "function" && isSocialModalBlocking());
    if (uiBlocked) return;

    var holdingSword = typeof isSwordItem === "function"
        ? isSwordItem(player.inventory[player.selectedInventory])
        : (player.selectedInventory === 0);
    var swinging = (player.swingVel >= 1.4 || (typeof clicked !== "undefined" && clicked));

    if (this.team !== "ally" && player.attacking && swinging && player.stamina >= 1 && holdingSword && Array.isArray(player.weponCollision)) {
        var reachMult = skillB.reachMult || 1;
        for (var i = 0; i < player.weponCollision.length; i += 1) {
            var cd = player.weponCollision[i] * reachMult;
            var wx = player.x + cos(player.r) * cd;
            var wy = player.y + sin(player.r) * cd;
            if (dist(this.x, this.y, wx, wy) < 12 + this.size / 2 + Math.min((player.weponSpd || 0) * 6, 18) + 8) {
                this.r = atan2(this.y - wy, this.x - wx);
                this.team = "ally";
                this.remote = false;
                this.life = Math.max(this.life, 200);
                if (typeof spawnDamageNumber === "function") {
                    spawnDamageNumber(this.x, this.y - 16, "DEFLECT!", "crit");
                }
                if (typeof GameSFX !== "undefined" && typeof GameSFX.playSwordHit === "function") {
                    GameSFX.playSwordHit(true);
                }
                break;
            }
        }
    }
};

projectile.prototype.collide = function(t) {
    // CRITICAL GUARD: dead/spent projectiles or invalid/dead targets NEVER collide!
    if (this.life <= 0) return;
    if (!t || t.hp <= 0) return;
    // NOTE: npc instances store target reference in `this.player = player`, whereas actual Player has `this.player = true`!
    var isPlayer = (t.player === true);
    var isNpc = !isPlayer;
    if (isPlayer && t.invulnFrames > 0) return;
    if (t.team === this.team) return;

    var online = typeof window !== "undefined" && window.mp && window.mp.isOnline();
    var now = Date.now();
    var curScene = typeof scene !== "undefined" ? scene : "adventure";

    if (this.type === "Blue") {
        if (dist(t.x, t.y, this.x, this.y) < 100 + (t.size || 20)) {
            var blueDmg = 65;
            if (isNpc && t.markedUntil && t.markedUntil > now) blueDmg *= 1.25;
            if (isNpc && online) {
                if (!this.remote) {
                    t.hp -= blueDmg;
                    t.hitFlash = 5;
                    window.mp.reportEnemyHit(t, curScene, blueDmg, 0, 0);
                }
            } else if (isNpc) {
                t.hp -= blueDmg;
                t.hitFlash = 5;
            } else if (isPlayer) {
                _projApplyDamageToPlayer(t, blueDmg, now);
            }
        }
    }

    if (dist(t.x, t.y, this.x, this.y) < this.size + (t.size || 20)) {
        // Prevent piercing waves from hitting the exact same target every frame
        if (this.pierce) {
            if (this._hitTargets.indexOf(t) !== -1) return;
            this._hitTargets.push(t);
        }

        // Remote player's projectile hitting NPC: visual flash only, authoritative owner reports hit
        if (isNpc && online && this.remote) {
            t.hitFlash = 4;
            this.life -= this.decayRate;
            return;
        }

        // NEVER let t.blockChance nullify player wand pellets, arrows, or spells!
        var skillB = (typeof player !== "undefined" && player && typeof getPlayerSkillBonuses === "function")
            ? getPlayerSkillBonuses(player)
            : null;
        var buffB = (typeof player !== "undefined" && player && typeof getPlayerBuffBonuses === "function")
            ? getPlayerBuffBonuses(player)
            : null;
        var runeB = (typeof player !== "undefined" && player && typeof getPlayerRuneBonuses === "function")
            ? getPlayerRuneBonuses(player)
            : null;

        var hitDmg = this.dmg;
        var isCrit = Boolean(this.isCrit);

        if (isNpc && !this.remote && this.team === "ally") {
            var typeMult = 1;
            var gMult = skillB ? (skillB.globalDmgMult || 1) : 1;
            if (this.type === "player arrow") {
                typeMult = skillB ? (skillB.bowDmgMult || (gMult * (skillB.rangedDmgMult || 1))) : 1;
            } else if (this.type === "power slash") {
                typeMult = skillB ? (skillB.swordDmgMult || 1) : 1;
            } else if (this.type === "wand pellet") {
                typeMult = skillB ? (gMult * (skillB.rangedDmgMult || 1) * (skillB.spellDmgMult || 1)) : 1;
            } else {
                typeMult = skillB ? (gMult * (skillB.spellDmgMult || 1)) : 1;
            }
            var dmgBuff = buffB ? (buffB.dmgMult || 1) : 1;
            var hasRageBuff = Boolean(typeof player !== "undefined" && player && player.activeBuffs && player.activeBuffs.rage && player.activeBuffs.rage.expiresAt > now);
            var rageBoost = (!hasRageBuff && typeof player !== "undefined" && player && player.rageUntil && player.rageUntil > now)
                ? (1 + ((skillB && typeof skillB.rageDmgBonus === "number") ? skillB.rageDmgBonus : 0.25))
                : 1;
            var artB = (typeof player !== "undefined" && player && typeof getPlayerArtifactBonuses === "function") ? getPlayerArtifactBonuses(player) : null;
            var artDmgMult = (artB && artB.dmgMult) ? artB.dmgMult : 1;
            hitDmg = hitDmg * typeMult * dmgBuff * rageBoost * artDmgMult;

            // Marker (+25% DMG from ALL sources!)
            if (t.markedUntil && t.markedUntil > now) {
                hitDmg *= 1.25;
            }

            // Crit roll (uses DPS Crit DMG multiplier!)
            var critMult = (skillB && typeof skillB.critDmgMult === "number") ? skillB.critDmgMult : 1.5;
            if (!isCrit && skillB && skillB.critChance > 0 && Math.random() < skillB.critChance) {
                isCrit = true;
                hitDmg *= critMult;
            }

            // Apply Marker if skill/projectile triggers it
            var appliedMark = null;
            if (this.markTarget || (skillB && (skillB.hasMarker || skillB.markOnHit))) {
                t.markedUntil = now + 5000;
                t.markBonus = 0.25;
                appliedMark = { marked: 5000, markBonus: 0.25 };
            }

            t.hp -= hitDmg;
            t.hitFlash = 8;
            if (isCrit) t.critFlash = 10;
            if (typeof spawnDamageNumber === "function") {
                spawnDamageNumber(t.x, t.y - (t.size || 20) - 8, Math.round(hitDmg), isCrit ? "crit" : "normal");
            }

            // Proper gentle knockback (* 0.55)
            var r = atan2(this.y - t.y, this.x - t.x);
            var kbScale = 0.55;
            if (t.type && t.type.indexOf("Boss") !== -1) kbScale *= 0.35;
            var kbX = constrain(-cos(r) * this.knockback * kbScale, -32, 32);
            var kbY = constrain(-sin(r) * this.knockback * kbScale, -32, 32);
            t.aX = kbX;
            t.aY = kbY;
            t.errX = 0;
            t.errY = 0;

            // Anti-cheese ranged hit leash expansion!
            if (typeof player !== "undefined" && player) {
                if (typeof t.onRangedHit === "function") {
                    t.onRangedHit(player.x, player.y);
                } else if (dist(t.x, t.y, player.x, player.y) > 200) {
                    t.leashRadius = Math.min(1400, (t.leashRadius || 560) + 180);
                    t.returningHome = false;
                    t.provokedUntil = now + 7000;
                }
            }

            // Status Potency / Duration scaling
            var potencyMult = (skillB && typeof skillB.statusPotencyMult === "number") ? skillB.statusPotencyMult : 1;
            var durMult = (skillB && typeof skillB.statusDurationMult === "number") ? skillB.statusDurationMult : 1;
            var appliedEffects = [];
            if (!Array.isArray(t.effects)) t.effects = [];
            for (var ei = 0; ei < this.effects.length; ei += 1) {
                var srcEf = this.effects[ei];
                if (!Array.isArray(srcEf)) continue;
                var efName = srcEf[0];
                var efDur = Math.max(1, Math.round((srcEf[1] || 60) * durMult));
                var efVal = (srcEf[2] || 0) * (efName === "slow" ? 1 : potencyMult);
                if ((efName === "lightningS" || efName === "lightning") && typeof player !== "undefined" && player && player.mana >= 50) {
                    player.mana -= 50;
                    stroke(50, 100, 255, 0.8);
                    strokeWeight(10);
                    line(t.x - cam.x, t.y - cam.y, this.x - cam.x, this.y - cam.y);
                }
                var scaledEf = [efName, efDur, efVal];
                t.effects.push(scaledEf);
                appliedEffects.push(scaledEf);
            }

            // Flame Rune on Wands/Bows/Skills + Storm Core every-4th-hit chain lightning + Combined Lifesteal!
            if (typeof player !== "undefined" && player) {
                if (runeB && runeB.flameOnHit) {
                    var fTick = Math.max(0.5, hitDmg * 0.018 * potencyMult);
                    var fDur = Math.max(20, Math.round(60 * durMult));
                    t.effects.push(["fire", fDur, fTick]);
                    appliedEffects.push(["fire", fDur, fTick]);
                }
                var totalLs = (runeB ? (runeB.lifestealPct || 0) : 0) + (skillB ? (skillB.lifestealPct || 0) : 0) + (artB ? (artB.lifestealPct || 0) : 0);
                if (totalLs > 0) {
                    var lsH = hitDmg * totalLs;
                    player.hp = constrain(player.hp + lsH, 0, player.maxHp);
                    if (typeof spawnLifestealOrb === "function") {
                        spawnLifestealOrb(t.x, t.y, player.x, player.y);
                        spawnLifestealOrb(t.x, t.y, player.x, player.y);
                    } else if (typeof spawnLifestealOrbs === "function") {
                        spawnLifestealOrbs(t.x, t.y, 2);
                    }
                    if (typeof spawnDamageNumber === "function" && lsH >= 1) {
                        spawnDamageNumber(player.x, player.y - 24, Math.round(lsH), "heal");
                    }
                }
                var stormHit = false;
                if (artB && artB.stormEveryN > 0) {
                    player.attackCounter = (player.attackCounter || 0) + 1;
                    if (player.attackCounter % artB.stormEveryN === 0) stormHit = true;
                }
                if (stormHit || (runeB && runeB.lightningChance > 0 && Math.random() < runeB.lightningChance)) {
                    var chainDmg = hitDmg * 0.45;
                    t.hp -= chainDmg;
                    hitDmg += chainDmg;
                    if (typeof GameSFX !== "undefined") GameSFX.playLightning();
                    if (typeof spawnDamageNumber === "function") {
                        spawnDamageNumber(t.x + 12, t.y - (t.size || 20) - 16, Math.round(chainDmg), "lightning");
                    }
                    if (player.lightningArcs) {
                        player.lightningArcs.push({ x1: player.x, y1: player.y, x2: t.x, y2: t.y, jx: random(-20, 20), jy: random(-20, 20), life: 14 });
                    }
                }
            }

            this.life -= this.decayRate;
            t.playerHit = 100;

            // ALWAYS report local ally projectile hits in online mode!
            if (online) {
                window.mp.reportEnemyHit(t, curScene, hitDmg, kbX, kbY, appliedEffects.length > 0 ? appliedEffects : this.effects, appliedMark);
            }
            return;
        }

        // Enemy projectile hitting local player
        if (isPlayer) {
            _projApplyDamageToPlayer(t, hitDmg, now);
            var rP = atan2(this.y - t.y, this.x - t.x);
            var pSkillB = typeof getPlayerSkillBonuses === "function" ? getPlayerSkillBonuses(t) : null;
            var pKbScale = (pSkillB ? (pSkillB.kbTakenMult || 1) : 1) * 0.55;
            t.aX = constrain(-cos(rP) * this.knockback * pKbScale, -28, 28);
            t.aY = constrain(-sin(rP) * this.knockback * pKbScale, -28, 28);
            if (!Array.isArray(t.effects)) t.effects = [];
            for (var pi = 0; pi < this.effects.length; pi += 1) {
                if (Array.isArray(this.effects[pi])) t.effects.push(this.effects[pi].slice());
            }
            this.life -= this.decayRate;
            return;
        }

        // NPC-vs-NPC projectile hit (e.g. enemy arrow hitting allied slime or soldier hitting enemy)
        if (isNpc) {
            if (t.markedUntil && t.markedUntil > now) hitDmg *= 1.25;
            t.hp -= hitDmg;
            t.hitFlash = 6;
            var rN = atan2(this.y - t.y, this.x - t.x);
            t.aX = constrain(-cos(rN) * this.knockback * 0.55, -28, 28);
            t.aY = constrain(-sin(rN) * this.knockback * 0.55, -28, 28);
            this.life -= this.decayRate;
        }
    }
};
