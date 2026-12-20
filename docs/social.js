// =========================================================
// CO-OP SOCIAL, CHAT / EMOTES, PLAYER TRADING,
// 5-MINUTE ROTATING BOUNTIES & 12 MILESTONE ACHIEVEMENTS
// =========================================================

// ---------------------------------------------------------
// 1. GLOBAL UI STATE FLAGS & CONSTANTS
// ---------------------------------------------------------

var chatInputOpen = false;
var chatInputText = "";
var journalOpen = false;
var journalTab = "bounties"; // "bounties" | "achievements"

var tradeState = {
    open: false,
    partnerId: null,
    partnerName: "",
    myOffer: { gems: 0, items: [] },
    theirOffer: { gems: 0, items: [] },
    myReady: false,
    theirReady: false,
    incomingFrom: null
};

var chatMessages = [];      // Last 6 messages: { id, senderId, senderName, text, isSystem, isEmote, timestamp }
var speechBubbles = {};     // playerId -> { text, expiresAt, isEmote }
var achievementToasts = []; // Queued toast banners: { id, name, desc, rewardGems, color, startedAt, durationMs }

var QUICK_EMOTES = [
    "GG!",
    "Follow me!",
    "Need heal!",
    "Boss time!",
    "Nice!"
];

var _quickEmoteIndex = 0;
var _chatMsgSeq = 0;
var _pendingOutgoingTradeTo = null;
var _tradeOpenedAt = 0;
var _lastExplorerCheckAt = 0;
var _SOCIAL_STORAGE_KEY = "adventureSocialProgressV1";
var _CHAT_FADE_MS = 10000;
var _BUBBLE_DURATION_MS = 5000;
var _TRADE_RANGE_PX = 160;
var _TRADE_INVITE_TTL_MS = 20000;
var _TOAST_DURATION_MS = 4000;

function isSocialModalBlocking() {
    return Boolean(chatInputOpen || journalOpen || tradeState.open);
}

// ---------------------------------------------------------
// INTERNAL SAFETY & STORAGE HELPERS (HEADLESS NODE VM SAFE)
// ---------------------------------------------------------

function _getRotationMs() {
    return (typeof SHOP_ROTATION_MS === "number" && SHOP_ROTATION_MS > 0) ? SHOP_ROTATION_MS : 300000;
}

function _safeStorageGet(key) {
    try {
        if (typeof localStorage !== "undefined" && localStorage) {
            return localStorage.getItem(key);
        }
    } catch (e) {}
    return null;
}

function _safeStorageSet(key, value) {
    try {
        if (typeof localStorage !== "undefined" && localStorage) {
            localStorage.setItem(key, value);
        }
    } catch (e) {}
}

function _getLocalPlayerDisplayName() {
    var saved = _safeStorageGet("mpName");
    if (saved && saved.trim()) return saved.trim().slice(0, 20);
    return "You";
}

function _safePlayBuySound() {
    try {
        if (typeof GameSFX !== "undefined" && GameSFX && typeof GameSFX.playPurchase === "function") {
            GameSFX.playPurchase();
        }
    } catch (e) {}
}

function _safeAddGems(amount) {
    if (!amount) return;
    if (typeof changeGems === "function") {
        changeGems(amount);
    } else if (typeof gems === "number") {
        gems += amount;
        _safeStorageSet("gems", String(parseInt(gems, 10) || 0));
    }
}

function _safePushPopUp(label, size, lifetime) {
    try {
        if (typeof popUps !== "undefined" && Array.isArray(popUps) && typeof popUp === "function" && typeof canvas !== "undefined" && canvas) {
            popUps.push(new popUp(label, canvas.width / 2, canvas.height / 3, size || 26, lifetime || 150));
        }
    } catch (e) {}
}

function _truncateText(str, maxLen) {
    if (typeof str !== "string") return "";
    if (str.length <= maxLen) return str;
    return str.slice(0, Math.max(0, maxLen - 3)) + "...";
}

function _measureTextWidth(str, fontSize) {
    if (typeof ctx !== "undefined" && ctx && typeof ctx.measureText === "function") {
        ctx.font = (fontSize || 14) + "px Arial";
        return ctx.measureText(str).width;
    }
    return String(str || "").length * ((fontSize || 14) * 0.56);
}

function _isPlayableScene() {
    if (typeof scene !== "string") return true;
    return (
        scene === "adventure" ||
        scene === "Desert Dungeon" ||
        scene === "Snow Dungeon" ||
        scene === "Elf Dungeon" ||
        scene === "Molten Dungeon"
    );
}

function _isOtherUiBlocking() {
    if (typeof inventoryOpen !== "undefined" && inventoryOpen) return true;
    if (typeof skillTreeOpen !== "undefined" && skillTreeOpen) return true;
    if (typeof mapOpen !== "undefined" && mapOpen) return true;
    if (typeof talking !== "undefined" && talking) return true;
    return false;
}

function _closeOtherGameModals() {
    try {
        if (typeof cancelInventoryDrag === "function") cancelInventoryDrag();
    } catch (e) {}
    if (typeof inventoryOpen !== "undefined") inventoryOpen = false;
    if (typeof skillTreeOpen !== "undefined") skillTreeOpen = false;
    if (typeof mapOpen !== "undefined") mapOpen = false;
}

function _clearMovementKeys() {
    if (typeof keys === "undefined" || !Array.isArray(keys)) return;
    var clearCodes = [87, 65, 83, 68, 37, 38, 39, 40, 32, 16, 69, 70, 81, 67, 72];
    for (var i = 0; i < clearCodes.length; i++) {
        keys[clearCodes[i]] = false;
    }
}

function _socialButton(x, y, w, h, col, fn, txt) {
    var mx = typeof mouseX === "number" ? mouseX : -9999;
    var my = typeof mouseY === "number" ? mouseY : -9999;
    var isClicked = typeof clicked !== "undefined" && clicked;
    var hovered = mx >= x && my >= y && mx <= x + w && my <= y + h;

    fill(0, 0, 0);
    rect(x - 3, y - 3, w + 6, h + 6);
    if (hovered) {
        fill(Math.min(255, col[0] + 14), Math.min(255, col[1] + 14), Math.min(255, col[2] + 14));
        if (isClicked) {
            if (typeof clicked !== "undefined") clicked = false;
            if (typeof fn === "function") fn();
        }
    } else {
        fill(col[0], col[1], col[2]);
    }
    rect(x, y, w, h);
    fill(255, 255, 255);
    textAlign("center");
    var fSize = (Array.isArray(txt) && txt[1]) ? txt[1] : 15;
    var label = Array.isArray(txt) ? txt[0] : String(txt || "");
    text(label, x + w / 2, y + h / 2 + fSize / 2 - 3, fSize);
}

function _socialDrawIcon(ix, iy, size, itemId, runeId) {
    if (!itemId) return;
    if (typeof drawItemIcon === "function") {
        drawItemIcon(ix, iy, size, itemId, runeId);
        return;
    }
    fill(0, 0, 0);
    rect(ix + 2, iy + 2, size - 4, size - 4);
    fill(140, 150, 165);
    rect(ix + 5, iy + 5, size - 10, size - 10);
}

function _createSeededRng(seed) {
    var s = (seed >>> 0) || 1;
    return function() {
        s = (s * 1664525 + 1013904223) >>> 0;
        return s / 4294967296;
    };
}

function _pickUniqueSeeded(pool, count, rng) {
    var copy = pool.slice();
    var out = [];
    for (var i = 0; i < count && copy.length > 0; i++) {
        var idx = Math.floor(rng() * copy.length);
        out.push(copy.splice(idx, 1)[0]);
    }
    return out;
}

// ---------------------------------------------------------
// 2. CO-OP CHAT, SPEECH BUBBLES & QUICK EMOTES
// ---------------------------------------------------------

function _sendChatNetwork(textStr, isEmote) {
    if (typeof window === "undefined" || !window.mp) return;
    if (typeof window.mp.sendChat === "function") {
        window.mp.sendChat(textStr, Boolean(isEmote));
        return;
    }
    if (typeof window.mp.getClient === "function") {
        var client = window.mp.getClient();
        if (client && client.connected && typeof client.send_packet === "function") {
            client.send_packet({
                type: "chat_msg",
                text: textStr,
                isEmote: Boolean(isEmote)
            });
        }
    }
}

function pushChatMessage(senderId, senderName, textStr, isSystem, isEmote) {
    if (typeof textStr !== "string") return null;
    var clean = textStr.replace(/[\r\n]+/g, " ").trim().slice(0, 96);
    if (!clean) return null;

    var now = Date.now();
    var entry = {
        id: ++_chatMsgSeq,
        senderId: senderId || null,
        senderName: isSystem ? "" : (senderName || "Player").slice(0, 20),
        text: clean,
        isSystem: Boolean(isSystem),
        isEmote: Boolean(isEmote),
        timestamp: now
    };

    chatMessages.push(entry);
    while (chatMessages.length > 6) {
        chatMessages.shift();
    }

    if (!entry.isSystem && entry.senderId) {
        speechBubbles[entry.senderId] = {
            text: clean,
            expiresAt: now + _BUBBLE_DURATION_MS,
            isEmote: entry.isEmote
        };
    }

    return entry;
}

function sendChatMessage(textStr, isEmote) {
    if (typeof textStr !== "string") return null;
    var clean = textStr.replace(/[\r\n]+/g, " ").trim().slice(0, 72);
    if (!clean) return null;

    var entry = pushChatMessage("self", _getLocalPlayerDisplayName(), clean, false, Boolean(isEmote));
    _sendChatNetwork(clean, Boolean(isEmote));
    return entry;
}

function handleIncomingChatPacket(json) {
    if (!json || typeof json !== "object") return null;
    var sid = json.senderId || json.fromId || json.id || null;
    var sname = json.senderName || json.fromName || json.name || "Player";
    var txt = typeof json.text === "string" ? json.text : "";
    return pushChatMessage(sid, sname, txt, Boolean(json.isSystem), Boolean(json.isEmote));
}

