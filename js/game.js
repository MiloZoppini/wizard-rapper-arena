// Main Game Engine - supports both local and online play
class Game {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');

        this.W = 960;
        this.H = 600;
        this.canvas.width = this.W;
        this.canvas.height = this.H;

        this.particles = new ParticleSystem();
        this.spellManager = new SpellManager(this.particles);

        this.players = [];
        this.currentMap = null;
        this.gameMode = 'ffa';
        this.state = 'menu'; // menu, countdown, playing, roundEnd, gameOver

        this.tick = 0;
        this.roundTimer = 0;
        this.maxRoundTime = 60 * 60;
        this.round = 0;
        this.maxRounds = 5;

        this.countdownTimer = 0;
        this.screenShake = 0;
        this.keys = {};

        this.isPractice = false;

        // Online multiplayer
        this.isOnline = false;
        this.myPlayerId = null;   // Network player ID
        this.myPlayerIndex = -1;  // Index in players array
        this.isHost = false;
        this.onlinePlayerMap = {}; // networkId -> playerIndex
        this.remoteInputs = {};   // networkId -> input state
        this.syncInterval = null;
        this.lastSyncTick = 0;

        // Input handling
        window.addEventListener('keydown', (e) => {
            this.keys[e.code] = true;
            // Don't preventDefault for text inputs
            if (document.activeElement.tagName !== 'INPUT') {
                e.preventDefault();
            }
        });
        window.addEventListener('keyup', (e) => {
            this.keys[e.code] = false;
            if (document.activeElement.tagName !== 'INPUT') {
                e.preventDefault();
            }
        });

