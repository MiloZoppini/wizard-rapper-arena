// Spell / Projectile system
class SpellManager {
    constructor(particles) {
        this.spells = [];
        this.traps = [];
        this.particles = particles;
    }

    clear() {
        this.spells = [];
        this.traps = [];
    }

    castSpell(player, spellIndex) {
        const charSpell = player.character.spells[spellIndex];
        if (player.cooldowns[spellIndex] > 0) return false;

        player.cooldowns[spellIndex] = charSpell.cooldown;
        player.castAnim = 15;

        const dir = player.facingRight ? 1 : -1;
        const startX = player.x + (player.facingRight ? player.width : 0);
        const startY = player.y + player.height / 2 - 5;

        // Cast particles
        this.particles.emit(startX, startY, 6, {
            color: charSpell.color,
            speed: 2,
            size: 3,
            life: 12,
            spread: Math.PI / 3,
            angle: player.facingRight ? 0 : Math.PI
        });

        switch (charSpell.type) {
            case 'projectile':
                this.spells.push({
                    x: startX,
                    y: startY,
                    vx: charSpell.speed * dir,
                    vy: charSpell.gravity ? -3 : 0,
                    damage: charSpell.damage,
                    color: charSpell.color,
                    size: charSpell.size,
                    owner: player.id,
                    type: 'projectile',
                    life: 180,
                    bounce: charSpell.bounce || false,
                    bounces: 0,
                    maxBounces: 3,
                    explosive: charSpell.explosive || false,
                    explosionRadius: charSpell.explosionRadius || 0,
                    gravity: charSpell.gravity ? 0.15 : 0,
                    dot: charSpell.dot || false,
                    dotDamage: charSpell.dotDamage || 0,
                    dotDuration: charSpell.dotDuration || 0,
                    slow: charSpell.slow || false,
                    trail: true
                });
                break;

            case 'aoe':
                // Area of effect spell - expands outward
                this.spells.push({
                    x: startX + dir * 40,
                    y: startY,
                    vx: dir * charSpell.speed,
                    vy: 0,
                    damage: charSpell.damage,
                    color: charSpell.color,
                    size: charSpell.size,
                    owner: player.id,
                    type: 'aoe',
                    life: 60,
                    radius: 0,
                    maxRadius: charSpell.radius,
                    expandSpeed: 2
                });
                break;

            case 'wave':
                // Shockwave that expands horizontally
                this.spells.push({
                    x: player.x + player.width / 2,
                    y: player.y + player.height,
                    vx: 0,
                    vy: 0,
                    damage: charSpell.damage,
                    color: charSpell.color,
                    size: charSpell.size,
                    owner: player.id,
                    type: 'wave',
                    life: 30,
                    range: charSpell.range,
                    currentRange: 0,
                    expandSpeed: charSpell.range / 20,
                    knockback: charSpell.knockback || 8,
                    hitPlayers: []
                });
                break;

            case 'trap':
                // Place a trap that lingers
                this.traps.push({
                    x: startX + dir * 50,
                    y: startY + 20,
                    damage: charSpell.damage,
                    color: charSpell.color,
                    size: charSpell.size,
                    owner: player.id,
                    life: charSpell.duration,
                    maxLife: charSpell.duration,
                    type: 'trap'
                });
                break;

            case 'rain':
                // Spawn multiple falling projectiles
                for (let i = 0; i < charSpell.count; i++) {
                    setTimeout(() => {
                        this.spells.push({
                            x: player.x + player.width / 2 + (Math.random() - 0.5) * 200,
                            y: -20 - Math.random() * 40,
                            vx: (Math.random() - 0.5) * 1,
                            vy: 4 + Math.random() * 2,
                            damage: charSpell.damage,
                            color: charSpell.color,
                            size: charSpell.size,
                            owner: player.id,
                            type: 'projectile',
                            life: 120,
                            gravity: 0.05,
                            trail: true
                        });
                    }, i * 80);
                }
                break;

            case 'quake':
                // Ground-based wave
                this.spells.push({
                    x: player.x + player.width / 2,
                    y: player.y + player.height,
                    vx: 0,
                    vy: 0,
                    damage: charSpell.damage,
                    color: charSpell.color,
                    size: charSpell.size,
                    owner: player.id,
                    type: 'quake',
                    life: 40,
                    range: charSpell.range,
                    currentRange: 0,
                    expandSpeed: charSpell.range / 25,
                    hitPlayers: []
                });
                // Screen shake
                if (typeof game !== 'undefined') {
                    game.screenShake = 12;
                }
                break;
        }

        return true;
    }

