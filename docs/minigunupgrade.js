function minigunUpgrade() {
  if(player.spellInventory[1] === "minigun") {
    if(player.spellInventory[2] !== "minigun2") {
        button(20, 150, canvas.width/2 - 35, 50, [102, 51, 0], function() {
            if(gems >= 1200) {
                changeGems(-1200)
                popUps.push(new popUp("Upgrade Successful", canvas.width/2 - random(-canvas.width/3, canvas.width/3), canvas.height/2 + random(-canvas.height/3, canvas.height/3), 40, 220))
                player.atkE = "minigun2";
                player.spellInventory[2] = "minigun2"
                player.reload = 5;
                buy.play();
            }
        }, ["Mana Minigun II [1200 Gems]", 20]);
    } else if(player.spellInventory[3] !== "minigun3") {
        button(20, 150, canvas.width/2 - 35, 50, [102, 51, 0], function() {
            if(gems >= 4000) {
                changeGems(-4000)
                popUps.push(new popUp("Upgrade Successful", canvas.width/2 - random(-canvas.width/3, canvas.width/3), canvas.height/2 + random(-canvas.height/3, canvas.height/3), 40, 220))
                player.atkE = "minigun3";
                player.spellInventory[3] = "minigun3"
                player.reload = 5;
                buy.play();
            }
        }, ["Mana Minigun III [4000 Gems]", 20]);
    } else if(player.spellInventory[4] !== "minigun4") {
        button(20, 150, canvas.width/2 - 35, 50, [102, 51, 0], function() {
            if(gems >= 12000) {
                changeGems(-12000)
                popUps.push(new popUp("Upgrade Successful", canvas.width/2 - random(-canvas.width/3, canvas.width/3), canvas.height/2 + random(-canvas.height/3, canvas.height/3), 40, 220))
                player.atkE = "minigun4";
                player.spellInventory[4] = "minigun4"
                player.reload = 5;
                buy.play();
            }
        }, ["Mana Minigun IV [12000 Gems]", 20]);
    } else if(player.spellInventory[4] === "minigun4") {
        button(20, 150, canvas.width/2 - 35, 50, [102, 51, 0], function() {
            player.atkE = "minigun4";
            player.reload = 5;
            buy.play();
        }, ["Mana Minigun IV [MAXED]", 20]);
    }
  } else {
      button(20, 150, canvas.width/2 - 35, 50, [102, 51, 0], function() {
          if(gems >= 300) {
              changeGems(-300)
              popUps.push(new popUp("Skill Learned", canvas.width/2 - random(-canvas.width/3, canvas.width/3), canvas.height/2 + random(-canvas.height/3, canvas.height/3), 40, 220))
              player.atkE = "minigun";
              player.spellInventory[1] = "minigun"
              player.reload = 5;
              buy.play();
          }
      }, ["Mana Minigun I [300 Gems]", 20]);
  }
}
