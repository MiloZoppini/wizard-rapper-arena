/**
 * WIZARD RAPPER ARENA - Multiplayer Server
 *
 * WebSocket server for online multiplayer battles.
 * Handles rooms, matchmaking, and game state sync.
 *
 * Run: node server.js
 * Default port: 3000 (or PORT env var)
 */

const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const path = require('path');

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

// Serve static files
app.use(express.static(path.join(__dirname)));

// ========== ROOM MANAGEMENT ==========
const rooms = new Map();
const clients = new Map(); // ws -> clientData

function generateRoomCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 4; i++) {
        code += chars[Math.floor(Math.random() * chars.length)];
    }
    // Make sure it's unique
    if (rooms.has(code)) return generateRoomCode();
    return code;
}

function createRoom(host) {
    const code = generateRoomCode();
    const room = {
        code,
        host: host,
        players: [host],
        maxPlayers: 4,
        state: 'lobby', // lobby, playing, roundEnd
        settings: {
            map: 'studio',
            mode: 'ffa',
            maxRounds: 5
        },
        gameState: null,
        characterSelections: {},
        readyPlayers: new Set(),
        tick: 0,
        roundTimer: 0,
        round: 0,
        playerStates: {},
        spells: [],
        createdAt: Date.now()
    };
    rooms.set(code, room);
    return room;
}

function removePlayerFromRoom(ws) {
    const client = clients.get(ws);
    if (!client || !client.roomCode) return;

    const room = rooms.get(client.roomCode);
    if (!room) return;

    room.players = room.players.filter(p => p !== ws);
    room.readyPlayers.delete(client.id);
    delete room.characterSelections[client.id];
    delete room.playerStates[client.id];

    if (room.players.length === 0) {
        // Delete empty room
        rooms.delete(client.roomCode);
        console.log(`Room ${client.roomCode} deleted (empty)`);
    } else {
        // If host left, assign new host
        if (room.host === ws) {
            room.host = room.players[0];
            const newHostData = clients.get(room.host);
            if (newHostData) {
                send(room.host, { type: 'becameHost' });
            }
        }
        // Notify remaining players
        broadcastToRoom(room, {
            type: 'playerLeft',
            playerId: client.id,
            playerName: client.name,
            players: getRoomPlayerList(room)
        });
    }

    client.roomCode = null;
}

function getRoomPlayerList(room) {
    return room.players.map(ws => {
        const c = clients.get(ws);
        return {
            id: c.id,
            name: c.name,
            characterId: room.characterSelections[c.id] || null,
            ready: room.readyPlayers.has(c.id),
            isHost: ws === room.host
        };
    });
}

function broadcastToRoom(room, msg, excludeWs = null) {
    room.players.forEach(ws => {
        if (ws !== excludeWs && ws.readyState === WebSocket.OPEN) {
            send(ws, msg);
        }
    });
}

function send(ws, data) {
    if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify(data));
    }
}

// ========== GAME STATE SYNC ==========
function startGame(room) {
    room.state = 'playing';
    room.round = 0;
    room.tick = 0;

    // Assign player indices based on join order
    const playerIndices = {};
    room.players.forEach((ws, i) => {
        const c = clients.get(ws);
        playerIndices[c.id] = i;
    });

    broadcastToRoom(room, {
        type: 'gameStart',
        settings: room.settings,
        players: getRoomPlayerList(room),
        playerIndices,
        characterSelections: room.characterSelections
    });
}

function handleGameInput(ws, data, room) {
    const client = clients.get(ws);
    if (!client) return;

    // Relay input to all other players in the room
    broadcastToRoom(room, {
        type: 'playerInput',
        playerId: client.id,
        input: data.input,
        tick: data.tick
    }, ws);
}

function handleGameState(ws, data, room) {
    // Host sends authoritative game state updates
    const client = clients.get(ws);
    if (ws !== room.host) return;

    broadcastToRoom(room, {
        type: 'gameStateUpdate',
        state: data.state,
        tick: data.tick
    }, ws);
}

// ========== WEBSOCKET HANDLER ==========
let clientIdCounter = 0;

