/**
 * Multiplayer Adventure Game — Express + Socket.IO Authoritative Game Server.
 *
 * Manages:
 * - Lobbies (including drop-in joining of 'in_game' lobbies)
 * - Local scrypt-authenticated Accounts & Profile Save/Load
 * - Per-lobby LobbyWorld instances stepped at 25 Hz with per-zone snapshots
 * - Zero-lag event-driven combat, gathering, dungeons, economy, crafting, quests, and atomic trading
 */
'use strict';

const { GameServer } = require('./GameServer');
const {
    registerAccount,
    loginAccount,
    saveAccountProgress
} = require('./accountStore');
const {
    LobbyWorld,
    createDefaultProfile,
    sanitizeProfile
} = require('./worldSim');

const server = new GameServer({
    port: process.env.PORT || 3000
});

let nextMessageId = 1;
let autosaveAccumulator = 0;
const AUTOSAVE_INTERVAL_SEC = 30;

// =========================================================
// LOBBY STATE & HELPERS
// =========================================================

// lobbyId -> { id, name, hostId, maxPlayers, status, members: [{ id, ready }], world: LobbyWorld | null }
const lobbies = new Map();

function generateLobbyCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    for (let attempt = 0; attempt < 50; attempt += 1) {
        let code = '';
        for (let i = 0; i < 4; i += 1) {
            code += chars[Math.floor(Math.random() * chars.length)];
        }
        if (!lobbies.has(code)) return code;
    }
    return String(Math.floor(1000 + Math.random() * 9000));
}

function getClientLobby(clientId) {
    for (const lobby of lobbies.values()) {
        if (lobby.members.some((m) => m.id === clientId)) {
            return lobby;
        }
    }
    return null;
}

function serializeLobby(lobby) {
    const members = lobby.members.map((m) => {
        const c = server.get_client(m.id);
        const worldPlayer = lobby.world ? lobby.world.getPlayer(m.id) : null;
        return {
            id: m.id,
            name: c ? c.name : 'Unknown',
            color: c ? c.color : '#38bdf8',
            ping: c ? c.ping : 0,
            ready: m.ready,
            isHost: m.id === lobby.hostId,
            level: worldPlayer ? worldPlayer.profile.level : (c && c.state.savedProfile ? c.state.savedProfile.level : 1),
            zone: worldPlayer ? worldPlayer.zone : 'overworld'
        };
    });

    return {
        id: lobby.id,
        name: lobby.name,
        hostId: lobby.hostId,
        maxPlayers: lobby.maxPlayers,
        status: lobby.status,
        playerCount: members.length,
        worldSeed: lobby.world ? lobby.world.worldSeed : null,
        members
    };
}

function getLobbiesSummary() {
    return Array.from(lobbies.values()).map((lobby) => serializeLobby(lobby));
}

function broadcastLobbiesList() {
    server.broadcast({
        type: 'lobbies_list',
        lobbies: getLobbiesSummary()
    });
}

function persistClientAccount(client, profileOverride = null) {
    if (!client) return false;
    const lobby = getClientLobby(client.id);
    let profile = profileOverride;
    if (!profile && lobby && lobby.world) {
        profile = lobby.world.exportPlayerProfile(client.id);
    }
    if (!profile && client.state.savedProfile) {
        profile = client.state.savedProfile;
    }
    if (!profile) return false;

    const clean = sanitizeProfile(profile);
    client.state.savedProfile = clean;

    if (client.state.accountUsername) {
        const res = saveAccountProgress(client.state.accountUsername, clean);
        return Boolean(res && res.ok);
    }
    return false;
}

function createLobbyWorld(lobby) {
    const world = new LobbyWorld(lobby.id, {
        onEvent: (zoneId, packet) => {
            if (zoneId === '*') {
                server.broadcast_to_room(`lobby_${lobby.id}`, packet);
                return;
            }
            const recipientIds = world.getZonePlayerIds(zoneId);
            for (let i = 0; i < recipientIds.length; i += 1) {
                server.send_packet(recipientIds[i], packet);
            }
        },
        onClientPacket: (targetClientId, packet) => {
            server.send_packet(targetClientId, packet);
        }
    });
    lobby.world = world;
    return world;
}

