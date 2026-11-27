/**
 * Fullscreen Canvas Lobby System + Game Starter
 *
 * Everything is rendered directly on `#canvi`.
 * Add your game logic in `updateGame(dt)` and game graphics in `drawGame(ctx, width, height)`.
 */

const canvas = document.getElementById('canvi');
const ctx = canvas.getContext('2d');

const server = new MultiplayerClient();
window.server = server;

// =========================================================
// VIEWPORT & INPUT STATE
// =========================================================

let width = window.innerWidth;
let height = window.innerHeight;
let dpr = Math.min(window.devicePixelRatio || 1, 2);

const keys = {};
const mouse = { x: 0, y: 0, down: false };

// Interactive canvas widgets collected each frame for click/hover hit-testing
let uiButtons = [];
let uiInputs = [];
let activeInputId = null;

// =========================================================
// LOBBY CLIENT STATE
// =========================================================

let screen = 'browser'; // 'browser' | 'lobby' | 'game'
let lobbies = [];
let currentLobby = null;

const inputValues = {
    name: '',
    joinCode: ''
};

let toast = { text: '', color: '#f87171', timer: 0 };
let animTime = 0;

function showToast(text, color = '#f87171', duration = 3.2) {
    toast.text = text;
    toast.color = color;
    toast.timer = duration;
}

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
// CANVAS INPUT HANDLING
// =========================================================

function isPointInRect(px, py, rect) {
    return px >= rect.x && px <= rect.x + rect.w && py >= rect.y && py <= rect.y + rect.h;
}

canvas.addEventListener('pointermove', (e) => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
});

canvas.addEventListener('pointerdown', (e) => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
    mouse.down = true;

    // 1. Check canvas text inputs
    let clickedInput = null;
    for (const inp of uiInputs) {
        if (isPointInRect(mouse.x, mouse.y, inp)) {
            clickedInput = inp.id;
            break;
        }
    }
    activeInputId = clickedInput;

    // 2. Check canvas buttons
    for (let i = uiButtons.length - 1; i >= 0; i -= 1) {
        const btn = uiButtons[i];
        if (!btn.disabled && isPointInRect(mouse.x, mouse.y, btn)) {
            btn.onClick();
            break;
        }
    }
});

window.addEventListener('pointerup', () => {
    mouse.down = false;
});

window.addEventListener('keydown', (e) => {
    if (activeInputId) {
        if (e.key === 'Escape') {
            activeInputId = null;
            return;
        }
        if (e.key === 'Backspace') {
            e.preventDefault();
            inputValues[activeInputId] = inputValues[activeInputId].slice(0, -1);
            return;
        }
        if (e.key === 'Enter') {
            e.preventDefault();
            if (activeInputId === 'name') {
                submitNickname();
            } else if (activeInputId === 'joinCode') {
                submitJoinCode();
            }
            activeInputId = null;
            return;
        }
        if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
            e.preventDefault();
            const maxLen = activeInputId === 'joinCode' ? 4 : 18;
            if (inputValues[activeInputId].length < maxLen) {
                const ch = activeInputId === 'joinCode' ? e.key.toUpperCase() : e.key;
                inputValues[activeInputId] += ch;
            }
        }
        return;
    }

    keys[e.key.toLowerCase()] = true;
});

window.addEventListener('keyup', (e) => {
    keys[e.key.toLowerCase()] = false;
});

// =========================================================
// LOBBY ACTIONS
// =========================================================

function submitNickname() {
    const clean = inputValues.name.trim();
    if (!clean) return;
    server.send_packet({ type: 'set_name', name: clean });
    showToast(`Name set to "${clean}"`, '#34d399', 2.2);
}

function submitJoinCode() {
    const code = inputValues.joinCode.trim().toUpperCase();
    if (!code) {
        showToast('Enter a 4-character lobby code first.', '#fbbf24');
        return;
    }
    server.send_packet({ type: 'join_lobby', lobbyId: code });
    inputValues.joinCode = '';
}

