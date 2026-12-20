














































// makes it more like javascript
var gems = 0;
var canvas = document.getElementById("canvi");
var ctx = canvas.getContext("2d");
canvas.width = window.innerWidth;
canvas.height = window.innerHeight;
var mouseX = 0;
var mouseY = 0;
var dragged = false;
var clicked = false;
var mouseJustPressed = false;
var mouseJustReleased = false;
var keys = [];
var frameDt = 0.01;
var _lastFramePerf = (typeof performance !== "undefined" ? performance.now() : Date.now());
var skillTreeOpen = false;

canvas.addEventListener("mousemove", function(e) {
    var cRect = canvas.getBoundingClientRect();
    mouseX = Math.round(e.clientX - cRect.left);
    mouseY = Math.round(e.clientY - cRect.top);
});
canvas.addEventListener("mousedown", function(e) {
    dragged = true;
    mouseJustPressed = true;
}, false);
canvas.addEventListener("mouseup", function(e) {
    mouseJustReleased = true;
    if(dragged === true) {
        clicked = true;
        dragged = false;
    }
}, false);
window.addEventListener("keydown", keysPressed, false);
window.addEventListener("keyup", keysReleased, false);
window.addEventListener("resize", function() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
});
// change and save gems
function changeGems(add) {
    gems+=add;
    localStorage.setItem("gems", parseInt(gems));
};
function keysPressed(e) {
    // 1. Settings modal handles live keybind rebinding & [Esc] first!
    if(typeof handleSettingsKeyDown === "function" && handleSettingsKeyDown(e)) {
        return;
    }
    // 2. Social chat/emote/journal/trade handles typing & social hotkeys next!
    if(typeof handleSocialKeyDown === "function" && handleSocialKeyDown(e)) {
        return;
    }
    var socialBlocked = (typeof isSocialModalBlocking === "function" && isSocialModalBlocking()) ||
        (typeof isSettingsBlocking === "function" && isSettingsBlocking()) ||
        (typeof isClassSelectOpen === "function" && isClassSelectOpen());
    var invKey = typeof getKeybindCode === "function" ? getKeybindCode("inventory") : 73;
    var skKey = typeof getKeybindCode === "function" ? getKeybindCode("skills") : 75;
    var mapKey = typeof getKeybindCode === "function" ? getKeybindCode("map") : 9;
    // store an entry for every key pressed
    if(!socialBlocked && e.keyCode === invKey && !keys[invKey] && typeof inventoryOpen !== "undefined") {
        if(inventoryOpen && typeof cancelInventoryDrag === "function") cancelInventoryDrag();
        inventoryOpen = !inventoryOpen;
        if(inventoryOpen) { skillTreeOpen = false; if(typeof mapOpen !== "undefined") mapOpen = false; }
    }
    if(!socialBlocked && e.keyCode === skKey && !keys[skKey]) {
        if(inventoryOpen && typeof cancelInventoryDrag === "function") cancelInventoryDrag();
        inventoryOpen = false;
        if(typeof mapOpen !== "undefined") mapOpen = false;
        skillTreeOpen = !skillTreeOpen;
    }
    if(!socialBlocked && e.keyCode === mapKey && !keys[mapKey] && typeof mapOpen !== "undefined") {
        if(inventoryOpen && typeof cancelInventoryDrag === "function") cancelInventoryDrag();
        inventoryOpen = false;
        skillTreeOpen = false;
        mapOpen = !mapOpen;
    }
    if(e.keyCode === 27) {
        if(typeof settingsOpen !== "undefined" && settingsOpen) {
            settingsOpen = false;
        } else if(typeof spellEquipPopupOpen !== "undefined" && spellEquipPopupOpen) {
            spellEquipPopupOpen = false;
        } else if(typeof mapOpen !== "undefined" && mapOpen) {
            mapOpen = false;
        } else if(skillTreeOpen) {
            skillTreeOpen = false;
        } else if(typeof inventoryOpen !== "undefined" && inventoryOpen) {
            if(typeof cancelInventoryDrag === "function") cancelInventoryDrag();
            inventoryOpen = false;
        } else if(typeof scene === "string" && (scene === "spellbook" || scene === "merchant" || scene === "storage" || scene === "skillShop" || scene === "shop" || scene === "enchant" || scene === "swordShop")) {
            scene = (scene === "spellbook" && typeof lastS === "string" && lastS) ? lastS : "adventure";
        }
    }
    keys[e.keyCode] = true;
    e.preventDefault();
}
function keysReleased(e) {
    // mark keys that were released
    keys[e.keyCode] = false;
}
function cos(r) {
    return Math.cos(r);
}
function sin(r) {
    return Math.sin(r);
}
function atan2(y, x) {
    return Math.atan2(y, x);
}
function round(num) {
    return Math.round(num);
}
function random(min, max) {
  return min + Math.random(0, 1) * (max - min);
}
function dist(x, y, x2, y2) {
    var a = x - x2;
    var b = y - y2;
    return Math.sqrt(a * a + b * b);
}
function text(txt, x, y, size) {
    ctx.font = size + "px Arial";
    ctx.fillText(txt, x, y);
}
function fill(r, g, b, a) {
    if(a === undefined) {
        a = 1;
    }
    ctx.fillStyle = "rgba(" + r + ", " + g + ", " + b + ", " + a + ")";
}
function stroke(r, g, b, a) {
    if(a == undefined) {
        a = 1;
    }
    ctx.strokeStyle = "rgb(" + r + ", " + g + ", " + b + "," + a + ")";
}
function rect(x, y, w, h, r) {
    ctx.save();
    ctx.translate(x, y)
    ctx.rotate(r);
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
}
function strokeWeight(s) {
    ctx.lineWidth = s;
}
function line(x1, y1, x2, y2) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2)
    ctx.stroke();
}
function eRect(x, y, w, h, col) {
    ctx.beginPath();
    stroke(col[0], col[1], col[2]);
    ctx.rect(x, y, w, h);
    ctx.stroke();
}
function start() {
    var myVar = setInterval(draw, 1);
}
function textAlign(align) {
    ctx.textAlign = align;
}
function lerp(a, b, t) {
    return a + (b - a) * t;
}
function dist2(a, b, d) {
    return (a - b) > -d && (a - b) < d;
}
function ellipse(x, y, radiusX, radiusY, rotation) {
    ctx.beginPath();
    ctx.ellipse(x, y, radiusX, radiusY, rotation, 0, 2 * Math.PI);
    ctx.fill();
}
function arc(x, y, radiusX, radiusY, start, end) {
    ctx.beginPath();
    ctx.ellipse(x, y, radiusX, radiusY, 0, start, end);
    ctx.fill();
}
function eArc(x, y, radiusX, radiusY, start, end) {
    ctx.beginPath();
    ctx.ellipse(x, y, radiusX, radiusY, 0, start, end);
    ctx.stroke();
}
function eEllipse(x, y, radiusX, radiusY, rotation) {
    ctx.beginPath();
    ctx.ellipse(x, y, radiusX, radiusY, rotation, 0, 2 * Math.PI);
    ctx.stroke();
}
function triangle(x1, y1, x2, y2, x3, y3) {
    // the triangle
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.lineTo(x3, y3);
    ctx.closePath();
    ctx.fill()
};
function constrain(num, m, ma) {
    if(num < m) {
        num = m;
    } else if(num > ma) {
        num = ma;
    }
    return num;
}

