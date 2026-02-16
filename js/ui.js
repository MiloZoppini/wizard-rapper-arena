// UI Manager - handles all menus, HUD, and screen transitions
const UI = {
    currentScreen: 'main-menu',
    playerCount: 3,
    selectedCharacters: [0, 1, 2, 3],
    selectedMap: 0,
    selectedMode: 0,
    onlineCharIndex: 0,
    modes: [
        { id: 'ffa', name: 'FREE FOR ALL', desc: 'Every wizard for themselves!' },
        { id: 'lastWizard', name: 'LAST WIZARD', desc: 'One life only. Last one standing wins.' },
    ],
    isOnlineGame: false,
    onlinePlayersData: [],

    init() {
        this.setupMainMenu();
        this.setupPlayerSetup();
        this.setupHowToPlay();
        this.setupGameScreens();
        this.setupOnlineLobby();
    },

    showScreen(id) {
        document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
        const screen = document.getElementById(id);
        if (screen) screen.classList.add('active');
        this.currentScreen = id;
    },

    // === MAIN MENU ===
    setupMainMenu() {
        document.getElementById('btn-online').addEventListener('click', () => {
            this.showScreen('online-lobby');
            this.connectToServer();
            AudioManager.playSound('click');
        });

        document.getElementById('btn-local').addEventListener('click', () => {
            this.isOnlineGame = false;
            this.showScreen('player-setup');
            this.buildPlayerSetup();
            AudioManager.playSound('click');
        });

        document.getElementById('btn-practice').addEventListener('click', () => {
            this.isOnlineGame = false;
            this.playerCount = 1;
            this.showScreen('player-setup');
            this.buildPlayerSetup();
            AudioManager.playSound('click');
        });

        document.getElementById('btn-how-to').addEventListener('click', () => {
            this.showScreen('how-to-play');
            AudioManager.playSound('click');
        });
    },

    // === ONLINE LOBBY ===
    connectToServer() {
        const statusIndicator = document.getElementById('conn-indicator');
        const statusText = document.getElementById('conn-text');
        statusIndicator.className = 'conn-connecting';
        statusText.textContent = 'Connecting...';

        Network.onMessage = (msg) => this.handleNetworkMessage(msg);
        Network.connect();
    },

    setupOnlineLobby() {
        // Name
        document.getElementById('btn-set-name').addEventListener('click', () => {
            const name = document.getElementById('player-name-input').value.trim();
            if (name) Network.setName(name);
            AudioManager.playSound('click');
        });

        document.getElementById('player-name-input').addEventListener('keydown', (e) => {
            e.stopPropagation();
            if (e.key === 'Enter') {
                const name = e.target.value.trim();
                if (name) Network.setName(name);
            }
        });

        // Create/Join
        document.getElementById('btn-create-room').addEventListener('click', () => {
            Network.createRoom();
            AudioManager.playSound('click');
        });

        document.getElementById('btn-join-room').addEventListener('click', () => {
            const code = document.getElementById('room-code-input').value.trim();
            if (code) Network.joinRoom(code);
            AudioManager.playSound('click');
        });

        document.getElementById('room-code-input').addEventListener('keydown', (e) => {
            e.stopPropagation();
            if (e.key === 'Enter') {
                const code = e.target.value.trim();
                if (code) Network.joinRoom(code);
            }
        });

        // Browse
        document.getElementById('btn-browse-rooms').addEventListener('click', () => {
            const browser = document.getElementById('room-browser');
            browser.style.display = browser.style.display === 'none' ? 'block' : 'none';
            Network.listRooms();
            AudioManager.playSound('click');
        });

        document.getElementById('btn-refresh-rooms').addEventListener('click', () => {
            Network.listRooms();
            AudioManager.playSound('click');
        });

        // Room actions
        document.getElementById('btn-copy-code').addEventListener('click', () => {
            navigator.clipboard.writeText(Network.roomCode || '');
            document.getElementById('btn-copy-code').textContent = 'COPIED!';
            setTimeout(() => document.getElementById('btn-copy-code').textContent = 'COPY CODE', 1500);
            AudioManager.playSound('click');
        });

        document.getElementById('btn-leave-room').addEventListener('click', () => {
            Network.leaveRoom();
            AudioManager.playSound('click');
        });

        // Character selection
        document.getElementById('online-char-prev').addEventListener('click', () => {
            this.onlineCharIndex = (this.onlineCharIndex - 1 + CHARACTERS.length) % CHARACTERS.length;
            this.updateOnlineCharPreview();
            Network.selectCharacter(this.onlineCharIndex);
            AudioManager.playSound('click');
        });

        document.getElementById('online-char-next').addEventListener('click', () => {
            this.onlineCharIndex = (this.onlineCharIndex + 1) % CHARACTERS.length;
            this.updateOnlineCharPreview();
            Network.selectCharacter(this.onlineCharIndex);
            AudioManager.playSound('click');
        });

        // Ready / Start
        document.getElementById('btn-online-ready').addEventListener('click', () => {
            Network.toggleReady();
            AudioManager.playSound('click');
        });

        document.getElementById('btn-online-start').addEventListener('click', () => {
            Network.startGame();
            AudioManager.playSound('start');
        });

        // Chat
        document.getElementById('btn-send-chat').addEventListener('click', () => {
            const input = document.getElementById('chat-input');
            if (input.value.trim()) {
                Network.sendChat(input.value.trim());
                input.value = '';
            }
        });

        document.getElementById('chat-input').addEventListener('keydown', (e) => {
            e.stopPropagation();
            if (e.key === 'Enter') {
                const input = e.target;
                if (input.value.trim()) {
                    Network.sendChat(input.value.trim());
                    input.value = '';
                }
            }
        });

        // Back
        document.getElementById('btn-back-online').addEventListener('click', () => {
            Network.disconnect();
            this.showScreen('main-menu');
            AudioManager.playSound('click');
        });
    },

    handleNetworkMessage(msg) {
        const errorEl = document.getElementById('online-error');

        switch (msg.type) {
            case 'connected': {
                document.getElementById('conn-indicator').className = 'conn-on';
                document.getElementById('conn-text').textContent = 'Connected';
                // Set default name
                const savedName = document.getElementById('player-name-input').value.trim();
                if (savedName) Network.setName(savedName);
                break;
            }

            case 'disconnected':
                document.getElementById('conn-indicator').className = 'conn-off';
                document.getElementById('conn-text').textContent = 'Disconnected';
                break;

            case 'connectionError':
                document.getElementById('conn-indicator').className = 'conn-off';
                document.getElementById('conn-text').textContent = 'Error';
                errorEl.textContent = msg.message;
                errorEl.style.display = 'block';
                setTimeout(() => errorEl.style.display = 'none', 3000);
                break;

            case 'error':
                errorEl.textContent = msg.message;
                errorEl.style.display = 'block';
                setTimeout(() => errorEl.style.display = 'none', 3000);
                break;

            case 'roomCreated':
            case 'roomJoined':
                this.showRoomLobby(msg);
                break;

            case 'playerJoined':
            case 'playerLeft':
            case 'characterSelected':
            case 'readyUpdate':
                this.updateRoomPlayers(msg.players);
                if (msg.type === 'playerJoined') {
                    this.addChatMessage(null, `${msg.playerName} joined the room`, true);
                }
                if (msg.type === 'playerLeft') {
                    this.addChatMessage(null, `${msg.playerName} left the room`, true);
                }
                break;

            case 'settingsUpdated':
                this.updateOnlineSettings(msg.settings);
                break;

            case 'leftRoom':
                document.getElementById('room-lobby').style.display = 'none';
                document.getElementById('room-actions').style.display = 'block';
                break;

            case 'becameHost':
                this.updateHostUI(true);
                this.addChatMessage(null, 'You are now the host!', true);
                break;

            case 'roomList':
                this.updateRoomList(msg.rooms);
                break;

            case 'chat':
                this.addChatMessage(msg.playerName, msg.text);
                break;

            case 'gameStart':
                this.startOnlineGame(msg);
                break;

            case 'playerInput':
                if (game && game.isOnline) {
                    game.applyRemoteInput(msg.playerId, msg.input);
                }
                break;

            case 'playerState':
                if (game && game.isOnline) {
                    game.applyRemotePlayerState(msg.playerId, msg.state);
                }
                break;

            case 'spellCast':
                if (game && game.isOnline) {
                    game.applyRemoteSpellCast(msg);
                }
                break;

            case 'gameStateUpdate':
                if (game && game.isOnline) {
                    game.applyHostGameState(msg.state);
                }
                break;

            case 'roundEnd':
                if (game && game.isOnline) {
                    game.handleOnlineRoundEnd(msg);
                }
                break;

            case 'gameOver':
                if (game && game.isOnline) {
                    game.handleOnlineGameOver(msg);
                }
                break;

            case 'backToLobby':
                this.showScreen('online-lobby');
                this.showRoomLobby({ code: Network.roomCode, players: msg.players, settings: msg.settings });
                break;
        }

        // Ping display
        if (Network.connected) {
            document.getElementById('ping-display').textContent = `${Network.ping}ms`;
        }
    },

    showRoomLobby(msg) {
        document.getElementById('room-actions').style.display = 'none';
        document.getElementById('room-browser').style.display = 'none';
        document.getElementById('room-lobby').style.display = 'block';
        document.getElementById('room-code-display').textContent = msg.code;

        this.updateRoomPlayers(msg.players);
        this.updateOnlineCharPreview();

        if (msg.settings) {
            this.updateOnlineSettings(msg.settings);
        }

        // Send initial character selection
        Network.selectCharacter(this.onlineCharIndex);

        this.updateHostUI(Network.isHost);
    },

    updateHostUI(isHost) {
        const settingsDiv = document.getElementById('online-settings');
        const startBtn = document.getElementById('btn-online-start');
        settingsDiv.style.display = isHost ? 'block' : 'none';
        startBtn.style.display = isHost ? 'block' : 'none';

        if (isHost) {
            this.buildOnlineSettings();
        }
    },

    buildOnlineSettings() {
        // Maps
        const mapContainer = document.getElementById('online-map-options');
        mapContainer.innerHTML = '';
        MAPS.forEach((map) => {
            const btn = document.createElement('button');
            btn.className = 'map-option';
            btn.textContent = map.name;
            btn.addEventListener('click', () => {
                Network.updateSettings({ map: map.id });
                AudioManager.playSound('click');
            });
            mapContainer.appendChild(btn);
        });

        // Modes
        const modeContainer = document.getElementById('online-mode-options');
        modeContainer.innerHTML = '';
        this.modes.forEach((mode) => {
            const btn = document.createElement('button');
            btn.className = 'mode-option';
            btn.textContent = mode.name;
            btn.addEventListener('click', () => {
                Network.updateSettings({ mode: mode.id });
                AudioManager.playSound('click');
            });
            modeContainer.appendChild(btn);
        });
    },

    updateOnlineSettings(settings) {
        // Highlight active map
        document.querySelectorAll('#online-map-options .map-option').forEach(btn => {
            const mapName = btn.textContent;
            const map = MAPS.find(m => m.name === mapName);
            btn.classList.toggle('active', map && map.id === settings.map);
        });

        // Highlight active mode
        document.querySelectorAll('#online-mode-options .mode-option').forEach(btn => {
            const modeName = btn.textContent;
            const mode = this.modes.find(m => m.name === modeName);
            btn.classList.toggle('active', mode && mode.id === settings.mode);
        });
    },

    updateRoomPlayers(players) {
        this.onlinePlayersData = players;
        const container = document.getElementById('online-player-list');
        container.innerHTML = '';

        players.forEach(p => {
            const card = document.createElement('div');
            const classes = ['online-player-card'];
            if (p.ready) classes.push('ready');
            if (p.isHost) classes.push('host');
            card.className = classes.join(' ');

            const charName = p.characterId != null ? CHARACTERS[p.characterId]?.name : 'Choosing...';
            const charColor = p.characterId != null ? CHARACTERS[p.characterId]?.color : '#6b7280';

            card.innerHTML = `
                <div class="player-card-name" style="color:${charColor}">${p.isHost ? '👑 ' : ''}${p.name}</div>
                <div class="player-card-char">${charName}</div>
                <div class="player-card-status" style="color:${p.ready ? '#22c55e' : '#6b7280'}">${p.ready ? '✓ READY' : 'NOT READY'}</div>
            `;
            container.appendChild(card);
        });
    },

    updateOnlineCharPreview() {
        const char = CHARACTERS[this.onlineCharIndex];
        const container = document.getElementById('online-char-preview-container');

        // Replace canvas
        const oldCanvas = document.getElementById('online-char-preview');
        const newCanvas = PixelRenderer.spriteToCanvas(char.sprites.idle, 5);
        newCanvas.id = 'online-char-preview';
        newCanvas.className = 'char-preview';
        oldCanvas.replaceWith(newCanvas);

        document.getElementById('online-char-name').textContent = char.name;
        document.getElementById('online-char-name').style.color = char.color;
        document.getElementById('online-char-element').textContent = char.element + ' Wizard';
        document.getElementById('online-char-element').style.color = char.color;
    },

    updateRoomList(roomList) {
        const container = document.getElementById('room-list');
        container.innerHTML = '';

        if (roomList.length === 0) {
            container.innerHTML = '<div style="font-size:8px;color:#6b7280;padding:10px;text-align:center">No rooms available</div>';
            return;
        }

        roomList.forEach(room => {
            const item = document.createElement('div');
            item.className = 'room-list-item';
            item.innerHTML = `
                <div>
                    <span style="color:#f59e0b">${room.code}</span>
                    <span style="color:#6b7280;margin-left:8px">${room.hostName}</span>
                </div>
                <div>
                    <span style="color:#9ca3af">${room.playerCount}/${room.maxPlayers}</span>
                    <button class="room-list-join" data-code="${room.code}">JOIN</button>
                </div>
            `;
            item.querySelector('.room-list-join').addEventListener('click', () => {
                Network.joinRoom(room.code);
                AudioManager.playSound('click');
            });
            container.appendChild(item);
        });
    },

    addChatMessage(name, text, isSystem = false) {
        const container = document.getElementById('chat-messages');
        const msg = document.createElement('div');
        msg.className = 'chat-msg' + (isSystem ? ' system' : '');
        if (isSystem) {
            msg.textContent = '» ' + text;
        } else {
            msg.innerHTML = `<span class="chat-name">${name}:</span> ${text}`;
        }
        container.appendChild(msg);
        container.scrollTop = container.scrollHeight;
    },

    startOnlineGame(msg) {
        this.isOnlineGame = true;

        const configs = [];
        const orderedPlayers = msg.players;
        const indices = msg.playerIndices;

        // Build player configs in order
        orderedPlayers.forEach(p => {
            const charIdx = msg.characterSelections[p.id] || 0;
            configs.push({
                characterIndex: charIdx,
                playerId: p.id,
                playerName: p.name,
                isLocal: p.id === Network.myId
            });
        });

        const mapId = msg.settings.map;
        const mode = msg.settings.mode;

        game.setupOnlineGame(configs, mapId, mode, Network.myId, Network.isHost);
        this.showScreen('game-hud');
        this.buildHUD(game.players);

        // Show ping
        const pingEl = document.getElementById('online-ping');
        if (pingEl) pingEl.style.display = 'block';
    },

    // === PLAYER SETUP (local) ===
    setupPlayerSetup() {
        document.querySelectorAll('.count-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                this.playerCount = parseInt(btn.dataset.count);
                document.querySelectorAll('.count-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.buildPlayerSetup();
                AudioManager.playSound('click');
            });
        });

        document.getElementById('btn-back-menu').addEventListener('click', () => {
            this.showScreen('main-menu');
            AudioManager.playSound('click');
        });

        document.getElementById('btn-start-game').addEventListener('click', () => {
            this.startLocalGame();
            AudioManager.playSound('start');
        });

        this.buildMapOptions();
        this.buildModeOptions();
    },

    buildPlayerSetup() {
        const container = document.getElementById('player-selectors');
        container.innerHTML = '';

        const countSelect = document.getElementById('player-count-select');
        countSelect.style.display = this.playerCount === 1 ? 'none' : 'flex';

        const count = this.playerCount === 1 ? 1 : this.playerCount;

        for (let i = 0; i < count; i++) {
            const sel = document.createElement('div');
            sel.className = 'player-selector';
            sel.style.borderColor = CHARACTERS[this.selectedCharacters[i]].color;

            const char = CHARACTERS[this.selectedCharacters[i]];

            const previewCanvas = PixelRenderer.spriteToCanvas(char.sprites.idle, 5);
            previewCanvas.className = 'char-preview';

            sel.innerHTML = `
                <h3 style="color: ${['#60a5fa','#ef4444','#22c55e','#f59e0b'][i]}">
                    ${this.playerCount === 1 ? 'YOUR WIZARD' : 'PLAYER ' + (i + 1)}
                </h3>
            `;
            sel.appendChild(previewCanvas);

            const nameDiv = document.createElement('div');
            nameDiv.className = 'char-name';
            nameDiv.textContent = char.name;
            sel.appendChild(nameDiv);

            const elemDiv = document.createElement('div');
            elemDiv.className = 'char-element';
            elemDiv.textContent = char.element + ' Wizard';
            elemDiv.style.color = char.color;
            sel.appendChild(elemDiv);

            const statsDiv = document.createElement('div');
            statsDiv.style.cssText = 'font-size:7px; color:#9ca3af; margin-top:4px; width:100%;';
            statsDiv.innerHTML = `
                <div style="display:flex;justify-content:space-between;margin:2px 0">
                    <span>SPD</span><span>${'█'.repeat(char.stats.speed)}${'░'.repeat(5-char.stats.speed)}</span>
                </div>
                <div style="display:flex;justify-content:space-between;margin:2px 0">
                    <span>PWR</span><span>${'█'.repeat(char.stats.power)}${'░'.repeat(5-char.stats.power)}</span>
                </div>
                <div style="display:flex;justify-content:space-between;margin:2px 0">
                    <span>DEF</span><span>${'█'.repeat(char.stats.defense)}${'░'.repeat(5-char.stats.defense)}</span>
                </div>
            `;
            sel.appendChild(statsDiv);

            const nav = document.createElement('div');
            nav.className = 'char-nav';
            const prevBtn = document.createElement('button');
            prevBtn.textContent = '◀';
            prevBtn.addEventListener('click', () => {
                this.selectedCharacters[i] = (this.selectedCharacters[i] - 1 + CHARACTERS.length) % CHARACTERS.length;
                this.buildPlayerSetup();
                AudioManager.playSound('click');
            });
            const nextBtn = document.createElement('button');
            nextBtn.textContent = '▶';
            nextBtn.addEventListener('click', () => {
                this.selectedCharacters[i] = (this.selectedCharacters[i] + 1) % CHARACTERS.length;
                this.buildPlayerSetup();
                AudioManager.playSound('click');
            });
            nav.appendChild(prevBtn);
            nav.appendChild(nextBtn);
            sel.appendChild(nav);

            container.appendChild(sel);
        }
    },

    buildMapOptions() {
        const container = document.getElementById('map-options');
        container.innerHTML = '';
        MAPS.forEach((map, i) => {
            const btn = document.createElement('button');
            btn.className = 'map-option' + (i === this.selectedMap ? ' active' : '');
            btn.textContent = map.name;
            btn.addEventListener('click', () => {
                this.selectedMap = i;
                this.buildMapOptions();
                AudioManager.playSound('click');
            });
            container.appendChild(btn);
        });
    },

    buildModeOptions() {
        const container = document.getElementById('mode-options');
        container.innerHTML = '';
        this.modes.forEach((mode, i) => {
            const btn = document.createElement('button');
            btn.className = 'mode-option' + (i === this.selectedMode ? ' active' : '');
            btn.textContent = mode.name;
            btn.title = mode.desc;
            btn.addEventListener('click', () => {
                this.selectedMode = i;
                this.buildModeOptions();
                AudioManager.playSound('click');
            });
            container.appendChild(btn);
        });
    },

    startLocalGame() {
        const count = this.playerCount === 1 ? 1 : this.playerCount;
        const configs = [];
        for (let i = 0; i < count; i++) {
            configs.push({ characterIndex: this.selectedCharacters[i] });
        }

        const mapId = MAPS[this.selectedMap].id;
        const mode = this.modes[this.selectedMode].id;

        game.setupGame(configs, mapId, mode);
        this.showScreen('game-hud');
        this.buildHUD(game.players);
    },

    // === HOW TO PLAY ===
    setupHowToPlay() {
        document.getElementById('btn-back-how').addEventListener('click', () => {
            this.showScreen('main-menu');
            AudioManager.playSound('click');
        });
    },

    // === GAME HUD ===
    buildHUD(players) {
        const container = document.getElementById('player-huds');
        container.innerHTML = '';

        players.forEach(p => {
            const hud = document.createElement('div');
            hud.className = 'player-hud';
            hud.id = `hud-p${p.id}`;
            hud.style.borderColor = p.character.color;

            const avatar = PixelRenderer.spriteToCanvas(p.character.sprites.idle, 2);
            avatar.className = 'hud-avatar';

            const info = document.createElement('div');
            info.className = 'hud-info';

            const name = document.createElement('div');
            name.className = 'hud-name';
            name.style.color = p.character.color;
            const displayName = p.onlineName || (p.isAI ? 'CPU' : 'P' + (p.id + 1));
            name.textContent = displayName + ' ' + p.character.name.split(' ')[0];

            const hpBg = document.createElement('div');
            hpBg.className = 'health-bar-bg';
            const hpFill = document.createElement('div');
            hpFill.className = 'health-bar-fill';
            hpFill.id = `hp-fill-${p.id}`;
            hpFill.style.background = p.character.color;
            hpFill.style.width = '100%';
            hpBg.appendChild(hpFill);

            const livesDiv = document.createElement('div');
            livesDiv.className = 'hud-lives';
            livesDiv.id = `lives-${p.id}`;
            for (let l = 0; l < 3; l++) {
                const pip = document.createElement('div');
                pip.className = 'life-pip';
                livesDiv.appendChild(pip);
            }

            const spellsDiv = document.createElement('div');
            spellsDiv.className = 'hud-spells';
            p.character.spells.forEach((spell, si) => {
                const icon = document.createElement('div');
                icon.className = 'spell-icon';
                icon.id = `spell-${p.id}-${si}`;
                icon.style.borderColor = p.character.color;
                icon.innerHTML = `<span style="font-size:10px">${spell.icon}</span>`;
                const cd = document.createElement('div');
                cd.className = 'spell-cooldown';
                cd.id = `spell-cd-${p.id}-${si}`;
                icon.appendChild(cd);
                spellsDiv.appendChild(icon);
            });

            info.appendChild(name);
            info.appendChild(hpBg);
            info.appendChild(livesDiv);
            info.appendChild(spellsDiv);

            hud.appendChild(avatar);
            hud.appendChild(info);
            container.appendChild(hud);
        });
    },

    updateHUD(players, roundTimer, round) {
        players.forEach(p => {
            const hpFill = document.getElementById(`hp-fill-${p.id}`);
            if (hpFill) {
                const ratio = Math.max(0, p.hp / p.maxHp) * 100;
                hpFill.style.width = ratio + '%';
                if (ratio > 50) hpFill.style.background = p.character.color;
                else if (ratio > 25) hpFill.style.background = '#f59e0b';
                else hpFill.style.background = '#ef4444';
            }

            const livesDiv = document.getElementById(`lives-${p.id}`);
            if (livesDiv) {
                const pips = livesDiv.querySelectorAll('.life-pip');
                pips.forEach((pip, i) => {
                    pip.className = 'life-pip' + (i >= p.lives ? ' lost' : '');
                });
            }

            p.character.spells.forEach((spell, si) => {
                const cd = document.getElementById(`spell-cd-${p.id}-${si}`);
                if (cd) {
                    const ratio = p.cooldowns[si] / spell.cooldown;
                    cd.style.height = (ratio * 100) + '%';
                }
            });

            const hud = document.getElementById(`hud-p${p.id}`);
            if (hud) hud.style.opacity = p.alive ? '1' : '0.4';
        });

        const timerEl = document.getElementById('game-timer');
        if (timerEl) {
            const secs = Math.ceil(roundTimer / 60);
            timerEl.textContent = secs > 0 ? secs + 's' : '';
            timerEl.style.color = secs <= 10 ? '#ef4444' : '#fff';
        }

        const roundEl = document.getElementById('round-indicator');
        if (roundEl) roundEl.textContent = `ROUND ${round}`;

        // Online ping
        if (this.isOnlineGame) {
            const pingEl = document.getElementById('online-ping');
            if (pingEl) pingEl.textContent = `PING: ${Network.ping}ms`;
        }
    },

    // === ROUND END ===
    showRoundEnd(winner, players, round) {
        this.showScreen('round-end');

        const title = document.getElementById('round-end-title');
        if (winner) {
            const name = winner.onlineName || winner.character.name;
            title.textContent = `${name} WINS!`;
            title.style.color = winner.character.color;
        } else {
            title.textContent = 'DRAW!';
            title.style.color = '#f59e0b';
        }

        const scoresDiv = document.getElementById('round-scores');
        scoresDiv.innerHTML = '';
        players.forEach(p => {
            const card = document.createElement('div');
            card.className = 'score-card' + (winner && p.id === winner.id ? ' winner' : '');
            card.style.borderColor = p.character.color;
            const name = p.onlineName || (p.isAI ? 'CPU' : 'P' + (p.id + 1));
            card.innerHTML = `
                <div class="name" style="color:${p.character.color}">${name}</div>
                <div class="wins">${p.wins}</div>
                <div class="wins-label">WINS</div>
            `;
            scoresDiv.appendChild(card);
        });
    },

    // === GAME OVER ===
    showGameOver(winner, players) {
        setTimeout(() => {
            this.showScreen('game-over');

            const name = winner.onlineName || winner.character.name;
            const title = document.getElementById('winner-title');
            title.textContent = `${name} IS THE CHAMPION!`;
            title.style.color = winner.character.color;

            const scoresDiv = document.getElementById('final-scores');
            scoresDiv.innerHTML = '';
            const sorted = [...players].sort((a, b) => b.wins - a.wins);
            sorted.forEach((p, i) => {
                const card = document.createElement('div');
                card.className = 'score-card' + (i === 0 ? ' winner' : '');
                card.style.borderColor = p.character.color;
                const medal = i === 0 ? '👑' : i === 1 ? '🥈' : i === 2 ? '🥉' : '';
                const pName = p.onlineName || (p.isAI ? 'CPU' : 'P' + (p.id + 1));
                card.innerHTML = `
                    <div class="name" style="color:${p.character.color}">${medal} ${pName}</div>
                    <div style="font-size:8px;color:#9ca3af;margin-bottom:4px">${p.character.name}</div>
                    <div class="wins">${p.wins}</div>
                    <div class="wins-label">WINS</div>
                `;
                scoresDiv.appendChild(card);
            });
        }, 500);
    },

    setupGameScreens() {
        document.getElementById('btn-next-round').addEventListener('click', () => {
            this.showScreen('game-hud');
            this.buildHUD(game.players);
            game.nextRound();
            AudioManager.playSound('click');
        });

        document.getElementById('btn-rematch').addEventListener('click', () => {
            if (this.isOnlineGame) {
                Network.backToLobby();
            } else {
                this.startLocalGame();
            }
            AudioManager.playSound('start');
        });

        document.getElementById('btn-back-main').addEventListener('click', () => {
            game.state = 'menu';
            game.isOnline = false;
            if (this.isOnlineGame) {
                Network.backToLobby();
                this.showScreen('online-lobby');
            } else {
                this.showScreen('main-menu');
            }
            AudioManager.playSound('click');
        });
    },

    announce(text, duration) {
        const el = document.getElementById('announcer');
        el.textContent = text;
        el.classList.add('show');
        setTimeout(() => el.classList.remove('show'), duration || 1000);
    }
};
