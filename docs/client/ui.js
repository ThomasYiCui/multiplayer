/**
 * Multiplayer Adventure Game — Canvas UI Engine (window.GameUI)
 *
 * 100% immediate-mode HTML5 Canvas UI preserving the sleek dark-slate lobby
 * aesthetic and classic Adventure Game HUD while upgrading the Arcane Grimoire
 * Spell Book, Inventory/Crafting/Build Customizer, 7 Town NPC Shops, Pannable
 * Radial Skill Tree, Cloud Account Login/Register, and Player-to-Player Trading.
 *
 * Zero DOM clutter, zero direct socket coupling (uses clean `actions` callbacks),
 * zero global leaks, and O(1) hit-test/clipping discipline.
 */
(function (root) {
    'use strict';

    // =========================================================
    // 1. GAMEDATA ACCESS & FORMAT HELPERS
    // =========================================================

    function GD() {
        return root.GameData || {
            WORLD_CONFIG: {
                PLAYER_BASE_HP: 120,
                PLAYER_BASE_MANA: 100,
                PLAYER_BASE_STAMINA: 100,
                PLAYER_BASE_SPEED: 240,
                PLAYER_HP_REGEN: 2.5,
                PLAYER_MANA_REGEN: 8,
                DASH_COOLDOWN: 0.9
            },
            BIOMES: {},
            DUNGEONS: {},
            MATERIALS: {},
            WEAPONS: {},
            TOOLS: {},
            ARMORS: {},
            RUNES: {},
            ENCHANTMENTS: {},
            ARMOR_ENCHANTMENTS: {},
            CONSUMABLES: {},
            SPELLS: {},
            CRAFTING_RECIPES: [],
            TOWN_NPCS: [],
            QUESTS: [],
            SKILL_TREE: [],
            RECIPES_BY_ID: {},
            NPCS_BY_ID: {},
            QUESTS_BY_ID: {},
            SKILL_TREE_BY_ID: {},
            getBiomeAt: () => 'town',
            getExpForLevel: (lvl) => Math.floor(100 * Math.pow(1.28, Math.max(0, (lvl || 1) - 1))),
            getItemDef: () => null
        };
    }

    const SPELL_KEYS = ['E', 'Q', 'F', 'T'];

    const SPELL_CAT_COLORS = {
        all: '#94a3b8',
        arcane: '#38bdf8',
        fire: '#f97316',
        summon: '#4ade80',
        support: '#34d399',
        ultimate: '#c084fc'
    };

    const CRAFT_CATS = [
        { id: 'all', label: 'All' },
        { id: 'materials', label: 'Materials' },
        { id: 'tools', label: 'Tools' },
        { id: 'weapons', label: 'Weapons' },
        { id: 'armor', label: 'Armor' },
        { id: 'potions', label: 'Potions' },
        { id: 'runes', label: 'Runes' }
    ];

    const SPELL_CATS = [
        { id: 'all', label: 'ALL' },
        { id: 'arcane', label: 'ARCANE' },
        { id: 'fire', label: 'FIRE' },
        { id: 'summon', label: 'SUMMON' },
        { id: 'support', label: 'SUPPORT' },
        { id: 'ultimate', label: 'ULTIMATE' }
    ];

    function clamp(v, min, max) {
        return v < min ? min : (v > max ? max : v);
    }

    function fmtNum(n) {
        const v = Math.floor(Number(n) || 0);
        return v.toLocaleString('en-US');
    }

    function fmtPct(v) {
        const pct = Math.round((Number(v) || 0) * 100);
        return (pct >= 0 ? '+' : '') + pct + '%';
    }

    function isPointInRect(px, py, rect) {
        return rect && px >= rect.x && px <= rect.x + rect.w && py >= rect.y && py <= rect.y + rect.h;
    }

    function intersectRect(a, b) {
        const x1 = Math.max(a.x, b.x);
        const y1 = Math.max(a.y, b.y);
        const x2 = Math.min(a.x + a.w, b.x + b.w);
        const y2 = Math.min(a.y + a.h, b.y + b.h);
        if (x2 <= x1 || y2 <= y1) return null;
        return { x: x1, y: y1, w: x2 - x1, h: y2 - y1 };
    }

    function getPlayer(state) {
        return (state && (state.me || state.player)) || {};
    }

    function getOwnedRuneCounts(me) {
        const counts = Object.create(null);
        const owned = me && me.ownedRunes;
        if (Array.isArray(owned)) {
            for (let i = 0; i < owned.length; i += 1) {
                const id = owned[i];
                if (id) counts[id] = (counts[id] || 0) + 1;
            }
        } else if (owned && typeof owned === 'object') {
            const keys = Object.keys(owned);
            for (let i = 0; i < keys.length; i += 1) {
                const k = keys[i];
                const c = Number(owned[k]) || 0;
                if (c > 0) counts[k] = c;
            }
        }
        return counts;
    }

    function getSocketedRunes(me) {
        const weapon = [null, null];
        const armor = [null, null];
        if (!me) return { weapon, armor };
        if (Array.isArray(me.weaponRunes) || Array.isArray(me.armorRunes)) {
            const wr = me.weaponRunes || [];
            const ar = me.armorRunes || [];
            weapon[0] = wr[0] || null;
            weapon[1] = wr[1] || null;
            armor[0] = ar[0] || null;
            armor[1] = ar[1] || null;
        } else if (Array.isArray(me.runes)) {
            weapon[0] = me.runes[0] || null;
            weapon[1] = me.runes[1] || null;
            armor[0] = me.runes[2] || null;
            armor[1] = me.runes[3] || null;
        }
        return { weapon, armor };
    }

    function getAvailableRuneCounts(me) {
        const counts = getOwnedRuneCounts(me);
        const sock = getSocketedRunes(me);
        const used = [sock.weapon[0], sock.weapon[1], sock.armor[0], sock.armor[1]];
        for (let i = 0; i < used.length; i += 1) {
            const id = used[i];
            if (id && counts[id]) {
                counts[id] = Math.max(0, counts[id] - 1);
            }
        }
        return counts;
    }

    function getQuestStatus(me, quest) {
        if (!me || !quest) return { state: 'available', progress: 0, target: quest ? quest.targetCount : 1 };
        const qId = quest.id;
        const completedList = Array.isArray(me.completedQuests)
            ? me.completedQuests
            : (me.quests && Array.isArray(me.quests.completed) ? me.quests.completed : []);
        if (completedList.indexOf(qId) !== -1) {
            return { state: 'completed', progress: quest.targetCount, target: quest.targetCount };
        }
        const active = me.activeQuest || (me.quests && me.quests.active) || null;
        if (active && (active.id === qId || active.questId === qId)) {
            const prog = Number(active.progress) || 0;
            const target = Number(active.target || active.targetCount) || quest.targetCount;
            if (active.claimed) {
                return { state: 'completed', progress: target, target };
            }
            return {
                state: prog >= target ? 'claimable' : 'active',
                progress: Math.min(prog, target),
                target
            };
        }
        return { state: 'available', progress: 0, target: quest.targetCount };
    }

    function getActiveQuestSummary(me) {
        const gd = GD();
        const active = me && (me.activeQuest || (me.quests && me.quests.active));
        if (!active) return null;
        const qId = active.id || active.questId;
        const def = gd.QUESTS_BY_ID[qId];
        const title = active.title || (def ? def.title : qId);
        const target = Number(active.target || active.targetCount || (def ? def.targetCount : 1)) || 1;
        const progress = Math.min(target, Number(active.progress) || 0);
        return { id: qId, title, progress, target, ready: progress >= target };
    }

    function getZoneDisplay(me, state) {
        const gd = GD();
        const zone = (me && me.zone) || (state && state.zone) || 'overworld';
        if (zone && zone !== 'overworld' && gd.DUNGEONS[zone]) {
            const d = gd.DUNGEONS[zone];
            const b = gd.BIOMES[d.biome];
            return {
                label: d.name,
                color: (b && b.ambientColor) || '#fbbf24',
                isDungeon: true,
                dungeonId: zone
            };
        }
        const biomeId = (me && me.biome) || gd.getBiomeAt(me ? (me.x || 0) : 0, me ? (me.y || 0) : 0);
        const biome = gd.BIOMES[biomeId] || gd.BIOMES.town;
        return {
            label: biome ? biome.label : 'Havenbrook Town',
            color: (biome && biome.ambientColor) || '#cbd5e1',
            isDungeon: false,
            biomeId
        };
    }

    function canCraftRecipe(me, recipe) {
        if (!me || !recipe) return false;
        if ((Number(me.gold) || 0) < (recipe.goldCost || 0)) return false;
        const mats = me.materials || {};
        const reqs = recipe.materials || {};
        const keys = Object.keys(reqs);
        for (let i = 0; i < keys.length; i += 1) {
            const k = keys[i];
            if ((Number(mats[k]) || 0) < reqs[k]) return false;
        }
        return true;
    }

    function isRecipeOutputOwned(me, recipe) {
        if (!me || !recipe) return false;
        if (recipe.outputType === 'weapon') return Array.isArray(me.ownedWeapons) && me.ownedWeapons.indexOf(recipe.outputId) !== -1;
        if (recipe.outputType === 'tool') return Array.isArray(me.ownedTools) && me.ownedTools.indexOf(recipe.outputId) !== -1;
        if (recipe.outputType === 'armor') return Array.isArray(me.ownedArmors) && me.ownedArmors.indexOf(recipe.outputId) !== -1;
        return false;
    }

    function computeBuildStats(me) {
        const gd = GD();
        const cfg = gd.WORLD_CONFIG;
        const weapon = gd.WEAPONS[(me && me.weapon) || 'basic_sword'] || gd.WEAPONS.basic_sword || { dmg: 14, name: 'Basic Sword' };
        const armor = gd.ARMORS[(me && me.armor) || 'none'] || gd.ARMORS.none || { defense: 0, maxHpBonus: 0, name: 'Cloth Tunic' };
        const wEnch = me && me.enchantment ? gd.ENCHANTMENTS[me.enchantment] : null;
        const aEnch = me && me.armorEnchantment ? gd.ARMOR_ENCHANTMENTS[me.armorEnchantment] : null;
        const sock = getSocketedRunes(me);
        const skills = (me && me.skills) || {};
        const level = Math.max(1, Number(me && me.level) || 1);

        let meleeDmgPct = 0;
        let spellDmgPct = 0;
        let maxHpFlat = (level - 1) * 12 + (armor.maxHpBonus || 0);
        let maxHpPct = 0;
        let hpRegenFlat = cfg.PLAYER_HP_REGEN || 2.5;
        let hpRegenPct = 0;
        let maxManaFlat = (level - 1) * 8;
        let maxManaPct = 0;
        let manaRegenPct = 0;
        let defense = armor.defense || 0;
        let dmgReductionPct = 0;
        let moveSpeedPct = 0;
        let critChance = 0.05;
        let gatherPowerPct = 0;
        let bonusGatherDrop = 0;
        let goldPct = 0;
        let dropLuckPct = 0;
        let manaCostPct = 0;
        let dashCdPct = 0;
        const perks = [];

        function applyBonusMap(eff) {
            if (!eff) return;
            if (eff.dmgPct) { meleeDmgPct += eff.dmgPct; spellDmgPct += eff.dmgPct; }
            if (eff.meleeDmgPct) meleeDmgPct += eff.meleeDmgPct;
            if (eff.spellDmgPct) spellDmgPct += eff.spellDmgPct;
            if (eff.bonusDmgPct) meleeDmgPct += eff.bonusDmgPct;
            if (eff.maxHpFlat) maxHpFlat += eff.maxHpFlat;
            if (eff.maxHpPct) maxHpPct += eff.maxHpPct;
            if (eff.hpRegenFlat) hpRegenFlat += eff.hpRegenFlat;
            if (eff.hpRegenPct) hpRegenPct += eff.hpRegenPct;
            if (eff.maxManaFlat) maxManaFlat += eff.maxManaFlat;
            if (eff.maxManaPct) maxManaPct += eff.maxManaPct;
            if (eff.manaRegenPct) manaRegenPct += eff.manaRegenPct;
            if (eff.armorFlat) defense += eff.armorFlat;
            if (eff.dmgReductionPct) dmgReductionPct += eff.dmgReductionPct;
            if (eff.moveSpeedPct) moveSpeedPct += eff.moveSpeedPct;
            if (eff.speedPct) moveSpeedPct += eff.speedPct;
            if (eff.critChance) critChance += eff.critChance;
            if (eff.gatherPowerPct) gatherPowerPct += eff.gatherPowerPct;
            if (eff.bonusGatherDrop) bonusGatherDrop += eff.bonusGatherDrop;
            if (eff.goldPct) goldPct += eff.goldPct;
            if (eff.dropLuckPct) dropLuckPct += eff.dropLuckPct;
            if (eff.manaCostPct) manaCostPct += eff.manaCostPct;
            if (eff.dashCdPct) dashCdPct += eff.dashCdPct;
        }

        // Weapon & Armor Craft Effects
        if (weapon.craftEffect) {
            applyBonusMap(weapon.craftEffect);
            perks.push({ label: weapon.craftEffect.name, desc: weapon.craftEffect.desc, color: '#fbbf24' });
        }
        if (armor.craftEffect) {
            applyBonusMap(armor.craftEffect);
            perks.push({ label: armor.craftEffect.name, desc: armor.craftEffect.desc, color: '#38bdf8' });
        }

        // Enchantments
        if (wEnch && wEnch.effect) {
            applyBonusMap(wEnch.effect);
            perks.push({ label: wEnch.name, desc: wEnch.desc, color: wEnch.color });
        }
        if (aEnch && aEnch.effect) {
            applyBonusMap(aEnch.effect);
            perks.push({ label: aEnch.name, desc: aEnch.desc, color: aEnch.color });
        }

        // Runes (2 weapon + 2 armor)
        const allRunes = [sock.weapon[0], sock.weapon[1], sock.armor[0], sock.armor[1]];
        for (let i = 0; i < allRunes.length; i += 1) {
            const rId = allRunes[i];
            const rune = rId ? gd.RUNES[rId] : null;
            if (rune && rune.stats) {
                applyBonusMap(rune.stats);
            }
        }

        // Skill Tree
        const tree = gd.SKILL_TREE || [];
        for (let i = 0; i < tree.length; i += 1) {
            const node = tree[i];
            const lvl = Number(skills[node.id]) || 0;
            if (lvl <= 0 || !node.effect) continue;
            const scaled = {};
            const eKeys = Object.keys(node.effect);
            for (let j = 0; j < eKeys.length; j += 1) {
                const k = eKeys[j];
                scaled[k] = node.effect[k] * lvl;
            }
            applyBonusMap(scaled);
        }

        const serverStats = me && me.stats ? me.stats : null;
        const computedMaxHp = Math.round(((cfg.PLAYER_BASE_HP || 120) + maxHpFlat) * (1 + maxHpPct));
        const computedMaxMana = Math.round(((cfg.PLAYER_BASE_MANA || 100) + maxManaFlat) * (1 + maxManaPct));
        const finalMaxHp = (me && me.maxHp) ? Math.round(me.maxHp) : computedMaxHp;
        const finalMaxMana = (me && me.maxMana) ? Math.round(me.maxMana) : computedMaxMana;
        const finalDr = Math.min(0.75, Math.max(0, dmgReductionPct));
        const meleeMult = 1 + meleeDmgPct;
        const spellMult = 1 + spellDmgPct;

        return {
            weaponBaseDmg: weapon.dmg || 14,
            meleeDmgMult: serverStats && serverStats.meleeDmgMult ? serverStats.meleeDmgMult : meleeMult,
            effectiveMeleeDmg: Math.round((weapon.dmg || 14) * (serverStats && serverStats.meleeDmgMult ? serverStats.meleeDmgMult : meleeMult)),
            spellDmgMult: serverStats && serverStats.spellDmgMult ? serverStats.spellDmgMult : spellMult,
            defense: Math.round(defense),
            dmgReductionPct: finalDr,
            maxHp: finalMaxHp,
            hpRegen: +(hpRegenFlat * (1 + hpRegenPct)).toFixed(1),
            maxMana: finalMaxMana,
            manaRegen: +((cfg.PLAYER_MANA_REGEN || 8) * (1 + manaRegenPct)).toFixed(1),
            moveSpeedMult: 1 + moveSpeedPct,
            critChance: Math.min(0.85, critChance),
            gatherPowerMult: 1 + gatherPowerPct,
            bonusGatherDrop,
            goldMult: 1 + goldPct,
            dropLuckPct,
            manaCostPct,
            dashCdPct,
            perks
        };
    }

    // =========================================================
    // 2. UI STATE FACTORY & STATE HELPERS
    // =========================================================

    function createUIState() {
        return {
            activeModal: null, // null | 'spellbook' | 'skills' | 'inventory' | 'shop' | 'trade' | 'account'
            shopNpcId: null,
            inventoryTab: 'bag', // 'bag' | 'craft' | 'build'
            shopTab: null,
            craftCategory: 'all',
            spellCategory: 'all',
            selectedSpellId: null,
            selectedRecipeId: null,
            selectedBuildSlot: null, // null | { target: 'weapon'|'armor', kind: 'rune'|'enchant', slotIndex: 0|1 }
            scrollY: 0,
            secondaryScrollY: 0,
            skillCam: { x: 0, y: 0 },
            skillDragging: false,
            skillDragLast: { x: 0, y: 0 },
            skillDragMoved: false,
            hoveredSkillId: null,
            activeInputId: null,
            inputs: {
                name: '',
                joinCode: '',
                username: '',
                password: '',
                chat: ''
            },
            accountStatus: null,
            accountStatusColor: '#94a3b8',
            tradeInvite: null, // null | { fromId, fromName }
            activeTrade: null, // null | { tradeId, partnerId, partnerName, myOffer, partnerOffer, myLocked, partnerLocked }
            chatOpen: false,
            chatMessages: [],
            toasts: [],
            mouse: { x: 0, y: 0, down: false },
            time: 0,

            // Internal immediate-mode frame bookkeeping
            _screen: 'browser',
            _buttons: [],
            _inputs: [],
            _scrollAreas: [],
            _clipStack: [],
            _modalRect: null,
            _skillViewport: null,
            _hudRects: [],
            _frameToken: 0,
            _modalDrawnToken: -1,
            _toastsDrawnToken: -1,
            _cursor: 'default'
        };
    }

    function addToast(ui, text, color, duration) {
        if (!ui || !text) return;
        ui.toasts.push({
            text: String(text),
            color: color || '#38bdf8',
            timer: duration || 3.2,
            duration: duration || 3.2
        });
        if (ui.toasts.length > 5) {
            ui.toasts.shift();
        }
    }

    function addChatMessage(ui, msg) {
        if (!ui || !msg) return;
        ui.chatMessages.push({
            senderName: msg.senderName || (msg.system ? 'System' : 'Player'),
            senderColor: msg.senderColor || (msg.system ? '#fbbf24' : '#38bdf8'),
            text: String(msg.text || ''),
            system: Boolean(msg.system),
            timestamp: msg.timestamp || Date.now()
        });
        if (ui.chatMessages.length > 40) {
            ui.chatMessages.shift();
        }
    }

    function openModal(ui, modalName, opts) {
        if (!ui) return;
        const o = opts || {};
        ui.activeModal = modalName;
        ui.scrollY = 0;
        ui.secondaryScrollY = 0;
        ui.selectedBuildSlot = null;
        if (modalName !== 'account') {
            if (ui.activeInputId === 'username' || ui.activeInputId === 'password') {
                ui.activeInputId = null;
            }
        }
        if (modalName === 'shop') {
            ui.shopNpcId = o.npcId || ui.shopNpcId || 'bob_guard';
            const npc = GD().NPCS_BY_ID[ui.shopNpcId];
            if (o.shopTab) {
                ui.shopTab = o.shopTab;
            } else if (npc) {
                if (npc.shopType === 'weapons_craft') ui.shopTab = 'buy';
                else if (npc.shopType === 'tools_craft') ui.shopTab = 'buy';
                else if (npc.shopType === 'spells_enchant') ui.shopTab = 'spells';
                else if (npc.shopType === 'general') ui.shopTab = 'potions';
                else ui.shopTab = 'main';
            }
        } else if (modalName === 'inventory') {
            if (o.tab) ui.inventoryTab = o.tab;
        } else if (modalName === 'skills') {
            if (o.resetCam) ui.skillCam = { x: 0, y: 0 };
        } else if (modalName === 'account') {
            ui.accountStatus = null;
            ui.activeInputId = ui.inputs.username ? 'password' : 'username';
        }
    }

    function closeModal(ui) {
        if (!ui) return;
        ui.activeModal = null;
        ui.selectedBuildSlot = null;
        ui.skillDragging = false;
        if (ui.activeInputId === 'username' || ui.activeInputId === 'password') {
            ui.activeInputId = null;
        }
    }

    function updateUI(ui, dt, keys) {
        if (!ui) return;
        const step = Math.min(0.05, Math.max(0, Number(dt) || 0));
        ui.time += step;

        for (let i = ui.toasts.length - 1; i >= 0; i -= 1) {
            ui.toasts[i].timer -= step;
            if (ui.toasts[i].timer <= 0) {
                ui.toasts.splice(i, 1);
            }
        }

        // Smooth WASD panning inside Radial Skill Tree
        if (ui.activeModal === 'skills' && keys && !ui.activeInputId) {
            const panSpd = 380 * step;
            if (keys.w || keys.arrowup) ui.skillCam.y += panSpd;
            if (keys.s || keys.arrowdown) ui.skillCam.y -= panSpd;
            if (keys.a || keys.arrowleft) ui.skillCam.x += panSpd;
            if (keys.d || keys.arrowright) ui.skillCam.x -= panSpd;
            ui.skillCam.x = clamp(ui.skillCam.x, -420, 420);
            ui.skillCam.y = clamp(ui.skillCam.y, -420, 420);
        }
    }

    function getCursor(ui) {
        if (!ui) return 'default';
        if (ui.skillDragging) return 'grabbing';
        const mx = ui.mouse.x;
        const my = ui.mouse.y;
        for (let i = ui._inputs.length - 1; i >= 0; i -= 1) {
            if (isPointInRect(mx, my, ui._inputs[i])) return 'text';
        }
        for (let i = ui._buttons.length - 1; i >= 0; i -= 1) {
            const b = ui._buttons[i];
            if (!b.disabled && isPointInRect(mx, my, b)) return b.cursor || 'pointer';
        }
        if (ui.activeModal === 'skills' && ui._skillViewport && isPointInRect(mx, my, ui._skillViewport)) {
            return 'grab';
        }
        return 'default';
    }

    function isPointerOverUI(ui, x, y) {
        if (!ui) return false;
        const px = x !== undefined ? x : ui.mouse.x;
        const py = y !== undefined ? y : ui.mouse.y;
        if (ui.activeModal) return true;
        for (let i = 0; i < ui._buttons.length; i += 1) {
            if (isPointInRect(px, py, ui._buttons[i])) return true;
        }
        for (let i = 0; i < ui._inputs.length; i += 1) {
            if (isPointInRect(px, py, ui._inputs[i])) return true;
        }
        for (let i = 0; i < ui._hudRects.length; i += 1) {
            if (isPointInRect(px, py, ui._hudRects[i])) return true;
        }
        return false;
    }

    // =========================================================
    // 3. IMMEDIATE-MODE WIDGET & CLIPPING PRIMITIVES
    // =========================================================

    function beginFrame(ui, width, height, screenName) {
        ui._buttons.length = 0;
        ui._inputs.length = 0;
        ui._scrollAreas.length = 0;
        ui._clipStack.length = 0;
        ui._hudRects.length = 0;
        ui._modalRect = null;
        ui._skillViewport = null;
        ui._frameToken += 1;
        if (screenName) ui._screen = screenName;
        ui._lastW = width;
        ui._lastH = height;
    }

    function pushClip(ctx, ui, x, y, w, h) {
        const rect = { x, y, w, h };
        const prev = ui._clipStack.length > 0 ? ui._clipStack[ui._clipStack.length - 1] : null;
        const next = prev ? intersectRect(prev, rect) : rect;
        ui._clipStack.push(next || { x: 0, y: 0, w: 0, h: 0 });
        ctx.save();
        ctx.beginPath();
        ctx.rect(x, y, w, h);
        ctx.clip();
    }

    function popClip(ctx, ui) {
        if (ui._clipStack.length > 0) ui._clipStack.pop();
        ctx.restore();
    }

    function clipHitRect(ui, rect) {
        if (ui._clipStack.length === 0) return rect;
        return intersectRect(rect, ui._clipStack[ui._clipStack.length - 1]);
    }

    function registerScrollArea(ui, x, y, w, h, key, maxScroll) {
        const clampedMax = Math.max(0, maxScroll || 0);
        ui[key] = clamp(ui[key] || 0, 0, clampedMax);
        ui._scrollAreas.push({ x, y, w, h, key, maxScroll: clampedMax });
    }

    function drawRoundRect(ctx, x, y, w, h, r) {
        const rad = Math.min(r !== undefined ? r : 10, w / 2, h / 2);
        ctx.beginPath();
        ctx.moveTo(x + rad, y);
        ctx.arcTo(x + w, y, x + w, y + h, rad);
        ctx.arcTo(x + w, y + h, x, y + h, rad);
        ctx.arcTo(x, y + h, x, y, rad);
        ctx.arcTo(x, y, x + w, y, rad);
        ctx.closePath();
    }

    function drawPanel(ctx, x, y, w, h, opts) {
        const o = opts || {};
        drawRoundRect(ctx, x, y, w, h, o.radius !== undefined ? o.radius : 12);
        ctx.fillStyle = o.bg || 'rgba(15, 23, 42, 0.94)';
        ctx.fill();
        if (o.border !== 'none') {
            ctx.strokeStyle = o.border || '#26344d';
            ctx.lineWidth = o.lineWidth !== undefined ? o.lineWidth : 1.5;
            ctx.stroke();
        }
    }

    function drawBadge(ctx, x, y, text, color, bg) {
        ctx.save();
        ctx.font = '700 10px Consolas, monospace';
        const tw = ctx.measureText(text).width;
        const pw = tw + 12;
        const ph = 18;
        drawRoundRect(ctx, x, y, pw, ph, 5);
        ctx.fillStyle = bg || 'rgba(15, 23, 42, 0.85)';
        ctx.fill();
        ctx.strokeStyle = color || '#38bdf8';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = color || '#38bdf8';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, x + pw / 2, y + ph / 2 + 0.5);
        ctx.restore();
        return pw;
    }

    function drawButton(ctx, ui, x, y, w, h, label, onClick, style) {
        const s = style || {};
        const disabled = Boolean(s.disabled);
        const hitRect = clipHitRect(ui, { x, y, w, h });
        const hovered = !disabled && hitRect !== null && isPointInRect(ui.mouse.x, ui.mouse.y, hitRect);

        const bg = disabled
            ? (s.disabledBg || '#151e30')
            : hovered
                ? (s.hoverBg || '#0ea5e9')
                : (s.bg || '#1e293b');
        const border = disabled
            ? '#243147'
            : hovered
                ? (s.hoverBorder || '#38bdf8')
                : (s.border || '#334155');
        const textColor = disabled ? '#475569' : (hovered && s.hoverColor ? s.hoverColor : (s.color || '#f8fafc'));

        drawRoundRect(ctx, x, y, w, h, s.radius !== undefined ? s.radius : 8);
        ctx.fillStyle = bg;
        ctx.fill();
        ctx.strokeStyle = border;
        ctx.lineWidth = s.lineWidth !== undefined ? s.lineWidth : 1.4;
        ctx.stroke();

        if (label) {
            ctx.fillStyle = textColor;
            ctx.font = s.font || '600 13px Inter, Segoe UI, sans-serif';
            ctx.textAlign = s.align || 'center';
            ctx.textBaseline = 'middle';
            const tx = s.align === 'left' ? x + 12 : (s.align === 'right' ? x + w - 12 : x + w / 2);
            ctx.fillText(truncateText(ctx, label, w - 12), tx, y + h / 2 + 0.5);
        }

        if (hitRect && typeof onClick === 'function') {
            ui._buttons.push({
                x: hitRect.x,
                y: hitRect.y,
                w: hitRect.w,
                h: hitRect.h,
                onClick,
                disabled,
                cursor: s.cursor || 'pointer'
            });
        }
        return hovered;
    }

    function drawHitZone(ui, x, y, w, h, onClick, disabled) {
        const hitRect = clipHitRect(ui, { x, y, w, h });
        if (hitRect && typeof onClick === 'function') {
            ui._buttons.push({
                x: hitRect.x,
                y: hitRect.y,
                w: hitRect.w,
                h: hitRect.h,
                onClick,
                disabled: Boolean(disabled),
                cursor: 'pointer'
            });
        }
        return hitRect !== null && !disabled && isPointInRect(ui.mouse.x, ui.mouse.y, hitRect);
    }

    function drawTextInput(ctx, ui, id, x, y, w, h, placeholder, opts) {
        const o = opts || {};
        const focused = ui.activeInputId === id;
        const hitRect = clipHitRect(ui, { x, y, w, h });
        const hovered = hitRect !== null && isPointInRect(ui.mouse.x, ui.mouse.y, hitRect);
        const rawVal = ui.inputs[id] || '';
        const shown = o.masked ? '•'.repeat(rawVal.length) : rawVal;

        drawRoundRect(ctx, x, y, w, h, o.radius !== undefined ? o.radius : 8);
        ctx.fillStyle = o.bg || '#090f1d';
        ctx.fill();
        ctx.strokeStyle = focused ? '#38bdf8' : (hovered ? '#475569' : '#26344d');
        ctx.lineWidth = focused ? 2 : 1.4;
        ctx.stroke();

        ctx.save();
        ctx.beginPath();
        ctx.rect(x + 8, y + 2, Math.max(0, w - 16), h - 4);
        ctx.clip();

        ctx.font = o.font || '500 14px Consolas, monospace';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';

        const blink = focused && Math.floor(ui.time * 2.2) % 2 === 0;
        const text = shown
            ? (shown + (blink ? '|' : ''))
            : (focused && blink ? '|' : (placeholder || ''));
        ctx.fillStyle = shown ? '#f1f5f9' : '#64748b';
        ctx.fillText(text, x + 11, y + h / 2 + 0.5);
        ctx.restore();

        if (hitRect) {
            ui._inputs.push({
                id,
                x: hitRect.x,
                y: hitRect.y,
                w: hitRect.w,
                h: hitRect.h,
                masked: Boolean(o.masked),
                maxLen: o.maxLen || 24
            });
        }
    }

    function drawScrollbar(ctx, x, y, h, scrollY, maxScroll) {
        if (maxScroll <= 1) return;
        const trackW = 5;
        drawRoundRect(ctx, x, y, trackW, h, 3);
        ctx.fillStyle = 'rgba(30, 41, 59, 0.7)';
        ctx.fill();

        const ratio = h / (h + maxScroll);
        const thumbH = Math.max(26, h * ratio);
        const pct = clamp(scrollY / maxScroll, 0, 1);
        const thumbY = y + pct * (h - thumbH);
        drawRoundRect(ctx, x, thumbY, trackW, thumbH, 3);
        ctx.fillStyle = '#475569';
        ctx.fill();
    }

    function truncateText(ctx, text, maxW) {
        const str = String(text || '');
        if (maxW <= 12) return '';
        if (ctx.measureText(str).width <= maxW) return str;
        let lo = 0;
        let hi = str.length;
        while (lo < hi) {
            const mid = (lo + hi + 1) >> 1;
            if (ctx.measureText(str.slice(0, mid) + '…').width <= maxW) {
                lo = mid;
            } else {
                hi = mid - 1;
            }
        }
        return str.slice(0, lo) + '…';
    }

    function wrapText(ctx, text, maxW, maxLines) {
        const words = String(text || '').split(/\s+/);
        const lines = [];
        let cur = '';
        for (let i = 0; i < words.length; i += 1) {
            const w = words[i];
            const test = cur ? (cur + ' ' + w) : w;
            if (ctx.measureText(test).width <= maxW || !cur) {
                cur = test;
            } else {
                lines.push(cur);
                cur = w;
                if (maxLines && lines.length >= maxLines - 1) {
                    const rest = words.slice(i).join(' ');
                    lines.push(truncateText(ctx, rest, maxW));
                    return lines;
                }
            }
        }
        if (cur) lines.push(cur);
        return lines;
    }

    function drawBackground(ctx, width, height, ui) {
        const t = ui ? ui.time : 0;
        ctx.fillStyle = '#0b1120';
        ctx.fillRect(0, 0, width, height);

        const spacing = 48;
        const shift = (t * 12) % spacing;
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.05)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let gx = -spacing + shift; gx < width + spacing; gx += spacing) {
            ctx.moveTo(gx, 0);
            ctx.lineTo(gx, height);
        }
        for (let gy = -spacing + shift; gy < height + spacing; gy += spacing) {
            ctx.moveTo(0, gy);
            ctx.lineTo(width, gy);
        }
        ctx.stroke();

        const glow = ctx.createRadialGradient(
            width * 0.5, height * 0.25, 20,
            width * 0.5, height * 0.25, Math.max(width, height) * 0.65
        );
        glow.addColorStop(0, 'rgba(56, 189, 248, 0.09)');
        glow.addColorStop(0.55, 'rgba(99, 102, 241, 0.04)');
        glow.addColorStop(1, 'rgba(11, 17, 32, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, width, height);
    }

    // =========================================================
    // 4. PROCEDURAL CANVAS ICONOGRAPHY (SPELLS, GEAR, RUNES)
    // =========================================================

    function drawGoldCoin(ctx, cx, cy, r) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fillStyle = '#f59e0b';
        ctx.fill();
        ctx.strokeStyle = '#fde68a';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx, cy, r * 0.58, 0, Math.PI * 2);
        ctx.strokeStyle = '#92400e';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.restore();
    }

    function drawWeaponIcon(ctx, cx, cy, r, weapon) {
        const w = weapon || { kind: 'sword', color: '#8b5a2b', bladeColor: '#cbd5e1' };
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(-Math.PI / 4);
        const kind = w.kind || 'sword';

        if (kind === 'mace') {
            ctx.strokeStyle = w.color || '#78350f';
            ctx.lineWidth = Math.max(2.5, r * 0.22);
            ctx.beginPath();
            ctx.moveTo(-r * 0.72, 0);
            ctx.lineTo(r * 0.35, 0);
            ctx.stroke();
            ctx.fillStyle = w.bladeColor || '#94a3b8';
            ctx.beginPath();
            ctx.arc(r * 0.42, 0, r * 0.38, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 1;
            ctx.stroke();
        } else if (kind === 'spear') {
            ctx.strokeStyle = w.color || '#78350f';
            ctx.lineWidth = Math.max(2, r * 0.16);
            ctx.beginPath();
            ctx.moveTo(-r * 0.85, 0);
            ctx.lineTo(r * 0.35, 0);
            ctx.stroke();
            ctx.fillStyle = w.bladeColor || '#cbd5e1';
            ctx.beginPath();
            ctx.moveTo(r * 0.92, 0);
            ctx.lineTo(r * 0.22, -r * 0.28);
            ctx.lineTo(r * 0.35, 0);
            ctx.lineTo(r * 0.22, r * 0.28);
            ctx.closePath();
            ctx.fill();
        } else {
            const bw = kind === 'greatsword' ? r * 0.32 : (kind === 'katana' ? r * 0.14 : r * 0.22);
            // Handle
            ctx.strokeStyle = w.color || '#8b5a2b';
            ctx.lineWidth = Math.max(2, r * 0.18);
            ctx.beginPath();
            ctx.moveTo(-r * 0.8, 0);
            ctx.lineTo(-r * 0.3, 0);
            ctx.stroke();
            // Crossguard
            ctx.strokeStyle = '#fbbf24';
            ctx.lineWidth = Math.max(2, r * 0.15);
            ctx.beginPath();
            ctx.moveTo(-r * 0.3, -r * 0.34);
            ctx.lineTo(-r * 0.3, r * 0.34);
            ctx.stroke();
            // Blade
            ctx.fillStyle = w.bladeColor || '#e2e8f0';
            ctx.beginPath();
            ctx.moveTo(-r * 0.24, -bw * 0.5);
            ctx.lineTo(r * 0.62, -bw * 0.42);
            ctx.lineTo(r * 0.9, 0);
            ctx.lineTo(r * 0.62, bw * 0.42);
            ctx.lineTo(-r * 0.24, bw * 0.5);
            ctx.closePath();
            ctx.fill();
        }
        ctx.restore();
    }

    function drawToolIcon(ctx, cx, cy, r, tool) {
        const t = tool || { toolType: 'pickaxe', color: '#9a6b3e' };
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(-Math.PI / 4);

        // Wooden shaft
        ctx.strokeStyle = '#8b5a2b';
        ctx.lineWidth = Math.max(2, r * 0.18);
        ctx.beginPath();
        ctx.moveTo(-r * 0.78, 0);
        ctx.lineTo(r * 0.55, 0);
        ctx.stroke();

        ctx.fillStyle = t.color || '#cbd5e1';
        ctx.strokeStyle = t.color || '#cbd5e1';
        if (t.toolType === 'axe') {
            ctx.beginPath();
            ctx.moveTo(r * 0.18, -r * 0.08);
            ctx.quadraticCurveTo(r * 0.72, -r * 0.68, r * 0.68, -r * 0.02);
            ctx.lineTo(r * 0.18, r * 0.12);
            ctx.closePath();
            ctx.fill();
        } else {
            ctx.lineWidth = Math.max(3, r * 0.24);
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.arc(r * 0.12, 0, r * 0.54, -Math.PI * 0.42, Math.PI * 0.42);
            ctx.stroke();
        }
        ctx.restore();
    }

    function drawArmorIcon(ctx, cx, cy, r, armor) {
        const col = (armor && armor.color) || '#94a3b8';
        ctx.save();
        ctx.translate(cx, cy);
        ctx.fillStyle = col;
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(0, -r * 0.78);
        ctx.lineTo(r * 0.68, -r * 0.48);
        ctx.lineTo(r * 0.56, r * 0.25);
        ctx.quadraticCurveTo(0, r * 0.85, 0, r * 0.85);
        ctx.quadraticCurveTo(0, r * 0.85, -r * 0.56, r * 0.25);
        ctx.lineTo(-r * 0.68, -r * 0.48);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
    }

    function drawConsumableIcon(ctx, cx, cy, r, item) {
        const col = (item && item.color) || '#ef4444';
        ctx.save();
        ctx.translate(cx, cy);
        if (item && item.id === 'bandage') {
            drawRoundRect(ctx, -r * 0.62, -r * 0.42, r * 1.24, r * 0.84, 4);
            ctx.fillStyle = '#f1f5f9';
            ctx.fill();
            ctx.strokeStyle = '#94a3b8';
            ctx.lineWidth = 1.2;
            ctx.stroke();
            ctx.fillStyle = '#ef4444';
            ctx.fillRect(-r * 0.14, -r * 0.28, r * 0.28, r * 0.56);
            ctx.fillRect(-r * 0.28, -r * 0.14, r * 0.56, r * 0.28);
        } else {
            // Flask neck
            ctx.fillStyle = '#cbd5e1';
            ctx.fillRect(-r * 0.2, -r * 0.75, r * 0.4, r * 0.34);
            // Bulb
            ctx.beginPath();
            ctx.arc(0, r * 0.16, r * 0.56, 0, Math.PI * 2);
            ctx.fillStyle = col;
            ctx.fill();
            ctx.strokeStyle = '#e2e8f0';
            ctx.lineWidth = 1.3;
            ctx.stroke();
            // Shine
            ctx.beginPath();
            ctx.arc(-r * 0.18, 0, r * 0.14, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(255,255,255,0.45)';
            ctx.fill();
        }
        ctx.restore();
    }

    function drawMaterialIcon(ctx, cx, cy, r, mat) {
        const col = (mat && mat.color) || '#94a3b8';
        const shape = (mat && mat.iconShape) || 'ore';
        ctx.save();
        ctx.translate(cx, cy);
        ctx.fillStyle = col;
        ctx.strokeStyle = 'rgba(255,255,255,0.35)';
        ctx.lineWidth = 1.2;

        if (shape === 'log') {
            drawRoundRect(ctx, -r * 0.72, -r * 0.38, r * 1.44, r * 0.76, 4);
            ctx.fill();
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(r * 0.45, 0, r * 0.26, 0, Math.PI * 2);
            ctx.fillStyle = '#e5c29f';
            ctx.fill();
        } else if (shape === 'ingot') {
            ctx.beginPath();
            ctx.moveTo(-r * 0.75, r * 0.35);
            ctx.lineTo(-r * 0.45, -r * 0.38);
            ctx.lineTo(r * 0.45, -r * 0.38);
            ctx.lineTo(r * 0.75, r * 0.35);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
        } else if (shape === 'crystal' || shape === 'shard') {
            ctx.beginPath();
            ctx.moveTo(0, -r * 0.82);
            ctx.lineTo(r * 0.52, -r * 0.1);
            ctx.lineTo(0, r * 0.82);
            ctx.lineTo(-r * 0.52, -r * 0.1);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
        } else if (shape === 'crown') {
            ctx.beginPath();
            ctx.moveTo(-r * 0.68, r * 0.42);
            ctx.lineTo(-r * 0.68, -r * 0.35);
            ctx.lineTo(-r * 0.25, 0);
            ctx.lineTo(0, -r * 0.62);
            ctx.lineTo(r * 0.25, 0);
            ctx.lineTo(r * 0.68, -r * 0.35);
            ctx.lineTo(r * 0.68, r * 0.42);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
        } else if (shape === 'heart') {
            ctx.beginPath();
            ctx.moveTo(0, r * 0.68);
            ctx.bezierCurveTo(-r * 0.9, r * 0.1, -r * 0.75, -r * 0.75, 0, -r * 0.25);
            ctx.bezierCurveTo(r * 0.75, -r * 0.75, r * 0.9, r * 0.1, 0, r * 0.68);
            ctx.fill();
            ctx.stroke();
        } else {
            // Gem / Ore / Orb / Blob
            ctx.beginPath();
            for (let i = 0; i < 6; i += 1) {
                const a = (Math.PI * 2 * i) / 6 - Math.PI / 6;
                const rad = i % 2 === 0 ? r * 0.72 : r * 0.56;
                if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
                else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
            }
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
        }
        ctx.restore();
    }

    function drawRuneIcon(ctx, cx, cy, r, rune, time) {
        const col = (rune && rune.color) || '#38bdf8';
        const sym = (rune && rune.symbol) || '✦';
        const pulse = 0.88 + 0.12 * Math.sin((time || 0) * 3.5);
        ctx.save();
        ctx.translate(cx, cy);
        ctx.beginPath();
        for (let i = 0; i < 6; i += 1) {
            const a = (Math.PI / 3) * i - Math.PI / 2;
            const px = Math.cos(a) * r;
            const py = Math.sin(a) * r;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fillStyle = '#0f172a';
        ctx.fill();
        ctx.strokeStyle = col;
        ctx.lineWidth = 1.8;
        ctx.globalAlpha = pulse;
        ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.fillStyle = col;
        ctx.font = `700 ${Math.max(11, Math.round(r * 1.05))}px Inter, Segoe UI, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(sym, 0, 1);
        ctx.restore();
    }

    function drawSpellSigil(ctx, cx, cy, r, spell, time) {
        if (!spell) return;
        const t = time || 0;
        const c1 = spell.color || '#38bdf8';
        const c2 = spell.secondaryColor || '#e0f2fe';
        const id = spell.id || '';

        ctx.save();
        ctx.translate(cx, cy);

        // Subtle outer halo
        const grad = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r);
        grad.addColorStop(0, c1 + '55');
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();

        if (id === 'hollow_purple') {
            ctx.strokeStyle = '#ef4444';
            ctx.lineWidth = Math.max(1.5, r * 0.08);
            ctx.beginPath();
            ctx.arc(-r * 0.24 * Math.cos(t * 2), -r * 0.1 * Math.sin(t * 2), r * 0.46, 0, Math.PI * 2);
            ctx.stroke();
            ctx.strokeStyle = '#3b82f6';
            ctx.beginPath();
            ctx.arc(r * 0.24 * Math.cos(t * 2), r * 0.1 * Math.sin(t * 2), r * 0.46, 0, Math.PI * 2);
            ctx.stroke();
            ctx.fillStyle = c1;
            ctx.beginPath();
            ctx.arc(0, 0, r * 0.48, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = c2;
            ctx.beginPath();
            ctx.arc(0, 0, r * 0.22, 0, Math.PI * 2);
            ctx.fill();
        } else if (id === 'blue_vortex') {
            ctx.rotate(t * 2.2);
            ctx.strokeStyle = c1;
            ctx.lineWidth = Math.max(1.8, r * 0.1);
            for (let arm = 0; arm < 3; arm += 1) {
                ctx.beginPath();
                const base = (Math.PI * 2 * arm) / 3;
                ctx.arc(0, 0, r * 0.65, base, base + 1.3);
                ctx.stroke();
            }
            ctx.fillStyle = c2;
            ctx.beginPath();
            ctx.arc(0, 0, r * 0.25, 0, Math.PI * 2);
            ctx.fill();
        } else if (id === 'red_orb') {
            ctx.strokeStyle = c2;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
            ctx.stroke();
            ctx.fillStyle = c1;
            ctx.beginPath();
            ctx.arc(0, 0, r * 0.48, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#fff';
            ctx.beginPath();
            ctx.arc(0, 0, r * 0.18, 0, Math.PI * 2);
            ctx.fill();
        } else if (id === 'heal') {
            ctx.strokeStyle = c1;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
            ctx.stroke();
            ctx.fillStyle = c2;
            const arm = r * 0.48;
            const th = r * 0.2;
            ctx.fillRect(-th, -arm, th * 2, arm * 2);
            ctx.fillRect(-arm, -th, arm * 2, th * 2);
        } else if (id === 'frost_nova') {
            ctx.rotate(t * 0.4);
            ctx.strokeStyle = c2;
            ctx.lineWidth = Math.max(1.5, r * 0.09);
            for (let i = 0; i < 6; i += 1) {
                const a = (Math.PI / 3) * i;
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.lineTo(Math.cos(a) * r * 0.75, Math.sin(a) * r * 0.75);
                ctx.stroke();
            }
            ctx.fillStyle = c1;
            ctx.beginPath();
            ctx.arc(0, 0, r * 0.24, 0, Math.PI * 2);
            ctx.fill();
        } else if (id === 'fireball') {
            ctx.rotate(t * 0.8);
            ctx.strokeStyle = c1;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            for (let i = 0; i < 3; i += 1) {
                const a = (Math.PI * 2 * i) / 3 - Math.PI / 2;
                if (i === 0) ctx.moveTo(Math.cos(a) * r * 0.76, Math.sin(a) * r * 0.76);
                else ctx.lineTo(Math.cos(a) * r * 0.76, Math.sin(a) * r * 0.76);
            }
            ctx.closePath();
            ctx.stroke();
            ctx.fillStyle = c1;
            ctx.beginPath();
            ctx.arc(0, 0, r * 0.44, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = c2;
            ctx.beginPath();
            ctx.arc(0, 0, r * 0.22, 0, Math.PI * 2);
            ctx.fill();
        } else if (id === 'mana_burst') {
            ctx.strokeStyle = c2;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            for (let i = 0; i < 12; i += 1) {
                const a = (Math.PI * 2 * i) / 12 + t * 0.5;
                const rad = i % 2 === 0 ? r * 0.78 : r * 0.34;
                if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
                else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
            }
            ctx.closePath();
            ctx.fillStyle = c1 + 'aa';
            ctx.fill();
            ctx.stroke();
        } else if (id.indexOf('minigun') === 0) {
            const tier = id.endsWith('3') ? 3 : (id.endsWith('2') ? 2 : 1);
            ctx.rotate(t * 3);
            for (let i = 0; i < 4 + tier * 2; i += 1) {
                const a = (Math.PI * 2 * i) / (4 + tier * 2);
                ctx.fillStyle = i % 2 === 0 ? c1 : c2;
                ctx.beginPath();
                ctx.arc(Math.cos(a) * r * 0.56, Math.sin(a) * r * 0.56, r * 0.15, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.fillStyle = c2;
            ctx.beginPath();
            ctx.arc(0, 0, r * 0.24, 0, Math.PI * 2);
            ctx.fill();
        } else if (spell.category === 'summon') {
            ctx.strokeStyle = c1;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            for (let i = 0; i < 5; i += 1) {
                const a = (Math.PI * 2 * i) / 5 - Math.PI / 2 + t * 0.35;
                if (i === 0) ctx.moveTo(Math.cos(a) * r * 0.72, Math.sin(a) * r * 0.72);
                else ctx.lineTo(Math.cos(a) * r * 0.72, Math.sin(a) * r * 0.72);
            }
            ctx.closePath();
            ctx.stroke();
            ctx.fillStyle = c2;
            ctx.beginPath();
            ctx.arc(0, 0, r * 0.32, 0, Math.PI * 2);
            ctx.fill();
        } else if (id === 'mana_bullet') {
            ctx.rotate(-Math.PI / 4);
            ctx.fillStyle = c1;
            ctx.beginPath();
            ctx.moveTo(r * 0.78, 0);
            ctx.lineTo(-r * 0.45, -r * 0.35);
            ctx.lineTo(-r * 0.18, 0);
            ctx.lineTo(-r * 0.45, r * 0.35);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = c2;
            ctx.lineWidth = 1.2;
            ctx.stroke();
        } else {
            // Default arcane diamond star (e.g. mana_pellet)
            ctx.rotate(t * 0.6);
            ctx.fillStyle = c1;
            ctx.beginPath();
            for (let i = 0; i < 8; i += 1) {
                const a = (Math.PI * i) / 4;
                const rad = i % 2 === 0 ? r * 0.72 : r * 0.28;
                if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
                else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
            }
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = c2;
            ctx.beginPath();
            ctx.arc(0, 0, r * 0.22, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.restore();
    }

    function drawItemPreviewIcon(ctx, cx, cy, r, type, def, time) {
        if (!def) return;
        if (type === 'weapon') drawWeaponIcon(ctx, cx, cy, r, def);
        else if (type === 'tool') drawToolIcon(ctx, cx, cy, r, def);
        else if (type === 'armor') drawArmorIcon(ctx, cx, cy, r, def);
        else if (type === 'spell') drawSpellSigil(ctx, cx, cy, r, def, time);
        else if (type === 'rune') drawRuneIcon(ctx, cx, cy, r, def, time);
        else if (type === 'consumable') drawConsumableIcon(ctx, cx, cy, r, def);
        else if (type === 'material') drawMaterialIcon(ctx, cx, cy, r, def);
        else {
            ctx.save();
            ctx.fillStyle = def.color || '#a855f7';
            ctx.beginPath();
            ctx.arc(cx, cy, r * 0.62, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#f8fafc';
            ctx.lineWidth = 1.4;
            ctx.stroke();
            ctx.restore();
        }
    }

    // =========================================================
    // 5. INPUT ENGINE (POINTER, WHEEL, KEYBOARD)
    // =========================================================

    function submitInput(ui, inputId, actions) {
        const act = actions || {};
        const send = typeof act.sendPacket === 'function' ? act.sendPacket : null;
        if (inputId === 'name') {
            const clean = (ui.inputs.name || '').trim().slice(0, 20);
            if (!clean) return;
            if (send) send({ type: 'set_name', name: clean });
            addToast(ui, `Name set to "${clean}"`, '#34d399', 2.2);
            ui.activeInputId = null;
        } else if (inputId === 'joinCode') {
            const code = (ui.inputs.joinCode || '').trim().toUpperCase();
            if (!code) {
                addToast(ui, 'Enter a 4-character lobby code first.', '#fbbf24', 2.6);
                return;
            }
            if (send) send({ type: 'join_lobby', lobbyId: code });
            ui.inputs.joinCode = '';
            ui.activeInputId = null;
        } else if (inputId === 'username') {
            ui.activeInputId = 'password';
        } else if (inputId === 'password') {
            triggerAccountAuth(ui, 'login', act);
        } else if (inputId === 'chat') {
            const text = (ui.inputs.chat || '').trim().slice(0, 240);
            if (text && send) {
                send({ type: 'chat', text });
            }
            ui.inputs.chat = '';
            ui.chatOpen = false;
            ui.activeInputId = null;
        }
    }

    function triggerAccountAuth(ui, mode, actions) {
        const act = actions || {};
        const username = (ui.inputs.username || '').trim();
        const password = ui.inputs.password || '';
        if (username.length < 3) {
            ui.accountStatus = 'Username must be at least 3 characters.';
            ui.accountStatusColor = '#f87171';
            return;
        }
        if (password.length < 4) {
            ui.accountStatus = 'Password must be at least 4 characters.';
            ui.accountStatusColor = '#f87171';
            return;
        }
        const packetType = mode === 'register' ? 'account_register' : 'account_login';
        ui.accountStatus = mode === 'register' ? 'Creating cloud account...' : 'Logging in...';
        ui.accountStatusColor = '#38bdf8';
        if (typeof act.sendPacket === 'function') {
            act.sendPacket({ type: packetType, username, password });
        }
        if (typeof act.playClickSound === 'function') act.playClickSound();
    }

    function handlePointerMove(ui, x, y) {
        if (!ui) return false;
        ui.mouse.x = x;
        ui.mouse.y = y;

        if (ui.activeModal === 'skills' && ui.skillDragging) {
            const dx = x - ui.skillDragLast.x;
            const dy = y - ui.skillDragLast.y;
            if (Math.abs(dx) > 2 || Math.abs(dy) > 2) {
                ui.skillDragMoved = true;
            }
            ui.skillCam.x = clamp(ui.skillCam.x + dx, -420, 420);
            ui.skillCam.y = clamp(ui.skillCam.y + dy, -420, 420);
            ui.skillDragLast.x = x;
            ui.skillDragLast.y = y;
            return true;
        }

        return isPointerOverUI(ui, x, y);
    }

    function handlePointerUp(ui) {
        if (!ui) return;
        ui.mouse.down = false;
        ui.skillDragging = false;
    }

    function handlePointerDown(ui, x, y, actions) {
        if (!ui) return false;
        const act = actions || {};
        ui.mouse.x = x;
        ui.mouse.y = y;
        ui.mouse.down = true;

        // 1. Check canvas text inputs (top-most first)
        let clickedInput = null;
        for (let i = ui._inputs.length - 1; i >= 0; i -= 1) {
            if (isPointInRect(x, y, ui._inputs[i])) {
                clickedInput = ui._inputs[i].id;
                break;
            }
        }
        if (clickedInput) {
            ui.activeInputId = clickedInput;
            return true;
        }
        ui.activeInputId = null;

        // 2. Check canvas buttons (top-most first)
        for (let i = ui._buttons.length - 1; i >= 0; i -= 1) {
            const btn = ui._buttons[i];
            if (isPointInRect(x, y, btn)) {
                if (!btn.disabled && typeof btn.onClick === 'function') {
                    btn.onClick(act);
                }
                return true;
            }
        }

        // 3. Skill tree drag-panning
        if (ui.activeModal === 'skills' && ui._skillViewport && isPointInRect(x, y, ui._skillViewport)) {
            ui.skillDragging = true;
            ui.skillDragMoved = false;
            ui.skillDragLast.x = x;
            ui.skillDragLast.y = y;
            return true;
        }

        // 4. Modal backdrop click closes non-critical modals (not active trade)
        if (ui.activeModal) {
            if (ui._modalRect && !isPointInRect(x, y, ui._modalRect)) {
                if (ui.activeModal !== 'trade' || !ui.activeTrade) {
                    closeModal(ui);
                    if (typeof act.closeModal === 'function') act.closeModal();
                }
            }
            return true;
        }

        // 5. Consume click if over a HUD panel background
        for (let i = 0; i < ui._hudRects.length; i += 1) {
            if (isPointInRect(x, y, ui._hudRects[i])) return true;
        }

        return false;
    }

    function handleWheel(ui, deltaY) {
        if (!ui || !ui._scrollAreas.length) return false;
        const mx = ui.mouse.x;
        const my = ui.mouse.y;
        const step = deltaY * 0.75;

        for (let i = ui._scrollAreas.length - 1; i >= 0; i -= 1) {
            const area = ui._scrollAreas[i];
            if (isPointInRect(mx, my, area)) {
                if (area.maxScroll > 0) {
                    ui[area.key] = clamp((ui[area.key] || 0) + step, 0, area.maxScroll);
                }
                return true;
            }
        }
        if (ui.activeModal) {
            const first = ui._scrollAreas[0];
            if (first && first.maxScroll > 0) {
                ui[first.key] = clamp((ui[first.key] || 0) + step, 0, first.maxScroll);
            }
            return true;
        }
        return false;
    }

    function handleKeyDown(ui, e, actions) {
        if (!ui || !e) return false;
        const act = actions || {};
        const key = e.key || '';
        const lower = key.toLowerCase();

        // 1. Typing inside an active text input always consumes the key
        if (ui.activeInputId) {
            const id = ui.activeInputId;
            if (key === 'Escape') {
                e.preventDefault();
                ui.activeInputId = null;
                if (id === 'chat') ui.chatOpen = false;
                return true;
            }
            if (key === 'Tab' && ui.activeModal === 'account') {
                e.preventDefault();
                ui.activeInputId = id === 'username' ? 'password' : 'username';
                return true;
            }
            if (key === 'Backspace') {
                e.preventDefault();
                ui.inputs[id] = (ui.inputs[id] || '').slice(0, -1);
                return true;
            }
            if (key === 'Enter') {
                e.preventDefault();
                submitInput(ui, id, act);
                return true;
            }
            if (key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
                e.preventDefault();
                const maxLen = id === 'joinCode' ? 4 : (id === 'chat' ? 180 : (id === 'password' ? 32 : 20));
                const cur = ui.inputs[id] || '';
                if (cur.length < maxLen) {
                    ui.inputs[id] = cur + (id === 'joinCode' ? key.toUpperCase() : key);
                }
            }
            return true;
        }

        // 2. Escape closes open modals or chat
        if (key === 'Escape') {
            if (ui.chatOpen) {
                ui.chatOpen = false;
                return true;
            }
            if (ui.activeModal) {
                if (ui.activeModal === 'trade' && ui.activeTrade && typeof act.sendPacket === 'function') {
                    act.sendPacket({ type: 'trade_cancel', tradeId: ui.activeTrade.tradeId });
                }
                closeModal(ui);
                if (typeof act.closeModal === 'function') act.closeModal();
                return true;
            }
            return false;
        }

        // 3. In-game UI hotkeys
        if (ui._screen === 'game') {
            if (key === 'Enter' && !ui.activeModal) {
                e.preventDefault();
                ui.chatOpen = true;
                ui.activeInputId = 'chat';
                return true;
            }

            if (lower === 'u') {
                if (ui.activeModal === 'skills') {
                    closeModal(ui);
                    if (typeof act.closeModal === 'function') act.closeModal();
                } else {
                    openModal(ui, 'skills');
                }
                return true;
            }
            if (lower === 'k') {
                if (ui.activeModal === 'spellbook') {
                    closeModal(ui);
                    if (typeof act.closeModal === 'function') act.closeModal();
                } else {
                    openModal(ui, 'spellbook');
                }
                return true;
            }
            if (lower === 'i') {
                if (ui.activeModal === 'inventory') {
                    closeModal(ui);
                    if (typeof act.closeModal === 'function') act.closeModal();
                } else {
                    openModal(ui, 'inventory');
                }
                return true;
            }
            if (lower === 'v') {
                if (ui.activeModal === 'trade') {
                    if (ui.activeTrade && typeof act.sendPacket === 'function') {
                        act.sendPacket({ type: 'trade_cancel', tradeId: ui.activeTrade.tradeId });
                    }
                    closeModal(ui);
                    if (typeof act.closeModal === 'function') act.closeModal();
                } else {
                    openModal(ui, 'trade');
                }
                return true;
            }

            // Skill tree camera shortcuts when open
            if (ui.activeModal === 'skills') {
                const nudge = 32;
                if (lower === 'w' || key === 'ArrowUp') { ui.skillCam.y = clamp(ui.skillCam.y + nudge, -420, 420); return true; }
                if (lower === 's' || key === 'ArrowDown') { ui.skillCam.y = clamp(ui.skillCam.y - nudge, -420, 420); return true; }
                if (lower === 'a' || key === 'ArrowLeft') { ui.skillCam.x = clamp(ui.skillCam.x + nudge, -420, 420); return true; }
                if (lower === 'd' || key === 'ArrowRight') { ui.skillCam.x = clamp(ui.skillCam.x - nudge, -420, 420); return true; }
                if (lower === 'r' || key === ' ') { ui.skillCam.x = 0; ui.skillCam.y = 0; return true; }
            }

            // While any modal is open, consume gameplay combat keys so they don't fire behind the modal
            if (ui.activeModal) {
                return true;
            }
        } else if (ui.activeModal) {
            return true;
        }

        return false;
    }

    // =========================================================
    // 6. LOBBY BROWSER, LOBBY ROOM & ACCOUNT MODAL
    // =========================================================

    function drawTopStatusBar(ctx, width, ui, state) {
        const barW = Math.min(880, width - 36);
        const barX = Math.round((width - barW) / 2);
        const barY = 20;
        const connected = Boolean(state && state.connected);
        const onlineCount = state ? (state.onlineCount !== undefined ? state.onlineCount : (state.clients ? state.clients.length : 0)) : 0;
        const ping = state && state.ping ? state.ping : '--';
        const account = state && state.account;
        const isCloud = Boolean(account && account.loggedIn && account.username);

        drawPanel(ctx, barX, barY, barW, 50, { bg: 'rgba(17, 24, 39, 0.92)', radius: 12 });

        // Connection indicator dot
        ctx.beginPath();
        ctx.arc(barX + 22, barY + 25, 5, 0, Math.PI * 2);
        ctx.fillStyle = connected ? '#34d399' : '#f87171';
        ctx.fill();

        ctx.fillStyle = '#f8fafc';
        ctx.font = '700 15px Inter, Segoe UI, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText('ADVENTURE GAME • MULTIPLAYER', barX + 36, barY + 25);

        // Right side: Online/Ping + Account / Save button + Mode badge
        const statusText = connected
            ? `${onlineCount} Online • ${ping} ms`
            : 'Connecting...';
        ctx.fillStyle = connected ? '#94a3b8' : '#fbbf24';
        ctx.font = '600 12px Consolas, monospace';
        ctx.textAlign = 'right';
        ctx.fillText(statusText, barX + barW - 16, barY + 25);

        const statusW = ctx.measureText(statusText).width + 26;
        const accBtnW = isCloud ? 156 : 134;
        const accBtnX = barX + barW - statusW - accBtnW - 6;

        drawButton(ctx, ui, accBtnX, barY + 10, accBtnW, 30,
            isCloud ? `★ ${truncateText(ctx, account.username, 96)}` : 'Account / Save',
            () => { openModal(ui, 'account'); },
            {
                bg: isCloud ? 'rgba(16, 185, 129, 0.16)' : '#162033',
                hoverBg: isCloud ? 'rgba(16, 185, 129, 0.30)' : '#1e3a5f',
                border: isCloud ? '#34d399' : '#38bdf8',
                color: isCloud ? '#6ee7b7' : '#e0f2fe',
                font: '600 12px Inter, Segoe UI, sans-serif',
                radius: 8
            }
        );

        // Save mode pill left of Account button (if room allows)
        if (barW >= 690) {
            const modeLabel = isCloud ? 'Cloud Account' : 'Guest • LocalStorage';
            ctx.font = '600 11px Consolas, monospace';
            const mw = ctx.measureText(modeLabel).width + 18;
            const mx = accBtnX - mw - 10;
            drawRoundRect(ctx, mx, barY + 13, mw, 24, 999);
            ctx.fillStyle = isCloud ? 'rgba(52, 211, 153, 0.10)' : 'rgba(251, 191, 36, 0.10)';
            ctx.fill();
            ctx.strokeStyle = isCloud ? 'rgba(52, 211, 153, 0.35)' : 'rgba(251, 191, 36, 0.35)';
            ctx.lineWidth = 1;
            ctx.stroke();
            ctx.fillStyle = isCloud ? '#6ee7b7' : '#fcd34d';
            ctx.textAlign = 'center';
            ctx.fillText(modeLabel, mx + mw / 2, barY + 25.5);
        }
    }

    function drawLobbyBrowser(ctx, width, height, ui, state) {
        beginFrame(ui, width, height, 'browser');
        if (!state || !state.skipBackground) {
            drawBackground(ctx, width, height, ui);
        }

        drawTopStatusBar(ctx, width, ui, state);

        const connected = Boolean(state && state.connected);
        const lobbies = (state && Array.isArray(state.lobbies)) ? state.lobbies : [];
        const panelW = Math.min(880, width - 36);
        const panelX = Math.round((width - panelW) / 2);
        let y = 84;

        // --- Profile & Quick Actions Bar ---
        drawPanel(ctx, panelX, y, panelW, 74, { bg: 'rgba(17, 24, 39, 0.90)', radius: 12 });

        ctx.fillStyle = '#94a3b8';
        ctx.font = '600 11px Inter, Segoe UI, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText('YOUR NAME', panelX + 16, y + 10);

        const nameW = Math.min(200, Math.max(120, panelW * 0.24));
        drawTextInput(ctx, ui, 'name', panelX + 16, y + 27, nameW, 34, 'Enter name...', { maxLen: 20 });
        drawButton(ctx, ui, panelX + 16 + nameW + 8, y + 27, 64, 34, 'Save', (act) => {
            submitInput(ui, 'name', act);
        }, {
            bg: '#162033',
            hoverBg: '#1e3a5f',
            font: '600 13px Inter, Segoe UI, sans-serif'
        });

        const createW = 148;
        const joinBtnW = 68;
        const codeW = 90;
        const rightEnd = panelX + panelW - 16;

        drawButton(ctx, ui, rightEnd - createW, y + 27, createW, 34, '+ Create Lobby', (act) => {
            if (typeof act.sendPacket === 'function') act.sendPacket({ type: 'create_lobby' });
        }, {
            bg: '#22c55e',
            hoverBg: '#4ade80',
            border: '#22c55e',
            hoverBorder: '#86efac',
            color: '#052e16',
            disabled: !connected
        });

        const joinBtnX = rightEnd - createW - 14 - joinBtnW;
        const codeInputX = joinBtnX - 8 - codeW;

        ctx.fillStyle = '#94a3b8';
        ctx.font = '600 11px Inter, Segoe UI, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText('ROOM CODE', codeInputX, y + 10);

        drawTextInput(ctx, ui, 'joinCode', codeInputX, y + 27, codeW, 34, 'CODE', { maxLen: 4 });
        drawButton(ctx, ui, joinBtnX, y + 27, joinBtnW, 34, 'Join', (act) => {
            submitInput(ui, 'joinCode', act);
        }, {
            bg: '#0ea5e9',
            hoverBg: '#38bdf8',
            border: '#0ea5e9',
            color: '#06121e',
            disabled: !connected
        });

        // --- Open Lobbies Panel ---
        y += 90;
        const listH = Math.max(220, height - y - 48);
        drawPanel(ctx, panelX, y, panelW, listH, { bg: 'rgba(17, 24, 39, 0.90)', radius: 14 });

        ctx.fillStyle = '#f8fafc';
        ctx.font = '700 15px Inter, Segoe UI, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(`Open Lobbies (${lobbies.length})`, panelX + 20, y + 28);

        drawButton(ctx, ui, panelX + panelW - 102, y + 13, 84, 30, 'Refresh', (act) => {
            if (typeof act.sendPacket === 'function') act.sendPacket({ type: 'get_lobbies' });
        }, {
            bg: '#162033',
            hoverBg: '#1e3a5f',
            font: '600 12px Inter, Segoe UI, sans-serif'
        });

        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(panelX + 16, y + 52);
        ctx.lineTo(panelX + panelW - 16, y + 52);
        ctx.stroke();

        if (lobbies.length === 0) {
            ctx.fillStyle = '#64748b';
            ctx.font = '500 15px Inter, Segoe UI, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('No open lobbies yet. Click "+ Create Lobby" to host a realm!', panelX + panelW / 2, y + listH / 2 + 12);
        } else {
            const viewX = panelX + 14;
            const viewY = y + 60;
            const viewW = panelW - 28;
            const viewH = listH - 72;
            const rowH = 60;
            const gap = 10;
            const totalH = lobbies.length * (rowH + gap);
            const maxScroll = Math.max(0, totalH - viewH);
            registerScrollArea(ui, viewX, viewY, viewW, viewH, 'scrollY', maxScroll);

            pushClip(ctx, ui, viewX, viewY, viewW, viewH);
            for (let i = 0; i < lobbies.length; i += 1) {
                const lobby = lobbies[i];
                const ry = viewY + i * (rowH + gap) - ui.scrollY;
                if (ry + rowH < viewY - 8 || ry > viewY + viewH + 8) continue;

                const rx = viewX + 4;
                const rw = viewW - (maxScroll > 0 ? 18 : 8);
                const inGame = lobby.status === 'in_game';
                const isFull = (lobby.playerCount || 0) >= (lobby.maxPlayers || 8);
                const canJoin = connected && !isFull;

                drawPanel(ctx, rx, ry, rw, rowH, { bg: '#111c30', border: inGame ? '#3b4f6e' : '#26344d', radius: 10 });

                // Code badge
                drawRoundRect(ctx, rx + 12, ry + 14, 68, 32, 7);
                ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
                ctx.fill();
                ctx.strokeStyle = 'rgba(56, 189, 248, 0.4)';
                ctx.lineWidth = 1.2;
                ctx.stroke();

                ctx.fillStyle = '#38bdf8';
                ctx.font = '700 14px Consolas, monospace';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(lobby.id || '----', rx + 46, ry + 30);

                // Lobby name
                ctx.fillStyle = '#f8fafc';
                ctx.font = '600 15px Inter, Segoe UI, sans-serif';
                ctx.textAlign = 'left';
                ctx.fillText(truncateText(ctx, lobby.name || 'Adventure Lobby', rw - 220), rx + 94, ry + 22);

                // Status & player count (allows joining in-progress games!)
                const statusLabel = inGame ? 'IN PROGRESS (DROP-IN)' : 'WAITING IN LOBBY';
                ctx.fillStyle = inGame ? '#fbbf24' : '#34d399';
                ctx.font = '600 12px Consolas, monospace';
                ctx.fillText(`${statusLabel}  •  ${lobby.playerCount || 0} / ${lobby.maxPlayers || 8} Players`, rx + 94, ry + 42);

                const btnLabel = isFull ? 'Full' : (inGame ? 'Join Game' : 'Join');
                drawButton(ctx, ui, rx + rw - 110, ry + 13, 96, 34, btnLabel, (act) => {
                    if (typeof act.sendPacket === 'function') {
                        act.sendPacket({ type: 'join_lobby', lobbyId: lobby.id });
                    }
                }, {
                    bg: inGame ? '#f59e0b' : '#38bdf8',
                    hoverBg: inGame ? '#fbbf24' : '#7dd3fc',
                    border: inGame ? '#f59e0b' : '#38bdf8',
                    color: '#06121e',
                    disabled: !canJoin
                });
            }
            popClip(ctx, ui);
            drawScrollbar(ctx, viewX + viewW - 8, viewY, viewH, ui.scrollY, maxScroll);
        }

        if (ui.activeModal === 'account') {
            drawModal(ctx, width, height, ui, state);
        }
        drawToasts(ctx, width, height, ui);
    }

    function drawLobbyRoom(ctx, width, height, ui, state) {
        beginFrame(ui, width, height, 'lobby');
        if (!state || !state.skipBackground) {
            drawBackground(ctx, width, height, ui);
        }

        drawTopStatusBar(ctx, width, ui, state);
        const lobby = state && state.currentLobby;
        if (!lobby) {
            drawToasts(ctx, width, height, ui);
            return;
        }

        const clientId = state.clientId;
        const panelW = Math.min(880, width - 36);
        const panelX = Math.round((width - panelW) / 2);
        const panelY = 84;
        const panelH = Math.max(330, height - panelY - 48);

        drawPanel(ctx, panelX, panelY, panelW, panelH, { bg: 'rgba(17, 24, 39, 0.92)', radius: 14 });

        // Header
        ctx.fillStyle = '#f8fafc';
        ctx.font = '700 20px Inter, Segoe UI, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(truncateText(ctx, lobby.name || 'Adventure Room', panelW - 290), panelX + 24, panelY + 36);

        const codeBoxX = panelX + panelW - 246;
        drawRoundRect(ctx, codeBoxX, panelY + 18, 124, 36, 9);
        ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
        ctx.lineWidth = 1.3;
        ctx.stroke();

        ctx.fillStyle = '#38bdf8';
        ctx.font = '700 14px Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`CODE: ${lobby.id}`, codeBoxX + 62, panelY + 36);

        drawButton(ctx, ui, panelX + panelW - 110, panelY + 18, 88, 36, '← Leave', (act) => {
            if (typeof act.sendPacket === 'function') act.sendPacket({ type: 'leave_lobby' });
        }, {
            bg: '#1e293b',
            hoverBg: '#7f1d1d',
            hoverBorder: '#ef4444',
            font: '600 13px Inter, Segoe UI, sans-serif'
        });

        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(panelX + 20, panelY + 70);
        ctx.lineTo(panelX + panelW - 20, panelY + 70);
        ctx.stroke();

        // Player Cards Grid
        const cols = panelW >= 620 ? 2 : 1;
        const gap = 14;
        const gridX = panelX + 24;
        const gridY = panelY + 88;
        const cardW = (panelW - 48 - gap * (cols - 1)) / cols;
        const cardH = 66;
        const members = Array.isArray(lobby.members) ? lobby.members : [];
        const slots = Math.min(Math.max(lobby.maxPlayers || 8, members.length), 8);

        for (let i = 0; i < slots; i += 1) {
            const col = i % cols;
            const row = Math.floor(i / cols);
            const cx = gridX + col * (cardW + gap);
            const cy = gridY + row * (cardH + gap);
            if (cy + cardH > panelY + panelH - 76) continue;
            const member = members[i];

            if (member) {
                const isSelf = member.id === clientId;
                drawPanel(ctx, cx, cy, cardW, cardH, {
                    bg: isSelf ? '#16253d' : '#111c30',
                    border: member.ready ? '#22c55e' : (isSelf ? '#38bdf8' : '#26344d'),
                    lineWidth: member.ready || isSelf ? 1.8 : 1.2,
                    radius: 11
                });

                ctx.beginPath();
                ctx.arc(cx + 32, cy + cardH / 2, 18, 0, Math.PI * 2);
                ctx.fillStyle = member.color || '#38bdf8';
                ctx.fill();

                ctx.fillStyle = '#07101f';
                ctx.font = '700 15px Inter, Segoe UI, sans-serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText((member.name || '?')[0].toUpperCase(), cx + 32, cy + cardH / 2 + 1);

                ctx.fillStyle = '#f8fafc';
                ctx.font = '600 15px Inter, Segoe UI, sans-serif';
                ctx.textAlign = 'left';
                const tag = `${member.name || 'Player'}${isSelf ? ' (you)' : ''}`;
                ctx.fillText(truncateText(ctx, tag, cardW - 175), cx + 62, cy + 24);

                ctx.fillStyle = member.isHost ? '#fbbf24' : '#94a3b8';
                ctx.font = '600 12px Consolas, monospace';
                const roleStr = member.isHost ? '★ HOST' : 'PLAYER';
                const pingStr = member.ping > 0 ? `${member.ping} ms` : '-- ms';
                ctx.fillText(`${roleStr}  •  ${pingStr}`, cx + 62, cy + 44);

                const pillW = 86;
                const pillX = cx + cardW - pillW - 14;
                const pillY = cy + (cardH - 26) / 2;
                drawRoundRect(ctx, pillX, pillY, pillW, 26, 999);
                ctx.fillStyle = member.ready ? 'rgba(34, 197, 94, 0.18)' : 'rgba(148, 163, 184, 0.1)';
                ctx.fill();
                ctx.strokeStyle = member.ready ? '#22c55e' : '#334155';
                ctx.lineWidth = 1;
                ctx.stroke();

                ctx.fillStyle = member.ready ? '#4ade80' : '#94a3b8';
                ctx.font = '700 11px Consolas, monospace';
                ctx.textAlign = 'center';
                ctx.fillText(member.ready ? 'READY ✓' : 'WAITING', pillX + pillW / 2, pillY + 13.5);
            } else {
                drawRoundRect(ctx, cx, cy, cardW, cardH, 11);
                ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
                ctx.fill();
                ctx.save();
                ctx.setLineDash([6, 6]);
                ctx.strokeStyle = 'rgba(71, 85, 105, 0.5)';
                ctx.lineWidth = 1.2;
                ctx.stroke();
                ctx.restore();

                ctx.fillStyle = '#475569';
                ctx.font = '500 13px Inter, Segoe UI, sans-serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText('Open Slot', cx + cardW / 2, cy + cardH / 2);
            }
        }

        // Footer
        const footerY = panelY + panelH - 64;
        const me = members.find((m) => m.id === clientId);
        const amHost = lobby.hostId === clientId;
        const readyCount = members.filter((m) => m.ready).length;

        ctx.fillStyle = '#94a3b8';
        ctx.font = '600 13px Consolas, monospace';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(`Ready: ${readyCount} / ${members.length}`, panelX + 24, footerY + 22);

        const readyBtnW = 140;
        const startBtnW = 156;
        const readyBtnX = amHost
            ? (panelX + panelW - 24 - startBtnW - 12 - readyBtnW)
            : (panelX + panelW - 24 - readyBtnW);

        drawButton(ctx, ui, readyBtnX, footerY + 2, readyBtnW, 40, me && me.ready ? 'Unready' : 'Ready Up', (act) => {
            if (typeof act.sendPacket === 'function') act.sendPacket({ type: 'toggle_ready' });
        }, {
            bg: me && me.ready ? '#1e293b' : '#0ea5e9',
            hoverBg: me && me.ready ? '#334155' : '#38bdf8',
            border: me && me.ready ? '#475569' : '#38bdf8',
            color: me && me.ready ? '#e2e8f0' : '#06121e'
        });

        if (amHost) {
            drawButton(ctx, ui, panelX + panelW - 24 - startBtnW, footerY + 2, startBtnW, 40, '▶ Start Game', (act) => {
                if (typeof act.sendPacket === 'function') act.sendPacket({ type: 'start_game' });
            }, {
                bg: '#22c55e',
                hoverBg: '#4ade80',
                border: '#22c55e',
                hoverBorder: '#86efac',
                color: '#052e16'
            });
        }

        if (ui.activeModal === 'account') {
            drawModal(ctx, width, height, ui, state);
        }
        drawToasts(ctx, width, height, ui);
    }

    function drawAccountModal(ctx, width, height, ui, state) {
        const mw = Math.min(460, width - 32);
        const mh = 392;
        const mx = Math.round((width - mw) / 2);
        const my = Math.round((height - mh) / 2);
        ui._modalRect = { x: mx, y: my, w: mw, h: mh };

        const account = state && state.account;
        const isCloud = Boolean(account && account.loggedIn && account.username);

        drawPanel(ctx, mx, my, mw, mh, { bg: '#0d1527', border: '#38bdf8', lineWidth: 1.8, radius: 14 });

        // Header
        ctx.fillStyle = '#f8fafc';
        ctx.font = '700 18px Inter, Segoe UI, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText('CLOUD ACCOUNT & SAVE', mx + 22, my + 30);

        drawButton(ctx, ui, mx + mw - 44, my + 14, 30, 30, '✕', (act) => {
            closeModal(ui);
            if (typeof act.closeModal === 'function') act.closeModal();
        }, { bg: '#1e293b', hoverBg: '#7f1d1d', hoverBorder: '#ef4444', radius: 7 });

        // Current Save Mode Banner
        const bannerY = my + 56;
        drawPanel(ctx, mx + 20, bannerY, mw - 40, 60, {
            bg: isCloud ? 'rgba(16, 185, 129, 0.12)' : 'rgba(251, 191, 36, 0.10)',
            border: isCloud ? '#34d399' : '#f59e0b',
            radius: 10
        });

        ctx.fillStyle = isCloud ? '#6ee7b7' : '#fcd34d';
        ctx.font = '700 13px Consolas, monospace';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(
            isCloud ? `★ Cloud Account: ${account.username}` : '● Guest (LocalStorage Auto-Save)',
            mx + 34, bannerY + 12
        );
        ctx.fillStyle = '#cbd5e1';
        ctx.font = '500 11.5px Inter, Segoe UI, sans-serif';
        ctx.fillText(
            isCloud
                ? 'Progress automatically syncs to the server cloud.'
                : 'Sign in or register to carry your hero across devices.',
            mx + 34, bannerY + 34
        );

        // Username & Password Fields
        let fy = bannerY + 76;
        ctx.fillStyle = '#94a3b8';
        ctx.font = '600 11px Inter, Segoe UI, sans-serif';
        ctx.fillText('USERNAME', mx + 22, fy);
        drawTextInput(ctx, ui, 'username', mx + 20, fy + 16, mw - 40, 38, 'Choose or enter username...', { maxLen: 20 });

        fy += 68;
        ctx.fillStyle = '#94a3b8';
        ctx.font = '600 11px Inter, Segoe UI, sans-serif';
        ctx.fillText('PASSWORD', mx + 22, fy);
        drawTextInput(ctx, ui, 'password', mx + 20, fy + 16, mw - 40, 38, 'Enter password...', { masked: true, maxLen: 32 });

        fy += 66;
        if (ui.accountStatus) {
            ctx.fillStyle = ui.accountStatusColor || '#38bdf8';
            ctx.font = '600 12px Inter, Segoe UI, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(truncateText(ctx, ui.accountStatus, mw - 40), mx + mw / 2, fy + 8);
        }

        const btnY = my + mh - 94;
        const halfW = (mw - 52) / 2;
        drawButton(ctx, ui, mx + 20, btnY, halfW, 40, 'Log In', (act) => {
            triggerAccountAuth(ui, 'login', act);
        }, {
            bg: '#0ea5e9',
            hoverBg: '#38bdf8',
            border: '#38bdf8',
            color: '#06121e',
            font: '700 14px Inter, Segoe UI, sans-serif'
        });

        drawButton(ctx, ui, mx + 32 + halfW, btnY, halfW, 40, 'Register', (act) => {
            triggerAccountAuth(ui, 'register', act);
        }, {
            bg: '#22c55e',
            hoverBg: '#4ade80',
            border: '#22c55e',
            color: '#052e16',
            font: '700 14px Inter, Segoe UI, sans-serif'
        });

        if (isCloud) {
            drawButton(ctx, ui, mx + 20, my + mh - 44, mw - 40, 30, 'Switch to Guest (LocalStorage Auto-Save)', (act) => {
                if (typeof act.onGuestLogout === 'function') act.onGuestLogout();
                else if (typeof act.sendPacket === 'function') act.sendPacket({ type: 'account_logout' });
                addToast(ui, 'Switched to Guest LocalStorage mode.', '#fbbf24', 2.4);
                closeModal(ui);
            }, {
                bg: '#162033',
                hoverBg: '#27354d',
                font: '600 12px Inter, Segoe UI, sans-serif',
                color: '#cbd5e1'
            });
        } else {
            ctx.fillStyle = '#64748b';
            ctx.font = '500 11px Consolas, monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('Tab: switch field  •  Enter: log in  •  Esc: close', mx + mw / 2, my + mh - 24);
        }
    }

    // =========================================================
    // 7. CLEAN CLASSIC-STYLE IN-GAME HUD
    // =========================================================

    function findActiveBoss(state, me) {
        if (state && state.boss && state.boss.hp > 0) return state.boss;
        const enemies = state && state.enemies;
        if (!Array.isArray(enemies)) return null;
        const myZone = (me && me.zone) || 'overworld';
        for (let i = 0; i < enemies.length; i += 1) {
            const e = enemies[i];
            if (e && e.isBoss && e.hp > 0 && (!e.zone || e.zone === myZone)) {
                return e;
            }
        }
        return null;
    }

    function drawResourceBar(ctx, x, y, w, h, cur, max, cStart, cEnd, label, showNumbers) {
        const safeMax = Math.max(1, Number(max) || 1);
        const safeCur = clamp(Number(cur) || 0, 0, safeMax);
        const pct = safeCur / safeMax;

        drawRoundRect(ctx, x, y, w, h, 5);
        ctx.fillStyle = 'rgba(9, 14, 26, 0.92)';
        ctx.fill();

        if (pct > 0.005) {
            ctx.save();
            drawRoundRect(ctx, x + 1, y + 1, (w - 2) * pct, h - 2, 4);
            const grad = ctx.createLinearGradient(x, y, x + w, y);
            grad.addColorStop(0, cStart);
            grad.addColorStop(1, cEnd);
            ctx.fillStyle = grad;
            ctx.fill();
            // Subtle top gloss
            ctx.fillStyle = 'rgba(255,255,255,0.16)';
            ctx.fillRect(x + 2, y + 1, (w - 4) * pct, (h - 2) * 0.42);
            ctx.restore();
        }

        drawRoundRect(ctx, x, y, w, h, 5);
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.30)';
        ctx.lineWidth = 1.1;
        ctx.stroke();

        ctx.fillStyle = '#f8fafc';
        ctx.font = '700 10.5px Consolas, monospace';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, x + 7, y + h / 2 + 0.5);

        if (showNumbers !== false) {
            ctx.textAlign = 'right';
            ctx.fillText(`${Math.floor(safeCur)} / ${Math.floor(safeMax)}`, x + w - 7, y + h / 2 + 0.5);
        }
    }

    function drawHUD(ctx, width, height, ui, state) {
        beginFrame(ui, width, height, 'game');
        const gd = GD();
        const me = getPlayer(state);

        // --- A. TOP-LEFT INFO PILL ---
        const tlX = 14;
        const tlY = 14;
        const tlW = 304;
        const questSum = getActiveQuestSummary(me);
        const tlH = questSum ? 104 : 84;
        ui._hudRects.push({ x: tlX, y: tlY, w: tlW, h: tlH });
        drawPanel(ctx, tlX, tlY, tlW, tlH, { bg: 'rgba(11, 17, 32, 0.86)', border: '#26344d', radius: 11 });

        // Row 1: Gold & Zone/Biome
        drawGoldCoin(ctx, tlX + 20, tlY + 20, 8);
        ctx.fillStyle = '#fbbf24';
        ctx.font = '700 14px Consolas, monospace';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${fmtNum(me.gold)} G`, tlX + 34, tlY + 20.5);

        const zoneInfo = getZoneDisplay(me, state);
        ctx.font = '700 11.5px Inter, Segoe UI, sans-serif';
        ctx.fillStyle = zoneInfo.color;
        ctx.textAlign = 'right';
        ctx.fillText(truncateText(ctx, zoneInfo.label, 162), tlX + tlW - 12, tlY + 20.5);

        // Row 2: Active Quest Tracker
        if (questSum) {
            ctx.fillStyle = questSum.ready ? '#4ade80' : '#cbd5e1';
            ctx.font = '600 11.5px Inter, Segoe UI, sans-serif';
            ctx.textAlign = 'left';
            const qLabel = questSum.ready
                ? `✓ ${questSum.title} (Claim at Bob!)`
                : `Quest: ${questSum.title} (${questSum.progress}/${questSum.target})`;
            ctx.fillText(truncateText(ctx, qLabel, tlW - 24), tlX + 12, tlY + 42);

            const qPct = clamp(questSum.progress / Math.max(1, questSum.target), 0, 1);
            drawRoundRect(ctx, tlX + 12, tlY + 53, tlW - 24, 5, 3);
            ctx.fillStyle = '#1e293b';
            ctx.fill();
            if (qPct > 0) {
                drawRoundRect(ctx, tlX + 12, tlY + 53, (tlW - 24) * qPct, 5, 3);
                ctx.fillStyle = questSum.ready ? '#22c55e' : '#fbbf24';
                ctx.fill();
            }
        } else {
            ctx.fillStyle = '#64748b';
            ctx.font = '500 11px Inter, Segoe UI, sans-serif';
            ctx.textAlign = 'left';
            ctx.fillText('No active quest — Visit Captain Bob in Town', tlX + 12, tlY + 41);
        }

        // Row 3: Online • Ping + Recall [H] + ← Lobby
        const row3Y = tlY + tlH - 28;
        const connected = state && state.connected !== false;
        const ping = state && state.ping ? state.ping : '--';
        ctx.beginPath();
        ctx.arc(tlX + 16, row3Y + 11, 4, 0, Math.PI * 2);
        ctx.fillStyle = connected ? '#34d399' : '#f87171';
        ctx.fill();
        ctx.fillStyle = '#94a3b8';
        ctx.font = '600 11px Consolas, monospace';
        ctx.textAlign = 'left';
        ctx.fillText(`Online • ${ping}ms`, tlX + 25, row3Y + 11.5);

        drawButton(ctx, ui, tlX + tlW - 148, row3Y, 76, 22, 'Town [H]', (act) => {
            if (typeof act.onRecallTown === 'function') act.onRecallTown();
            else if (typeof act.sendPacket === 'function') act.sendPacket({ type: 'recall_town' });
        }, {
            bg: '#172554',
            hoverBg: '#1d4ed8',
            border: '#3b82f6',
            color: '#bfdbfe',
            font: '600 10.5px Consolas, monospace',
            radius: 6
        });

        drawButton(ctx, ui, tlX + tlW - 68, row3Y, 58, 22, '← Lobby', (act) => {
            if (typeof act.onReturnToLobby === 'function') act.onReturnToLobby();
            else if (typeof act.sendPacket === 'function') act.sendPacket({ type: 'return_to_lobby' });
        }, {
            bg: '#1e293b',
            hoverBg: '#334155',
            border: '#475569',
            color: '#e2e8f0',
            font: '600 10.5px Consolas, monospace',
            radius: 6
        });

        // --- B. TOP-CENTER BOSS HEALTH BAR & SNOW WAVE BANNER ---
        const boss = findActiveBoss(state, me);
        let topCenterY = 16;
        if (boss) {
            const bw = Math.min(520, Math.max(280, width - 540));
            const bx = Math.round((width - bw) / 2);
            const bh = 48;
            const bossDef = boss.id ? gd.ENEMIES[boss.id] : null;
            const bossName = boss.name || (bossDef ? bossDef.name : 'Dungeon Boss');
            const bCur = Math.max(0, Number(boss.hp) || 0);
            const bMax = Math.max(1, Number(boss.maxHp || (bossDef && bossDef.hp)) || 100);
            const bPct = clamp(bCur / bMax, 0, 1);

            drawPanel(ctx, bx, topCenterY, bw, bh, {
                bg: 'rgba(18, 9, 15, 0.92)',
                border: '#dc2626',
                lineWidth: 1.8,
                radius: 10
            });

            ctx.fillStyle = '#fde68a';
            ctx.font = '700 13px Inter, Segoe UI, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'top';
            ctx.fillText(`☠  ${bossName}`, bx + bw / 2, topCenterY + 6);

            const barX = bx + 12;
            const barY = topCenterY + 25;
            const barW = bw - 24;
            const barH = 15;
            drawRoundRect(ctx, barX, barY, barW, barH, 4);
            ctx.fillStyle = '#1f0c12';
            ctx.fill();
            if (bPct > 0) {
                drawRoundRect(ctx, barX, barY, barW * bPct, barH, 4);
                const bg = ctx.createLinearGradient(barX, barY, barX + barW, barY);
                bg.addColorStop(0, '#991b1b');
                bg.addColorStop(0.5, '#ef4444');
                bg.addColorStop(1, '#f97316');
                ctx.fillStyle = bg;
                ctx.fill();
            }
            drawRoundRect(ctx, barX, barY, barW, barH, 4);
            ctx.strokeStyle = 'rgba(251, 191, 36, 0.45)';
            ctx.lineWidth = 1;
            ctx.stroke();

            ctx.fillStyle = '#fff';
            ctx.font = '700 10.5px Consolas, monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(`${fmtNum(bCur)} / ${fmtNum(bMax)} HP  (${Math.ceil(bPct * 100)}%)`, bx + bw / 2, barY + barH / 2 + 0.5);

            topCenterY += bh + 8;
        }

        const waveInfo = state && (state.dungeonWave || state.waveInfo || state.snowWave);
        if (waveInfo && waveInfo.wave > 0) {
            const wText = waveInfo.label ||
                `❄ Wave ${waveInfo.wave} / ${waveInfo.maxWaves || 4} — ${waveInfo.remaining || 0} Remaining`;
            ctx.font = '700 12.5px Consolas, monospace';
            const pillW = Math.min(360, ctx.measureText(wText).width + 36);
            const pillX = Math.round((width - pillW) / 2);
            drawPanel(ctx, pillX, topCenterY, pillW, 30, {
                bg: 'rgba(12, 34, 56, 0.90)',
                border: '#38bdf8',
                lineWidth: 1.5,
                radius: 999
            });
            ctx.fillStyle = '#e0f2fe';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(wText, pillX + pillW / 2, topCenterY + 15.5);
        }

        // --- C. INCOMING TRADE INVITE BANNER (Top-Right under minimap) ---
        if (ui.tradeInvite) {
            const invW = 248;
            const invH = 74;
            const invX = width - invW - 14;
            const invY = 196;
            ui._hudRects.push({ x: invX, y: invY, w: invW, h: invH });

            const pulseBorder = Math.sin(ui.time * 5) > 0 ? '#38bdf8' : '#fbbf24';
            drawPanel(ctx, invX, invY, invW, invH, {
                bg: 'rgba(13, 23, 42, 0.95)',
                border: pulseBorder,
                lineWidth: 1.8,
                radius: 10
            });

            ctx.fillStyle = '#f8fafc';
            ctx.font = '700 12.5px Inter, Segoe UI, sans-serif';
            ctx.textAlign = 'left';
            ctx.textBaseline = 'top';
            ctx.fillText(
                truncateText(ctx, `⇄ ${ui.tradeInvite.fromName || 'Player'} wants to trade!`, invW - 24),
                invX + 12, invY + 11
            );

            const fromId = ui.tradeInvite.fromId;
            drawButton(ctx, ui, invX + 12, invY + 36, 106, 26, 'Accept', (act) => {
                if (typeof act.sendPacket === 'function') {
                    act.sendPacket({ type: 'trade_response', fromId, accept: true });
                }
                ui.tradeInvite = null;
            }, {
                bg: '#22c55e',
                hoverBg: '#4ade80',
                border: '#22c55e',
                color: '#052e16',
                font: '700 12px Inter, Segoe UI, sans-serif',
                radius: 6
            });

            drawButton(ctx, ui, invX + 128, invY + 36, 106, 26, 'Decline', (act) => {
                if (typeof act.sendPacket === 'function') {
                    act.sendPacket({ type: 'trade_response', fromId, accept: false });
                }
                ui.tradeInvite = null;
            }, {
                bg: '#334155',
                hoverBg: '#dc2626',
                hoverBorder: '#f87171',
                color: '#f8fafc',
                font: '600 12px Inter, Segoe UI, sans-serif',
                radius: 6
            });
        }

        // --- D. BOTTOM-LEFT CLASSIC ADVENTURE GAME HUD ---
        const blW = 286;
        const blH = 148;
        const blX = 14;
        const blY = height - blH - 14;
        ui._hudRects.push({ x: blX, y: blY, w: blW, h: blH });
        drawPanel(ctx, blX, blY, blW, blH, { bg: 'rgba(11, 17, 32, 0.88)', border: '#26344d', radius: 12 });

        const lvl = Math.max(1, Number(me.level) || 1);
        const sp = Math.max(0, Number(me.sp !== undefined ? me.sp : me.skillPoints) || 0);
        const nextExp = Number(me.nextExp) || gd.getExpForLevel(lvl);

        // Level & SP Row
        ctx.fillStyle = '#f8fafc';
        ctx.font = '700 13px Inter, Segoe UI, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(`Level ${lvl}`, blX + 12, blY + 18);

        const spBg = sp > 0 ? 'rgba(251, 191, 36, 0.22)' : 'rgba(100, 116, 139, 0.16)';
        drawBadge(ctx, blX + 82, blY + 9, `SP: ${sp}`, sp > 0 ? '#fbbf24' : '#94a3b8', spBg);

        // 4 Compact Menu Buttons: Upgrades [U], Spells [K], Bag [I], Trade [V]
        const btnRowY = blY + 32;
        const mBtnGap = 5;
        const mBtnW = Math.floor((blW - 24 - mBtnGap * 3) / 4);
        const menuBtns = [
            { label: 'Upgr [U]', modal: 'skills', glow: sp > 0 },
            { label: 'Spell [K]', modal: 'spellbook', glow: false },
            { label: 'Bag [I]', modal: 'inventory', glow: false },
            { label: 'Trade [V]', modal: 'trade', glow: Boolean(ui.tradeInvite) }
        ];
        for (let i = 0; i < menuBtns.length; i += 1) {
            const mb = menuBtns[i];
            const bx = blX + 12 + i * (mBtnW + mBtnGap);
            const active = ui.activeModal === mb.modal;
            drawButton(ctx, ui, bx, btnRowY, mBtnW, 22, mb.label, () => {
                if (ui.activeModal === mb.modal) closeModal(ui);
                else openModal(ui, mb.modal);
            }, {
                bg: active ? '#0ea5e9' : (mb.glow ? '#3b2d0c' : '#162033'),
                hoverBg: '#1e3a5f',
                border: active ? '#7dd3fc' : (mb.glow ? '#fbbf24' : '#334155'),
                color: active ? '#06121e' : (mb.glow ? '#fde68a' : '#e2e8f0'),
                font: '700 10px Consolas, monospace',
                radius: 5
            });
        }

        // 4 Stacked Bars: Health (green), Mana (blue), XP (gold-yellow), Stamina (amber-orange)
        const barX = blX + 12;
        const barW = blW - 24;
        let by = blY + 61;
        const barH = 17;
        const barGap = 4;

        drawResourceBar(ctx, barX, by, barW, barH, me.hp !== undefined ? me.hp : 120, me.maxHp || 120, '#16a34a', '#22c55e', 'HP');
        by += barH + barGap;
        drawResourceBar(ctx, barX, by, barW, barH, me.mana !== undefined ? me.mana : 100, me.maxMana || 100, '#2563eb', '#38bdf8', 'MP');
        by += barH + barGap;
        drawResourceBar(ctx, barX, by, barW, barH, me.exp || 0, nextExp, '#ca8a04', '#facc15', 'XP');
        by += barH + barGap;
        drawResourceBar(ctx, barX, by, barW, barH, me.stamina !== undefined ? me.stamina : 100, me.maxStamina || 100, '#ea580c', '#f59e0b', 'ST');

        // --- E. BOTTOM-CENTER COMPACT ACTION HOTBAR ---
        const compact = width < 1100;
        const slotSz = compact ? 42 : 48;
        const slotGap = compact ? 5 : 7;
        const divW = 10;
        // Groups: 3 equip + div + 1 dash + div + 4 spells + div + 2 consumables = 10 slots + 3 dividers
        const dockPad = 10;
        const dockW = dockPad * 2 + slotSz * 10 + slotGap * 9 + divW * 3;
        const dockH = slotSz + 18;
        let dockX = Math.round((width - dockW) / 2);
        // Prevent overlap with bottom-left HUD on narrower viewports
        if (dockX < blX + blW + 12) {
            dockX = Math.min(width - dockW - 12, blX + blW + 12);
        }
        const dockY = height - dockH - 14;
        ui._hudRects.push({ x: dockX, y: dockY, w: dockW, h: dockH });
        drawPanel(ctx, dockX, dockY, dockW, dockH, { bg: 'rgba(11, 17, 32, 0.90)', border: '#26344d', radius: 12 });

        let sx = dockX + dockPad;
        const sy = dockY + 9;
        const activeSlot = me.activeSlot || 'weapon';

        function drawDivider(dx) {
            ctx.strokeStyle = '#1e293b';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(dx + divW / 2, sy + 6);
            ctx.lineTo(dx + divW / 2, sy + slotSz - 6);
            ctx.stroke();
        }

        // 1) Equipment Quick-Swap: [1] Weapon, [2] Pickaxe, [3] Axe
        const eqSlots = [
            { key: '1', slot: 'weapon', def: gd.WEAPONS[me.weapon || 'basic_sword'], type: 'weapon' },
            { key: '2', slot: 'pickaxe', def: gd.TOOLS[me.pickaxe || 'wood_pickaxe'], type: 'tool' },
            { key: '3', slot: 'axe', def: gd.TOOLS[me.axe || 'wood_axe'], type: 'tool' }
        ];
        for (let i = 0; i < eqSlots.length; i += 1) {
            const es = eqSlots[i];
            const isAct = activeSlot === es.slot;
            const hovered = drawHitZone(ui, sx, sy, slotSz, slotSz, (act) => {
                if (typeof act.onSelectHotbar === 'function') act.onSelectHotbar(es.slot);
                else if (typeof act.sendPacket === 'function') act.sendPacket({ type: 'select_slot', slot: es.slot });
            });
            drawPanel(ctx, sx, sy, slotSz, slotSz, {
                bg: isAct ? '#172844' : (hovered ? '#1a2740' : '#0f172a'),
                border: isAct ? '#fbbf24' : (hovered ? '#38bdf8' : '#334155'),
                lineWidth: isAct ? 2 : 1.2,
                radius: 8
            });
            drawItemPreviewIcon(ctx, sx + slotSz / 2, sy + slotSz / 2 + 2, slotSz * 0.34, es.type, es.def, ui.time);
            ctx.fillStyle = isAct ? '#fbbf24' : '#94a3b8';
            ctx.font = '700 10px Consolas, monospace';
            ctx.textAlign = 'left';
            ctx.textBaseline = 'top';
            ctx.fillText(es.key, sx + 4, sy + 3);
            sx += slotSz + slotGap;
        }

        drawDivider(sx - slotGap + 2);
        sx += divW;

        // 2) [Shift] Dash slot with cooldown sweep & cyan i-frame glow
        {
            const dashCd = Math.max(0, Number(me.dashCd) || 0);
            const dashMax = Math.max(0.1, Number(me.dashMaxCd) || gd.WORLD_CONFIG.DASH_COOLDOWN || 0.9);
            const iframe = Math.max(0, Number(me.dashIframe) || 0);
            const hovered = drawHitZone(ui, sx, sy, slotSz, slotSz, (act) => {
                if (typeof act.onDash === 'function') act.onDash();
            });

            if (iframe > 0) {
                ctx.save();
                ctx.shadowColor = '#22d3ee';
                ctx.shadowBlur = 14;
                drawPanel(ctx, sx, sy, slotSz, slotSz, { bg: '#083344', border: '#22d3ee', lineWidth: 2, radius: 8 });
                ctx.restore();
            } else {
                drawPanel(ctx, sx, sy, slotSz, slotSz, {
                    bg: hovered ? '#1a2740' : '#0f172a',
                    border: dashCd > 0 ? '#334155' : '#38bdf8',
                    lineWidth: 1.4,
                    radius: 8
                });
            }

            // Dash chevron icon
            ctx.save();
            ctx.strokeStyle = iframe > 0 ? '#67e8f9' : (dashCd > 0 ? '#475569' : '#38bdf8');
            ctx.lineWidth = 2.2;
            ctx.lineCap = 'round';
            const cx = sx + slotSz / 2;
            const cy = sy + slotSz / 2 + 2;
            for (let k = -1; k <= 0; k += 1) {
                ctx.beginPath();
                ctx.moveTo(cx - 4 + k * 7, cy - 7);
                ctx.lineTo(cx + 4 + k * 7, cy);
                ctx.lineTo(cx - 4 + k * 7, cy + 7);
                ctx.stroke();
            }
            ctx.restore();

            if (dashCd > 0.02) {
                const pct = clamp(dashCd / dashMax, 0, 1);
                drawRoundRect(ctx, sx + 1, sy + 1 + (slotSz - 2) * (1 - pct), slotSz - 2, (slotSz - 2) * pct, 6);
                ctx.fillStyle = 'rgba(2, 6, 23, 0.72)';
                ctx.fill();
                ctx.fillStyle = '#e2e8f0';
                ctx.font = '700 11px Consolas, monospace';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(dashCd.toFixed(1), sx + slotSz / 2, sy + slotSz / 2 + 1);
            }
            ctx.fillStyle = iframe > 0 ? '#67e8f9' : '#94a3b8';
            ctx.font = '700 9px Consolas, monospace';
            ctx.textAlign = 'left';
            ctx.textBaseline = 'top';
            ctx.fillText(iframe > 0 ? 'INV' : 'Shft', sx + 3, sy + 3);
            sx += slotSz + slotGap;
        }

        drawDivider(sx - slotGap + 2);
        sx += divW;

        // 3) 4 Spell Hotbar Slots: [E], [Q], [F], [T]
        const eqSpells = Array.isArray(me.equippedSpells) ? me.equippedSpells : ['mana_pellet', 'mana_bullet', 'heal', null];
        const spellCds = me.spellCooldowns || {};
        for (let i = 0; i < 4; i += 1) {
            const spId = eqSpells[i] || null;
            const spell = spId ? gd.SPELLS[spId] : null;
            const cd = spell
                ? Math.max(0, Number(Array.isArray(spellCds) ? spellCds[i] : spellCds[spId]) || 0)
                : 0;
            const enoughMana = !spell || (Number(me.mana) || 0) >= (spell.manaCost || 0);

            const hovered = drawHitZone(ui, sx, sy, slotSz, slotSz, (act) => {
                if (!spell) {
                    openModal(ui, 'spellbook');
                } else if (typeof act.onCastSpell === 'function') {
                    act.onCastSpell(i, spId);
                }
            });

            drawPanel(ctx, sx, sy, slotSz, slotSz, {
                bg: hovered ? '#1b2842' : '#0f172a',
                border: spell ? (enoughMana ? spell.color : '#64748b') : '#243147',
                lineWidth: spell ? 1.5 : 1.1,
                radius: 8
            });

            if (spell) {
                drawSpellSigil(ctx, sx + slotSz / 2, sy + slotSz / 2, slotSz * 0.36, spell, ui.time);
                if (cd > 0.02) {
                    const pct = clamp(cd / Math.max(0.1, spell.cooldown || 1), 0, 1);
                    drawRoundRect(ctx, sx + 1, sy + 1 + (slotSz - 2) * (1 - pct), slotSz - 2, (slotSz - 2) * pct, 6);
                    ctx.fillStyle = 'rgba(2, 6, 23, 0.74)';
                    ctx.fill();
                    ctx.fillStyle = '#f8fafc';
                    ctx.font = '700 11px Consolas, monospace';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText(cd >= 1 ? cd.toFixed(1) : cd.toFixed(1), sx + slotSz / 2, sy + slotSz / 2 + 1);
                }
                // Mana cost tag bottom-right
                ctx.fillStyle = enoughMana ? '#7dd3fc' : '#f87171';
                ctx.font = '700 9.5px Consolas, monospace';
                ctx.textAlign = 'right';
                ctx.textBaseline = 'bottom';
                ctx.fillText(`${spell.manaCost}m`, sx + slotSz - 3, sy + slotSz - 2);
            } else {
                ctx.fillStyle = '#334155';
                ctx.font = '700 16px Inter, sans-serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText('+', sx + slotSz / 2, sy + slotSz / 2 + 1);
            }

            ctx.fillStyle = '#e2e8f0';
            ctx.font = '700 10px Consolas, monospace';
            ctx.textAlign = 'left';
            ctx.textBaseline = 'top';
            ctx.fillText(SPELL_KEYS[i], sx + 4, sy + 3);
            sx += slotSz + slotGap;
        }

        drawDivider(sx - slotGap + 2);
        sx += divW;

        // 4) Quick Consumables: [B] Bandage/HP Pot & [N] Mana Pot
        const cons = me.consumables || {};
        const hpPotId = (cons.health_potion || 0) > 0 ? 'health_potion'
            : ((cons.bandage || 0) > 0 ? 'bandage' : ((cons.elixir || 0) > 0 ? 'elixir' : 'health_potion'));
        const mpPotId = (cons.mana_potion || 0) > 0 ? 'mana_potion'
            : ((cons.elixir || 0) > 0 ? 'elixir' : 'mana_potion');
        const hpTotal = (cons.health_potion || 0) + (cons.bandage || 0);
        const mpTotal = (cons.mana_potion || 0) + ((cons.mana_potion || 0) === 0 ? (cons.elixir || 0) : 0);

        const cSlots = [
            { key: 'B', id: hpPotId, count: hpTotal, def: gd.CONSUMABLES[hpPotId] },
            { key: 'N', id: mpPotId, count: mpTotal, def: gd.CONSUMABLES[mpPotId] }
        ];
        for (let i = 0; i < cSlots.length; i += 1) {
            const cs = cSlots[i];
            const hasAny = cs.count > 0;
            const hovered = drawHitZone(ui, sx, sy, slotSz, slotSz, (act) => {
                if (!hasAny) return;
                if (typeof act.onUseConsumable === 'function') act.onUseConsumable(cs.id);
                else if (typeof act.sendPacket === 'function') act.sendPacket({ type: 'use_consumable', itemId: cs.id });
            }, !hasAny);

            drawPanel(ctx, sx, sy, slotSz, slotSz, {
                bg: hovered ? '#1b2842' : '#0f172a',
                border: hasAny ? (i === 0 ? '#ef4444' : '#3b82f6') : '#243147',
                lineWidth: 1.3,
                radius: 8
            });
            ctx.save();
            if (!hasAny) ctx.globalAlpha = 0.3;
            drawConsumableIcon(ctx, sx + slotSz / 2, sy + slotSz / 2 + 1, slotSz * 0.34, cs.def);
            ctx.restore();

            ctx.fillStyle = '#e2e8f0';
            ctx.font = '700 10px Consolas, monospace';
            ctx.textAlign = 'left';
            ctx.textBaseline = 'top';
            ctx.fillText(cs.key, sx + 4, sy + 3);

            ctx.fillStyle = hasAny ? '#f8fafc' : '#64748b';
            ctx.font = '700 10.5px Consolas, monospace';
            ctx.textAlign = 'right';
            ctx.textBaseline = 'bottom';
            ctx.fillText(`x${cs.count}`, sx + slotSz - 3, sy + slotSz - 2);
            sx += slotSz + slotGap;
        }

        // --- F. COMPACT CHAT OVERLAY (Bottom-Right) ---
        drawChatOverlay(ctx, width, height, ui);

        // --- G. ACTIVE MODAL & TOASTS ---
        if (ui.activeModal) {
            drawModal(ctx, width, height, ui, state);
        }
        drawToasts(ctx, width, height, ui);
    }

    function drawChatOverlay(ctx, width, height, ui) {
        const now = Date.now();
        const chatW = Math.min(280, Math.max(200, width * 0.22));
        const chatX = width - chatW - 14;
        const chatBottomY = height - 14;

        const visible = [];
        for (let i = ui.chatMessages.length - 1; i >= 0 && visible.length < 5; i -= 1) {
            const m = ui.chatMessages[i];
            if (ui.chatOpen || (now - m.timestamp) < 11000) {
                visible.unshift(m);
            }
        }

        if (ui.chatOpen) {
            const boxH = 34 + Math.max(1, visible.length) * 19 + 14;
            const boxY = chatBottomY - boxH;
            ui._hudRects.push({ x: chatX, y: boxY, w: chatW, h: boxH });
            drawPanel(ctx, chatX, boxY, chatW, boxH, { bg: 'rgba(11, 17, 32, 0.92)', border: '#38bdf8', radius: 10 });

            let my = boxY + 10;
            for (let i = 0; i < visible.length; i += 1) {
                const m = visible[i];
                ctx.font = '600 11.5px Inter, Segoe UI, sans-serif';
                ctx.textAlign = 'left';
                ctx.textBaseline = 'top';
                ctx.fillStyle = m.senderColor || '#38bdf8';
                const prefix = m.system ? '' : `${m.senderName}: `;
                ctx.fillText(truncateText(ctx, prefix + m.text, chatW - 18), chatX + 10, my);
                my += 19;
            }
            drawTextInput(ctx, ui, 'chat', chatX + 8, chatBottomY - 34, chatW - 16, 26, 'Type message & Enter...', {
                font: '500 12px Inter, Segoe UI, sans-serif',
                radius: 6
            });
        } else {
            // Subtle fading recent chat messages + tiny Chat button
            let my = chatBottomY - 28;
            for (let i = visible.length - 1; i >= 0; i -= 1) {
                const m = visible[i];
                const age = (now - m.timestamp) / 1000;
                const alpha = age > 8 ? clamp(1 - (age - 8) / 3, 0, 1) : 1;
                ctx.save();
                ctx.globalAlpha = alpha;
                ctx.font = '600 11.5px Inter, Segoe UI, sans-serif';
                const line = (m.system ? '' : `${m.senderName}: `) + m.text;
                const text = truncateText(ctx, line, chatW - 16);
                const tw = ctx.measureText(text).width + 14;
                drawRoundRect(ctx, width - tw - 14, my - 16, tw, 20, 5);
                ctx.fillStyle = 'rgba(11, 17, 32, 0.72)';
                ctx.fill();
                ctx.fillStyle = m.system ? '#fbbf24' : '#e2e8f0';
                ctx.textAlign = 'right';
                ctx.textBaseline = 'middle';
                ctx.fillText(text, width - 21, my - 6);
                ctx.restore();
                my -= 23;
            }
            if (width >= 1020) {
                drawButton(ctx, ui, width - 98, chatBottomY - 24, 84, 24, 'Chat [↵]', () => {
                    ui.chatOpen = true;
                    ui.activeInputId = 'chat';
                }, {
                    bg: 'rgba(15, 23, 42, 0.80)',
                    hoverBg: '#1e293b',
                    border: '#334155',
                    color: '#94a3b8',
                    font: '600 11px Consolas, monospace',
                    radius: 6
                });
            }
        }
    }

    // =========================================================
    // 8. MODAL 1: REFACTORED ARCANE GRIMOIRE SPELL BOOK
    // =========================================================

    function drawSpellbookModal(ctx, width, height, ui, state) {
        const gd = GD();
        const me = getPlayer(state);
        const mw = Math.min(880, width - 40);
        const mh = Math.min(590, height - 40);
        const mx = Math.round((width - mw) / 2);
        const my = Math.round((height - mh) / 2);
        ui._modalRect = { x: mx, y: my, w: mw, h: mh };

        const ownedIds = Array.isArray(me.ownedSpells) && me.ownedSpells.length > 0
            ? me.ownedSpells
            : ['mana_pellet', 'mana_bullet', 'heal'];
        const eqSpells = Array.isArray(me.equippedSpells) ? me.equippedSpells : ['mana_pellet', 'mana_bullet', 'heal', null];

        if (!ui.selectedSpellId || !gd.SPELLS[ui.selectedSpellId]) {
            ui.selectedSpellId = ownedIds[0] || 'mana_pellet';
        }

        // Grimoire outer shell (dark arcane slate + gold/indigo trim)
        drawPanel(ctx, mx, my, mw, mh, { bg: '#0c1224', border: '#6366f1', lineWidth: 2, radius: 16 });
        drawRoundRect(ctx, mx + 5, my + 5, mw - 10, mh - 10, 12);
        ctx.strokeStyle = 'rgba(212, 160, 55, 0.45)';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        // Header
        ctx.fillStyle = '#fde68a';
        ctx.font = '700 18px Inter, Segoe UI, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText('✦ ARCANE GRIMOIRE', mx + 22, my + 30);

        ctx.fillStyle = '#94a3b8';
        ctx.font = '600 12px Consolas, monospace';
        ctx.fillText(`Known Spells: ${ownedIds.length} / ${Object.keys(gd.SPELLS).length}`, mx + 228, my + 31);

        drawButton(ctx, ui, mx + mw - 46, my + 14, 30, 30, '✕', (act) => {
            closeModal(ui);
            if (typeof act.closeModal === 'function') act.closeModal();
        }, { bg: '#1e1b4b', hoverBg: '#7f1d1d', border: '#4f46e5', hoverBorder: '#ef4444', radius: 7 });

        // Top Bar: 4 Large Interactive Equipped Hotkey Slots ([E], [Q], [F], [T])
        const slotBarY = my + 54;
        const slotGap = 12;
        const topSlotW = (mw - 44 - slotGap * 3) / 4;
        const topSlotH = 58;
        for (let i = 0; i < 4; i += 1) {
            const sx = mx + 22 + i * (topSlotW + slotGap);
            const spId = eqSpells[i] || null;
            const sp = spId ? gd.SPELLS[spId] : null;
            const isSelected = sp && ui.selectedSpellId === sp.id;
            const hovered = drawHitZone(ui, sx, slotBarY, topSlotW, topSlotH, (act) => {
                if (sp && ui.selectedSpellId !== sp.id) {
                    ui.selectedSpellId = sp.id;
                } else if (ui.selectedSpellId) {
                    if (typeof act.sendPacket === 'function') {
                        act.sendPacket({ type: 'equip_spell', slotIndex: i, spellId: ui.selectedSpellId });
                    }
                    if (typeof act.playClickSound === 'function') act.playClickSound();
                }
            });

            drawPanel(ctx, sx, slotBarY, topSlotW, topSlotH, {
                bg: isSelected ? '#1a2048' : (hovered ? '#161f3a' : '#10182e'),
                border: isSelected ? '#fbbf24' : (sp ? sp.color : '#312e81'),
                lineWidth: isSelected ? 2 : 1.4,
                radius: 10
            });

            // Key pill
            drawBadge(ctx, sx + 8, slotBarY + 20, `[${SPELL_KEYS[i]}]`, '#fde68a', '#1e1b4b');

            if (sp) {
                drawSpellSigil(ctx, sx + 56, slotBarY + topSlotH / 2, 15, sp, ui.time);
                ctx.fillStyle = '#f8fafc';
                ctx.font = '700 12.5px Inter, Segoe UI, sans-serif';
                ctx.textAlign = 'left';
                ctx.textBaseline = 'top';
                ctx.fillText(truncateText(ctx, sp.name, topSlotW - 86), sx + 78, slotBarY + 12);
                ctx.fillStyle = '#7dd3fc';
                ctx.font = '600 11px Consolas, monospace';
                ctx.fillText(`${sp.manaCost} MP • ${sp.cooldown}s`, sx + 78, slotBarY + 32);
            } else {
                ctx.fillStyle = '#64748b';
                ctx.font = '500 12px Inter, Segoe UI, sans-serif';
                ctx.textAlign = 'left';
                ctx.textBaseline = 'middle';
                ctx.fillText('Empty Slot', sx + 48, slotBarY + topSlotH / 2 + 1);
            }
        }

        // 2-Page Split Book Area
        const pagesY = slotBarY + topSlotH + 14;
        const pagesH = mh - (pagesY - my) - 18;
        const spineX = mx + Math.round(mw * 0.54);
        const leftX = mx + 20;
        const leftW = spineX - leftX - 10;
        const rightX = spineX + 10;
        const rightW = mx + mw - 20 - rightX;

        // Spine glow line
        const spGrad = ctx.createLinearGradient(spineX, pagesY, spineX, pagesY + pagesH);
        spGrad.addColorStop(0, 'rgba(212, 160, 55, 0.08)');
        spGrad.addColorStop(0.5, 'rgba(212, 160, 55, 0.55)');
        spGrad.addColorStop(1, 'rgba(212, 160, 55, 0.08)');
        ctx.strokeStyle = spGrad;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(spineX, pagesY);
        ctx.lineTo(spineX, pagesY + pagesH);
        ctx.stroke();

        // --- LEFT PAGE: Category Pills + Scrollable Owned Spells Grid ---
        drawPanel(ctx, leftX, pagesY, leftW, pagesH, { bg: 'rgba(15, 23, 42, 0.72)', border: '#273157', radius: 12 });

        let px = leftX + 10;
        const pillY = pagesY + 10;
        for (let i = 0; i < SPELL_CATS.length; i += 1) {
            const c = SPELL_CATS[i];
            const active = ui.spellCategory === c.id;
            const col = SPELL_CAT_COLORS[c.id] || '#94a3b8';
            ctx.font = '700 10px Consolas, monospace';
            const pw = Math.min(72, Math.max(46, ctx.measureText(c.label).width + 16));
            if (px + pw > leftX + leftW - 8) break;
            drawButton(ctx, ui, px, pillY, pw, 22, c.label, () => {
                ui.spellCategory = c.id;
                ui.scrollY = 0;
            }, {
                bg: active ? col : '#131d35',
                hoverBg: '#1e293b',
                border: active ? col : '#2d3a5c',
                color: active ? '#07101f' : col,
                font: '700 10px Consolas, monospace',
                radius: 6
            });
            px += pw + 5;
        }

        const filtered = [];
        for (let i = 0; i < ownedIds.length; i += 1) {
            const sp = gd.SPELLS[ownedIds[i]];
            if (!sp) continue;
            if (ui.spellCategory === 'all' || sp.category === ui.spellCategory) {
                filtered.push(sp);
            }
        }

        const listX = leftX + 10;
        const listY = pagesY + 42;
        const listW = leftW - 20;
        const listH = pagesH - 52;
        const cols = 2;
        const cardGap = 8;
        const cardW = (listW - 12 - cardGap) / cols;
        const cardH = 68;
        const rows = Math.ceil(filtered.length / cols);
        const maxScroll = Math.max(0, rows * (cardH + cardGap) - listH);
        registerScrollArea(ui, listX, listY, listW, listH, 'scrollY', maxScroll);

        pushClip(ctx, ui, listX, listY, listW, listH);
        if (filtered.length === 0) {
            ctx.fillStyle = '#64748b';
            ctx.font = '500 13px Inter, Segoe UI, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('No owned spells in this school. Visit Zeminia!', listX + listW / 2, listY + listH / 2);
        } else {
            for (let i = 0; i < filtered.length; i += 1) {
                const sp = filtered[i];
                const col = i % cols;
                const row = Math.floor(i / cols);
                const cx = listX + col * (cardW + cardGap);
                const cy = listY + row * (cardH + cardGap) - ui.scrollY;
                if (cy + cardH < listY - 6 || cy > listY + listH + 6) continue;

                const isSel = ui.selectedSpellId === sp.id;
                const boundIdx = eqSpells.indexOf(sp.id);
                const hovered = drawHitZone(ui, cx, cy, cardW, cardH, () => {
                    ui.selectedSpellId = sp.id;
                });

                drawPanel(ctx, cx, cy, cardW, cardH, {
                    bg: isSel ? '#1d254f' : (hovered ? '#182342' : '#111a31'),
                    border: isSel ? '#fbbf24' : (hovered ? sp.color : '#283558'),
                    lineWidth: isSel ? 1.8 : 1.2,
                    radius: 9
                });

                drawSpellSigil(ctx, cx + 26, cy + cardH / 2, 18, sp, ui.time);

                ctx.fillStyle = '#f8fafc';
                ctx.font = '700 12px Inter, Segoe UI, sans-serif';
                ctx.textAlign = 'left';
                ctx.textBaseline = 'top';
                ctx.fillText(truncateText(ctx, sp.name, cardW - 60), cx + 50, cy + 10);

                const catCol = SPELL_CAT_COLORS[sp.category] || '#94a3b8';
                ctx.fillStyle = catCol;
                ctx.font = '700 9.5px Consolas, monospace';
                ctx.fillText((sp.category || 'ARCANE').toUpperCase(), cx + 50, cy + 28);

                ctx.fillStyle = '#7dd3fc';
                ctx.font = '600 10.5px Consolas, monospace';
                ctx.fillText(`${sp.manaCost} MP`, cx + 50, cy + 44);

                if (boundIdx !== -1) {
                    drawBadge(ctx, cx + cardW - 34, cy + cardH - 24, `[${SPELL_KEYS[boundIdx]}]`, '#fde68a', '#312e81');
                }
            }
        }
        popClip(ctx, ui);
        drawScrollbar(ctx, listX + listW - 6, listY, listH, ui.scrollY, maxScroll);

        // --- RIGHT PAGE: Selected Spell Showcase ---
        drawPanel(ctx, rightX, pagesY, rightW, pagesH, { bg: 'rgba(15, 23, 42, 0.80)', border: '#312e81', radius: 12 });
        const sel = gd.SPELLS[ui.selectedSpellId] || filtered[0];
        if (!sel) return;

        // Ornate animated sigil showcase circle
        const sigX = rightX + rightW / 2;
        const sigY = pagesY + 72;
        ctx.save();
        ctx.translate(sigX, sigY);
        ctx.rotate(ui.time * 0.28);
        ctx.strokeStyle = 'rgba(212, 160, 55, 0.45)';
        ctx.lineWidth = 1.4;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        ctx.arc(0, 0, 50, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        drawSpellSigil(ctx, sigX, sigY, 40, sel, ui.time);

        ctx.fillStyle = '#f8fafc';
        ctx.font = '700 18px Inter, Segoe UI, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(truncateText(ctx, sel.name, rightW - 24), sigX, pagesY + 132);

        const selCatCol = SPELL_CAT_COLORS[sel.category] || '#38bdf8';
        const catTxt = (sel.category || 'arcane').toUpperCase();
        ctx.font = '700 10px Consolas, monospace';
        const ctw = ctx.measureText(catTxt).width + 14;
        drawBadge(ctx, sigX - ctw / 2, pagesY + 157, catTxt, selCatCol, '#111827');

        // 4 Stat Badges (2x2)
        const statY = pagesY + 186;
        const statGap = 8;
        const statW = (rightW - 32 - statGap) / 2;
        const statH = 38;
        const dmgLabel = sel.id === 'heal'
            ? `${(sel.effect && sel.effect.healAmount) || 38} + 22% HP`
            : `${sel.dmg || 0} DMG`;
        const badges = [
            { k: sel.id === 'heal' ? 'HEAL' : 'DAMAGE', v: dmgLabel, c: sel.id === 'heal' ? '#4ade80' : '#f87171' },
            { k: 'MANA COST', v: `${sel.manaCost || 0} MP`, c: '#38bdf8' },
            { k: 'COOLDOWN', v: `${sel.cooldown || 0}s`, c: '#fbbf24' },
            { k: 'RANGE', v: `${sel.range || 0} px`, c: '#c084fc' }
        ];
        for (let i = 0; i < badges.length; i += 1) {
            const b = badges[i];
            const bx = rightX + 16 + (i % 2) * (statW + statGap);
            const by = statY + Math.floor(i / 2) * (statH + 6);
            drawPanel(ctx, bx, by, statW, statH, { bg: '#0c1324', border: '#26344d', radius: 8 });
            ctx.fillStyle = '#64748b';
            ctx.font = '700 9px Consolas, monospace';
            ctx.textAlign = 'left';
            ctx.textBaseline = 'top';
            ctx.fillText(b.k, bx + 10, by + 6);
            ctx.fillStyle = b.c;
            ctx.font = '700 13px Consolas, monospace';
            ctx.fillText(b.v, bx + 10, by + 19);
        }

        // Description
        const descY = statY + statH * 2 + 20;
        ctx.fillStyle = '#cbd5e1';
        ctx.font = '500 12.5px Inter, Segoe UI, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        const dLines = wrapText(ctx, sel.desc || '', rightW - 36, 4);
        for (let i = 0; i < dLines.length; i += 1) {
            ctx.fillText(dLines[i], rightX + 18, descY + i * 17);
        }

        // 4 Prominent Bind Buttons: Bind to [E], [Q], [F], [T]
        const bindLabelY = pagesY + pagesH - 96;
        ctx.fillStyle = '#fde68a';
        ctx.font = '700 10.5px Consolas, monospace';
        ctx.textAlign = 'left';
        ctx.fillText('BIND TO HOTBAR SLOT', rightX + 16, bindLabelY);

        const bBtnGap = 8;
        const bBtnW = (rightW - 32 - bBtnGap) / 2;
        const bBtnH = 34;
        for (let i = 0; i < 4; i += 1) {
            const bbx = rightX + 16 + (i % 2) * (bBtnW + bBtnGap);
            const bby = bindLabelY + 18 + Math.floor(i / 2) * (bBtnH + 6);
            const already = eqSpells[i] === sel.id;
            drawButton(ctx, ui, bbx, bby, bBtnW, bBtnH,
                already ? `Bound [${SPELL_KEYS[i]}] ✓` : `Bind to [${SPELL_KEYS[i]}]`,
                (act) => {
                    if (typeof act.sendPacket === 'function') {
                        act.sendPacket({ type: 'equip_spell', slotIndex: i, spellId: sel.id });
                    }
                    if (typeof act.playClickSound === 'function') act.playClickSound();
                    addToast(ui, `Bound ${sel.name} to [${SPELL_KEYS[i]}]`, '#a78bfa', 2.0);
                },
                {
                    bg: already ? '#14532d' : '#1e1b4b',
                    hoverBg: already ? '#166534' : '#4f46e5',
                    border: already ? '#22c55e' : '#6366f1',
                    color: already ? '#86efac' : '#f8fafc',
                    font: '700 12px Consolas, monospace',
                    radius: 8
                }
            );
        }
    }

    // =========================================================
    // 9. MODAL 2: INVENTORY, BUILD CUSTOMIZER & CRAFTING BENCH
    // =========================================================

    function drawInventoryModal(ctx, width, height, ui, state) {
        const me = getPlayer(state);
        const mw = Math.min(920, width - 36);
        const mh = Math.min(610, height - 36);
        const mx = Math.round((width - mw) / 2);
        const my = Math.round((height - mh) / 2);
        ui._modalRect = { x: mx, y: my, w: mw, h: mh };

        drawPanel(ctx, mx, my, mw, mh, { bg: '#0c1322', border: '#38bdf8', lineWidth: 1.8, radius: 14 });

        // Header + 3 Tabs
        const tabs = [
            { id: 'bag', label: 'Bag & Gear' },
            { id: 'build', label: 'Build (Runes & Enchants)' },
            { id: 'craft', label: 'Crafting Bench' }
        ];
        let tx = mx + 18;
        for (let i = 0; i < tabs.length; i += 1) {
            const t = tabs[i];
            const active = ui.inventoryTab === t.id;
            ctx.font = '700 13px Inter, Segoe UI, sans-serif';
            const tw = Math.max(110, ctx.measureText(t.label).width + 32);
            drawButton(ctx, ui, tx, my + 14, tw, 34, t.label, () => {
                ui.inventoryTab = t.id;
                ui.scrollY = 0;
                ui.secondaryScrollY = 0;
                ui.selectedBuildSlot = null;
            }, {
                bg: active ? '#0ea5e9' : '#162033',
                hoverBg: active ? '#38bdf8' : '#1e3a5f',
                border: active ? '#7dd3fc' : '#26344d',
                color: active ? '#06121e' : '#e2e8f0',
                font: '700 13px Inter, Segoe UI, sans-serif',
                radius: 8
            });
            tx += tw + 8;
        }

        // Gold readout + Close
        drawGoldCoin(ctx, mx + mw - 146, my + 31, 8);
        ctx.fillStyle = '#fbbf24';
        ctx.font = '700 14px Consolas, monospace';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${fmtNum(me.gold)} G`, mx + mw - 132, my + 31.5);

        drawButton(ctx, ui, mx + mw - 44, my + 16, 30, 30, '✕', (act) => {
            closeModal(ui);
            if (typeof act.closeModal === 'function') act.closeModal();
        }, { bg: '#1e293b', hoverBg: '#7f1d1d', hoverBorder: '#ef4444', radius: 7 });

        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(mx + 14, my + 58);
        ctx.lineTo(mx + mw - 14, my + 58);
        ctx.stroke();

        const bodyX = mx + 16;
        const bodyY = my + 68;
        const bodyW = mw - 32;
        const bodyH = mh - 82;

        if (ui.inventoryTab === 'bag') {
            drawInventoryBagTab(ctx, ui, me, bodyX, bodyY, bodyW, bodyH);
        } else if (ui.inventoryTab === 'build') {
            drawInventoryBuildTab(ctx, ui, me, bodyX, bodyY, bodyW, bodyH);
        } else {
            drawInventoryCraftTab(ctx, ui, me, bodyX, bodyY, bodyW, bodyH);
        }
    }

    function drawInventoryBagTab(ctx, ui, me, x, y, w, h) {
        const gd = GD();
        const leftW = Math.round(w * 0.37);
        const rightX = x + leftW + 14;
        const rightW = w - leftW - 14;

        // --- LEFT COLUMN: Equipped Gear + Consumables ---
        drawPanel(ctx, x, y, leftW, h, { bg: 'rgba(15, 23, 42, 0.72)', border: '#243147', radius: 11 });
        ctx.fillStyle = '#94a3b8';
        ctx.font = '700 11px Consolas, monospace';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText('EQUIPPED LOADOUT', x + 12, y + 10);

        const weapon = gd.WEAPONS[me.weapon || 'basic_sword'];
        const armor = gd.ARMORS[me.armor || 'none'];
        const pick = gd.TOOLS[me.pickaxe || 'wood_pickaxe'];
        const axe = gd.TOOLS[me.axe || 'wood_axe'];
        const wEnch = me.enchantment ? gd.ENCHANTMENTS[me.enchantment] : null;
        const aEnch = me.armorEnchantment ? gd.ARMOR_ENCHANTMENTS[me.armorEnchantment] : null;

        const eqRows = [
            {
                slot: 'WEAPON', type: 'weapon', def: weapon,
                stat: weapon ? `${weapon.dmg} DMG • Reach ${weapon.reach}` : '',
                badge: wEnch ? wEnch.name : null, badgeCol: wEnch ? wEnch.color : null
            },
            {
                slot: 'ARMOR', type: 'armor', def: armor,
                stat: armor ? `${armor.defense} DEF • +${armor.maxHpBonus} HP` : '',
                badge: aEnch ? aEnch.name : null, badgeCol: aEnch ? aEnch.color : null
            },
            {
                slot: 'PICKAXE', type: 'tool', def: pick,
                stat: pick ? `Tier ${pick.tier} • Power ${pick.power}` : ''
            },
            {
                slot: 'AXE', type: 'tool', def: axe,
                stat: axe ? `Tier ${axe.tier} • Power ${axe.power}` : ''
            }
        ];

        let ey = y + 28;
        for (let i = 0; i < eqRows.length; i += 1) {
            const r = eqRows[i];
            drawPanel(ctx, x + 10, ey, leftW - 20, 56, { bg: '#101a2e', border: '#26344d', radius: 8 });
            drawItemPreviewIcon(ctx, x + 36, ey + 28, 17, r.type, r.def, ui.time);
            ctx.fillStyle = '#64748b';
            ctx.font = '700 9.5px Consolas, monospace';
            ctx.textAlign = 'left';
            ctx.textBaseline = 'top';
            ctx.fillText(r.slot, x + 60, ey + 7);
            ctx.fillStyle = '#f8fafc';
            ctx.font = '700 13px Inter, Segoe UI, sans-serif';
            ctx.fillText(truncateText(ctx, r.def ? r.def.name : 'None', leftW - 100), x + 60, ey + 20);
            ctx.fillStyle = '#94a3b8';
            ctx.font = '600 10.5px Consolas, monospace';
            ctx.fillText(r.stat, x + 60, ey + 38);

            if (r.badge) {
                drawBadge(ctx, x + leftW - 14 - Math.min(106, ctx.measureText(r.badge).width + 16), ey + 6,
                    truncateText(ctx, r.badge, 92), r.badgeCol, '#090f1d');
            }
            ey += 62;
        }

        // Consumables section
        ey += 4;
        ctx.fillStyle = '#94a3b8';
        ctx.font = '700 11px Consolas, monospace';
        ctx.textAlign = 'left';
        ctx.fillText('CONSUMABLES', x + 12, ey);
        ey += 18;

        const cons = me.consumables || {};
        const consOrder = ['bandage', 'health_potion', 'mana_potion', 'elixir'];
        for (let i = 0; i < consOrder.length; i += 1) {
            const cid = consOrder[i];
            const cdef = gd.CONSUMABLES[cid];
            if (!cdef) continue;
            const qty = Number(cons[cid]) || 0;
            if (ey + 40 > y + h - 8) break;
            drawPanel(ctx, x + 10, ey, leftW - 20, 38, { bg: '#101a2e', border: qty > 0 ? '#2b3e5e' : '#1b2436', radius: 7 });
            drawConsumableIcon(ctx, x + 28, ey + 19, 12, cdef);
            ctx.fillStyle = qty > 0 ? '#f8fafc' : '#64748b';
            ctx.font = '600 12px Inter, Segoe UI, sans-serif';
            ctx.textAlign = 'left';
            ctx.textBaseline = 'middle';
            ctx.fillText(`${cdef.name} (x${qty})`, x + 46, ey + 19);

            drawButton(ctx, ui, x + leftW - 66, ey + 7, 48, 24, 'Use', (act) => {
                if (typeof act.onUseConsumable === 'function') act.onUseConsumable(cid);
                else if (typeof act.sendPacket === 'function') act.sendPacket({ type: 'use_consumable', itemId: cid });
            }, {
                bg: '#16a34a',
                hoverBg: '#22c55e',
                border: '#22c55e',
                color: '#052e16',
                font: '700 11px Inter, sans-serif',
                radius: 6,
                disabled: qty <= 0
            });
            ey += 43;
        }

        // --- RIGHT COLUMN: Owned Gear Quick-Equip + Stacked Materials Grid ---
        drawPanel(ctx, rightX, y, rightW, h, { bg: 'rgba(15, 23, 42, 0.72)', border: '#243147', radius: 11 });

        const viewX = rightX + 10;
        const viewY = y + 10;
        const viewW = rightW - 20;
        const viewH = h - 20;

        // Gather owned gear list
        const ownedGear = [];
        const ow = Array.isArray(me.ownedWeapons) ? me.ownedWeapons : ['basic_sword'];
        for (let i = 0; i < ow.length; i += 1) {
            if (gd.WEAPONS[ow[i]]) ownedGear.push({ type: 'weapon', def: gd.WEAPONS[ow[i]], equipped: me.weapon === ow[i] });
        }
        const oa = Array.isArray(me.ownedArmors) ? me.ownedArmors : ['none'];
        for (let i = 0; i < oa.length; i += 1) {
            if (gd.ARMORS[oa[i]]) ownedGear.push({ type: 'armor', def: gd.ARMORS[oa[i]], equipped: me.armor === oa[i] });
        }
        const ot = Array.isArray(me.ownedTools) ? me.ownedTools : ['wood_pickaxe', 'wood_axe'];
        for (let i = 0; i < ot.length; i += 1) {
            const td = gd.TOOLS[ot[i]];
            if (td) {
                const isEq = td.toolType === 'pickaxe' ? me.pickaxe === td.id : me.axe === td.id;
                ownedGear.push({ type: 'tool', def: td, equipped: isEq });
            }
        }

        // Gather owned materials
        const matEntries = [];
        const mats = me.materials || {};
        const matKeys = Object.keys(mats);
        for (let i = 0; i < matKeys.length; i += 1) {
            const mid = matKeys[i];
            const qty = Number(mats[mid]) || 0;
            if (qty > 0 && gd.MATERIALS[mid]) {
                matEntries.push({ def: gd.MATERIALS[mid], qty });
            }
        }

        const gearCols = 2;
        const gearRows = Math.ceil(ownedGear.length / gearCols);
        const gearBlockH = 26 + gearRows * 52;
        const matCols = 3;
        const matRows = Math.max(1, Math.ceil(matEntries.length / matCols));
        const matBlockH = 34 + matRows * 60;
        const totalH = gearBlockH + matBlockH + 16;
        const maxScroll = Math.max(0, totalH - viewH);
        registerScrollArea(ui, viewX, viewY, viewW, viewH, 'scrollY', maxScroll);

        pushClip(ctx, ui, viewX, viewY, viewW, viewH);
        const contentW = viewW - (maxScroll > 0 ? 12 : 0);
        let cy = viewY - ui.scrollY;

        ctx.fillStyle = '#94a3b8';
        ctx.font = '700 11px Consolas, monospace';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(`OWNED GEAR (${ownedGear.length}) — CLICK TO EQUIP`, viewX, cy + 2);
        cy += 22;

        const gGap = 8;
        const gCardW = (contentW - gGap) / 2;
        for (let i = 0; i < ownedGear.length; i += 1) {
            const g = ownedGear[i];
            const gx = viewX + (i % 2) * (gCardW + gGap);
            const gy = cy + Math.floor(i / 2) * 52;
            if (gy + 46 >= viewY - 8 && gy <= viewY + viewH + 8) {
                drawPanel(ctx, gx, gy, gCardW, 46, {
                    bg: g.equipped ? '#14293d' : '#101a2e',
                    border: g.equipped ? '#34d399' : '#26344d',
                    radius: 8
                });
                drawItemPreviewIcon(ctx, gx + 22, gy + 23, 13, g.type, g.def, ui.time);
                ctx.fillStyle = '#f8fafc';
                ctx.font = '600 12px Inter, Segoe UI, sans-serif';
                ctx.textAlign = 'left';
                ctx.textBaseline = 'top';
                ctx.fillText(truncateText(ctx, g.def.name, gCardW - 108), gx + 40, gy + 8);
                ctx.fillStyle = '#94a3b8';
                ctx.font = '600 10px Consolas, monospace';
                const sub = g.type === 'weapon' ? `${g.def.dmg} DMG`
                    : (g.type === 'armor' ? `${g.def.defense} DEF` : `T${g.def.tier} Pwr ${g.def.power}`);
                ctx.fillText(sub, gx + 40, gy + 26);

                drawButton(ctx, ui, gx + gCardW - 64, gy + 11, 56, 24, g.equipped ? 'Eq ✓' : 'Equip', (act) => {
                    if (typeof act.sendPacket === 'function') {
                        act.sendPacket({ type: 'equip_item', itemType: g.type, itemId: g.def.id });
                    }
                    if (typeof act.playClickSound === 'function') act.playClickSound();
                }, {
                    bg: g.equipped ? '#14532d' : '#0ea5e9',
                    hoverBg: '#38bdf8',
                    border: g.equipped ? '#22c55e' : '#38bdf8',
                    color: g.equipped ? '#86efac' : '#06121e',
                    font: '700 10.5px Consolas, monospace',
                    radius: 6,
                    disabled: g.equipped
                });
            }
        }

        cy += gearRows * 52 + 12;
        ctx.fillStyle = '#94a3b8';
        ctx.font = '700 11px Consolas, monospace';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(`MATERIALS, ORES, WOOD & RELICS (${matEntries.length})`, viewX, cy);
        cy += 22;

        if (matEntries.length === 0) {
            ctx.fillStyle = '#64748b';
            ctx.font = '500 12.5px Inter, Segoe UI, sans-serif';
            ctx.fillText('Your material pouch is empty. Mine ores, chop trees, or defeat monsters!', viewX + 4, cy + 10);
        } else {
            const mGap = 8;
            const mCardW = (contentW - mGap * 2) / 3;
            for (let i = 0; i < matEntries.length; i += 1) {
                const m = matEntries[i];
                const mx2 = viewX + (i % 3) * (mCardW + mGap);
                const my2 = cy + Math.floor(i / 3) * 60;
                if (my2 + 54 < viewY - 8 || my2 > viewY + viewH + 8) continue;

                drawPanel(ctx, mx2, my2, mCardW, 54, {
                    bg: '#101a2e',
                    border: m.def.category === 'relic' ? '#fbbf24' : '#26344d',
                    radius: 8
                });
                drawMaterialIcon(ctx, mx2 + 22, my2 + 27, 13, m.def);
                ctx.fillStyle = '#f8fafc';
                ctx.font = '600 11.5px Inter, Segoe UI, sans-serif';
                ctx.textAlign = 'left';
                ctx.textBaseline = 'top';
                ctx.fillText(truncateText(ctx, m.def.name, mCardW - 44), mx2 + 40, my2 + 8);
                ctx.fillStyle = '#38bdf8';
                ctx.font = '700 11px Consolas, monospace';
                ctx.fillText(`x${m.qty}`, mx2 + 40, my2 + 28);
                ctx.fillStyle = '#fbbf24';
                ctx.textAlign = 'right';
                ctx.fillText(`${m.def.sellPrice || 0}G`, mx2 + mCardW - 8, my2 + 28);
            }
        }
        popClip(ctx, ui);
        drawScrollbar(ctx, viewX + viewW - 5, viewY, viewH, ui.scrollY, maxScroll);
    }

    function drawInventoryBuildTab(ctx, ui, me, x, y, w, h) {
        const gd = GD();
        const leftW = Math.round(w * 0.64);
        const rightX = x + leftW + 14;
        const rightW = w - leftW - 14;
        const weapon = gd.WEAPONS[me.weapon || 'basic_sword'] || gd.WEAPONS.basic_sword;
        const armor = gd.ARMORS[me.armor || 'none'] || gd.ARMORS.none;
        const wEnch = me.enchantment ? gd.ENCHANTMENTS[me.enchantment] : null;
        const aEnch = me.armorEnchantment ? gd.ARMOR_ENCHANTMENTS[me.armorEnchantment] : null;
        const sock = getSocketedRunes(me);
        const availRunes = getAvailableRuneCounts(me);

        // --- LEFT SIDE: Weapon & Armor Build Cards + Interactive Picker ---
        const pickerOpen = Boolean(ui.selectedBuildSlot);
        const cardH = pickerOpen
            ? clamp(Math.floor((h - 152) / 2), 138, 168)
            : clamp(Math.floor((h - 36) / 2), 180, 226);

        function drawGearBuildCard(cy, target, gearDef, gearType, enchDef, runeIds) {
            drawPanel(ctx, x, cy, leftW, cardH, {
                bg: 'rgba(15, 23, 42, 0.80)',
                border: target === 'weapon' ? '#f97316' : '#38bdf8',
                lineWidth: 1.5,
                radius: 12
            });

            // Header row
            drawItemPreviewIcon(ctx, x + 32, cy + 32, 20, gearType, gearDef, ui.time);
            ctx.fillStyle = target === 'weapon' ? '#fb923c' : '#38bdf8';
            ctx.font = '700 10px Consolas, monospace';
            ctx.textAlign = 'left';
            ctx.textBaseline = 'top';
            ctx.fillText(target === 'weapon' ? 'EQUIPPED WEAPON BUILD' : 'EQUIPPED ARMOR BUILD', x + 60, cy + 10);

            ctx.fillStyle = '#f8fafc';
            ctx.font = '700 16px Inter, Segoe UI, sans-serif';
            ctx.fillText(gearDef ? gearDef.name : 'None', x + 60, cy + 24);

            // Craft Effect pill
            const ce = gearDef && gearDef.craftEffect;
            const ceX = x + 60;
            const ceY = cy + 47;
            if (ce) {
                ctx.fillStyle = '#fde68a';
                ctx.font = '600 11.5px Inter, Segoe UI, sans-serif';
                ctx.fillText(`★ Craft Effect (${ce.name}): ${truncateText(ctx, ce.desc, leftW - 190)}`, ceX, ceY);
            } else {
                ctx.fillStyle = '#64748b';
                ctx.font = '500 11.5px Inter, Segoe UI, sans-serif';
                ctx.fillText('Craft Effect: None (Forge special-ore gear for innate perks!)', ceX, ceY);
            }

            // Enchantment Slot + 2 Rune Sockets side-by-side
            const rowY = cy + 72;
            const rowH = cardH - 84;
            const enchW = Math.round((leftW - 36) * 0.40);
            const runeW = Math.floor((leftW - 36 - enchW - 16) / 2);

            // Enchantment selector box
            const enchSel = ui.selectedBuildSlot && ui.selectedBuildSlot.target === target && ui.selectedBuildSlot.kind === 'enchant';
            const enchHov = drawHitZone(ui, x + 12, rowY, enchW, rowH, () => {
                ui.selectedBuildSlot = enchSel ? null : { target, kind: 'enchant' };
                ui.secondaryScrollY = 0;
            });
            drawPanel(ctx, x + 12, rowY, enchW, rowH, {
                bg: enchSel ? '#1e1b4b' : (enchHov ? '#16223c' : '#0c1426'),
                border: enchSel ? '#fbbf24' : (enchDef ? enchDef.color : '#2b3954'),
                lineWidth: enchSel ? 2 : 1.3,
                radius: 9
            });
            ctx.fillStyle = '#94a3b8';
            ctx.font = '700 9.5px Consolas, monospace';
            ctx.textAlign = 'left';
            ctx.textBaseline = 'top';
            ctx.fillText(target === 'weapon' ? 'WEAPON ENCHANTMENT' : 'ARMOR ENCHANTMENT', x + 22, rowY + 8);

            if (enchDef) {
                ctx.fillStyle = enchDef.color || '#c084fc';
                ctx.font = '700 13px Inter, Segoe UI, sans-serif';
                ctx.fillText(truncateText(ctx, enchDef.name, enchW - 20), x + 22, rowY + 24);
                ctx.fillStyle = '#cbd5e1';
                ctx.font = '500 10.5px Inter, Segoe UI, sans-serif';
                const lines = wrapText(ctx, enchDef.desc, enchW - 20, 2);
                for (let li = 0; li < lines.length; li += 1) {
                    ctx.fillText(lines[li], x + 22, rowY + 43 + li * 14);
                }
            } else {
                ctx.fillStyle = '#64748b';
                ctx.font = '600 12px Inter, Segoe UI, sans-serif';
                ctx.fillText('+ Select Enchant', x + 22, rowY + 32);
            }

            // 2 Rune Sockets
            for (let sIdx = 0; sIdx < 2; sIdx += 1) {
                const rx = x + 12 + enchW + 8 + sIdx * (runeW + 8);
                const rId = runeIds[sIdx] || null;
                const rune = rId ? gd.RUNES[rId] : null;
                const rSel = ui.selectedBuildSlot &&
                    ui.selectedBuildSlot.target === target &&
                    ui.selectedBuildSlot.kind === 'rune' &&
                    ui.selectedBuildSlot.slotIndex === sIdx;

                const rHov = drawHitZone(ui, rx, rowY, runeW, rowH, () => {
                    ui.selectedBuildSlot = rSel ? null : { target, kind: 'rune', slotIndex: sIdx };
                    ui.secondaryScrollY = 0;
                });

                drawPanel(ctx, rx, rowY, runeW, rowH, {
                    bg: rSel ? '#192a4a' : (rHov ? '#16223c' : '#0c1426'),
                    border: rSel ? '#fbbf24' : (rune ? rune.color : '#2b3954'),
                    lineWidth: rSel ? 2 : 1.3,
                    radius: 9
                });

                ctx.fillStyle = '#94a3b8';
                ctx.font = '700 9px Consolas, monospace';
                ctx.textAlign = 'left';
                ctx.textBaseline = 'top';
                ctx.fillText(`RUNE SOCKET ${sIdx + 1}`, rx + 10, rowY + 8);

                if (rune) {
                    drawRuneIcon(ctx, rx + 26, rowY + 46, 15, rune, ui.time);
                    ctx.fillStyle = rune.color;
                    ctx.font = '700 11.5px Inter, Segoe UI, sans-serif';
                    ctx.fillText(truncateText(ctx, rune.name.replace('Rune of ', ''), runeW - 52), rx + 46, rowY + 29);
                    ctx.fillStyle = '#cbd5e1';
                    ctx.font = '500 10px Inter, Segoe UI, sans-serif';
                    const rLines = wrapText(ctx, rune.desc, runeW - 52, 2);
                    for (let li = 0; li < rLines.length; li += 1) {
                        ctx.fillText(rLines[li], rx + 46, rowY + 45 + li * 13);
                    }
                } else {
                    ctx.fillStyle = '#64748b';
                    ctx.font = '600 12px Inter, Segoe UI, sans-serif';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText('+ Socket Rune', rx + runeW / 2, rowY + rowH / 2 + 6);
                }
            }
        }

        drawGearBuildCard(y, 'weapon', weapon, 'weapon', wEnch, sock.weapon);
        drawGearBuildCard(y + cardH + 10, 'armor', armor, 'armor', aEnch, sock.armor);

        // --- INTERACTIVE PICKER TRAY (when a socket or enchant slot is selected) ---
        if (pickerOpen) {
            const pickY = y + (cardH + 10) * 2;
            const pickH = y + h - pickY;
            const sel = ui.selectedBuildSlot;
            drawPanel(ctx, x, pickY, leftW, pickH, { bg: '#0e182e', border: '#fbbf24', lineWidth: 1.6, radius: 11 });

            if (sel.kind === 'enchant') {
                const isWeapon = sel.target === 'weapon';
                const ownedList = isWeapon
                    ? (Array.isArray(me.ownedEnchantments) ? me.ownedEnchantments : [])
                    : (Array.isArray(me.ownedArmorEnchantments) ? me.ownedArmorEnchantments : []);
                const dict = isWeapon ? gd.ENCHANTMENTS : gd.ARMOR_ENCHANTMENTS;
                const currentId = isWeapon ? me.enchantment : me.armorEnchantment;
                const itemType = isWeapon ? 'enchantment' : 'armor_enchantment';

                ctx.fillStyle = '#fde68a';
                ctx.font = '700 11px Consolas, monospace';
                ctx.textAlign = 'left';
                ctx.textBaseline = 'top';
                ctx.fillText(`SELECT ${isWeapon ? 'WEAPON' : 'ARMOR'} ENCHANTMENT`, x + 12, pickY + 9);

                if (currentId) {
                    drawButton(ctx, ui, x + leftW - 96, pickY + 6, 84, 22, 'Unequip', (act) => {
                        if (typeof act.sendPacket === 'function') {
                            act.sendPacket({ type: 'equip_item', itemType, itemId: null });
                        }
                        ui.selectedBuildSlot = null;
                    }, { bg: '#451a1a', hoverBg: '#991b1b', border: '#ef4444', font: '700 10.5px Consolas, monospace', radius: 6 });
                }

                const listY = pickY + 34;
                const listH = pickH - 42;
                if (ownedList.length === 0) {
                    ctx.fillStyle = '#64748b';
                    ctx.font = '500 12.5px Inter, Segoe UI, sans-serif';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText('No enchantments owned yet — visit Zeminia in the Arcane Tower!', x + leftW / 2, listY + listH / 2);
                } else {
                    const cols = 3;
                    const gap = 8;
                    const cw = (leftW - 24 - gap * (cols - 1)) / cols;
                    const ch = 54;
                    const maxSc = Math.max(0, Math.ceil(ownedList.length / cols) * (ch + gap) - listH);
                    registerScrollArea(ui, x + 10, listY, leftW - 20, listH, 'secondaryScrollY', maxSc);
                    pushClip(ctx, ui, x + 10, listY, leftW - 20, listH);
                    for (let i = 0; i < ownedList.length; i += 1) {
                        const ed = dict[ownedList[i]];
                        if (!ed) continue;
                        const ex = x + 12 + (i % cols) * (cw + gap);
                        const ey2 = listY + Math.floor(i / cols) * (ch + gap) - ui.secondaryScrollY;
                        const active = currentId === ed.id;
                        drawButton(ctx, ui, ex, ey2, cw, ch, '', (act) => {
                            if (typeof act.sendPacket === 'function') {
                                act.sendPacket({ type: 'equip_item', itemType, itemId: ed.id });
                            }
                            if (typeof act.playClickSound === 'function') act.playClickSound();
                            ui.selectedBuildSlot = null;
                        }, {
                            bg: active ? '#1e293b' : '#111c33',
                            hoverBg: '#1c2d4d',
                            border: active ? '#34d399' : ed.color,
                            radius: 8
                        });
                        ctx.fillStyle = ed.color;
                        ctx.font = '700 12px Inter, Segoe UI, sans-serif';
                        ctx.textAlign = 'left';
                        ctx.textBaseline = 'top';
                        ctx.fillText(truncateText(ctx, ed.name, cw - 16), ex + 8, ey2 + 8);
                        ctx.fillStyle = '#cbd5e1';
                        ctx.font = '500 10px Inter, Segoe UI, sans-serif';
                        ctx.fillText(truncateText(ctx, ed.desc, cw - 16), ex + 8, ey2 + 28);
                    }
                    popClip(ctx, ui);
                }
            } else {
                // Rune socket picker
                const currentRune = sel.target === 'weapon' ? sock.weapon[sel.slotIndex] : sock.armor[sel.slotIndex];
                ctx.fillStyle = '#fde68a';
                ctx.font = '700 11px Consolas, monospace';
                ctx.textAlign = 'left';
                ctx.textBaseline = 'top';
                ctx.fillText(`SOCKET RUNE INTO ${sel.target.toUpperCase()} SLOT ${sel.slotIndex + 1}`, x + 12, pickY + 9);

                if (currentRune) {
                    drawButton(ctx, ui, x + leftW - 96, pickY + 6, 84, 22, 'Unsocket', (act) => {
                        if (typeof act.sendPacket === 'function') {
                            act.sendPacket({ type: 'equip_rune', target: sel.target, slotIndex: sel.slotIndex, runeId: null });
                        }
                        if (typeof act.playClickSound === 'function') act.playClickSound();
                        ui.selectedBuildSlot = null;
                    }, { bg: '#451a1a', hoverBg: '#991b1b', border: '#ef4444', font: '700 10.5px Consolas, monospace', radius: 6 });
                }

                const availableIds = Object.keys(availRunes).filter((rid) => availRunes[rid] > 0 && gd.RUNES[rid]);
                const listY = pickY + 34;
                const listH = pickH - 42;
                if (availableIds.length === 0) {
                    ctx.fillStyle = '#64748b';
                    ctx.font = '500 12.5px Inter, Segoe UI, sans-serif';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText('No spare runes available — buy from Lyra, craft, or slay Bosses!', x + leftW / 2, listY + listH / 2);
                } else {
                    const cols = 3;
                    const gap = 8;
                    const cw = (leftW - 24 - gap * (cols - 1)) / cols;
                    const ch = 54;
                    const maxSc = Math.max(0, Math.ceil(availableIds.length / cols) * (ch + gap) - listH);
                    registerScrollArea(ui, x + 10, listY, leftW - 20, listH, 'secondaryScrollY', maxSc);
                    pushClip(ctx, ui, x + 10, listY, leftW - 20, listH);
                    for (let i = 0; i < availableIds.length; i += 1) {
                        const rid = availableIds[i];
                        const rune = gd.RUNES[rid];
                        const rx2 = x + 12 + (i % cols) * (cw + gap);
                        const ry2 = listY + Math.floor(i / cols) * (ch + gap) - ui.secondaryScrollY;
                        drawButton(ctx, ui, rx2, ry2, cw, ch, '', (act) => {
                            if (typeof act.sendPacket === 'function') {
                                act.sendPacket({ type: 'equip_rune', target: sel.target, slotIndex: sel.slotIndex, runeId: rid });
                            }
                            if (typeof act.playClickSound === 'function') act.playClickSound();
                            ui.selectedBuildSlot = null;
                        }, { bg: '#111c33', hoverBg: '#1c2d4d', border: rune.color, radius: 8 });
                        drawRuneIcon(ctx, rx2 + 20, ry2 + 27, 13, rune, ui.time);
                        ctx.fillStyle = rune.color;
                        ctx.font = '700 11.5px Inter, Segoe UI, sans-serif';
                        ctx.textAlign = 'left';
                        ctx.textBaseline = 'top';
                        ctx.fillText(truncateText(ctx, rune.name.replace('Rune of ', ''), cw - 66), rx2 + 38, ry2 + 8);
                        ctx.fillStyle = '#94a3b8';
                        ctx.font = '700 10px Consolas, monospace';
                        ctx.textAlign = 'right';
                        ctx.fillText(`x${availRunes[rid]}`, rx2 + cw - 7, ry2 + 9);
                        ctx.fillStyle = '#cbd5e1';
                        ctx.font = '500 9.5px Inter, Segoe UI, sans-serif';
                        ctx.textAlign = 'left';
                        ctx.fillText(truncateText(ctx, rune.desc, cw - 44), rx2 + 38, ry2 + 27);
                    }
                    popClip(ctx, ui);
                }
            }
        } else {
            ctx.fillStyle = '#64748b';
            ctx.font = '500 12px Inter, Segoe UI, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('Click any Enchantment slot or Rune Socket above to customize your build!', x + leftW / 2, y + h - 14);
        }

        // --- RIGHT SIDE: Live Total Build Stats Summary ---
        drawPanel(ctx, rightX, y, rightW, h, { bg: 'rgba(15, 23, 42, 0.84)', border: '#312e81', radius: 12 });
        const stats = computeBuildStats(me);

        ctx.fillStyle = '#fde68a';
        ctx.font = '700 12px Consolas, monospace';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText('✦ TOTAL BUILD STATS', rightX + 14, y + 12);

        const rows = [
            { k: 'Melee Damage', v: `${stats.effectiveMeleeDmg} (${stats.meleeDmgMult.toFixed(2)}x)`, c: '#f87171' },
            { k: 'Spell Power', v: `${stats.spellDmgMult.toFixed(2)}x`, c: '#c084fc' },
            { k: 'Defense / DR', v: `${stats.defense} DEF • ${Math.round(stats.dmgReductionPct * 100)}%`, c: '#94a3b8' },
            { k: 'Max HP / Regen', v: `${fmtNum(stats.maxHp)} • +${stats.hpRegen}/s`, c: '#4ade80' },
            { k: 'Max Mana / Regen', v: `${fmtNum(stats.maxMana)} • +${stats.manaRegen}/s`, c: '#38bdf8' },
            { k: 'Move Speed', v: `${Math.round(stats.moveSpeedMult * 100)}%`, c: '#67e8f9' },
            { k: 'Crit Chance', v: `${Math.round(stats.critChance * 100)}%`, c: '#fb923c' },
            { k: 'Gather Power', v: `${Math.round(stats.gatherPowerMult * 100)}%${stats.bonusGatherDrop > 0 ? ` (+${stats.bonusGatherDrop})` : ''}`, c: '#34d399' },
            { k: 'Gold / Luck', v: `${Math.round(stats.goldMult * 100)}% • ${fmtPct(stats.dropLuckPct)}`, c: '#fbbf24' }
        ];

        let sy = y + 36;
        for (let i = 0; i < rows.length; i += 1) {
            const r = rows[i];
            drawPanel(ctx, rightX + 10, sy, rightW - 20, 28, { bg: '#0c1426', border: '#1e293b', radius: 6 });
            ctx.fillStyle = '#94a3b8';
            ctx.font = '600 11px Inter, Segoe UI, sans-serif';
            ctx.textAlign = 'left';
            ctx.textBaseline = 'middle';
            ctx.fillText(r.k, rightX + 18, sy + 14.5);
            ctx.fillStyle = r.c;
            ctx.font = '700 11.5px Consolas, monospace';
            ctx.textAlign = 'right';
            ctx.fillText(r.v, rightX + rightW - 18, sy + 14.5);
            sy += 32;
        }

        // Active Build Perks list
        sy += 8;
        ctx.fillStyle = '#94a3b8';
        ctx.font = '700 10.5px Consolas, monospace';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText('ACTIVE SYNERGY PERKS', rightX + 14, sy);
        sy += 18;

        if (stats.perks.length === 0) {
            ctx.fillStyle = '#475569';
            ctx.font = '500 11.5px Inter, Segoe UI, sans-serif';
            ctx.fillText('None active yet. Forge special-ore gear or enchant!', rightX + 14, sy + 4);
        } else {
            for (let i = 0; i < stats.perks.length && sy + 32 <= y + h - 8; i += 1) {
                const p = stats.perks[i];
                drawPanel(ctx, rightX + 10, sy, rightW - 20, 34, { bg: '#101b33', border: p.color, lineWidth: 1, radius: 7 });
                ctx.fillStyle = p.color;
                ctx.font = '700 11px Inter, Segoe UI, sans-serif';
                ctx.textAlign = 'left';
                ctx.textBaseline = 'top';
                ctx.fillText(p.label, rightX + 18, sy + 5);
                ctx.fillStyle = '#cbd5e1';
                ctx.font = '500 10px Inter, Segoe UI, sans-serif';
                ctx.fillText(truncateText(ctx, p.desc, rightW - 36), rightX + 18, sy + 19);
                sy += 38;
            }
        }
    }

    function drawInventoryCraftTab(ctx, ui, me, x, y, w, h) {
        const gd = GD();
        // Category filter strip
        let fx = x;
        for (let i = 0; i < CRAFT_CATS.length; i += 1) {
            const c = CRAFT_CATS[i];
            const active = ui.craftCategory === c.id;
            ctx.font = '700 11.5px Inter, Segoe UI, sans-serif';
            const fw = Math.max(66, ctx.measureText(c.label).width + 22);
            drawButton(ctx, ui, fx, y, fw, 28, c.label, () => {
                ui.craftCategory = c.id;
                ui.scrollY = 0;
            }, {
                bg: active ? '#0ea5e9' : '#162033',
                hoverBg: '#1e3a5f',
                border: active ? '#7dd3fc' : '#26344d',
                color: active ? '#06121e' : '#e2e8f0',
                font: '700 11.5px Inter, Segoe UI, sans-serif',
                radius: 7
            });
            fx += fw + 6;
        }

        const recipes = (gd.CRAFTING_RECIPES || []).filter((r) =>
            ui.craftCategory === 'all' || r.category === ui.craftCategory
        );
        if (!ui.selectedRecipeId || !recipes.some((r) => r.id === ui.selectedRecipeId)) {
            ui.selectedRecipeId = recipes[0] ? recipes[0].id : null;
        }

        const splitY = y + 36;
        const splitH = h - 36;
        const leftW = Math.round(w * 0.50);
        const rightX = x + leftW + 14;
        const rightW = w - leftW - 14;

        // Left: Scrollable Recipe List
        drawPanel(ctx, x, splitY, leftW, splitH, { bg: 'rgba(15, 23, 42, 0.72)', border: '#243147', radius: 11 });
        const listX = x + 10;
        const listY = splitY + 10;
        const listW = leftW - 20;
        const listH = splitH - 20;
        const rowH = 54;
        const gap = 7;
        const maxScroll = Math.max(0, recipes.length * (rowH + gap) - listH);
        registerScrollArea(ui, listX, listY, listW, listH, 'scrollY', maxScroll);

        pushClip(ctx, ui, listX, listY, listW, listH);
        const contentW = listW - (maxScroll > 0 ? 12 : 0);
        for (let i = 0; i < recipes.length; i += 1) {
            const rec = recipes[i];
            const ry = listY + i * (rowH + gap) - ui.scrollY;
            if (ry + rowH < listY - 8 || ry > listY + listH + 8) continue;

            const def = gd.getItemDef(rec.outputType, rec.outputId);
            const craftable = canCraftRecipe(me, rec);
            const owned = isRecipeOutputOwned(me, rec);
            const isSel = ui.selectedRecipeId === rec.id;

            const hovered = drawHitZone(ui, listX, ry, contentW, rowH, () => {
                ui.selectedRecipeId = rec.id;
            });

            drawPanel(ctx, listX, ry, contentW, rowH, {
                bg: isSel ? '#192a4a' : (craftable ? 'rgba(20, 83, 45, 0.30)' : (hovered ? '#162238' : '#10192b')),
                border: isSel ? '#fbbf24' : (craftable ? '#22c55e' : '#26344d'),
                lineWidth: isSel ? 1.8 : 1.2,
                radius: 8
            });

            drawItemPreviewIcon(ctx, listX + 26, ry + rowH / 2, 16, rec.outputType, def, ui.time);

            ctx.fillStyle = '#f8fafc';
            ctx.font = '700 13px Inter, Segoe UI, sans-serif';
            ctx.textAlign = 'left';
            ctx.textBaseline = 'top';
            const outLabel = (def ? def.name : rec.outputId) + (rec.outputQty > 1 ? ` x${rec.outputQty}` : '');
            ctx.fillText(truncateText(ctx, outLabel, contentW - 140), listX + 50, ry + 10);

            ctx.fillStyle = '#94a3b8';
            ctx.font = '600 10.5px Consolas, monospace';
            const ceTxt = def && def.craftEffect ? `★ ${def.craftEffect.name}` : rec.category.toUpperCase();
            ctx.fillText(truncateText(ctx, `${ceTxt} • ${rec.goldCost || 0}G`, contentW - 140), listX + 50, ry + 30);

            if (owned) {
                drawBadge(ctx, listX + contentW - 64, ry + 18, 'OWNED', '#94a3b8', '#1e293b');
            } else if (craftable) {
                drawBadge(ctx, listX + contentW - 82, ry + 18, 'CRAFTABLE', '#4ade80', '#052e16');
            } else {
                drawBadge(ctx, listX + contentW - 72, ry + 18, 'MISSING', '#64748b', '#0f172a');
            }
        }
        popClip(ctx, ui);
        drawScrollbar(ctx, listX + listW - 5, listY, listH, ui.scrollY, maxScroll);

        // Right: Selected Recipe Details + Requirements + Craft Button
        drawPanel(ctx, rightX, splitY, rightW, splitH, { bg: 'rgba(15, 23, 42, 0.84)', border: '#2c3d5e', radius: 11 });
        const selRec = recipes.find((r) => r.id === ui.selectedRecipeId);
        if (!selRec) return;

        const outDef = gd.getItemDef(selRec.outputType, selRec.outputId);
        const craftable = canCraftRecipe(me, selRec);
        const alreadyOwned = isRecipeOutputOwned(me, selRec);

        drawPanel(ctx, rightX + 14, splitY + 14, 58, 58, { bg: '#0c1426', border: '#38bdf8', radius: 10 });
        drawItemPreviewIcon(ctx, rightX + 43, splitY + 43, 22, selRec.outputType, outDef, ui.time);

        ctx.fillStyle = '#f8fafc';
        ctx.font = '700 17px Inter, Segoe UI, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        const title = (outDef ? outDef.name : selRec.outputId) + (selRec.outputQty > 1 ? ` x${selRec.outputQty}` : '');
        ctx.fillText(truncateText(ctx, title, rightW - 96), rightX + 82, splitY + 16);

        // Output primary stat line
        let statLine = '';
        if (selRec.outputType === 'weapon' && outDef) statLine = `Tier ${outDef.tier} Weapon • ${outDef.dmg} DMG • Reach ${outDef.reach}`;
        else if (selRec.outputType === 'armor' && outDef) statLine = `Tier ${outDef.tier} Armor • ${outDef.defense} DEF • +${outDef.maxHpBonus} HP`;
        else if (selRec.outputType === 'tool' && outDef) statLine = `Tier ${outDef.tier} ${outDef.toolType} • Power ${outDef.power}`;
        else if (outDef) statLine = outDef.desc || '';
        ctx.fillStyle = '#38bdf8';
        ctx.font = '600 11.5px Consolas, monospace';
        ctx.fillText(truncateText(ctx, statLine, rightW - 96), rightX + 82, splitY + 40);

        let dy = splitY + 84;
        if (outDef && outDef.desc) {
            ctx.fillStyle = '#cbd5e1';
            ctx.font = '500 12px Inter, Segoe UI, sans-serif';
            const lines = wrapText(ctx, outDef.desc, rightW - 32, 2);
            for (let i = 0; i < lines.length; i += 1) {
                ctx.fillText(lines[i], rightX + 16, dy + i * 16);
            }
            dy += lines.length * 16 + 8;
        }

        // Craft Effect preview box
        if (outDef && outDef.craftEffect) {
            drawPanel(ctx, rightX + 14, dy, rightW - 28, 48, {
                bg: 'rgba(251, 191, 36, 0.10)',
                border: '#f59e0b',
                radius: 8
            });
            ctx.fillStyle = '#fde68a';
            ctx.font = '700 11.5px Inter, Segoe UI, sans-serif';
            ctx.fillText(`★ CRAFT EFFECT: ${outDef.craftEffect.name}`, rightX + 24, dy + 8);
            ctx.fillStyle = '#fef3c7';
            ctx.font = '500 11px Inter, Segoe UI, sans-serif';
            ctx.fillText(truncateText(ctx, outDef.craftEffect.desc, rightW - 48), rightX + 24, dy + 26);
            dy += 58;
        }

        // Materials Required (have / need) + Gold Cost
        ctx.fillStyle = '#94a3b8';
        ctx.font = '700 11px Consolas, monospace';
        ctx.fillText('REQUIRED MATERIALS', rightX + 16, dy);
        dy += 18;

        const mats = me.materials || {};
        const reqKeys = Object.keys(selRec.materials || {});
        const matRowH = reqKeys.length >= 4 ? 25 : 30;
        const matStep = matRowH + 4;
        for (let i = 0; i < reqKeys.length; i += 1) {
            const mid = reqKeys[i];
            const need = selRec.materials[mid];
            const have = Number(mats[mid]) || 0;
            const mdef = gd.MATERIALS[mid];
            const ok = have >= need;

            drawPanel(ctx, rightX + 14, dy, rightW - 28, matRowH, { bg: '#0c1426', border: ok ? '#14532d' : '#451a1a', radius: 6 });
            drawMaterialIcon(ctx, rightX + 30, dy + matRowH / 2, 8.5, mdef);
            ctx.fillStyle = '#e2e8f0';
            ctx.font = '600 11.5px Inter, Segoe UI, sans-serif';
            ctx.textAlign = 'left';
            ctx.textBaseline = 'middle';
            ctx.fillText(mdef ? mdef.name : mid, rightX + 46, dy + matRowH / 2 + 0.5);

            ctx.fillStyle = ok ? '#4ade80' : '#f87171';
            ctx.font = '700 11.5px Consolas, monospace';
            ctx.textAlign = 'right';
            ctx.fillText(`${have} / ${need}`, rightX + rightW - 24, dy + matRowH / 2 + 0.5);
            dy += matStep;
        }

        // Gold row
        const goldNeed = selRec.goldCost || 0;
        const goldOk = (Number(me.gold) || 0) >= goldNeed;
        drawPanel(ctx, rightX + 14, dy, rightW - 28, matRowH, { bg: '#0c1426', border: goldOk ? '#713f12' : '#451a1a', radius: 6 });
        drawGoldCoin(ctx, rightX + 30, dy + matRowH / 2, 6.5);
        ctx.fillStyle = '#e2e8f0';
        ctx.font = '600 11.5px Inter, Segoe UI, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText('Gold Fee', rightX + 46, dy + matRowH / 2 + 0.5);
        ctx.fillStyle = goldOk ? '#fbbf24' : '#f87171';
        ctx.font = '700 11.5px Consolas, monospace';
        ctx.textAlign = 'right';
        ctx.fillText(`${fmtNum(me.gold)} / ${fmtNum(goldNeed)} G`, rightX + rightW - 24, dy + matRowH / 2 + 0.5);

        // Craft button
        const canDo = craftable && !alreadyOwned;
        const btnLabel = alreadyOwned ? 'Already Owned ✓' : (craftable ? `⚒ Craft ${outDef ? outDef.name : 'Item'}` : 'Missing Materials / Gold');
        drawButton(ctx, ui, rightX + 14, splitY + splitH - 52, rightW - 28, 40, btnLabel, (act) => {
            if (typeof act.sendPacket === 'function') {
                act.sendPacket({ type: 'craft_item', recipeId: selRec.id });
            }
            if (typeof act.playBuySound === 'function') act.playBuySound();
        }, {
            bg: canDo ? '#22c55e' : '#1e293b',
            hoverBg: '#4ade80',
            border: canDo ? '#22c55e' : '#334155',
            color: canDo ? '#052e16' : '#64748b',
            font: '700 14px Inter, Segoe UI, sans-serif',
            disabled: !canDo
        });
    }

    // =========================================================
    // 10. MODAL 3: PANNABLE RADIAL SKILL TREE (17 NODES)
    // =========================================================

    function drawSkillsModal(ctx, width, height, ui, state) {
        const gd = GD();
        const me = getPlayer(state);
        const mw = Math.min(890, width - 36);
        const mh = Math.min(600, height - 36);
        const mx = Math.round((width - mw) / 2);
        const my = Math.round((height - mh) / 2);
        ui._modalRect = { x: mx, y: my, w: mw, h: mh };

        const skills = me.skills || {};
        const sp = Math.max(0, Number(me.sp !== undefined ? me.sp : me.skillPoints) || 0);
        const lvl = Math.max(1, Number(me.level) || 1);

        drawPanel(ctx, mx, my, mw, mh, { bg: '#0a1020', border: '#fbbf24', lineWidth: 1.8, radius: 14 });

        // Header
        ctx.fillStyle = '#fde68a';
        ctx.font = '700 18px Inter, Segoe UI, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText('★ SKILL TREE', mx + 20, my + 28);

        drawBadge(ctx, mx + 156, my + 19, `LEVEL ${lvl}`, '#e2e8f0', '#1e293b');
        drawBadge(ctx, mx + 236, my + 19, `AVAILABLE SP: ${sp}`, sp > 0 ? '#fbbf24' : '#94a3b8', sp > 0 ? '#3b2d0c' : '#1e293b');

        drawButton(ctx, ui, mx + mw - 154, my + 14, 98, 28, 'Center View', () => {
            ui.skillCam.x = 0;
            ui.skillCam.y = 0;
        }, { bg: '#162033', hoverBg: '#1e3a5f', font: '600 12px Inter, sans-serif', radius: 7 });

        drawButton(ctx, ui, mx + mw - 44, my + 14, 30, 28, '✕', (act) => {
            closeModal(ui);
            if (typeof act.closeModal === 'function') act.closeModal();
        }, { bg: '#1e293b', hoverBg: '#7f1d1d', hoverBorder: '#ef4444', radius: 7 });

        // Clipped Pannable Tree Viewport
        const vx = mx + 14;
        const vy = my + 54;
        const vw = mw - 28;
        const vh = mh - 88;
        ui._skillViewport = { x: vx, y: vy, w: vw, h: vh };

        drawPanel(ctx, vx, vy, vw, vh, { bg: '#070c18', border: '#1e293b', radius: 10 });
        pushClip(ctx, ui, vx, vy, vw, vh);

        const originX = vx + vw / 2 + ui.skillCam.x;
        const originY = vy + vh / 2 + ui.skillCam.y;

        // Subtle radial rings & background grid
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.06)';
        ctx.lineWidth = 1;
        for (let rad = 110; rad <= 360; rad += 110) {
            ctx.beginPath();
            ctx.arc(originX, originY, rad, 0, Math.PI * 2);
            ctx.stroke();
        }

        // Cardinal Branch Labels
        ctx.font = '800 13px Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = 'rgba(239, 68, 68, 0.55)';
        ctx.fillText('▲ POWER', originX, originY - 385);
        ctx.fillStyle = 'rgba(34, 197, 94, 0.55)';
        ctx.fillText('▼ HEALTH', originX, originY + 385);
        ctx.fillStyle = 'rgba(56, 189, 248, 0.55)';
        ctx.fillText('◀ MOBILITY', originX - 405, originY);
        ctx.fillStyle = 'rgba(168, 85, 247, 0.55)';
        ctx.fillText('MANA ▶', originX + 405, originY);

        const nodes = gd.SKILL_TREE || [];
        const byId = gd.SKILL_TREE_BY_ID || {};

        // 1) Draw glowing connector lines first
        for (let i = 0; i < nodes.length; i += 1) {
            const node = nodes[i];
            if (!node.parentId || !byId[node.parentId]) continue;
            const parent = byId[node.parentId];
            const nx = originX + node.x;
            const ny = originY + node.y;
            const px = originX + parent.x;
            const py = originY + parent.y;
            const pLvl = Number(skills[parent.id]) || 0;
            const nLvl = Number(skills[node.id]) || 0;

            ctx.save();
            ctx.beginPath();
            ctx.moveTo(px, py);
            ctx.lineTo(nx, ny);
            if (nLvl > 0) {
                ctx.strokeStyle = node.color || '#fbbf24';
                ctx.lineWidth = 3.5;
                ctx.shadowColor = node.color || '#fbbf24';
                ctx.shadowBlur = 10;
            } else if (pLvl > 0) {
                ctx.strokeStyle = 'rgba(148, 163, 184, 0.55)';
                ctx.lineWidth = 2.2;
            } else {
                ctx.setLineDash([5, 5]);
                ctx.strokeStyle = 'rgba(71, 85, 105, 0.45)';
                ctx.lineWidth = 1.6;
            }
            ctx.stroke();
            ctx.restore();
        }

        // 2) Draw 17 radial nodes
        let hoveredNode = null;
        const nodeR = 27;
        for (let i = 0; i < nodes.length; i += 1) {
            const node = nodes[i];
            const nx = originX + node.x;
            const ny = originY + node.y;
            const curLvl = Number(skills[node.id]) || 0;
            const parentUnlocked = !node.parentId || (Number(skills[node.parentId]) || 0) >= 1;
            const maxed = curLvl >= node.maxLvl;
            const canBuy = parentUnlocked && !maxed && sp >= node.cost;

            const hovered = drawHitZone(ui, nx - nodeR, ny - nodeR, nodeR * 2, nodeR * 2, (act) => {
                if (ui.skillDragMoved) return;
                if (!canBuy) {
                    if (maxed) addToast(ui, `${node.name} is already maxed!`, '#fbbf24', 1.8);
                    else if (!parentUnlocked) addToast(ui, `Unlock ${byId[node.parentId]?.name || 'parent node'} first!`, '#f87171', 2.0);
                    else addToast(ui, `Need ${node.cost} SP to upgrade ${node.name}.`, '#f87171', 2.0);
                    return;
                }
                if (typeof act.sendPacket === 'function') {
                    act.sendPacket({ type: 'upgrade_skill', skillId: node.id });
                }
                if (typeof act.playBuySound === 'function') act.playBuySound();
            });
            if (hovered) hoveredNode = { node, curLvl, parentUnlocked, maxed, canBuy, nx, ny };

            ctx.save();
            // Upgradeable halo pulse
            if (canBuy) {
                const pulseR = nodeR + 4 + Math.sin(ui.time * 4.5 + i) * 2.5;
                ctx.beginPath();
                ctx.arc(nx, ny, pulseR, 0, Math.PI * 2);
                ctx.strokeStyle = node.color || '#fbbf24';
                ctx.globalAlpha = 0.55;
                ctx.lineWidth = 2;
                ctx.stroke();
                ctx.globalAlpha = 1;
            }

            ctx.beginPath();
            ctx.arc(nx, ny, nodeR, 0, Math.PI * 2);
            ctx.fillStyle = curLvl > 0 ? '#182440' : (parentUnlocked ? '#111a2f' : '#0b1120');
            ctx.fill();
            ctx.strokeStyle = hovered ? '#fff' : (curLvl > 0 ? node.color : (parentUnlocked ? '#64748b' : '#26344d'));
            ctx.lineWidth = hovered || curLvl > 0 ? 2.4 : 1.5;
            ctx.stroke();

            // Inner symbol
            ctx.fillStyle = parentUnlocked ? (node.color || '#fbbf24') : '#475569';
            ctx.font = '700 15px Inter, Segoe UI, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            const sym = !parentUnlocked ? '🔒'
                : (node.branch === 'core' ? '★'
                    : (node.branch === 'power' ? '⚔'
                        : (node.branch === 'health' ? '♥'
                            : (node.branch === 'mobility' ? '⚡' : '✦'))));
            ctx.fillText(sym, nx, ny - 3);

            // Level badge pill (e.g. 2/5)
            drawRoundRect(ctx, nx - 18, ny + 12, 36, 15, 7);
            ctx.fillStyle = maxed ? '#14532d' : (curLvl > 0 ? '#1e293b' : '#0f172a');
            ctx.fill();
            ctx.strokeStyle = maxed ? '#22c55e' : (curLvl > 0 ? node.color : '#334155');
            ctx.lineWidth = 1;
            ctx.stroke();
            ctx.fillStyle = maxed ? '#86efac' : '#f8fafc';
            ctx.font = '700 9.5px Consolas, monospace';
            ctx.fillText(`${curLvl}/${node.maxLvl}`, nx, ny + 19.5);

            // Node label beneath
            ctx.fillStyle = parentUnlocked ? '#cbd5e1' : '#475569';
            ctx.font = '600 10.5px Inter, Segoe UI, sans-serif';
            ctx.fillText(node.name, nx, ny + 38);
            ctx.restore();
        }
        popClip(ctx, ui);

        // Hover Tooltip Card (clamped inside modal)
        if (hoveredNode) {
            const { node, curLvl, parentUnlocked, maxed, canBuy } = hoveredNode;
            const tw = 264;
            const th = 122;
            let tx = ui.mouse.x + 18;
            let ty = ui.mouse.y - 16;
            if (tx + tw > mx + mw - 12) tx = ui.mouse.x - tw - 18;
            if (ty + th > my + mh - 36) ty = my + mh - 36 - th;
            if (ty < vy + 6) ty = vy + 6;

            drawPanel(ctx, tx, ty, tw, th, { bg: 'rgba(10, 16, 32, 0.97)', border: node.color || '#38bdf8', lineWidth: 1.6, radius: 10 });
            ctx.fillStyle = '#f8fafc';
            ctx.font = '700 14px Inter, Segoe UI, sans-serif';
            ctx.textAlign = 'left';
            ctx.textBaseline = 'top';
            ctx.fillText(node.name, tx + 12, ty + 10);

            ctx.fillStyle = node.color;
            ctx.font = '700 11px Consolas, monospace';
            ctx.textAlign = 'right';
            ctx.fillText(`Lv ${curLvl}/${node.maxLvl}`, tx + tw - 12, ty + 12);

            ctx.fillStyle = '#cbd5e1';
            ctx.font = '500 11.5px Inter, Segoe UI, sans-serif';
            ctx.textAlign = 'left';
            const lines = wrapText(ctx, node.desc, tw - 24, 3);
            for (let i = 0; i < lines.length; i += 1) {
                ctx.fillText(lines[i], tx + 12, ty + 34 + i * 16);
            }

            const footText = maxed ? '★ MAX LEVEL REACHED'
                : (!parentUnlocked ? `Locked — Requires ${byId[node.parentId]?.name || 'Parent'}`
                    : (canBuy ? `Click to Upgrade • Cost: ${node.cost} SP` : `Need ${node.cost} SP (Have ${sp})`));
            ctx.fillStyle = maxed ? '#4ade80' : (canBuy ? '#fbbf24' : '#f87171');
            ctx.font = '700 11px Consolas, monospace';
            ctx.fillText(footText, tx + 12, ty + th - 22);
        }

        // Bottom hint strip
        ctx.fillStyle = '#64748b';
        ctx.font = '500 11.5px Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('Drag mouse or press WASD / Arrows to pan  •  Click glowing nodes to spend Skill Points  •  [R] Reset View', mx + mw / 2, my + mh - 17);
    }

    // =========================================================
    // 11. MODAL 4: ALL 7 TOWN NPC SHOPS / FORGES / QUESTS
    // =========================================================

    function drawShopModal(ctx, width, height, ui, state) {
        const gd = GD();
        const me = getPlayer(state);
        const npc = gd.NPCS_BY_ID[ui.shopNpcId] || gd.TOWN_NPCS[0];
        if (!npc) return;

        const mw = Math.min(900, width - 36);
        const mh = Math.min(600, height - 36);
        const mx = Math.round((width - mw) / 2);
        const my = Math.round((height - mh) / 2);
        ui._modalRect = { x: mx, y: my, w: mw, h: mh };

        drawPanel(ctx, mx, my, mw, mh, { bg: '#0c1322', border: npc.color || '#38bdf8', lineWidth: 1.8, radius: 14 });

        // NPC Header
        ctx.beginPath();
        ctx.arc(mx + 38, my + 38, 20, 0, Math.PI * 2);
        ctx.fillStyle = npc.color || '#38bdf8';
        ctx.fill();
        ctx.strokeStyle = npc.accentColor || '#f8fafc';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#07101f';
        ctx.font = '800 16px Inter, Segoe UI, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText((npc.name || '?')[0].toUpperCase(), mx + 38, my + 39);

        ctx.fillStyle = '#f8fafc';
        ctx.font = '700 18px Inter, Segoe UI, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(`${npc.name} — ${npc.role}`, mx + 68, my + 16);

        ctx.fillStyle = '#94a3b8';
        ctx.font = 'italic 500 12px Inter, Segoe UI, sans-serif';
        ctx.fillText(truncateText(ctx, `"${npc.greeting || ''}"`, mw - 270), mx + 68, my + 40);

        drawGoldCoin(ctx, mx + mw - 150, my + 32, 8);
        ctx.fillStyle = '#fbbf24';
        ctx.font = '700 14px Consolas, monospace';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${fmtNum(me.gold)} G`, mx + mw - 136, my + 32.5);

        drawButton(ctx, ui, mx + mw - 44, my + 16, 30, 30, '✕', (act) => {
            closeModal(ui);
            if (typeof act.closeModal === 'function') act.closeModal();
        }, { bg: '#1e293b', hoverBg: '#7f1d1d', hoverBorder: '#ef4444', radius: 7 });

        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(mx + 16, my + 68);
        ctx.lineTo(mx + mw - 16, my + 68);
        ctx.stroke();

        const bx = mx + 18;
        const by = my + 78;
        const bw = mw - 36;
        const bh = mh - 94;

        switch (npc.shopType) {
            case 'quests':
                drawShopQuests(ctx, ui, me, bx, by, bw, bh);
                break;
            case 'weapons_craft':
                drawShopWeaponsForge(ctx, ui, me, npc, bx, by, bw, bh);
                break;
            case 'tools_craft':
                drawShopToolsForge(ctx, ui, me, npc, bx, by, bw, bh);
                break;
            case 'spells_enchant':
                drawShopSpellsEnchant(ctx, ui, me, npc, bx, by, bw, bh);
                break;
            case 'runes':
                drawShopRunes(ctx, ui, me, npc, bx, by, bw, bh);
                break;
            case 'general':
                drawShopGeneral(ctx, ui, me, npc, bx, by, bw, bh);
                break;
            case 'sell':
                drawShopSell(ctx, ui, me, bx, by, bw, bh);
                break;
            default:
                drawShopQuests(ctx, ui, me, bx, by, bw, bh);
        }
    }

    function drawShopTabs(ctx, ui, x, y, tabs) {
        let tx = x;
        for (let i = 0; i < tabs.length; i += 1) {
            const t = tabs[i];
            const active = ui.shopTab === t.id;
            ctx.font = '700 12.5px Inter, Segoe UI, sans-serif';
            const tw = Math.max(106, ctx.measureText(t.label).width + 28);
            drawButton(ctx, ui, tx, y, tw, 30, t.label, () => {
                ui.shopTab = t.id;
                ui.scrollY = 0;
            }, {
                bg: active ? '#0ea5e9' : '#162033',
                hoverBg: '#1e3a5f',
                border: active ? '#7dd3fc' : '#26344d',
                color: active ? '#06121e' : '#e2e8f0',
                font: '700 12.5px Inter, Segoe UI, sans-serif',
                radius: 7
            });
            tx += tw + 8;
        }
        return tx;
    }

    // 7A. Captain Bob — Quests
    function drawShopQuests(ctx, ui, me, x, y, w, h) {
        const gd = GD();
        const quests = gd.QUESTS || [];
        const rowH = 98;
        const gap = 10;
        const maxScroll = Math.max(0, quests.length * (rowH + gap) - h);
        registerScrollArea(ui, x, y, w, h, 'scrollY', maxScroll);

        pushClip(ctx, ui, x, y, w, h);
        const contentW = w - (maxScroll > 0 ? 14 : 0);
        for (let i = 0; i < quests.length; i += 1) {
            const q = quests[i];
            const qy = y + i * (rowH + gap) - ui.scrollY;
            if (qy + rowH < y - 8 || qy > y + h + 8) continue;

            const st = getQuestStatus(me, q);
            const borderCol = st.state === 'claimable' ? '#22c55e'
                : (st.state === 'active' ? '#38bdf8' : (st.state === 'completed' ? '#334155' : '#26344d'));
            drawPanel(ctx, x, qy, contentW, rowH, {
                bg: st.state === 'claimable' ? 'rgba(20, 83, 45, 0.28)' : (st.state === 'completed' ? 'rgba(15, 23, 42, 0.55)' : '#101a2e'),
                border: borderCol,
                lineWidth: st.state === 'claimable' ? 1.8 : 1.2,
                radius: 10
            });

            ctx.fillStyle = st.state === 'completed' ? '#64748b' : '#f8fafc';
            ctx.font = '700 15px Inter, Segoe UI, sans-serif';
            ctx.textAlign = 'left';
            ctx.textBaseline = 'top';
            ctx.fillText(q.title, x + 14, qy + 10);

            // Status pill next to title
            const titleW = ctx.measureText(q.title).width;
            const stMap = {
                claimable: { t: 'READY TO CLAIM!', c: '#4ade80', b: '#052e16' },
                active: { t: 'ACTIVE', c: '#38bdf8', b: '#0c2744' },
                completed: { t: 'COMPLETED ✓', c: '#94a3b8', b: '#1e293b' },
                available: { t: 'AVAILABLE', c: '#fbbf24', b: '#2b2009' }
            };
            const sm = stMap[st.state];
            drawBadge(ctx, x + 22 + titleW, qy + 9, sm.t, sm.c, sm.b);

            ctx.fillStyle = '#cbd5e1';
            ctx.font = '500 12px Inter, Segoe UI, sans-serif';
            ctx.fillText(truncateText(ctx, q.desc, contentW - 180), x + 14, qy + 33);

            // Progress bar
            const pbX = x + 14;
            const pbY = qy + 53;
            const pbW = 210;
            const pct = clamp(st.progress / Math.max(1, st.target), 0, 1);
            drawRoundRect(ctx, pbX, pbY, pbW, 10, 5);
            ctx.fillStyle = '#090f1d';
            ctx.fill();
            if (pct > 0) {
                drawRoundRect(ctx, pbX, pbY, pbW * pct, 10, 5);
                ctx.fillStyle = st.state === 'claimable' || st.state === 'completed' ? '#22c55e' : '#38bdf8';
                ctx.fill();
            }
            ctx.fillStyle = '#e2e8f0';
            ctx.font = '700 10.5px Consolas, monospace';
            ctx.textAlign = 'left';
            ctx.textBaseline = 'middle';
            ctx.fillText(`${st.progress} / ${st.target}`, pbX + pbW + 8, pbY + 5);

            // Reward pills row
            let rx = x + 14;
            const ry = qy + 72;
            rx += drawBadge(ctx, rx, ry, `+${fmtNum(q.rewardGold)} G`, '#fbbf24', '#261b06') + 6;
            rx += drawBadge(ctx, rx, ry, `+${fmtNum(q.rewardExp)} EXP`, '#a78bfa', '#1e163d') + 6;
            if (q.rewardMat) {
                const mdef = gd.MATERIALS[q.rewardMat.id];
                rx += drawBadge(ctx, rx, ry, `+${q.rewardMat.qty} ${mdef ? mdef.name : q.rewardMat.id}`, '#38bdf8', '#0c2238') + 6;
            }
            if (q.rewardRune) {
                const rdef = gd.RUNES[q.rewardRune];
                drawBadge(ctx, rx, ry, `✦ ${rdef ? rdef.name : q.rewardRune}`, (rdef && rdef.color) || '#34d399', '#0b2926');
            }

            // Action button on right
            const btnX = x + contentW - 134;
            const btnY = qy + 30;
            if (st.state === 'claimable') {
                drawButton(ctx, ui, btnX, btnY, 120, 36, 'Claim Reward', (act) => {
                    if (typeof act.sendPacket === 'function') act.sendPacket({ type: 'claim_quest', questId: q.id });
                    if (typeof act.playBuySound === 'function') act.playBuySound();
                }, { bg: '#22c55e', hoverBg: '#4ade80', border: '#22c55e', color: '#052e16', font: '700 12.5px Inter, sans-serif' });
            } else if (st.state === 'available') {
                drawButton(ctx, ui, btnX, btnY, 120, 36, 'Accept Quest', (act) => {
                    if (typeof act.sendPacket === 'function') act.sendPacket({ type: 'accept_quest', questId: q.id });
                    if (typeof act.playClickSound === 'function') act.playClickSound();
                }, { bg: '#0ea5e9', hoverBg: '#38bdf8', border: '#38bdf8', color: '#06121e', font: '700 12.5px Inter, sans-serif' });
            } else {
                drawButton(ctx, ui, btnX, btnY, 120, 36, st.state === 'completed' ? 'Claimed ✓' : 'In Progress', null, {
                    disabled: true, font: '600 12px Consolas, monospace'
                });
            }
        }
        popClip(ctx, ui);
        drawScrollbar(ctx, x + w - 6, y, h, ui.scrollY, maxScroll);
    }

    // Shared Forge List renderer (for Bliskana Weapon Forge & Tormund Tool Forge)
    function drawForgeRecipeList(ctx, ui, me, recipes, x, y, w, h) {
        const gd = GD();
        const rowH = 82;
        const gap = 8;
        const maxScroll = Math.max(0, recipes.length * (rowH + gap) - h);
        registerScrollArea(ui, x, y, w, h, 'scrollY', maxScroll);

        pushClip(ctx, ui, x, y, w, h);
        const contentW = w - (maxScroll > 0 ? 14 : 0);
        const mats = me.materials || {};
        for (let i = 0; i < recipes.length; i += 1) {
            const rec = recipes[i];
            const ry = y + i * (rowH + gap) - ui.scrollY;
            if (ry + rowH < y - 8 || ry > y + h + 8) continue;

            const def = gd.getItemDef(rec.outputType, rec.outputId);
            const craftable = canCraftRecipe(me, rec);
            const owned = isRecipeOutputOwned(me, rec);

            drawPanel(ctx, x, ry, contentW, rowH, {
                bg: craftable && !owned ? 'rgba(20, 83, 45, 0.24)' : '#101a2e',
                border: craftable && !owned ? '#22c55e' : '#26344d',
                radius: 9
            });
            drawItemPreviewIcon(ctx, x + 32, ry + rowH / 2, 18, rec.outputType, def, ui.time);

            ctx.fillStyle = '#f8fafc';
            ctx.font = '700 14px Inter, Segoe UI, sans-serif';
            ctx.textAlign = 'left';
            ctx.textBaseline = 'top';
            const label = (def ? def.name : rec.outputId) + (rec.outputQty > 1 ? ` x${rec.outputQty}` : '');
            ctx.fillText(label, x + 62, ry + 10);

            if (def && def.craftEffect) {
                const nw = ctx.measureText(label).width;
                drawBadge(ctx, x + 70 + nw, ry + 9, `★ ${def.craftEffect.name}`, '#fde68a', '#2b2009');
            }

            // Material chips inline
            let mx2 = x + 62;
            const my2 = ry + 34;
            const rKeys = Object.keys(rec.materials || {});
            for (let j = 0; j < rKeys.length; j += 1) {
                const mid = rKeys[j];
                const need = rec.materials[mid];
                const have = Number(mats[mid]) || 0;
                const mdef = gd.MATERIALS[mid];
                const txt = `${mdef ? mdef.name : mid}: ${have}/${need}`;
                if (mx2 > x + contentW - 220) break;
                mx2 += drawBadge(ctx, mx2, my2, txt, have >= need ? '#4ade80' : '#f87171', '#090f1d') + 5;
            }
            const gOk = (Number(me.gold) || 0) >= (rec.goldCost || 0);
            drawBadge(ctx, x + 62, ry + 57, `${fmtNum(rec.goldCost || 0)} G`, gOk ? '#fbbf24' : '#f87171', '#090f1d');

            const canDo = craftable && !owned;
            drawButton(ctx, ui, x + contentW - 118, ry + 23, 104, 34, owned ? 'Owned ✓' : '⚒ Forge', (act) => {
                if (typeof act.sendPacket === 'function') act.sendPacket({ type: 'craft_item', recipeId: rec.id });
                if (typeof act.playBuySound === 'function') act.playBuySound();
            }, {
                bg: canDo ? '#22c55e' : '#1e293b',
                hoverBg: '#4ade80',
                border: canDo ? '#22c55e' : '#334155',
                color: canDo ? '#052e16' : '#64748b',
                font: '700 12.5px Inter, sans-serif',
                disabled: !canDo
            });
        }
        popClip(ctx, ui);
        drawScrollbar(ctx, x + w - 6, y, h, ui.scrollY, maxScroll);
    }

    // 7B. Bliskana — Weapons & Weapon Forge
    function drawShopWeaponsForge(ctx, ui, me, npc, x, y, w, h) {
        const gd = GD();
        if (ui.shopTab !== 'buy' && ui.shopTab !== 'forge') ui.shopTab = 'buy';
        drawShopTabs(ctx, ui, x, y, [
            { id: 'buy', label: 'Buy Weapons' },
            { id: 'forge', label: 'Weapon Forge' }
        ]);

        const ly = y + 40;
        const lh = h - 40;
        if (ui.shopTab === 'forge') {
            const recs = (gd.CRAFTING_RECIPES || []).filter((r) => r.category === 'weapons' || r.id === 'craft_steel_ingot');
            drawForgeRecipeList(ctx, ui, me, recs, x, ly, w, lh);
            return;
        }

        const items = (npc.items || []).map((id) => gd.WEAPONS[id]).filter(Boolean);
        const owned = Array.isArray(me.ownedWeapons) ? me.ownedWeapons : ['basic_sword'];
        const rowH = 74;
        const gap = 8;
        const maxScroll = Math.max(0, items.length * (rowH + gap) - lh);
        registerScrollArea(ui, x, ly, w, lh, 'scrollY', maxScroll);

        pushClip(ctx, ui, x, ly, w, lh);
        const contentW = w - (maxScroll > 0 ? 14 : 0);
        for (let i = 0; i < items.length; i += 1) {
            const wp = items[i];
            const ry = ly + i * (rowH + gap) - ui.scrollY;
            if (ry + rowH < ly - 8 || ry > ly + lh + 8) continue;

            const isOwned = owned.indexOf(wp.id) !== -1;
            const isEq = me.weapon === wp.id;
            const canAfford = (Number(me.gold) || 0) >= (wp.cost || 0);

            drawPanel(ctx, x, ry, contentW, rowH, {
                bg: isEq ? '#14293d' : '#101a2e',
                border: isEq ? '#34d399' : '#26344d',
                radius: 9
            });
            drawWeaponIcon(ctx, x + 32, ry + rowH / 2, 18, wp);

            ctx.fillStyle = '#f8fafc';
            ctx.font = '700 14px Inter, Segoe UI, sans-serif';
            ctx.textAlign = 'left';
            ctx.textBaseline = 'top';
            ctx.fillText(wp.name, x + 62, ry + 10);

            let bx = x + 70 + ctx.measureText(wp.name).width;
            bx += drawBadge(ctx, bx, ry + 9, `T${wp.tier}`, '#94a3b8', '#1e293b') + 6;
            if (wp.craftEffect) {
                drawBadge(ctx, bx, ry + 9, `★ ${wp.craftEffect.name}: ${truncateText(ctx, wp.craftEffect.desc, 220)}`, '#fde68a', '#2b2009');
            }

            ctx.fillStyle = '#38bdf8';
            ctx.font = '600 11px Consolas, monospace';
            ctx.fillText(`DMG: ${wp.dmg}  •  Reach: ${wp.reach}  •  KB: ${wp.kb}  •  Speed: ${wp.turnSpd}`, x + 62, ry + 32);

            ctx.fillStyle = '#94a3b8';
            ctx.font = '500 11px Inter, Segoe UI, sans-serif';
            ctx.fillText(truncateText(ctx, wp.desc, contentW - 210), x + 62, ry + 50);

            const btnX = x + contentW - 128;
            if (isEq) {
                drawButton(ctx, ui, btnX, ry + 20, 114, 34, 'Equipped ✓', null, { disabled: true });
            } else if (isOwned) {
                drawButton(ctx, ui, btnX, ry + 20, 114, 34, 'Equip', (act) => {
                    if (typeof act.sendPacket === 'function') act.sendPacket({ type: 'equip_item', itemType: 'weapon', itemId: wp.id });
                    if (typeof act.playClickSound === 'function') act.playClickSound();
                }, { bg: '#0ea5e9', hoverBg: '#38bdf8', border: '#38bdf8', color: '#06121e' });
            } else {
                drawButton(ctx, ui, btnX, ry + 20, 114, 34, `Buy ${fmtNum(wp.cost)} G`, (act) => {
                    if (typeof act.sendPacket === 'function') {
                        act.sendPacket({ type: 'buy_item', npcId: npc.id, itemType: 'weapon', itemId: wp.id, qty: 1 });
                    }
                    if (typeof act.playBuySound === 'function') act.playBuySound();
                }, {
                    bg: canAfford ? '#f59e0b' : '#1e293b',
                    hoverBg: '#fbbf24',
                    border: canAfford ? '#fbbf24' : '#334155',
                    color: canAfford ? '#07101f' : '#64748b',
                    disabled: !canAfford
                });
            }
        }
        popClip(ctx, ui);
        drawScrollbar(ctx, x + w - 6, ly, lh, ui.scrollY, maxScroll);
    }

    // 7C. Tormund — Pickaxes, Axes & Tool Forge
    function drawShopToolsForge(ctx, ui, me, npc, x, y, w, h) {
        const gd = GD();
        if (ui.shopTab !== 'buy' && ui.shopTab !== 'forge') ui.shopTab = 'buy';
        drawShopTabs(ctx, ui, x, y, [
            { id: 'buy', label: 'Buy Pickaxes & Axes' },
            { id: 'forge', label: 'Tool Forge' }
        ]);

        const ly = y + 40;
        const lh = h - 40;
        if (ui.shopTab === 'forge') {
            const recs = (gd.CRAFTING_RECIPES || []).filter((r) => r.category === 'tools' || r.id === 'craft_steel_ingot');
            drawForgeRecipeList(ctx, ui, me, recs, x, ly, w, lh);
            return;
        }

        const items = (npc.items || []).map((id) => gd.TOOLS[id]).filter(Boolean);
        const owned = Array.isArray(me.ownedTools) ? me.ownedTools : ['wood_pickaxe', 'wood_axe'];
        const rowH = 66;
        const gap = 8;
        const maxScroll = Math.max(0, items.length * (rowH + gap) - lh);
        registerScrollArea(ui, x, ly, w, lh, 'scrollY', maxScroll);

        pushClip(ctx, ui, x, ly, w, lh);
        const contentW = w - (maxScroll > 0 ? 14 : 0);
        for (let i = 0; i < items.length; i += 1) {
            const tl = items[i];
            const ry = ly + i * (rowH + gap) - ui.scrollY;
            if (ry + rowH < ly - 8 || ry > ly + lh + 8) continue;

            const isOwned = owned.indexOf(tl.id) !== -1;
            const isEq = tl.toolType === 'pickaxe' ? me.pickaxe === tl.id : me.axe === tl.id;
            const canAfford = (Number(me.gold) || 0) >= (tl.cost || 0);

            drawPanel(ctx, x, ry, contentW, rowH, { bg: isEq ? '#14293d' : '#101a2e', border: isEq ? '#34d399' : '#26344d', radius: 9 });
            drawToolIcon(ctx, x + 32, ry + rowH / 2, 17, tl);

            ctx.fillStyle = '#f8fafc';
            ctx.font = '700 14px Inter, Segoe UI, sans-serif';
            ctx.textAlign = 'left';
            ctx.textBaseline = 'top';
            ctx.fillText(tl.name, x + 62, ry + 10);

            const nw = ctx.measureText(tl.name).width;
            drawBadge(ctx, x + 70 + nw, ry + 9, `${tl.toolType.toUpperCase()} • TIER ${tl.tier}`, tl.color, '#090f1d');

            ctx.fillStyle = '#38bdf8';
            ctx.font = '600 11px Consolas, monospace';
            ctx.fillText(`Gather Power: ${tl.power}  •  Speed: ${tl.swingSpd}x  •  ${truncateText(ctx, tl.desc, contentW - 350)}`, x + 62, ry + 36);

            const btnX = x + contentW - 128;
            if (isEq) {
                drawButton(ctx, ui, btnX, ry + 16, 114, 34, 'Equipped ✓', null, { disabled: true });
            } else if (isOwned) {
                drawButton(ctx, ui, btnX, ry + 16, 114, 34, 'Equip', (act) => {
                    if (typeof act.sendPacket === 'function') act.sendPacket({ type: 'equip_item', itemType: 'tool', itemId: tl.id });
                    if (typeof act.playClickSound === 'function') act.playClickSound();
                }, { bg: '#0ea5e9', hoverBg: '#38bdf8', border: '#38bdf8', color: '#06121e' });
            } else {
                drawButton(ctx, ui, btnX, ry + 16, 114, 34, `Buy ${fmtNum(tl.cost)} G`, (act) => {
                    if (typeof act.sendPacket === 'function') {
                        act.sendPacket({ type: 'buy_item', npcId: npc.id, itemType: 'tool', itemId: tl.id, qty: 1 });
                    }
                    if (typeof act.playBuySound === 'function') act.playBuySound();
                }, {
                    bg: canAfford ? '#f59e0b' : '#1e293b',
                    hoverBg: '#fbbf24',
                    border: canAfford ? '#fbbf24' : '#334155',
                    color: canAfford ? '#07101f' : '#64748b',
                    disabled: !canAfford
                });
            }
        }
        popClip(ctx, ui);
        drawScrollbar(ctx, x + w - 6, ly, lh, ui.scrollY, maxScroll);
    }

    // 7D. Zeminia — Spells, Weapon Enchants & Armor Enchants
    function drawShopSpellsEnchant(ctx, ui, me, npc, x, y, w, h) {
        const gd = GD();
        if (ui.shopTab !== 'spells' && ui.shopTab !== 'weapon_ench' && ui.shopTab !== 'armor_ench') {
            ui.shopTab = 'spells';
        }
        drawShopTabs(ctx, ui, x, y, [
            { id: 'spells', label: 'Spells' },
            { id: 'weapon_ench', label: 'Weapon Enchants' },
            { id: 'armor_ench', label: 'Armor Enchants' }
        ]);

        drawButton(ctx, ui, x + w - 148, y, 148, 30, 'Open Grimoire [K]', () => {
            openModal(ui, 'spellbook');
        }, { bg: '#1e1b4b', hoverBg: '#4f46e5', border: '#6366f1', color: '#e0e7ff', font: '700 11.5px Inter, sans-serif', radius: 7 });

        const ly = y + 40;
        const lh = h - 40;

        if (ui.shopTab === 'spells') {
            const list = (npc.items || []).map((id) => gd.SPELLS[id]).filter(Boolean);
            const owned = Array.isArray(me.ownedSpells) ? me.ownedSpells : [];
            const rowH = 70;
            const gap = 8;
            const maxScroll = Math.max(0, list.length * (rowH + gap) - lh);
            registerScrollArea(ui, x, ly, w, lh, 'scrollY', maxScroll);

            pushClip(ctx, ui, x, ly, w, lh);
            const contentW = w - (maxScroll > 0 ? 14 : 0);
            for (let i = 0; i < list.length; i += 1) {
                const sp = list[i];
                const ry = ly + i * (rowH + gap) - ui.scrollY;
                if (ry + rowH < ly - 8 || ry > ly + lh + 8) continue;

                const isOwned = owned.indexOf(sp.id) !== -1;
                const canAfford = (Number(me.gold) || 0) >= (sp.cost || 0);
                drawPanel(ctx, x, ry, contentW, rowH, { bg: '#101a2e', border: isOwned ? '#334155' : sp.color, radius: 9 });
                drawSpellSigil(ctx, x + 32, ry + rowH / 2, 19, sp, ui.time);

                ctx.fillStyle = '#f8fafc';
                ctx.font = '700 14px Inter, Segoe UI, sans-serif';
                ctx.textAlign = 'left';
                ctx.textBaseline = 'top';
                ctx.fillText(sp.name, x + 62, ry + 9);
                const nw = ctx.measureText(sp.name).width;
                drawBadge(ctx, x + 70 + nw, ry + 8, (sp.category || 'ARCANE').toUpperCase(), SPELL_CAT_COLORS[sp.category] || '#38bdf8', '#090f1d');

                ctx.fillStyle = '#7dd3fc';
                ctx.font = '600 11px Consolas, monospace';
                ctx.fillText(`DMG: ${sp.dmg}  •  Mana: ${sp.manaCost} MP  •  CD: ${sp.cooldown}s`, x + 62, ry + 30);

                ctx.fillStyle = '#94a3b8';
                ctx.font = '500 11px Inter, Segoe UI, sans-serif';
                ctx.fillText(truncateText(ctx, sp.desc, contentW - 210), x + 62, ry + 48);

                const btnX = x + contentW - 128;
                if (isOwned) {
                    drawButton(ctx, ui, btnX, ry + 18, 114, 34, 'Learned ✓', null, { disabled: true });
                } else {
                    drawButton(ctx, ui, btnX, ry + 18, 114, 34, `Buy ${fmtNum(sp.cost)} G`, (act) => {
                        if (typeof act.sendPacket === 'function') {
                            act.sendPacket({ type: 'buy_item', npcId: npc.id, itemType: 'spell', itemId: sp.id, qty: 1 });
                        }
                        if (typeof act.playBuySound === 'function') act.playBuySound();
                    }, {
                        bg: canAfford ? '#7c3aed' : '#1e293b',
                        hoverBg: '#8b5cf6',
                        border: canAfford ? '#a78bfa' : '#334155',
                        color: canAfford ? '#fff' : '#64748b',
                        disabled: !canAfford
                    });
                }
            }
            popClip(ctx, ui);
            drawScrollbar(ctx, x + w - 6, ly, lh, ui.scrollY, maxScroll);
        } else {
            const isWeapon = ui.shopTab === 'weapon_ench';
            const ids = isWeapon ? (npc.enchantments || []) : (npc.armorEnchantments || []);
            const dict = isWeapon ? gd.ENCHANTMENTS : gd.ARMOR_ENCHANTMENTS;
            const owned = isWeapon
                ? (Array.isArray(me.ownedEnchantments) ? me.ownedEnchantments : [])
                : (Array.isArray(me.ownedArmorEnchantments) ? me.ownedArmorEnchantments : []);
            const activeId = isWeapon ? me.enchantment : me.armorEnchantment;
            const itemType = isWeapon ? 'enchantment' : 'armor_enchantment';
            const list = ids.map((id) => dict[id]).filter(Boolean);

            const rowH = 72;
            const gap = 8;
            const maxScroll = Math.max(0, list.length * (rowH + gap) - lh);
            registerScrollArea(ui, x, ly, w, lh, 'scrollY', maxScroll);

            pushClip(ctx, ui, x, ly, w, lh);
            const contentW = w - (maxScroll > 0 ? 14 : 0);
            for (let i = 0; i < list.length; i += 1) {
                const ench = list[i];
                const ry = ly + i * (rowH + gap) - ui.scrollY;
                if (ry + rowH < ly - 8 || ry > ly + lh + 8) continue;

                const isOwned = owned.indexOf(ench.id) !== -1;
                const isAct = activeId === ench.id;
                const canAfford = (Number(me.gold) || 0) >= (ench.cost || 0);

                drawPanel(ctx, x, ry, contentW, rowH, { bg: isAct ? '#1b1d3d' : '#101a2e', border: ench.color, radius: 9 });
                ctx.beginPath();
                ctx.arc(x + 32, ry + rowH / 2, 16, 0, Math.PI * 2);
                ctx.fillStyle = ench.color + '33';
                ctx.fill();
                ctx.strokeStyle = ench.color;
                ctx.lineWidth = 2;
                ctx.stroke();
                ctx.fillStyle = ench.color;
                ctx.font = '700 15px Inter, sans-serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText('✦', x + 32, ry + rowH / 2 + 1);

                ctx.fillStyle = ench.color;
                ctx.font = '700 15px Inter, Segoe UI, sans-serif';
                ctx.textAlign = 'left';
                ctx.textBaseline = 'top';
                ctx.fillText(ench.name, x + 62, ry + 12);

                ctx.fillStyle = '#cbd5e1';
                ctx.font = '500 12px Inter, Segoe UI, sans-serif';
                ctx.fillText(truncateText(ctx, ench.desc, contentW - 210), x + 62, ry + 36);

                const btnX = x + contentW - 128;
                if (isAct) {
                    drawButton(ctx, ui, btnX, ry + 19, 114, 34, 'Active ✓', null, { disabled: true });
                } else if (isOwned) {
                    drawButton(ctx, ui, btnX, ry + 19, 114, 34, 'Equip', (act) => {
                        if (typeof act.sendPacket === 'function') act.sendPacket({ type: 'equip_item', itemType, itemId: ench.id });
                        if (typeof act.playClickSound === 'function') act.playClickSound();
                    }, { bg: '#0ea5e9', hoverBg: '#38bdf8', border: '#38bdf8', color: '#06121e' });
                } else {
                    drawButton(ctx, ui, btnX, ry + 19, 114, 34, `Buy ${fmtNum(ench.cost)} G`, (act) => {
                        if (typeof act.sendPacket === 'function') {
                            act.sendPacket({ type: 'buy_item', npcId: npc.id, itemType, itemId: ench.id, qty: 1 });
                        }
                        if (typeof act.playBuySound === 'function') act.playBuySound();
                    }, {
                        bg: canAfford ? '#7c3aed' : '#1e293b',
                        hoverBg: '#8b5cf6',
                        border: canAfford ? '#a78bfa' : '#334155',
                        color: canAfford ? '#fff' : '#64748b',
                        disabled: !canAfford
                    });
                }
            }
            popClip(ctx, ui);
            drawScrollbar(ctx, x + w - 6, ly, lh, ui.scrollY, maxScroll);
        }
    }

    // 7E. Lyra — Runes + Jump to Build Rune Sockets
    function drawShopRunes(ctx, ui, me, npc, x, y, w, h) {
        const gd = GD();
        const ownedCounts = getOwnedRuneCounts(me);

        ctx.fillStyle = '#99f6e4';
        ctx.font = '600 12.5px Inter, Segoe UI, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText('Socket up to 2 Runes into your Weapon and 2 Runes into your Armor!', x, y + 15);

        drawButton(ctx, ui, x + w - 216, y, 216, 30, 'Open Build Rune Sockets →', () => {
            openModal(ui, 'inventory', { tab: 'build' });
        }, { bg: '#0f766e', hoverBg: '#14b8a6', border: '#2dd4bf', color: '#f0fdfa', font: '700 12px Inter, sans-serif', radius: 7 });

        const ly = y + 40;
        const lh = h - 40;
        const list = (npc.items || []).map((id) => gd.RUNES[id]).filter(Boolean);
        const rowH = 68;
        const gap = 8;
        const maxScroll = Math.max(0, list.length * (rowH + gap) - lh);
        registerScrollArea(ui, x, ly, w, lh, 'scrollY', maxScroll);

        pushClip(ctx, ui, x, ly, w, lh);
        const contentW = w - (maxScroll > 0 ? 14 : 0);
        for (let i = 0; i < list.length; i += 1) {
            const rune = list[i];
            const ry = ly + i * (rowH + gap) - ui.scrollY;
            if (ry + rowH < ly - 8 || ry > ly + lh + 8) continue;

            const cnt = ownedCounts[rune.id] || 0;
            const canAfford = (Number(me.gold) || 0) >= (rune.cost || 0);
            drawPanel(ctx, x, ry, contentW, rowH, { bg: '#101a2e', border: rune.color, radius: 9 });
            drawRuneIcon(ctx, x + 32, ry + rowH / 2, 18, rune, ui.time);

            ctx.fillStyle = rune.color;
            ctx.font = '700 15px Inter, Segoe UI, sans-serif';
            ctx.textAlign = 'left';
            ctx.textBaseline = 'top';
            ctx.fillText(rune.name, x + 62, ry + 11);

            const nw = ctx.measureText(rune.name).width;
            if (cnt > 0) {
                drawBadge(ctx, x + 70 + nw, ry + 10, `OWNED: ${cnt}`, '#4ade80', '#052e16');
            }

            ctx.fillStyle = '#cbd5e1';
            ctx.font = '500 12px Inter, Segoe UI, sans-serif';
            ctx.fillText(rune.desc, x + 62, ry + 36);

            drawButton(ctx, ui, x + contentW - 134, ry + 17, 120, 34, `Buy ${fmtNum(rune.cost)} G`, (act) => {
                if (typeof act.sendPacket === 'function') {
                    act.sendPacket({ type: 'buy_item', npcId: npc.id, itemType: 'rune', itemId: rune.id, qty: 1 });
                }
                if (typeof act.playBuySound === 'function') act.playBuySound();
            }, {
                bg: canAfford ? '#0d9488' : '#1e293b',
                hoverBg: '#14b8a6',
                border: canAfford ? '#2dd4bf' : '#334155',
                color: canAfford ? '#042f2e' : '#64748b',
                disabled: !canAfford
            });
        }
        popClip(ctx, ui);
        drawScrollbar(ctx, x + w - 6, ly, lh, ui.scrollY, maxScroll);
    }

    // 7F. Orin — Potions, Armor, Ores & Wood
    function drawShopGeneral(ctx, ui, me, npc, x, y, w, h) {
        const gd = GD();
        if (ui.shopTab !== 'potions' && ui.shopTab !== 'armor' && ui.shopTab !== 'materials') {
            ui.shopTab = 'potions';
        }
        drawShopTabs(ctx, ui, x, y, [
            { id: 'potions', label: 'Potions' },
            { id: 'armor', label: 'Armor' },
            { id: 'materials', label: 'Ores & Wood' }
        ]);

        const ly = y + 40;
        const lh = h - 40;
        const ids = npc.items || [];

        if (ui.shopTab === 'potions') {
            const list = ids.map((id) => gd.CONSUMABLES[id]).filter(Boolean);
            const cons = me.consumables || {};
            const rowH = 68;
            const gap = 8;
            const maxScroll = Math.max(0, list.length * (rowH + gap) - lh);
            registerScrollArea(ui, x, ly, w, lh, 'scrollY', maxScroll);

            pushClip(ctx, ui, x, ly, w, lh);
            const contentW = w - (maxScroll > 0 ? 14 : 0);
            for (let i = 0; i < list.length; i += 1) {
                const item = list[i];
                const ry = ly + i * (rowH + gap) - ui.scrollY;
                const ownedQty = Number(cons[item.id]) || 0;
                const can1 = (Number(me.gold) || 0) >= item.cost;
                const can5 = (Number(me.gold) || 0) >= item.cost * 5;

                drawPanel(ctx, x, ry, contentW, rowH, { bg: '#101a2e', border: '#26344d', radius: 9 });
                drawConsumableIcon(ctx, x + 32, ry + rowH / 2, 17, item);

                ctx.fillStyle = '#f8fafc';
                ctx.font = '700 14.5px Inter, Segoe UI, sans-serif';
                ctx.textAlign = 'left';
                ctx.textBaseline = 'top';
                ctx.fillText(item.name, x + 62, ry + 11);
                drawBadge(ctx, x + 70 + ctx.measureText(item.name).width, ry + 10, `IN BAG: ${ownedQty}`, '#38bdf8', '#090f1d');

                ctx.fillStyle = '#cbd5e1';
                ctx.font = '500 12px Inter, Segoe UI, sans-serif';
                ctx.fillText(item.desc, x + 62, ry + 36);

                drawButton(ctx, ui, x + contentW - 216, ry + 17, 102, 34, `Buy 1 (${item.cost}G)`, (act) => {
                    if (typeof act.sendPacket === 'function') {
                        act.sendPacket({ type: 'buy_item', npcId: npc.id, itemType: 'consumable', itemId: item.id, qty: 1 });
                    }
                    if (typeof act.playBuySound === 'function') act.playBuySound();
                }, { bg: can1 ? '#16a34a' : '#1e293b', hoverBg: '#22c55e', border: can1 ? '#22c55e' : '#334155', color: can1 ? '#052e16' : '#64748b', font: '700 11.5px Inter, sans-serif', disabled: !can1 });

                drawButton(ctx, ui, x + contentW - 108, ry + 17, 96, 34, `Buy 5 (${item.cost * 5}G)`, (act) => {
                    if (typeof act.sendPacket === 'function') {
                        act.sendPacket({ type: 'buy_item', npcId: npc.id, itemType: 'consumable', itemId: item.id, qty: 5 });
                    }
                    if (typeof act.playBuySound === 'function') act.playBuySound();
                }, { bg: can5 ? '#0ea5e9' : '#1e293b', hoverBg: '#38bdf8', border: can5 ? '#38bdf8' : '#334155', color: can5 ? '#06121e' : '#64748b', font: '700 11.5px Inter, sans-serif', disabled: !can5 });
            }
            popClip(ctx, ui);
            drawScrollbar(ctx, x + w - 6, ly, lh, ui.scrollY, maxScroll);
        } else if (ui.shopTab === 'armor') {
            const list = ids.map((id) => gd.ARMORS[id]).filter(Boolean);
            const owned = Array.isArray(me.ownedArmors) ? me.ownedArmors : ['none'];
            const rowH = 74;
            const gap = 8;
            const maxScroll = Math.max(0, list.length * (rowH + gap) - lh);
            registerScrollArea(ui, x, ly, w, lh, 'scrollY', maxScroll);

            pushClip(ctx, ui, x, ly, w, lh);
            const contentW = w - (maxScroll > 0 ? 14 : 0);
            for (let i = 0; i < list.length; i += 1) {
                const ar = list[i];
                const ry = ly + i * (rowH + gap) - ui.scrollY;
                if (ry + rowH < ly - 8 || ry > ly + lh + 8) continue;

                const isOwned = owned.indexOf(ar.id) !== -1;
                const isEq = me.armor === ar.id;
                const canAfford = (Number(me.gold) || 0) >= (ar.cost || 0);

                drawPanel(ctx, x, ry, contentW, rowH, { bg: isEq ? '#14293d' : '#101a2e', border: isEq ? '#34d399' : '#26344d', radius: 9 });
                drawArmorIcon(ctx, x + 32, ry + rowH / 2, 18, ar);

                ctx.fillStyle = '#f8fafc';
                ctx.font = '700 14px Inter, Segoe UI, sans-serif';
                ctx.textAlign = 'left';
                ctx.textBaseline = 'top';
                ctx.fillText(ar.name, x + 62, ry + 10);

                let bx = x + 70 + ctx.measureText(ar.name).width;
                if (ar.craftEffect) {
                    drawBadge(ctx, bx, ry + 9, `★ ${ar.craftEffect.name}: ${truncateText(ctx, ar.craftEffect.desc, 250)}`, '#fde68a', '#2b2009');
                }

                ctx.fillStyle = '#4ade80';
                ctx.font = '600 11px Consolas, monospace';
                ctx.fillText(`Defense: ${ar.defense}  •  +${ar.maxHpBonus} Max HP  •  Tier ${ar.tier}`, x + 62, ry + 32);

                ctx.fillStyle = '#94a3b8';
                ctx.font = '500 11px Inter, Segoe UI, sans-serif';
                ctx.fillText(truncateText(ctx, ar.desc, contentW - 210), x + 62, ry + 50);

                const btnX = x + contentW - 128;
                if (isEq) {
                    drawButton(ctx, ui, btnX, ry + 20, 114, 34, 'Equipped ✓', null, { disabled: true });
                } else if (isOwned) {
                    drawButton(ctx, ui, btnX, ry + 20, 114, 34, 'Equip', (act) => {
                        if (typeof act.sendPacket === 'function') act.sendPacket({ type: 'equip_item', itemType: 'armor', itemId: ar.id });
                        if (typeof act.playClickSound === 'function') act.playClickSound();
                    }, { bg: '#0ea5e9', hoverBg: '#38bdf8', border: '#38bdf8', color: '#06121e' });
                } else {
                    drawButton(ctx, ui, btnX, ry + 20, 114, 34, `Buy ${fmtNum(ar.cost)} G`, (act) => {
                        if (typeof act.sendPacket === 'function') {
                            act.sendPacket({ type: 'buy_item', npcId: npc.id, itemType: 'armor', itemId: ar.id, qty: 1 });
                        }
                        if (typeof act.playBuySound === 'function') act.playBuySound();
                    }, {
                        bg: canAfford ? '#f59e0b' : '#1e293b',
                        hoverBg: '#fbbf24',
                        border: canAfford ? '#fbbf24' : '#334155',
                        color: canAfford ? '#07101f' : '#64748b',
                        disabled: !canAfford
                    });
                }
            }
            popClip(ctx, ui);
            drawScrollbar(ctx, x + w - 6, ly, lh, ui.scrollY, maxScroll);
        } else {
            // Ores & Wood
            const list = ids.map((id) => gd.MATERIALS[id]).filter((m) => m && m.buyPrice > 0);
            const mats = me.materials || {};
            const rowH = 58;
            const gap = 7;
            const maxScroll = Math.max(0, list.length * (rowH + gap) - lh);
            registerScrollArea(ui, x, ly, w, lh, 'scrollY', maxScroll);

            pushClip(ctx, ui, x, ly, w, lh);
            const contentW = w - (maxScroll > 0 ? 14 : 0);
            for (let i = 0; i < list.length; i += 1) {
                const mat = list[i];
                const ry = ly + i * (rowH + gap) - ui.scrollY;
                if (ry + rowH < ly - 8 || ry > ly + lh + 8) continue;

                const ownedQty = Number(mats[mat.id]) || 0;
                const price = mat.buyPrice;
                const can1 = (Number(me.gold) || 0) >= price;
                const can5 = (Number(me.gold) || 0) >= price * 5;

                drawPanel(ctx, x, ry, contentW, rowH, { bg: '#101a2e', border: '#26344d', radius: 9 });
                drawMaterialIcon(ctx, x + 30, ry + rowH / 2, 15, mat);

                ctx.fillStyle = '#f8fafc';
                ctx.font = '700 13.5px Inter, Segoe UI, sans-serif';
                ctx.textAlign = 'left';
                ctx.textBaseline = 'top';
                ctx.fillText(mat.name, x + 56, ry + 9);
                drawBadge(ctx, x + 64 + ctx.measureText(mat.name).width, ry + 8, `OWNED: ${ownedQty}`, '#38bdf8', '#090f1d');

                ctx.fillStyle = '#94a3b8';
                ctx.font = '500 11px Inter, Segoe UI, sans-serif';
                ctx.fillText(truncateText(ctx, mat.desc, contentW - 290), x + 56, ry + 32);

                drawButton(ctx, ui, x + contentW - 216, ry + 13, 102, 32, `Buy 1 (${price}G)`, (act) => {
                    if (typeof act.sendPacket === 'function') {
                        act.sendPacket({ type: 'buy_item', npcId: npc.id, itemType: 'material', itemId: mat.id, qty: 1 });
                    }
                    if (typeof act.playBuySound === 'function') act.playBuySound();
                }, { bg: can1 ? '#16a34a' : '#1e293b', hoverBg: '#22c55e', border: can1 ? '#22c55e' : '#334155', color: can1 ? '#052e16' : '#64748b', font: '700 11px Inter, sans-serif', disabled: !can1 });

                drawButton(ctx, ui, x + contentW - 108, ry + 13, 96, 32, `Buy 5 (${price * 5}G)`, (act) => {
                    if (typeof act.sendPacket === 'function') {
                        act.sendPacket({ type: 'buy_item', npcId: npc.id, itemType: 'material', itemId: mat.id, qty: 5 });
                    }
                    if (typeof act.playBuySound === 'function') act.playBuySound();
                }, { bg: can5 ? '#0ea5e9' : '#1e293b', hoverBg: '#38bdf8', border: can5 ? '#38bdf8' : '#334155', color: can5 ? '#06121e' : '#64748b', font: '700 11px Inter, sans-serif', disabled: !can5 });
            }
            popClip(ctx, ui);
            drawScrollbar(ctx, x + w - 6, ly, lh, ui.scrollY, maxScroll);
        }
    }

    // 7G. Milo — Gold Exchange Merchant (Sell Materials, Relics, Spare Runes & Sell All Monster Drops)
    function drawShopSell(ctx, ui, me, x, y, w, h) {
        const gd = GD();
        const mats = me.materials || {};
        const spareRunes = getAvailableRuneCounts(me);
        const sellables = [];
        let monsterDropValue = 0;
        let monsterDropCount = 0;

        const mKeys = Object.keys(mats);
        for (let i = 0; i < mKeys.length; i += 1) {
            const id = mKeys[i];
            const qty = Number(mats[id]) || 0;
            const def = gd.MATERIALS[id];
            if (qty > 0 && def) {
                const unit = def.sellPrice || 1;
                if (def.category === 'drop') {
                    monsterDropValue += unit * qty;
                    monsterDropCount += qty;
                }
                sellables.push({
                    itemType: 'material',
                    id,
                    def,
                    qty,
                    unitPrice: unit,
                    tag: (def.category || 'mat').toUpperCase()
                });
            }
        }

        const rKeys = Object.keys(spareRunes);
        for (let i = 0; i < rKeys.length; i += 1) {
            const id = rKeys[i];
            const qty = Number(spareRunes[id]) || 0;
            const def = gd.RUNES[id];
            if (qty > 0 && def) {
                sellables.push({
                    itemType: 'rune',
                    id,
                    def,
                    qty,
                    unitPrice: Math.max(50, Math.floor((def.cost || 200) * 0.5)),
                    tag: 'SPARE RUNE'
                });
            }
        }

        // Top Gold Banner: Sell All Monster Drops
        drawPanel(ctx, x, y, w, 52, { bg: 'rgba(251, 191, 36, 0.10)', border: '#eab308', radius: 10 });
        ctx.fillStyle = '#fef08a';
        ctx.font = '700 13.5px Inter, Segoe UI, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(
            monsterDropCount > 0
                ? `Monster Drops in Bag: ${monsterDropCount} items worth +${fmtNum(monsterDropValue)} G`
                : 'No Monster Drops in bag right now — hunt enemies or sell ores & relics below.',
            x + 16, y + 26
        );

        drawButton(ctx, ui, x + w - 266, y + 8, 254, 36,
            monsterDropCount > 0 ? `Sell All Monster Drops (+${fmtNum(monsterDropValue)} G)` : 'Sell All Monster Drops',
            (act) => {
                if (typeof act.sendPacket === 'function') act.sendPacket({ type: 'sell_all_drops' });
                if (typeof act.playBuySound === 'function') act.playBuySound();
            },
            {
                bg: monsterDropCount > 0 ? '#eab308' : '#1e293b',
                hoverBg: '#facc15',
                border: monsterDropCount > 0 ? '#fde047' : '#334155',
                color: monsterDropCount > 0 ? '#1c1917' : '#64748b',
                font: '700 12.5px Inter, sans-serif',
                disabled: monsterDropCount <= 0
            }
        );

        const ly = y + 62;
        const lh = h - 62;
        if (sellables.length === 0) {
            ctx.fillStyle = '#64748b';
            ctx.font = '500 14px Inter, Segoe UI, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('Nothing sellable in your pouch yet!', x + w / 2, ly + lh / 2);
            return;
        }

        const rowH = 58;
        const gap = 7;
        const maxScroll = Math.max(0, sellables.length * (rowH + gap) - lh);
        registerScrollArea(ui, x, ly, w, lh, 'scrollY', maxScroll);

        pushClip(ctx, ui, x, ly, w, lh);
        const contentW = w - (maxScroll > 0 ? 14 : 0);
        for (let i = 0; i < sellables.length; i += 1) {
            const it = sellables[i];
            const ry = ly + i * (rowH + gap) - ui.scrollY;
            if (ry + rowH < ly - 8 || ry > ly + lh + 8) continue;

            drawPanel(ctx, x, ry, contentW, rowH, { bg: '#101a2e', border: it.tag === 'RELIC' ? '#fbbf24' : '#26344d', radius: 9 });
            drawItemPreviewIcon(ctx, x + 30, ry + rowH / 2, 15, it.itemType, it.def, ui.time);

            ctx.fillStyle = '#f8fafc';
            ctx.font = '700 14px Inter, Segoe UI, sans-serif';
            ctx.textAlign = 'left';
            ctx.textBaseline = 'top';
            ctx.fillText(`${it.def.name} (x${it.qty})`, x + 56, ry + 10);

            const tw = ctx.measureText(`${it.def.name} (x${it.qty})`).width;
            drawBadge(ctx, x + 66 + tw, ry + 9, it.tag, it.tag === 'RELIC' ? '#fbbf24' : '#94a3b8', '#090f1d');

            ctx.fillStyle = '#fbbf24';
            ctx.font = '600 11.5px Consolas, monospace';
            ctx.fillText(`${fmtNum(it.unitPrice)} G each  •  Stack: ${fmtNum(it.unitPrice * it.qty)} G`, x + 56, ry + 33);

            drawButton(ctx, ui, x + contentW - 216, ry + 13, 88, 32, `Sell 1`, (act) => {
                if (typeof act.sendPacket === 'function') {
                    act.sendPacket({ type: 'sell_item', itemType: it.itemType, itemId: it.id, qty: 1 });
                }
                if (typeof act.playBuySound === 'function') act.playBuySound();
            }, { bg: '#1e293b', hoverBg: '#f59e0b', border: '#475569', hoverBorder: '#fbbf24', color: '#f8fafc', hoverColor: '#07101f', font: '700 12px Inter, sans-serif' });

            drawButton(ctx, ui, x + contentW - 120, ry + 13, 108, 32, `Sell All (+${fmtNum(it.unitPrice * it.qty)}G)`, (act) => {
                if (typeof act.sendPacket === 'function') {
                    act.sendPacket({ type: 'sell_item', itemType: it.itemType, itemId: it.id, qty: it.qty });
                }
                if (typeof act.playBuySound === 'function') act.playBuySound();
            }, { bg: '#eab308', hoverBg: '#facc15', border: '#fde047', color: '#1c1917', font: '700 11px Inter, sans-serif' });
        }
        popClip(ctx, ui);
        drawScrollbar(ctx, x + w - 6, ly, lh, ui.scrollY, maxScroll);
    }

    // =========================================================
    // 12. MODAL 5: PLAYER-TO-PLAYER TRADE WINDOW
    // =========================================================

    function normalizeOffer(offer) {
        const o = offer || {};
        const mats = {};
        if (o.materials && typeof o.materials === 'object') {
            const keys = Object.keys(o.materials);
            for (let i = 0; i < keys.length; i += 1) {
                const v = Number(o.materials[keys[i]]) || 0;
                if (v > 0) mats[keys[i]] = v;
            }
        }
        const runes = {};
        if (Array.isArray(o.runes)) {
            for (let i = 0; i < o.runes.length; i += 1) {
                if (o.runes[i]) runes[o.runes[i]] = (runes[o.runes[i]] || 0) + 1;
            }
        } else if (o.runes && typeof o.runes === 'object') {
            const keys = Object.keys(o.runes);
            for (let i = 0; i < keys.length; i += 1) {
                const v = Number(o.runes[keys[i]]) || 0;
                if (v > 0) runes[keys[i]] = v;
            }
        }
        return { gold: Math.max(0, Math.floor(Number(o.gold) || 0)), materials: mats, runes };
    }

    function sendTradeOfferUpdate(ui, trade, nextOffer, act) {
        trade.myOffer = nextOffer;
        if (typeof act.sendPacket === 'function') {
            act.sendPacket({
                type: 'trade_update',
                tradeId: trade.tradeId,
                gold: nextOffer.gold,
                materials: { ...nextOffer.materials },
                runes: { ...nextOffer.runes }
            });
        }
    }

    function drawTradeModal(ctx, width, height, ui, state) {
        const gd = GD();
        const me = getPlayer(state);

        // --- MODE A: Player Picker when no active trade yet ---
        if (!ui.activeTrade) {
            const mw = Math.min(520, width - 36);
            const mh = Math.min(440, height - 36);
            const mx = Math.round((width - mw) / 2);
            const my = Math.round((height - mh) / 2);
            ui._modalRect = { x: mx, y: my, w: mw, h: mh };

            drawPanel(ctx, mx, my, mw, mh, { bg: '#0c1322', border: '#38bdf8', lineWidth: 1.8, radius: 14 });
            ctx.fillStyle = '#f8fafc';
            ctx.font = '700 18px Inter, Segoe UI, sans-serif';
            ctx.textAlign = 'left';
            ctx.textBaseline = 'middle';
            ctx.fillText('⇄ PLAYER TRADING', mx + 20, my + 28);

            drawButton(ctx, ui, mx + mw - 44, my + 14, 30, 28, '✕', (act) => {
                closeModal(ui);
                if (typeof act.closeModal === 'function') act.closeModal();
            }, { bg: '#1e293b', hoverBg: '#7f1d1d', hoverBorder: '#ef4444', radius: 7 });

            ctx.fillStyle = '#94a3b8';
            ctx.font = '500 12px Inter, Segoe UI, sans-serif';
            ctx.textAlign = 'left';
            ctx.fillText('Select an adventurer in your lobby to trade Gold, Materials, or spare Runes.', mx + 20, my + 56);

            // Collect online lobby players (excluding self)
            const rawPlayers = (state && state.players) || [];
            const arr = Array.isArray(rawPlayers) ? rawPlayers : Object.values(rawPlayers);
            const selfId = me.id || (state && state.clientId);
            const others = arr.filter((p) => p && p.id !== selfId);

            const lx = mx + 18;
            const ly = my + 74;
            const lw = mw - 36;
            const lh = mh - 92;

            if (others.length === 0) {
                drawPanel(ctx, lx, ly, lw, lh, { bg: 'rgba(15, 23, 42, 0.65)', border: '#1e293b', radius: 10 });
                ctx.fillStyle = '#64748b';
                ctx.font = '500 13.5px Inter, Segoe UI, sans-serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText('No other players in your lobby right now.', lx + lw / 2, ly + lh / 2 - 8);
                ctx.font = '500 12px Inter, Segoe UI, sans-serif';
                ctx.fillText('Share your Room Code to adventure & trade together!', lx + lw / 2, ly + lh / 2 + 16);
                return;
            }

            const rowH = 58;
            const gap = 8;
            const maxScroll = Math.max(0, others.length * (rowH + gap) - lh);
            registerScrollArea(ui, lx, ly, lw, lh, 'scrollY', maxScroll);
            pushClip(ctx, ui, lx, ly, lw, lh);
            const contentW = lw - (maxScroll > 0 ? 12 : 0);
            for (let i = 0; i < others.length; i += 1) {
                const p = others[i];
                const ry = ly + i * (rowH + gap) - ui.scrollY;
                if (ry + rowH < ly - 8 || ry > ly + lh + 8) continue;

                const sameZone = !p.zone || !me.zone || p.zone === me.zone;
                drawPanel(ctx, lx, ry, contentW, rowH, { bg: '#101a2e', border: '#26344d', radius: 9 });

                ctx.beginPath();
                ctx.arc(lx + 28, ry + rowH / 2, 16, 0, Math.PI * 2);
                ctx.fillStyle = p.color || '#38bdf8';
                ctx.fill();
                ctx.fillStyle = '#07101f';
                ctx.font = '700 14px Inter, sans-serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText((p.name || '?')[0].toUpperCase(), lx + 28, ry + rowH / 2 + 1);

                ctx.fillStyle = '#f8fafc';
                ctx.font = '700 14px Inter, Segoe UI, sans-serif';
                ctx.textAlign = 'left';
                ctx.textBaseline = 'top';
                ctx.fillText(p.name || 'Adventurer', lx + 54, ry + 11);

                ctx.fillStyle = sameZone ? '#4ade80' : '#94a3b8';
                ctx.font = '600 11px Consolas, monospace';
                ctx.fillText(`Lv.${p.level || 1}  •  ${sameZone ? 'Nearby' : (p.zone || 'Other Zone')}`, lx + 54, ry + 32);

                drawButton(ctx, ui, lx + contentW - 134, ry + 13, 122, 32, 'Request Trade', (act) => {
                    if (typeof act.sendPacket === 'function') {
                        act.sendPacket({ type: 'trade_request', targetId: p.id });
                    }
                    addToast(ui, `Trade request sent to ${p.name || 'player'}!`, '#38bdf8', 2.6);
                    closeModal(ui);
                }, { bg: '#0ea5e9', hoverBg: '#38bdf8', border: '#38bdf8', color: '#06121e', font: '700 12px Inter, sans-serif' });
            }
            popClip(ctx, ui);
            drawScrollbar(ctx, lx + lw - 5, ly, lh, ui.scrollY, maxScroll);
            return;
        }

        // --- MODE B: Active 2-Column Split Trade Window ---
        const trade = ui.activeTrade;
        const myOffer = normalizeOffer(trade.myOffer || trade.selfOffer);
        const partnerOffer = normalizeOffer(trade.partnerOffer || trade.theirOffer);
        const myLocked = Boolean(trade.myLocked || trade.selfLocked);
        const partnerLocked = Boolean(trade.partnerLocked || trade.theirLocked);

        const mw = Math.min(880, width - 36);
        const mh = Math.min(590, height - 36);
        const mx = Math.round((width - mw) / 2);
        const my = Math.round((height - mh) / 2);
        ui._modalRect = { x: mx, y: my, w: mw, h: mh };

        drawPanel(ctx, mx, my, mw, mh, { bg: '#0c1322', border: '#fbbf24', lineWidth: 1.8, radius: 14 });

        ctx.fillStyle = '#fde68a';
        ctx.font = '700 18px Inter, Segoe UI, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(`⇄ TRADING WITH ${trade.partnerName || 'ADVENTURER'}`, mx + 20, my + 28);

        ctx.fillStyle = '#94a3b8';
        ctx.font = '500 12px Inter, Segoe UI, sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText('Both players must Lock Offer to finalize', mx + mw - 58, my + 28);

        drawButton(ctx, ui, mx + mw - 44, my + 14, 30, 28, '✕', (act) => {
            if (typeof act.sendPacket === 'function') {
                act.sendPacket({ type: 'trade_cancel', tradeId: trade.tradeId });
            }
            ui.activeTrade = null;
            closeModal(ui);
        }, { bg: '#451a1a', hoverBg: '#dc2626', border: '#ef4444', radius: 7 });

        const colY = my + 56;
        const colH = mh - 122;
        const colGap = 14;
        const colW = (mw - 36 - colGap) / 2;
        const leftX = mx + 18;
        const rightX = leftX + colW + colGap;

        // --- LEFT COLUMN: YOUR OFFER + CLICKABLE BAG ITEMS ---
        drawPanel(ctx, leftX, colY, colW, colH, {
            bg: 'rgba(15, 23, 42, 0.80)',
            border: myLocked ? '#22c55e' : '#38bdf8',
            lineWidth: myLocked ? 2 : 1.4,
            radius: 11
        });

        ctx.fillStyle = '#f8fafc';
        ctx.font = '700 14px Inter, Segoe UI, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText('YOUR OFFER', leftX + 14, colY + 20);
        drawBadge(ctx, leftX + colW - 88, colY + 11, myLocked ? 'LOCKED ✓' : 'EDITING', myLocked ? '#4ade80' : '#38bdf8', '#090f1d');

        // Gold Controls (+10, +100, +500, Reset)
        const goldY = colY + 38;
        drawPanel(ctx, leftX + 12, goldY, colW - 24, 58, { bg: '#0c1426', border: '#26344d', radius: 8 });
        drawGoldCoin(ctx, leftX + 26, goldY + 17, 7);
        ctx.fillStyle = '#fbbf24';
        ctx.font = '700 13.5px Consolas, monospace';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${fmtNum(myOffer.gold)} G`, leftX + 39, goldY + 17.5);

        ctx.fillStyle = '#64748b';
        ctx.font = '600 11px Consolas, monospace';
        ctx.textAlign = 'right';
        ctx.fillText(`Bag: ${fmtNum(me.gold)} G`, leftX + colW - 20, goldY + 17.5);

        const gBtns = [
            { l: '+10', d: 10 },
            { l: '+100', d: 100 },
            { l: '+500', d: 500 },
            { l: 'Reset', d: -1 }
        ];
        const gbW = (colW - 44 - 18) / 4;
        for (let i = 0; i < gBtns.length; i += 1) {
            const gb = gBtns[i];
            const gbx = leftX + 20 + i * (gbW + 6);
            drawButton(ctx, ui, gbx, goldY + 31, gbW, 21, gb.l, (act) => {
                const maxG = Math.max(0, Math.floor(Number(me.gold) || 0));
                const nextG = gb.d < 0 ? 0 : Math.min(maxG, myOffer.gold + gb.d);
                sendTradeOfferUpdate(ui, trade, { ...myOffer, gold: nextG }, act);
            }, {
                bg: gb.d < 0 ? '#331d1d' : '#162033',
                hoverBg: gb.d < 0 ? '#7f1d1d' : '#1e3a5f',
                border: gb.d < 0 ? '#7f1d1d' : '#334155',
                font: '700 10.5px Consolas, monospace',
                radius: 5,
                disabled: myLocked
            });
        }

        // Offered Items List (click to remove 1)
        const offY = goldY + 66;
        const offH = 124;
        drawPanel(ctx, leftX + 12, offY, colW - 24, offH, { bg: '#090f1d', border: '#1e293b', radius: 8 });
        ctx.fillStyle = '#94a3b8';
        ctx.font = '700 10px Consolas, monospace';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText('OFFERED ITEMS (CLICK TO REMOVE)', leftX + 20, offY + 7);

        const myOfferItems = [];
        Object.keys(myOffer.materials).forEach((id) => {
            if (myOffer.materials[id] > 0 && gd.MATERIALS[id]) {
                myOfferItems.push({ kind: 'material', id, def: gd.MATERIALS[id], qty: myOffer.materials[id] });
            }
        });
        Object.keys(myOffer.runes).forEach((id) => {
            if (myOffer.runes[id] > 0 && gd.RUNES[id]) {
                myOfferItems.push({ kind: 'rune', id, def: gd.RUNES[id], qty: myOffer.runes[id] });
            }
        });

        if (myOfferItems.length === 0) {
            ctx.fillStyle = '#475569';
            ctx.font = '500 12px Inter, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('Click items below to add to your offer', leftX + colW / 2, offY + offH / 2 + 8);
        } else {
            const chipCols = 2;
            const chipW = (colW - 44 - 8) / chipCols;
            for (let i = 0; i < Math.min(myOfferItems.length, 6); i += 1) {
                const it = myOfferItems[i];
                const cx = leftX + 20 + (i % 2) * (chipW + 8);
                const cy = offY + 24 + Math.floor(i / 2) * 32;
                drawButton(ctx, ui, cx, cy, chipW, 27, `${truncateText(ctx, it.def.name, chipW - 50)} x${it.qty}`, (act) => {
                    const nextM = { ...myOffer.materials };
                    const nextR = { ...myOffer.runes };
                    if (it.kind === 'material') {
                        nextM[it.id] = Math.max(0, (nextM[it.id] || 0) - 1);
                        if (nextM[it.id] <= 0) delete nextM[it.id];
                    } else {
                        nextR[it.id] = Math.max(0, (nextR[it.id] || 0) - 1);
                        if (nextR[it.id] <= 0) delete nextR[it.id];
                    }
                    sendTradeOfferUpdate(ui, trade, { gold: myOffer.gold, materials: nextM, runes: nextR }, act);
                }, {
                    bg: '#13243f',
                    hoverBg: '#451a1a',
                    border: '#38bdf8',
                    hoverBorder: '#ef4444',
                    font: '600 11px Inter, sans-serif',
                    align: 'left',
                    radius: 6,
                    disabled: myLocked
                });
            }
        }

        // Scrollable Addable Bag List (Materials + Spare Runes)
        const bagY = offY + offH + 10;
        const bagH = colY + colH - bagY - 10;
        ctx.fillStyle = '#94a3b8';
        ctx.font = '700 10px Consolas, monospace';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText('YOUR BAG — CLICK TO ADD 1', leftX + 16, bagY);

        const addList = [];
        const mats = me.materials || {};
        Object.keys(mats).forEach((id) => {
            const avail = (Number(mats[id]) || 0) - (myOffer.materials[id] || 0);
            if (avail > 0 && gd.MATERIALS[id]) addList.push({ kind: 'material', id, def: gd.MATERIALS[id], avail });
        });
        const spares = getAvailableRuneCounts(me);
        Object.keys(spares).forEach((id) => {
            const avail = (Number(spares[id]) || 0) - (myOffer.runes[id] || 0);
            if (avail > 0 && gd.RUNES[id]) addList.push({ kind: 'rune', id, def: gd.RUNES[id], avail });
        });

        const blX = leftX + 12;
        const blY = bagY + 16;
        const blW = colW - 24;
        const blH = bagH - 16;
        const bRowH = 34;
        const maxSc = Math.max(0, addList.length * (bRowH + 5) - blH);
        registerScrollArea(ui, blX, blY, blW, blH, 'scrollY', maxSc);

        pushClip(ctx, ui, blX, blY, blW, blH);
        const bw2 = blW - (maxSc > 0 ? 10 : 0);
        if (addList.length === 0) {
            ctx.fillStyle = '#475569';
            ctx.font = '500 12px Inter, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('No more materials or spare runes available.', blX + blW / 2, blY + blH / 2);
        } else {
            for (let i = 0; i < addList.length; i += 1) {
                const it = addList[i];
                const ry = blY + i * (bRowH + 5) - ui.scrollY;
                if (ry + bRowH < blY - 6 || ry > blY + blH + 6) continue;

                drawButton(ctx, ui, blX, ry, bw2, bRowH, '', (act) => {
                    const nextM = { ...myOffer.materials };
                    const nextR = { ...myOffer.runes };
                    if (it.kind === 'material') nextM[it.id] = (nextM[it.id] || 0) + 1;
                    else nextR[it.id] = (nextR[it.id] || 0) + 1;
                    sendTradeOfferUpdate(ui, trade, { gold: myOffer.gold, materials: nextM, runes: nextR }, act);
                }, { bg: '#101a2e', hoverBg: '#192b49', border: '#26344d', radius: 7, disabled: myLocked });

                drawItemPreviewIcon(ctx, blX + 18, ry + bRowH / 2, 10, it.kind, it.def, ui.time);
                ctx.fillStyle = '#f8fafc';
                ctx.font = '600 12px Inter, sans-serif';
                ctx.textAlign = 'left';
                ctx.textBaseline = 'middle';
                ctx.fillText(truncateText(ctx, it.def.name, bw2 - 92), blX + 34, ry + bRowH / 2);
                ctx.fillStyle = '#38bdf8';
                ctx.font = '700 11px Consolas, monospace';
                ctx.textAlign = 'right';
                ctx.fillText(`+ Add (${it.avail})`, blX + bw2 - 10, ry + bRowH / 2);
            }
        }
        popClip(ctx, ui);
        drawScrollbar(ctx, blX + blW - 5, blY, blH, ui.scrollY, maxSc);

        // --- RIGHT COLUMN: PARTNER'S OFFER ---
        drawPanel(ctx, rightX, colY, colW, colH, {
            bg: 'rgba(15, 23, 42, 0.80)',
            border: partnerLocked ? '#22c55e' : '#334155',
            lineWidth: partnerLocked ? 2 : 1.4,
            radius: 11
        });

        ctx.fillStyle = '#f8fafc';
        ctx.font = '700 14px Inter, Segoe UI, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${truncateText(ctx, (trade.partnerName || 'PARTNER').toUpperCase(), colW - 120)}'S OFFER`, rightX + 14, colY + 20);
        drawBadge(ctx, rightX + colW - 92, colY + 11, partnerLocked ? 'LOCKED ✓' : 'WAITING', partnerLocked ? '#4ade80' : '#fbbf24', '#090f1d');

        // Partner Gold box
        drawPanel(ctx, rightX + 12, goldY, colW - 24, 58, { bg: '#0c1426', border: '#26344d', radius: 8 });
        drawGoldCoin(ctx, rightX + 30, goldY + 29, 10);
        ctx.fillStyle = '#fbbf24';
        ctx.font = '700 18px Consolas, monospace';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${fmtNum(partnerOffer.gold)} G`, rightX + 48, goldY + 30);

        // Partner Offered Items
        const pItems = [];
        Object.keys(partnerOffer.materials).forEach((id) => {
            if (partnerOffer.materials[id] > 0 && gd.MATERIALS[id]) {
                pItems.push({ kind: 'material', id, def: gd.MATERIALS[id], qty: partnerOffer.materials[id] });
            }
        });
        Object.keys(partnerOffer.runes).forEach((id) => {
            if (partnerOffer.runes[id] > 0 && gd.RUNES[id]) {
                pItems.push({ kind: 'rune', id, def: gd.RUNES[id], qty: partnerOffer.runes[id] });
            }
        });

        const pListY = goldY + 70;
        const pListH = colY + colH - pListY - 12;
        drawPanel(ctx, rightX + 12, pListY, colW - 24, pListH, { bg: '#090f1d', border: '#1e293b', radius: 8 });

        if (pItems.length === 0) {
            ctx.fillStyle = '#475569';
            ctx.font = '500 13px Inter, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('No items offered by partner yet.', rightX + colW / 2, pListY + pListH / 2);
        } else {
            const prH = 42;
            const pMax = Math.max(0, pItems.length * (prH + 6) - (pListH - 16));
            registerScrollArea(ui, rightX + 16, pListY + 8, colW - 32, pListH - 16, 'secondaryScrollY', pMax);
            pushClip(ctx, ui, rightX + 16, pListY + 8, colW - 32, pListH - 16);
            for (let i = 0; i < pItems.length; i += 1) {
                const it = pItems[i];
                const ry = pListY + 10 + i * (prH + 6) - ui.secondaryScrollY;
                drawPanel(ctx, rightX + 18, ry, colW - 44, prH, { bg: '#101a2e', border: '#26344d', radius: 7 });
                drawItemPreviewIcon(ctx, rightX + 38, ry + prH / 2, 12, it.kind, it.def, ui.time);
                ctx.fillStyle = '#f8fafc';
                ctx.font = '600 13px Inter, sans-serif';
                ctx.textAlign = 'left';
                ctx.textBaseline = 'middle';
                ctx.fillText(it.def.name, rightX + 58, ry + prH / 2);
                ctx.fillStyle = '#4ade80';
                ctx.font = '700 13px Consolas, monospace';
                ctx.textAlign = 'right';
                ctx.fillText(`x${it.qty}`, rightX + colW - 36, ry + prH / 2);
            }
            popClip(ctx, ui);
        }

        // --- BOTTOM ACTION BAR ---
        const footY = my + mh - 52;
        drawButton(ctx, ui, leftX, footY, 150, 38, 'Cancel Trade', (act) => {
            if (typeof act.sendPacket === 'function') {
                act.sendPacket({ type: 'trade_cancel', tradeId: trade.tradeId });
            }
            ui.activeTrade = null;
            closeModal(ui);
        }, { bg: '#451a1a', hoverBg: '#dc2626', border: '#ef4444', color: '#fecaca', font: '700 13px Inter, sans-serif' });

        drawButton(ctx, ui, rightX + colW - 190, footY, 190, 38,
            myLocked ? 'Unlock Offer' : '✓ Lock Offer',
            (act) => {
                trade.myLocked = !myLocked;
                if (typeof act.sendPacket === 'function') {
                    act.sendPacket({ type: 'trade_lock', tradeId: trade.tradeId, locked: !myLocked });
                }
                if (typeof act.playClickSound === 'function') act.playClickSound();
            },
            {
                bg: myLocked ? '#d97706' : '#22c55e',
                hoverBg: myLocked ? '#f59e0b' : '#4ade80',
                border: myLocked ? '#fbbf24' : '#22c55e',
                color: '#052e16',
                font: '700 14px Inter, sans-serif'
            }
        );
    }

    // =========================================================
    // 13. MODAL DISPATCHER & TOASTS
    // =========================================================

    function drawModal(ctx, width, height, ui, state) {
        if (!ui || !ui.activeModal) return;
        if (ui._modalDrawnToken === ui._frameToken) return;
        ui._modalDrawnToken = ui._frameToken;

        // Isolate modal input: prevent clicking/scrolling HUD or lobby widgets behind backdrop
        ui._buttons.length = 0;
        ui._inputs.length = 0;
        ui._scrollAreas.length = 0;

        // Soft dark backdrop dim
        ctx.save();
        ctx.fillStyle = 'rgba(2, 6, 23, 0.72)';
        ctx.fillRect(0, 0, width, height);
        ctx.restore();

        switch (ui.activeModal) {
            case 'account':
                drawAccountModal(ctx, width, height, ui, state);
                break;
            case 'spellbook':
                drawSpellbookModal(ctx, width, height, ui, state);
                break;
            case 'inventory':
                drawInventoryModal(ctx, width, height, ui, state);
                break;
            case 'skills':
                drawSkillsModal(ctx, width, height, ui, state);
                break;
            case 'shop':
                drawShopModal(ctx, width, height, ui, state);
                break;
            case 'trade':
                drawTradeModal(ctx, width, height, ui, state);
                break;
            default:
                break;
        }
    }

    function drawToasts(ctx, width, height, ui) {
        if (!ui || !ui.toasts || ui.toasts.length === 0) return;
        if (ui._toastsDrawnToken === ui._frameToken) return;
        ui._toastsDrawnToken = ui._frameToken;

        const baseY = ui._screen === 'game' ? height - 102 : height - 48;
        ctx.save();
        ctx.font = '600 13px Inter, Segoe UI, sans-serif';
        for (let i = ui.toasts.length - 1, stack = 0; i >= 0; i -= 1, stack += 1) {
            const t = ui.toasts[i];
            if (t.timer <= 0) continue;
            const alpha = Math.min(1, t.timer * 2.2);
            const tw = Math.min(width - 40, ctx.measureText(t.text).width + 36);
            const tx = Math.round((width - tw) / 2);
            const ty = baseY - stack * 40;

            ctx.globalAlpha = alpha;
            drawRoundRect(ctx, tx, ty, tw, 32, 999);
            ctx.fillStyle = 'rgba(11, 17, 32, 0.96)';
            ctx.fill();
            ctx.strokeStyle = t.color || '#38bdf8';
            ctx.lineWidth = 1.5;
            ctx.stroke();

            ctx.fillStyle = t.color || '#f8fafc';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(t.text, width / 2, ty + 16.5);
        }
        ctx.restore();
    }

    // =========================================================
    // 14. PUBLIC EXPORT (window.GameUI)
    // =========================================================

    root.GameUI = {
        // State & Lifecycle
        createUIState,
        openModal,
        closeModal,
        addToast,
        showToast: addToast,
        addChatMessage,
        updateUI,
        getCursor,
        isPointerOverUI,
        computeBuildStats,

        // Input Engine
        handlePointerDown,
        handlePointerMove,
        handlePointerUp,
        handleWheel,
        handleKeyDown,

        // Screens & Rendering
        drawBackground,
        drawLobbyBrowser,
        drawLobbyRoom,
        drawHUD,
        drawModal,
        drawToasts,

        // Reusable Iconography & Primitives
        drawRoundRect,
        drawSpellSigil,
        drawItemPreviewIcon,
        drawGoldCoin
    };
}(typeof window !== 'undefined' ? window : globalThis));
