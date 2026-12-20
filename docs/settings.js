// =========================================================
// SETTINGS MODAL — VOLUME SLIDER, SFX/VFX TOGGLES & KEYBINDS
// Adventure Game 1.0 — Clean Geometric Aesthetic
// =========================================================

var settingsOpen = false;

var DEFAULT_GAME_SETTINGS = {
    volume: 0.7,
    sfxEnabled: true,
    vfxEnabled: true,
    keybinds: {
        skill1: 69,    // E
        skill2: 70,    // F
        skill3: 81,    // Q
        skill4: 67,    // C
        dodge: 16,     // Shift
        inventory: 73, // I
        skills: 75,    // K
        map: 9         // Tab
    }
};

var SETTINGS_KEYBIND_LIST = [
    { id: "skill1",    label: "Skill 1" },
    { id: "skill2",    label: "Skill 2" },
    { id: "skill3",    label: "Skill 3" },
    { id: "skill4",    label: "Skill 4" },
    { id: "dodge",     label: "Dodge" },
    { id: "inventory", label: "Inventory" },
    { id: "skills",    label: "Skill Tree" },
    { id: "map",       label: "World Map" }
];

var _settingsRebindAction = null;
var _settingsDraggingVol = false;

function _cloneDefaultSettings() {
    var kb = {};
    for (var k in DEFAULT_GAME_SETTINGS.keybinds) {
        kb[k] = DEFAULT_GAME_SETTINGS.keybinds[k];
    }
    return {
        volume: DEFAULT_GAME_SETTINGS.volume,
        sfxEnabled: DEFAULT_GAME_SETTINGS.sfxEnabled,
        vfxEnabled: DEFAULT_GAME_SETTINGS.vfxEnabled,
        keybinds: kb
    };
}

function loadGameSettings() {
    var out = _cloneDefaultSettings();
    try {
        if (typeof localStorage !== "undefined" && localStorage && typeof localStorage.getItem === "function") {
            var raw = localStorage.getItem("gameSettings");
            if (raw) {
                var parsed = JSON.parse(raw);
                if (parsed && typeof parsed === "object") {
                    if (typeof parsed.volume === "number" && isFinite(parsed.volume)) {
                        out.volume = Math.max(0, Math.min(1, parsed.volume));
                    }
                    if (typeof parsed.sfxEnabled === "boolean") {
                        out.sfxEnabled = parsed.sfxEnabled;
                    }
                    if (typeof parsed.vfxEnabled === "boolean") {
                        out.vfxEnabled = parsed.vfxEnabled;
                    }
                    if (parsed.keybinds && typeof parsed.keybinds === "object") {
                        for (var k in out.keybinds) {
                            var v = parsed.keybinds[k];
                            if (typeof v === "number" && isFinite(v) && v > 0) {
                                out.keybinds[k] = Math.round(v);
                            }
                        }
                    }
                }
            } else {
                // Respect legacy sfxMuted preference if no gameSettings saved yet
                var legMute = localStorage.getItem("sfxMuted");
                if (legMute === "true" || legMute === "1") {
                    out.sfxEnabled = false;
                }
            }
        }
    } catch (e) {}
    return out;
}

var gameSettings = loadGameSettings();

function saveGameSettings() {
    if (!gameSettings || typeof gameSettings !== "object") {
        gameSettings = _cloneDefaultSettings();
    }
    gameSettings.volume = Math.max(0, Math.min(1, Number(gameSettings.volume)));
    if (!isFinite(gameSettings.volume)) gameSettings.volume = DEFAULT_GAME_SETTINGS.volume;
    try {
        if (typeof localStorage !== "undefined" && localStorage && typeof localStorage.setItem === "function") {
            localStorage.setItem("gameSettings", JSON.stringify(gameSettings));
            localStorage.setItem("sfxMuted", gameSettings.sfxEnabled ? "false" : "true");
        }
    } catch (e) {}
    if (typeof GameSFX !== "undefined" && GameSFX) {
        GameSFX.muted = !gameSettings.sfxEnabled;
        if (typeof GameSFX.syncSettings === "function") {
            GameSFX.syncSettings();
        }
    }
}

function resetGameSettings() {
    var fresh = _cloneDefaultSettings();
    gameSettings.volume = fresh.volume;
    gameSettings.sfxEnabled = fresh.sfxEnabled;
    gameSettings.vfxEnabled = fresh.vfxEnabled;
    gameSettings.keybinds = fresh.keybinds;
    _settingsRebindAction = null;
    saveGameSettings();
}