function spawnClientIntoWorld(lobby, client, guestSaveData = null) {
    if (!lobby || !lobby.world || !client) return null;

    const existing = lobby.world.getPlayer(client.id);
    const saveData = client.state.savedProfile || guestSaveData || null;
    const player = existing || lobby.world.addPlayer(client.id, {
        name: client.name,
        color: client.color,
        saveData
    });

    const snapshot = lobby.world.getZoneSnapshot(player.zone);
    client.send_packet({
        type: 'world_init',
        lobbyId: lobby.id,
        worldSeed: lobby.world.worldSeed,
        zone: player.zone,
        spawn: { x: Math.round(player.x), y: Math.round(player.y) },
        profile: lobby.world.exportPlayerProfile(client.id),
        stats: Object.assign({}, player.stats),
        snapshot
    });

    client.send_packet({
        type: 'profile_update',
        profile: lobby.world.exportPlayerProfile(client.id),
        stats: Object.assign({}, player.stats),
        hp: Math.round(player.hp),
        mana: Math.round(player.mana),
        stamina: Math.round(player.stamina)
    });

    return player;
}

function removeClientFromLobby(client, notifyClient = false) {
    const lobby = getClientLobby(client.id);
    if (!lobby) return;

    // Save progress & remove from active LobbyWorld if running
    if (lobby.world) {
        const exported = lobby.world.removePlayer(client.id);
        if (exported) {
            persistClientAccount(client, exported);
        }
    } else {
        persistClientAccount(client);
    }

    lobby.members = lobby.members.filter((m) => m.id !== client.id);
    client.leave_room(`lobby_${lobby.id}`);

    if (notifyClient) {
        client.send_packet({ type: 'lobby_left' });
    }

    if (lobby.members.length === 0) {
        lobby.world = null;
        lobbies.delete(lobby.id);
    } else {
        if (lobby.hostId === client.id) {
            lobby.hostId = lobby.members[0].id;
        }
        server.broadcast_to_room(`lobby_${lobby.id}`, {
            type: 'lobby_updated',
            lobby: serializeLobby(lobby)
        });
    }

    broadcastLobbiesList();
}

// =========================================================
// CONNECTION LIFECYCLE
// =========================================================

server.on_connect((client) => {
    client.state.accountUsername = null;
    client.state.savedProfile = null;
    client.send_packet({
        type: 'lobbies_list',
        lobbies: getLobbiesSummary()
    });
});

server.on_disconnect((client) => {
    removeClientFromLobby(client, false);
});

// =========================================================
// 25 HZ AUTHORITATIVE WORLD SIMULATION & PER-ZONE BROADCAST
// =========================================================

server.set_tick_rate(25, (dt) => {
    autosaveAccumulator += dt;
    const shouldAutosave = autosaveAccumulator >= AUTOSAVE_INTERVAL_SEC;
    if (shouldAutosave) autosaveAccumulator = 0;

    for (const lobby of lobbies.values()) {
        if (lobby.status !== 'in_game' || !lobby.world) continue;

        const world = lobby.world;
        world.step(dt);

        // Broadcast compact per-zone state ONLY to clients in each active zone
        const activeZones = world.getActiveZoneIds();
        for (let z = 0; z < activeZones.length; z += 1) {
            const zoneId = activeZones[z];
            const snapshot = world.getZoneSnapshot(zoneId);
            if (!snapshot) continue;

            const packet = Object.assign({ type: 'world_state' }, snapshot);
            const playerIds = world.getZonePlayerIds(zoneId);
            for (let i = 0; i < playerIds.length; i += 1) {
                server.send_packet(playerIds[i], packet);
            }
        }

        if (shouldAutosave) {
            for (let i = 0; i < lobby.members.length; i += 1) {
                const c = server.get_client(lobby.members[i].id);
                if (c && c.state.accountUsername) {
                    persistClientAccount(c);
                }
            }
        }
    }
});