// Tick-rate-invariant continuous-time exponential damping (exact parity with server/server.js)
function stepVelocityAnalytical(ent, stepUnits) {
    if (!ent || stepUnits <= 0) return;
    var w = (ent.weight !== undefined && ent.weight !== null) ? ent.weight : 0.95;
    if (Math.abs(ent.aX) < 0.001 && Math.abs(ent.aY) < 0.001) {
        ent.aX = 0;
        ent.aY = 0;
        return;
    }
    if (w <= 0.001) {
        ent.aX = 0;
        ent.aY = 0;
        return;
    }
    if (w >= 0.9999) {
        ent.x += ent.aX * stepUnits;
        ent.y += ent.aY * stepUnits;
        return;
    }
    var damp = Math.pow(w, stepUnits);
    var factor = (1 - damp) / (-Math.log(w));
    ent.x += ent.aX * factor;
    ent.y += ent.aY * factor;
    ent.aX *= damp;
    ent.aY *= damp;
}

function projectVelocityAnalytical(x, y, aX, aY, w, stepUnits) {
    if (stepUnits <= 0) return { x: x, y: y, aX: aX, aY: aY };
    if (w === undefined || w === null) w = 0.95;
    if (w <= 0.001 || (Math.abs(aX) < 0.001 && Math.abs(aY) < 0.001)) {
        return { x: x, y: y, aX: 0, aY: 0 };
    }
    if (w >= 0.9999) {
        return { x: x + aX * stepUnits, y: y + aY * stepUnits, aX: aX, aY: aY };
    }
    var damp = Math.pow(w, stepUnits);
    var factor = (1 - damp) / (-Math.log(w));
    return {
        x: x + aX * factor,
        y: y + aY * factor,
        aX: aX * damp,
        aY: aY * damp
    };
}