    update(platforms) {
        // Update projectiles
        for (let i = this.spells.length - 1; i >= 0; i--) {
            const s = this.spells[i];
            s.life--;

            if (s.type === 'projectile') {
                s.x += s.vx;
                s.y += s.vy;
                s.vy += (s.gravity || 0);

                // Trail particles
                if (s.trail && Math.random() > 0.4) {
                    this.particles.trail(s.x, s.y, s.color);
                }

                // Bounce off platforms
                if (s.bounce) {
                    for (const p of platforms) {
                        if (s.x > p.x && s.x < p.x + p.w &&
                            s.y > p.y && s.y < p.y + p.h) {
                            s.vy = -Math.abs(s.vy) * 0.8;
                            s.y = p.y;
                            s.bounces++;
                            this.particles.emit(s.x, s.y, 3, {
                                color: s.color, speed: 2, size: 2, life: 10
                            });
                            if (s.bounces >= s.maxBounces) s.life = 0;
                        }
                    }
                }

                // Off screen
                if (s.x < -50 || s.x > 1010 || s.y > 650 || s.y < -100) {
                    s.life = 0;
                }
            }

            if (s.type === 'aoe') {
                s.x += s.vx;
                s.radius = Math.min(s.radius + s.expandSpeed, s.maxRadius);
                // Particle ring
                if (Math.random() > 0.5) {
                    const angle = Math.random() * Math.PI * 2;
                    this.particles.emit(
                        s.x + Math.cos(angle) * s.radius,
                        s.y + Math.sin(angle) * s.radius,
                        1, { color: s.color, speed: 0.5, size: 3, life: 10 }
                    );
                }
            }

            if (s.type === 'wave' || s.type === 'quake') {
                s.currentRange = Math.min(s.currentRange + s.expandSpeed, s.range);
            }

            if (s.life <= 0) {
                // Explosive on death
                if (s.explosive && s.life === 0) {
                    this.particles.spellHit(s.x, s.y, s.color, 8);
                    if (typeof game !== 'undefined') game.screenShake = 8;
                }
                this.spells.splice(i, 1);
            }
        }

        // Update traps
        for (let i = this.traps.length - 1; i >= 0; i--) {
            const t = this.traps[i];
            t.life--;
            // Pulse particles
            if (Math.random() > 0.8) {
                this.particles.emit(t.x, t.y, 1, {
                    color: t.color, speed: 1, size: 2, life: 15
                });
            }
            if (t.life <= 0) {
                this.traps.splice(i, 1);
            }
        }
    }

