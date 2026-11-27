const express = require('express');
const http = require('http');
const path = require('path');
const fs = require('fs');
const { Server } = require('socket.io');

const DEFAULT_COLORS = [
    '#38bdf8', '#34d399', '#fbbf24', '#f472b6',
    '#a78bfa', '#fb7185', '#2dd4bf', '#60a5fa',
    '#f97316', '#a3e635'
];

/**
 * Normalizes flexible packet inputs into a consistent JSON object with a `type`.
 * Supports:
 * - normalizePacket({ type: "key", key: "W" }) -> { type: "key", key: "W" }
 * - normalizePacket({ key: "W" }) -> { type: "key", key: "W" }
 * - normalizePacket("key", { key: "W" }) -> { type: "key", key: "W" }
 * - normalizePacket("key", "W") -> { type: "key", value: "W", data: "W" }
 */
function normalizePacket(packetOrType, payload) {
    if (typeof packetOrType === 'string') {
        if (payload && typeof payload === 'object' && !Array.isArray(payload)) {
            return { ...payload, type: packetOrType };
        }
        if (payload !== undefined) {
            return { type: packetOrType, value: payload, data: payload };
        }
        return { type: packetOrType };
    }

    if (packetOrType && typeof packetOrType === 'object' && !Array.isArray(packetOrType)) {
        const packet = { ...packetOrType };
        if (!packet.type) {
            const keys = Object.keys(packet);
            packet.type = keys.length > 0 ? keys[0] : 'message';
        }
        if (payload && typeof payload === 'object' && !Array.isArray(payload)) {
            Object.assign(packet, payload);
        }
        return packet;
    }

    return {
        type: 'data',
        value: packetOrType,
        data: packetOrType
    };
}

/**
 * Represents a single connected client on the server.
 */
class ClientSession {
    constructor(server, socket) {
        this.server = server;
        this.socket = socket;
        this.id = socket.id;
        this.name = `Guest_${socket.id.slice(0, 4)}`;
        this.color = DEFAULT_COLORS[Math.floor(Math.random() * DEFAULT_COLORS.length)];
        this.ping = 0;
        this.room = 'lobby';
        this.state = {};
        this.joinedAt = Date.now();

        socket.join(this.room);
    }

    /**
     * Sends a JSON packet directly to this client.
     */
    send_packet(packetOrType, payload) {
        return this.server.send_packet(this, packetOrType, payload);
    }

    sendPacket(packetOrType, payload) {
        return this.send_packet(packetOrType, payload);
    }

    send(packetOrType, payload) {
        return this.send_packet(packetOrType, payload);
    }

    /**
     * Broadcasts a JSON packet to all other connected clients.
     */
    broadcast(packetOrType, payload) {
        const packet = normalizePacket(packetOrType, payload);
        return this.server.broadcast(packet, this.id);
    }

    /**
     * Moves or joins the client into a room.
     */
    join_room(roomName) {
        if (!roomName || typeof roomName !== 'string') return this;
        if (this.room && this.room !== roomName) {
            this.socket.leave(this.room);
        }
        this.room = roomName;
        this.socket.join(roomName);
        return this;
    }

    joinRoom(roomName) {
        return this.join_room(roomName);
    }

    /**
     * Removes the client from a room and returns to 'lobby' if it was their active room.
     */
    leave_room(roomName) {
        const target = roomName || this.room;
        if (target) {
            this.socket.leave(target);
            if (this.room === target) {
                this.room = 'lobby';
                this.socket.join('lobby');
            }
        }
        return this;
    }

    leaveRoom(roomName) {
        return this.leave_room(roomName);
    }

    /**
     * Serializable summary safe to send to clients.
     */
    toJSON() {
        return {
            id: this.id,
            name: this.name,
            color: this.color,
            ping: this.ping,
            room: this.room,
            joinedAt: this.joinedAt,
            state: this.state
        };
    }
}

/**
 * Reusable JSON-packet multiplayer server powered by Express and Socket.IO.
 */
