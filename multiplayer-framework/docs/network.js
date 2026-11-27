/**
 * Normalizes flexible packet inputs into a consistent JSON object with a `type`.
 * Supports:
 * - { type: "key", key: "W" }
 * - { key: "W" } -> { type: "key", key: "W" }
 * - ("key", { key: "W" }) -> { type: "key", key: "W" }
 * - ("key", "W") -> { type: "key", value: "W", data: "W" }
 */
function normalizeClientPacket(packetOrType, payload) {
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

function getDefaultServerUrl() {
    if (typeof window === 'undefined') return 'http://localhost:3000';
    const host = window.location.hostname;
    if (!host || host === 'localhost' || host === '127.0.0.1') {
        return 'http://localhost:3000';
    }
    return 'https://multiplayer-l8xd.onrender.com';
}

/**
 * Developer-friendly multiplayer client wrapping Socket.IO with
 * JSON packet routing (`send_packet` / `on_recieve`) and live ping diagnostics.
 */
class MultiplayerClient {
    constructor(serverUrlOrOptions = null, options = {}) {
        let resolvedUrl = null;
        let opts = options;

        if (typeof serverUrlOrOptions === 'string') {
            resolvedUrl = serverUrlOrOptions;
        } else if (serverUrlOrOptions && typeof serverUrlOrOptions === 'object') {
            opts = serverUrlOrOptions;
            resolvedUrl = opts.serverUrl || null;
        }

        this.serverUrl = resolvedUrl || getDefaultServerUrl();
        this.pingIntervalMs = opts.pingIntervalMs ?? 2000;
        this.maxPingHistory = opts.maxPingHistory ?? 20;

        this.socket = null;
        this.connected = false;
        this.clientId = null;
        this.clientInfo = null;
        this.clients = [];

        this.ping = 0;
        this.minPing = 0;
        this.maxPing = 0;
        this.avgPing = 0;
        this.jitter = 0;
        this.serverTimeOffset = 0;
        this.pingHistory = [];

        this.packetsSent = 0;
        this.packetsReceived = 0;

        this._pingInterval = null;
        this._assignedReceiveHandler = null;
        this._receiveListeners = [];
        this._sendListeners = [];
        this._pingListeners = [];
        this._typedListeners = new Map();

        this._registerReceiveBound = (fn) => {
            if (typeof fn === 'function') {
                this._receiveListeners.push(fn);
            }
            return this;
        };
    }

    /**
     * Supports both `server.on_recieve((json) => ...)` and `server.on_recieve = (json) => ...`.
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
     * Connects to the multiplayer server and starts automatic ping checks.
     */
    connect() {
        if (this.socket) {
            if (!this.socket.connected) {
                this.socket.connect();
            }
            return this;
        }

        const ioFactory = (typeof io !== 'undefined') ? io : null;
        if (!ioFactory) {
            throw new Error('Socket.IO client library (`io`) not found.');
        }

        this.socket = ioFactory(this.serverUrl, {
            transports: ['websocket', 'polling'],
            timeout: 20000
        });

        this.socket.on('connect', () => {
            this.connected = true;
            this.clientId = this.socket.id;
            this._startPingLoop();
            this._emitTyped('connect', { clientId: this.clientId, serverUrl: this.serverUrl });
        });

        this.socket.on('disconnect', (reason) => {
            this.connected = false;
            this._stopPingLoop();
            this._emitTyped('disconnect', { reason });
        });

        this.socket.on('connect_error', (err) => {
            this.connected = false;
            this._emitTyped('connect_error', err);
        });

        this.socket.on('__pong_check', (data) => {
            const clientTime = (data && typeof data === 'object') ? data.clientTime : data;
            const serverTime = (data && typeof data === 'object') ? data.serverTime : null;
            const now = Date.now();
            const rtt = Math.max(1, now - Number(clientTime || now));

            this._recordPingSample(rtt, Number(clientTime || now), serverTime);

            if (this.socket && this.socket.connected) {
                this.socket.emit('__ping_report', { ping: rtt });
            }
        });

        this.socket.on('packet', (rawJson) => {
            this.packetsReceived += 1;
            const json = normalizeClientPacket(rawJson);

            if (json.type === 'welcome') {
                this.clientId = json.clientId || this.socket.id;
                this.clientInfo = json.client || null;
                if (Array.isArray(json.clients)) {
                    this.clients = json.clients;
                }
            } else if (
                (json.type === 'clients_list' || json.type === 'client_joined' || json.type === 'client_left') &&
                Array.isArray(json.clients)
            ) {
                this.clients = json.clients;
                const me = this.clients.find((c) => c.id === this.clientId);
                if (me) this.clientInfo = me;
            }

            this._dispatchIncomingPacket(json);
        });

        return this;
    }

    /**
     * Disconnects cleanly from the server.
     */
    disconnect() {
        this._stopPingLoop();
        if (this.socket) {
            this.socket.disconnect();
        }
        this.connected = false;
        return this;
    }

    /**
     * Sends a JSON packet to the server.
     * Examples:
     *   server.send_packet({ type: "key", key: "W" })
     *   server.send_packet({ key: "W" })
     *   server.send_packet("key", { key: "W" })
     */
    send_packet(packetOrType, payload) {
        const packet = normalizeClientPacket(packetOrType, payload);
        if (!this.socket || !this.socket.connected) {
            return false;
        }

        this.packetsSent += 1;
        this.socket.emit('packet', packet);
        this._notifySendListeners(packet);
        return true;
    }

    sendPacket(packetOrType, payload) {
        return this.send_packet(packetOrType, payload);
    }

    send(packetOrType, payload) {
        return this.send_packet(packetOrType, payload);
    }

    /**
     * Sends a JSON packet and awaits a direct acknowledgment response from the server.
     */
    request_packet(packetOrType, payloadOrTimeout = 5000, maybeTimeout = 5000) {
        let payload;
        let timeoutMs = 5000;

        if (typeof payloadOrTimeout === 'number') {
            timeoutMs = payloadOrTimeout;
        } else {
            payload = payloadOrTimeout;
            if (typeof maybeTimeout === 'number') {
                timeoutMs = maybeTimeout;
            }
        }

        const packet = normalizeClientPacket(packetOrType, payload);
        if (!this.socket || !this.socket.connected) {
            return Promise.reject(new Error('Cannot send request_packet while disconnected.'));
        }

        return new Promise((resolve, reject) => {
            const timer = setTimeout(() => {
                reject(new Error(`Packet request "${packet.type}" timed out after ${timeoutMs}ms`));
            }, timeoutMs);

            this.packetsSent += 1;
            this._notifySendListeners(packet);

            this.socket.emit('packet', packet, (response) => {
                clearTimeout(timer);
                this.packetsReceived += 1;
                resolve(response);
            });
        });
    }

    request(packetOrType, payloadOrTimeout = 5000, maybeTimeout = 5000) {
        return this.request_packet(packetOrType, payloadOrTimeout, maybeTimeout);
    }

    /**
     * Registers a handler for a specific packet `type` or lifecycle event (`connect`, `disconnect`, `ping`).
     */
    on_packet(type, fn) {
        if (!type || typeof fn !== 'function') return this;
        if (!this._typedListeners.has(type)) {
            this._typedListeners.set(type, []);
        }
        this._typedListeners.get(type).push(fn);
        return this;
    }

    on(type, fn) {
        return this.on_packet(type, fn);
    }

    off(type, fn) {
        if (!this._typedListeners.has(type)) return this;
        if (!fn) {
            this._typedListeners.delete(type);
            return this;
        }
        const filtered = this._typedListeners.get(type).filter((listener) => listener !== fn);
        this._typedListeners.set(type, filtered);
        return this;
    }

    on_send(fn) {
        if (typeof fn === 'function') this._sendListeners.push(fn);
        return this;
    }

    onSend(fn) {
        return this.on_send(fn);
    }

    on_ping(fn) {
        if (typeof fn === 'function') this._pingListeners.push(fn);
        return this;
    }

    onPing(fn) {
        return this.on_ping(fn);
    }

    /**
     * Triggers an immediate RTT ping probe.
     */
    measure_ping() {
        if (!this.socket || !this.socket.connected) return false;
        this.socket.emit('__ping_check', { clientTime: Date.now() });
        return true;
    }

    pingNow() {
        return this.measure_ping();
    }

    get_ping_stats() {
        return {
            ping: this.ping,
            avgPing: this.avgPing,
            minPing: this.minPing,
            maxPing: this.maxPing,
            jitter: this.jitter,
            serverTimeOffset: this.serverTimeOffset,
            samples: [...this.pingHistory]
        };
    }

    _startPingLoop() {
        this._stopPingLoop();
        this.measure_ping();
        if (this.pingIntervalMs > 0) {
            this._pingInterval = setInterval(() => {
                this.measure_ping();
            }, this.pingIntervalMs);
        }
    }

    _stopPingLoop() {
        if (this._pingInterval) {
            clearInterval(this._pingInterval);
            this._pingInterval = null;
        }
    }

    _recordPingSample(rtt, clientTime, serverTime) {
        this.ping = rtt;
        this.pingHistory.push(rtt);
        if (this.pingHistory.length > this.maxPingHistory) {
            this.pingHistory.shift();
        }

        const sum = this.pingHistory.reduce((acc, v) => acc + v, 0);
        this.avgPing = Math.round(sum / this.pingHistory.length);
        this.minPing = Math.min(...this.pingHistory);
        this.maxPing = Math.max(...this.pingHistory);

        if (this.pingHistory.length >= 2) {
            let diffSum = 0;
            for (let i = 1; i < this.pingHistory.length; i += 1) {
                diffSum += Math.abs(this.pingHistory[i] - this.pingHistory[i - 1]);
            }
            this.jitter = Math.round(diffSum / (this.pingHistory.length - 1));
        } else {
            this.jitter = 0;
        }

        if (typeof serverTime === 'number' && !Number.isNaN(serverTime)) {
            this.serverTimeOffset = Math.round(serverTime - (clientTime + rtt / 2));
        }

        const stats = this.get_ping_stats();
        for (const fn of this._pingListeners) {
            try {
                fn(stats);
            } catch (err) {
                console.error('[MultiplayerClient] on_ping error:', err);
            }
        }
        this._emitTyped('ping', stats);
    }

    _notifySendListeners(packet) {
        for (const fn of this._sendListeners) {
            try {
                fn(packet);
            } catch (err) {
                console.error('[MultiplayerClient] on_send error:', err);
            }
        }
    }

    _dispatchIncomingPacket(json) {
        if (this._assignedReceiveHandler) {
            try {
                this._assignedReceiveHandler(json);
            } catch (err) {
                console.error('[MultiplayerClient] on_recieve error:', err);
            }
        }

        for (const fn of this._receiveListeners) {
            try {
                fn(json);
            } catch (err) {
                console.error('[MultiplayerClient] on_recieve listener error:', err);
            }
        }

        this._emitTyped(json.type, json);
    }

    _emitTyped(type, payload) {
        const listeners = this._typedListeners.get(type);
        if (!listeners) return;
        for (const fn of listeners) {
            try {
                fn(payload);
            } catch (err) {
                console.error(`[MultiplayerClient] Listener error for "${type}":`, err);
            }
        }
    }
}

const GameClient = MultiplayerClient;
const NetworkManager = MultiplayerClient;

if (typeof window !== 'undefined') {
    window.MultiplayerClient = MultiplayerClient;
    window.GameClient = GameClient;
    window.NetworkManager = NetworkManager;
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        MultiplayerClient,
        GameClient,
        NetworkManager,
        normalizeClientPacket
    };
}
