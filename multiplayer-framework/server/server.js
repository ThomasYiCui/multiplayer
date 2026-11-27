const { GameServer } = require('./GameServer');

const server = new GameServer({
    port: process.env.PORT || 3000
});

let nextMessageId = 1;

/**
 * Unified incoming packet handler.
 * Every JSON sent from a client with `server.send_packet(...)` lands here.
 */
server.on_recieve((json, client, reply) => {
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

    // Flexible sandbox default: broadcast if requested, otherwise echo back to sender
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

// Start automatically when launched directly (`node server.js` / `npm start`)
if (require.main === module) {
    server.start();
}

module.exports = { server };
