// Arena Maps - each map has platforms, spawn points, and visual style
const MAPS = [
    {
        id: 'studio',
        name: 'THE STUDIO',
        bgColor: '#0f0a1a',
        bgGradient: ['#0f0a1a', '#1a0f2e', '#0f0a1a'],
        platforms: [
            // Ground
            { x: 0, y: 520, w: 960, h: 80, color: '#2d1b69', topColor: '#7c3aed' },
            // Left platform
            { x: 80, y: 380, w: 200, h: 16, color: '#374151', topColor: '#6b7280' },
            // Right platform
            { x: 680, y: 380, w: 200, h: 16, color: '#374151', topColor: '#6b7280' },
            // Center top platform
            { x: 350, y: 280, w: 260, h: 16, color: '#374151', topColor: '#a855f7' },
            // Small floating platforms
            { x: 200, y: 200, w: 100, h: 12, color: '#374151', topColor: '#6b7280' },
            { x: 660, y: 200, w: 100, h: 12, color: '#374151', topColor: '#6b7280' },
        ],
        spawns: [
            { x: 120, y: 480 },
            { x: 800, y: 480 },
            { x: 200, y: 340 },
            { x: 720, y: 340 }
        ],
        decorations: [
            { type: 'speaker', x: 20, y: 480, w: 40, h: 40 },
            { type: 'speaker', x: 900, y: 480, w: 40, h: 40 },
            { type: 'mic', x: 470, y: 240, w: 20, h: 40 },
        ],
        ambientParticles: { color: '#a855f7', count: 15, type: 'float' }
    },
    {
        id: 'rooftop',
        name: 'ROOFTOP CYPHER',
        bgColor: '#0c1220',
        bgGradient: ['#0c1220', '#1a1a3e', '#2d1b4e'],
        platforms: [
            // Ground - city rooftop
            { x: 0, y: 540, w: 960, h: 60, color: '#4b5563', topColor: '#9ca3af' },
            // Left building
            { x: 0, y: 420, w: 160, h: 120, color: '#374151', topColor: '#6b7280' },
            // Right building
            { x: 800, y: 400, w: 160, h: 140, color: '#374151', topColor: '#6b7280' },
            // Center scaffolding
            { x: 320, y: 360, w: 320, h: 14, color: '#78716c', topColor: '#f59e0b' },
            // Upper platforms
            { x: 150, y: 260, w: 180, h: 14, color: '#374151', topColor: '#6b7280' },
            { x: 630, y: 260, w: 180, h: 14, color: '#374151', topColor: '#6b7280' },
            // Top center
            { x: 400, y: 170, w: 160, h: 14, color: '#374151', topColor: '#f97316' },
        ],
        spawns: [
            { x: 80, y: 380 },
            { x: 860, y: 360 },
            { x: 400, y: 320 },
            { x: 560, y: 320 }
        ],
        decorations: [
            { type: 'antenna', x: 50, y: 350, w: 8, h: 70 },
            { type: 'antenna', x: 880, y: 330, w: 8, h: 70 },
        ],
        ambientParticles: { color: '#f59e0b', count: 8, type: 'star' }
    },
    {
        id: 'dungeon',
        name: 'TRAP DUNGEON',
        bgColor: '#0a0a0a',
        bgGradient: ['#0a0a0a', '#1a0a0a', '#0a0a0a'],
        platforms: [
            // Ground with gap
            { x: 0, y: 540, w: 380, h: 60, color: '#3b0000', topColor: '#7f1d1d' },
            { x: 580, y: 540, w: 380, h: 60, color: '#3b0000', topColor: '#7f1d1d' },
            // Left wall
            { x: 40, y: 360, w: 180, h: 16, color: '#4b0000', topColor: '#ef4444' },
            // Right wall
            { x: 740, y: 360, w: 180, h: 16, color: '#4b0000', topColor: '#ef4444' },
            // Bridge
            { x: 300, y: 420, w: 360, h: 14, color: '#78716c', topColor: '#d4d4d8' },
            // Upper platforms
            { x: 180, y: 240, w: 160, h: 14, color: '#4b0000', topColor: '#ef4444' },
            { x: 620, y: 240, w: 160, h: 14, color: '#4b0000', topColor: '#ef4444' },
            // Top center
            { x: 380, y: 160, w: 200, h: 14, color: '#4b0000', topColor: '#f97316' },
        ],
        spawns: [
            { x: 100, y: 500 },
            { x: 800, y: 500 },
            { x: 130, y: 320 },
            { x: 830, y: 320 }
        ],
        decorations: [
            { type: 'chain', x: 300, y: 0, w: 6, h: 420 },
            { type: 'chain', x: 660, y: 0, w: 6, h: 420 },
            { type: 'skull', x: 460, y: 395, w: 20, h: 20 },
        ],
        hazards: [
            { x: 380, y: 580, w: 200, h: 20, damage: 50, type: 'lava' }
        ],
        ambientParticles: { color: '#ef4444', count: 20, type: 'ember' }
    },
    {
        id: 'cloud',
        name: 'CLOUD 9',
        bgColor: '#0f172a',
        bgGradient: ['#0f172a', '#1e293b', '#334155'],
        platforms: [
            // No real ground - floating platforms
            { x: 100, y: 500, w: 200, h: 20, color: '#e2e8f0', topColor: '#f8fafc', isCloud: true },
            { x: 660, y: 500, w: 200, h: 20, color: '#e2e8f0', topColor: '#f8fafc', isCloud: true },
            { x: 350, y: 440, w: 260, h: 20, color: '#e2e8f0', topColor: '#f8fafc', isCloud: true },
            // Mid level
            { x: 50, y: 340, w: 180, h: 16, color: '#cbd5e1', topColor: '#e2e8f0', isCloud: true },
            { x: 730, y: 340, w: 180, h: 16, color: '#cbd5e1', topColor: '#e2e8f0', isCloud: true },
            // Upper
            { x: 250, y: 260, w: 160, h: 14, color: '#cbd5e1', topColor: '#60a5fa', isCloud: true },
            { x: 550, y: 260, w: 160, h: 14, color: '#cbd5e1', topColor: '#60a5fa', isCloud: true },
            // Top
            { x: 380, y: 160, w: 200, h: 14, color: '#93c5fd', topColor: '#3b82f6', isCloud: true },
        ],
        spawns: [
            { x: 180, y: 460 },
            { x: 740, y: 460 },
            { x: 420, y: 400 },
            { x: 540, y: 400 }
        ],
        decorations: [],
        deathZone: 620,
        ambientParticles: { color: '#93c5fd', count: 25, type: 'cloud' }
    }
];