// =========================================================
// NETWORK HOOKS
// =========================================================

server.on('connect', () => {
    server.send_packet({ type: 'get_lobbies' });
});

server.on('disconnect', () => {
    currentLobby = null;
    screen = 'browser';
    showToast('Disconnected from server. Reconnecting...', '#f87171', 4);
});

server.on_recieve((json) => {
    if (json.type === 'welcome') {
        if (json.client?.name && !inputValues.name) {
            inputValues.name = json.client.name;
        }
        return;
    }

    if (json.type === 'lobbies_list') {
        lobbies = Array.isArray(json.lobbies) ? json.lobbies : [];
        return;
    }

    if (json.type === 'lobby_joined') {
        currentLobby = json.lobby;
        screen = currentLobby.status === 'in_game' ? 'game' : 'lobby';
        activeInputId = null;
        return;
    }

    if (json.type === 'lobby_updated') {
        currentLobby = json.lobby;
        if (screen === 'game' && currentLobby.status === 'waiting') {
            screen = 'lobby';
        }
        return;
    }

    if (json.type === 'lobby_left') {
        currentLobby = null;
        screen = 'browser';
        return;
    }

    if (json.type === 'game_started') {
        currentLobby = json.lobby;
        screen = 'game';
        activeInputId = null;
        return;
    }

    if (json.type === 'lobby_error') {
        showToast(json.message || 'Lobby error', '#f87171');
    }
});

server.connect();

// =========================================================
// CANVAS UI DRAWING PRIMITIVES
// =========================================================

function drawRoundRect(x, y, w, h, r = 10) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
}

function drawButton(x, y, w, h, label, onClick, style = {}) {
    const disabled = Boolean(style.disabled);
    const hovered = !disabled && isPointInRect(mouse.x, mouse.y, { x, y, w, h });
    const bg = disabled
        ? '#1e293b'
        : hovered
            ? (style.hoverBg || '#0ea5e9')
            : (style.bg || '#1e293b');
    const border = disabled
        ? '#334155'
        : hovered
            ? (style.hoverBorder || '#38bdf8')
            : (style.border || '#334155');
    const textColor = disabled ? '#64748b' : (style.color || '#f8fafc');

    drawRoundRect(x, y, w, h, style.radius ?? 9);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.strokeStyle = border;
    ctx.lineWidth = style.lineWidth ?? 1.5;
    ctx.stroke();

    ctx.fillStyle = textColor;
    ctx.font = style.font || '600 14px Inter, Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x + w / 2, y + h / 2 + 0.5);

    uiButtons.push({ x, y, w, h, onClick, disabled });
}

function drawTextInput(id, x, y, w, h, placeholder) {
    const focused = activeInputId === id;
    const hovered = isPointInRect(mouse.x, mouse.y, { x, y, w, h });
    const val = inputValues[id] || '';

    drawRoundRect(x, y, w, h, 9);
    ctx.fillStyle = '#090f1d';
    ctx.fill();
    ctx.strokeStyle = focused ? '#38bdf8' : (hovered ? '#475569' : '#26344d');
    ctx.lineWidth = focused ? 2 : 1.5;
    ctx.stroke();

    ctx.font = '500 14px Consolas, monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';

    const showCursor = focused && Math.floor(animTime * 2) % 2 === 0;
    const displayText = val ? (val + (showCursor ? '|' : '')) : (focused && showCursor ? '|' : placeholder);
    ctx.fillStyle = val ? '#f1f5f9' : '#64748b';
    ctx.fillText(displayText, x + 12, y + h / 2 + 0.5);

    uiInputs.push({ id, x, y, w, h });
}