class GameServer {
    constructor(options = {}) {
        this.port = options.port || process.env.PORT || 3000;
        this.corsOrigin = options.corsOrigin || '*';
        this.staticDir = options.staticDir !== undefined
            ? options.staticDir
            : path.resolve(__dirname, '..', 'docs');
        this.pingBroadcastIntervalMs = options.pingBroadcastIntervalMs ?? 5000;

        this.app = express();
        this.httpServer = http.createServer(this.app);
        this.io = new Server(this.httpServer, {
            cors: { origin: this.corsOrigin }
        });

        this.clients = new Map();
        this.packetsReceived = 0;
        this.packetsSent = 0;

        this._assignedReceiveHandler = null;
        this._receiveListeners = [];
        this._packetHandlers = new Map();
        this._connectListeners = [];
        this._disconnectListeners = [];
        this._tickListeners = [];
        this._tickInterval = null;
        this._pingBroadcastInterval = null;

        this._registerReceiveBound = (fn) => {
            if (typeof fn === 'function') {
                this._receiveListeners.push(fn);
            }
            return this;
        };

        this._setupHttpRoutes();
        this._setupSocketIO();
    }

    /**
     * Supports both `server.on_recieve((json, client) => ...)` and `server.on_recieve = (json, client) => ...`.
     */
    get on_recieve() {
        return this._registerReceiveBound;
    }

    set on_recieve(fn) {
        this._assignedReceiveHandler = typeof fn === 'function' ? fn : null;
    }

    get on_receive() {
        return this._registerReceiveBound;
    }

    set on_receive(fn) {
        this._assignedReceiveHandler = typeof fn === 'function' ? fn : null;
    }

    get onReceive() {
        return this._registerReceiveBound;
    }

    set onReceive(fn) {
        this._assignedReceiveHandler = typeof fn === 'function' ? fn : null;
    }

    /**
     * Registers a handler for a specific packet `type`.
     */
    on_packet(type, fn) {
        if (!type || typeof fn !== 'function') return this;
        if (!this._packetHandlers.has(type)) {
            this._packetHandlers.set(type, []);
        }
        this._packetHandlers.get(type).push(fn);
        return this;
    }

    on(type, fn) {
        return this.on_packet(type, fn);
    }

    on_connect(fn) {
        if (typeof fn === 'function') this._connectListeners.push(fn);
        return this;
    }

    onConnect(fn) {
        return this.on_connect(fn);
    }

    on_disconnect(fn) {
        if (typeof fn === 'function') this._disconnectListeners.push(fn);
        return this;
    }

    onDisconnect(fn) {
        return this.on_disconnect(fn);
    }

    /**
     * Configures an optional fixed-rate simulation tick loop.
     */
    set_tick_rate(hz, fn) {
        if (this._tickInterval) {
            clearInterval(this._tickInterval);
            this._tickInterval = null;
        }
        if (typeof fn === 'function') {
            this.on_tick(fn);
        }
        const rate = Number(hz);
        if (rate > 0) {
            const dt = 1 / rate;
            this._tickInterval = setInterval(() => {
                for (const listener of this._tickListeners) {
                    try {
                        listener(dt, this);
                    } catch (err) {
                        console.error('[GameServer] Tick handler error:', err);
                    }
                }
            }, 1000 / rate);
        }
        return this;
    }

    on_tick(fn) {
        if (typeof fn === 'function') this._tickListeners.push(fn);
        return this;
    }

    /**
     * Resolves a ClientSession from a ClientSession instance or socket id.
     */
    get_client(clientOrId) {
        if (!clientOrId) return null;
        if (clientOrId instanceof ClientSession) return clientOrId;
        if (typeof clientOrId === 'string') return this.clients.get(clientOrId) || null;
        if (clientOrId.id) return this.clients.get(clientOrId.id) || null;
        return null;
    }

    /**
     * Returns serializable metadata for all connected clients.
     */
    get_clients_summary() {
        return Array.from(this.clients.values()).map((c) => c.toJSON());
    }

    /**
     * Sends a JSON packet to one specific client.
     */
    send_packet(clientOrId, packetOrType, payload) {
        const client = this.get_client(clientOrId);
        if (!client) return false;
        const packet = normalizePacket(packetOrType, payload);
        this.packetsSent += 1;
        client.socket.emit('packet', packet);
        return true;
    }

    sendPacket(clientOrId, packetOrType, payload) {
        return this.send_packet(clientOrId, packetOrType, payload);
    }

    send(clientOrId, packetOrType, payload) {
        return this.send_packet(clientOrId, packetOrType, payload);
    }