function triggerQuickEmote(emoteText) {
    var chosen = (typeof emoteText === "string" && emoteText.trim())
        ? emoteText.trim().slice(0, 48)
        : QUICK_EMOTES[_quickEmoteIndex % QUICK_EMOTES.length];

    if (!(typeof emoteText === "string" && emoteText.trim())) {
        _quickEmoteIndex = (_quickEmoteIndex + 1) % QUICK_EMOTES.length;
    }

    pushChatMessage("self", _getLocalPlayerDisplayName(), chosen, false, true);
    _sendChatNetwork(chosen, true);
    return chosen;
}

function drawSpeechBubble(worldX, worldY, textStr, alpha) {
    if (typeof ctx === "undefined" || !ctx || typeof canvas === "undefined" || !canvas) return;
    if (!textStr) return;

    var a = (typeof alpha === "number") ? Math.max(0, Math.min(1, alpha)) : 1;
    if (a <= 0.01) return;

    var camX = (typeof cam !== "undefined" && cam) ? cam.x : 0;
    var camY = (typeof cam !== "undefined" && cam) ? cam.y : 0;
    var sx = worldX - camX;
    var sy = worldY - camY - 46;

    if (sx < -240 || sx > canvas.width + 240 || sy < -90 || sy > canvas.height + 90) {
        return;
    }

    var display = _truncateText(String(textStr), 36);
    var fSize = 13;
    var tw = _measureTextWidth(display, fSize);
    var bw = Math.max(46, Math.min(236, Math.ceil(tw) + 20));
    var bh = 26;
    var bx = Math.round(sx - bw / 2);
    var by = Math.round(sy - bh);

    // Outer 3px black geometric border
    fill(0, 0, 0, a);
    rect(bx - 3, by - 3, bw + 6, bh + 6);
    triangle(sx - 7, by + bh + 2, sx + 7, by + bh + 2, sx, by + bh + 10);

    // Clean warm-white bubble body
    fill(252, 250, 244, a);
    rect(bx, by, bw, bh);
    triangle(sx - 4, by + bh - 1, sx + 4, by + bh - 1, sx, by + bh + 6);

    // Crisp dark text
    fill(18, 20, 24, a);
    textAlign("center");
    text(display, sx, by + 17, fSize);
}

function drawWorldSpeechBubbles() {
    if (typeof ctx === "undefined" || !ctx || typeof canvas === "undefined" || !canvas) return;
    var now = Date.now();

    // Clean expired bubbles first
    for (var id in speechBubbles) {
        if (!speechBubbles[id] || now >= speechBubbles[id].expiresAt) {
            delete speechBubbles[id];
        }
    }

    // 1. Local player speech bubble
    var selfBubble = speechBubbles["self"];
    if (selfBubble && typeof player !== "undefined" && player) {
        var remSelf = selfBubble.expiresAt - now;
        var alphaSelf = remSelf < 800 ? Math.max(0, remSelf / 800) : 1;
        drawSpeechBubble(player.x, player.y, selfBubble.text, alphaSelf);
    }

    // 2. Remote players in the current scene
    if (typeof window !== "undefined" && window.mp && typeof window.mp.getRemotePlayers === "function") {
        var curScene = typeof scene === "string" ? scene : "adventure";
        var remotes = window.mp.getRemotePlayers(curScene);
        for (var i = 0; i < remotes.length; i++) {
            var rp = remotes[i];
            if (!rp || !rp.id) continue;
            var rb = speechBubbles[rp.id];
            if (!rb) continue;
            var remR = rb.expiresAt - now;
            var alphaR = remR < 800 ? Math.max(0, remR / 800) : 1;
            drawSpeechBubble(rp.x, rp.y, rb.text, alphaR);
        }
    }
}

// ---------------------------------------------------------
// 3. ROTATING 5-MINUTE BOUNTY CONTRACTS & 12 ACHIEVEMENTS
// ---------------------------------------------------------

var BOUNTY_POOL = [
    {
        id: "hunt_wolves",
        title: "Wolf Pack Hunt",
        desc: "Slay 5 Wolves or Alpha Wolves",
        eventType: "kill",
        matchTypes: ["Wolf", "Alpha Wolf"],
        target: 5,
        rewardGems: 320,
        rewardExp: 220,
        badge: "Plains",
        badgeCol: [148, 134, 118]
    },
    {
        id: "hunt_goblin_archers",
        title: "Silence the Archers",
        desc: "Defeat 5 Goblin Archers",
        eventType: "kill",
        matchTypes: ["Goblin Archer"],
        target: 5,
        rewardGems: 480,
        rewardExp: 320,
        badge: "Desert",
        badgeCol: [212, 146, 62]
    },
    {
        id: "hunt_raiders",
        title: "Raider Bounty",
        desc: "Eliminate 4 Desert Raiders",
        eventType: "kill",
        matchTypes: ["Raider"],
        target: 4,
        rewardGems: 620,
        rewardExp: 420,
        badge: "Desert",
        badgeCol: [214, 96, 56]
    },
    {
        id: "hunt_frost_wolves",
        title: "Frostfang Culling",
        desc: "Slay 4 Frost Wolves",
        eventType: "kill",
        matchTypes: ["Frost Wolf"],
        target: 4,
        rewardGems: 900,
        rewardExp: 640,
        badge: "Snow",
        badgeCol: [96, 186, 238]
    },
    {
        id: "mine_ores",
        title: "Prospector's Quota",
        desc: "Mine 8 Ores or Stone",
        eventType: "gather",
        matchTypes: ["Stone", "Copper Ore", "Coal", "Iron Ore", "Frostium Ore", "Mythril Ore", "Magma Ore"],
        target: 8,
        rewardGems: 380,
        rewardExp: 260,
        badge: "Mining",
        badgeCol: [108, 178, 214]
    },
    {
        id: "chop_trees",
        title: "Timber Contract",
        desc: "Chop 8 Wood from Trees",
        eventType: "gather",
        matchTypes: ["Wood"],
        target: 8,
        rewardGems: 300,
        rewardExp: 200,
        badge: "Woodcut",
        badgeCol: [134, 88, 44]
    },
    {
        id: "clear_dungeon",
        title: "Dungeon Conqueror",
        desc: "Clear any Dungeon",
        eventType: "dungeon_clear",
        matchTypes: null,
        target: 1,
        rewardGems: 1400,
        rewardExp: 950,
        badge: "Dungeon",
        badgeCol: [152, 86, 218]
    },
    {
        id: "hunt_slimes",
        title: "Slime Cleanup",
        desc: "Defeat 6 Slimes",
        eventType: "kill",
        matchTypes: ["Slime Lv. 1", "Slime Lv. 2", "Slime Lv. 3", "Slime Lv. 4", "Slime Lv. 5", "KingSlime Lv. 1"],
        target: 6,
        rewardGems: 280,
        rewardExp: 190,
        badge: "Plains",
        badgeCol: [62, 188, 86]
    },
    {
        id: "hunt_goblins",
        title: "Goblin Outpost Raid",
        desc: "Defeat 6 Goblins or Shamans",
        eventType: "kill",
        matchTypes: ["Goblin", "Goblin Shaman", "Dungeon Goblin"],
        target: 6,
        rewardGems: 520,
        rewardExp: 360,
        badge: "Camps",
        badgeCol: [110, 178, 68]
    }
];

var ACHIEVEMENT_DEFS = [
    { id: "first_blood",       name: "First Blood",       desc: "Defeat your first enemy",          statKey: "killsTotal",      target: 1,  rewardGems: 100,  color: [220, 68, 62] },
    { id: "wolf_hunter",       name: "Wolf Hunter",       desc: "Slay 10 Wolves of any kind",       statKey: "wolvesKilled",    target: 10, rewardGems: 350,  color: [168, 154, 138] },
    { id: "camp_raider",       name: "Camp Raider",       desc: "Defeat 15 Goblin & Raider foes",   statKey: "campFoesKilled",  target: 15, rewardGems: 500,  color: [228, 148, 62] },
    { id: "dungeon_delver",    name: "Dungeon Delver",    desc: "Clear your first Dungeon",         statKey: "dungeonsCleared", target: 1,  rewardGems: 750,  color: [98, 168, 245] },
    { id: "boss_slayer",       name: "Boss Slayer",       desc: "Defeat any Boss enemy",            statKey: "bossesKilled",    target: 1,  rewardGems: 1200, color: [238, 188, 46] },
    { id: "lumberjack",        name: "Lumberjack",        desc: "Chop 25 Wood from trees",          statKey: "woodGathered",    target: 25, rewardGems: 250,  color: [138, 92, 46] },
    { id: "master_miner",      name: "Master Miner",      desc: "Mine 25 Ores or Stone",            statKey: "oresGathered",    target: 25, rewardGems: 350,  color: [120, 198, 242] },
    { id: "blacksmith_patron", name: "Blacksmith Patron", desc: "Forge gear with Bliskana",         statKey: "itemsForged",     target: 1,  rewardGems: 400,  color: [236, 118, 42] },
    { id: "rune_weaver",       name: "Rune Weaver",       desc: "Imbue a Rune onto equipment",      statKey: "runesImbued",     target: 1,  rewardGems: 500,  color: [168, 96, 238] },
    { id: "alchemist",         name: "Alchemist",         desc: "Use or brew 3 Potions",            statKey: "potionsUsed",     target: 3,  rewardGems: 300,  color: [68, 214, 126] },
    { id: "explorer",          name: "Explorer",          desc: "Discover 4 World Landmarks",       statKey: "poisVisited",     target: 4,  rewardGems: 600,  color: [72, 216, 188] },
    { id: "coop_trader",       name: "Co-op Trader",      desc: "Complete a player-to-player trade",statKey: "tradesCompleted", target: 1,  rewardGems: 450,  color: [245, 210, 72] }
];

var _socialProgress = {
    stats: {},
    visitedPois: {},
    unlockedAchievements: {},
    bountyCounts: {},
    claimedBounties: {}
};

