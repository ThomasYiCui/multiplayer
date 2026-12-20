// playlist for the bois: https://open.spotify.com/playlist/3i6twnnYkkdmpeNHU91SXZ
var scenes = document.getElementsByClassName('scene');
var scene = "adventure";
var levelTab = 0;
var gemCounter = 0;
var npcs = [];
var dNpcs = [];
var popUps = [];
var eD = 0;
var lastS = "";
var grass = [];
var owns = localStorage.getItem("owned") || "0,0,0,0,0,0,0,0,0,0,0,0,0";
var buy = new Audio("buy.mp3");
gems = parseInt(localStorage.getItem("gems")) || 0;
var version = localStorage.getItem("version") || 1.02;
if(!(version == 1.02)) {
    owns = ownsH.split(",")
    for(var i = owns.length; i < 13; i+=1) {
        owns.push(0)
    }
    alert("Your version is " + version + ". You are upgrading to version 1.02. [This may delete progress or cause unintetional bugs]");
    version = 1.02;
} else {
    owns = owns.split(",")
}
var name = "Thomas";
var slimes = 0;
var guards = 0;
var Goblins = 0;
var ghosts = 0;
var elves = 0;
var yetis = 0;
var slimes2 = 0;
var slimes3 = 0;
var snowmen = 0;
var rockGiants = 0;
var rockPeople = 0;
var allySlimes = 0;
var GoblinBoss = 0;
var swordElves = 0;
var moltenMonsters = 0;
var frameCount = 0;
var orcs = 0;
var kingSlimes = 0;
var allySoldiers = 0;
var quest = "None";
var slimesKilled = 0;
var goblinsKilled = 0;
var ghostsKilled = 0;
var doungensCleared = 0;
var doungenGolbinKilled = 0;
var talking = false;
var talkingTo = "";
var dialougeLayer = 1;
var bandagesT1 = parseInt(localStorage.getItem("bandagesT1")) || 0;
var manaPotionT1 = parseInt(localStorage.getItem("manaPotionT1")) || 0;
var itemCoolDown = 0;
var dialouges = {
    "Gaurd 1": {
        "1": {
            says: "Gaurd: Hello!",
            canSay: [["Hi ", "next"], ["Uh, wrong person.", "exit"]]
        },
        "2": {
            says: "Gaurd: Your a warrior?",
            canSay: [["Yep.", "next"], ["No sorry. Cya.", "exit"]]
        },
        "3": {
            says: "Gaurd: Perfect I could use some help killing those Pesky Slimes.",
            canSay: [["Sure.", "next"], ["Yea no.", "exit"]]
        },
        "4": {
            says: "Gaurd: Thank's just defeat 6 Slimes for me.",
            canSay: [["Got it", "q1"]]
        },
    },
    "Gaurd 2": {
        "1": {
            says: "Gaurd: Hi!",
            canSay: [["Hello.", "next"], ["Goodbye.", "exit"]]
        },
        "2": {
            says: "Gaurd: Your the new and rising warrior right?",
            canSay: [["Yes sirr", "next"], ["No sorry. Cya.", "exit"]]
        },
        "3": {
            says: "Gaurd: Oh well then can you help me with something?",
            canSay: [["Ok, whats the problem?", "next"], ["Sorry, no .", "exit"]]
        },
        "4": {
            says: "Gaurd: I heard the goblins are planning an attack.",
            canSay: [["Oh they are?", "next"], ["Oh, no byee", "exit"]]
        },
        "5": {
            says: "Gaurd: Can ya teach them a lesson",
            canSay: [["Sure thing.", "q2"], ["No they are to strong!", "exit"]]
        },
    },
    "Gaurd 3": {
        "1": {
            says: "Gaurd: Hey.",
            canSay: [["Hey.", "next"], ["Goodbye.", "exit"]]
        },
        "2": {
            says: "Gaurd: Your still here?",
            canSay: [["Yea", "next"], ["No.", "exit"]]
        },
        "3": {
            says: "Gaurd: Oh well then can you help me with something agian?",
            canSay: [["Ok, whats the problem?", "next"], ["Sorry, no.", "exit"]]
        },
        "4": {
            says: "Gaurd: I heard the dungeons are crawling with creatures.",
            canSay: [["oh okay.", "next"], ["Oh, no byee", "exit"]]
        },
        "5": {
            says: "Gaurd: Can ya beat some for me?",
            canSay: [["Sure thing.", "q3"], ["No they are to powerful!", "exit"]]
        },
    }
}
if(name !== "Thomas") {
    alert("Error: Crash, Reason: Unknown, you just incountered a bug we are fixing when you exit out of this your code should disappear sorry for the inconvenience.")
}
var projectiles = [];
var projectileStats = {
    "boltOrb 1": {
        size: 6,
        dmg: 28,
        range: 420,
        decayRate: 420,
        spd: 4.2,
        cost: 18,
        knockback: 3,
        effect: [],
        reload: 65,
    },
    "None": {
        size: 0,
        dmg: 0,
        range: 0,
        decayRate: 100,
        spd: 0,
        cost: 0,
        knockback: 0,
        effect: [],
        reload: 1,
    },
    "minigun": {
        size: 5,
        dmg: 14,
        range: 480,
        decayRate: 480,
        spd: 5.5,
        cost: 6,
        knockback: 1.2,
        effect: [],
        reload: 18,
    },
    "minigun2": {
        size: 7,
        dmg: 32,
        range: 560,
        decayRate: 280,
        spd: 7.5,
        cost: 12,
        knockback: 1.6,
        effect: [],
        reload: 14,
    },
    "minigun3": {
        size: 9,
        dmg: 65,
        range: 680,
        decayRate: 300,
        spd: 9.0,
        cost: 22,
        knockback: 2.0,
        effect: [["fire", 45, 0.35]],
        reload: 11,
    },
    "minigun4": {
        size: 11,
        dmg: 130,
        range: 900,
        decayRate: 300,
        spd: 11.5,
        cost: 38,
        knockback: 2.5,
        effect: [["fire", 75, 0.9]],
        reload: 9,
    },
    "boltOrb 2": {
        size: 14,
        dmg: 280,
        range: 500,
        decayRate: 500,
        spd: 4.5,
        cost: 30,
        knockback: 4,
        effect: [],
        reload: 40,
    },
    "snowball": {
        size: 7,
        dmg: 62,
        range: 520,
        decayRate: 520,
        spd: 7.2,
        cost: 0,
        knockback: 10,
        effect: [],
        reload: 75,
    },
    "snowball2": {
        size: 10,
        dmg: 85,
        range: 700,
        decayRate: 250,
        spd: 8.8,
        cost: 0,
        knockback: 12,
        effect: [],
        reload: 50,
    },
    "decayParticle": {
        size: 5,
        dmg: 0,
        range: 150,
        decayRate: 0,
        spd: 1,
        cost: 0,
        knockback: 0,
        effect: [],
        reload: 1,
    },
    "fireParticle1": {
        size: 5,
        dmg: 6,
        range: 150,
        decayRate: 20,
        spd: 0.3,
        cost: 0,
        knockback: 0.5,
        effect: [["fire", 20, 0.25]],
        reload: 1,
    },
    "fireParticle2": {
        size: 10,
        dmg: 6,
        range: 150,
        decayRate: 20,
        spd: 0.6,
        cost: 0,
        knockback: 1,
        effect: [["fire", 40, 0.2]],
        reload: 1,
    },
    "fireParticle3": {
        size: 15,
        dmg: 4,
        range: 150,
        decayRate: 20,
        spd: 1,
        cost: 0,
        knockback: 1.5,
        effect: [["fire", 60, 0.15]],
        reload: 1,
    },
    "fireBall 1": {
        size: 18,
        dmg: 240,
        range: 650,
        decayRate: 180,
        spd: 7.0,
        cost: 40,
        knockback: 12,
        effect: [["fire", 60, 0.4]],
        reload: 25,
    },
    "elf arrow": {
        size: 15,
        dmg: 130,
        range: 1100,
        decayRate: 240,
        spd: 8.5,
        cost: 0,
        knockback: 11,
        effect: [],
        reload: 25,
    },
    "arrow": {
        size: 7,
        dmg: 16,
        range: 300,
        decayRate: 100,
        spd: 4.5,
        cost: 0,
        knockback: 3,
        effect: [],
        reload: 50,
    },
    "goblin arrow": {
        size: 13,
        dmg: 28,
        range: 640,
        decayRate: 200,
        spd: 6.2,
        cost: 0,
        knockback: 4.5,
        effect: [],
        reload: 70,
    },
    "shaman bolt": {
        size: 9,
        dmg: 34,
        range: 660,
        decayRate: 220,
        spd: 5.2,
        cost: 0,
        knockback: 4.5,
        effect: [],
        reload: 80,
    },
    "frost bolt": {
        size: 11,
        dmg: 78,
        range: 760,
        decayRate: 240,
        spd: 6.0,
        cost: 0,
        knockback: 6.5,
        effect: [],
        reload: 80,
    },
    "spirit orb": {
        size: 12,
        dmg: 148,
        range: 840,
        decayRate: 260,
        spd: 6.4,
        cost: 0,
        knockback: 7.5,
        effect: [],
        reload: 75,
    },
    "lightning": {
        size: 250,
        dmg: 1,
        range: 1,
        decayRate: 0,
        spd: 0,
        cost: 0,
        knockback: 0.01,
        effect: [["lightning", 1, 1]],
        reload: 0,
    },
    "Lightning Ball": {
        size: 0,
        dmg: 0,
        range: 0,
        decayRate: 0,
        spd: 0,
        cost: 0,
        knockback: 0.01,
        effect: [],
        reload: 1,
    },
    "Blue": {
        size: 160,
        dmg: 140,
        range: 1200,
        decayRate: 0,
        spd: 4.5,
        cost: 180,
        knockback: -7,
        effect: [],
        reload: 320,
    },
    "Red": {
        size: 14,
        dmg: 340,
        range: 360,
        decayRate: 0,
        spd: 2.5,
        cost: 110,
        knockback: 8,
        effect: [],
        reload: 220,
    },
    "Purple": {
        size: 95,
        dmg: 1400,
        range: 320,
        decayRate: 0,
        spd: 5.5,
        cost: 280,
        knockback: 4,
        effect: [],
        reload: 420,
    },
    "lightningS": {
        size: 300,
        dmg: 1,
        range: 1,
        decayRate: 1,
        spd: 0,
        cost: 0,
        knockback: 0.01,
        effect: [["lightning", 1, 1]],
        reload: 0,
    },
    "Mana Burst": {
        size: 10,
        dmg: 18,
        range: 600,
        decayRate: 0,
        spd: 5.5,
        cost: 65,
        knockback: 4,
        effect: [],
        reload: 180,
    },
}