    /**
     * Broadcasts a JSON packet to all connected clients, optionally excluding one client.
     * Supports `broadcast(packet, exclude)` and `broadcast(type, payload, exclude)`.
     */
    broadcast(packetOrType, payloadOrExclude = null, maybeExclude = null) {
        let packet;
        let excludeClientOrId = null;

        if (typeof packetOrType === 'string') {
            if (this._isClientRef(payloadOrExclude)) {
                packet = normalizePacket(packetOrType);
                excludeClientOrId = payloadOrExclude;
            } else {
                packet = normalizePacket(packetOrType, payloadOrExclude);
                excludeClientOrId = maybeExclude;
            }
        } else {
            packet = normalizePacket(packetOrType);
            excludeClientOrId = payloadOrExclude;
        }

        const excludeId = this._extractClientId(excludeClientOrId);
        let recipientCount = 0;

        for (const client of this.clients.values()) {
            if (excludeId && client.id === excludeId) continue;
            this.packetsSent += 1;
            client.socket.emit('packet', packet);
            recipientCount += 1;
        }

        return recipientCount;
    }

    broadcast_packet(packetOrType, payloadOrExclude = null, maybeExclude = null) {
        return this.broadcast(packetOrType, payloadOrExclude, maybeExclude);
    }

    /**
     * Broadcasts a JSON packet to all clients in a specific room.
     */
    broadcast_to_room(roomName, packetOrType, payloadOrExclude = null, maybeExclude = null) {
        if (!roomName) return 0;

        let packet;
        let excludeClientOrId = null;

        if (typeof packetOrType === 'string') {
            if (this._isClientRef(payloadOrExclude)) {
                packet = normalizePacket(packetOrType);
                excludeClientOrId = payloadOrExclude;
            } else {
                packet = normalizePacket(packetOrType, payloadOrExclude);
                excludeClientOrId = maybeExclude;
            }
        } else {
            packet = normalizePacket(packetOrType);
            excludeClientOrId = payloadOrExclude;
        }

        const excludeId = this._extractClientId(excludeClientOrId);
        let recipientCount = 0;

        for (const client of this.clients.values()) {
            if (!client.socket.rooms.has(roomName)) continue;
            if (excludeId && client.id === excludeId) continue;
            this.packetsSent += 1;
            client.socket.emit('packet', packet);
            recipientCount += 1;
        }

        return recipientCount;
    }

    _isClientRef(value) {
        if (!value) return false;
        if (value instanceof ClientSession) return true;
        if (typeof value === 'string') return this.clients.has(value);
        return typeof value === 'object' && typeof value.id === 'string' && this.clients.has(value.id);
    }

    _extractClientId(clientOrId) {
        if (!clientOrId) return null;
        if (typeof clientOrId === 'string') return clientOrId;
        if (clientOrId.id) return clientOrId.id;
        return null;
    }

    _setupHttpRoutes() {
        this.app.get('/api/stats', (req, res) => {
            const memory = process.memoryUsage();
            res.json({
                status: 'Online',
                uptimeSeconds: Math.floor(process.uptime()),
                clientCount: this.clients.size,
                packetsReceived: this.packetsReceived,
                packetsSent: this.packetsSent,
                totalPacketsProcessed: this.packetsReceived + this.packetsSent,
                memoryUsedMB: Number((memory.rss / 1024 / 1024).toFixed(1)),
                clients: this.get_clients_summary()
            });
        });

        if (this.staticDir && fs.existsSync(this.staticDir)) {
            this.app.use(express.static(this.staticDir));
        } else {
            this.app.get('/', (req, res) => {
                res.json({
                    status: 'Online',
                    message: 'Multiplayer Framework Server is running.',
                    stats: '/api/stats'
                });
            });
        }
    }