function _loadSocialProgress() {
    var raw = _safeStorageGet(_SOCIAL_STORAGE_KEY);
    if (!raw) return;
    try {
        var parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== "object") return;
        if (parsed.stats && typeof parsed.stats === "object") _socialProgress.stats = parsed.stats;
        if (parsed.visitedPois && typeof parsed.visitedPois === "object") _socialProgress.visitedPois = parsed.visitedPois;
        if (parsed.unlockedAchievements && typeof parsed.unlockedAchievements === "object") _socialProgress.unlockedAchievements = parsed.unlockedAchievements;
        if (parsed.bountyCounts && typeof parsed.bountyCounts === "object") _socialProgress.bountyCounts = parsed.bountyCounts;
        if (parsed.claimedBounties && typeof parsed.claimedBounties === "object") _socialProgress.claimedBounties = parsed.claimedBounties;
    } catch (e) {}
}

function _saveSocialProgress() {
    // Keep bounty history compact (retain current and previous cycle only)
    var curCycle = Math.floor(Date.now() / _getRotationMs());
    for (var ck in _socialProgress.bountyCounts) {
        var cNum = parseInt(ck.split("_")[0], 10);
        if (!isNaN(cNum) && cNum < curCycle - 1) delete _socialProgress.bountyCounts[ck];
    }
    for (var rk in _socialProgress.claimedBounties) {
        var rNum = parseInt(rk.split("_")[0], 10);
        if (!isNaN(rNum) && rNum < curCycle - 1) delete _socialProgress.claimedBounties[rk];
    }
    try {
        _safeStorageSet(_SOCIAL_STORAGE_KEY, JSON.stringify(_socialProgress));
    } catch (e) {}
}

_loadSocialProgress();

function getBountyRotationCountdownText(nowMs) {
    var rotMs = _getRotationMs();
    var t = nowMs || Date.now();
    var remMs = rotMs - (t % rotMs);
    var remSec = Math.max(0, Math.ceil(remMs / 1000));
    var mins = Math.floor(remSec / 60);
    var secs = remSec % 60;
    return "Rotates in " + mins + ":" + (secs < 10 ? "0" : "") + secs;
}

function getRotatingBounties(nowMs) {
    var rotMs = _getRotationMs();
    var t = nowMs || Date.now();
    var cycle = Math.floor(t / rotMs);
    var rng = _createSeededRng(cycle * 2862933555 + 911);
    var picked = _pickUniqueSeeded(BOUNTY_POOL, 3, rng);

    var out = [];
    for (var i = 0; i < picked.length; i++) {
        var def = picked[i];
        var key = cycle + "_" + def.id;
        var prog = Math.min(def.target, _socialProgress.bountyCounts[key] || 0);
        var claimed = Boolean(_socialProgress.claimedBounties[key]);
        out.push({
            key: key,
            cycle: cycle,
            id: def.id,
            title: def.title,
            desc: def.desc,
            eventType: def.eventType,
            matchTypes: def.matchTypes,
            target: def.target,
            progress: prog,
            rewardGems: def.rewardGems,
            rewardExp: def.rewardExp,
            badge: def.badge,
            badgeCol: def.badgeCol,
            completed: prog >= def.target,
            claimed: claimed
        });
    }
    return out;
}

function hasClaimableBounty(nowMs) {
    var list = getRotatingBounties(nowMs);
    for (var i = 0; i < list.length; i++) {
        if (list[i].completed && !list[i].claimed) return true;
    }
    return false;
}

function claimBountyReward(bountyKey, nowMs) {
    var list = getRotatingBounties(nowMs);
    var target = null;
    for (var i = 0; i < list.length; i++) {
        if (list[i].key === bountyKey) {
            target = list[i];
            break;
        }
    }
    if (!target) return { ok: false, reason: "Contract expired" };
    if (target.claimed) return { ok: false, reason: "Already claimed" };
    if (!target.completed) return { ok: false, reason: "Not completed yet" };

    _socialProgress.claimedBounties[target.key] = true;
    _saveSocialProgress();

    _safeAddGems(target.rewardGems);
    if (typeof player !== "undefined" && player && typeof player.exp === "number") {
        player.exp += target.rewardExp;
    }
    _safePlayBuySound();
    _safePushPopUp("Bounty Claimed! +" + target.rewardGems + " Gems", 26, 170);
    pushChatMessage(null, "", "Bounty claimed: " + target.title + " (+" + target.rewardGems + " Gems, +" + target.rewardExp + " EXP)", true, false);
    return { ok: true, gems: target.rewardGems, exp: target.rewardExp };
}

function getAchievementProgress(achId) {
    for (var i = 0; i < ACHIEVEMENT_DEFS.length; i++) {
        var def = ACHIEVEMENT_DEFS[i];
        if (def.id === achId) {
            var cur = Math.min(def.target, _socialProgress.stats[def.statKey] || 0);
            var unlocked = Boolean(_socialProgress.unlockedAchievements[def.id]);
            return {
                id: def.id,
                current: unlocked ? def.target : cur,
                target: def.target,
                unlocked: unlocked,
                unlockedAt: _socialProgress.unlockedAchievements[def.id] || null
            };
        }
    }
    return { id: achId, current: 0, target: 1, unlocked: false, unlockedAt: null };
}

function getUnlockedAchievementCount() {
    var count = 0;
    for (var i = 0; i < ACHIEVEMENT_DEFS.length; i++) {
        if (_socialProgress.unlockedAchievements[ACHIEVEMENT_DEFS[i].id]) count += 1;
    }
    return count;
}

function _isBossNpcType(npcType) {
    if (typeof npcType !== "string") return false;
    return (
        npcType.indexOf("Boss") !== -1 ||
        npcType.indexOf("KingSlime") !== -1 ||
        npcType.indexOf("Rock Giant") !== -1
    );
}

function _isWolfNpcType(npcType) {
    return npcType === "Wolf" || npcType === "Alpha Wolf" || npcType === "Frost Wolf";
}

function _isCampFoeNpcType(npcType) {
    return (
        npcType === "Goblin" ||
        npcType === "Goblin Archer" ||
        npcType === "Goblin Shaman" ||
        npcType === "Raider" ||
        npcType === "Orc"
    );
}

function recordGameEvent(eventType, detail, amount) {
    if (typeof eventType !== "string" || !eventType) return [];
    var detailStr = "";
    var qty = (typeof amount === "number" && amount > 0) ? Math.floor(amount) : 1;
    if (detail && typeof detail === "object") {
        detailStr = String(detail.id || detail.type || detail.name || "");
        if (typeof detail.qty === "number" && detail.qty > 0) qty = Math.floor(detail.qty);
    } else if (detail !== undefined && detail !== null) {
        detailStr = String(detail);
    }

    var stats = _socialProgress.stats;

    // 1. Update Milestone Achievement stats
    if (eventType === "kill") {
        stats.killsTotal = (stats.killsTotal || 0) + qty;
        if (_isWolfNpcType(detailStr)) stats.wolvesKilled = (stats.wolvesKilled || 0) + qty;
        if (_isCampFoeNpcType(detailStr)) stats.campFoesKilled = (stats.campFoesKilled || 0) + qty;
        if (_isBossNpcType(detailStr)) stats.bossesKilled = (stats.bossesKilled || 0) + qty;
    } else if (eventType === "gather") {
        if (detailStr === "Wood") {
            stats.woodGathered = (stats.woodGathered || 0) + qty;
        } else {
            stats.oresGathered = (stats.oresGathered || 0) + qty;
        }
    } else if (eventType === "forge") {
        stats.itemsForged = (stats.itemsForged || 0) + qty;
    } else if (eventType === "imbue") {
        stats.runesImbued = (stats.runesImbued || 0) + qty;
    } else if (eventType === "potion" || eventType === "use_potion" || eventType === "buy_potion" || eventType === "consume") {
        stats.potionsUsed = (stats.potionsUsed || 0) + qty;
    } else if (eventType === "dungeon_clear") {
        stats.dungeonsCleared = (stats.dungeonsCleared || 0) + qty;
    } else if (eventType === "trade") {
        stats.tradesCompleted = (stats.tradesCompleted || 0) + qty;
    } else if (eventType === "explore" || eventType === "poi") {
        if (detailStr) {
            if (!_socialProgress.visitedPois[detailStr]) {
                _socialProgress.visitedPois[detailStr] = true;
                stats.poisVisited = Object.keys(_socialProgress.visitedPois).length;
            }
        } else {
            stats.poisVisited = (stats.poisVisited || 0) + qty;
        }
    }

    // 2. Update active 5-minute Rotating Bounties
    var activeBounties = getRotatingBounties();
    for (var b = 0; b < activeBounties.length; b++) {
        var bnt = activeBounties[b];
        if (bnt.claimed || bnt.completed) continue;
        if (bnt.eventType !== eventType) continue;
        var matched = !bnt.matchTypes || bnt.matchTypes.indexOf(detailStr) !== -1;
        if (!matched) continue;

        var prev = _socialProgress.bountyCounts[bnt.key] || 0;
        var next = Math.min(bnt.target, prev + qty);
        _socialProgress.bountyCounts[bnt.key] = next;
        if (prev < bnt.target && next >= bnt.target) {
            pushChatMessage(null, "", "Bounty ready: " + bnt.title + "! Press [J] to claim.", true, false);
        }
    }

    // 3. Check all 12 Milestone Achievements
    var newlyUnlocked = [];
    for (var i = 0; i < ACHIEVEMENT_DEFS.length; i++) {
        var ach = ACHIEVEMENT_DEFS[i];
        if (_socialProgress.unlockedAchievements[ach.id]) continue;
        if ((stats[ach.statKey] || 0) >= ach.target) {
            _socialProgress.unlockedAchievements[ach.id] = Date.now();
            _safeAddGems(ach.rewardGems);
            _safePlayBuySound();
            achievementToasts.push({
                id: ach.id,
                name: ach.name,
                desc: ach.desc,
                rewardGems: ach.rewardGems,
                color: ach.color,
                startedAt: 0,
                durationMs: _TOAST_DURATION_MS
            });
            pushChatMessage(null, "", "Achievement Unlocked: " + ach.name + " (+" + ach.rewardGems + " Gems)", true, false);
            newlyUnlocked.push(ach);
        }
    }

    _saveSocialProgress();
    return newlyUnlocked;
}

