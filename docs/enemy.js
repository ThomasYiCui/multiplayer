class Enemy extends Character {
    constructor(x, y, stats = {}, options = {}) {
        super(x, y, {
            maxHp: stats.maxHp || stats.hp || 50,
            hp: stats.hp || 50,
            speed: stats.speed || 100,
            size: stats.size || 18,
            color: stats.color || '#64748b',
            regen: stats.regen || 0
        });

        this.id = options.id || 'enemy_' + Math.random().toString(36).substr(2, 9);
        this.name = stats.name || 'Enemy';
        this.level = options.level || stats.level || 1;
        this.damage = stats.damage || 10;
        this.bloodColor = stats.bloodColor || '#dc2626';
        this.xpReward = stats.xpReward || 20;
        this.goldReward = stats.goldReward || 5;
        this.aggroRadius = stats.aggroRadius || 250;
        this.attackInterval = stats.attackInterval || 1.0;

        // AI & Combat State
        this.r = 0;
        this.attackCooldownTimer = Math.random() * 0.4;
        this.attackSwingTimer = 0;
        this.isAttacking = false;

        // Roaming Anchor
        this.spawnX = x;
        this.spawnY = y;
        this.wanderAngle = Math.random() * Math.PI * 2;
        this.wanderTimer = Math.random() * 2 + 1.5;

        // Visual Network Coordinates
        this.netX = x;
        this.netY = y;

        // Network Snapshot Interpolation Buffer
        this.snapshotBuffer = [];
        this.addSnapshot({ x, y, r: 0, hp: this.hp, maxHp: this.maxHp, time: Date.now() });
    }

    addSnapshot(data) {
        if (this.netX === undefined) {
            this.netX = data.x;
            this.netY = data.y;
        }

        // Handle teleport or initial spawn sync
        if (Math.hypot(data.x - this.netX, data.y - this.netY) > 350) {
            this.netX = data.x;
            this.netY = data.y;
            this.x = data.x;
            this.y = data.y;
            this.knockbackX = 0;
            this.knockbackY = 0;
        }

        const snap = {
            x: data.x,
            y: data.y,
            r: data.r !== undefined ? data.r : this.r,
            hp: data.hp !== undefined ? data.hp : this.hp,
            maxHp: data.maxHp !== undefined ? data.maxHp : this.maxHp,
            isAttacking: data.isAttacking || false,
            isDead: data.isDead || false,
            time: data.time || Date.now()
        };

        this.snapshotBuffer.push(snap);

        const cutoff = Date.now() - 1500;
        while (this.snapshotBuffer.length > 2 && this.snapshotBuffer[0].time < cutoff) {
            this.snapshotBuffer.shift();
        }

        this.targetX = data.x;
        this.targetY = data.y;
        if (data.r !== undefined) this.targetR = data.r;
        if (data.hp !== undefined) this.hp = data.hp;
        if (data.maxHp !== undefined) this.maxHp = data.maxHp;
        this.isAttacking = data.isAttacking || false;
        this.isDead = data.isDead || false;
    }

    applyKnockback(angle, force = 650) {
        // Immediate client-side physical knockback velocity (0ms instant response)
        this.knockbackX = Math.cos(angle) * force;
        this.knockbackY = Math.sin(angle) * force;
    }

    updateNetworkInterpolation(dt, game) {
        // 1. Process physical velocity knockback slide with snappy exponential friction
        if (Math.abs(this.knockbackX) > 2 || Math.abs(this.knockbackY) > 2) {
            this.x += this.knockbackX * dt;
            this.y += this.knockbackY * dt;
            this.netX = this.x;
            this.netY = this.y;
            const friction = Math.pow(0.01, dt);
            this.knockbackX *= friction;
            this.knockbackY *= friction;
            return;
        } else {
            this.knockbackX = 0;
            this.knockbackY = 0;
        }

        const buffer = this.snapshotBuffer;
        if (!buffer || buffer.length === 0) return;

        const ping = (game && game.network && game.network.ping) ? game.network.ping : 35;
        const interpDelay = Math.max(20, Math.min(50, ping * 0.7));
        const renderTime = Date.now() - interpDelay;

        let s0 = null;
        let s1 = null;

        for (let i = buffer.length - 1; i >= 0; i--) {
            if (buffer[i].time <= renderTime) {
                s0 = buffer[i];
                s1 = buffer[i + 1] || null;
                break;
            }
        }

        if (s0 && s1) {
            const timeDelta = s1.time - s0.time;
            const t = timeDelta > 0 ? Math.max(0, Math.min(1, (renderTime - s0.time) / timeDelta)) : 1;

            const targetX = s0.x + (s1.x - s0.x) * t;
            const targetY = s0.y + (s1.y - s0.y) * t;

            const dist = Math.hypot(targetX - this.netX, targetY - this.netY);
            if (dist > 160) {
                this.netX = targetX;
                this.netY = targetY;
            } else {
                const lerpRate = Math.min(1, 20 * dt);
                this.netX += (targetX - this.netX) * lerpRate;
                this.netY += (targetY - this.netY) * lerpRate;
            }

            let diff = (s1.r - s0.r) % (Math.PI * 2);
            if (diff < -Math.PI) diff += Math.PI * 2;
            if (diff > Math.PI) diff -= Math.PI * 2;
            this.r = s0.r + diff * t;
        } else if (s0) {
            const lerpRate = Math.min(1, 20 * dt);
            this.netX += (s0.x - this.netX) * lerpRate;
            this.netY += (s0.y - this.netY) * lerpRate;
            let diff = (s0.r - this.r) % (Math.PI * 2);
            if (diff < -Math.PI) diff += Math.PI * 2;
            if (diff > Math.PI) diff -= Math.PI * 2;
            this.r += diff * Math.min(1, 20 * dt);
        }

        this.x = this.netX;
        this.y = this.netY;
    }

    onServerDamaged(damage, newHp, pushAngle, pushForce, attackerId, game) {
        this.hp = newHp;
        this.hitFlash = 0.2;
        this.hitCooldown = 0.25;

        const isSelfAttacker = (game && game.selfId && attackerId === game.selfId);
        if (!isSelfAttacker) {
            if (game && game.spawnDamageCounter) {
                game.spawnDamageCounter(this.x, this.y - this.size - 18, damage, '#ef4444');
            }

            const angle = pushAngle !== undefined ? pushAngle : Math.random() * Math.PI * 2;
            const force = pushForce || 650;
            this.applyKnockback(angle, force);

            if (game && game.spawnBlood) {
                game.spawnBlood(this.x, this.y, this.bloodColor, newHp <= 0 ? 26 : 10, angle, newHp <= 0);
            }
        }

        if (this.hp <= 0) {
            this.isDead = true;
        }
    }

    // Static Factory to instantiate specific enemy types
    static create(type = 'Goblin', x = 0, y = 0, options = {}) {
        const t = (type || '').toLowerCase();
        switch (t) {
            case 'slime':
                return typeof Slime !== 'undefined' ? new Slime(x, y, options) : new Enemy(x, y, { name: 'Slime', hp: 40, color: '#10b981', bloodColor: '#059669', size: 17, speed: 130, damage: 8 }, options);
            case 'goblin':
                return typeof Goblin !== 'undefined' ? new Goblin(x, y, options) : new GoblinEnemy(x, y, options);
            case 'skeleton':
                return typeof Skeleton !== 'undefined' ? new Skeleton(x, y, options) : new SkeletonEnemy(x, y, options);
            case 'orc':
                return typeof Orc !== 'undefined' ? new Orc(x, y, options) : new OrcEnemy(x, y, options);
            default:
                return new Enemy(x, y, { name: 'Monster', hp: 50 }, options);
        }
    }

    takeDamage(amount, attacker, contactX, contactY, game) {
        if (this.hp <= 0 || this.isDead || this.hitCooldown > 0) return;

        this.hp = Math.max(0, this.hp - amount);
        this.hitCooldown = 0.25;
        this.hitFlash = 0.2;

        const pushAngle = attacker ? Math.atan2(this.y - attacker.y, this.x - attacker.x) : Math.random() * Math.PI * 2;

        // Spawn Damage Counter
        if (game && game.spawnDamageCounter) {
            game.spawnDamageCounter(this.x, this.y - this.size - 18, amount, '#ef4444');
        }

        if (this.hp <= 0) {
            this.isDead = true;
            if (game && game.spawnBlood) {
                game.spawnBlood(contactX || this.x, contactY || this.y, this.bloodColor, 26, pushAngle, true);
            }

            // Reward Player on Defeat
            if (attacker) {
                if (attacker.xp !== undefined) {
                    attacker.xp += this.xpReward;
                    const neededXp = attacker.maxXp || (attacker.level * 100);
                    if (attacker.xp >= neededXp) {
                        attacker.level = (attacker.level || 1) + 1;
                        attacker.xp -= neededXp;
                        attacker.maxXp = attacker.level * 100;
                        attacker.maxHp += 20;
                        attacker.hp = attacker.maxHp;
                    }
                }
                if (attacker.gold !== undefined) {
                    attacker.gold += this.goldReward;
                }
            }
        } else {
            // Apply Physical Knockback
            this.applyKnockback(pushAngle, 650);

            if (game && game.spawnBlood) {
                game.spawnBlood(contactX || this.x, contactY || this.y, this.bloodColor, 10, pushAngle, false);
            }

            if (this.onHitStun) {
                this.onHitStun();
            }
        }
    }

    getNearestPlayer(game) {
        let nearest = null;
        let minDist = Infinity;

        if (game && game.players) {
            for (const pid in game.players) {
                const p = game.players[pid];
                if (p.hp <= 0 || p.isDead) continue;
                const dist = Math.hypot(p.x - this.x, p.y - this.y);
                if (dist < minDist) {
                    minDist = dist;
                    nearest = p;
                }
            }
        }
        return { player: nearest, dist: minDist };
    }

    resolveWallCollisions(game) {
        if (game && game.walls && Array.isArray(game.walls)) {
            for (const wall of game.walls) {
                wall.resolveCollision(this);
            }
        }
    }

    update(dt, game) {
        if (this.isDead || this.hp <= 0) return;

        if (this.attackCooldownTimer > 0) this.attackCooldownTimer -= dt;
        if (this.attackSwingTimer > 0) this.attackSwingTimer -= dt;

        if (game && !game.isOffline) {
            // Online multiplayer: smooth snapshot interpolation + visual impulse offset
            this.updateHealth(dt);
            this.updateNetworkInterpolation(dt, game);
        } else {
            // Offline solo mode: local physics & AI execution
            this.updateGeneral(dt);
            const { player, dist } = this.getNearestPlayer(game);
            this.updateAI(dt, game, player, dist);
        }

        this.resolveWallCollisions(game);
    }

    // Default AI Behavior: Chase player or roam near spawn anchor
    updateAI(dt, game, player, dist) {
        if (player && dist <= this.aggroRadius) {
            this.r = Math.atan2(this.y - player.y, this.x - player.x);
            const playerRadius = player.size || 20;
            const contactDist = this.size + playerRadius;
            const stopDist = contactDist - 4;

            if (dist > stopDist) {
                const angle = Math.atan2(player.y - this.y, player.x - this.x);
                const currentSpeed = this.isAttacking ? this.speed * 0.4 : this.speed;
                this.x += Math.cos(angle) * currentSpeed * dt;
                this.y += Math.sin(angle) * currentSpeed * dt;
            }

            if (dist <= contactDist && this.attackCooldownTimer <= 0) {
                this.attackCooldownTimer = this.attackInterval;
                this.isAttacking = true;
                this.attackSwingTimer = 0.35;
                if (player.takeDamage) {
                    player.takeDamage(this.damage, this, this.x, this.y, game);
                }
            }
        } else {
            this.isAttacking = false;
            this.wanderTimer -= dt;
            if (this.wanderTimer <= 0) {
                this.wanderAngle = Math.random() * Math.PI * 2;
                this.wanderTimer = Math.random() * 3 + 1.5;
            }
            const distFromSpawn = Math.hypot(this.x - this.spawnX, this.y - this.spawnY);
            if (distFromSpawn > 250) {
                this.wanderAngle = Math.atan2(this.spawnY - this.y, this.spawnX - this.x);
            }
            this.x += Math.cos(this.wanderAngle) * (this.speed * 0.45) * dt;
            this.y += Math.sin(this.wanderAngle) * (this.speed * 0.45) * dt;
            this.r = this.wanderAngle + Math.PI;
        }

        if (this.attackSwingTimer <= 0) {
            this.isAttacking = false;
        }
    }

    display(ctx, game) {
        if (this.isDead || this.hp <= 0) return;

        ctx.save();

        // 1. Health bar & Nameplate
        this.drawNameplate(ctx);

        // 2. Enemy Attack Visuals
        if (this.drawAttack) {
            this.drawAttack(ctx, game);
        }

        // 3. Enemy Body
        if (this.drawBody) {
            this.drawBody(ctx, game);
        } else {
            this.drawDefaultBody(ctx);
        }

        // 4. Debug Hitbox & Attack Range Indicators
        if (game && game.showHitboxes) {
            ctx.save();
            const playerRadius = 20;
            const contactDist = this.size + playerRadius;

            // Attack Reach Circle (Dashed Red - triggers damage when player touches this line)
            ctx.strokeStyle = 'rgba(239, 68, 68, 0.7)';
            ctx.fillStyle = 'rgba(239, 68, 68, 0.05)';
            ctx.lineWidth = 1.5;
            ctx.setLineDash([4, 4]);
            ctx.beginPath();
            ctx.arc(this.x, this.y, contactDist, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.setLineDash([]);

            // Outer Dashed Neon Cyan Ring
            ctx.strokeStyle = '#06b6d4';
            ctx.lineWidth = 2;
            ctx.setLineDash([3, 3]);
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.size + 4, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);

            // Solid Body Collision Boundary (Neon Green)
            ctx.strokeStyle = '#22c55e';
            ctx.fillStyle = 'rgba(34, 197, 94, 0.28)';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            // Center crosshair
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(this.x - 6, this.y);
            ctx.lineTo(this.x + 6, this.y);
            ctx.moveTo(this.x, this.y - 6);
            ctx.lineTo(this.x, this.y + 6);
            ctx.stroke();

            // Information badge below enemy
            ctx.font = 'bold 9px monospace';
            ctx.fillStyle = '#38bdf8';
            ctx.textAlign = 'center';
            ctx.fillText(`HITBOX: ${this.size}px | ATK CONTACT: ${contactDist}px`, this.x, this.y + contactDist + 12);

            ctx.restore();
        }

        ctx.restore();
    }

    drawNameplate(ctx) {
        const barWidth = Math.max(44, this.size * 2.2);
        const barHeight = 6;
        const barX = this.x - barWidth / 2;
        const barY = this.y - this.size - 22;

        // Dark glass background card
        ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
        ctx.strokeStyle = 'rgba(51, 65, 85, 0.7)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(barX - 4, barY - 14, barWidth + 8, barHeight + 18, 4);
        ctx.fill();
        ctx.stroke();

        // Level + Name label
        const isElite = this.name.includes('Orc') || this.name.includes('Berserker');
        ctx.font = 'bold 9.5px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';

        // Name text
        ctx.fillStyle = isElite ? '#fbbf24' : '#f8fafc';
        ctx.shadowColor = 'rgba(0,0,0,0.8)';
        ctx.shadowBlur = 3;
        ctx.fillText(`Lv.${this.level || 1} ${this.name}`, this.x, barY - 3);
        ctx.shadowBlur = 0;

        // HP Bar Track
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(barX, barY, barWidth, barHeight);

        // HP Bar Fill with dynamic color gradient
        const hpRatio = Math.max(0, Math.min(1, this.hp / this.maxHp));
        if (hpRatio > 0) {
            const hpGrad = ctx.createLinearGradient(barX, 0, barX + barWidth, 0);
            if (hpRatio > 0.5) {
                hpGrad.addColorStop(0, '#10b981');
                hpGrad.addColorStop(1, '#34d399');
            } else if (hpRatio > 0.25) {
                hpGrad.addColorStop(0, '#d97706');
                hpGrad.addColorStop(1, '#fbbf24');
            } else {
                hpGrad.addColorStop(0, '#b91c1c');
                hpGrad.addColorStop(1, '#ef4444');
            }
            ctx.fillStyle = hpGrad;
            ctx.fillRect(barX, barY, barWidth * hpRatio, barHeight);
        }

        // HP Bar Border
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1;
        ctx.strokeRect(barX, barY, barWidth, barHeight);
    }

    drawDefaultBody(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);

        // Soft shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
        ctx.beginPath();
        ctx.ellipse(0, this.size * 0.9, this.size * 0.9, this.size * 0.35, 0, 0, Math.PI * 2);
        ctx.fill();

        if (this.hitFlash > 0) {
            ctx.fillStyle = '#ef4444';
            ctx.shadowColor = '#ef4444';
            ctx.shadowBlur = 12;
        } else {
            const grad = ctx.createRadialGradient(-this.size * 0.3, -this.size * 0.3, this.size * 0.1, 0, 0, this.size);
            grad.addColorStop(0, '#94a3b8');
            grad.addColorStop(1, '#475569');
            ctx.fillStyle = grad;
            ctx.shadowBlur = 0;
        }
        ctx.beginPath();
        ctx.arc(0, 0, this.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
    }
}

