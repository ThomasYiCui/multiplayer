/**
 * Adventure Game Online — Main Client Integrator
 *
 * Connects MultiplayerClient (`network.js`), GameData (`shared/gameData.js`),
 * DungeonGen (`shared/dungeonGen.js`), CombatEngine (`client/combat.js`),
 * WorldRenderer (`client/renderer.js`), and GameUI (`client/ui.js`) on `#canvi`.
 */

(function () {
    'use strict';

    const canvas = document.getElementById('canvi');
    const ctx = canvas.getContext('2d');

    const GD = window.GameData;
    const DG = window.DungeonGen;
    const CE = window.CombatEngine;
    const WR = window.WorldRenderer;
    const UI = window.GameUI;

    const server = new MultiplayerClient();
    window.server = server;

    // Optional purchase SFX (original adventuregame buy.mp3)
    const buyAudio = new Audio('buy.mp3');
    buyAudio.volume = 0.45;
    function playBuySound() {
        try {
            buyAudio.currentTime = 0;
            buyAudio.play().catch(() => {});
        } catch (_err) {}
    }

    // =========================================================
    // VIEWPORT & CAMERA STATE
    // =========================================================

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const camera = { x: 0, y: 0, zoom: 1, shakeX: 0, shakeY: 0 };

    function resize() {
        width = window.innerWidth;
        height = window.innerHeight;
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    window.addEventListener('resize', resize);
    resize();

    // =========================================================
    // CORE CLIENT STATE
    // =========================================================

    let screen = 'browser'; // 'browser' | 'lobby' | 'game'
    let lobbies = [];
    let currentLobby = null;

    const account = {
        loggedIn: false,
        username: null
    };

    const ui = UI.createUIState();
    const combat = CE.createCombatState();
    window.combatState = combat;

    // Load saved localStorage profile immediately for seamless guest persistence
    let localSaveKey = CE.SaveManager.DEFAULT_KEY;
    let profile = CE.SaveManager.loadLocal(localSaveKey) || CE.SaveManager.createDefaultProfile();
    let derivedStats = CE.computeClientStats(profile);

    // Current generated world geometry (Overworld or active Dungeon)
    let worldSeed = 42;
    let currentZone = 'overworld';
    let overworldGeom = DG.generateOverworld(worldSeed);
    let activeWorld = overworldGeom;
    const dungeonCache = new Map();

    // Spell & consumable client cooldown timers (synced visually with hotbar)
    const spellCooldowns = [0, 0, 0, 0];
    let consumableCooldown = 0;
    let localAutosaveTimer = 0;

    // Input state
    const keys = Object.create(null);
    const mouse = { x: width / 2, y: height / 2, down: false, justPressed: false };
    let dashJustPressed = false;

    function getDungeonGeometry(dungeonId, seed) {
        const key = `${dungeonId}_${seed}`;
        if (!dungeonCache.has(key)) {
            dungeonCache.set(key, DG.generateDungeon(dungeonId, seed));
        }
        return dungeonCache.get(key);
    }

    function switchZone(zoneId, seed, spawnPos) {
        currentZone = zoneId || 'overworld';
        if (currentZone === 'overworld') {
            if (seed && seed !== worldSeed) {
                worldSeed = seed;
                overworldGeom = DG.generateOverworld(worldSeed);
            }
            activeWorld = overworldGeom;
        } else {
            activeWorld = getDungeonGeometry(currentZone, seed || worldSeed);
        }

        const spawn = spawnPos || (activeWorld.spawn ? activeWorld.spawn : { x: 0, y: 140 });
        CE.resetZoneState(combat, spawn, currentZone, currentZone === 'overworld' ? null : currentZone);
        camera.x = combat.player.x;
        camera.y = combat.player.y;
    }

    function saveProgressLocally() {
        const key = account.loggedIn && account.username
            ? `mp_adv_acc_${account.username.toLowerCase()}`
            : localSaveKey;
        CE.SaveManager.saveLocal(key, profile);
    }

    // =========================================================
    // ACTION DISPATCHER PASSED TO UI
    // =========================================================

    function triggerSpellSlot(slotIndex) {
        if (screen !== 'game' || ui.activeModal || combat.player.dead) return;
        const equipped = Array.isArray(profile.equippedSpells) ? profile.equippedSpells : [];
        const spellId = equipped[slotIndex];
        if (!spellId) return;
        const def = GD.SPELLS[spellId];
        if (!def) return;
        if (spellCooldowns[slotIndex] > 0) return;

        const manaCost = Math.max(1, Math.round(def.manaCost * (derivedStats.manaCostMult || 1)));
        if (combat.player.mana < manaCost) {
            UI.addToast(ui, 'Not enough Mana!', '#60a5fa', 1.4);
            return;
        }

        const cd = Math.max(0.08, def.cooldown * (derivedStats.spellCdMult || 1));
        spellCooldowns[slotIndex] = cd;
        combat.player.mana = Math.max(0, combat.player.mana - manaCost);

        server.send_packet({
            type: 'cast_spell',
            slot: slotIndex,
            spellId,
            angle: combat.player.aimAngle
        });
    }

    function triggerQuickConsumable(kind) {
        if (screen !== 'game' || combat.player.dead || consumableCooldown > 0) return;
        const cons = profile.consumables || {};
        let itemId = null;
        if (kind === 'hp') {
            if ((cons.health_potion || 0) > 0) itemId = 'health_potion';
            else if ((cons.bandage || 0) > 0) itemId = 'bandage';
            else if ((cons.elixir || 0) > 0) itemId = 'elixir';
        } else if (kind === 'mana') {
            if ((cons.mana_potion || 0) > 0) itemId = 'mana_potion';
            else if ((cons.elixir || 0) > 0) itemId = 'elixir';
        } else if ((cons[kind] || 0) > 0) {
            itemId = kind;
        }

        if (!itemId) {
            UI.addToast(ui, kind === 'mana' ? 'No Mana Potions left!' : 'No Healing items left!', '#fbbf24', 1.6);
            return;
        }
        const def = GD.CONSUMABLES[itemId];
        consumableCooldown = def ? (def.cooldown || 3) : 3;
        server.send_packet({ type: 'use_consumable', itemId });
    }

    function selectHotbarSlot(slot) {
        if (slot !== 'weapon' && slot !== 'pickaxe' && slot !== 'axe') return;
        combat.player.activeSlot = slot;
        server.send_packet({ type: 'select_slot', slot });
    }

    function tryWorldInteract() {
        if (screen !== 'game' || ui.activeModal || combat.player.dead) return false;
        const px = combat.player.x;
        const py = combat.player.y;

        if (currentZone === 'overworld') {
            // 1. Check Town NPCs
            let nearestNpc = null;
            let bestDist = 115;
            for (let i = 0; i < GD.TOWN_NPCS.length; i += 1) {
                const npc = GD.TOWN_NPCS[i];
                const d = Math.hypot(px - npc.x, py - npc.y);
                if (d < bestDist) {
                    bestDist = d;
                    nearestNpc = npc;
                }
            }
            if (nearestNpc) {
                UI.openModal(ui, 'shop', { npcId: nearestNpc.id });
                return true;
            }

            // 2. Check Dungeon Portals
            const portals = activeWorld.portals || [];
            for (let i = 0; i < portals.length; i += 1) {
                const p = portals[i];
                if (Math.hypot(px - p.x, py - p.y) < (p.r || 64) + 55) {
                    server.send_packet({ type: 'enter_dungeon', dungeonId: p.dungeonId });
                    return true;
                }
            }
        } else if (activeWorld.exitPortal) {
            const ep = activeWorld.exitPortal;
            if (Math.hypot(px - ep.x, py - ep.y) < (ep.r || 52) + 58) {
                server.send_packet({ type: 'exit_dungeon' });
                return true;
            }
        }
        return false;
    }

    const uiActions = {
        sendPacket(packet) {
            if (!packet || typeof packet !== 'object') return;
            // Attach localStorage save when joining or creating account so progress carries over
            if (packet.type === 'account_register' || packet.type === 'join_lobby') {
                packet = Object.assign({}, packet, { saveData: profile });
            }
            if (packet.type === 'select_slot' && packet.slot) {
                combat.player.activeSlot = packet.slot;
            }
            if (packet.type === 'buy_item' || packet.type === 'craft_item' || packet.type === 'sell_item' || packet.type === 'sell_all_drops') {
                playBuySound();
            }
            server.send_packet(packet);
        },
        playBuySound,
        playClickSound() {},
        closeModal() {
            UI.closeModal(ui);
        },
        onSelectHotbar(slot) {
            selectHotbarSlot(slot);
        },
        onCastSpell(slotIndex) {
            triggerSpellSlot(slotIndex);
        },
        onUseConsumable(itemId) {
            triggerQuickConsumable(itemId);
        },
        onDash() {
            dashJustPressed = true;
        },
        onRecallTown() {
            server.send_packet({ type: 'recall_town' });
        },
        onReturnToLobby() {
            saveProgressLocally();
            server.send_packet({ type: 'return_to_lobby' });
        },
        onGuestLogout() {
            account.loggedIn = false;
            account.username = null;
            server.send_packet({ type: 'account_logout' });
        }
    };

    // =========================================================
    // DOM INPUT LISTENERS
    // =========================================================

    canvas.addEventListener('pointermove', (e) => {
        mouse.x = e.clientX;
        mouse.y = e.clientY;
        UI.handlePointerMove(ui, mouse.x, mouse.y);
    });

    canvas.addEventListener('pointerdown', (e) => {
        mouse.x = e.clientX;
        mouse.y = e.clientY;

        const consumed = UI.handlePointerDown(ui, mouse.x, mouse.y, uiActions);
        if (consumed) return;

        if (screen === 'game' && !ui.activeModal && e.button === 0) {
            mouse.down = true;
            mouse.justPressed = true;
        }
    });

    window.addEventListener('pointerup', () => {
        mouse.down = false;
        UI.handlePointerUp(ui);
    });

    canvas.addEventListener('wheel', (e) => {
        if (screen !== 'game' || ui.activeModal || ui.chatOpen) {
            e.preventDefault();
            UI.handleWheel(ui, e.deltaY);
        }
    }, { passive: false });

    window.addEventListener('keydown', (e) => {
        const consumed = UI.handleKeyDown(ui, e, uiActions);
        if (consumed) return;

        const k = e.key.toLowerCase();
        keys[k] = true;
        keys[e.code] = true;

        if (screen !== 'game' || ui.activeModal) return;

        if (e.key === 'Shift' && !e.repeat) {
            dashJustPressed = true;
        } else if (k === '1') {
            selectHotbarSlot('weapon');
        } else if (k === '2') {
            selectHotbarSlot('pickaxe');
        } else if (k === '3') {
            selectHotbarSlot('axe');
        } else if (k === 'e') {
            triggerSpellSlot(0);
        } else if (k === 'q') {
            triggerSpellSlot(1);
        } else if (k === 'f') {
            triggerSpellSlot(2);
        } else if (k === 't') {
            triggerSpellSlot(3);
        } else if (k === 'b' && !e.repeat) {
            triggerQuickConsumable('hp');
        } else if (k === 'n' && !e.repeat) {
            triggerQuickConsumable('mana');
        } else if (k === 'h' && !e.repeat) {
            server.send_packet({ type: 'recall_town' });
        } else if (e.code === 'Space' && !e.repeat) {
            e.preventDefault();
            tryWorldInteract();
        }
    });

    window.addEventListener('keyup', (e) => {
        keys[e.key.toLowerCase()] = false;
        keys[e.code] = false;
    });

    window.addEventListener('blur', () => {
        for (const k in keys) keys[k] = false;
        mouse.down = false;
    });

    // =========================================================
    // NETWORK HANDLERS (`MultiplayerClient`)
    // =========================================================

    server.on('connect', () => {
        server.send_packet({ type: 'get_lobbies' });
        if (!account.loggedIn && profile) {
            server.send_packet({ type: 'load_profile', saveData: profile });
        }
    });

    server.on('disconnect', () => {
        saveProgressLocally();
        currentLobby = null;
        screen = 'browser';
        ui.activeTrade = null;
        ui.tradeInvite = null;
        UI.closeModal(ui);
        UI.addToast(ui, 'Disconnected from server. Reconnecting...', '#f87171', 4);
    });

    function mapServerTradeToUI(t) {
        if (!t) return null;
        const selfId = server.clientId;
        const amA = t.aId === selfId;
        const partnerId = amA ? t.bId : t.aId;
        const partnerName = amA ? t.bName : t.aName;
        const offers = t.offers || {};
        const locked = t.locked || {};
        return {
            tradeId: t.tradeId,
            status: t.status,
            partnerId,
            partnerName,
            myOffer: offers[selfId] || { gold: 0, materials: {}, runes: {} },
            partnerOffer: offers[partnerId] || { gold: 0, materials: {}, runes: {} },
            myLocked: Boolean(locked[selfId]),
            partnerLocked: Boolean(locked[partnerId])
        };
    }

    function applyServerProfile(newProfile, hp, mana, stamina) {
        if (newProfile && typeof newProfile === 'object') {
            profile = newProfile;
            derivedStats = CE.computeClientStats(profile);
            combat.player.maxHp = derivedStats.maxHp;
            combat.player.maxMana = derivedStats.maxMana;
            combat.player.maxStamina = derivedStats.maxStamina;
            saveProgressLocally();
        }
        if (typeof hp === 'number') combat.player.hp = hp;
        if (typeof mana === 'number') combat.player.mana = mana;
        if (typeof stamina === 'number') combat.player.stamina = stamina;
    }

    server.on_recieve((json) => {
        const type = json.type;

        if (type === 'welcome') {
            if (json.client?.name && !ui.inputs.name) {
                ui.inputs.name = json.client.name;
            }
            return;
        }

        // --- ACCOUNT AUTH ---
        if (type === 'auth_result') {
            if (json.mode === 'logout') {
                account.loggedIn = false;
                account.username = null;
                ui.accountStatus = 'Switched to Guest (LocalStorage Auto-Save)';
                ui.accountStatusColor = '#94a3b8';
                UI.addToast(ui, 'Logged out — using LocalStorage save.', '#94a3b8', 2.5);
                return;
            }
            if (json.ok) {
                account.loggedIn = true;
                account.username = json.username;
                ui.inputs.name = json.username;
                if (json.saveData) {
                    applyServerProfile(json.saveData);
                }
                ui.accountStatus = `Signed in as ${json.username} (Cloud Save Active)`;
                ui.accountStatusColor = '#4ade80';
                UI.addToast(ui, `Welcome, ${json.username}! Cloud save loaded.`, '#4ade80', 3.0);
                UI.closeModal(ui);
            } else {
                ui.accountStatus = json.message || 'Authentication failed.';
                ui.accountStatusColor = '#f87171';
            }
            return;
        }

        // --- LOBBIES ---
        if (type === 'lobbies_list') {
            lobbies = Array.isArray(json.lobbies) ? json.lobbies : [];
            return;
        }
        if (type === 'lobby_joined') {
            currentLobby = json.lobby;
            screen = currentLobby.status === 'in_game' ? 'game' : 'lobby';
            UI.closeModal(ui);
            return;
        }
        if (type === 'lobby_updated') {
            currentLobby = json.lobby;
            if (screen === 'game' && currentLobby.status === 'waiting') {
                screen = 'lobby';
                ui.activeTrade = null;
                ui.tradeInvite = null;
                UI.closeModal(ui);
            }
            return;
        }
        if (type === 'lobby_left') {
            currentLobby = null;
            screen = 'browser';
            ui.activeTrade = null;
            ui.tradeInvite = null;
            UI.closeModal(ui);
            return;
        }
        if (type === 'lobby_error') {
            UI.addToast(ui, json.message || 'Lobby error', '#f87171', 3.2);
            return;
        }
        if (type === 'game_started') {
            currentLobby = json.lobby;
            screen = 'game';
            if (json.worldSeed) worldSeed = json.worldSeed;
            UI.closeModal(ui);
            return;
        }

        // --- WORLD & PROFILE SYNC ---
        if (type === 'world_init') {
            screen = 'game';
            if (json.profile) applyServerProfile(json.profile);
            switchZone(json.zone || 'overworld', json.worldSeed || worldSeed, json.spawn);
            if (json.snapshot) {
                CE.applyWorldSnapshot(combat, json.snapshot, server.clientId);
            }
            return;
        }

        if (type === 'zone_changed') {
            const seedForZone = json.zone === 'overworld' ? (json.worldSeed || worldSeed) : (json.dungeonSeed || worldSeed);
            switchZone(json.zone, seedForZone, json.spawn);
            if (json.snapshot) {
                CE.applyWorldSnapshot(combat, json.snapshot, server.clientId);
            }
            if (json.dungeonName) {
                UI.addToast(ui, `Entered ${json.dungeonName}!`, '#38bdf8', 3.0);
            }
            return;
        }

        if (type === 'world_state') {
            if (screen !== 'game') return;
            if (json.zone && json.zone !== currentZone) return;
            CE.applyWorldSnapshot(combat, json, server.clientId);
            return;
        }

        if (type === 'profile_update') {
            applyServerProfile(json.profile, json.hp, json.mana, json.stamina);
            return;
        }

        // --- ZERO-LAG COMBAT & DASH FX ---
        if (type === 'combat_fx') {
            if (screen !== 'game') return;
            CE.applyCombatFx(combat, json, server.clientId);
            if (json.kind === 'wave_banner' && json.label) {
                UI.addToast(ui, json.label, '#38bdf8', 3.5);
            } else if (json.kind === 'boss_victory') {
                UI.addToast(ui, `Boss Defeated: ${json.bossName || 'Boss'}!`, '#fbbf24', 4.5);
            } else if (json.kind === 'level_up' && json.playerId === server.clientId) {
                UI.addToast(ui, `LEVEL UP! Reached Level ${json.level} (+${json.spGained || 1} SP)`, '#fbbf24', 3.5);
            }
            return;
        }

        if (type === 'player_dash_fx') {
            if (screen !== 'game' || json.playerId === server.clientId) return;
            CE.spawnDashAfterimage(combat, json.x, json.y, json.angle || 0, json.color || '#38bdf8');
            CE.spawnParticles(combat, json.x, json.y, 8, {
                color: '#7dd3fc',
                speedMin: 50,
                speedMax: 160,
                life: 0.28,
                size: 4
            });
            return;
        }

        // --- TRADING ---
        if (type === 'trade_request') {
            ui.tradeInvite = {
                tradeId: json.tradeId,
                fromId: json.fromId,
                fromName: json.fromName
            };
            UI.addToast(ui, `${json.fromName} wants to trade!`, '#38bdf8', 4.0);
            return;
        }
        if (type === 'trade_state') {
            ui.tradeInvite = null;
            ui.activeTrade = mapServerTradeToUI(json.trade);
            UI.openModal(ui, 'trade');
            return;
        }
        if (type === 'trade_completed') {
            ui.activeTrade = null;
            if (ui.activeModal === 'trade') UI.closeModal(ui);
            playBuySound();
            return;
        }
        if (type === 'trade_cancelled') {
            ui.activeTrade = null;
            ui.tradeInvite = null;
            if (ui.activeModal === 'trade') UI.closeModal(ui);
            if (json.reason) UI.addToast(ui, json.reason, '#fbbf24', 2.8);
            return;
        }

        // --- TOASTS & CHAT ---
        if (type === 'toast') {
            const colors = { info: '#38bdf8', success: '#4ade80', warn: '#fbbf24', error: '#f87171' };
            UI.addToast(ui, json.text, colors[json.tone] || json.color || '#38bdf8', 3.0);
            return;
        }

        if (type === 'chat') {
            UI.addChatMessage(ui, {
                senderName: json.senderName,
                senderColor: json.senderColor,
                text: json.text,
                timestamp: json.timestamp
            });
            return;
        }

        if (type === 'system') {
            UI.addChatMessage(ui, {
                system: true,
                text: json.text,
                timestamp: json.timestamp
            });
        }
    });

    server.connect();

    // =========================================================
    // RENDER STATE ADAPTERS
    // =========================================================

    function buildRenderState() {
        const lp = combat.player;
        const localRenderPlayer = {
            id: server.clientId || 'local',
            name: (account.loggedIn && account.username) || ui.inputs.name || server.clientInfo?.name || 'Adventurer',
            color: server.clientInfo?.color || '#38bdf8',
            x: lp.x,
            y: lp.y,
            r: lp.r,
            angle: lp.r,
            swingAngle: lp.r,
            swingVel: lp.swingVel,
            radius: lp.radius,
            hp: lp.hp,
            maxHp: lp.maxHp,
            level: profile.level || 1,
            activeSlot: lp.activeSlot,
            activeTool: lp.activeSlot,
            weapon: profile.weapon,
            armor: profile.armor,
            pickaxe: profile.pickaxe,
            axe: profile.axe,
            enchantment: profile.enchantment,
            armorEnchantment: profile.armorEnchantment,
            weaponRunes: profile.weaponRunes,
            armorRunes: profile.armorRunes,
            isDashing: lp.dashTimer > 0,
            dashTimer: lp.dashTimer,
            invuln: lp.invulnTimer > 0,
            invulnTimer: lp.invulnTimer,
            walkPhase: lp.walkPhase,
            hitFlash: lp.hitFlash,
            dead: lp.dead,
            weaponTrail: combat.weaponTrail
        };

        const players = [localRenderPlayer];
        for (const rp of combat.remotePlayers.values()) {
            players.push(rp);
        }

        // Enrich static overworld resource nodes with live hit/depleted FX
        let resourceNodes = null;
        if (activeWorld.resourceNodes) {
            resourceNodes = activeWorld.resourceNodes.map((n) => {
                const fx = combat.nodeFx.get(n.id);
                const dep = combat.depletedNodes.get(n.id);
                return {
                    id: n.id,
                    type: n.type,
                    kind: n.kind,
                    biome: n.biome,
                    x: n.x,
                    y: n.y,
                    r: n.r,
                    depleted: Boolean(dep),
                    hp: fx ? fx.hp : undefined,
                    maxHp: fx ? fx.maxHp : undefined,
                    hitFlash: fx ? fx.hitFlash : 0,
                    shake: fx ? fx.shake : 0
                };
            });
        }

        // Enrich dungeon pots with broken flag
        let pots = null;
        if (activeWorld.pots) {
            pots = activeWorld.pots.map((pt) => ({
                id: pt.id,
                x: pt.x,
                y: pt.y,
                variant: pt.variant,
                broken: combat.brokenPots.has(pt.id)
            }));
        }

        return {
            localRenderPlayer,
            renderState: {
                players,
                enemies: combat.enemies,
                projectiles: combat.projectiles,
                drops: combat.drops,
                resourceNodes,
                pots,
                hazards: activeWorld.hazards || [],
                particles: combat.particles,
                shockwaves: combat.shockwaves,
                lightnings: combat.lightningArcs,
                floatingTexts: combat.floatingTexts,
                dashAfterimages: combat.dashAfterimages,
                worldTime: combat.worldTime
            }
        };
    }

    function buildUIState(localRenderPlayer) {
        const lobbyPlayers = [];
        if (currentLobby && Array.isArray(currentLobby.members)) {
            for (const m of currentLobby.members) {
                const remote = combat.remotePlayers.get(m.id);
                lobbyPlayers.push({
                    id: m.id,
                    name: m.name,
                    color: m.color,
                    level: remote ? remote.level : (m.id === server.clientId ? profile.level : 1),
                    zone: remote ? remote.zone : (m.id === server.clientId ? currentZone : 'overworld')
                });
            }
        }

        const lp = combat.player;
        const me = Object.assign({}, profile, {
            id: server.clientId || 'local',
            name: localRenderPlayer ? localRenderPlayer.name : (ui.inputs.name || 'Adventurer'),
            color: localRenderPlayer ? localRenderPlayer.color : '#38bdf8',
            hp: lp.hp,
            maxHp: lp.maxHp,
            mana: lp.mana,
            maxMana: lp.maxMana,
            stamina: lp.stamina,
            maxStamina: lp.maxStamina,
            expNext: GD.getExpForLevel(profile.level || 1),
            activeSlot: lp.activeSlot,
            dashCd: lp.dashCd,
            dashMaxCd: lp.dashMaxCd || derivedStats.dashCd || GD.WORLD_CONFIG.DASH_COOLDOWN,
            invulnTimer: lp.invulnTimer,
            zone: currentZone,
            biome: currentZone === 'overworld' ? GD.getBiomeAt(lp.x, lp.y) : currentZone,
            spellCooldowns
        });

        return {
            connected: server.connected,
            ping: server.ping,
            onlineCount: server.clients.length,
            clientId: server.clientId,
            lobbies,
            currentLobby,
            account,
            me,
            players: lobbyPlayers,
            enemies: combat.enemies,
            dungeonWave: combat.waveInfo
        };
    }

    // =========================================================
    // MAIN 60+ FPS GAME LOOP
    // =========================================================

    let lastTime = performance.now();
    let elapsedTime = 0;

    function loop(now) {
        const dt = Math.min(0.05, (now - lastTime) / 1000);
        lastTime = now;
        elapsedTime += dt;

        UI.updateUI(ui, dt, keys);

        for (let i = 0; i < 4; i += 1) {
            if (spellCooldowns[i] > 0) spellCooldowns[i] = Math.max(0, spellCooldowns[i] - dt);
        }
        if (consumableCooldown > 0) consumableCooldown = Math.max(0, consumableCooldown - dt);

        if (screen === 'game') {
            // Convert screen mouse to world coordinates
            const mouseWorldX = camera.x + (mouse.x - width / 2) / camera.zoom;
            const mouseWorldY = camera.y + (mouse.y - height / 2) / camera.zoom;

            const inputObj = {
                keys,
                up: Boolean(keys['w'] || keys['arrowup']),
                down: Boolean(keys['s'] || keys['arrowdown']),
                left: Boolean(keys['a'] || keys['arrowleft']),
                right: Boolean(keys['d'] || keys['arrowright']),
                dashJustPressed,
                mouseDown: mouse.down,
                mouseJustPressed: mouse.justPressed,
                mouseWorldX,
                mouseWorldY,
                activeSlot: combat.player.activeSlot,
                uiBlocking: Boolean(ui.activeModal || ui.chatOpen || UI.isPointerOverUI(ui, mouse.x, mouse.y))
            };

            CE.updateLocalPlayer(combat, inputObj, dt, activeWorld, profile, derivedStats, server);
            CE.stepVisuals(combat, dt);

            // Smooth camera follow + micro screen shake
            const camLerp = 1 - Math.exp(-10 * dt);
            camera.x += (combat.player.x - camera.x) * camLerp;
            camera.y += (combat.player.y - camera.y) * camLerp;
            camera.shakeX = combat.screenShake.x;
            camera.shakeY = combat.screenShake.y;

            // Periodic client localStorage auto-save
            localAutosaveTimer += dt;
            if (localAutosaveTimer >= 15) {
                localAutosaveTimer = 0;
                saveProgressLocally();
            }

            const { localRenderPlayer, renderState } = buildRenderState();
            WR.renderWorld(ctx, width, height, camera, renderState, activeWorld, localRenderPlayer, profile, elapsedTime);
            WR.drawMinimap(ctx, width, height, renderState, activeWorld, localRenderPlayer);
            UI.drawHUD(ctx, width, height, ui, buildUIState(localRenderPlayer));
        } else {
            const uiStateObj = buildUIState(null);
            UI.drawBackground(ctx, width, height, ui);
            if (screen === 'browser') {
                UI.drawLobbyBrowser(ctx, width, height, ui, uiStateObj);
            } else {
                UI.drawLobbyRoom(ctx, width, height, ui, uiStateObj);
            }
        }

        // Clear one-shot edge triggers
        mouse.justPressed = false;
        dashJustPressed = false;

        canvas.style.cursor = UI.getCursor(ui);

        requestAnimationFrame(loop);
    }

    requestAnimationFrame(loop);
})();
