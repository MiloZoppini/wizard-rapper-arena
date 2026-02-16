// Player class - handles movement, physics, health, rendering
class Player {
    constructor(id, character, spawnX, spawnY, controls) {
        this.id = id;
        this.character = character;
        this.x = spawnX;
        this.y = spawnY;
        this.spawnX = spawnX;
        this.spawnY = spawnY;
        this.width = 42;
        this.height = 48;
        this.vx = 0;
        this.vy = 0;

        this.controls = controls;
        this.facingRight = id % 2 === 0;

        // Stats
        this.maxHp = 100;
        this.hp = 100;
        this.lives = 3;
        this.alive = true;
        this.respawnTimer = 0;

        // Movement
        this.speed = 2.5 + character.stats.speed * 0.5;
        this.jumpPower = -(6 + character.stats.jump * 0.8);
        this.grounded = false;
        this.canDoubleJump = false;
        this.doubleJumped = false;

        // Combat
        this.cooldowns = [0, 0];
        this.castAnim = 0;
        this.hitStun = 0;
        this.invincible = 0;
        this.damageFlash = 0;

        // DOT effect
        this.dotTimer = 0;
        this.dotDamage = 0;
        this.dotColor = '';

        // Slow effect
        this.slowTimer = 0;

        // Dodge
        this.dodgeCooldown = 0;
        this.dodging = false;
        this.dodgeTimer = 0;

        // Animation
        this.animTimer = 0;
        this.walkFrame = 0;
        this.hurtAnim = 0;

        // Score
        this.wins = 0;
        this.kills = 0;
        this.damageDealt = 0;
    }

    reset(spawnX, spawnY) {
        this.x = spawnX || this.spawnX;
        this.y = spawnY || this.spawnY;
        this.vx = 0;
        this.vy = 0;
        this.hp = this.maxHp;
        this.alive = true;
        this.respawnTimer = 0;
        this.cooldowns = [0, 0];
        this.castAnim = 0;
        this.hitStun = 0;
        this.invincible = 60;
        this.damageFlash = 0;
        this.dotTimer = 0;
        this.slowTimer = 0;
        this.dodging = false;
        this.dodgeTimer = 0;
    }

    fullReset(spawnX, spawnY) {
        this.reset(spawnX, spawnY);
        this.lives = 3;
        this.wins = 0;
        this.kills = 0;
        this.damageDealt = 0;
        this.invincible = 0;
    }

