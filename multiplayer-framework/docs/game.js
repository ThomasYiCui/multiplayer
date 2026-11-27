/**
 * Client-side controller using the MultiplayerClient JSON packet framework.
 *
 * Usage example anywhere in your future games:
 *   server.send_packet({ type: "key", key: "W" });
 *   server.on_recieve((json) => {
 *       if (json.type === "chat") { ... }
 *   });
 */

const server = new MultiplayerClient();
window.server = server;

// DOM references
const statusDot = document.getElementById('statusDot');
const statusText = document.getElementById('statusText');
const serverUrlLabel = document.getElementById('serverUrlLabel');
const clientIdBadge = document.getElementById('clientIdBadge');

const nameForm = document.getElementById('nameForm');
const nameInput = document.getElementById('nameInput');

const pingCurrentEl = document.getElementById('pingCurrent');
const pingAvgEl = document.getElementById('pingAvg');
const pingJitterEl = document.getElementById('pingJitter');
const packetCountEl = document.getElementById('packetCount');
const pingNowBtn = document.getElementById('pingNowBtn');

const chatMessages = document.getElementById('chatMessages');
const chatForm = document.getElementById('chatForm');
const chatInput = document.getElementById('chatInput');

const clientCountEl = document.getElementById('clientCount');
const clientsListEl = document.getElementById('clientsList');

const sendKeyWBtn = document.getElementById('sendKeyWBtn');
const sendPingTestBtn = document.getElementById('sendPingTestBtn');
const wasdToggle = document.getElementById('wasdToggle');
const customJsonInput = document.getElementById('customJsonInput');
const sendCustomPacketBtn = document.getElementById('sendCustomPacketBtn');
const jsonErrorText = document.getElementById('jsonErrorText');
const packetLog = document.getElementById('packetLog');
const clearLogBtn = document.getElementById('clearLogBtn');

serverUrlLabel.textContent = server.serverUrl;

function formatTime(ts = Date.now()) {
    return new Date(ts).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
    });
}

function updateConnectionUI(state, detail) {
    statusDot.className = `status-dot ${state}`;
    if (state === 'connected') {
        statusText.textContent = 'Connected';
        clientIdBadge.textContent = `ID: ${server.clientId || '--'}`;
    } else if (state === 'connecting') {
        statusText.textContent = 'Connecting...';
        clientIdBadge.textContent = 'ID: --';
    } else {
        statusText.textContent = detail ? `Disconnected (${detail})` : 'Disconnected';
        clientIdBadge.textContent = 'ID: --';
    }
}

function updatePacketCounters() {
    packetCountEl.textContent = `${server.packetsSent} / ${server.packetsReceived}`;
}

