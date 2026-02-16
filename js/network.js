// Network Manager - WebSocket client for multiplayer
const Network = {
    ws: null,
    connected: false,
    myId: null,
    myName: 'Wizard',
    roomCode: null,
    isHost: false,
    ping: 0,
    pingInterval: null,
    onMessage: null, // callback for UI
    reconnectAttempts: 0,
    maxReconnectAttempts: 5,
    serverUrl: null,

    connect(url) {
        if (this.ws && this.ws.readyState === WebSocket.OPEN) return;

        this.serverUrl = url || this.getServerUrl();

        try {
            this.ws = new WebSocket(this.serverUrl);
        } catch (e) {
            console.error('WebSocket connection failed:', e);
            if (this.onMessage) this.onMessage({ type: 'connectionError', message: 'Failed to connect' });
            return;
        }

        this.ws.onopen = () => {
            console.log('Connected to server');
            this.connected = true;
            this.reconnectAttempts = 0;

            // Start ping
            this.pingInterval = setInterval(() => {
                this.send({ type: 'ping', time: Date.now() });
            }, 3000);

            if (this.onMessage) this.onMessage({ type: 'connected' });
        };

        this.ws.onmessage = (event) => {
            let msg;
            try {
                msg = JSON.parse(event.data);
            } catch (e) {
                return;
            }

            // Handle pong
            if (msg.type === 'pong') {
                this.ping = Date.now() - msg.time;
                return;
            }

            // Handle welcome
            if (msg.type === 'welcome') {
                this.myId = msg.id;
            }

            // Track room state
            if (msg.type === 'roomCreated' || msg.type === 'roomJoined') {
                this.roomCode = msg.code;
                this.isHost = msg.type === 'roomCreated';
            }
            if (msg.type === 'leftRoom') {
                this.roomCode = null;
                this.isHost = false;
            }
            if (msg.type === 'becameHost') {
                this.isHost = true;
            }

            // Forward to UI/Game handler
            if (this.onMessage) this.onMessage(msg);
        };

        this.ws.onclose = () => {
            console.log('Disconnected from server');
            this.connected = false;
            clearInterval(this.pingInterval);

            if (this.onMessage) this.onMessage({ type: 'disconnected' });

            // Auto-reconnect
            if (this.reconnectAttempts < this.maxReconnectAttempts) {
                this.reconnectAttempts++;
                console.log(`Reconnecting (attempt ${this.reconnectAttempts})...`);
                setTimeout(() => this.connect(this.serverUrl), 2000 * this.reconnectAttempts);
            }
        };

        this.ws.onerror = (err) => {
            console.error('WebSocket error');
            if (this.onMessage) this.onMessage({ type: 'connectionError', message: 'Connection error' });
        };
    },

    disconnect() {
        this.reconnectAttempts = this.maxReconnectAttempts; // prevent auto-reconnect
        if (this.ws) {
            this.ws.close();
        }
        this.connected = false;
        this.roomCode = null;
        this.isHost = false;
        clearInterval(this.pingInterval);
    },

    send(data) {
        if (this.ws && this.ws.readyState === WebSocket.OPEN) {
            this.ws.send(JSON.stringify(data));
        }
    },

    getServerUrl() {
        // Auto-detect server URL - works for localhost AND deployed servers
        const loc = window.location;
        const protocol = loc.protocol === 'https:' ? 'wss:' : 'ws:';
        // Use current host (works on Render, localhost, etc.)
        return `${protocol}//${loc.host}`;
    },

    // Convenience methods
    setName(name) {
        this.myName = name;
        this.send({ type: 'setName', name });
    },

    createRoom() {
        this.send({ type: 'createRoom' });
    },

    joinRoom(code) {
        this.send({ type: 'joinRoom', code });
    },

    leaveRoom() {
        this.send({ type: 'leaveRoom' });
    },

    listRooms() {
        this.send({ type: 'listRooms' });
    },

    selectCharacter(characterId) {
        this.send({ type: 'selectCharacter', characterId });
    },

    toggleReady() {
        this.send({ type: 'toggleReady' });
    },

    updateSettings(settings) {
        this.send({ type: 'updateSettings', ...settings });
    },

    startGame() {
        this.send({ type: 'startGame' });
    },

    sendInput(input, tick) {
        this.send({ type: 'input', input, tick });
    },

    sendPlayerState(state) {
        this.send({ type: 'playerState', state });
    },

    sendSpellCast(spellIndex, x, y, facingRight, tick) {
        this.send({ type: 'spellCast', spellIndex, x, y, facingRight, tick });
    },

    sendGameState(state, tick) {
        this.send({ type: 'gameState', state, tick });
    },

    sendChat(text) {
        this.send({ type: 'chat', text });
    },

    sendRoundEnd(winnerId, scores) {
        this.send({ type: 'roundEnd', winnerId, scores });
    },

    sendGameOver(winnerId, scores) {
        this.send({ type: 'gameOver', winnerId, scores });
    },

    backToLobby() {
        this.send({ type: 'backToLobby' });
    }
};