    update(keys, platforms, mapData) {
        if (!this.alive) {
            this.respawnTimer--;
            return;
        }

        this.animTimer++;

        // Cooldowns
        this.cooldowns[0] = Math.max(0, this.cooldowns[0] - 1);
        this.cooldowns[1] = Math.max(0, this.cooldowns[1] - 1);
        this.castAnim = Math.max(0, this.castAnim - 1);
        this.hitStun = Math.max(0, this.hitStun - 1);
        this.invincible = Math.max(0, this.invincible - 1);
        this.damageFlash = Math.max(0, this.damageFlash - 1);
        this.dodgeCooldown = Math.max(0, this.dodgeCooldown - 1);
        this.hurtAnim = Math.max(0, this.hurtAnim - 1);

        // DOT
        if (this.dotTimer > 0) {
            this.dotTimer--;
            if (this.dotTimer % 20 === 0) {
                this.takeDamage(this.dotDamage, 0, 0);
            }
        }

        // Slow
        if (this.slowTimer > 0) this.slowTimer--;

        // Dodge
        if (this.dodging) {
            this.dodgeTimer--;
            if (this.dodgeTimer <= 0) {
                this.dodging = false;
            }
            // During dodge: invincible and fast
            this.invincible = 2;
            return; // Skip normal movement during dodge
        }

        // Movement (skip during hitstun)
        if (this.hitStun <= 0) {
            let moveSpeed = this.speed;
            if (this.slowTimer > 0) moveSpeed *= 0.5;

            if (keys[this.controls.left]) {
                this.vx = -moveSpeed;
                this.facingRight = false;
                this.walkFrame++;
            } else if (keys[this.controls.right]) {
                this.vx = moveSpeed;
                this.facingRight = true;
                this.walkFrame++;
            } else {
                this.vx *= 0.7;
            }

            // Jump
            if (keys[this.controls.jump]) {
                if (this.grounded) {
                    this.vy = this.jumpPower;
                    this.grounded = false;
                    this.canDoubleJump = true;
                } else if (this.canDoubleJump && !this.doubleJumped) {
                    this.vy = this.jumpPower * 0.85;
                    this.doubleJumped = true;
                }
            }

            // Dodge
            if (keys[this.controls.dodge] && this.dodgeCooldown <= 0) {
                if (keys[this.controls.left] || keys[this.controls.right]) {
                    this.dodging = true;
                    this.dodgeTimer = 12;
                    this.dodgeCooldown = 45;
                    const dir = keys[this.controls.left] ? -1 : 1;
                    this.vx = dir * 12;
                    this.vy = -2;
                }
            }
        }

        // Physics
        this.vy += 0.5; // Gravity
        this.vy = Math.min(this.vy, 12); // Terminal velocity

        this.x += this.vx;
        this.y += this.vy;

        // Platform collision
        this.grounded = false;
        for (const p of platforms) {
            if (this.x + this.width > p.x && this.x < p.x + p.w) {
                // Landing on top
                if (this.vy >= 0 &&
                    this.y + this.height > p.y &&
                    this.y + this.height < p.y + p.h + this.vy + 2) {
                    this.y = p.y - this.height;
                    this.vy = 0;
                    this.grounded = true;
                    this.doubleJumped = false;
                }
            }
        }

        // Wall bounds
        if (this.x < 0) { this.x = 0; this.vx = 0; }
        if (this.x + this.width > 960) { this.x = 960 - this.width; this.vx = 0; }

        // Death zone (falling off)
        const deathY = mapData.deathZone || 620;
        if (this.y > deathY) {
            this.die();
        }

        // Hazards
        if (mapData.hazards) {
            for (const h of mapData.hazards) {
                if (this.x + this.width > h.x && this.x < h.x + h.w &&
                    this.y + this.height > h.y && this.y < h.y + h.h) {
                    this.takeDamage(h.damage, 0, -8);
                }
            }
        }
    }

    takeDamage(damage, kbx, kby) {
        if (this.invincible > 0 || !this.alive) return false;

        // Defense reduction
        const def = this.character.stats.defense;
        const actualDamage = Math.max(1, damage - def * 1.5);

        this.hp -= actualDamage;
        this.vx += kbx;
        this.vy += kby;
        this.hitStun = 12;
        this.damageFlash = 8;
        this.hurtAnim = 15;
        this.invincible = 15;

        if (this.hp <= 0) {
            this.die();
            return true; // killed
        }
        return false;
    }

    applyDot(dotDamage, dotDuration, dotColor) {
        this.dotDamage = dotDamage;
        this.dotTimer = dotDuration;
        this.dotColor = dotColor;
    }

    applySlow(duration) {
        this.slowTimer = duration || 90;
    }

    die() {
        this.alive = false;
        this.lives--;
        this.respawnTimer = 90;
        this.hp = 0;
    }

    respawn(spawnX, spawnY) {
        this.x = spawnX;
        this.y = spawnY;
        this.vx = 0;
        this.vy = 0;
        this.hp = this.maxHp;
        this.alive = true;
        this.invincible = 90;
        this.hitStun = 0;
        this.damageFlash = 0;
        this.dotTimer = 0;
        this.slowTimer = 0;
    }