function updateExplorerProgress() {
    if (typeof scene === "string" && scene !== "adventure") return;
    if (typeof player === "undefined" || !player) return;
    if (typeof WORLD_POIS === "undefined" || !Array.isArray(WORLD_POIS)) return;

    var now = Date.now();
    if (now - _lastExplorerCheckAt < 500) return;
    _lastExplorerCheckAt = now;

    for (var i = 0; i < WORLD_POIS.length; i++) {
        var poi = WORLD_POIS[i];
        if (!poi || !poi.id || _socialProgress.visitedPois[poi.id]) continue;
        var dx = player.x - poi.x;
        var dy = player.y - poi.y;
        var rad = (poi.radius || 320) + 80;
        if (dx * dx + dy * dy <= rad * rad) {
            recordGameEvent("explore", poi.id);
        }
    }
}

function drawAchievementToasts() {
    if (typeof ctx === "undefined" || !ctx || typeof canvas === "undefined" || !canvas) return;
    if (!achievementToasts || achievementToasts.length === 0) return;

    var now = Date.now();
    var toast = achievementToasts[0];
    if (!toast.startedAt) toast.startedAt = now;

    var elapsed = now - toast.startedAt;
    var dur = toast.durationMs || _TOAST_DURATION_MS;
    if (elapsed >= dur) {
        achievementToasts.shift();
        return;
    }

    // Crisp slide-in (280ms) and slide-out (350ms) at top-center
    var slideIn = Math.min(1, elapsed / 280);
    var slideOut = elapsed > dur - 350 ? Math.max(0, (dur - elapsed) / 350) : 1;
    var ease = 1 - Math.pow(1 - Math.min(slideIn, slideOut), 3);

    var tw = Math.min(376, canvas.width - 28);
    var th = 60;
    var tx = Math.round((canvas.width - tw) / 2);
    var ty = Math.round(-th - 10 + ease * (th + 24));
    var col = toast.color || [238, 188, 46];

    // 3px black geometric border
    fill(0, 0, 0);
    rect(tx - 3, ty - 3, tw + 6, th + 6);
    fill(28, 32, 42);
    rect(tx, ty, tw, th);

    // Vibrant color accent bar + geometric badge
    fill(col[0], col[1], col[2]);
    rect(tx, ty, 8, th);

    fill(0, 0, 0);
    rect(tx + 17, ty + 13, 34, 34);
    fill(col[0], col[1], col[2]);
    rect(tx + 20, ty + 16, 28, 28);
    fill(255, 244, 170);
    ellipse(tx + 34, ty + 30, 8, 8, 0);

    // Text
    textAlign("left");
    fill(245, 212, 92);
    text("ACHIEVEMENT UNLOCKED", tx + 62, ty + 23, 11);
    fill(255, 255, 255);
    text(_truncateText(toast.name, 22), tx + 62, ty + 45, 17);

    // Gem reward pill on right
    var rewTxt = "+" + toast.rewardGems + " Gems";
    textAlign("right");
    fill(248, 222, 102);
    text(rewTxt, tx + tw - 14, ty + 37, 15);
}

// ---------------------------------------------------------
// 4. PLAYER-TO-PLAYER TRADE SYSTEM & OVERLAY
// ---------------------------------------------------------

function _sendTradePacket(payload) {
    if (!payload || typeof window === "undefined" || !window.mp) return;
    if (typeof window.mp.sendTrade === "function") {
        window.mp.sendTrade(payload);
        return;
    }
    if (typeof window.mp.getClient === "function") {
        var client = window.mp.getClient();
        if (client && client.connected && typeof client.send_packet === "function") {
            client.send_packet(payload);
        }
    }
}

function _sanitizeOfferForNet(offer) {
    var outGems = Math.max(0, Math.floor((offer && offer.gems) || 0));
    var outItems = [];
    var src = (offer && Array.isArray(offer.items)) ? offer.items : [];
    for (var i = 0; i < src.length && outItems.length < 6; i++) {
        var it = src[i];
        if (!it || typeof it.id !== "string" || !it.id) continue;
        var q = Math.max(1, Math.floor(it.qty || 1));
        var cleanItem = { id: it.id, qty: q };
        if (it.rune && typeof it.rune === "string") cleanItem.rune = it.rune;
        outItems.push(cleanItem);
    }
    return { gems: outGems, items: outItems };
}

function _offerSignature(offer) {
    var clean = _sanitizeOfferForNet(offer);
    return JSON.stringify(clean);
}

function _resetTradeState() {
    tradeState.open = false;
    tradeState.partnerId = null;
    tradeState.partnerName = "";
    tradeState.myOffer = { gems: 0, items: [] };
    tradeState.theirOffer = { gems: 0, items: [] };
    tradeState.myReady = false;
    tradeState.theirReady = false;
    tradeState.incomingFrom = null;
    _pendingOutgoingTradeTo = null;
    _tradeOpenedAt = 0;
}

function _openTradeSession(partnerId, partnerName) {
    _closeOtherGameModals();
    journalOpen = false;
    chatInputOpen = false;
    chatInputText = "";
    _clearMovementKeys();

    tradeState.open = true;
    tradeState.partnerId = partnerId;
    tradeState.partnerName = (partnerName || "Player").slice(0, 20);
    tradeState.myOffer = { gems: 0, items: [] };
    tradeState.theirOffer = { gems: 0, items: [] };
    tradeState.myReady = false;
    tradeState.theirReady = false;
    tradeState.incomingFrom = null;
    _pendingOutgoingTradeTo = null;
    _tradeOpenedAt = Date.now();
}

function findNearestTradePartner(maxDist) {
    var limit = typeof maxDist === "number" ? maxDist : _TRADE_RANGE_PX;
    if (typeof player === "undefined" || !player) return null;
    if (typeof scene === "string" && scene !== "adventure") return null;
    if (typeof window === "undefined" || !window.mp || typeof window.mp.getRemotePlayers !== "function") return null;

    var remotes = window.mp.getRemotePlayers("adventure");
    var best = null;
    var bestD = limit;
    for (var i = 0; i < remotes.length; i++) {
        var rp = remotes[i];
        if (!rp || !rp.id) continue;
        var dx = rp.x - player.x;
        var dy = rp.y - player.y;
        var d = Math.sqrt(dx * dx + dy * dy);
        if (d <= bestD) {
            bestD = d;
            best = { id: rp.id, name: rp.name || "Player", dist: d, player: rp };
        }
    }
    return best;
}

function requestTradeWith(partner) {
    if (!partner || !partner.id || tradeState.open) return false;
    _pendingOutgoingTradeTo = {
        id: partner.id,
        name: partner.name || "Player",
        sentAt: Date.now()
    };
    _sendTradePacket({
        type: "trade_invite",
        targetId: partner.id,
        fromName: _getLocalPlayerDisplayName()
    });
    pushChatMessage(null, "", "Trade request sent to " + (partner.name || "Player") + ".", true, false);
    return true;
}

function acceptIncomingTrade() {
    if (!tradeState.incomingFrom || !tradeState.incomingFrom.id || tradeState.open) return false;
    var pid = tradeState.incomingFrom.id;
    var pname = tradeState.incomingFrom.name || "Player";
    _openTradeSession(pid, pname);
    _sendTradePacket({
        type: "trade_open",
        targetId: pid,
        fromName: _getLocalPlayerDisplayName()
    });
    return true;
}

function cancelTrade(notifyPartner, reason) {
    var pid = tradeState.partnerId;
    var wasOpen = tradeState.open;
    _resetTradeState();
    if (notifyPartner && pid) {
        _sendTradePacket({
            type: "trade_cancel",
            targetId: pid,
            reason: reason || "Cancelled"
        });
    }
    if (wasOpen) {
        pushChatMessage(null, "", "Trade cancelled" + (reason ? " (" + reason + ")." : "."), true, false);
    }
}

function _broadcastTradeUpdate() {
    if (!tradeState.open || !tradeState.partnerId) return;
    _sendTradePacket({
        type: "trade_update",
        targetId: tradeState.partnerId,
        offer: _sanitizeOfferForNet(tradeState.myOffer),
        ready: Boolean(tradeState.myReady)
    });
}

function _getPlayerTradeableSlots(p) {
    var list = [];
    if (!p) return list;
    var groups = [
        { name: "inv", arr: p.invSlots },
        { name: "hotbar", arr: p.hotbarSlots }
    ];
    for (var g = 0; g < groups.length; g++) {
        var arr = groups[g].arr;
        if (!Array.isArray(arr)) continue;
        for (var i = 0; i < arr.length; i++) {
            var it = arr[i];
            if (!it || !it.id) continue;
            var stackable = typeof isStackableItem === "function" ? isStackableItem(it.id) : false;
            list.push({
                group: groups[g].name,
                index: i,
                id: it.id,
                qty: it.qty || 1,
                rune: it.rune || null,
                stackable: stackable
            });
        }
    }
    return list;
}

function _findOfferedEntryIndex(group, index) {
    var items = tradeState.myOffer.items;
    for (var i = 0; i < items.length; i++) {
        if (items[i].sourceGroup === group && items[i].sourceIndex === index) return i;
    }
    return -1;
}

function _toggleOfferBagSlot(slotInfo) {
    if (!tradeState.open || !slotInfo) return;
    var items = tradeState.myOffer.items;
    var existingIdx = _findOfferedEntryIndex(slotInfo.group, slotInfo.index);

    if (existingIdx !== -1) {
        var entry = items[existingIdx];
        if (slotInfo.stackable) {
            if (entry.qty < slotInfo.qty) {
                entry.qty += 1;
            } else {
                items.splice(existingIdx, 1);
            }
        } else {
            items.splice(existingIdx, 1);
        }
    } else {
        if (items.length >= 6) {
            _safePushPopUp("Max 6 items per trade", 22, 110);
            return;
        }
        items.push({
            id: slotInfo.id,
            qty: 1,
            rune: slotInfo.rune || null,
            sourceGroup: slotInfo.group,
            sourceIndex: slotInfo.index
        });
    }

    tradeState.myReady = false;
    tradeState.theirReady = false;
    _broadcastTradeUpdate();
}