    _setupSocketIO() {
        if (this.pingBroadcastIntervalMs > 0) {
            this._pingBroadcastInterval = setInterval(() => {
                if (this.clients.size > 0) {
                    this.broadcast({
                        type: 'clients_list',
                        clients: this.get_clients_summary(),
                        serverTime: Date.now()
                    });
                }
            }, this.pingBroadcastIntervalMs);
        }

        this.io.on('connection', (socket) => {
            const client = new ClientSession(this, socket);
            this.clients.set(client.id, client);
            console.log(`[+] Client connected: ${client.name} (${client.id})`);

            // Send initial state to the newly connected client
            client.send_packet({
                type: 'welcome',
                clientId: client.id,
                client: client.toJSON(),
                clients: this.get_clients_summary(),
                serverTime: Date.now()
            });

            // Inform existing clients that someone joined
            this.broadcast({
                type: 'client_joined',
                client: client.toJSON(),
                clients: this.get_clients_summary(),
                timestamp: Date.now()
            }, client.id);

            for (const listener of this._connectListeners) {
                try {
                    listener(client, this);
                } catch (err) {
                    console.error('[GameServer] on_connect error:', err);
                }
            }

            // Built-in RTT ping/pong check
            socket.on('__ping_check', (payload) => {
                const clientTime = (payload && typeof payload === 'object')
                    ? payload.clientTime
                    : payload;
                socket.emit('__pong_check', {
                    clientTime,
                    serverTime: Date.now()
                });
            });

            // Client reports its measured RTT so peers can see live ping
            socket.on('__ping_report', (payload) => {
                const rawPing = (payload && typeof payload === 'object') ? payload.ping : payload;
                const parsedPing = Math.max(0, Math.round(Number(rawPing) || 0));
                client.ping = parsedPing;

                this.broadcast({
                    type: 'clients_list',
                    clients: this.get_clients_summary(),
                    serverTime: Date.now()
                });
            });

            // Unified JSON packet transport
            socket.on('packet', async (rawData, ack) => {
                this.packetsReceived += 1;
                const json = normalizePacket(rawData);

                if (json.clientId === undefined) json.clientId = client.id;
                if (json.clientName === undefined) json.clientName = client.name;

                let ackSent = false;
                const reply = (responseOrType, extraPayload) => {
                    const responsePacket = normalizePacket(responseOrType, extraPayload);
                    if (typeof ack === 'function' && !ackSent) {
                        ackSent = true;
                        ack(responsePacket);
                        return true;
                    }
                    return client.send_packet(responsePacket);
                };

                try {
                    if (this._assignedReceiveHandler) {
                        await this._assignedReceiveHandler(json, client, reply);
                    }

                    for (const listener of this._receiveListeners) {
                        await listener(json, client, reply);
                    }

                    const typeHandlers = this._packetHandlers.get(json.type);
                    if (typeHandlers && typeHandlers.length > 0) {
                        for (const handler of typeHandlers) {
                            await handler(json, client, reply);
                        }
                    }
                } catch (err) {
                    console.error(`[GameServer] Error handling packet "${json.type}" from ${client.id}:`, err);
                    client.send_packet({
                        type: 'error',
                        message: err.message || 'Server error handling packet'
                    });
                }
            });

            socket.on('disconnect', (reason) => {
                this.clients.delete(client.id);
                console.log(`[-] Client disconnected: ${client.name} (${client.id}) - ${reason}`);

                this.broadcast({
                    type: 'client_left',
                    clientId: client.id,
                    clientName: client.name,
                    clients: this.get_clients_summary(),
                    timestamp: Date.now()
                });

                for (const listener of this._disconnectListeners) {
                    try {
                        listener(client, reason, this);
                    } catch (err) {
                        console.error('[GameServer] on_disconnect error:', err);
                    }
                }
            });
        });
    }

    /**
     * Starts listening for HTTP and WebSocket connections.
     */
    start(port = this.port) {
        this.port = port;
        return new Promise((resolve) => {
            this.httpServer.listen(this.port, () => {
                const addr = this.httpServer.address();
                const activePort = typeof addr === 'object' && addr ? addr.port : this.port;
                console.log(`[GameServer] Listening on http://localhost:${activePort}`);
                resolve(this);
            });
        });
    }

    /**
     * Gracefully shuts down intervals, Socket.IO, and the HTTP server.
     */
    stop() {
        if (this._tickInterval) {
            clearInterval(this._tickInterval);
            this._tickInterval = null;
        }
        if (this._pingBroadcastInterval) {
            clearInterval(this._pingBroadcastInterval);
            this._pingBroadcastInterval = null;
        }
        return new Promise((resolve) => {
            this.io.close(() => {
                if (this.httpServer.listening) {
                    this.httpServer.close(() => resolve());
                } else {
                    resolve();
                }
            });
        });
    }
}

module.exports = {
    GameServer,
    ClientSession,
    normalizePacket
};