function drawBackground() {
    ctx.fillStyle = '#0b1120';
    ctx.fillRect(0, 0, width, height);

    // Subtle animated grid
    const spacing = 48;
    const shift = (animTime * 12) % spacing;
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

    // Soft ambient radial glow
    const glow = ctx.createRadialGradient(width * 0.5, height * 0.28, 20, width * 0.5, height * 0.28, Math.max(width, height) * 0.65);
    glow.addColorStop(0, 'rgba(56, 189, 248, 0.08)');
    glow.addColorStop(1, 'rgba(11, 17, 32, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);
}

function drawTopStatusBar() {
    const barW = Math.min(860, width - 40);
    const barX = (width - barW) / 2;
    const barY = 22;

    drawRoundRect(barX, barY, barW, 48, 12);
    ctx.fillStyle = 'rgba(17, 24, 39, 0.9)';
    ctx.fill();
    ctx.strokeStyle = '#26344d';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Connection indicator dot
    ctx.beginPath();
    ctx.arc(barX + 22, barY + 24, 5, 0, Math.PI * 2);
    ctx.fillStyle = server.connected ? '#34d399' : '#f87171';
    ctx.fill();

    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 15px Inter, Segoe UI, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('MULTIPLAYER LOBBY', barX + 38, barY + 24);

    // Ping & online counter on right
    const statusText = server.connected
        ? `${server.clients.length} Online  •  Ping: ${server.ping || '--'} ms`
        : 'Connecting...';
    ctx.fillStyle = server.connected ? '#94a3b8' : '#fbbf24';
    ctx.font = '600 13px Consolas, monospace';
    ctx.textAlign = 'right';
    ctx.fillText(statusText, barX + barW - 18, barY + 24);
}

// =========================================================
// SCREEN 1: LOBBY BROWSER
// =========================================================

function drawLobbyBrowser() {
    drawTopStatusBar();

    const panelW = Math.min(860, width - 40);
    const panelX = (width - panelW) / 2;
    let y = 88;

    // --- Profile & Quick Actions Bar ---
    drawRoundRect(panelX, y, panelW, 74, 12);
    ctx.fillStyle = 'rgba(17, 24, 39, 0.88)';
    ctx.fill();
    ctx.strokeStyle = '#26344d';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 11px Inter, Segoe UI, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('YOUR NAME', panelX + 16, y + 10);

    const nameW = Math.min(200, panelW * 0.24);
    drawTextInput('name', panelX + 16, y + 27, nameW, 34, 'Enter name...');
    drawButton(panelX + 16 + nameW + 8, y + 27, 66, 34, 'Save', submitNickname, {
        bg: '#162033',
        hoverBg: '#1e3a5f',
        font: '600 13px Inter, Segoe UI, sans-serif'
    });

    // Right side: Join by Code + Create Lobby
    const createW = 148;
    const joinBtnW = 68;
    const codeW = 92;
    const rightEnd = panelX + panelW - 16;

    drawButton(rightEnd - createW, y + 27, createW, 34, '+ Create Lobby', () => {
        server.send_packet({ type: 'create_lobby' });
    }, {
        bg: '#22c55e',
        hoverBg: '#4ade80',
        border: '#22c55e',
        hoverBorder: '#86efac',
        color: '#052e16',
        disabled: !server.connected
    });

    const joinBtnX = rightEnd - createW - 14 - joinBtnW;
    const codeInputX = joinBtnX - 8 - codeW;

    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 11px Inter, Segoe UI, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('ROOM CODE', codeInputX, y + 10);

    drawTextInput('joinCode', codeInputX, y + 27, codeW, 34, 'CODE');
    drawButton(joinBtnX, y + 27, joinBtnW, 34, 'Join', submitJoinCode, {
        bg: '#0ea5e9',
        hoverBg: '#38bdf8',
        border: '#0ea5e9',
        color: '#06121e',
        disabled: !server.connected
    });

    // --- Open Lobbies Panel ---
    y += 92;
    const listH = Math.max(220, height - y - 54);
    drawRoundRect(panelX, y, panelW, listH, 14);
    ctx.fillStyle = 'rgba(17, 24, 39, 0.88)';
    ctx.fill();
    ctx.strokeStyle = '#26344d';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 15px Inter, Segoe UI, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`Open Lobbies (${lobbies.length})`, panelX + 20, y + 28);

    drawButton(panelX + panelW - 102, y + 13, 84, 30, 'Refresh', () => {
        server.send_packet({ type: 'get_lobbies' });
    }, {
        bg: '#162033',
        hoverBg: '#1e3a5f',
        font: '600 12px Inter, Segoe UI, sans-serif'
    });

    // Divider
    ctx.strokeStyle = '#1e293b';
    ctx.beginPath();
    ctx.moveTo(panelX + 16, y + 52);
    ctx.lineTo(panelX + panelW - 16, y + 52);
    ctx.stroke();

    if (lobbies.length === 0) {
        ctx.fillStyle = '#64748b';
        ctx.font = '500 15px Inter, Segoe UI, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('No open lobbies yet. Click "+ Create Lobby" to host a room!', panelX + panelW / 2, y + listH / 2 + 12);
        return;
    }

    const rowH = 58;
    const maxVisible = Math.max(1, Math.floor((listH - 72) / (rowH + 10)));
    for (let i = 0; i < Math.min(lobbies.length, maxVisible); i += 1) {
        const lobby = lobbies[i];
        const rx = panelX + 18;
        const ry = y + 66 + i * (rowH + 10);
        const rw = panelW - 36;

        drawRoundRect(rx, ry, rw, rowH, 10);
        ctx.fillStyle = '#111c30';
        ctx.fill();
        ctx.strokeStyle = '#26344d';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        // Code badge
        drawRoundRect(rx + 12, ry + 13, 66, 32, 7);
        ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.4)';
        ctx.stroke();

        ctx.fillStyle = '#38bdf8';
        ctx.font = '700 14px Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(lobby.id, rx + 45, ry + 29);

        // Lobby name
        ctx.fillStyle = '#f8fafc';
        ctx.font = '600 15px Inter, Segoe UI, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(lobby.name, rx + 92, ry + 22);

        // Status & player count subtitle
        const statusLabel = lobby.status === 'in_game' ? 'IN GAME' : 'WAITING';
        ctx.fillStyle = lobby.status === 'in_game' ? '#fbbf24' : '#34d399';
        ctx.font = '600 12px Consolas, monospace';
        ctx.fillText(`${statusLabel}  •  ${lobby.playerCount} / ${lobby.maxPlayers} Players`, rx + 92, ry + 41);

        // Join button
        const canJoin = lobby.status === 'waiting' && lobby.playerCount < lobby.maxPlayers;
        drawButton(rx + rw - 100, ry + 12, 86, 34, canJoin ? 'Join' : (lobby.status === 'in_game' ? 'Playing' : 'Full'), () => {
            server.send_packet({ type: 'join_lobby', lobbyId: lobby.id });
        }, {
            bg: '#38bdf8',
            hoverBg: '#7dd3fc',
            border: '#38bdf8',
            color: '#06121e',
            disabled: !canJoin
        });
    }
}