function _removeOfferedItemAt(offerIdx) {
    if (!tradeState.open) return;
    var items = tradeState.myOffer.items;
    if (offerIdx < 0 || offerIdx >= items.length) return;
    if (items[offerIdx].qty > 1) {
        items[offerIdx].qty -= 1;
    } else {
        items.splice(offerIdx, 1);
    }
    tradeState.myReady = false;
    tradeState.theirReady = false;
    _broadcastTradeUpdate();
}

function _adjustTradeGems(delta) {
    if (!tradeState.open) return;
    var ownedGems = (typeof gems === "number" && isFinite(gems)) ? Math.max(0, Math.floor(gems)) : 0;
    var next = Math.max(0, Math.min(ownedGems, (tradeState.myOffer.gems || 0) + delta));
    if (next === tradeState.myOffer.gems) return;
    tradeState.myOffer.gems = next;
    tradeState.myReady = false;
    tradeState.theirReady = false;
    _broadcastTradeUpdate();
}

function _validateLocalTradeOffer(p) {
    var ownedGems = (typeof gems === "number" && isFinite(gems)) ? Math.max(0, Math.floor(gems)) : 0;
    if ((tradeState.myOffer.gems || 0) > ownedGems) {
        return { ok: false, reason: "Not enough Gems" };
    }
    if (!p) return { ok: true };

    var neededById = {};
    var items = tradeState.myOffer.items;
    for (var i = 0; i < items.length; i++) {
        var it = items[i];
        neededById[it.id] = (neededById[it.id] || 0) + (it.qty || 1);
    }
    for (var itemId in neededById) {
        var have = typeof getInventoryItemCount === "function" ? getInventoryItemCount(p, itemId) : neededById[itemId];
        if (have < neededById[itemId]) {
            return { ok: false, reason: "Missing " + itemId };
        }
    }

    // Check incoming non-stackable slots fit
    var emptySlots = 0;
    var groups = [p.invSlots, p.hotbarSlots];
    for (var g = 0; g < groups.length; g++) {
        if (!Array.isArray(groups[g])) continue;
        for (var s = 0; s < groups[g].length; s++) {
            if (!groups[g][s]) emptySlots += 1;
        }
    }
    // Count slots that will be freed by outgoing non-stackables
    for (var j = 0; j < items.length; j++) {
        var stOut = typeof isStackableItem === "function" ? isStackableItem(items[j].id) : false;
        if (!stOut) emptySlots += 1;
    }
    var incomingNeeded = 0;
    var theirItems = (tradeState.theirOffer && Array.isArray(tradeState.theirOffer.items)) ? tradeState.theirOffer.items : [];
    for (var k = 0; k < theirItems.length; k++) {
        var stIn = typeof isStackableItem === "function" ? isStackableItem(theirItems[k].id) : false;
        if (!stIn) incomingNeeded += 1;
    }
    if (incomingNeeded > emptySlots) {
        return { ok: false, reason: "Not enough bag space" };
    }
    return { ok: true };
}

function _deductOfferedItemFromPlayer(p, offerEntry) {
    if (!p || !offerEntry) return;
    var rem = offerEntry.qty || 1;

    // 1. Prefer exact source slot (preserves enchanted rune fidelity)
    var srcArr = offerEntry.sourceGroup === "hotbar" ? p.hotbarSlots : p.invSlots;
    if (Array.isArray(srcArr) && typeof offerEntry.sourceIndex === "number") {
        var slotObj = srcArr[offerEntry.sourceIndex];
        if (slotObj && slotObj.id === offerEntry.id && (!offerEntry.rune || slotObj.rune === offerEntry.rune)) {
            var take = Math.min(slotObj.qty || 1, rem);
            slotObj.qty = (slotObj.qty || 1) - take;
            rem -= take;
            if (slotObj.qty <= 0) srcArr[offerEntry.sourceIndex] = null;
        }
    }

    // 2. Fallback across invSlots then hotbarSlots
    var order = [p.invSlots, p.hotbarSlots];
    for (var g = 0; g < order.length && rem > 0; g++) {
        var arr = order[g];
        if (!Array.isArray(arr)) continue;
        for (var i = 0; i < arr.length && rem > 0; i++) {
            var obj = arr[i];
            if (obj && obj.id === offerEntry.id && (!offerEntry.rune || obj.rune === offerEntry.rune)) {
                var take2 = Math.min(obj.qty || 1, rem);
                obj.qty = (obj.qty || 1) - take2;
                rem -= take2;
                if (obj.qty <= 0) arr[i] = null;
            }
        }
    }
}

function _finalizeTradeExchange() {
    if (!tradeState.open) return false;
    var p = (typeof player !== "undefined" && player) ? player : null;
    var check = _validateLocalTradeOffer(p);
    if (!check.ok) {
        cancelTrade(true, check.reason);
        return false;
    }

    var partnerName = tradeState.partnerName || "Player";
    var myGems = Math.max(0, Math.floor(tradeState.myOffer.gems || 0));
    var theirGems = Math.max(0, Math.floor(tradeState.theirOffer.gems || 0));
    var myItems = (tradeState.myOffer.items || []).slice();
    var theirItems = (tradeState.theirOffer.items || []).slice();

    // 1. Exchange Gems
    var gemDelta = theirGems - myGems;
    if (gemDelta !== 0) {
        _safeAddGems(gemDelta);
    }

    // 2. Deduct outgoing items
    if (p) {
        for (var i = 0; i < myItems.length; i++) {
            _deductOfferedItemFromPlayer(p, myItems[i]);
        }
        // 3. Add incoming items
        for (var j = 0; j < theirItems.length; j++) {
            var inc = theirItems[j];
            if (!inc || !inc.id) continue;
            if (typeof addItemToPlayerInventory === "function") {
                addItemToPlayerInventory(p, inc.id, inc.qty || 1, false, inc.rune || null);
            }
        }
        if (typeof syncPlayerDerivedStats === "function") syncPlayerDerivedStats(p);
        if (typeof savePlayerInventoryState === "function") savePlayerInventoryState(p);
    }

    _resetTradeState();
    _safePlayBuySound();
    _safePushPopUp("Trade Complete!", 28, 160);
    pushChatMessage(null, "", "Trade completed with " + partnerName + "!", true, false);
    recordGameEvent("trade", partnerName);
    return true;
}

function _toggleTradeLock() {
    if (!tradeState.open) return;
    var p = (typeof player !== "undefined" && player) ? player : null;
    if (!tradeState.myReady) {
        var check = _validateLocalTradeOffer(p);
        if (!check.ok) {
            _safePushPopUp(check.reason, 24, 130);
            return;
        }
    }

    tradeState.myReady = !tradeState.myReady;
    _broadcastTradeUpdate();

    if (tradeState.myReady && tradeState.theirReady) {
        _sendTradePacket({
            type: "trade_complete",
            targetId: tradeState.partnerId,
            offer: _sanitizeOfferForNet(tradeState.myOffer)
        });
        _finalizeTradeExchange();
    }
}

function handleIncomingTradePacket(json) {
    if (!json || typeof json !== "object") return false;
    var pktType = json.type || json.action || "";
    var fromId = json.fromId || json.partnerId || json.senderId || null;
    var fromName = json.fromName || json.partnerName || json.senderName || "Player";

    if (pktType === "trade_invite") {
        if (!fromId) return false;
        if (tradeState.open) {
            _sendTradePacket({ type: "trade_cancel", targetId: fromId, reason: "Already trading" });
            return true;
        }
        // Mutual invite opens session right away
        if (_pendingOutgoingTradeTo && _pendingOutgoingTradeTo.id === fromId && (Date.now() - _pendingOutgoingTradeTo.sentAt) < _TRADE_INVITE_TTL_MS) {
            _openTradeSession(fromId, fromName);
            _sendTradePacket({ type: "trade_open", targetId: fromId, fromName: _getLocalPlayerDisplayName() });
            return true;
        }
        tradeState.incomingFrom = {
            id: fromId,
            name: fromName.slice(0, 20),
            expiresAt: Date.now() + _TRADE_INVITE_TTL_MS
        };
        pushChatMessage(null, "", fromName + " wants to trade! Press [T] to accept.", true, false);
        return true;
    }

    if (pktType === "trade_open") {
        if (!fromId) return false;
        _openTradeSession(fromId, fromName);
        pushChatMessage(null, "", "Trading with " + tradeState.partnerName + ".", true, false);
        return true;
    }

    if (pktType === "trade_update") {
        if (!tradeState.open) return false;
        if (fromId && tradeState.partnerId && fromId !== tradeState.partnerId) return false;

        var incomingOffer = _sanitizeOfferForNet(json.offer || json.theirOffer || {});
        var prevSig = _offerSignature(tradeState.theirOffer);
        var nextSig = _offerSignature(incomingOffer);
        if (prevSig !== nextSig) {
            // Reset our lock whenever partner modifies their offer
            tradeState.myReady = false;
        }
        tradeState.theirOffer = incomingOffer;
        tradeState.theirReady = Boolean(json.ready);
        return true;
    }

    if (pktType === "trade_complete") {
        if (!tradeState.open) return false;
        if (fromId && tradeState.partnerId && fromId !== tradeState.partnerId) return false;
        if (json.theirOffer || json.partnerOffer || json.offer) {
            tradeState.theirOffer = _sanitizeOfferForNet(json.theirOffer || json.partnerOffer || json.offer);
        }
        return _finalizeTradeExchange();
    }

    if (pktType === "trade_cancel") {
        if (tradeState.incomingFrom && (!fromId || tradeState.incomingFrom.id === fromId)) {
            tradeState.incomingFrom = null;
        }
        if (tradeState.open && (!fromId || tradeState.partnerId === fromId)) {
            cancelTrade(false, json.reason || "Partner cancelled");
        }
        return true;
    }

    return false;
}

