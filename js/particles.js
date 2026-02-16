// Particle System for visual effects
class ParticleSystem {
    constructor() {
        this.particles = [];
        this.ambient = [];
    }

    clear() {
        this.particles = [];
        this.ambient = [];
    }

    // Spawn ambient particles for map
    initAmbient(map, W, H) {
        this.ambient = [];
        if (!map.ambientParticles) return;
        const ap = map.ambientParticles;
        for (let i = 0; i < ap.count; i++) {
            this.ambient.push({
                x: Math.random() * W,
                y: Math.random() * H,
                vx: (Math.random() - 0.5) * 0.5,
                vy: ap.type === 'ember' ? -Math.random() * 1.5 - 0.5 :
                    ap.type === 'float' ? (Math.random() - 0.5) * 0.3 :
                    ap.type === 'star' ? 0 :
                    (Math.random() - 0.5) * 0.2,
                size: ap.type === 'cloud' ? 3 + Math.random() * 4 : 1 + Math.random() * 2,
                color: ap.color,
                alpha: 0.2 + Math.random() * 0.4,
                type: ap.type,
                phase: Math.random() * Math.PI * 2,
                W, H
            });
        }
    }

    // Emit particles
    emit(x, y, count, options = {}) {
        const {
            color = '#fff',
            speed = 3,
            size = 3,
            life = 30,
            gravity = 0,
            spread = Math.PI * 2,
            angle = 0,
            fade = true,
            shrink = true,
            type = 'circle',
            colors = null
        } = options;

        for (let i = 0; i < count; i++) {
            const a = angle + (Math.random() - 0.5) * spread;
            const spd = speed * (0.5 + Math.random() * 0.5);
            this.particles.push({
                x: x + (Math.random() - 0.5) * 4,
                y: y + (Math.random() - 0.5) * 4,
                vx: Math.cos(a) * spd,
                vy: Math.sin(a) * spd,
                size: size * (0.5 + Math.random() * 0.5),
                maxSize: size,
                life,
                maxLife: life,
                color: colors ? colors[Math.floor(Math.random() * colors.length)] : color,
                gravity,
                fade,
                shrink,
                type
            });
        }
    }

    // Spell hit effect
    spellHit(x, y, color, size) {
        this.emit(x, y, 15, {
            color,
            speed: 4,
            size: size || 4,
            life: 25,
            gravity: 0.1,
            colors: [color, '#fff', lightenColor(color, 40)]
        });
        // Ring
        this.emit(x, y, 8, {
            color,
            speed: 6,
            size: 2,
            life: 15,
            spread: Math.PI * 2
        });
    }

    // Death explosion
    deathExplode(x, y, color) {
        this.emit(x, y, 30, {
            speed: 5,
            size: 5,
            life: 40,
            gravity: 0.15,
            colors: [color, '#fff', '#f59e0b', lightenColor(color, 60)]
        });
        // Stars
        this.emit(x, y, 8, {
            color: '#f59e0b',
            speed: 3,
            size: 6,
            life: 50,
            gravity: -0.02,
            type: 'star'
        });
    }

    // Spell trail
    trail(x, y, color) {
        this.emit(x, y, 1, {
            color,
            speed: 0.5,
            size: 3,
            life: 15,
            fade: true,
            shrink: true
        });
    }

    // Dodge dash effect
    dashEffect(x, y, direction, color) {
        for (let i = 0; i < 5; i++) {
            this.emit(x - direction * i * 6, y + 10, 1, {
                color,
                speed: 0.3,
                size: 4 - i * 0.5,
                life: 10 + i * 2,
                fade: true
            });
        }
    }

    update() {
        // Update active particles
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.x += p.vx;
            p.y += p.vy;
            p.vy += p.gravity;
            p.life--;

            if (p.shrink) {
                p.size = p.maxSize * (p.life / p.maxLife);
            }

            if (p.life <= 0) {
                this.particles.splice(i, 1);
            }
        }

        // Update ambient
        this.ambient.forEach(p => {
            p.x += p.vx;
            p.y += p.vy;
            p.phase += 0.02;

            if (p.type === 'float') {
                p.x += Math.sin(p.phase) * 0.3;
            }
            if (p.type === 'star') {
                p.alpha = 0.2 + Math.sin(p.phase) * 0.3;
            }

            // Wrap around
            if (p.x < -10) p.x = p.W + 10;
            if (p.x > p.W + 10) p.x = -10;
            if (p.y < -10) p.y = p.H + 10;
            if (p.y > p.H + 10) p.y = -10;
        });
    }

    draw(ctx) {
        // Ambient
        this.ambient.forEach(p => {
            ctx.globalAlpha = p.alpha;
            ctx.fillStyle = p.color;
            if (p.type === 'cloud') {
                ctx.fillRect(p.x - p.size, p.y - p.size / 2, p.size * 2, p.size);
            } else if (p.type === 'star') {
                this.drawStar(ctx, p.x, p.y, p.size);
            } else {
                ctx.fillRect(p.x, p.y, p.size, p.size);
            }
        });
        ctx.globalAlpha = 1;

        // Active particles
        this.particles.forEach(p => {
            const alpha = p.fade ? p.life / p.maxLife : 1;
            ctx.globalAlpha = alpha;
            ctx.fillStyle = p.color;

            if (p.type === 'star') {
                this.drawStar(ctx, p.x, p.y, p.size);
            } else {
                ctx.fillRect(
                    Math.round(p.x - p.size / 2),
                    Math.round(p.y - p.size / 2),
                    Math.round(p.size),
                    Math.round(p.size)
                );
            }
        });
        ctx.globalAlpha = 1;
    }

    drawStar(ctx, x, y, size) {
        ctx.fillRect(x - size / 2, y - 1, size, 2);
        ctx.fillRect(x - 1, y - size / 2, 2, size);
    }
}

// Helper: lighten a hex color
function lightenColor(hex, amount) {
    hex = hex.replace('#', '');
    let r = parseInt(hex.substring(0, 2), 16);
    let g = parseInt(hex.substring(2, 4), 16);
    let b = parseInt(hex.substring(4, 6), 16);
    r = Math.min(255, r + amount);
    g = Math.min(255, g + amount);
    b = Math.min(255, b + amount);
    return `rgb(${r},${g},${b})`;
}