// Built-in Themed Enemy Subclasses
class GoblinEnemy extends Enemy {
    constructor(x, y, options = {}) {
        super(x, y, {
            name: "Goblin",
            hp: 60,
            maxHp: 60,
            speed: 150,
            size: 16,
            damage: 12,
            color: "#22c55e",
            bloodColor: "#15803d",
            xpReward: 35,
            goldReward: 12,
            aggroRadius: 280,
            attackInterval: 0.9
        }, options);
        this.animTimer = Math.random() * 5;
    }

    drawBody(ctx) {
        this.animTimer = (this.animTimer || 0) + 0.05;
        const breath = Math.sin(this.animTimer) * 0.6;

        ctx.save();
        ctx.translate(this.x, this.y);

        // Ground shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
        ctx.beginPath();
        ctx.ellipse(0, this.size * 0.95, this.size * 0.85, this.size * 0.35, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.rotate(this.r + Math.PI);

        // 1. Hands & Weapon (Under / Side)
        // Left hand holding dagger
        ctx.save();
        ctx.translate(this.size * 0.7, this.size * 0.6 + breath);
        // Dagger blade
        ctx.fillStyle = '#cbd5e1';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(12, -2);
        ctx.lineTo(16, 2);
        ctx.lineTo(0, 4);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 1;
        ctx.stroke();
        // Dagger hilt
        ctx.fillStyle = '#78350f';
        ctx.fillRect(-4, -1, 5, 5);
        // Goblin green hand
        ctx.fillStyle = '#16a34a';
        ctx.beginPath();
        ctx.arc(0, 1.5, 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Right hand
        ctx.fillStyle = '#16a34a';
        ctx.beginPath();
        ctx.arc(this.size * 0.7, -this.size * 0.6 - breath, 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1;
        ctx.stroke();

        // 2. Large Pointy Goblin Ears
        ctx.fillStyle = '#15803d';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.8;

        // Top Ear
        ctx.beginPath();
        ctx.moveTo(-2, -this.size * 0.6);
        ctx.quadraticCurveTo(-14, -this.size * 1.5, -4, -this.size * 0.2);
        ctx.fill();
        ctx.stroke();
        // Inner Ear highlight
        ctx.fillStyle = '#86efac';
        ctx.beginPath();
        ctx.moveTo(-3, -this.size * 0.6);
        ctx.quadraticCurveTo(-10, -this.size * 1.2, -4, -this.size * 0.35);
        ctx.fill();

        // Bottom Ear
        ctx.fillStyle = '#15803d';
        ctx.beginPath();
        ctx.moveTo(-2, this.size * 0.6);
        ctx.quadraticCurveTo(-14, this.size * 1.5, -4, this.size * 0.2);
        ctx.fill();
        ctx.stroke();
        // Inner Ear highlight
        ctx.fillStyle = '#86efac';
        ctx.beginPath();
        ctx.moveTo(-3, this.size * 0.6);
        ctx.quadraticCurveTo(-10, this.size * 1.2, -4, this.size * 0.35);
        ctx.fill();

        // 3. Goblin Head / Body
        if (this.hitFlash > 0) {
            ctx.fillStyle = '#ef4444';
            ctx.shadowColor = '#ef4444';
            ctx.shadowBlur = 12;
        } else {
            const headGrad = ctx.createRadialGradient(2, 0, 2, 0, 0, this.size);
            headGrad.addColorStop(0, '#4ade80');
            headGrad.addColorStop(0.65, '#22c55e');
            headGrad.addColorStop(1, '#15803d');
            ctx.fillStyle = headGrad;
            ctx.shadowBlur = 0;
        }

        ctx.beginPath();
        ctx.arc(0, 0, this.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2.2;
        ctx.stroke();

        // 4. Leather Helmet / Strap
        ctx.fillStyle = '#78350f';
        ctx.beginPath();
        ctx.arc(-this.size * 0.2, 0, this.size * 0.85, Math.PI * 0.45, Math.PI * 1.55);
        ctx.fill();
        ctx.strokeStyle = '#451a03';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // 5. Glowing Amber Eyes
        ctx.fillStyle = '#fef08a';
        ctx.shadowColor = '#eab308';
        ctx.shadowBlur = 6;
        ctx.beginPath();
        ctx.ellipse(this.size * 0.45, -4.5, 3.2, 2, Math.PI / 8, 0, Math.PI * 2);
        ctx.ellipse(this.size * 0.45, 4.5, 3.2, 2, -Math.PI / 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;

        // Slit pupils
        ctx.fillStyle = '#713f12';
        ctx.beginPath();
        ctx.ellipse(this.size * 0.5, -4.5, 1.2, 1.8, 0, 0, Math.PI * 2);
        ctx.ellipse(this.size * 0.5, 4.5, 1.2, 1.8, 0, 0, Math.PI * 2);
        ctx.fill();

        // 6. Jagged Tooth Smirk
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(this.size * 0.65, -3);
        ctx.lineTo(this.size * 0.75, 0);
        ctx.lineTo(this.size * 0.65, 3);
        ctx.stroke();

        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.moveTo(this.size * 0.7, -1);
        ctx.lineTo(this.size * 0.85, 0);
        ctx.lineTo(this.size * 0.7, 1);
        ctx.fill();

        ctx.restore();
    }
}

class SkeletonEnemy extends Enemy {
    constructor(x, y, options = {}) {
        super(x, y, {
            name: "Skeleton",
            hp: 85,
            maxHp: 85,
            speed: 110,
            size: 18,
            damage: 16,
            color: "#e2e8f0",
            bloodColor: "#94a3b8",
            xpReward: 50,
            goldReward: 20,
            aggroRadius: 300,
            attackInterval: 1.2
        }, options);
        this.animTimer = Math.random() * 5;
    }

    drawBody(ctx) {
        this.animTimer = (this.animTimer || 0) + 0.04;
        const flamePulse = Math.sin(this.animTimer * 2) * 1.5;

        ctx.save();
        ctx.translate(this.x, this.y);

        // Dark ghostly ground shadow
        ctx.fillStyle = 'rgba(15, 23, 42, 0.4)';
        ctx.beginPath();
        ctx.ellipse(0, this.size * 0.95, this.size * 0.9, this.size * 0.38, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.rotate(this.r + Math.PI);

        // 1. Rusty Ancient Longsword in Hand
        ctx.save();
        ctx.translate(this.size * 0.65, this.size * 0.65);
        // Rusty Blade
        const swordGrad = ctx.createLinearGradient(0, 0, 20, 0);
        swordGrad.addColorStop(0, '#94a3b8');
        swordGrad.addColorStop(0.7, '#64748b');
        swordGrad.addColorStop(1, '#b45309');
        ctx.fillStyle = swordGrad;
        ctx.beginPath();
        ctx.moveTo(0, -2);
        ctx.lineTo(18, -2);
        ctx.lineTo(23, 0);
        ctx.lineTo(18, 2);
        ctx.lineTo(0, 2);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 1;
        ctx.stroke();
        // Crossguard
        ctx.fillStyle = '#475569';
        ctx.fillRect(-2, -5, 3, 10);
        // Bone skeletal hand
        ctx.fillStyle = '#e2e8f0';
        ctx.beginPath();
        ctx.arc(0, 0, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // 2. Bone Skull Body
        if (this.hitFlash > 0) {
            ctx.fillStyle = '#ef4444';
            ctx.shadowColor = '#ef4444';
            ctx.shadowBlur = 12;
        } else {
            const skullGrad = ctx.createRadialGradient(0, 0, 3, 0, 0, this.size);
            skullGrad.addColorStop(0, '#f8fafc');
            skullGrad.addColorStop(0.7, '#cbd5e1');
            skullGrad.addColorStop(1, '#94a3b8');
            ctx.fillStyle = skullGrad;
            ctx.shadowBlur = 0;
        }

        // Cranium shape
        ctx.beginPath();
        ctx.arc(0, 0, this.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 2.2;
        ctx.stroke();

        // 3. Cracked Brow Suture Texture
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(-this.size * 0.5, -this.size * 0.3);
        ctx.lineTo(-this.size * 0.2, -this.size * 0.1);
        ctx.lineTo(-this.size * 0.35, this.size * 0.1);
        ctx.stroke();

        // 4. Hollow Eye Sockets
        ctx.fillStyle = '#090d16';
        ctx.beginPath();
        ctx.ellipse(this.size * 0.35, -5.5, 3.8, 3.2, 0.1, 0, Math.PI * 2);
        ctx.ellipse(this.size * 0.35, 5.5, 3.8, 3.2, -0.1, 0, Math.PI * 2);
        ctx.fill();

        // 5. Ghostly Glowing Cyan Souls inside Sockets
        ctx.fillStyle = '#38bdf8';
        ctx.shadowColor = '#06b6d4';
        ctx.shadowBlur = 8 + flamePulse;
        ctx.beginPath();
        ctx.arc(this.size * 0.42, -5.5, 1.8, 0, Math.PI * 2);
        ctx.arc(this.size * 0.42, 5.5, 1.8, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(this.size * 0.45, -5.5, 0.8, 0, Math.PI * 2);
        ctx.arc(this.size * 0.45, 5.5, 0.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;

        // 6. Nasal Cavity & Teeth Grid
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.moveTo(this.size * 0.6, -1.8);
        ctx.lineTo(this.size * 0.72, 0);
        ctx.lineTo(this.size * 0.6, 1.8);
        ctx.closePath();
        ctx.fill();

        // Teeth
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(this.size * 0.78, -4);
        ctx.lineTo(this.size * 0.78, 4);
        ctx.moveTo(this.size * 0.88, -3);
        ctx.lineTo(this.size * 0.88, 3);
        ctx.stroke();

        ctx.restore();
    }
}

class OrcEnemy extends Enemy {
    constructor(x, y, options = {}) {
        super(x, y, {
            name: "Orc Berserker",
            hp: 170,
            maxHp: 170,
            speed: 85,
            size: 26,
            damage: 28,
            color: "#065f46",
            bloodColor: "#991b1b",
            xpReward: 120,
            goldReward: 60,
            aggroRadius: 320,
            attackInterval: 1.5
        }, options);
        this.animTimer = Math.random() * 5;
    }

    drawBody(ctx) {
        this.animTimer = (this.animTimer || 0) + 0.04;
        const stomp = Math.sin(this.animTimer * 2) * 0.8;

        ctx.save();
        ctx.translate(this.x, this.y);

        // Heavy dark shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
        ctx.beginPath();
        ctx.ellipse(0, this.size * 0.95, this.size * 1.1, this.size * 0.45, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.rotate(this.r + Math.PI);

        // 1. Giant Dual-Bladed Battleaxe
        ctx.save();
        ctx.translate(this.size * 0.7, this.size * 0.85 + stomp);
        ctx.rotate(0.3);

        // Long wooden shaft
        ctx.fillStyle = '#78350f';
        ctx.fillRect(-6, -2, 34, 4);
        ctx.strokeStyle = '#451a03';
        ctx.lineWidth = 1;
        ctx.strokeRect(-6, -2, 34, 4);

        // Huge Curved Axe Head (Steel with blood stains)
        const axeGrad = ctx.createLinearGradient(12, -14, 24, 14);
        axeGrad.addColorStop(0, '#94a3b8');
        axeGrad.addColorStop(0.5, '#475569');
        axeGrad.addColorStop(1, '#64748b');
        ctx.fillStyle = axeGrad;

        ctx.beginPath();
        ctx.moveTo(14, -14);
        ctx.quadraticCurveTo(28, -8, 22, 0);
        ctx.quadraticCurveTo(28, 8, 14, 14);
        ctx.lineTo(16, 4);
        ctx.lineTo(16, -4);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.8;
        ctx.stroke();

        // Blood spatter on axe edge
        ctx.fillStyle = 'rgba(185, 28, 28, 0.85)';
        ctx.beginPath();
        ctx.arc(22, -4, 2.5, 0, Math.PI * 2);
        ctx.arc(24, 2, 2, 0, Math.PI * 2);
        ctx.fill();

        // Heavy Orc green hand with iron spiked bracer
        ctx.fillStyle = '#334155';
        ctx.fillRect(-2, -4, 7, 8);
        ctx.fillStyle = '#065f46';
        ctx.beginPath();
        ctx.arc(1, 0, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // 2. Heavy Orc Muscular Body
        if (this.hitFlash > 0) {
            ctx.fillStyle = '#ef4444';
            ctx.shadowColor = '#ef4444';
            ctx.shadowBlur = 16;
        } else {
            const orcGrad = ctx.createRadialGradient(2, 0, 4, 0, 0, this.size * 1.1);
            orcGrad.addColorStop(0, '#059669');
            orcGrad.addColorStop(0.65, '#047857');
            orcGrad.addColorStop(1, '#064e3b');
            ctx.fillStyle = orcGrad;
            ctx.shadowBlur = 0;
        }

        ctx.beginPath();
        ctx.arc(0, 0, this.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#022c22';
        ctx.lineWidth = 3;
        ctx.stroke();

        // 3. Spiked Leather Harness across chest
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, this.size * 0.78, Math.PI * 0.6, Math.PI * 1.4);
        ctx.stroke();

        // Iron Ring Buckle
        ctx.fillStyle = '#cbd5e1';
        ctx.beginPath();
        ctx.arc(-this.size * 0.4, 0, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // 4. Crimson War Paint Slashing
        ctx.fillStyle = 'rgba(220, 38, 38, 0.8)';
        ctx.beginPath();
        ctx.moveTo(this.size * 0.2, -10);
        ctx.lineTo(this.size * 0.65, -8);
        ctx.lineTo(this.size * 0.35, -5);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(this.size * 0.2, 10);
        ctx.lineTo(this.size * 0.65, 8);
        ctx.lineTo(this.size * 0.35, 5);
        ctx.fill();

        // 5. Giant Ivory Tusks
        ctx.fillStyle = '#fef08a';
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 1.8;

        // Top Tusk
        ctx.beginPath();
        ctx.moveTo(this.size * 0.5, -9);
        ctx.quadraticCurveTo(this.size * 1.15, -13, this.size * 0.65, -4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Bottom Tusk
        ctx.beginPath();
        ctx.moveTo(this.size * 0.5, 9);
        ctx.quadraticCurveTo(this.size * 1.15, 13, this.size * 0.65, 4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // 6. Fierce Glowing Crimson Eyes
        ctx.fillStyle = '#ef4444';
        ctx.shadowColor = '#dc2626';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.ellipse(this.size * 0.4, -6.5, 3.8, 2.4, Math.PI / 10, 0, Math.PI * 2);
        ctx.ellipse(this.size * 0.4, 6.5, 3.8, 2.4, -Math.PI / 10, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(this.size * 0.45, -6.5, 1.2, 0, Math.PI * 2);
        ctx.arc(this.size * 0.45, 6.5, 1.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;

        ctx.restore();
    }
}