// ---------------------------------------------------------
// 5. KEYBOARD INPUT HANDLER (CONSUMES EVENTS CLEANLY)
// ---------------------------------------------------------

function handleSocialKeyDown(e) {
    if (!e) return false;
    var keyCode = e.keyCode || e.which || 0;
    var key = typeof e.key === "string" ? e.key : "";

    function prevent() {
        if (typeof e.preventDefault === "function") e.preventDefault();
    }

    // 1. Typing inside open Chat Input Bar
    if (chatInputOpen) {
        if (keyCode === 27 || key === "Escape") {
            chatInputOpen = false;
            chatInputText = "";
            prevent();
            return true;
        }
        if (keyCode === 13 || key === "Enter") {
            if (chatInputText.trim().length > 0) {
                sendChatMessage(chatInputText, false);
            }
            chatInputOpen = false;
            chatInputText = "";
            prevent();
            return true;
        }
        if (keyCode === 8 || key === "Backspace") {
            chatInputText = chatInputText.slice(0, -1);
            prevent();
            return true;
        }
        if (key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
            if (chatInputText.length < 72) {
                chatInputText += key;
            }
            prevent();
            return true;
        }
        // Allow browser function keys / Ctrl shortcuts, consume everything else so movement never triggers
        if (!e.ctrlKey && !e.metaKey && !(keyCode >= 112 && keyCode <= 123)) {
            prevent();
        }
        return true;
    }

    // 2. Escape closes Trade or Journal cleanly
    if (keyCode === 27 || key === "Escape") {
        if (tradeState.open) {
            cancelTrade(true, "Cancelled");
            prevent();
            return true;
        }
        if (journalOpen) {
            journalOpen = false;
            prevent();
            return true;
        }
        return false;
    }

    // While Trade modal is open, block gameplay hotkeys cleanly
    if (tradeState.open) {
        if (keyCode === 74 || keyCode === 71 || keyCode === 84 || keyCode === 13) {
            prevent();
            return true;
        }
        return false;
    }

    var playable = _isPlayableScene();

    // 3. [J] Toggle Bounties & Achievements Journal
    if ((keyCode === 74 || key === "j" || key === "J") && !e.repeat && playable) {
        journalOpen = !journalOpen;
        if (journalOpen) {
            _closeOtherGameModals();
            _clearMovementKeys();
        }
        prevent();
        return true;
    }

    // Don't fire chat/emote/trade shortcuts while another modal (Journal, Inventory, Skills, Map, Dialogue) is open
    if (journalOpen || _isOtherUiBlocking() || !playable) {
        return false;
    }

    // 4. [Enter] Open Chat Input
    if ((keyCode === 13 || key === "Enter") && !e.repeat) {
        chatInputOpen = true;
        chatInputText = "";
        _clearMovementKeys();
        prevent();
        return true;
    }

    // 5. [G] Quick Emote
    if ((keyCode === 71 || key === "g" || key === "G") && !e.repeat) {
        triggerQuickEmote();
        prevent();
        return true;
    }

    // 6. [T] Accept incoming trade OR request trade with nearby remote player
    if ((keyCode === 84 || key === "t" || key === "T") && !e.repeat) {
        if (typeof scene !== "string" || scene === "adventure") {
            if (tradeState.incomingFrom && Date.now() <= tradeState.incomingFrom.expiresAt) {
                acceptIncomingTrade();
                prevent();
                return true;
            }
            var partner = findNearestTradePartner(_TRADE_RANGE_PX);
            if (partner) {
                requestTradeWith(partner);
                prevent();
                return true;
            }
        }
    }

    return false;
}

// ---------------------------------------------------------
// 6. OVERLAYS & HUD RENDERING (ADVENTURE GAME 1.0 STYLE)
// ---------------------------------------------------------

function drawJournalOverlay() {
    if (!journalOpen) return;
    if (typeof ctx === "undefined" || !ctx || typeof canvas === "undefined" || !canvas) return;

    var pw = Math.min(720, canvas.width - 36);
    var ph = Math.min(540, canvas.height - 36);
    var px = Math.round((canvas.width - pw) / 2);
    var py = Math.round((canvas.height - ph) / 2);

    // Dim backdrop
    fill(0, 0, 0, 0.56);
    rect(0, 0, canvas.width, canvas.height);

    // Panel frame (crisp 3px black border)
    fill(0, 0, 0);
    rect(px - 3, py - 3, pw + 6, ph + 6);
    fill(34, 38, 46);
    rect(px, py, pw, ph);

    // Header bar
    fill(24, 28, 36);
    rect(px, py, pw, 56);
    fill(0, 0, 0);
    rect(px, py + 56, pw, 3);

    fill(255, 255, 255);
    textAlign("left");
    text("Journal", px + 20, py + 36, 24);

    var unlockedCnt = getUnlockedAchievementCount();
    _socialButton(px + 132, py + 11, 152, 34, journalTab === "bounties" ? [58, 126, 178] : [54, 60, 72], function() {
        journalTab = "bounties";
    }, ["Bounties (5m)", 14]);
    _socialButton(px + 296, py + 11, 186, 34, journalTab === "achievements" ? [156, 114, 42] : [54, 60, 72], function() {
        journalTab = "achievements";
    }, ["Achievements (" + unlockedCnt + "/12)", 14]);

    _socialButton(px + pw - 42, py + 12, 30, 30, [138, 48, 48], function() {
        journalOpen = false;
    }, ["X", 15]);

    if (journalTab === "bounties") {
        // Countdown strip
        textAlign("left");
        fill(210, 218, 230);
        text("Active 5-Minute Contracts", px + 22, py + 84, 15);
        textAlign("right");
        fill(148, 212, 248);
        text(getBountyRotationCountdownText(), px + pw - 22, py + 84, 14);

        var bounties = getRotatingBounties();
        var cardX = px + 20;
        var cardW = pw - 40;
        var cardH = 114;
        var gap = 14;
        var startY = py + 98;

        for (var i = 0; i < bounties.length; i++) {
            var b = bounties[i];
            var cy = startY + i * (cardH + gap);

            // Card border & body
            fill(0, 0, 0);
            rect(cardX - 3, cy - 3, cardW + 6, cardH + 6);
            fill(b.claimed ? 38 : (b.completed ? 42 : 44), b.claimed ? 48 : (b.completed ? 58 : 48), b.claimed ? 44 : (b.completed ? 48 : 58));
            rect(cardX, cy, cardW, cardH);

            // Category badge pill
            var bc = b.badgeCol || [90, 150, 210];
            fill(0, 0, 0);
            rect(cardX + 14, cy + 12, 74, 22);
            fill(bc[0], bc[1], bc[2]);
            rect(cardX + 16, cy + 14, 70, 18);
            fill(255, 255, 255);
            textAlign("center");
            text(b.badge, cardX + 51, cy + 28, 12);

            // Title & goal
            textAlign("left");
            fill(255, 255, 255);
            text(b.title, cardX + 98, cy + 29, 18);
            fill(195, 204, 216);
            text(b.desc, cardX + 16, cy + 54, 14);

            // Progress bar
            var barX = cardX + 16;
            var barY = cy + 68;
            var barW = cardW - 190;
            var barH = 22;
            var pct = Math.max(0, Math.min(1, b.progress / Math.max(1, b.target)));
            fill(0, 0, 0);
            rect(barX - 2, barY - 2, barW + 4, barH + 4);
            fill(26, 30, 38);
            rect(barX, barY, barW, barH);
            fill(b.completed ? 58 : 66, b.completed ? 196 : 148, b.completed ? 94 : 216);
            rect(barX, barY, Math.round(barW * pct), barH);
            fill(255, 255, 255);
            textAlign("center");
            text(b.progress + " / " + b.target, barX + barW / 2, barY + 16, 13);

            // Reward text
            textAlign("left");
            fill(248, 220, 102);
            text("+" + b.rewardGems + " Gems", cardX + 16, cy + 106, 13);
            fill(140, 218, 252);
            text("+" + b.rewardExp + " EXP", cardX + 120, cy + 106, 13);

            // Right Action button / status
            var btnW = 132;
            var btnH = 42;
            var btnX = cardX + cardW - btnW - 16;
            var btnY = cy + 36;
            if (b.claimed) {
                fill(0, 0, 0);
                rect(btnX - 2, btnY - 2, btnW + 4, btnH + 4);
                fill(48, 76, 56);
                rect(btnX, btnY, btnW, btnH);
                fill(175, 232, 185);
                textAlign("center");
                text("Claimed", btnX + btnW / 2, btnY + 26, 15);
            } else if (b.completed) {
                (function(claimKey) {
                    _socialButton(btnX, btnY, btnW, btnH, [48, 162, 76], function() {
                        claimBountyReward(claimKey);
                    }, ["Claim Reward", 15]);
                })(b.key);
            } else {
                fill(0, 0, 0);
                rect(btnX - 2, btnY - 2, btnW + 4, btnH + 4);
                fill(46, 50, 60);
                rect(btnX, btnY, btnW, btnH);
                fill(168, 176, 190);
                textAlign("center");
                text("In Progress", btnX + btnW / 2, btnY + 26, 14);
            }
        }
    } else {
        // Achievements 2x6 clean grid
        var cols = 2;
        var padX = 18;
        var gapX = 14;
        var gapY = 10;
        var tileW = Math.floor((pw - padX * 2 - gapX) / cols);
        var tileH = 64;
        var startY2 = py + 72;

        for (var a = 0; a < ACHIEVEMENT_DEFS.length; a++) {
            var def = ACHIEVEMENT_DEFS[a];
            var prog = getAchievementProgress(def.id);
            var colIdx = a % cols;
            var rowIdx = Math.floor(a / cols);
            var ax = px + padX + colIdx * (tileW + gapX);
            var ay = startY2 + rowIdx * (tileH + gapY);

            // Tile frame
            fill(prog.unlocked ? def.color[0] : 0, prog.unlocked ? def.color[1] : 0, prog.unlocked ? def.color[2] : 0);
            rect(ax - 2, ay - 2, tileW + 4, tileH + 4);
            fill(prog.unlocked ? 46 : 38, prog.unlocked ? 54 : 42, prog.unlocked ? 62 : 50);
            rect(ax, ay, tileW, tileH);

            // Geometric emblem
            fill(0, 0, 0);
            rect(ax + 10, ay + 14, 36, 36);
            if (prog.unlocked) {
                fill(def.color[0], def.color[1], def.color[2]);
            } else {
                fill(64, 68, 78);
            }
            rect(ax + 13, ay + 17, 30, 30);
            fill(prog.unlocked ? 255 : 115, prog.unlocked ? 246 : 120, prog.unlocked ? 185 : 132);
            ellipse(ax + 28, ay + 32, 8, 8, 0);

            // Title & description
            textAlign("left");
            fill(prog.unlocked ? 255 : 196, prog.unlocked ? 255 : 202, prog.unlocked ? 255 : 212);
            text(def.name, ax + 56, ay + 26, 15);
            fill(158, 168, 182);
            text(_truncateText(def.desc, 29), ax + 56, ay + 44, 12);

            // Right progress + Gem reward
            textAlign("right");
            fill(245, 218, 98);
            text("+" + def.rewardGems + "g", ax + tileW - 10, ay + 25, 13);
            if (prog.unlocked) {
                fill(104, 232, 132);
                text("DONE", ax + tileW - 10, ay + 47, 12);
            } else {
                fill(175, 184, 198);
                text(prog.current + "/" + prog.target, ax + tileW - 10, ay + 47, 12);
            }
        }
    }

    // Bottom footer strip
    fill(24, 28, 36);
    rect(px, py + ph - 36, pw, 36);
    fill(0, 0, 0);
    rect(px, py + ph - 38, pw, 2);
    fill(185, 194, 208);
    textAlign("center");
    text("Press [J] or [Esc] to close  •  [Enter] Chat  •  [G] Emote  •  [T] Trade nearby", px + pw / 2, py + ph - 13, 13);
}