// =========================================================
// SCREEN 2: ACTIVE LOBBY ROOM
// =========================================================

function drawLobbyRoom() {
    drawTopStatusBar();
    if (!currentLobby) return;

    const panelW = Math.min(860, width - 40);
    const panelX = (width - panelW) / 2;
    const panelY = 88;
    const panelH = Math.max(320, height - panelY - 54);

    drawRoundRect(panelX, panelY, panelW, panelH, 14);
    ctx.fillStyle = 'rgba(17, 24, 39, 0.9)';
    ctx.fill();
    ctx.strokeStyle = '#26344d';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Header row inside lobby panel
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 20px Inter, Segoe UI, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(currentLobby.name, panelX + 24, panelY + 36);

    // Room Code Pill
    const codeBoxX = panelX + panelW - 246;
    drawRoundRect(codeBoxX, panelY + 18, 124, 36, 9);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
    ctx.stroke();

    ctx.fillStyle = '#38bdf8';
    ctx.font = '700 14px Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`CODE: ${currentLobby.id}`, codeBoxX + 62, panelY + 36);

    // Leave button
    drawButton(panelX + panelW - 110, panelY + 18, 88, 36, '← Leave', () => {
        server.send_packet({ type: 'leave_lobby' });
    }, {
        bg: '#1e293b',
        hoverBg: '#7f1d1d',
        hoverBorder: '#ef4444',
        font: '600 13px Inter, Segoe UI, sans-serif'
    });

    // Divider
    ctx.strokeStyle = '#1e293b';
    ctx.beginPath();
    ctx.moveTo(panelX + 20, panelY + 70);
    ctx.lineTo(panelX + panelW - 20, panelY + 70);
    ctx.stroke();

    // Player Cards Grid (2 columns)
    const cols = panelW >= 620 ? 2 : 1;
    const gap = 14;
    const gridX = panelX + 24;
    const gridY = panelY + 90;
    const cardW = (panelW - 48 - gap * (cols - 1)) / cols;
    const cardH = 66;
    const slots = Math.min(currentLobby.maxPlayers, 8);

    for (let i = 0; i < slots; i += 1) {
        const col = i % cols;
        const row = Math.floor(i / cols);
        const cx = gridX + col * (cardW + gap);
        const cy = gridY + row * (cardH + gap);
        const member = currentLobby.members[i];

        if (member) {
            const isSelf = member.id === server.clientId;
            drawRoundRect(cx, cy, cardW, cardH, 11);
            ctx.fillStyle = isSelf ? '#16253d' : '#111c30';
            ctx.fill();
            ctx.strokeStyle = member.ready ? '#22c55e' : (isSelf ? '#38bdf8' : '#26344d');
            ctx.lineWidth = member.ready || isSelf ? 1.8 : 1.2;
            ctx.stroke();

            // Avatar circle
            ctx.beginPath();
            ctx.arc(cx + 32, cy + cardH / 2, 18, 0, Math.PI * 2);
            ctx.fillStyle = member.color || '#38bdf8';
            ctx.fill();

            ctx.fillStyle = '#07101f';
            ctx.font = '700 15px Inter, Segoe UI, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText((member.name || '?')[0].toUpperCase(), cx + 32, cy + cardH / 2 + 1);

            // Name & badges
            ctx.fillStyle = '#f8fafc';
            ctx.font = '600 15px Inter, Segoe UI, sans-serif';
            ctx.textAlign = 'left';
            const tag = `${member.name}${isSelf ? ' (you)' : ''}`;
            ctx.fillText(tag, cx + 62, cy + 24);

            // Subline: Host star + live ping
            ctx.fillStyle = member.isHost ? '#fbbf24' : '#94a3b8';
            ctx.font = '600 12px Consolas, monospace';
            const roleStr = member.isHost ? '★ HOST' : 'PLAYER';
            const pingStr = member.ping > 0 ? `${member.ping} ms` : '-- ms';
            ctx.fillText(`${roleStr}  •  ${pingStr}`, cx + 62, cy + 44);

            // Ready pill
            const pillW = 86;
            const pillX = cx + cardW - pillW - 14;
            const pillY = cy + (cardH - 26) / 2;
            drawRoundRect(pillX, pillY, pillW, 26, 999);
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
            // Empty slot
            drawRoundRect(cx, cy, cardW, cardH, 11);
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

    // Bottom footer actions inside lobby panel
    const footerY = panelY + panelH - 64;
    const me = currentLobby.members.find((m) => m.id === server.clientId);
    const amHost = currentLobby.hostId === server.clientId;
    const readyCount = currentLobby.members.filter((m) => m.ready).length;

    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 13px Consolas, monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`Ready: ${readyCount} / ${currentLobby.members.length}`, panelX + 24, footerY + 22);

    // Ready toggle button
    const readyBtnW = 140;
    const startBtnW = 156;
    const readyBtnX = amHost ? (panelX + panelW - 24 - startBtnW - 12 - readyBtnW) : (panelX + panelW - 24 - readyBtnW);

    drawButton(readyBtnX, footerY + 2, readyBtnW, 40, me?.ready ? 'Unready' : 'Ready Up', () => {
        server.send_packet({ type: 'toggle_ready' });
    }, {
        bg: me?.ready ? '#1e293b' : '#0ea5e9',
        hoverBg: me?.ready ? '#334155' : '#38bdf8',
        border: me?.ready ? '#475569' : '#38bdf8',
        color: me?.ready ? '#e2e8f0' : '#06121e'
    });

    if (amHost) {
        drawButton(panelX + panelW - 24 - startBtnW, footerY + 2, startBtnW, 40, '▶ Start Game', () => {
            server.send_packet({ type: 'start_game' });
        }, {
            bg: '#22c55e',
            hoverBg: '#4ade80',
            border: '#22c55e',
            hoverBorder: '#86efac',
            color: '#052e16'
        });
    }
}

// =========================================================
// SCREEN 3: IN-GAME CANVAS (BUILD YOUR GAME HERE!)
// =========================================================

function updateGame(dt) {
    // Put your multiplayer game update logic here!
}

function drawGame(ctx, width, height) {
    // Put your game graphics here!
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 28px Inter, Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Game Started!', width / 2, height / 2 - 20);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '500 15px Inter, Segoe UI, sans-serif';
    ctx.fillText(
        `Room ${currentLobby?.id || '--'} • ${currentLobby?.members.length || 0} players • Add your graphics in drawGame()`,
        width / 2,
        height / 2 + 16
    );

    // Top-left minimal HUD
    ctx.fillStyle = '#34d399';
    ctx.font = '600 13px Consolas, monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`Room: ${currentLobby?.id || '--'} | Ping: ${server.ping || '--'} ms`, 16, 26);

    // Top-right Back to Lobby button
    drawButton(width - 156, 14, 140, 34, '← Back to Lobby', () => {
        server.send_packet({ type: 'return_to_lobby' });
    }, {
        bg: '#162033',
        hoverBg: '#1e3a5f',
        font: '600 12px Inter, Segoe UI, sans-serif'
    });
}

// =========================================================
// MAIN LOOP
// =========================================================

function drawToast() {
    if (toast.timer <= 0 || !toast.text) return;
    const alpha = Math.min(1, toast.timer * 2);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = '600 13px Inter, Segoe UI, sans-serif';
    const tw = Math.min(width - 40, ctx.measureText(toast.text).width + 36);
    const tx = (width - tw) / 2;
    const ty = height - 46;

    drawRoundRect(tx, ty, tw, 34, 999);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.95)';
    ctx.fill();
    ctx.strokeStyle = toast.color;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = toast.color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(toast.text, width / 2, ty + 17.5);
    ctx.restore();
}

let lastTime = performance.now();

function loop(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    animTime += dt;

    if (toast.timer > 0) {
        toast.timer = Math.max(0, toast.timer - dt);
    }

    if (screen === 'game') {
        updateGame(dt);
    }

    // Reset per-frame interactive hitboxes
    uiButtons = [];
    uiInputs = [];

    drawBackground();

    if (screen === 'browser') {
        drawLobbyBrowser();
    } else if (screen === 'lobby') {
        drawLobbyRoom();
    } else {
        drawGame(ctx, width, height);
    }

    drawToast();

    // Update pointer cursor on hover
    let overInteractive = false;
    for (const btn of uiButtons) {
        if (!btn.disabled && isPointInRect(mouse.x, mouse.y, btn)) {
            overInteractive = true;
            break;
        }
    }
    let overInput = false;
    for (const inp of uiInputs) {
        if (isPointInRect(mouse.x, mouse.y, inp)) {
            overInput = true;
            break;
        }
    }
    canvas.style.cursor = overInput ? 'text' : (overInteractive ? 'pointer' : 'default');

    requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
