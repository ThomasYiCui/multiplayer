// =========================================================
// LEGACY MANA MINIGUN UPGRADE HELPER (ZEMINIA SPELLS TAB)
// =========================================================

var MINIGUN_TIERS = [
    { id: "minigun",  slot: 1, cost: 300,   label: "Mana Minigun I [300 Gems]",    msg: "Skill Learned" },
    { id: "minigun2", slot: 2, cost: 1200,  label: "Mana Minigun II [1200 Gems]",  msg: "Upgrade Successful" },
    { id: "minigun3", slot: 3, cost: 4000,  label: "Mana Minigun III [4000 Gems]", msg: "Upgrade Successful" },
    { id: "minigun4", slot: 4, cost: 12000, label: "Mana Minigun IV [12000 Gems]", msg: "Upgrade Successful" }
];

function minigunUpgrade() {
    if (typeof player === "undefined" || !player || !Array.isArray(player.spellInventory)) return;
    if (typeof button !== "function" || typeof canvas === "undefined") return;

    var bw = canvas.width / 2 - 35;
    var nextTier = null;
    for (var i = 0; i < MINIGUN_TIERS.length; i++) {
        var t = MINIGUN_TIERS[i];
        if (player.spellInventory.indexOf(t.id) === -1) {
            nextTier = t;
            break;
        }
    }

    if (!nextTier) {
        button(20, 150, bw, 50, [102, 51, 0], function() {
            player.atkE = "minigun4";
            player.reload = 5;
            if (typeof savePlayerSkillState === "function") savePlayerSkillState(player);
            if (typeof GameSFX !== "undefined" && GameSFX && typeof GameSFX.playUpgrade === "function") {
                GameSFX.playUpgrade();
            }
        }, ["Mana Minigun IV [MAXED]", 20]);
        return;
    }

    button(20, 150, bw, 50, [102, 51, 0], function() {
        var curGems = typeof gems !== "undefined" ? gems : 0;
        if (curGems >= nextTier.cost) {
            if (typeof changeGems === "function") changeGems(-nextTier.cost);
            if (typeof popUps !== "undefined" && typeof popUp === "function" && typeof random === "function") {
                popUps.push(new popUp(
                    nextTier.msg,
                    canvas.width / 2 - random(-canvas.width / 3, canvas.width / 3),
                    canvas.height / 2 + random(-canvas.height / 3, canvas.height / 3),
                    40,
                    220
                ));
            }
            if (typeof learnActiveSkill === "function") {
                learnActiveSkill(player, nextTier.id);
            } else {
                player.spellInventory[nextTier.slot] = nextTier.id;
            }
            player.atkE = nextTier.id;
            player.reload = 5;
            if (typeof savePlayerSkillState === "function") savePlayerSkillState(player);
            if (typeof GameSFX !== "undefined" && GameSFX && typeof GameSFX.playUpgrade === "function") {
                GameSFX.playUpgrade();
            }
        }
    }, [nextTier.label, 20]);
}