function drawTradeOverlay() {
    if (!tradeState.open) return;
    if (typeof ctx === "undefined" || !ctx || typeof canvas === "undefined" || !canvas) return;

    var mx = typeof mouseX === "number" ? mouseX : -9999;
    var my = typeof mouseY === "number" ? mouseY : -9999;
    var isClicked = typeof clicked !== "undefined" && clicked;

    var pw = Math.min(760, canvas.width - 32);
    var ph = Math.min(540, canvas.height - 32);
    var px = Math.round((canvas.width - pw) / 2);
    var py = Math.round((canvas.height - ph) / 2);
    var midX = px + Math.floor(pw / 2);

    // Dim backdrop
    fill(0, 0, 0, 0.58);
    rect(0, 0, canvas.width, canvas.height);

    // Main panel frame
    fill(0, 0, 0);
    rect(px - 3, py - 3, pw + 6, ph + 6);
    fill(34, 38, 46);
    rect(px, py, pw, ph);

    // Header
    fill(24, 28, 36);
    rect(px, py, pw, 52);
    fill(0, 0, 0);
    rect(px, py + 52, pw, 3);
    fill(255, 255, 255);
    textAlign("left");
    text("Trade with " + (tradeState.partnerName || "Player"), px + 20, py + 34, 21);

    _socialButton(px + pw - 40, py + 11, 28, 28, [138, 48, 48], function() {
        cancelTrade(true, "Cancelled");
    }, ["X", 15]);

    // Vertical divider between Left (Your Offer) and Right (Partner's Offer)
    fill(0, 0, 0);
    rect(midX - 1, py + 55, 3, ph - 125);

    // ---------------- LEFT SIDE: YOUR OFFER ----------------
    var lx = px + 18;
    var colW = (midX - px) - 34;

    textAlign("left");
    fill(255, 255, 255);
    text("Your Offer", lx, py + 80, 17);

    // Status pill
    fill(0, 0, 0);
    rect(midX - 108, py + 62, 90, 24);
    fill(tradeState.myReady ? 48 : 148, tradeState.myReady ? 156 : 112, tradeState.myReady ? 78 : 42);
    rect(midX - 106, py + 64, 86, 20);
    fill(255, 255, 255);
    textAlign("center");
    text(tradeState.myReady ? "LOCKED" : "OFFERING", midX - 63, py + 79, 12);

    // Offered Gems + (-100 / +100 / +500) controls
    var ownedGems = (typeof gems === "number" && isFinite(gems)) ? Math.max(0, Math.floor(gems)) : 0;
    fill(0, 0, 0);
    rect(lx - 2, py + 94, colW + 4, 42);
    fill(26, 30, 38);
    rect(lx, py + 96, colW, 38);
    textAlign("left");
    fill(248, 222, 102);
    text("Gems: " + (tradeState.myOffer.gems || 0), lx + 10, py + 115, 15);
    fill(158, 166, 180);
    text("Owned: " + ownedGems, lx + 10, py + 130, 11);

    _socialButton(lx + colW - 186, py + 101, 54, 28, [122, 58, 58], function() {
        _adjustTradeGems(-100);
    }, ["-100", 13]);
    _socialButton(lx + colW - 124, py + 101, 56, 28, [54, 128, 76], function() {
        _adjustTradeGems(100);
    }, ["+100", 13]);
    _socialButton(lx + colW - 60, py + 101, 56, 28, [52, 116, 158], function() {
        _adjustTradeGems(500);
    }, ["+500", 13]);

    // Your Offered Items (6 slots)
    var slotS = 48;
    var slotGap = 7;
    var myItemsY = py + 148;
    for (var oi = 0; oi < 6; oi++) {
        var sx = lx + oi * (slotS + slotGap);
        var oItem = tradeState.myOffer.items[oi] || null;
        var hovO = mx >= sx && mx <= sx + slotS && my >= myItemsY && my <= myItemsY + slotS;
        if (oItem && hovO && isClicked) {
            if (typeof clicked !== "undefined") clicked = false;
            isClicked = false;
            _removeOfferedItemAt(oi);
            oItem = tradeState.myOffer.items[oi] || null;
        }
        fill(0, 0, 0);
        rect(sx - 2, myItemsY - 2, slotS + 4, slotS + 4);
        fill(hovO && oItem ? 84 : 44, hovO && oItem ? 54 : 50, hovO && oItem ? 58 : 60);
        rect(sx, myItemsY, slotS, slotS);
        if (oItem) {
            _socialDrawIcon(sx + 4, myItemsY + 4, slotS - 8, oItem.id, oItem.rune);
            if (oItem.qty > 1) {
                textAlign("right");
                fill(0, 0, 0);
                text("x" + oItem.qty, sx + slotS - 3, myItemsY + slotS - 3, 12);
                fill(255, 255, 255);
                text("x" + oItem.qty, sx + slotS - 4, myItemsY + slotS - 4, 12);
            }
        }
    }

    // Divider + Your Bag clickable picker
    textAlign("left");
    fill(190, 198, 212);
    text("Your Bag (click item to add/remove)", lx, py + 216, 13);

    var bagSlots = _getPlayerTradeableSlots(typeof player !== "undefined" ? player : null);
    var bagCols = 6;
    var bagStartY = py + 226;
    var hoveredLabel = "";
    for (var bi = 0; bi < bagSlots.length && bi < 24; bi++) {
        var bs = bagSlots[bi];
        var bc = bi % bagCols;
        var br = Math.floor(bi / bagCols);
        var bx = lx + bc * (slotS + slotGap);
        var by = bagStartY + br * (slotS + slotGap);
        if (by + slotS > py + ph - 78) break;

        var offeredIdx = _findOfferedEntryIndex(bs.group, bs.index);
        var offeredQty = offeredIdx !== -1 ? tradeState.myOffer.items[offeredIdx].qty : 0;
        var hovB = mx >= bx && mx <= bx + slotS && my >= by && my <= by + slotS;
        if (hovB) {
            hoveredLabel = bs.id + (bs.rune ? " [" + bs.rune + "]" : "") + (bs.qty > 1 ? " (x" + bs.qty + ")" : "");
            if (isClicked) {
                if (typeof clicked !== "undefined") clicked = false;
                isClicked = false;
                _toggleOfferBagSlot(bs);
            }
        }

        fill(offeredQty > 0 ? 78 : 0, offeredQty > 0 ? 214 : 0, offeredQty > 0 ? 122 : 0);
        rect(bx - 2, by - 2, slotS + 4, slotS + 4);
        fill(hovB ? 66 : 48, hovB ? 74 : 54, hovB ? 88 : 66);
        rect(bx, by, slotS, slotS);
        _socialDrawIcon(bx + 4, by + 4, slotS - 8, bs.id, bs.rune);

        if (bs.qty > 1) {
            textAlign("right");
            fill(0, 0, 0);
            text(String(bs.qty), bx + slotS - 3, by + slotS - 3, 12);
            fill(255, 255, 255);
            text(String(bs.qty), bx + slotS - 4, by + slotS - 4, 12);
        }
        if (offeredQty > 0) {
            textAlign("left");
            fill(96, 240, 134);
            text("-" + offeredQty, bx + 4, by + 14, 11);
        }
    }

    if (bagSlots.length === 0) {
        fill(150, 158, 172);
        textAlign("left");
        text("No items in inventory.", lx, bagStartY + 24, 14);
    }

    // ---------------- RIGHT SIDE: PARTNER'S OFFER ----------------
    var rx = midX + 18;
    var rColW = (px + pw - rx) - 18;

    textAlign("left");
    fill(255, 255, 255);
    text((tradeState.partnerName || "Partner") + "'s Offer", rx, py + 80, 17);

    // Partner lock status pill
    fill(0, 0, 0);
    rect(px + pw - 108, py + 62, 90, 24);
    fill(tradeState.theirReady ? 48 : 66, tradeState.theirReady ? 156 : 74, tradeState.theirReady ? 78 : 88);
    rect(px + pw - 106, py + 64, 86, 20);
    fill(255, 255, 255);
    textAlign("center");
    text(tradeState.theirReady ? "LOCKED" : "OFFERING", px + pw - 63, py + 79, 12);

    // Partner Gems box
    fill(0, 0, 0);
    rect(rx - 2, py + 94, rColW + 4, 42);
    fill(26, 30, 38);
    rect(rx, py + 96, rColW, 38);
    textAlign("left");
    fill(248, 222, 102);
    text("Offered Gems: " + (tradeState.theirOffer.gems || 0), rx + 12, py + 121, 16);

    // Partner Items (6 spacious inspection cards: 2 cols x 3 rows)
    var pCardW = Math.floor((rColW - 10) / 2);
    var pCardH = 66;
    var pStartY = py + 150;
    var theirItems = (tradeState.theirOffer && Array.isArray(tradeState.theirOffer.items)) ? tradeState.theirOffer.items : [];
    for (var pi = 0; pi < 6; pi++) {
        var pc = pi % 2;
        var pr = Math.floor(pi / 2);
        var tx = rx + pc * (pCardW + 10);
        var ty = pStartY + pr * (pCardH + 10);
        var pItem = theirItems[pi] || null;

        fill(0, 0, 0);
        rect(tx - 2, ty - 2, pCardW + 4, pCardH + 4);
        fill(pItem ? 48 : 38, pItem ? 54 : 42, pItem ? 66 : 50);
        rect(tx, ty, pCardW, pCardH);

        if (pItem) {
            _socialDrawIcon(tx + 8, ty + 11, 44, pItem.id, pItem.rune);
            textAlign("left");
            fill(255, 255, 255);
            text(_truncateText(pItem.id, 14), tx + 58, ty + 29, 13);
            fill(pItem.rune ? 186 : 185, pItem.rune ? 148 : 194, pItem.rune ? 248 : 208);
            var sub = pItem.rune ? pItem.rune.replace(" Rune", "") : ("Qty: " + (pItem.qty || 1));
            text(_truncateText(sub, 14), tx + 58, ty + 48, 12);
        } else {
            fill(98, 106, 120);
            textAlign("center");
            text("Empty Slot", tx + pCardW / 2, ty + 38, 12);
        }
    }

    // Hover item info / anti-scam notice
    textAlign("left");
    fill(175, 186, 202);
    text(hoveredLabel ? ("Item: " + _truncateText(hoveredLabel, 38)) : "Offer changes reset locks for safety.", rx, py + ph - 88, 12);

    // ---------------- BOTTOM ACTION BAR ----------------
    fill(24, 28, 36);
    rect(px, py + ph - 68, pw, 68);
    fill(0, 0, 0);
    rect(px, py + ph - 70, pw, 3);

    var lockLabel = "Lock / Confirm Trade";
    var lockCol = [48, 148, 76];
    if (tradeState.myReady && !tradeState.theirReady) {
        lockLabel = "Locked — Waiting... (Unlock)";
        lockCol = [166, 126, 42];
    } else if (!tradeState.myReady && tradeState.theirReady) {
        lockLabel = "Confirm & Complete Trade";
        lockCol = [42, 178, 86];
    }

    _socialButton(px + 24, py + ph - 54, 270, 40, lockCol, function() {
        _toggleTradeLock();
    }, [lockLabel, 15]);

    _socialButton(px + pw - 164, py + ph - 54, 140, 40, [146, 52, 52], function() {
        cancelTrade(true, "Cancelled");
    }, ["Cancel", 15]);
}