// =========================================================
// UNIFIED PACKET ROUTER
// =========================================================

function applyClientName(client, cleanName, announce = true) {
    if (!cleanName || cleanName === client.name) return;
    const oldName = client.name;
    client.name = cleanName;

    const lobby = getClientLobby(client.id);
    if (lobby && lobby.world) {
        lobby.world.updatePlayerIdentity(client.id, client.name, client.color);
    }

    if (announce) {
        server.broadcast({
            type: 'system',
            text: `${oldName} is now known as ${client.name}`,
            timestamp: Date.now()
        });
    }

    server.broadcast({
        type: 'clients_list',
        clients: server.get_clients_summary(),
        serverTime: Date.now()
    });

    if (lobby) {
        server.broadcast_to_room(`lobby_${lobby.id}`, {
            type: 'lobby_updated',
            lobby: serializeLobby(lobby)
        });
        broadcastLobbiesList();
    }
}

server.on_recieve((json, client, reply) => {
    const type = json.type;

    // ---------------------------------------------------------
    // 1. ACCOUNT & PROFILE PACKETS
    // ---------------------------------------------------------
    if (type === 'auth_register' || type === 'register_account' || type === 'account_register') {
        const initialSave = sanitizeProfile(json.saveData || client.state.savedProfile || null);
        const result = registerAccount(json.username, json.password, initialSave);
        if (!result.ok) {
            reply({
                type: 'auth_result',
                ok: false,
                mode: 'register',
                message: result.message
            });
            return;
        }

        client.state.accountUsername = result.username;
        client.state.savedProfile = sanitizeProfile(result.saveData);
        applyClientName(client, result.username, false);

        reply({
            type: 'auth_result',
            ok: true,
            mode: 'register',
            username: result.username,
            saveData: client.state.savedProfile
        });
        return;
    }

    if (type === 'auth_login' || type === 'login_account' || type === 'account_login') {
        const result = loginAccount(json.username, json.password);
        if (!result.ok) {
            reply({
                type: 'auth_result',
                ok: false,
                mode: 'login',
                message: result.message
            });
            return;
        }

        client.state.accountUsername = result.username;
        client.state.savedProfile = sanitizeProfile(result.saveData);
        applyClientName(client, result.username, false);

        reply({
            type: 'auth_result',
            ok: true,
            mode: 'login',
            username: result.username,
            saveData: client.state.savedProfile
        });
        return;
    }

    if (type === 'auth_logout' || type === 'logout_account' || type === 'account_logout') {
        persistClientAccount(client);
        client.state.accountUsername = null;
        reply({
            type: 'auth_result',
            ok: true,
            mode: 'logout'
        });
        return;
    }

    if (type === 'save_profile') {
        const lobby = getClientLobby(client.id);
        let profileToSave = null;
        if (lobby && lobby.world && lobby.world.getPlayer(client.id)) {
            // Always use authoritative server profile when in game
            profileToSave = lobby.world.exportPlayerProfile(client.id);
        } else if (json.saveData && typeof json.saveData === 'object') {
            profileToSave = sanitizeProfile(json.saveData);
        } else if (client.state.savedProfile) {
            profileToSave = sanitizeProfile(client.state.savedProfile);
        } else {
            profileToSave = createDefaultProfile();
        }

        const savedToAccount = persistClientAccount(client, profileToSave);
        reply({
            type: 'save_profile_result',
            ok: true,
            savedToAccount,
            username: client.state.accountUsername || null,
            profile: client.state.savedProfile
        });
        return;
    }

    if (type === 'load_profile') {
        // Allow guests to hydrate their saved localStorage profile before/when entering a game
        if (!client.state.accountUsername && json.saveData && typeof json.saveData === 'object') {
            client.state.savedProfile = sanitizeProfile(json.saveData);
        }
        const lobby = getClientLobby(client.id);
        if (lobby && lobby.world) {
            const p = lobby.world.getPlayer(client.id);
            if (p) {
                reply({
                    type: 'profile_update',
                    profile: lobby.world.exportPlayerProfile(client.id),
                    stats: Object.assign({}, p.stats),
                    hp: Math.round(p.hp),
                    mana: Math.round(p.mana),
                    stamina: Math.round(p.stamina)
                });
                return;
            }
        }
        reply({
            type: 'profile_loaded',
            ok: true,
            username: client.state.accountUsername || null,
            profile: client.state.savedProfile ? sanitizeProfile(client.state.savedProfile) : createDefaultProfile()
        });
        return;
    }

    // ---------------------------------------------------------
    // 2. LOBBY PACKETS (SUPPORTS DROP-IN JOIN FOR IN-GAME LOBBIES)
    // ---------------------------------------------------------
    if (type === 'get_lobbies') {
        reply({
            type: 'lobbies_list',
            lobbies: getLobbiesSummary()
        });
        return;
    }

    if (type === 'create_lobby') {
        removeClientFromLobby(client, false);

        const id = generateLobbyCode();
        const customName = typeof json.name === 'string' ? json.name.trim().slice(0, 26) : '';
        const maxPlayers = Math.max(2, Math.min(12, Math.round(Number(json.maxPlayers) || 8)));

        const lobby = {
            id,
            name: customName || `${client.name}'s Lobby`,
            hostId: client.id,
            maxPlayers,
            status: 'waiting',
            members: [{ id: client.id, ready: false }],
            world: null
        };

        lobbies.set(id, lobby);
        client.join_room(`lobby_${id}`);

        const serialized = serializeLobby(lobby);
        client.send_packet({
            type: 'lobby_joined',
            lobby: serialized
        });
        broadcastLobbiesList();
        return;
    }

    if (type === 'join_lobby') {
        const rawCode = typeof json.lobbyId === 'string' ? json.lobbyId.trim().toUpperCase() : '';
        const lobby = lobbies.get(rawCode);

        if (!lobby) {
            client.send_packet({
                type: 'lobby_error',
                message: `Lobby "${rawCode || '?'}" not found.`
            });
            return;
        }
        if (lobby.members.length >= lobby.maxPlayers && !lobby.members.some((m) => m.id === client.id)) {
            client.send_packet({
                type: 'lobby_error',
                message: `Lobby "${lobby.id}" is full (${lobby.maxPlayers}/${lobby.maxPlayers}).`
            });
            return;
        }

        if (!lobby.members.some((m) => m.id === client.id)) {
            removeClientFromLobby(client, false);
            lobby.members.push({ id: client.id, ready: lobby.status === 'in_game' });
            client.join_room(`lobby_${lobby.id}`);
        }

        const serialized = serializeLobby(lobby);
        client.send_packet({
            type: 'lobby_joined',
            lobby: serialized
        });
        server.broadcast_to_room(`lobby_${lobby.id}`, {
            type: 'lobby_updated',
            lobby: serialized
        }, client.id);

        // Allow drop-in joining directly into an active 'in_game' lobby!
        if (lobby.status === 'in_game') {
            if (!lobby.world) createLobbyWorld(lobby);
            client.send_packet({
                type: 'game_started',
                lobby: serializeLobby(lobby),
                worldSeed: lobby.world.worldSeed
            });
            spawnClientIntoWorld(lobby, client, json.saveData || null);
            server.broadcast_to_room(`lobby_${lobby.id}`, {
                type: 'toast',
                text: `${client.name} joined the adventure!`,
                tone: 'info'
            }, client.id);
        }

        broadcastLobbiesList();
        return;
    }

    if (type === 'leave_lobby') {
        removeClientFromLobby(client, true);
        return;
    }

    if (type === 'toggle_ready') {
        const lobby = getClientLobby(client.id);
        if (!lobby || lobby.status !== 'waiting') return;

        const member = lobby.members.find((m) => m.id === client.id);
        if (!member) return;
        member.ready = !member.ready;

        server.broadcast_to_room(`lobby_${lobby.id}`, {
            type: 'lobby_updated',
            lobby: serializeLobby(lobby)
        });
        return;
    }

    if (type === 'start_game') {
        const lobby = getClientLobby(client.id);
        if (!lobby) return;
        if (lobby.hostId !== client.id) {
            client.send_packet({
                type: 'lobby_error',
                message: 'Only the host can start the game.'
            });
            return;
        }

        lobby.status = 'in_game';
        const world = createLobbyWorld(lobby);
        const serialized = serializeLobby(lobby);

        server.broadcast_to_room(`lobby_${lobby.id}`, {
            type: 'game_started',
            lobby: serialized,
            worldSeed: world.worldSeed
        });

        // Spawn every lobby member into the shared world
        for (let i = 0; i < lobby.members.length; i += 1) {
            const memberClient = server.get_client(lobby.members[i].id);
            if (memberClient) {
                spawnClientIntoWorld(lobby, memberClient);
            }
        }

        broadcastLobbiesList();
        return;
    }

    if (type === 'return_to_lobby') {
        const lobby = getClientLobby(client.id);
        if (!lobby) return;

        // Save all players before tearing down world
        if (lobby.world) {
            for (let i = 0; i < lobby.members.length; i += 1) {
                const c = server.get_client(lobby.members[i].id);
                if (c) persistClientAccount(c);
            }
            lobby.world = null;
        }

        lobby.status = 'waiting';
        for (const m of lobby.members) {
            m.ready = false;
        }

        server.broadcast_to_room(`lobby_${lobby.id}`, {
            type: 'lobby_updated',
            lobby: serializeLobby(lobby)
        });
        broadcastLobbiesList();
        return;
    }

    // ---------------------------------------------------------
    // 3. IN-GAME WORLD, COMBAT, GATHERING, ECONOMY & TRADING PACKETS
    // ---------------------------------------------------------
    const activeLobby = getClientLobby(client.id);
    const world = (activeLobby && activeLobby.status === 'in_game') ? activeLobby.world : null;

    if (world) {
        // Movement & Tool Mode
        if (type === 'player_move' || type === 'player_input') {
            world.handlePlayerMove(client.id, json);
            return;
        }
        if (type === 'set_tool_mode' || type === 'select_slot') {
            world.handleSetToolMode(client.id, { mode: json.mode || json.slot });
            return;
        }

        // Zero-Lag Combat, Gathering, Pots, Spells & Consumables
        if (type === 'melee_hit') {
            world.handleMeleeHit(client.id, json);
            return;
        }
        if (type === 'gather_hit') {
            world.handleGatherHit(client.id, json);
            return;
        }
        if (type === 'pot_hit') {
            world.handlePotHit(client.id, json);
            return;
        }
        if (type === 'player_dash' || type === 'dash') {
            world.handleDash(client.id, json);
            return;
        }
        if (type === 'cast_spell') {
            world.handleCastSpell(client.id, json);
            return;
        }
        if (type === 'use_consumable') {
            world.handleUseConsumable(client.id, json);
            return;
        }

        // Dungeons & Respawn
        if (type === 'enter_dungeon') {
            world.handleEnterDungeon(client.id, json);
            return;
        }
        if (type === 'exit_dungeon') {
            world.handleExitDungeon(client.id);
            return;
        }
        if (type === 'recall_town') {
            world.handleRecallTown(client.id);
            return;
        }
        if (type === 'reset_dungeon') {
            world.handleResetDungeon(client.id, json);
            return;
        }
        if (type === 'respawn') {
            world.handleRespawn(client.id);
            return;
        }

        // Economy, Crafting, Equipment, Enchanting, Runes, Skills & Quests
        if (type === 'buy_item') {
            world.handleBuyItem(client.id, json);
            return;
        }
        if (type === 'sell_item') {
            world.handleSellItem(client.id, json);
            return;
        }
        if (type === 'sell_all_loot' || type === 'sell_all_drops') {
            world.handleSellAllLoot(client.id, json);
            return;
        }
        if (type === 'craft_item') {
            world.handleCraftItem(client.id, json);
            return;
        }
        if (type === 'equip_item') {
            const mapped = Object.assign({}, json);
            if (!mapped.slotType && mapped.itemType) {
                if (mapped.itemType === 'enchantment' || mapped.itemType === 'weapon_enchant') {
                    mapped.slotType = 'weaponEnchant';
                } else if (mapped.itemType === 'armor_enchantment' || mapped.itemType === 'armor_enchant') {
                    mapped.slotType = 'armorEnchant';
                } else {
                    mapped.slotType = mapped.itemType;
                }
            }
            world.handleEquipItem(client.id, mapped);
            return;
        }
        if (type === 'equip_rune') {
            world.handleEquipItem(client.id, {
                slotType: json.target === 'armor' ? 'armorRune' : 'weaponRune',
                itemId: json.runeId,
                slot: json.slotIndex
            });
            return;
        }
        if (type === 'equip_spell') {
            world.handleEquipItem(client.id, {
                slotType: 'spell',
                itemId: json.spellId,
                slot: json.slotIndex
            });
            return;
        }
        if (type === 'buy_skill' || type === 'upgrade_skill') {
            world.handleBuySkill(client.id, json);
            return;
        }
        if (type === 'accept_quest') {
            world.handleAcceptQuest(client.id, json);
            return;
        }
        if (type === 'claim_quest') {
            world.handleClaimQuest(client.id, json);
            return;
        }

        // Atomic Player-to-Player Trading
        if (type === 'trade_request') {
            world.requestTrade(client.id, json.targetId);
            return;
        }
        if (type === 'trade_respond' || type === 'trade_response') {
            world.respondTrade(client.id, json.tradeId, json.accept);
            return;
        }
        if (type === 'trade_update') {
            world.updateTrade(client.id, json.tradeId, json.offer || json);
            return;
        }
        if (type === 'trade_lock') {
            world.lockTrade(client.id, json.tradeId, json.locked !== false);
            return;
        }
        if (type === 'trade_cancel') {
            world.cancelTrade(client.id, json.tradeId, json.reason);
            return;
        }
    }

    // ---------------------------------------------------------
    // 4. GENERAL MESSAGING, NAME & SANDBOX PACKETS
    // ---------------------------------------------------------
    if (type === 'chat') {
        const text = typeof json.text === 'string' ? json.text.trim().slice(0, 500) : '';
        if (!text) return;

        const msgPacket = {
            type: 'chat',
            id: `msg_${nextMessageId++}`,
            senderId: client.id,
            senderName: client.name,
            senderColor: client.color,
            text,
            timestamp: Date.now()
        };

        if (activeLobby) {
            server.broadcast_to_room(`lobby_${activeLobby.id}`, msgPacket);
        } else {
            server.broadcast(msgPacket);
        }
        return;
    }

    if (type === 'set_name') {
        const rawName = typeof json.name === 'string' ? json.name.trim() : '';
        const cleanName = rawName.slice(0, 20);
        if (!cleanName || cleanName === client.name) return;
        applyClientName(client, cleanName, true);
        return;
    }

    if (type === 'key') {
        const key = String(json.key ?? json.value ?? '').slice(0, 24);
        client.state.lastKey = key;
        console.log(`[Key] ${client.name} (${client.id}) pressed: ${key}`);

        server.broadcast({
            type: 'key_event',
            senderId: client.id,
            senderName: client.name,
            senderColor: client.color,
            key,
            timestamp: Date.now()
        });
        return;
    }

    if (type === 'ping_test') {
        client.send_packet({
            type: 'ping_test_reply',
            original: json,
            serverTime: Date.now()
        });
        return;
    }

    if (json.broadcast === true) {
        server.broadcast({
            type: 'custom_broadcast',
            senderId: client.id,
            senderName: client.name,
            payload: json,
            timestamp: Date.now()
        });
    } else {
        reply({
            type: 'packet_ack',
            received: json,
            serverTime: Date.now()
        });
    }
});

if (require.main === module) {
    server.start();
}

module.exports = { server };