wss.on('connection', (ws) => {
    const clientId = 'player_' + (++clientIdCounter);
    clients.set(ws, {
        id: clientId,
        name: 'Wizard ' + clientIdCounter,
        roomCode: null
    });

    send(ws, { type: 'welcome', id: clientId });
    console.log(`Client connected: ${clientId}`);

    ws.on('message', (raw) => {
        let msg;
        try {
            msg = JSON.parse(raw);
        } catch (e) {
            return;
        }

        const client = clients.get(ws);
        if (!client) return;

        switch (msg.type) {
            // ---- LOBBY ----
            case 'setName':
                client.name = (msg.name || 'Wizard').substring(0, 16);
                send(ws, { type: 'nameSet', name: client.name });
                break;

            case 'createRoom':
                removePlayerFromRoom(ws);
                const newRoom = createRoom(ws);
                client.roomCode = newRoom.code;
                send(ws, {
                    type: 'roomCreated',
                    code: newRoom.code,
                    players: getRoomPlayerList(newRoom)
                });
                console.log(`Room created: ${newRoom.code} by ${client.name}`);
                break;

            case 'joinRoom': {
                const code = (msg.code || '').toUpperCase().trim();
                const room = rooms.get(code);
                if (!room) {
                    send(ws, { type: 'error', message: 'Room not found' });
                    break;
                }
                if (room.players.length >= room.maxPlayers) {
                    send(ws, { type: 'error', message: 'Room is full' });
                    break;
                }
                if (room.state !== 'lobby') {
                    send(ws, { type: 'error', message: 'Game already in progress' });
                    break;
                }

                removePlayerFromRoom(ws);
                room.players.push(ws);
                client.roomCode = code;

                send(ws, {
                    type: 'roomJoined',
                    code: room.code,
                    players: getRoomPlayerList(room),
                    settings: room.settings,
                    isHost: false
                });

                broadcastToRoom(room, {
                    type: 'playerJoined',
                    playerId: client.id,
                    playerName: client.name,
                    players: getRoomPlayerList(room)
                }, ws);

                console.log(`${client.name} joined room ${code}`);
                break;
            }

            case 'leaveRoom':
                removePlayerFromRoom(ws);
                send(ws, { type: 'leftRoom' });
                break;

            case 'listRooms': {
                const roomList = [];
                rooms.forEach((room, code) => {
                    if (room.state === 'lobby' && room.players.length < room.maxPlayers) {
                        roomList.push({
                            code,
                            playerCount: room.players.length,
                            maxPlayers: room.maxPlayers,
                            hostName: clients.get(room.host)?.name || 'Unknown',
                            map: room.settings.map
                        });
                    }
                });
                send(ws, { type: 'roomList', rooms: roomList });
                break;
            }

            // ---- CHARACTER SELECTION ----
            case 'selectCharacter': {
                if (!client.roomCode) break;
                const room = rooms.get(client.roomCode);
                if (!room) break;
                room.characterSelections[client.id] = msg.characterId;
                broadcastToRoom(room, {
                    type: 'characterSelected',
                    playerId: client.id,
                    characterId: msg.characterId,
                    players: getRoomPlayerList(room)
                });
                break;
            }

            case 'toggleReady': {
                if (!client.roomCode) break;
                const room = rooms.get(client.roomCode);
                if (!room) break;
                if (room.readyPlayers.has(client.id)) {
                    room.readyPlayers.delete(client.id);
                } else {
                    room.readyPlayers.add(client.id);
                }
                broadcastToRoom(room, {
                    type: 'readyUpdate',
                    playerId: client.id,
                    ready: room.readyPlayers.has(client.id),
                    players: getRoomPlayerList(room)
                });
                break;
            }

            // ---- ROOM SETTINGS (host only) ----
            case 'updateSettings': {
                if (!client.roomCode) break;
                const room = rooms.get(client.roomCode);
                if (!room || ws !== room.host) break;
                if (msg.map) room.settings.map = msg.map;
                if (msg.mode) room.settings.mode = msg.mode;
                if (msg.maxRounds) room.settings.maxRounds = msg.maxRounds;
                broadcastToRoom(room, {
                    type: 'settingsUpdated',
                    settings: room.settings
                });
                break;
            }

            // ---- START GAME (host only) ----
            case 'startGame': {
                if (!client.roomCode) break;
                const room = rooms.get(client.roomCode);
                if (!room || ws !== room.host) break;
                if (room.players.length < 2) {
                    send(ws, { type: 'error', message: 'Need at least 2 players' });
                    break;
                }
                // Check all have characters selected
                const allSelected = room.players.every(pws => {
                    const pc = clients.get(pws);
                    return room.characterSelections[pc.id] != null;
                });
                if (!allSelected) {
                    send(ws, { type: 'error', message: 'All players must select a character' });
                    break;
                }
                startGame(room);
                console.log(`Game started in room ${room.code}`);
                break;
            }

            // ---- GAME INPUT SYNC ----
            case 'input': {
                if (!client.roomCode) break;
                const room = rooms.get(client.roomCode);
                if (!room || room.state !== 'playing') break;
                handleGameInput(ws, msg, room);
                break;
            }

            case 'gameState': {
                if (!client.roomCode) break;
                const room = rooms.get(client.roomCode);
                if (!room) break;
                handleGameState(ws, msg, room);
                break;
            }

            case 'spellCast': {
                if (!client.roomCode) break;
                const room = rooms.get(client.roomCode);
                if (!room) break;
                broadcastToRoom(room, {
                    type: 'spellCast',
                    playerId: client.id,
                    spellIndex: msg.spellIndex,
                    x: msg.x,
                    y: msg.y,
                    facingRight: msg.facingRight,
                    tick: msg.tick
                }, ws);
                break;
            }

            case 'playerState': {
                if (!client.roomCode) break;
                const room = rooms.get(client.roomCode);
                if (!room) break;
                // Relay player state to others
                broadcastToRoom(room, {
                    type: 'playerState',
                    playerId: client.id,
                    state: msg.state
                }, ws);
                break;
            }

            case 'roundEnd': {
                if (!client.roomCode) break;
                const room = rooms.get(client.roomCode);
                if (!room || ws !== room.host) break;
                room.state = 'lobby';
                broadcastToRoom(room, {
                    type: 'roundEnd',
                    winnerId: msg.winnerId,
                    scores: msg.scores
                }, ws);
                break;
            }

            case 'gameOver': {
                if (!client.roomCode) break;
                const room = rooms.get(client.roomCode);
                if (!room || ws !== room.host) break;
                room.state = 'lobby';
                room.readyPlayers.clear();
                broadcastToRoom(room, {
                    type: 'gameOver',
                    winnerId: msg.winnerId,
                    scores: msg.scores
                });
                break;
            }

            case 'backToLobby': {
                if (!client.roomCode) break;
                const room = rooms.get(client.roomCode);
                if (!room) break;
                room.state = 'lobby';
                room.readyPlayers.clear();
                broadcastToRoom(room, {
                    type: 'backToLobby',
                    players: getRoomPlayerList(room),
                    settings: room.settings
                });
                break;
            }

            // ---- CHAT ----
            case 'chat': {
                if (!client.roomCode) break;
                const room = rooms.get(client.roomCode);
                if (!room) break;
                const text = (msg.text || '').substring(0, 100);
                broadcastToRoom(room, {
                    type: 'chat',
                    playerId: client.id,
                    playerName: client.name,
                    text
                });
                break;
            }

            // ---- PING ----
            case 'ping':
                send(ws, { type: 'pong', time: msg.time });
                break;
        }
    });

    ws.on('close', () => {
        removePlayerFromRoom(ws);
        console.log(`Client disconnected: ${clients.get(ws)?.id}`);
        clients.delete(ws);
    });

    ws.on('error', (err) => {
        console.error(`WebSocket error for ${clients.get(ws)?.id}:`, err.message);
    });
});

// ========== CLEANUP STALE ROOMS ==========
setInterval(() => {
    const now = Date.now();
    rooms.forEach((room, code) => {
        // Remove rooms older than 1 hour with no activity
        if (room.players.length === 0 || now - room.createdAt > 3600000) {
            if (room.players.length === 0) {
                rooms.delete(code);
            }
        }
    });
}, 60000);

// ========== START SERVER ==========
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log('');
    console.log('🧙 ═══════════════════════════════════════');
    console.log('   WIZARD RAPPER ARENA - Server Online');
    console.log('   ─────────────────────────────────────');
    console.log(`   🌐 http://localhost:${PORT}`);
    console.log(`   👥 Multiplayer WebSocket active`);
    console.log('   🎮 Share link with friends to play!');
    console.log('═══════════════════════════════════════════');
    console.log('');
});