    draw(ctx, tick) {
        if (!this.alive) return;

        // Invincibility flash
        if (this.invincible > 0 && Math.floor(tick / 3) % 2 === 0) {
            ctx.globalAlpha = 0.4;
        }

        // Damage flash
        if (this.damageFlash > 0 && Math.floor(tick / 2) % 2 === 0) {
            ctx.globalAlpha = 0.6;
        }

        // Dodge ghost effect
        if (this.dodging) {
            ctx.globalAlpha = 0.4;
        }

        const sprite = this.character.sprites.idle;
        const scale = 3;

        // Hurt squash
        let drawY = this.y;
        if (this.hurtAnim > 0) {
            drawY += Math.sin(this.hurtAnim * 0.5) * 3;
        }

        // Walking bob
        if (Math.abs(this.vx) > 0.5 && this.grounded) {
            drawY += Math.sin(this.walkFrame * 0.3) * 2;
        }

        // Cast glow
        if (this.castAnim > 0) {
            ctx.fillStyle = this.character.color;
            ctx.globalAlpha = 0.2 * (this.castAnim / 15);
            ctx.beginPath();
            ctx.arc(this.x + this.width / 2, this.y + this.height / 2, 30, 0, Math.PI * 2);
            ctx.fill();
            if (this.invincible <= 0) ctx.globalAlpha = 1;
        }

        // DOT visual
        if (this.dotTimer > 0 && Math.floor(tick / 4) % 2 === 0) {
            ctx.fillStyle = this.dotColor || '#a855f7';
            ctx.globalAlpha = 0.3;
            ctx.fillRect(this.x - 2, this.y - 2, this.width + 4, this.height + 4);
            ctx.globalAlpha = 1;
        }

        // Slow visual
        if (this.slowTimer > 0) {
            ctx.fillStyle = '#22c55e';
            ctx.globalAlpha = 0.15;
            ctx.fillRect(this.x - 3, this.y + this.height - 8, this.width + 6, 8);
            ctx.globalAlpha = 1;
        }

        // Draw pixel sprite
        PixelRenderer.drawPixelArray(ctx, sprite, this.x, drawY, scale, !this.facingRight);

        ctx.globalAlpha = 1;

        // Name tag
        ctx.fillStyle = this.character.color;
        ctx.font = '8px "Press Start 2P"';
        ctx.textAlign = 'center';
        const nameText = `P${this.id + 1}`;
        ctx.fillText(nameText, this.x + this.width / 2, this.y - 12);

        // HP bar above character
        const barW = 40;
        const barH = 4;
        const barX = this.x + this.width / 2 - barW / 2;
        const barY = this.y - 6;

        ctx.fillStyle = '#1f2937';
        ctx.fillRect(barX, barY, barW, barH);

        const hpRatio = Math.max(0, this.hp / this.maxHp);
        const hpColor = hpRatio > 0.5 ? '#22c55e' : hpRatio > 0.25 ? '#f59e0b' : '#ef4444';
        ctx.fillStyle = hpColor;
        ctx.fillRect(barX, barY, barW * hpRatio, barH);

        ctx.fillStyle = 'rgba(255,255,255,0.3)';
        ctx.fillRect(barX, barY, barW, 1);
    }
}

// Control schemes for up to 4 players
const CONTROL_SCHEMES = [
    {   // Player 1 - WASD + FG
        left: 'KeyA',
        right: 'KeyD',
        jump: 'KeyW',
        spell1: 'KeyF',
        spell2: 'KeyG',
        dodge: 'KeyS'
    },
    {   // Player 2 - Arrow Keys + . /
        left: 'ArrowLeft',
        right: 'ArrowRight',
        jump: 'ArrowUp',
        spell1: 'Period',
        spell2: 'Slash',
        dodge: 'ArrowDown'
    },
    {   // Player 3 - IJKL + NM
        left: 'KeyJ',
        right: 'KeyL',
        jump: 'KeyI',
        spell1: 'KeyN',
        spell2: 'KeyM',
        dodge: 'KeyK'
    },
    {   // Player 4 - Numpad
        left: 'Numpad4',
        right: 'Numpad6',
        jump: 'Numpad8',
        spell1: 'Numpad1',
        spell2: 'Numpad2',
        dodge: 'Numpad5'
    }
];