function appendSystemMessage(text, ts = Date.now()) {
    const row = document.createElement('div');
    row.className = 'chat-entry system';

    const timeSpan = document.createElement('span');
    timeSpan.className = 'chat-time';
    timeSpan.textContent = `[${formatTime(ts)}] `;

    const textSpan = document.createElement('span');
    textSpan.textContent = text;

    row.appendChild(timeSpan);
    row.appendChild(textSpan);
    chatMessages.appendChild(row);
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

function appendChatMessage(json) {
    const row = document.createElement('div');
    row.className = 'chat-entry';

    const meta = document.createElement('div');
    meta.className = 'chat-entry-meta';

    const sender = document.createElement('span');
    sender.className = 'chat-sender';
    sender.style.color = json.senderColor || '#38bdf8';
    const isSelf = json.senderId === server.clientId;
    sender.textContent = isSelf ? `${json.senderName} (you)` : (json.senderName || 'Unknown');

    const time = document.createElement('span');
    time.className = 'chat-time';
    time.textContent = formatTime(json.timestamp);

    const body = document.createElement('div');
    body.className = 'chat-text';
    body.textContent = json.text || '';

    meta.appendChild(sender);
    meta.appendChild(time);
    row.appendChild(meta);
    row.appendChild(body);

    chatMessages.appendChild(row);
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

function getPingClass(ping) {
    if (ping <= 0) return '';
    if (ping < 80) return 'ping-good';
    if (ping < 160) return 'ping-ok';
    return 'ping-bad';
}

function renderClientsList(clients) {
    const list = Array.isArray(clients) ? clients : [];
    clientCountEl.textContent = String(list.length);
    clientsListEl.innerHTML = '';

    if (list.length === 0) {
        const empty = document.createElement('li');
        empty.className = 'empty-state';
        empty.textContent = 'No clients connected.';
        clientsListEl.appendChild(empty);
        return;
    }

    for (const c of list) {
        const item = document.createElement('li');
        item.className = 'client-row';

        const left = document.createElement('div');
        left.className = 'client-identity';

        const dot = document.createElement('span');
        dot.className = 'client-dot';
        dot.style.background = c.color || '#38bdf8';

        const name = document.createElement('span');
        name.className = 'client-name';
        name.textContent = c.name || c.id;

        left.appendChild(dot);
        left.appendChild(name);

        if (c.id === server.clientId) {
            const you = document.createElement('span');
            you.className = 'you-tag';
            you.textContent = '(you)';
            left.appendChild(you);
        }

        const right = document.createElement('div');
        right.className = 'client-meta';

        const idTag = document.createElement('span');
        idTag.className = 'client-id';
        idTag.textContent = (c.id || '').slice(0, 6);

        const pingBadge = document.createElement('span');
        const pingVal = Number(c.ping) || 0;
        pingBadge.className = `ping-badge ${getPingClass(pingVal)}`.trim();
        pingBadge.textContent = pingVal > 0 ? `${pingVal} ms` : '-- ms';

        right.appendChild(idTag);
        right.appendChild(pingBadge);

        item.appendChild(left);
        item.appendChild(right);
        clientsListEl.appendChild(item);
    }
}

function appendPacketLog(direction, packet) {
    // Skip noisy periodic clients_list refreshes if unchanged? Keep concise JSON preview.
    const row = document.createElement('div');
    row.className = 'log-row';

    const dirSpan = document.createElement('span');
    dirSpan.className = `log-dir ${direction.toLowerCase()}`;
    dirSpan.textContent = direction;

    const timeSpan = document.createElement('span');
    timeSpan.className = 'log-time';
    timeSpan.textContent = formatTime();

    const jsonSpan = document.createElement('span');
    jsonSpan.textContent = JSON.stringify(packet);

    row.appendChild(dirSpan);
    row.appendChild(timeSpan);
    row.appendChild(jsonSpan);
    packetLog.appendChild(row);

    while (packetLog.children.length > 80) {
        packetLog.removeChild(packetLog.firstChild);
    }
    packetLog.scrollTop = packetLog.scrollHeight;
    updatePacketCounters();
}

// =========================================================
// FRAMEWORK EVENT HOOKS
// =========================================================

server.on('connect', () => {
    updateConnectionUI('connected');
    appendSystemMessage(`Connected to ${server.serverUrl} as ${server.clientId}`);
});

server.on('disconnect', ({ reason }) => {
    updateConnectionUI('disconnected', reason);
    appendSystemMessage(`Disconnected from server (${reason})`);
});

server.on('connect_error', () => {
    updateConnectionUI('disconnected', 'retrying');
});

server.on_ping((stats) => {
    pingCurrentEl.textContent = `${stats.ping} ms`;
    pingAvgEl.textContent = `${stats.avgPing} ms`;
    pingJitterEl.textContent = `${stats.jitter} ms`;
});

server.on_send((packet) => {
    appendPacketLog('OUT', packet);
});

// Unified incoming JSON packet handler
server.on_recieve((json) => {
    appendPacketLog('IN', json);

    if (json.type === 'welcome') {
        if (json.client && json.client.name && !nameInput.value) {
            nameInput.placeholder = json.client.name;
        }
        renderClientsList(json.clients);
        return;
    }

    if (json.type === 'clients_list') {
        renderClientsList(json.clients);
        return;
    }

    if (json.type === 'client_joined') {
        renderClientsList(json.clients);
        appendSystemMessage(`${json.client?.name || 'A client'} joined.`);
        return;
    }

    if (json.type === 'client_left') {
        renderClientsList(json.clients);
        appendSystemMessage(`${json.clientName || 'A client'} left.`);
        return;
    }

    if (json.type === 'chat') {
        appendChatMessage(json);
        return;
    }

    if (json.type === 'system') {
        appendSystemMessage(json.text, json.timestamp);
        return;
    }

    if (json.type === 'key_event') {
        appendSystemMessage(`${json.senderName} sent key packet: "${json.key}"`, json.timestamp);
        return;
    }

    if (json.type === 'ping_test_reply') {
        appendSystemMessage(`Server replied to ping_test (serverTime: ${json.serverTime})`);
    }
});

// =========================================================
// UI INTERACTIONS
// =========================================================

nameForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = nameInput.value.trim();
    if (!name) return;
    server.send_packet({ type: 'set_name', name });
    nameInput.value = '';
    nameInput.placeholder = name;
});

chatForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = chatInput.value.trim();
    if (!text) return;
    server.send_packet({ type: 'chat', text });
    chatInput.value = '';
});

pingNowBtn.addEventListener('click', () => {
    server.measure_ping();
});

sendKeyWBtn.addEventListener('click', () => {
    server.send_packet({ type: 'key', key: 'W' });
});

sendPingTestBtn.addEventListener('click', () => {
    server.send_packet({ type: 'ping_test', clientSentAt: Date.now() });
});

sendCustomPacketBtn.addEventListener('click', () => {
    jsonErrorText.textContent = '';
    const raw = customJsonInput.value.trim();
    if (!raw) {
        jsonErrorText.textContent = 'Enter a JSON object first.';
        return;
    }

    try {
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
            jsonErrorText.textContent = 'Packet must be a JSON object.';
            return;
        }
        server.send_packet(parsed);
    } catch (err) {
        jsonErrorText.textContent = `Invalid JSON: ${err.message}`;
    }
});

clearLogBtn.addEventListener('click', () => {
    packetLog.innerHTML = '';
});

window.addEventListener('keydown', (e) => {
    if (!wasdToggle.checked) return;

    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;

    const key = e.key.toUpperCase();
    if (key === 'W' || key === 'A' || key === 'S' || key === 'D') {
        if (!e.repeat) {
            server.send_packet({ type: 'key', key });
        }
    }
});

// Connect on load
updateConnectionUI('connecting');
server.connect();
