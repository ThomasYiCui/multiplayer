// =========================================================
// COMBAT VFX & PROCEDURAL WEB AUDIO SFX MODULE
// Adventure Game 1.0 — Clean Geometric Aesthetic
// =========================================================

// Public global VFX pools
var damageNumbers = [];
var slashTrails = [];
var deathBursts = [];

// Internal private state & helpers
var _combatVfx = (function () {
    var MASTER_VOL = 0.36;
    var MAX_DAMAGE_NUMBERS = 60;
    var MAX_SLASH_TRAILS = 36;
    var MAX_DEATH_BURSTS = 160;
    var MAX_DEATH_RINGS = 20;

    var audioCtx = null;
    var masterGain = null;
    var noiseBuffer = null;
    var lastPlayTimes = {};
    var deathRings = [];
    var shake = {
        intensity: 0,
        startTime: 0,
        durationMs: 0
    };

    var DAMAGE_KIND_STYLES = {
        normal:     { color: [255, 255, 255], size: 19, life: 45, vy: -3.0, prefix: "",  suffix: "" },
        crit:       { color: [255, 214, 42],  size: 26, life: 52, vy: -3.7, prefix: "",  suffix: "!" },
        lightning:  { color: [255, 248, 86],  size: 21, life: 45, vy: -3.3, prefix: "",  suffix: "" },
        heal:       { color: [56, 232, 118],  size: 20, life: 46, vy: -2.6, prefix: "+", suffix: "" },
        thorns:     { color: [198, 116, 255], size: 19, life: 45, vy: -2.9, prefix: "",  suffix: "" },
        burn:       { color: [255, 138, 42],  size: 19, life: 45, vy: -2.8, prefix: "",  suffix: "" },
        player_hit: { color: [255, 66, 66],   size: 21, life: 46, vy: -3.1, prefix: "-", suffix: "" }
    };

    function nowMs() {
        if (typeof performance !== "undefined" && performance && typeof performance.now === "function") {
            return performance.now();
        }
        return Date.now();
    }

    function clamp(v, lo, hi) {
        if (v < lo) return lo;
        if (v > hi) return hi;
        return v;
    }

    function rand(min, max) {
        return min + Math.random() * (max - min);
    }

    function parseRgb(col, fallback) {
        if (Array.isArray(col) && col.length >= 3) {
            return [
                clamp(Math.round(Number(col[0]) || 0), 0, 255),
                clamp(Math.round(Number(col[1]) || 0), 0, 255),
                clamp(Math.round(Number(col[2]) || 0), 0, 255)
            ];
        }
        if (typeof col === "string") {
            var s = col.trim();
            if (s.charAt(0) === "#") {
                var hex = s.slice(1);
                if (hex.length === 3) {
                    hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
                }
                if (hex.length === 6) {
                    var n = parseInt(hex, 16);
                    if (!isNaN(n)) {
                        return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
                    }
                }
            } else if (s.indexOf("rgb") === 0) {
                var m = s.match(/(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
                if (m) {
                    return [
                        clamp(parseInt(m[1], 10), 0, 255),
                        clamp(parseInt(m[2], 10), 0, 255),
                        clamp(parseInt(m[3], 10), 0, 255)
                    ];
                }
            }
        }
        return fallback;
    }

    function safeGetStorage(key) {
        try {
            if (typeof localStorage !== "undefined" && localStorage && typeof localStorage.getItem === "function") {
                return localStorage.getItem(key);
            }
        } catch (e) {}
        return null;
    }

    function safeSetStorage(key, val) {
        try {
            if (typeof localStorage !== "undefined" && localStorage && typeof localStorage.setItem === "function") {
                localStorage.setItem(key, val);
            }
        } catch (e) {}
    }

    function getAudioCtor() {
        if (typeof window !== "undefined" && window) {
            return window.AudioContext || window.webkitAudioContext || null;
        }
        if (typeof AudioContext !== "undefined") {
            return AudioContext;
        }
        return null;
    }

    function ensureAudio(isMuted) {
        if (isMuted) return null;
        try {
            if (!audioCtx) {
                var Ctor = getAudioCtor();
                if (!Ctor) return null;
                audioCtx = new Ctor();
                masterGain = audioCtx.createGain();
                masterGain.gain.value = isMuted ? 0 : MASTER_VOL;
                masterGain.connect(audioCtx.destination);
            }
            if (audioCtx.state === "suspended" && typeof audioCtx.resume === "function") {
                var p = audioCtx.resume();
                if (p && typeof p.catch === "function") p.catch(function () {});
            }
            if (masterGain) {
                masterGain.gain.value = isMuted ? 0 : MASTER_VOL;
            }
            return audioCtx;
        } catch (e) {
            return null;
        }
    }

    function syncMasterMute(isMuted) {
        if (masterGain) {
            try {
                masterGain.gain.value = isMuted ? 0 : MASTER_VOL;
            } catch (e) {}
        }
    }

    function getNoiseBuffer(ac) {
        if (noiseBuffer && noiseBuffer.sampleRate === ac.sampleRate) {
            return noiseBuffer;
        }
        var len = Math.max(1, Math.floor(ac.sampleRate * 0.6));
        var buf = ac.createBuffer(1, len, ac.sampleRate);
        var data = buf.getChannelData(0);
        for (var i = 0; i < len; i++) {
            data[i] = Math.random() * 2 - 1;
        }
        noiseBuffer = buf;
        return buf;
    }

    function throttleOk(key, minGapMs) {
        var now = nowMs();
        var prev = lastPlayTimes[key] !== undefined ? lastPlayTimes[key] : -99999;
        if (now - prev < minGapMs) return false;
        lastPlayTimes[key] = now;
        return true;
    }

    function playTone(ac, opts) {
        var t0 = opts.startTime !== undefined ? opts.startTime : ac.currentTime;
        var dur = Math.max(0.015, opts.duration || 0.1);
        var atk = Math.min(dur * 0.45, opts.attack !== undefined ? opts.attack : 0.004);
        var peak = Math.max(0.001, opts.gain !== undefined ? opts.gain : 0.25);

        var osc = ac.createOscillator();
        osc.type = opts.type || "triangle";
        var f0 = Math.max(20, opts.startFreq || 220);
        osc.frequency.setValueAtTime(f0, t0);
        if (opts.endFreq !== undefined && opts.endFreq !== f0) {
            var f1 = Math.max(20, opts.endFreq);
            if (opts.linearFreq) {
                osc.frequency.linearRampToValueAtTime(f1, t0 + dur);
            } else {
                osc.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
            }
        }

        var env = ac.createGain();
        env.gain.setValueAtTime(0.0001, t0);
        env.gain.linearRampToValueAtTime(peak, t0 + atk);
        env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

        var node = osc;
        if (opts.filterFreq) {
            var flt = ac.createBiquadFilter();
            flt.type = opts.filterType || "lowpass";
            flt.frequency.setValueAtTime(Math.max(30, opts.filterFreq), t0);
            if (opts.filterEndFreq) {
                flt.frequency.exponentialRampToValueAtTime(Math.max(30, opts.filterEndFreq), t0 + dur);
            }
            if (opts.filterQ) flt.Q.setValueAtTime(opts.filterQ, t0);
            node.connect(flt);
            node = flt;
        }

        node.connect(env);
        env.connect(masterGain);
        osc.start(t0);
        osc.stop(t0 + dur + 0.02);
    }

    function playNoise(ac, opts) {
        var t0 = opts.startTime !== undefined ? opts.startTime : ac.currentTime;
        var dur = Math.max(0.015, opts.duration || 0.08);
        var atk = Math.min(dur * 0.45, opts.attack !== undefined ? opts.attack : 0.003);
        var peak = Math.max(0.001, opts.gain !== undefined ? opts.gain : 0.25);

        var src = ac.createBufferSource();
        src.buffer = getNoiseBuffer(ac);

        var flt = ac.createBiquadFilter();
        flt.type = opts.filterType || "bandpass";
        flt.frequency.setValueAtTime(Math.max(40, opts.filterFreq || 1200), t0);
        if (opts.filterEndFreq) {
            flt.frequency.exponentialRampToValueAtTime(Math.max(40, opts.filterEndFreq), t0 + dur);
        }
        flt.Q.setValueAtTime(opts.filterQ || 1.2, t0);

        var env = ac.createGain();
        env.gain.setValueAtTime(0.0001, t0);
        env.gain.linearRampToValueAtTime(peak, t0 + atk);
        env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

        src.connect(flt);
        flt.connect(env);
        env.connect(masterGain);
        src.start(t0);
        src.stop(t0 + dur + 0.02);
    }

    function formatCombatText(amount, style) {
        if (typeof amount === "string") {
            var trimmed = amount.trim();
            if (!trimmed) return "";
            var out = trimmed;
            if (style.prefix && out.charAt(0) !== style.prefix) out = style.prefix + out;
            if (style.suffix && out.charAt(out.length - 1) !== style.suffix) out = out + style.suffix;
            return out;
        }
        var num = Number(amount);
        if (!isFinite(num)) return "";
        var absNum = Math.abs(num);
        var rounded = absNum > 0 && absNum < 1 ? 1 : Math.round(absNum);
        return style.prefix + String(rounded) + style.suffix;
    }

    function drawSlashTrail(c, tr, camX, camY, viewW, viewH) {
        var sx = tr.x - camX;
        var sy = tr.y - camY;
        var margin = tr.outerR + 30;
        if (viewW > 0 && (sx < -margin || sx > viewW + margin || sy < -margin || sy > viewH + margin)) {
            return;
        }

        var fade = clamp(tr.life / tr.maxLife, 0, 1);
        var expand = (1 - fade) * 7;
        var segments = 8;
        var sweep = tr.endAngle - tr.startAngle;
        var outerPts = [];
        var innerPts = [];

        for (var i = 0; i <= segments; i++) {
            var t = i / segments;
            var a = tr.startAngle + sweep * t;
            var ca = Math.cos(a);
            var sa = Math.sin(a);
            var rOut = tr.outerR * (0.86 + 0.14 * Math.sqrt(t)) + expand;
            var wFrac = Math.pow(t, 0.72);
            var rIn = rOut - (rOut - tr.innerR) * wFrac;
            outerPts.push([sx + ca * rOut, sy + sa * rOut]);
            innerPts.push([sx + ca * rIn, sy + sa * rIn]);
        }

        if (typeof c.save === "function") c.save();

        // Main geometric crescent ribbon with crisp Adventure Game 1.0 black edge
        c.beginPath();
        c.moveTo(outerPts[0][0], outerPts[0][1]);
        for (var j = 1; j <= segments; j++) {
            c.lineTo(outerPts[j][0], outerPts[j][1]);
        }
        for (var k = segments; k >= 0; k--) {
            c.lineTo(innerPts[k][0], innerPts[k][1]);
        }
        c.closePath();

        c.fillStyle = "rgba(" + tr.color[0] + ", " + tr.color[1] + ", " + tr.color[2] + ", " + (fade * 0.62) + ")";
        c.fill();

        c.lineWidth = 2.5;
        c.lineJoin = "round";
        c.strokeStyle = "rgba(0, 0, 0, " + (fade * 0.52) + ")";
        c.stroke();

        // Bright white leading edge accent line
        c.beginPath();
        var gleamStart = Math.floor(segments * 0.35);
        c.moveTo(outerPts[gleamStart][0], outerPts[gleamStart][1]);
        for (var g = gleamStart + 1; g <= segments; g++) {
            c.lineTo(outerPts[g][0], outerPts[g][1]);
        }
        c.lineWidth = 3;
        c.lineCap = "round";
        c.strokeStyle = "rgba(255, 255, 255, " + (fade * 0.85) + ")";
        c.stroke();

        if (typeof c.restore === "function") c.restore();
    }

    function drawDeathRing(c, rg, camX, camY, viewW, viewH) {
        var sx = rg.x - camX;
        var sy = rg.y - camY;
        var margin = rg.endR + 20;
        if (viewW > 0 && (sx < -margin || sx > viewW + margin || sy < -margin || sy > viewH + margin)) {
            return;
        }
        var prog = 1 - (rg.life / rg.maxLife);
        var eased = 1 - Math.pow(1 - prog, 2);
        var r = rg.startR + (rg.endR - rg.startR) * eased;
        var alpha = clamp(rg.life / rg.maxLife, 0, 1);

        if (typeof c.save === "function") c.save();
        c.beginPath();
        if (typeof c.ellipse === "function") {
            c.ellipse(sx, sy, r, r, 0, 0, Math.PI * 2);
        } else if (typeof c.arc === "function") {
            c.arc(sx, sy, r, 0, Math.PI * 2);
        }
        c.lineWidth = rg.weight + 2;
        c.strokeStyle = "rgba(0, 0, 0, " + (alpha * 0.48) + ")";
        c.stroke();
        c.lineWidth = rg.weight;
        c.strokeStyle = "rgba(" + rg.color[0] + ", " + rg.color[1] + ", " + rg.color[2] + ", " + (alpha * 0.82) + ")";
        c.stroke();
        if (typeof c.restore === "function") c.restore();
    }

    function drawDeathParticle(c, p, camX, camY, viewW, viewH) {
        var sx = p.x - camX;
        var sy = p.y - camY;
        if (viewW > 0 && (sx < -40 || sx > viewW + 40 || sy < -40 || sy > viewH + 40)) {
            return;
        }

        var frac = clamp(p.life / p.maxLife, 0, 1);
        var alpha = clamp(frac / 0.35, 0, 1);
        var shrink = frac < 0.28 ? (0.45 + (frac / 0.28) * 0.55) : 1;
        var sz = p.size * shrink;
        var b = p.border;

        if (typeof c.save === "function") c.save();
        if (typeof c.translate === "function" && typeof c.rotate === "function") {
            c.translate(sx, sy);
            if (p.rot) c.rotate(p.rot);
            c.fillStyle = "rgba(0, 0, 0, " + (alpha * 0.92) + ")";
            c.fillRect(-sz / 2 - b, -sz / 2 - b, sz + b * 2, sz + b * 2);
            c.fillStyle = "rgba(" + p.color[0] + ", " + p.color[1] + ", " + p.color[2] + ", " + alpha + ")";
            c.fillRect(-sz / 2, -sz / 2, sz, sz);
        } else {
            c.fillStyle = "rgba(0, 0, 0, " + (alpha * 0.92) + ")";
            c.fillRect(sx - sz / 2 - b, sy - sz / 2 - b, sz + b * 2, sz + b * 2);
            c.fillStyle = "rgba(" + p.color[0] + ", " + p.color[1] + ", " + p.color[2] + ", " + alpha + ")";
            c.fillRect(sx - sz / 2, sy - sz / 2, sz, sz);
        }
        if (typeof c.restore === "function") c.restore();
    }

    function drawDamageNumber(c, dn, camX, camY, viewW, viewH) {
        var sx = dn.x - camX;
        var sy = dn.y - camY;
        if (viewW > 0 && (sx < -120 || sx > viewW + 120 || sy < -80 || sy > viewH + 80)) {
            return;
        }

        var age = dn.maxLife - dn.life;
        var alpha = clamp(dn.life / (dn.maxLife * 0.38), 0, 1);

        // Snappy pop-in easing over the first 10 frames
        var popScale = 1;
        if (age < 5) {
            var u = age / 5;
            var peak = dn.kind === "crit" ? 1.34 : 1.18;
            popScale = 0.68 + (peak - 0.68) * u;
        } else if (age < 10) {
            var u2 = (age - 5) / 5;
            var peak2 = dn.kind === "crit" ? 1.34 : 1.18;
            popScale = peak2 + (1 - peak2) * u2;
        }

        var fontSize = Math.max(11, Math.round(dn.baseSize * popScale));

        if (typeof c.save === "function") c.save();
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.font = "bold " + fontSize + "px Arial";

        if (typeof c.strokeText === "function") {
            c.lineJoin = "round";
            c.lineWidth = dn.kind === "crit" ? 5 : 4;
            c.strokeStyle = "rgba(0, 0, 0, " + alpha + ")";
            c.strokeText(dn.text, sx, sy);
        } else {
            // 4-way crisp black outline fallback when strokeText is unavailable
            c.fillStyle = "rgba(0, 0, 0, " + alpha + ")";
            c.fillText(dn.text, sx - 2, sy);
            c.fillText(dn.text, sx + 2, sy);
            c.fillText(dn.text, sx, sy - 2);
            c.fillText(dn.text, sx, sy + 2);
        }

        c.fillStyle = "rgba(" + dn.color[0] + ", " + dn.color[1] + ", " + dn.color[2] + ", " + alpha + ")";
        c.fillText(dn.text, sx, sy);

        if (typeof c.restore === "function") c.restore();
    }

    return {
        MAX_DAMAGE_NUMBERS: MAX_DAMAGE_NUMBERS,
        MAX_SLASH_TRAILS: MAX_SLASH_TRAILS,
        MAX_DEATH_BURSTS: MAX_DEATH_BURSTS,
        MAX_DEATH_RINGS: MAX_DEATH_RINGS,
        DAMAGE_KIND_STYLES: DAMAGE_KIND_STYLES,
        deathRings: deathRings,
        shake: shake,
        nowMs: nowMs,
        clamp: clamp,
        rand: rand,
        parseRgb: parseRgb,
        safeGetStorage: safeGetStorage,
        safeSetStorage: safeSetStorage,
        ensureAudio: ensureAudio,
        syncMasterMute: syncMasterMute,
        throttleOk: throttleOk,
        playTone: playTone,
        playNoise: playNoise,
        formatCombatText: formatCombatText,
        drawSlashTrail: drawSlashTrail,
        drawDeathRing: drawDeathRing,
        drawDeathParticle: drawDeathParticle,
        drawDamageNumber: drawDamageNumber
    };
})();

// ---------------------------------------------------------
// 1. PROCEDURAL WEB AUDIO SFX SYNTHESIZER (GameSFX)
// ---------------------------------------------------------

var GameSFX = {
    muted: (function () {
        var saved = _combatVfx.safeGetStorage("sfxMuted");
        return saved === "true" || saved === "1";
    })(),

    toggleMute: function () {
        this.muted = !this.muted;
        _combatVfx.safeSetStorage("sfxMuted", this.muted ? "true" : "false");
        _combatVfx.syncMasterMute(this.muted);
        return this.muted;
    },

    // Crisp punchy sword hit (deeper punch + bright harmonic ping on crit!)
    playSwordHit: function (isCrit) {
        if (this.muted) return;
        if (!_combatVfx.throttleOk(isCrit ? "critHit" : "swordHit", 26)) return;
        var ac = _combatVfx.ensureAudio(this.muted);
        if (!ac) return;
        try {
            var t = ac.currentTime;
            var v = _combatVfx.rand(0.94, 1.07);
            if (isCrit) {
                _combatVfx.playTone(ac, {
                    type: "sine",
                    startFreq: 130 * v,
                    endFreq: 42,
                    startTime: t,
                    duration: 0.14,
                    gain: 0.48
                });
                _combatVfx.playTone(ac, {
                    type: "triangle",
                    startFreq: 185 * v,
                    endFreq: 54,
                    startTime: t,
                    duration: 0.105,
                    gain: 0.44
                });
                _combatVfx.playNoise(ac, {
                    filterType: "bandpass",
                    filterFreq: 2100 * v,
                    filterEndFreq: 750,
                    filterQ: 1.3,
                    startTime: t,
                    duration: 0.055,
                    gain: 0.36
                });
                // Bright harmonic crit ping
                _combatVfx.playTone(ac, {
                    type: "sine",
                    startFreq: 1046.5 * v,
                    endFreq: 1120 * v,
                    startTime: t + 0.008,
                    duration: 0.21,
                    attack: 0.003,
                    gain: 0.30
                });
                _combatVfx.playTone(ac, {
                    type: "triangle",
                    startFreq: 1568 * v,
                    endFreq: 1660 * v,
                    startTime: t + 0.012,
                    duration: 0.17,
                    attack: 0.003,
                    gain: 0.17
                });
            } else {
                _combatVfx.playTone(ac, {
                    type: "triangle",
                    startFreq: 225 * v,
                    endFreq: 72,
                    startTime: t,
                    duration: 0.075,
                    gain: 0.40
                });
                _combatVfx.playNoise(ac, {
                    filterType: "bandpass",
                    filterFreq: 1750 * v,
                    filterEndFreq: 680,
                    filterQ: 1.5,
                    startTime: t,
                    duration: 0.045,
                    gain: 0.26
                });
            }
        } catch (e) {}
    },

    // Crisp electric crackle sweep
    playLightning: function () {
        if (this.muted) return;
        if (!_combatVfx.throttleOk("lightning", 45)) return;
        var ac = _combatVfx.ensureAudio(this.muted);
        if (!ac) return;
        try {
            var t = ac.currentTime;
            var v = _combatVfx.rand(0.95, 1.08);
            _combatVfx.playNoise(ac, {
                filterType: "bandpass",
                filterFreq: 3400 * v,
                filterEndFreq: 1100,
                filterQ: 1.9,
                startTime: t,
                duration: 0.07,
                gain: 0.36
            });
            _combatVfx.playNoise(ac, {
                filterType: "highpass",
                filterFreq: 2800 * v,
                filterEndFreq: 1400,
                filterQ: 1.4,
                startTime: t + 0.045,
                duration: 0.065,
                gain: 0.26
            });
            _combatVfx.playTone(ac, {
                type: "sawtooth",
                startFreq: 1580 * v,
                endFreq: 310,
                startTime: t,
                duration: 0.13,
                filterType: "bandpass",
                filterFreq: 1900,
                filterEndFreq: 650,
                filterQ: 1.3,
                gain: 0.24
            });
            _combatVfx.playTone(ac, {
                type: "triangle",
                startFreq: 2250 * v,
                endFreq: 640,
                startTime: t + 0.028,
                duration: 0.095,
                gain: 0.18
            });
        } catch (e) {}
    },

    // Wooden thud
    playChop: function () {
        if (this.muted) return;
        if (!_combatVfx.throttleOk("chop", 32)) return;
        var ac = _combatVfx.ensureAudio(this.muted);
        if (!ac) return;
        try {
            var t = ac.currentTime;
            var v = _combatVfx.rand(0.92, 1.09);
            _combatVfx.playTone(ac, {
                type: "triangle",
                startFreq: 185 * v,
                endFreq: 66 * v,
                startTime: t,
                duration: 0.085,
                filterType: "lowpass",
                filterFreq: 520,
                gain: 0.48
            });
            _combatVfx.playNoise(ac, {
                filterType: "bandpass",
                filterFreq: 720 * v,
                filterEndFreq: 320,
                filterQ: 2.3,
                startTime: t,
                duration: 0.055,
                gain: 0.32
            });
        } catch (e) {}
    },

    // Metallic rock / ore clink
    playMine: function () {
        if (this.muted) return;
        if (!_combatVfx.throttleOk("mine", 32)) return;
        var ac = _combatVfx.ensureAudio(this.muted);
        if (!ac) return;
        try {
            var t = ac.currentTime;
            var v = _combatVfx.rand(0.93, 1.08);
            _combatVfx.playTone(ac, {
                type: "triangle",
                startFreq: 1460 * v,
                endFreq: 1390 * v,
                startTime: t,
                duration: 0.14,
                attack: 0.002,
                gain: 0.25
            });
            _combatVfx.playTone(ac, {
                type: "sine",
                startFreq: 2320 * v,
                endFreq: 2240 * v,
                startTime: t,
                duration: 0.10,
                attack: 0.002,
                gain: 0.17
            });
            _combatVfx.playNoise(ac, {
                filterType: "bandpass",
                filterFreq: 1350 * v,
                filterEndFreq: 580,
                filterQ: 1.8,
                startTime: t,
                duration: 0.05,
                gain: 0.25
            });
        } catch (e) {}
    },

    // Bubbly upward glug
    playPotion: function () {
        if (this.muted) return;
        if (!_combatVfx.throttleOk("potion", 60)) return;
        var ac = _combatVfx.ensureAudio(this.muted);
        if (!ac) return;
        try {
            var t = ac.currentTime;
            var drops = [
                { off: 0.000, f0: 300, f1: 560, dur: 0.070, g: 0.25 },
                { off: 0.058, f0: 420, f1: 750, dur: 0.075, g: 0.28 },
                { off: 0.118, f0: 560, f1: 990, dur: 0.095, g: 0.30 }
            ];
            for (var i = 0; i < drops.length; i++) {
                var d = drops[i];
                _combatVfx.playTone(ac, {
                    type: "sine",
                    startFreq: d.f0,
                    endFreq: d.f1,
                    startTime: t + d.off,
                    duration: d.dur,
                    attack: 0.008,
                    gain: d.g
                });
            }
        } catch (e) {}
    },

    // Soft filtered air whoosh
    playDodge: function () {
        if (this.muted) return;
        if (!_combatVfx.throttleOk("dodge", 60)) return;
        var ac = _combatVfx.ensureAudio(this.muted);
        if (!ac) return;
        try {
            var t = ac.currentTime;
            _combatVfx.playNoise(ac, {
                filterType: "bandpass",
                filterFreq: 960,
                filterEndFreq: 240,
                filterQ: 1.1,
                startTime: t,
                duration: 0.16,
                attack: 0.025,
                gain: 0.32
            });
            _combatVfx.playTone(ac, {
                type: "sine",
                startFreq: 215,
                endFreq: 105,
                startTime: t,
                duration: 0.11,
                attack: 0.015,
                gain: 0.09
            });
        } catch (e) {}
    },

    // Warm rising harmonic chord
    playHeal: function () {
        if (this.muted) return;
        if (!_combatVfx.throttleOk("heal", 80)) return;
        var ac = _combatVfx.ensureAudio(this.muted);
        if (!ac) return;
        try {
            var t = ac.currentTime;
            var notes = [523.25, 659.25, 783.99, 1046.50];
            for (var i = 0; i < notes.length; i++) {
                _combatVfx.playTone(ac, {
                    type: i === 3 ? "triangle" : "sine",
                    startFreq: notes[i],
                    endFreq: notes[i] * 1.005,
                    startTime: t + i * 0.045,
                    duration: i === 3 ? 0.38 : 0.32,
                    attack: 0.018,
                    filterType: i === 3 ? "lowpass" : undefined,
                    filterFreq: i === 3 ? 2600 : undefined,
                    gain: i === 3 ? 0.16 : 0.20
                });
            }
        } catch (e) {}
    },

    // Uplifting 3-note retro arpeggio
    playLevelUp: function () {
        if (this.muted) return;
        if (!_combatVfx.throttleOk("levelUp", 120)) return;
        var ac = _combatVfx.ensureAudio(this.muted);
        if (!ac) return;
        try {
            var t = ac.currentTime;
            var seq = [
                { off: 0.000, freq: 523.25, dur: 0.11, g: 0.26 },
                { off: 0.095, freq: 659.25, dur: 0.11, g: 0.28 },
                { off: 0.190, freq: 1046.50, dur: 0.34, g: 0.30 }
            ];
            for (var i = 0; i < seq.length; i++) {
                var n = seq[i];
                _combatVfx.playTone(ac, {
                    type: "triangle",
                    startFreq: n.freq,
                    startTime: t + n.off,
                    duration: n.dur,
                    attack: 0.005,
                    gain: n.g
                });
                _combatVfx.playTone(ac, {
                    type: "square",
                    startFreq: n.freq,
                    startTime: t + n.off,
                    duration: n.dur * 0.9,
                    attack: 0.005,
                    filterType: "lowpass",
                    filterFreq: 1900 + i * 350,
                    gain: 0.09
                });
            }
            _combatVfx.playTone(ac, {
                type: "sine",
                startFreq: 783.99,
                startTime: t + 0.190,
                duration: 0.30,
                attack: 0.01,
                gain: 0.13
            });
        } catch (e) {}
    },

    // Low tense pulse
    playBossWarn: function () {
        if (this.muted) return;
        if (!_combatVfx.throttleOk("bossWarn", 150)) return;
        var ac = _combatVfx.ensureAudio(this.muted);
        if (!ac) return;
        try {
            var t = ac.currentTime;
            _combatVfx.playTone(ac, {
                type: "sawtooth",
                startFreq: 96,
                endFreq: 80,
                startTime: t,
                duration: 0.19,
                attack: 0.025,
                filterType: "lowpass",
                filterFreq: 260,
                gain: 0.32
            });
            _combatVfx.playTone(ac, {
                type: "sine",
                startFreq: 48,
                endFreq: 42,
                startTime: t,
                duration: 0.21,
                attack: 0.02,
                gain: 0.32
            });
            _combatVfx.playTone(ac, {
                type: "sawtooth",
                startFreq: 104,
                endFreq: 74,
                startTime: t + 0.21,
                duration: 0.26,
                attack: 0.025,
                filterType: "lowpass",
                filterFreq: 310,
                gain: 0.36
            });
            _combatVfx.playTone(ac, {
                type: "sine",
                startFreq: 52,
                endFreq: 38,
                startTime: t + 0.21,
                duration: 0.28,
                attack: 0.02,
                gain: 0.36
            });
        } catch (e) {}
    },

    // Deep impact rumble
    playBossBoom: function () {
        if (this.muted) return;
        if (!_combatVfx.throttleOk("bossBoom", 100)) return;
        var ac = _combatVfx.ensureAudio(this.muted);
        if (!ac) return;
        try {
            var t = ac.currentTime;
            _combatVfx.playTone(ac, {
                type: "sine",
                startFreq: 118,
                endFreq: 28,
                startTime: t,
                duration: 0.46,
                attack: 0.004,
                gain: 0.60
            });
            _combatVfx.playTone(ac, {
                type: "triangle",
                startFreq: 195,
                endFreq: 44,
                startTime: t,
                duration: 0.18,
                attack: 0.003,
                filterType: "lowpass",
                filterFreq: 450,
                gain: 0.36
            });
            _combatVfx.playNoise(ac, {
                filterType: "lowpass",
                filterFreq: 480,
                filterEndFreq: 85,
                filterQ: 0.9,
                startTime: t,
                duration: 0.50,
                attack: 0.006,
                gain: 0.46
            });
        } catch (e) {}
    },

    // Light coin / gem clink
    playGem: function () {
        if (this.muted) return;
        if (!_combatVfx.throttleOk("gem", 28)) return;
        var ac = _combatVfx.ensureAudio(this.muted);
        if (!ac) return;
        try {
            var t = ac.currentTime;
            var v = _combatVfx.rand(0.97, 1.05);
            _combatVfx.playTone(ac, {
                type: "sine",
                startFreq: 1046.5 * v,
                startTime: t,
                duration: 0.075,
                attack: 0.002,
                gain: 0.22
            });
            _combatVfx.playTone(ac, {
                type: "sine",
                startFreq: 1567.98 * v,
                startTime: t + 0.045,
                duration: 0.18,
                attack: 0.002,
                gain: 0.24
            });
            _combatVfx.playTone(ac, {
                type: "triangle",
                startFreq: 2093 * v,
                startTime: t + 0.045,
                duration: 0.12,
                attack: 0.002,
                gain: 0.08
            });
        } catch (e) {}
    },

    // Bright 4-note fanfare
    playAchievement: function () {
        if (this.muted) return;
        if (!_combatVfx.throttleOk("achievement", 150)) return;
        var ac = _combatVfx.ensureAudio(this.muted);
        if (!ac) return;
        try {
            var t = ac.currentTime;
            var fanfare = [
                { off: 0.000, freq: 523.25, dur: 0.10, g: 0.24 },
                { off: 0.085, freq: 659.25, dur: 0.10, g: 0.25 },
                { off: 0.170, freq: 783.99, dur: 0.10, g: 0.26 },
                { off: 0.255, freq: 1046.50, dur: 0.42, g: 0.30 }
            ];
            for (var i = 0; i < fanfare.length; i++) {
                var fn = fanfare[i];
                _combatVfx.playTone(ac, {
                    type: "triangle",
                    startFreq: fn.freq,
                    startTime: t + fn.off,
                    duration: fn.dur,
                    attack: 0.004,
                    gain: fn.g
                });
                _combatVfx.playTone(ac, {
                    type: "square",
                    startFreq: fn.freq,
                    startTime: t + fn.off,
                    duration: fn.dur * 0.88,
                    attack: 0.004,
                    filterType: "lowpass",
                    filterFreq: 2200 + i * 260,
                    gain: 0.085
                });
            }
            _combatVfx.playTone(ac, {
                type: "sine",
                startFreq: 659.25,
                startTime: t + 0.255,
                duration: 0.38,
                attack: 0.012,
                gain: 0.12
            });
            _combatVfx.playTone(ac, {
                type: "sine",
                startFreq: 783.99,
                startTime: t + 0.255,
                duration: 0.38,
                attack: 0.012,
                gain: 0.12
            });
        } catch (e) {}
    }
};

// Lazily unlock AudioContext on first user gesture in browser
(function () {
    if (typeof window === "undefined" || !window || typeof window.addEventListener !== "function") {
        return;
    }
    var evs = ["pointerdown", "mousedown", "keydown", "touchstart"];
    var unlocked = false;
    function onGesture() {
        if (unlocked) return;
        unlocked = true;
        if (!GameSFX.muted) {
            _combatVfx.ensureAudio(GameSFX.muted);
        }
        for (var i = 0; i < evs.length; i++) {
            try {
                window.removeEventListener(evs[i], onGesture);
            } catch (e) {}
        }
    }
    for (var i = 0; i < evs.length; i++) {
        try {
            window.addEventListener(evs[i], onGesture, { passive: true });
        } catch (e) {
            try { window.addEventListener(evs[i], onGesture); } catch (e2) {}
        }
    }
})();

// ---------------------------------------------------------
// 2. FLOATING COMBAT NUMBERS (capped cleanly at 60 max)
// ---------------------------------------------------------

function spawnDamageNumber(worldX, worldY, amount, kind) {
    var styles = _combatVfx.DAMAGE_KIND_STYLES;
    var k = (typeof kind === "string" && styles[kind]) ? kind : "normal";
    var st = styles[k];
    var label = _combatVfx.formatCombatText(amount, st);
    if (!label) return;

    while (damageNumbers.length >= _combatVfx.MAX_DAMAGE_NUMBERS) {
        damageNumbers.shift();
    }

    damageNumbers.push({
        x: (Number(worldX) || 0) + _combatVfx.rand(-12, 12),
        y: (Number(worldY) || 0) - 10 + _combatVfx.rand(-5, 4),
        vx: _combatVfx.rand(-1.25, 1.25),
        vy: st.vy + _combatVfx.rand(-0.35, 0.25),
        text: label,
        kind: k,
        color: st.color,
        baseSize: st.size,
        life: st.life,
        maxLife: st.life
    });
}

// ---------------------------------------------------------
// 3. SWORD SLASH TRAILS
// ---------------------------------------------------------

function spawnSlashTrail(worldX, worldY, angle, prevAngle, length, color) {
    var curA = Number(angle) || 0;
    var prevA = (prevAngle !== undefined && prevAngle !== null && isFinite(Number(prevAngle)))
        ? Number(prevAngle)
        : (curA - 0.55);

    // Shortest signed angular sweep across the +-PI boundary
    var diff = curA - prevA;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;

    if (Math.abs(diff) < 0.06) {
        diff = diff < 0 ? -0.24 : 0.24;
    } else if (diff > Math.PI * 0.85) {
        diff = Math.PI * 0.85;
    } else if (diff < -Math.PI * 0.85) {
        diff = -Math.PI * 0.85;
    }

    var startA = curA - diff;
    var endA = curA;
    var outerR = (typeof length === "number" && isFinite(length) && length > 10) ? length : 92;
    var innerR = Math.max(18, outerR * 0.48);
    var col = _combatVfx.parseRgb(color, [235, 245, 255]);

    while (slashTrails.length >= _combatVfx.MAX_SLASH_TRAILS) {
        slashTrails.shift();
    }

    slashTrails.push({
        x: Number(worldX) || 0,
        y: Number(worldY) || 0,
        startAngle: startA,
        endAngle: endA,
        innerR: innerR,
        outerR: outerR,
        color: col,
        life: 12,
        maxLife: 12
    });
}

// ---------------------------------------------------------
// 4. ENEMY DEATH POP BURSTS
// ---------------------------------------------------------

function spawnEnemyDeathBurst(worldX, worldY, color, size) {
    var wx = Number(worldX) || 0;
    var wy = Number(worldY) || 0;
    var baseCol = _combatVfx.parseRgb(color, [225, 72, 72]);
    var s = (typeof size === "number" && isFinite(size) && size > 0) ? size : 24;
    var isBoss = s >= 44;

    // 8-12 outlined square chunks for enemies; bigger 14-18 chunk burst for bosses
    var count = isBoss
        ? Math.round(_combatVfx.rand(14, 18))
        : Math.round(_combatVfx.clamp(7 + s * 0.14 + _combatVfx.rand(0, 2.5), 8, 14));

    var highlightCol = [
        _combatVfx.clamp(baseCol[0] + 42, 0, 255),
        _combatVfx.clamp(baseCol[1] + 42, 0, 255),
        _combatVfx.clamp(baseCol[2] + 42, 0, 255)
    ];
    var shadeCol = [
        _combatVfx.clamp(baseCol[0] - 32, 0, 255),
        _combatVfx.clamp(baseCol[1] - 32, 0, 255),
        _combatVfx.clamp(baseCol[2] - 32, 0, 255)
    ];

    for (var i = 0; i < count; i++) {
        if (deathBursts.length >= _combatVfx.MAX_DEATH_BURSTS) {
            deathBursts.shift();
        }
        var sector = (Math.PI * 2 * i) / count;
        var ang = sector + _combatVfx.rand(-0.28, 0.28);
        var spd = isBoss ? _combatVfx.rand(3.8, 9.2) : _combatVfx.rand(2.2, 5.8);
        var sqSize = isBoss ? _combatVfx.rand(9, 16) : _combatVfx.rand(5.5, 10.5);
        var maxLife = isBoss ? Math.round(_combatVfx.rand(36, 52)) : Math.round(_combatVfx.rand(24, 38));
        var pick = i % 4 === 0 ? highlightCol : (i % 5 === 0 ? shadeCol : baseCol);

        deathBursts.push({
            x: wx + Math.cos(ang) * _combatVfx.rand(0, s * 0.35),
            y: wy + Math.sin(ang) * _combatVfx.rand(0, s * 0.35),
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - (isBoss ? 2.4 : 1.5),
            gravity: isBoss ? 0.14 : 0.16,
            size: sqSize,
            rot: _combatVfx.rand(0, Math.PI * 2),
            vRot: _combatVfx.rand(-0.24, 0.24),
            color: pick,
            border: isBoss ? 3 : 2,
            life: maxLife,
            maxLife: maxLife
        });
    }

    if (_combatVfx.deathRings.length >= _combatVfx.MAX_DEATH_RINGS) {
        _combatVfx.deathRings.shift();
    }
    _combatVfx.deathRings.push({
        x: wx,
        y: wy,
        startR: s * 0.45,
        endR: isBoss ? s * 2.35 : s * 1.65,
        color: highlightCol,
        weight: isBoss ? 5 : 3,
        life: isBoss ? 18 : 11,
        maxLife: isBoss ? 18 : 11
    });
}

// ---------------------------------------------------------
// 5. CAMERA SCREEN SHAKE
// ---------------------------------------------------------

function addScreenShake(intensity, durationMs) {
    var mag = Number(intensity);
    if (!isFinite(mag) || mag <= 0) return;
    mag = _combatVfx.clamp(mag, 0, 40);

    var dur = Number(durationMs);
    if (!isFinite(dur) || dur <= 0) dur = 160;
    dur = _combatVfx.clamp(dur, 16, 3000);

    var now = _combatVfx.nowMs();
    var sh = _combatVfx.shake;
    var curRemMag = 0;
    if (sh.durationMs > 0 && sh.intensity > 0) {
        var elapsed = now - sh.startTime;
        if (elapsed < sh.durationMs) {
            var rem = 1 - (elapsed / sh.durationMs);
            curRemMag = sh.intensity * rem * rem;
        }
    }

    if (mag >= curRemMag) {
        sh.intensity = mag;
        sh.startTime = now;
        sh.durationMs = dur;
    }
}

function getScreenShakeOffset() {
    var sh = _combatVfx.shake;
    if (sh.intensity <= 0 || sh.durationMs <= 0) {
        return { x: 0, y: 0 };
    }
    var elapsed = _combatVfx.nowMs() - sh.startTime;
    if (elapsed >= sh.durationMs) {
        sh.intensity = 0;
        sh.durationMs = 0;
        return { x: 0, y: 0 };
    }
    var rem = _combatVfx.clamp(1 - (elapsed / sh.durationMs), 0, 1);
    var mag = sh.intensity * rem * rem;
    if (mag < 0.05) {
        return { x: 0, y: 0 };
    }
    return {
        x: (Math.random() * 2 - 1) * mag,
        y: (Math.random() * 2 - 1) * mag
    };
}

// ---------------------------------------------------------
// 6. UNIFIED UPDATE & DRAW ENTRY POINT
// ---------------------------------------------------------

function updateAndDrawCombatVfx() {
    var hasCtx = (typeof ctx !== "undefined" && ctx);
    var camX = (typeof cam !== "undefined" && cam && typeof cam.x === "number") ? cam.x : 0;
    var camY = (typeof cam !== "undefined" && cam && typeof cam.y === "number") ? cam.y : 0;
    var viewW = (typeof canvas !== "undefined" && canvas && typeof canvas.width === "number") ? canvas.width : 0;
    var viewH = (typeof canvas !== "undefined" && canvas && typeof canvas.height === "number") ? canvas.height : 0;

    // 1. Sword Slash Trails
    for (var si = slashTrails.length - 1; si >= 0; si--) {
        var tr = slashTrails[si];
        if (hasCtx) {
            _combatVfx.drawSlashTrail(ctx, tr, camX, camY, viewW, viewH);
        }
        tr.life -= 1;
        if (tr.life <= 0) {
            slashTrails.splice(si, 1);
        }
    }

    // 2. Enemy Death Pop Rings & Outlined Square Bursts
    var rings = _combatVfx.deathRings;
    for (var ri = rings.length - 1; ri >= 0; ri--) {
        var rg = rings[ri];
        if (hasCtx) {
            _combatVfx.drawDeathRing(ctx, rg, camX, camY, viewW, viewH);
        }
        rg.life -= 1;
        if (rg.life <= 0) {
            rings.splice(ri, 1);
        }
    }

    for (var bi = deathBursts.length - 1; bi >= 0; bi--) {
        var p = deathBursts[bi];
        if (hasCtx) {
            _combatVfx.drawDeathParticle(ctx, p, camX, camY, viewW, viewH);
        }
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.94;
        p.vy = p.vy * 0.96 + p.gravity;
        p.rot += p.vRot;
        p.vRot *= 0.97;
        p.life -= 1;
        if (p.life <= 0) {
            deathBursts.splice(bi, 1);
        }
    }

    // 3. Floating Combat Numbers (always crisp on top)
    for (var di = damageNumbers.length - 1; di >= 0; di--) {
        var dn = damageNumbers[di];
        if (hasCtx) {
            _combatVfx.drawDamageNumber(ctx, dn, camX, camY, viewW, viewH);
        }
        dn.x += dn.vx;
        dn.y += dn.vy;
        dn.vx *= 0.93;
        dn.vy = dn.vy * 0.96 + 0.095;
        dn.life -= 1;
        if (dn.life <= 0) {
            damageNumbers.splice(di, 1);
        }
    }
}

function clearCombatVfx() {
    damageNumbers.length = 0;
    slashTrails.length = 0;
    deathBursts.length = 0;
    _combatVfx.deathRings.length = 0;
    _combatVfx.shake.intensity = 0;
    _combatVfx.shake.durationMs = 0;
}

// Mirror onto window if a headless harness provides a distinct window object
if (typeof window !== "undefined" && window && window !== (typeof globalThis !== "undefined" ? globalThis : null)) {
    window.GameSFX = GameSFX;
    window.damageNumbers = damageNumbers;
    window.slashTrails = slashTrails;
    window.deathBursts = deathBursts;
    window.spawnDamageNumber = spawnDamageNumber;
    window.spawnSlashTrail = spawnSlashTrail;
    window.spawnEnemyDeathBurst = spawnEnemyDeathBurst;
    window.addScreenShake = addScreenShake;
    window.getScreenShakeOffset = getScreenShakeOffset;
    window.updateAndDrawCombatVfx = updateAndDrawCombatVfx;
    window.clearCombatVfx = clearCombatVfx;
}
