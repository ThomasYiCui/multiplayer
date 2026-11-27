# Multiplayer JSON Packet Framework

A lightweight, developer-friendly Socket.IO + Express boilerplate for multiplayer web games and real-time apps.  
Built around a simple JSON packet API (`send_packet` / `on_recieve`), automatic RTT ping/jitter monitoring, client presence tracking, rooms, and an optional fixed-rate server tick loop.

## Folder Structure

```text
multiplayer-framework/
├── server/
│   ├── package.json       # Express + Socket.IO dependencies
│   ├── GameServer.js      # Reusable GameServer & ClientSession framework
│   └── server.js          # Example server handling chat, names, keys, and ping tests
└── docs/
    ├── index.html         # Chat + Connected Clients + Packet Sandbox UI
    ├── style.css          # Dark responsive dashboard styles
    ├── network.js         # Reusable MultiplayerClient wrapper
    └── game.js            # Example client wiring UI to MultiplayerClient
```

## Quick Start

1. Install server dependencies and start the server:
   ```bash
   cd server
   npm install
   npm start
   ```
2. Open `http://localhost:3000` in two or more browser tabs to test multiplayer chat, nickname updates, live ping reporting, and JSON packets.

---

## Client API (`docs/network.js`)

Create and connect a client:

```js
const server = new MultiplayerClient(); // Auto-detects localhost:3000 or hosted URL
server.connect();
```

### Sending JSON Packets

All of the following shorthands normalize cleanly into JSON packets:

```js
server.send_packet({ type: "key", key: "W" });
server.send_packet({ key: "W" });          // Automatically sets type: "key"
server.send_packet("key", { key: "W" });   // Same as { type: "key", key: "W" }
server.send_packet("chat", { text: "Hello!" });
```

Request/response with a Promise (`reply(...)` on the server):

```js
const response = await server.request_packet({ type: "ping_test" });
```

### Receiving JSON Packets

Use a single catch-all handler (`on_recieve` or `on_receive`, either method call or assignment) or register per-type handlers:

```js
// Method call (both spellings supported)
server.on_recieve((json) => {
    if (json.type === "chat") {
        console.log(`${json.senderName}: ${json.text}`);
    }
});

// Assignment style also works
server.on_recieve = (json) => {
    console.log("Packet:", json);
};

// Type-specific handler
server.on("key_event", (json) => {
    console.log(`${json.senderName} pressed ${json.key}`);
});
```

### Built-in Ping Info

The client automatically measures round-trip time (RTT) every 2 seconds and reports it to the server so every connected peer sees live ping:

```js
server.ping;              // Latest RTT in ms
server.avgPing;           // Rolling average RTT
server.jitter;            // Average consecutive RTT delta
server.serverTimeOffset;  // Estimated server-client clock offset

server.on_ping((stats) => {
    console.log(stats.ping, stats.avgPing, stats.jitter);
});

server.measure_ping();    // Trigger an immediate ping check
```

---

## Server API (`server/GameServer.js`)

```js
const { GameServer } = require('./GameServer');

const server = new GameServer({ port: process.env.PORT || 3000 });

// Catch-all packet handler (both `on_recieve` and `on_receive` work)
server.on_recieve((json, client, reply) => {
    if (json.type === 'key') {
        client.state.lastKey = json.key;
        server.broadcast({
            type: 'key_event',
            senderId: client.id,
            senderName: client.name,
            key: json.key
        });
    }
});

// Or handle specific packet types directly
server.on('move', (json, client) => {
    client.state.x = json.x;
    client.state.y = json.y;
    client.broadcast({ type: 'player_moved', id: client.id, x: json.x, y: json.y });
});

// Optional fixed-rate simulation loop (e.g. 20 Hz for real-time games)
// server.set_tick_rate(20, (dt) => {
//     server.broadcast({ type: 'world_state', clients: server.get_clients_summary() });
// });

server.start();
```

### Server & ClientSession Methods

- `server.on_recieve(fn)` / `server.on_receive(fn)` — Catch-all `(json, client, reply)` handler (also supports `server.on_recieve = fn`).
- `server.on(type, fn)` / `server.on_packet(type, fn)` — Handler for a specific `json.type`.
- `server.on_connect(fn)` / `server.on_disconnect(fn)` — Lifecycle hooks receiving `(client)`.
- `server.send_packet(clientOrId, packet)` — Send a JSON packet to one client.
- `server.broadcast(packet, excludeClientOrId?)` — Send a JSON packet to all connected clients.
- `server.broadcast_to_room(roomName, packet, excludeClientOrId?)` — Send a JSON packet to clients in a room.
- `server.set_tick_rate(hz, fn)` — Run a fixed-timestep update loop.
- `server.get_clients_summary()` — Array of `{ id, name, color, ping, room, joinedAt, state }` for all connected clients.
- `client.send_packet(packet)` — Send directly to this client.
- `client.broadcast(packet)` — Send to every other client except this one.
- `client.join_room(name)` / `client.leave_room(name)` — Manage Socket.IO rooms.
- `client.state` — Plain object for storing per-player game data (coordinates, score, HP, etc.).