function getKeybindCode(name) {
    if (gameSettings && gameSettings.keybinds && typeof gameSettings.keybinds[name] === "number") {
        return gameSettings.keybinds[name];
    }
    if (typeof DEFAULT_GAME_SETTINGS.keybinds[name] === "number") {
        return DEFAULT_GAME_SETTINGS.keybinds[name];
    }
    return 0;
}

function getKeybindLabel(code) {
    if (typeof code === "string") {
        // Also support passing an action name like "skill1" directly (used by skills.js)
        var mapped = getKeybindCode(code);
        if (mapped > 0) code = mapped;
        else if (code.length === 1) return code.toUpperCase();
    }
    var c = Number(code) || 0;
    if (c === 0) return "-";
    var special = {
        8: "Bksp",
        9: "Tab",
        13: "Enter",
        16: "Shift",
        17: "Ctrl",
        18: "Alt",
        20: "Caps",
        27: "Esc",
        32: "Space",
        33: "PgUp",
        34: "PgDn",
        35: "End",
        36: "Home",
        37: "Left",
        38: "Up",
        39: "Right",
        40: "Down",
        45: "Ins",
        46: "Del",
        186: ";",
        187: "=",
        188: ",",
        189: "-",
        190: ".",
        191: "/",
        192: "~",
        219: "[",
        220: "\\",
        221: "]",
        222: "'"
    };
    if (special[c]) return special[c];
    if (c >= 48 && c <= 57) return String.fromCharCode(c);
    if (c >= 65 && c <= 90) return String.fromCharCode(c);
    if (c >= 96 && c <= 105) return "Num" + (c - 96);
    if (c >= 112 && c <= 123) return "F" + (c - 111);
    return "K" + c;
}

function isSettingsBlocking() {
    return Boolean(settingsOpen);
}

function handleSettingsKeyDown(e) {
    if (!settingsOpen) return false;
    var code = e ? (e.keyCode || e.which || 0) : 0;

    // Live click-to-rebind capture
    if (_settingsRebindAction) {
        if (code === 27) {
            _settingsRebindAction = null;
        } else if (code > 0) {
            if (!gameSettings.keybinds) gameSettings.keybinds = _cloneDefaultSettings().keybinds;
            gameSettings.keybinds[_settingsRebindAction] = code;
            _settingsRebindAction = null;
            saveGameSettings();
            if (typeof GameSFX !== "undefined" && GameSFX && typeof GameSFX.playGem === "function") {
                GameSFX.playGem();
            }
        }
        if (e && typeof e.preventDefault === "function") e.preventDefault();
        return true;
    }

    // [Esc] closes Settings modal cleanly
    if (code === 27) {
        settingsOpen = false;
        _settingsRebindAction = null;
        _settingsDraggingVol = false;
        if (e && typeof e.preventDefault === "function") e.preventDefault();
        return true;
    }

    if (e && typeof e.preventDefault === "function") e.preventDefault();
    return true;
}

