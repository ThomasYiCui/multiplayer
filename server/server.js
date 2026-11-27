const { GameServer } = require('./GameServer');

const server = new GameServer({
    port: process.env.PORT || 3000
});

let nextMessageId = 1;

// =========================================================
// LOBBY STATE & HELPERS
// =========================================================

const lobbies = new Map(); // lobbyId -> { id, name, hostId, maxPlayers, status, members: [{ id, ready }] }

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
        return {
            id: m.id,
            name: c ? c.name : 'Unknown',
            color: c ? c.color : '#38bdf8',
            ping: c ? c.ping : 0,
            ready: m.ready,
            isHost: m.id === lobby.hostId
        };
    });

    return {
        id: lobby.id,
        name: lobby.name,
        hostId: lobby.hostId,
        maxPlayers: lobby.maxPlayers,
        status: lobby.status,
        playerCount: members.length,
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

function removeClientFromLobby(client, notifyClient = false) {
    const lobby = getClientLobby(client.id);
    if (!lobby) return;

    lobby.members = lobby.members.filter((m) => m.id !== client.id);
    client.leave_room(`lobby_${lobby.id}`);

    if (notifyClient) {
        client.send_packet({ type: 'lobby_left' });
    }

    if (lobby.members.length === 0) {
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

server.on_connect((client) => {
    client.send_packet({
        type: 'lobbies_list',
        lobbies: getLobbiesSummary()
    });
});

server.on_disconnect((client) => {
    removeClientFromLobby(client, false);
});

/**
 * Unified incoming packet handler.
 * Every JSON sent from a client with `server.send_packet(...)` lands here.
 */
server.on_recieve((json, client, reply) => {
    // --- LOBBY PACKETS ---
    if (json.type === 'get_lobbies') {
        reply({
            type: 'lobbies_list',
            lobbies: getLobbiesSummary()
        });
        return;
    }

    if (json.type === 'create_lobby') {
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
            members: [{ id: client.id, ready: false }]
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

    if (json.type === 'join_lobby') {
        const rawCode = typeof json.lobbyId === 'string' ? json.lobbyId.trim().toUpperCase() : '';
        const lobby = lobbies.get(rawCode);

        if (!lobby) {
            client.send_packet({
                type: 'lobby_error',
                message: `Lobby "${rawCode || '?'}" not found.`
            });
            return;
        }
        if (lobby.status === 'in_game') {
            client.send_packet({
                type: 'lobby_error',
                message: `Lobby "${lobby.id}" is already in game.`
            });
            return;
        }
        if (lobby.members.length >= lobby.maxPlayers) {
            client.send_packet({
                type: 'lobby_error',
                message: `Lobby "${lobby.id}" is full (${lobby.maxPlayers}/${lobby.maxPlayers}).`
            });
            return;
        }

        if (!lobby.members.some((m) => m.id === client.id)) {
            removeClientFromLobby(client, false);
            lobby.members.push({ id: client.id, ready: false });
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
        broadcastLobbiesList();
        return;
    }

    if (json.type === 'leave_lobby') {
        removeClientFromLobby(client, true);
        return;
    }

    if (json.type === 'toggle_ready') {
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

    if (json.type === 'start_game') {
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
        const serialized = serializeLobby(lobby);
        server.broadcast_to_room(`lobby_${lobby.id}`, {
            type: 'game_started',
            lobby: serialized
        });
        broadcastLobbiesList();
        return;
    }

    if (json.type === 'return_to_lobby') {
        const lobby = getClientLobby(client.id);
        if (!lobby) return;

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

    // --- GENERAL MESSAGING, NAME & SANDBOX PACKETS ---
    if (json.type === 'chat') {
        const text = typeof json.text === 'string' ? json.text.trim().slice(0, 500) : '';
        if (!text) return;

        server.broadcast({
            type: 'chat',
            id: `msg_${nextMessageId++}`,
            senderId: client.id,
            senderName: client.name,
            senderColor: client.color,
            text,
            timestamp: Date.now()
        });
        return;
    }

    if (json.type === 'set_name') {
        const rawName = typeof json.name === 'string' ? json.name.trim() : '';
        const cleanName = rawName.slice(0, 20);
        if (!cleanName || cleanName === client.name) return;

        const oldName = client.name;
        client.name = cleanName;

        server.broadcast({
            type: 'system',
            text: `${oldName} is now known as ${client.name}`,
            timestamp: Date.now()
        });

        server.broadcast({
            type: 'clients_list',
            clients: server.get_clients_summary(),
            serverTime: Date.now()
        });

        const lobby = getClientLobby(client.id);
        if (lobby) {
            server.broadcast_to_room(`lobby_${lobby.id}`, {
                type: 'lobby_updated',
                lobby: serializeLobby(lobby)
            });
            broadcastLobbiesList();
        }
        return;
    }

    if (json.type === 'key') {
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

    if (json.type === 'ping_test') {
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