function _drawChatFeedAndInput() {
    if (typeof ctx === "undefined" || !ctx || typeof canvas === "undefined" || !canvas) return;

    var now = Date.now();
    var hasSupportHeal = false;
    try {
        if (typeof player !== "undefined" && player && typeof getPlayerSkillBonuses === "function") {
            hasSupportHeal = Boolean(getPlayerSkillBonuses(player).canSupportHeal);
        }
    } catch (e) {}

    // Positioned neatly at x: 245, y: canvas.height - 150 right of the HP/Mana/Stamina/Exp bars
    var chatX = hasSupportHeal ? 268 : 245;
    var chatY = canvas.height - 150;
    var chatW = Math.min(360, Math.max(200, canvas.width - chatX - 230));
    var lineH = 18;

    // Collect visible messages
    var visible = [];
    for (var i = 0; i < chatMessages.length; i++) {
        var msg = chatMessages[i];
        var age = now - msg.timestamp;
        if (!chatInputOpen && age >= _CHAT_FADE_MS) continue;
        var alpha = 1;
        if (!chatInputOpen && age > _CHAT_FADE_MS - 2000) {
            alpha = Math.max(0, (_CHAT_FADE_MS - age) / 2000);
        }
        visible.push({ msg: msg, alpha: alpha });
    }

    // Draw chat message list (fades out cleanly after 10s unless chatInputOpen)
    if (visible.length > 0 || chatInputOpen) {
        var boxH = Math.max(26, Math.min(6, Math.max(1, visible.length)) * lineH + 10);
        var boxY = chatInputOpen ? (chatY - 4) : (chatY + (6 - visible.length) * lineH - 4);
        var bgAlpha = chatInputOpen ? 0.72 : (0.52 * visible[visible.length - 1].alpha);

        fill(0, 0, 0, bgAlpha);
        rect(chatX - 3, boxY - 3, chatW + 6, boxH + 6);
        fill(24, 28, 36, bgAlpha);
        rect(chatX, boxY, chatW, boxH);

        textAlign("left");
        for (var j = 0; j < visible.length; j++) {
            var item = visible[j];
            var m = item.msg;
            var a = item.alpha;
            var ly = boxY + 17 + j * lineH;

            if (m.isSystem) {
                fill(248, 222, 118, a);
                text(_truncateText(m.text, 44), chatX + 8, ly, 13);
            } else {
                var prefix = m.senderName + ": ";
                var fullLine = prefix + m.text;
                if (m.isEmote) {
                    fill(140, 232, 255, a);
                } else {
                    fill(255, 255, 255, a);
                }
                text(_truncateText(fullLine, 44), chatX + 8, ly, 13);
            }
        }
    }

    // Chat input box when typing
    if (chatInputOpen) {
        var inY = canvas.height - 38;
        var inH = 30;
        fill(0, 0, 0);
        rect(chatX - 3, inY - 3, chatW + 6, inH + 6);
        fill(22, 26, 34, 0.94);
        rect(chatX, inY, chatW, inH);

        var blink = Math.floor(now / 450) % 2 === 0;
        textAlign("left");
        if (chatInputText.length > 0) {
            fill(255, 255, 255);
            var shown = chatInputText.length > 38 ? chatInputText.slice(-38) : chatInputText;
            text("> " + shown + (blink ? "|" : ""), chatX + 8, inY + 20, 14);
        } else {
            fill(155, 165, 182);
            text("Type message... [Enter] Send  [Esc] Cancel", chatX + 8, inY + 20, 13);
        }
    }
}

function _drawNearbyTradePrompt() {
    if (typeof ctx === "undefined" || !ctx || typeof canvas === "undefined" || !canvas) return;
    if (typeof scene === "string" && scene !== "adventure") return;
    if (isSocialModalBlocking() || _isOtherUiBlocking()) return;

    var promptText = null;
    var accentCol = [92, 204, 245];

    if (tradeState.incomingFrom) {
        if (Date.now() > tradeState.incomingFrom.expiresAt) {
            tradeState.incomingFrom = null;
        } else {
            promptText = "Press [T] to accept trade from " + tradeState.incomingFrom.name;
            accentCol = [104, 234, 136];
        }
    }

    if (!promptText) {
        var nearby = findNearestTradePartner(_TRADE_RANGE_PX);
        if (nearby) {
            promptText = "Press [T] to trade with " + nearby.name;
        }
    }

    if (!promptText) return;

    var fSize = 15;
    var tw = _measureTextWidth(promptText, fSize);
    var bw = Math.ceil(tw) + 32;
    var bh = 32;
    var bx = Math.round((canvas.width - bw) / 2);
    var by = canvas.height - 74;

    fill(0, 0, 0);
    rect(bx - 3, by - 3, bw + 6, bh + 6);
    fill(26, 30, 38, 0.92);
    rect(bx, by, bw, bh);
    fill(accentCol[0], accentCol[1], accentCol[2]);
    rect(bx, by, 5, bh);

    fill(255, 255, 255);
    textAlign("center");
    text(promptText, bx + bw / 2 + 2, by + 21, fSize);
}

function drawSocialHudAndOverlays() {
    if (typeof ctx === "undefined" || !ctx || typeof canvas === "undefined" || !canvas) return;

    // Passively check landmark discovery for Explorer achievement
    updateExplorerProgress();

    // Auto-close active trade if partner disconnects while online (after short 2s grace)
    if (tradeState.open && tradeState.partnerId && _tradeOpenedAt > 0 && (Date.now() - _tradeOpenedAt) > 2000) {
        if (typeof window !== "undefined" && window.mp && typeof window.mp.isOnline === "function" && window.mp.isOnline() && typeof window.mp.getRemotePlayers === "function") {
            var allRemotes = window.mp.getRemotePlayers();
            var stillHere = false;
            for (var i = 0; i < allRemotes.length; i++) {
                if (allRemotes[i] && allRemotes[i].id === tradeState.partnerId) {
                    stillHere = true;
                    break;
                }
            }
            if (!stillHere) {
                cancelTrade(false, "Partner left");
            }
        }
    }

    if (_isPlayableScene()) {
        _drawChatFeedAndInput();
        _drawNearbyTradePrompt();
        drawJournalOverlay();
        drawTradeOverlay();
    }

    // Achievement Toasts show across all scenes (including forging/imbuing in shops!)
    drawAchievementToasts();
}