    draw(ctx, tick) {
        // Draw traps
        this.traps.forEach(t => {
            const alpha = Math.min(1, t.life / 30);
            ctx.globalAlpha = 0.3 + Math.sin(tick * 0.1) * 0.2;
            ctx.fillStyle = t.color;
            const pulse = Math.sin(tick * 0.15) * 3;
            ctx.beginPath();
            ctx.arc(t.x, t.y, t.size + pulse, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = 0.6;
            ctx.beginPath();
            ctx.arc(t.x, t.y, (t.size + pulse) * 0.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = 1;
        });

        // Draw spells
        this.spells.forEach(s => {
            ctx.fillStyle = s.color;

            if (s.type === 'projectile') {
                // Glow
                ctx.globalAlpha = 0.3;
                ctx.fillStyle = s.color;
                const glowSize = s.size * 2.5;
                ctx.beginPath();
                ctx.arc(s.x, s.y, glowSize, 0, Math.PI * 2);
                ctx.fill();

                // Core
                ctx.globalAlpha = 1;
                ctx.fillStyle = '#fff';
                ctx.fillRect(
                    Math.round(s.x - s.size / 2),
                    Math.round(s.y - s.size / 2),
                    s.size, s.size
                );
                ctx.fillStyle = s.color;
                ctx.fillRect(
                    Math.round(s.x - s.size / 2) - 1,
                    Math.round(s.y - s.size / 2) - 1,
                    s.size + 2, s.size + 2
                );
                ctx.fillStyle = '#fff';
                ctx.fillRect(
                    Math.round(s.x - s.size / 4),
                    Math.round(s.y - s.size / 4),
                    s.size / 2, s.size / 2
                );
            }

            if (s.type === 'aoe') {
                ctx.globalAlpha = 0.2 * (s.life / 60);
                ctx.fillStyle = s.color;
                ctx.beginPath();
                ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
                ctx.fill();

                ctx.globalAlpha = 0.6 * (s.life / 60);
                ctx.strokeStyle = s.color;
                ctx.lineWidth = 3;
                ctx.beginPath();
                ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
                ctx.stroke();
                ctx.lineWidth = 1;
            }

            if (s.type === 'wave') {
                ctx.globalAlpha = 0.4 * (s.life / 30);
                ctx.fillStyle = s.color;
                ctx.fillRect(
                    s.x - s.currentRange, s.y - 20,
                    s.currentRange * 2, 20
                );
                // Brighter edge
                ctx.globalAlpha = 0.8 * (s.life / 30);
                ctx.fillRect(s.x - s.currentRange, s.y - 20, 4, 20);
                ctx.fillRect(s.x + s.currentRange - 4, s.y - 20, 4, 20);
            }

            if (s.type === 'quake') {
                ctx.globalAlpha = 0.3 * (s.life / 40);
                ctx.fillStyle = s.color;
                // Ground ripple
                for (let r = 0; r < 3; r++) {
                    const range = s.currentRange * (1 - r * 0.2);
                    ctx.fillRect(
                        s.x - range, s.y - 4 + r * 6,
                        range * 2, 8
                    );
                }
                // Debris
                for (let d = 0; d < 5; d++) {
                    const dx = s.x + (d - 2) * (s.currentRange / 3);
                    const dy = s.y - 10 - Math.abs(Math.sin(tick * 0.2 + d)) * 15;
                    ctx.globalAlpha = 0.6 * (s.life / 40);
                    ctx.fillRect(dx - 3, dy - 3, 6, 6);
                }
            }

            ctx.globalAlpha = 1;
        });
    }

    // Collision check with a player
    checkHit(player) {
        const hits = [];
        const px = player.x;
        const py = player.y;
        const pw = player.width;
        const ph = player.height;
        const pcx = px + pw / 2;
        const pcy = py + ph / 2;

        // Check projectiles
        for (let i = this.spells.length - 1; i >= 0; i--) {
            const s = this.spells[i];
            if (s.owner === player.id) continue;

            if (s.type === 'projectile') {
                if (s.x > px && s.x < px + pw && s.y > py && s.y < py + ph) {
                    hits.push({
                        damage: s.damage,
                        knockbackX: s.vx > 0 ? 6 : -6,
                        knockbackY: -4,
                        color: s.color,
                        dot: s.dot,
                        dotDamage: s.dotDamage,
                        dotDuration: s.dotDuration,
                        slow: s.slow
                    });

                    if (s.explosive) {
                        // Check explosion radius for other players
                        hits[hits.length - 1].explosive = true;
                        hits[hits.length - 1].explosionRadius = s.explosionRadius;
                        hits[hits.length - 1].x = s.x;
                        hits[hits.length - 1].y = s.y;
                    }

                    this.particles.spellHit(s.x, s.y, s.color);
                    this.spells.splice(i, 1);
                    continue;
                }
            }

            if (s.type === 'aoe') {
                const dist = Math.hypot(pcx - s.x, pcy - s.y);
                if (dist < s.radius && s.life % 15 === 0) {
                    hits.push({
                        damage: s.damage / 3,
                        knockbackX: (pcx - s.x) * 0.05,
                        knockbackY: -2,
                        color: s.color
                    });
                }
            }

            if (s.type === 'wave' || s.type === 'quake') {
                const dist = Math.abs(pcx - s.x);
                if (dist < s.currentRange && !s.hitPlayers.includes(player.id)) {
                    s.hitPlayers.push(player.id);
                    const dir = pcx > s.x ? 1 : -1;
                    hits.push({
                        damage: s.damage,
                        knockbackX: dir * (s.knockback || 8),
                        knockbackY: s.type === 'quake' ? -8 : -4,
                        color: s.color
                    });
                    this.particles.spellHit(pcx, pcy, s.color);
                }
            }
        }

        // Check traps
        for (let i = this.traps.length - 1; i >= 0; i--) {
            const t = this.traps[i];
            if (t.owner === player.id) continue;
            const dist = Math.hypot(pcx - t.x, pcy - t.y);
            if (dist < t.size + pw / 2) {
                hits.push({
                    damage: t.damage,
                    knockbackX: pcx > t.x ? 6 : -6,
                    knockbackY: -6,
                    color: t.color
                });
                this.particles.spellHit(t.x, t.y, t.color, 6);
                this.traps.splice(i, 1);
            }
        }

        return hits;
    }
}