function drawSettingsOverlay() {
    if (!settingsOpen) {
        _settingsRebindAction = null;
        _settingsDraggingVol = false;
        return;
    }
    if (typeof canvas === "undefined" || !canvas || typeof ctx === "undefined" || !ctx) return;

    // Sync SFX state in case [V] mute shortcut changed GameSFX.muted
    if (typeof GameSFX !== "undefined" && GameSFX) {
        var desiredSfx = !GameSFX.muted;
        if (gameSettings.sfxEnabled !== desiredSfx) {
            gameSettings.sfxEnabled = desiredSfx;
        }
    }

    var pw = Math.min(540, canvas.width - 36);
    var ph = Math.min(510, canvas.height - 36);
    var px = Math.round((canvas.width - pw) / 2);
    var py = Math.round((canvas.height - ph) / 2);

    // Dim backdrop
    fill(0, 0, 0, 0.62);
    rect(0, 0, canvas.width, canvas.height);

    // Outer 3px black border + dark panel
    fill(0, 0, 0);
    rect(px - 4, py - 4, pw + 8, ph + 8);
    fill(44, 46, 54);
    rect(px, py, pw, ph);

    // Header
    fill(28, 30, 36);
    rect(px, py, pw, 48);
    fill(0, 0, 0);
    rect(px, py + 48, pw, 3);
    fill(255, 255, 255);
    textAlign("left");
    text("Settings", px + 18, py + 32, 22);

    button(px + pw - 40, py + 9, 30, 30, [130, 46, 46], function() {
        settingsOpen = false;
        _settingsRebindAction = null;
        _settingsDraggingVol = false;
        clicked = false;
    }, ["X", 16]);

    // ---------------------------------------------------------
    // AUDIO & GRAPHICS CONTROLS
    // ---------------------------------------------------------
    var secY = py + 74;
    var padX = 24;
    var innerW = pw - padX * 2;

    // Volume slider label + percent
    var volVal = constrain(typeof gameSettings.volume === "number" ? gameSettings.volume : 0.7, 0, 1);
    fill(230, 232, 240);
    textAlign("left");
    text("Master Volume", px + padX, secY, 15);
    fill(140, 215, 245);
    textAlign("right");
    text(Math.round(volVal * 100) + "%", px + pw - padX, secY, 15);

    // Interactive Volume Drag Slider
    var trackX = px + padX;
    var trackY = secY + 14;
    var trackW = innerW;
    var trackH = 14;

    var inSliderHit = mouseX >= trackX - 10 && mouseX <= trackX + trackW + 10 &&
                      mouseY >= trackY - 12 && mouseY <= trackY + trackH + 12;

    if (mouseJustPressed && inSliderHit) {
        _settingsDraggingVol = true;
        _settingsRebindAction = null;
    }
    if (_settingsDraggingVol) {
        var newVol = constrain((mouseX - trackX) / Math.max(1, trackW), 0, 1);
        gameSettings.volume = Math.round(newVol * 100) / 100;
        volVal = gameSettings.volume;
        if (typeof GameSFX !== "undefined" && GameSFX && typeof GameSFX.syncSettings === "function") {
            GameSFX.syncSettings();
        }
        if (mouseJustReleased || !dragged) {
            _settingsDraggingVol = false;
            saveGameSettings();
            if (typeof GameSFX !== "undefined" && GameSFX && typeof GameSFX.playGem === "function") {
                GameSFX.playGem();
            }
        }
    }

    // Track frame & active bar
    fill(0, 0, 0);
    rect(trackX - 2, trackY - 2, trackW + 4, trackH + 4);
    fill(26, 28, 34);
    rect(trackX, trackY, trackW, trackH);
    fill(gameSettings.sfxEnabled ? 68 : 95, gameSettings.sfxEnabled ? 178 : 100, gameSettings.sfxEnabled ? 225 : 112);
    rect(trackX, trackY, Math.round(trackW * volVal), trackH);

    // Crisp draggable thumb knob
    var knobX = Math.round(trackX + trackW * volVal);
    var knobY = trackY + trackH / 2;
    fill(0, 0, 0);
    rect(knobX - 9, knobY - 11, 18, 22);
    fill(_settingsDraggingVol ? 255 : 230, _settingsDraggingVol ? 230 : 235, _settingsDraggingVol ? 110 : 245);
    rect(knobX - 6, knobY - 8, 12, 16);

    // SFX & VFX Toggle Row
    var togY = trackY + 34;
    var togGap = 14;
    var togW = Math.floor((innerW - togGap) / 2);
    var togH = 40;

    button(px + padX, togY, togW, togH, gameSettings.sfxEnabled ? [46, 134, 72] : [118, 48, 48], function() {
        gameSettings.sfxEnabled = !gameSettings.sfxEnabled;
        saveGameSettings();
        if (gameSettings.sfxEnabled && typeof GameSFX !== "undefined" && GameSFX && typeof GameSFX.playGem === "function") {
            GameSFX.playGem();
        }
        clicked = false;
    }, [gameSettings.sfxEnabled ? "SFX Audio: ON" : "SFX Audio: OFF", 15]);

    button(px + padX + togW + togGap, togY, togW, togH, gameSettings.vfxEnabled ? [46, 134, 72] : [76, 78, 88], function() {
        gameSettings.vfxEnabled = !gameSettings.vfxEnabled;
        saveGameSettings();
        if (typeof GameSFX !== "undefined" && GameSFX && typeof GameSFX.playGem === "function") {
            GameSFX.playGem();
        }
        clicked = false;
    }, [gameSettings.vfxEnabled ? "Extra VFX: ON" : "Extra VFX: OFF", 15]);

    // ---------------------------------------------------------
    // CUSTOM KEYBINDS GRID (2 COLUMNS x 4 ROWS)
    // ---------------------------------------------------------
    var kbHeadY = togY + 66;
    fill(28, 30, 36);
    rect(px + padX, kbHeadY - 18, innerW, 2);

    fill(245, 245, 250);
    textAlign("left");
    text("Keybinds", px + padX, kbHeadY + 4, 16);
    fill(175, 180, 195);
    textAlign("right");
    text(_settingsRebindAction ? "Press any key (Esc cancels)" : "Click a key to rebind", px + pw - padX, kbHeadY + 4, 12);

    var gridY = kbHeadY + 16;
    var colGap = 14;
    var rowGap = 9;
    var cardW = Math.floor((innerW - colGap) / 2);
    var cardH = 38;

    for (var i = 0; i < SETTINGS_KEYBIND_LIST.length; i++) {
        var act = SETTINGS_KEYBIND_LIST[i];
        var col = i % 2;
        var row = Math.floor(i / 2);
        var cx = px + padX + col * (cardW + colGap);
        var cy = gridY + row * (cardH + rowGap);
        var isListening = _settingsRebindAction === act.id;

        var badgeW = 86;
        var badgeH = 26;
        var bx = cx + cardW - badgeW - 6;
        var by = cy + 6;
        var isHover = mouseX >= cx && mouseX <= cx + cardW && mouseY >= cy && mouseY <= cy + cardH;

        if (isHover && clicked && !_settingsDraggingVol) {
            _settingsRebindAction = isListening ? null : act.id;
            clicked = false;
        }

        // Row box
        fill(0, 0, 0);
        rect(cx - 2, cy - 2, cardW + 4, cardH + 4);
        fill(isListening ? 64 : (isHover ? 58 : 50), isListening ? 62 : (isHover ? 60 : 52), isListening ? 44 : (isHover ? 70 : 62));
        rect(cx, cy, cardW, cardH);

        // Action label
        fill(235, 235, 242);
        textAlign("left");
        text(act.label, cx + 10, cy + 24, 14);

        // Key badge
        fill(0, 0, 0);
        rect(bx - 2, by - 2, badgeW + 4, badgeH + 4);
        fill(isListening ? 215 : (isHover ? 82 : 66), isListening ? 162 : (isHover ? 90 : 72), isListening ? 38 : (isHover ? 110 : 86));
        rect(bx, by, badgeW, badgeH);

        fill(isListening ? 20 : 255, isListening ? 20 : 255, isListening ? 20 : 255);
        textAlign("center");
        var lbl = isListening ? "Press..." : getKeybindLabel(getKeybindCode(act.id));
        text(lbl, bx + badgeW / 2, by + 18, 13);
    }

    // ---------------------------------------------------------
    // FOOTER ACTIONS
    // ---------------------------------------------------------
    var footY = py + ph - 52;
    button(px + padX, footY, 146, 36, [104, 54, 52], function() {
        resetGameSettings();
        if (typeof GameSFX !== "undefined" && GameSFX && typeof GameSFX.playGem === "function") {
            GameSFX.playGem();
        }
        clicked = false;
    }, ["Reset Defaults", 14]);

    button(px + pw - padX - 116, footY, 116, 36, [48, 124, 188], function() {
        settingsOpen = false;
        _settingsRebindAction = null;
        _settingsDraggingVol = false;
        clicked = false;
    }, ["Done", 15]);

    // Click outside panel closes cleanly
    if (clicked && !_settingsDraggingVol && (mouseX < px - 4 || mouseX > px + pw + 4 || mouseY < py - 4 || mouseY > py + ph + 4)) {
        settingsOpen = false;
        _settingsRebindAction = null;
        clicked = false;
    }
}

// Initial sync if combatVfx loaded before settings
if (typeof GameSFX !== "undefined" && GameSFX) {
    GameSFX.muted = !gameSettings.sfxEnabled;
    if (typeof GameSFX.syncSettings === "function") {
        GameSFX.syncSettings();
    }
}

// Mirror onto window cleanly for headless harnesses
if (typeof window !== "undefined" && window && window !== (typeof globalThis !== "undefined" ? globalThis : null)) {
    window.settingsOpen = settingsOpen;
    window.DEFAULT_GAME_SETTINGS = DEFAULT_GAME_SETTINGS;
    window.gameSettings = gameSettings;
    window.loadGameSettings = loadGameSettings;
    window.saveGameSettings = saveGameSettings;
    window.resetGameSettings = resetGameSettings;
    window.getKeybindCode = getKeybindCode;
    window.getKeybindLabel = getKeybindLabel;
    window.isSettingsBlocking = isSettingsBlocking;
    window.handleSettingsKeyDown = handleSettingsKeyDown;
    window.drawSettingsOverlay = drawSettingsOverlay;
}