        this.resize();
        window.addEventListener('resize', () => this.resize());
    }

    resize() {
        const container = document.getElementById('game-container');
        const cw = container.clientWidth;
        const ch = container.clientHeight;
        const ratio = this.W / this.H;

        let w, h;
        if (cw / ch > ratio) {
            h = ch;
            w = h * ratio;
        } else {
            w = cw;
            h = w / ratio;
        }

        this.canvas.style.width = w + 'px';
        this.canvas.style.height = h + 'px';
        this.canvas.style.left = (cw - w) / 2 + 'px';
        this.canvas.style.top = (ch - h) / 2 + 'px';
    }

    // ====== LOCAL GAME SETUP ======
    setupGame(playerConfigs, mapId, mode) {
        this.isOnline = false;
        this.currentMap = MAPS.find(m => m.id === mapId) || MAPS[0];
        this.gameMode = mode || 'ffa';
        this.round = 0;
        this.state = 'countdown';
        this.isPractice = playerConfigs.length === 1;

        this.players = [];
        playerConfigs.forEach((config, i) => {
            const spawn = this.currentMap.spawns[i] || this.currentMap.spawns[0];
            const player = new Player(i, CHARACTERS[config.characterIndex], spawn.x, spawn.y, CONTROL_SCHEMES[i]);
            this.players.push(player);
        });

        if (this.isPractice) {
            const spawn = this.currentMap.spawns[1];
            const dummy = new Player(1, CHARACTERS[Math.floor(Math.random() * CHARACTERS.length)], spawn.x, spawn.y, {});
            dummy.isAI = true;
            this.players.push(dummy);
        }

        this.startRound();
    }

    // ====== ONLINE GAME SETUP ======
    setupOnlineGame(configs, mapId, mode, myId, isHost) {
        this.isOnline = true;
        this.myPlayerId = myId;
        this.isHost = isHost;
        this.currentMap = MAPS.find(m => m.id === mapId) || MAPS[0];
        this.gameMode = mode || 'ffa';
        this.round = 0;
        this.state = 'countdown';
        this.isPractice = false;
        this.onlinePlayerMap = {};
        this.remoteInputs = {};

        this.players = [];
        configs.forEach((config, i) => {
            const spawn = this.currentMap.spawns[i] || this.currentMap.spawns[0];
            // Online: everyone uses WASD controls on their own machine
            const controls = config.isLocal ? CONTROL_SCHEMES[0] : {};
            const player = new Player(i, CHARACTERS[config.characterIndex], spawn.x, spawn.y, controls);
            player.isLocal = config.isLocal;
            player.networkId = config.playerId;
            player.onlineName = config.playerName;

            if (config.isLocal) {
                this.myPlayerIndex = i;
            }

            this.onlinePlayerMap[config.playerId] = i;
            this.players.push(player);
        });

        // Start sync interval - send local player state to server
        if (this.syncInterval) clearInterval(this.syncInterval);
        this.syncInterval = setInterval(() => {
            this.sendLocalState();
        }, 50); // 20 times per second

        this.startRound();
    }

    // ====== NETWORK SYNC ======
    sendLocalState() {
        if (!this.isOnline || this.state !== 'playing') return;

        const localPlayer = this.players[this.myPlayerIndex];
        if (!localPlayer) return;

        // Send input state
        const inputState = {
            left: !!this.keys[CONTROL_SCHEMES[0].left],
            right: !!this.keys[CONTROL_SCHEMES[0].right],
            jump: !!this.keys[CONTROL_SCHEMES[0].jump],
            dodge: !!this.keys[CONTROL_SCHEMES[0].dodge],
        };
        Network.sendInput(inputState, this.tick);

        // Send player position/state
        Network.sendPlayerState({
            x: localPlayer.x,
            y: localPlayer.y,
            vx: localPlayer.vx,
            vy: localPlayer.vy,
            hp: localPlayer.hp,
            alive: localPlayer.alive,
            lives: localPlayer.lives,
            facingRight: localPlayer.facingRight,
            grounded: localPlayer.grounded,
            dodging: localPlayer.dodging,
            castAnim: localPlayer.castAnim,
            invincible: localPlayer.invincible,
            cooldowns: localPlayer.cooldowns
        });
    }

    applyRemoteInput(playerId, input) {
        this.remoteInputs[playerId] = input;
    }

    applyRemotePlayerState(playerId, state) {
        const idx = this.onlinePlayerMap[playerId];
        if (idx === undefined || idx === this.myPlayerIndex) return;

        const player = this.players[idx];
        if (!player) return;

        // Interpolate position smoothly
        const lerp = 0.3;
        player.x += (state.x - player.x) * lerp;
        player.y += (state.y - player.y) * lerp;
        player.vx = state.vx;
        player.vy = state.vy;
        player.hp = state.hp;
        player.alive = state.alive;
        player.lives = state.lives;
        player.facingRight = state.facingRight;
        player.grounded = state.grounded;
        player.dodging = state.dodging;
        player.castAnim = state.castAnim;
        player.invincible = state.invincible;
        player.cooldowns = state.cooldowns || [0, 0];
    }

    applyRemoteSpellCast(msg) {
        const idx = this.onlinePlayerMap[msg.playerId];
        if (idx === undefined || idx === this.myPlayerIndex) return;

        const player = this.players[idx];
        if (!player) return;

        // Cast spell for remote player
        player.facingRight = msg.facingRight;
        this.spellManager.castSpell(player, msg.spellIndex);
    }

    applyHostGameState(state) {
        // Apply authoritative state from host (for important sync events)
        if (state.roundTimer !== undefined) this.roundTimer = state.roundTimer;
    }

    handleOnlineRoundEnd(msg) {
        const winner = this.players.find(p => p.networkId === msg.winnerId);
        if (winner) winner.wins++;
        UI.showRoundEnd(winner, this.players, this.round);
    }

    handleOnlineGameOver(msg) {
        this.state = 'gameOver';
        let winner = this.players.find(p => p.networkId === msg.winnerId);
        if (!winner) winner = this.players[0];
        if (msg.scores) {
            Object.entries(msg.scores).forEach(([nid, wins]) => {
                const idx = this.onlinePlayerMap[nid];
                if (idx !== undefined) this.players[idx].wins = wins;
            });
        }
        UI.showGameOver(winner, this.players);
    }

    // ====== GAME ROUNDS ======
    startRound() {
        this.round++;
        this.roundTimer = this.maxRoundTime;
        this.state = 'countdown';
        this.countdownTimer = 180;
        this.tick = 0;

        this.spellManager.clear();
        this.particles.clear();
        this.particles.initAmbient(this.currentMap, this.W, this.H);

        this.players.forEach((p, i) => {
            const spawn = this.currentMap.spawns[i] || this.currentMap.spawns[0];
            if (this.round === 1) {
                p.fullReset(spawn.x, spawn.y);
            } else {
                p.reset(spawn.x, spawn.y);
            }
        });

        UI.announce('ROUND ' + this.round, 1500);
        setTimeout(() => UI.announce('FIGHT!', 800), 2000);
    }

    // ====== UPDATE ======
    update() {
        this.tick++;

        if (this.state === 'countdown') {
            this.countdownTimer--;
            if (this.countdownTimer <= 0) {
                this.state = 'playing';
            }
            this.particles.update();
            return;
        }

        if (this.state !== 'playing') return;

        this.roundTimer--;
        if (this.roundTimer <= 0) {
            this.endRound();
            return;
        }

        this.screenShake = Math.max(0, this.screenShake - 0.5);

        // Update players
        this.players.forEach(p => {
            if (this.isOnline && !p.isLocal && !p.isAI) {
                // Remote players: use synced input
                const remoteInput = this.remoteInputs[p.networkId] || {};
                const fakeKeys = {};
                if (remoteInput.left) fakeKeys[p.controls.left || '_l'] = true;
                if (remoteInput.right) fakeKeys[p.controls.right || '_r'] = true;
                if (remoteInput.jump) fakeKeys[p.controls.jump || '_j'] = true;
                if (remoteInput.dodge) fakeKeys[p.controls.dodge || '_d'] = true;
                // Remote players are position-synced, minimal local simulation
                return;
            }

            if (p.isAI) this.updateAI(p);
            p.update(this.keys, this.currentMap.platforms, this.currentMap);

            // Spell casting (local player or AI)
            if (p.alive && !p.dodging && p.hitStun <= 0) {
                const spellControls = p.isLocal ? CONTROL_SCHEMES[0] : p.controls;
                if (this.keys[spellControls.spell1]) {
                    if (this.spellManager.castSpell(p, 0)) {
                        if (this.isOnline && p.isLocal) {
                            Network.sendSpellCast(0, p.x, p.y, p.facingRight, this.tick);
                        }
                    }
                    this.keys[spellControls.spell1] = false;
                }
                if (this.keys[spellControls.spell2]) {
                    if (this.spellManager.castSpell(p, 1)) {
                        if (this.isOnline && p.isLocal) {
                            Network.sendSpellCast(1, p.x, p.y, p.facingRight, this.tick);
                        }
                    }
                    this.keys[spellControls.spell2] = false;
                }
            }

            // Respawn
            if (!p.alive && p.respawnTimer <= 0 && p.lives > 0) {
                const spawn = this.currentMap.spawns[p.id] || this.currentMap.spawns[0];
                p.respawn(spawn.x, spawn.y);
                this.particles.emit(spawn.x + 20, spawn.y + 20, 15, {
                    color: p.character.color, speed: 3, size: 4, life: 30, gravity: -0.05
                });
            }
        });

        // Update spells
        this.spellManager.update(this.currentMap.platforms);

        // Check spell hits
        this.players.forEach(p => {
            if (!p.alive || p.invincible > 0) return;

            // In online mode, only check hits on local player (each client handles their own damage)
            if (this.isOnline && !p.isLocal) return;

            const hits = this.spellManager.checkHit(p);
            hits.forEach(hit => {
                const killed = p.takeDamage(hit.damage, hit.knockbackX, hit.knockbackY);
                if (hit.dot) p.applyDot(hit.dotDamage, hit.dotDuration, hit.color);
                if (hit.slow) p.applySlow(90);

                if (killed) {
                    this.particles.deathExplode(p.x + p.width / 2, p.y + p.height / 2, p.character.color);
                    this.screenShake = 10;
                }

                if (hit.explosive) {
                    this.players.forEach(other => {
                        if (other.id === p.id || !other.alive) return;
                        if (this.isOnline && !other.isLocal) return;
                        const dist = Math.hypot(other.x + other.width / 2 - hit.x, other.y + other.height / 2 - hit.y);
                        if (dist < hit.explosionRadius) {
                            const dir = other.x > hit.x ? 1 : -1;
                            other.takeDamage(hit.damage * 0.5, dir * 5, -5);
                        }
                    });
                }
            });
        });

        this.particles.update();

        // Check round end (host authority in online)
        if (!this.isOnline || this.isHost) {
            this.checkRoundEnd();
        }

        // Host sends round timer sync periodically
        if (this.isOnline && this.isHost && this.tick % 60 === 0) {
            Network.sendGameState({ roundTimer: this.roundTimer }, this.tick);
        }
    }

    updateAI(ai) {
        if (!ai.alive) return;

        let nearest = null;
        let nearestDist = Infinity;

        this.players.forEach(p => {
            if (p.id === ai.id || !p.alive) return;
            const dist = Math.hypot(p.x - ai.x, p.y - ai.y);
            if (dist < nearestDist) {
                nearestDist = dist;
                nearest = p;
            }
        });

        if (!nearest) return;

        const dx = nearest.x - ai.x;
        const dy = nearest.y - ai.y;

        if (Math.abs(dx) > 60) {
            ai.facingRight = dx > 0;
            ai.vx = dx > 0 ? ai.speed : -ai.speed;
        }

        if (dy < -40 || (ai.grounded && Math.random() < 0.02)) {
            if (ai.grounded) {
                ai.vy = ai.jumpPower;
                ai.grounded = false;
            }
        }

        if (nearestDist < 200 && Math.random() < 0.04) {
            this.spellManager.castSpell(ai, 0);
        }
        if (nearestDist < 150 && Math.random() < 0.02) {
            this.spellManager.castSpell(ai, 1);
        }

        this.spellManager.spells.forEach(s => {
            if (s.owner === ai.id) return;
            const sd = Math.hypot(s.x - ai.x, s.y - ai.y);
            if (sd < 80 && ai.dodgeCooldown <= 0 && Math.random() < 0.3) {
                ai.dodging = true;
                ai.dodgeTimer = 12;
                ai.dodgeCooldown = 45;
                ai.vx = (Math.random() > 0.5 ? 1 : -1) * 12;
                ai.vy = -2;
            }
        });
    }

    checkRoundEnd() {
        const aliveWithLives = this.players.filter(p => p.alive || p.lives > 0);
        if (aliveWithLives.length <= 1) {
            if (aliveWithLives.length === 1) {
                aliveWithLives[0].wins++;
            }
            this.endRound();
        }
    }

    endRound() {
        this.state = 'roundEnd';

        let winner = null;
        let maxHp = -1;
        this.players.forEach(p => {
            if (p.alive && p.hp > maxHp) {
                maxHp = p.hp;
                winner = p;
            }
        });

        if (winner && !this.players.find(p => p.id !== winner.id && p.alive)) {
            // Clear winner already has win from checkRoundEnd
        } else if (winner) {
            winner.wins++;
        }

        // Online: host notifies others
        if (this.isOnline && this.isHost) {
            const scores = {};
            this.players.forEach(p => {
                if (p.networkId) scores[p.networkId] = p.wins;
            });
            Network.sendRoundEnd(winner?.networkId, scores);
        }

        UI.showRoundEnd(winner, this.players, this.round);

        const maxWins = Math.ceil(this.maxRounds / 2);
        const gameWinner = this.players.find(p => p.wins >= maxWins);
        if (gameWinner || this.round >= this.maxRounds) {
            setTimeout(() => this.endGame(), 2000);
        }
    }

    endGame() {
        this.state = 'gameOver';
        let winner = this.players[0];
        this.players.forEach(p => {
            if (p.wins > winner.wins) winner = p;
        });

        if (this.isOnline && this.isHost) {
            const scores = {};
            this.players.forEach(p => {
                if (p.networkId) scores[p.networkId] = p.wins;
            });
            Network.sendGameOver(winner.networkId, scores);
        }

        if (this.syncInterval) {
            clearInterval(this.syncInterval);
            this.syncInterval = null;
        }

        UI.showGameOver(winner, this.players);
    }

    nextRound() {
        if (this.round >= this.maxRounds) {
            this.endGame();
            return;
        }
        this.startRound();
    }

    // ====== DRAW ======
    draw() {
        const ctx = this.ctx;

        ctx.save();
        if (this.screenShake > 0) {
            const sx = (Math.random() - 0.5) * this.screenShake * 2;
            const sy = (Math.random() - 0.5) * this.screenShake * 2;
            ctx.translate(sx, sy);
        }

        if (this.currentMap) {
            MapRenderer.drawMap(ctx, this.currentMap, this.W, this.H, this.tick);
        } else {
            this.drawMenuBg(ctx);
        }

        if (this.state === 'menu' || this.state === 'gameOver') {
            this.drawMenuBg(ctx);
            ctx.restore();
            return;
        }

        this.spellManager.draw(ctx, this.tick);
        this.players.forEach(p => p.draw(ctx, this.tick));
        this.particles.draw(ctx);

        if (this.state === 'countdown' && this.countdownTimer > 60) {
            const num = Math.ceil(this.countdownTimer / 60);
            ctx.fillStyle = 'rgba(0,0,0,0.5)';
            ctx.fillRect(0, 0, this.W, this.H);
            ctx.fillStyle = '#fff';
            ctx.font = '48px "Press Start 2P"';
            ctx.textAlign = 'center';
            ctx.fillText(num > 3 ? '' : num, this.W / 2, this.H / 2);
        }

        ctx.restore();

        if (this.state === 'playing' || this.state === 'countdown') {
            UI.updateHUD(this.players, this.roundTimer, this.round);
        }
    }

    drawMenuBg(ctx) {
        const grad = ctx.createLinearGradient(0, 0, 0, this.H);
        grad.addColorStop(0, '#0a0a1a');
        grad.addColorStop(0.5, '#1a0a2e');
        grad.addColorStop(1, '#0a0a1a');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, this.W, this.H);

        ctx.fillStyle = '#a855f7';
        for (let i = 0; i < 20; i++) {
            const x = (this.tick * 0.3 + i * 130) % (this.W + 40) - 20;
            const y = (Math.sin(this.tick * 0.01 + i) * 80) + this.H / 2;
            ctx.globalAlpha = 0.1 + Math.sin(this.tick * 0.02 + i * 0.5) * 0.05;
            ctx.fillRect(x, y, 4, 4);
        }
        ctx.globalAlpha = 1;
    }

    loop() {
        this.update();
        this.draw();
        requestAnimationFrame(() => this.loop());
    }

    start() {
        this.loop();
    }
}