// Map rendering helper
const MapRenderer = {
    drawMap(ctx, map, W, H, tick) {
        // Background gradient
        const grad = ctx.createLinearGradient(0, 0, 0, H);
        map.bgGradient.forEach((c, i) => {
            grad.addColorStop(i / (map.bgGradient.length - 1), c);
        });
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, H);

        // Background city/decoration elements
        this.drawBgDecorations(ctx, map, W, H, tick);

        // Platforms
        map.platforms.forEach(p => {
            // Shadow
            ctx.fillStyle = 'rgba(0,0,0,0.3)';
            ctx.fillRect(p.x + 3, p.y + 3, p.w, p.h);

            // Platform body
            ctx.fillStyle = p.color;
            ctx.fillRect(p.x, p.y, p.w, p.h);

            // Top highlight
            ctx.fillStyle = p.topColor;
            ctx.fillRect(p.x, p.y, p.w, 3);

            // Cloud wobble effect
            if (p.isCloud) {
                const wobble = Math.sin(tick * 0.02 + p.x * 0.01) * 2;
                ctx.fillStyle = 'rgba(255,255,255,0.15)';
                ctx.fillRect(p.x + 10, p.y - 4 + wobble, p.w - 20, 4);
            }

            // Pixel grid on platforms
            ctx.fillStyle = 'rgba(255,255,255,0.03)';
            for (let gx = p.x; gx < p.x + p.w; gx += 16) {
                ctx.fillRect(gx, p.y, 1, p.h);
            }
        });

        // Hazards (lava etc)
        if (map.hazards) {
            map.hazards.forEach(h => {
                if (h.type === 'lava') {
                    const lavaGrad = ctx.createLinearGradient(h.x, h.y, h.x, h.y + h.h);
                    lavaGrad.addColorStop(0, '#ef4444');
                    lavaGrad.addColorStop(0.5, '#f97316');
                    lavaGrad.addColorStop(1, '#fbbf24');
                    ctx.fillStyle = lavaGrad;
                    ctx.fillRect(h.x, h.y, h.w, h.h);
                    // Bubbles
                    for (let i = 0; i < 3; i++) {
                        const bx = h.x + 20 + Math.sin(tick * 0.05 + i * 2) * (h.w * 0.4);
                        const by = h.y - Math.abs(Math.sin(tick * 0.08 + i * 1.5)) * 8;
                        ctx.fillStyle = '#fbbf24';
                        ctx.beginPath();
                        ctx.arc(bx, by, 3, 0, Math.PI * 2);
                        ctx.fill();
                    }
                }
            });
        }

        // Decorations
        this.drawDecorations(ctx, map, tick);
    },

    drawBgDecorations(ctx, map, W, H, tick) {
        if (map.id === 'rooftop') {
            // City buildings in background
            ctx.fillStyle = '#1a1a2e';
            const buildings = [
                { x: 50, w: 60, h: 200 },
                { x: 130, w: 80, h: 280 },
                { x: 250, w: 50, h: 160 },
                { x: 350, w: 70, h: 240 },
                { x: 500, w: 90, h: 300 },
                { x: 620, w: 60, h: 180 },
                { x: 720, w: 80, h: 260 },
                { x: 840, w: 50, h: 200 },
            ];
            buildings.forEach(b => {
                ctx.fillStyle = '#111827';
                ctx.fillRect(b.x, H - b.h, b.w, b.h);
                // Windows
                ctx.fillStyle = '#fbbf24';
                for (let wy = H - b.h + 15; wy < H - 20; wy += 25) {
                    for (let wx = b.x + 8; wx < b.x + b.w - 8; wx += 18) {
                        if (Math.sin(wx * 7 + wy * 3) > 0) {
                            ctx.globalAlpha = 0.3 + Math.sin(tick * 0.01 + wx + wy) * 0.1;
                            ctx.fillRect(wx, wy, 8, 10);
                        }
                    }
                }
                ctx.globalAlpha = 1;
            });

            // Stars
            ctx.fillStyle = '#fff';
            for (let i = 0; i < 30; i++) {
                const sx = (i * 137 + 50) % W;
                const sy = (i * 89 + 20) % (H * 0.4);
                ctx.globalAlpha = 0.3 + Math.sin(tick * 0.03 + i) * 0.3;
                ctx.fillRect(sx, sy, 2, 2);
            }
            ctx.globalAlpha = 1;

            // Moon
            ctx.fillStyle = '#f3f4f6';
            ctx.beginPath();
            ctx.arc(800, 60, 30, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#0c1220';
            ctx.beginPath();
            ctx.arc(810, 55, 25, 0, Math.PI * 2);
            ctx.fill();
        }

        if (map.id === 'dungeon') {
            // Dripping walls
            ctx.fillStyle = '#1a0a0a';
            for (let i = 0; i < 8; i++) {
                const dx = i * 120 + 20;
                const dh = 80 + Math.sin(i * 2.5) * 40;
                ctx.fillRect(dx, 0, 40, dh);
                // Drip
                const dripY = dh + Math.abs(Math.sin(tick * 0.03 + i)) * 20;
                ctx.fillStyle = '#4b0000';
                ctx.fillRect(dx + 18, dh, 4, dripY - dh);
                ctx.fillStyle = '#1a0a0a';
            }
        }
    },

    drawDecorations(ctx, map, tick) {
        map.decorations.forEach(d => {
            switch (d.type) {
                case 'speaker':
                    ctx.fillStyle = '#1f2937';
                    ctx.fillRect(d.x, d.y, d.w, d.h);
                    ctx.fillStyle = '#374151';
                    ctx.fillRect(d.x + 5, d.y + 5, d.w - 10, d.h - 10);
                    // Cone
                    const pulse = Math.sin(tick * 0.1) * 2;
                    ctx.fillStyle = '#6b7280';
                    ctx.beginPath();
                    ctx.arc(d.x + d.w / 2, d.y + d.h / 2, 10 + pulse, 0, Math.PI * 2);
                    ctx.fill();
                    break;
                case 'mic':
                    ctx.fillStyle = '#9ca3af';
                    ctx.fillRect(d.x + d.w / 2 - 2, d.y, 4, d.h);
                    ctx.fillStyle = '#d1d5db';
                    ctx.beginPath();
                    ctx.arc(d.x + d.w / 2, d.y, 8, 0, Math.PI * 2);
                    ctx.fill();
                    break;
                case 'chain':
                    ctx.fillStyle = '#4b5563';
                    for (let cy = d.y; cy < d.y + d.h; cy += 12) {
                        ctx.fillRect(d.x, cy, d.w, 8);
                        ctx.fillStyle = '#6b7280';
                        ctx.fillRect(d.x + 1, cy + 2, d.w - 2, 4);
                        ctx.fillStyle = '#4b5563';
                    }
                    break;
                case 'skull':
                    ctx.fillStyle = '#e5e7eb';
                    ctx.fillRect(d.x, d.y, d.w, d.h - 4);
                    ctx.fillStyle = '#1a1a2e';
                    ctx.fillRect(d.x + 4, d.y + 4, 4, 4);
                    ctx.fillRect(d.x + 12, d.y + 4, 4, 4);
                    ctx.fillRect(d.x + 8, d.y + 10, 4, 4);
                    break;
                case 'antenna':
                    ctx.fillStyle = '#6b7280';
                    ctx.fillRect(d.x, d.y, d.w, d.h);
                    ctx.fillStyle = '#ef4444';
                    const blink = Math.sin(tick * 0.1) > 0 ? '#ef4444' : '#7f1d1d';
                    ctx.fillStyle = blink;
                    ctx.fillRect(d.x - 2, d.y - 4, d.w + 4, 4);
                    break;
            }
        });
    }
};
