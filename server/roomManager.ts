import crypto from 'crypto';
import type WebSocket from 'ws';
import {
  MAX_PLAYERS,
  MIN_PLAYERS,
  type ActivityEvent,
  type ChatMessage,
  type ClientToServerMessage,
  type ClueEntry,
  type Difficulty,
  type GamePhase,
  type PrivatePlayerState,
  type PublicPlayer,
  type PublicRoomState,
  type ResultsPayload,
  type RoomSettings,
  type ServerToClientMessage,
  type VoteTallyItem,
  type WordCategory,
} from '../src/game/types';
import { AVATAR_OPTIONS, DEFAULT_AVATAR_ID, isAvatarSelectable } from '../src/game/avatars';
import { filterWordPairs } from '../src/game/words';
import {
  clampSettings,
  computeMatchResults,
  distributeWords,
  generateRoomCode,
  getDefaultSettings,
  isGuessMatch,
  sanitizeChatMessage,
  sanitizeRoomCode,
  sanitizeUsername,
  shuffleOrder,
  tallyVotes,
  validateClue,
} from '../src/game/rules';
import type { LeaderboardStore } from './leaderboardStore';

interface ServerPlayer {
  id: string;
  profileId: string;
  sessionToken: string;
  username: string;
  avatarId: string;
  isHost: boolean;
  ready: boolean;
  connected: boolean;
  disconnectedAt: number | null;
  score: number;
  wins: number;
  losses: number;
  seenWord: boolean;
  readyToVote: boolean;
  joinedAt: number;
}

interface SecretRoundData {
  pairId: string;
  category: WordCategory;
  difficulty: Difficulty;
  mainWord: string;
  imposterWord: string;
  imposterId: string;
  assignments: Record<string, string>; // playerId -> private word
  votes: Record<string, string>; // voterId -> targetId
  lastTallies: VoteTallyItem[];
  caughtImposter: boolean;
  wasTie: boolean;
  imposterGuess: string | null;
  imposterGuessCorrect: boolean;
}

interface ServerRoom {
  code: string;
  phase: GamePhase;
  settings: RoomSettings;
  hostId: string;
  players: ServerPlayer[];
  roundNumber: number;
  matchNumber: number;
  turnOrder: string[];
  currentTurnIndex: number;
  clues: ClueEntry[];
  chat: ChatMessage[];
  activity: ActivityEvent[];
  phaseEndsAt: number | null;
  revoteCandidateIds: string[];
  usedPairIds: Set<string>;
  secret: SecretRoundData | null;
  results: ResultsPayload | null;
  lastActivityAt: number;
  hostGraceEndsAt: number | null;
}

interface ClientBinding {
  roomCode: string;
  playerId: string;
}

const VALID_AVATAR_IDS = new Set(AVATAR_OPTIONS.map((a) => a.id));
const REVEAL_DURATION_MS = 28_000;
const FINAL_GUESS_DURATION_MS = 22_000;
const HOST_GRACE_MS = 10_000;
const ROOM_IDLE_TTL_MS = 20 * 60_000;
const MAX_CHAT_HISTORY = 120;
const MAX_ACTIVITY_HISTORY = 40;

function makeId(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(6).toString('hex')}`;
}

function safeTokenEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function sanitizeAvatar(raw?: string): string {
  if (raw && VALID_AVATAR_IDS.has(raw) && isAvatarSelectable(raw)) return raw;
  return DEFAULT_AVATAR_ID;
}

function sanitizeProfileId(raw?: string): string {
  if (typeof raw === 'string' && /^pf_[a-f0-9]{12,32}$/.test(raw)) {
    return raw;
  }
  return `pf_${crypto.randomBytes(10).toString('hex')}`;
}

export class RoomManager {
  private rooms = new Map<string, ServerRoom>();
  private clients = new Map<WebSocket, ClientBinding>();
  private playerSockets = new Map<string, WebSocket>(); // `${roomCode}:${playerId}` -> ws
  private rateLimits = new Map<WebSocket, { windowStart: number; count: number }>();
  private tickInterval: NodeJS.Timeout;

  constructor(private leaderboard: LeaderboardStore) {
    this.tickInterval = setInterval(() => this.tick(), 500);
  }

  dispose(): void {
    clearInterval(this.tickInterval);
  }

  private socketKey(roomCode: string, playerId: string): string {
    return `${roomCode}:${playerId}`;
  }

  private send(ws: WebSocket | undefined, msg: ServerToClientMessage): void {
    if (!ws || ws.readyState !== 1) return;
    try {
      ws.send(JSON.stringify(msg));
    } catch {
      // Ignore send errors on closing sockets
    }
  }

  private sendError(ws: WebSocket, message: string): void {
    this.send(ws, { type: 'error', error: message });
  }

  private checkRateLimit(ws: WebSocket): boolean {
    const now = Date.now();
    const entry = this.rateLimits.get(ws);
    if (!entry || now - entry.windowStart > 2000) {
      this.rateLimits.set(ws, { windowStart: now, count: 1 });
      return true;
    }
    entry.count += 1;
    return entry.count <= 25;
  }

  private addActivity(room: ServerRoom, text: string): void {
    room.activity.push({
      id: makeId('act'),
      text,
      createdAt: Date.now(),
    });
    if (room.activity.length > MAX_ACTIVITY_HISTORY) {
      room.activity.splice(0, room.activity.length - MAX_ACTIVITY_HISTORY);
    }
  }

  private addSystemChat(room: ServerRoom, text: string): void {
    room.chat.push({
      id: makeId('msg'),
      playerId: 'system',
      username: 'Table',
      text,
      kind: 'system',
      createdAt: Date.now(),
    });
    if (room.chat.length > MAX_CHAT_HISTORY) {
      room.chat.splice(0, room.chat.length - MAX_CHAT_HISTORY);
    }
  }

  /**
   * Builds the public state strictly scrubbed of ALL secret words, imposterId,
   * and unrevealed votes.
   */
  private buildPublicState(room: ServerRoom): PublicRoomState {
    const votedSet = new Set(room.secret ? Object.keys(room.secret.votes) : []);
    const currentTurnPlayerId =
      room.phase === 'clue' ? room.turnOrder[room.currentTurnIndex] ?? null : null;

    const showCaughtImposter = room.phase === 'imposter_guess' && room.secret !== null;
    const caughtPlayer = showCaughtImposter
      ? room.players.find((p) => p.id === room.secret!.imposterId) ?? null
      : null;

    const publicPlayers: PublicPlayer[] = room.players.map((p) => ({
      id: p.id,
      profileId: p.profileId,
      username: p.username,
      avatarId: p.avatarId,
      isHost: p.id === room.hostId,
      ready: p.ready,
      connected: p.connected,
      score: p.score,
      wins: p.wins,
      losses: p.losses,
      seenWord: p.seenWord,
      readyToVote: p.readyToVote,
      hasVoted: votedSet.has(p.id),
      joinedAt: p.joinedAt,
    }));

    return {
      code: room.code,
      phase: room.phase,
      settings: room.settings,
      hostId: room.hostId,
      players: publicPlayers,
      roundNumber: room.roundNumber,
      totalClueRounds: room.settings.clueRounds,
      matchNumber: room.matchNumber,
      turnOrder: room.turnOrder,
      currentTurnPlayerId,
      clues: room.clues,
      chat: room.chat,
      activity: room.activity,
      phaseEndsAt: room.phaseEndsAt,
      serverTime: Date.now(),
      categoryLabel: room.secret?.category ?? null,
      difficultyLabel: room.secret?.difficulty ?? null,
      votedPlayerIds: Array.from(votedSet),
      revoteCandidateIds: room.phase === 'revote' ? [...room.revoteCandidateIds] : [],
      caughtImposterId: caughtPlayer?.id ?? null,
      caughtImposterUsername: caughtPlayer?.username ?? null,
      results: room.phase === 'results' ? room.results : null,
    };
  }

  /**
   * Builds private state for a single player. NEVER sends `isImposter`.
   */
  private buildPrivateState(room: ServerRoom, player: ServerPlayer): PrivatePlayerState {
    const inActiveWordPhase = room.phase !== 'lobby' && room.secret !== null;
    const myWord = inActiveWordPhase ? room.secret!.assignments[player.id] ?? null : null;
    const myVote =
      (room.phase === 'voting' || room.phase === 'revote') && room.secret
        ? room.secret.votes[player.id] ?? null
        : null;
    const canGuessMainWord =
      room.phase === 'imposter_guess' &&
      room.secret !== null &&
      room.secret.imposterId === player.id;

    return {
      playerId: player.id,
      profileId: player.profileId,
      myWord,
      myVote,
      canGuessMainWord,
    };
  }

  private broadcastRoom(room: ServerRoom, includePrivate = false): void {
    const publicState = this.buildPublicState(room);
    for (const player of room.players) {
      const ws = this.playerSockets.get(this.socketKey(room.code, player.id));
      if (!ws) continue;
      this.send(ws, { type: 'state', room: publicState });
      if (includePrivate) {
        this.send(ws, { type: 'private', privateState: this.buildPrivateState(room, player) });
      }
    }
  }

  private sendPrivate(room: ServerRoom, player: ServerPlayer): void {
    const ws = this.playerSockets.get(this.socketKey(room.code, player.id));
    if (!ws) return;
    this.send(ws, { type: 'private', privateState: this.buildPrivateState(room, player) });
  }

  getRoomPreview(rawCode: string): {
    exists: boolean;
    code: string;
    phase?: GamePhase;
    playerCount?: number;
    maxPlayers?: number;
    category?: string;
    difficulty?: string;
  } {
    const code = sanitizeRoomCode(rawCode);
    const room = this.rooms.get(code);
    if (!room) return { exists: false, code };
    return {
      exists: true,
      code: room.code,
      phase: room.phase,
      playerCount: room.players.length,
      maxPlayers: MAX_PLAYERS,
      category: room.settings.category,
      difficulty: room.settings.difficulty,
    };
  }

  handleMessage(ws: WebSocket, rawData: string): void {
    if (!this.checkRateLimit(ws)) {
      this.sendError(ws, 'You are sending actions too quickly. Please slow down.');
      return;
    }

    let msg: ClientToServerMessage;
    try {
      msg = JSON.parse(rawData);
    } catch {
      this.sendError(ws, 'Invalid message format.');
      return;
    }
    if (!msg || typeof msg.type !== 'string') {
      this.sendError(ws, 'Malformed message.');
      return;
    }

    switch (msg.type) {
      case 'ping':
        this.send(ws, { type: 'pong', timestamp: Date.now() });
        return;
      case 'get_leaderboard':
        this.send(ws, { type: 'leaderboard', entries: this.leaderboard.getTop(50) });
        return;
      case 'create_room':
        this.handleCreateRoom(ws, msg);
        return;
      case 'join_room':
        this.handleJoinRoom(ws, msg);
        return;
      case 'reconnect_room':
        this.handleReconnectRoom(ws, msg);
        return;
      case 'leave_room':
        this.handleLeaveRoom(ws);
        return;
      case 'toggle_ready':
        this.handleToggleReady(ws, msg);
        return;
      case 'update_avatar':
        this.handleUpdateAvatar(ws, msg);
        return;
      case 'update_settings':
        this.handleUpdateSettings(ws, msg);
        return;
      case 'start_game':
        this.handleStartGame(ws);
        return;
      case 'ack_word':
        this.handleAckWord(ws);
        return;
      case 'submit_clue':
        this.handleSubmitClue(ws, msg);
        return;
      case 'send_chat':
        this.handleSendChat(ws, msg);
        return;
      case 'ask_question':
        this.handleAskQuestion(ws, msg);
        return;
      case 'toggle_ready_to_vote':
        this.handleToggleReadyToVote(ws, msg);
        return;
      case 'force_advance':
        this.handleForceAdvance(ws);
        return;
      case 'submit_vote':
        this.handleSubmitVote(ws, msg);
        return;
      case 'submit_imposter_guess':
        this.handleSubmitImposterGuess(ws, msg);
        return;
      case 'rematch':
        this.handleRematch(ws);
        return;
      case 'return_to_lobby':
        this.handleReturnToLobby(ws);
        return;
      case 'kick_player':
        this.handleKickPlayer(ws, msg);
        return;
      default:
        this.sendError(ws, 'Unsupported action.');
    }
  }

  handleDisconnect(ws: WebSocket): void {
    this.rateLimits.delete(ws);
    const binding = this.clients.get(ws);
    if (!binding) return;
    this.clients.delete(ws);

    const room = this.rooms.get(binding.roomCode);
    if (!room) return;

    const currentSocket = this.playerSockets.get(this.socketKey(room.code, binding.playerId));
    if (currentSocket === ws) {
      this.playerSockets.delete(this.socketKey(room.code, binding.playerId));
    } else {
      return; // A newer socket already took over this player session
    }

    const player = room.players.find((p) => p.id === binding.playerId);
    if (!player) return;

    player.connected = false;
    player.disconnectedAt = Date.now();
    room.lastActivityAt = Date.now();

    if (player.id === room.hostId) {
      room.hostGraceEndsAt = Date.now() + HOST_GRACE_MS;
    }

    this.addActivity(room, `${player.username} disconnected`);
    this.checkDisconnectedProgress(room);
    this.broadcastRoom(room);
  }

  private getBound(ws: WebSocket): { room: ServerRoom; player: ServerPlayer } | null {
    const binding = this.clients.get(ws);
    if (!binding) {
      this.sendError(ws, 'Not connected to a room.');
      return null;
    }
    const room = this.rooms.get(binding.roomCode);
    if (!room) {
      this.clients.delete(ws);
      this.sendError(ws, 'Room no longer exists.');
      return null;
    }
    const player = room.players.find((p) => p.id === binding.playerId);
    if (!player) {
      this.clients.delete(ws);
      this.sendError(ws, 'Player session not found.');
      return null;
    }
    return { room, player };
  }

  private detachSocket(ws: WebSocket): void {
    const prev = this.clients.get(ws);
    if (!prev) return;
    const room = this.rooms.get(prev.roomCode);
    if (room) {
      const key = this.socketKey(prev.roomCode, prev.playerId);
      if (this.playerSockets.get(key) === ws) {
        this.playerSockets.delete(key);
      }
    }
    this.clients.delete(ws);
  }

  private createUniqueCode(): string {
    for (let i = 0; i < 40; i++) {
      const code = generateRoomCode((max) => crypto.randomInt(max));
      if (!this.rooms.has(code)) return code;
    }
    return generateRoomCode((max) => crypto.randomInt(max));
  }

  private handleCreateRoom(ws: WebSocket, msg: ClientToServerMessage): void {
    const nameResult = sanitizeUsername(msg.username);
    if (!nameResult.ok) {
      this.sendError(ws, nameResult.error);
      return;
    }
    this.detachSocket(ws);

    const code = this.createUniqueCode();
    const playerId = makeId('pl');
    const sessionToken = crypto.randomBytes(24).toString('hex');
    const profileId = sanitizeProfileId(msg.profileId);
    const avatarId = sanitizeAvatar(msg.avatarId);
    const settings = msg.settings ? clampSettings(getDefaultSettings(), msg.settings) : getDefaultSettings();

    const host: ServerPlayer = {
      id: playerId,
      profileId,
      sessionToken,
      username: nameResult.value,
      avatarId,
      isHost: true,
      ready: true,
      connected: true,
      disconnectedAt: null,
      score: 0,
      wins: 0,
      losses: 0,
      seenWord: false,
      readyToVote: false,
      joinedAt: Date.now(),
    };

    const room: ServerRoom = {
      code,
      phase: 'lobby',
      settings,
      hostId: playerId,
      players: [host],
      roundNumber: 1,
      matchNumber: 0,
      turnOrder: [],
      currentTurnIndex: 0,
      clues: [],
      chat: [],
      activity: [],
      phaseEndsAt: null,
      revoteCandidateIds: [],
      usedPairIds: new Set(),
      secret: null,
      results: null,
      lastActivityAt: Date.now(),
      hostGraceEndsAt: null,
    };

    this.addActivity(room, `${host.username} created room ${code}`);
    this.rooms.set(code, room);
    this.clients.set(ws, { roomCode: code, playerId });
    this.playerSockets.set(this.socketKey(code, playerId), ws);

    this.send(ws, {
      type: 'joined',
      room: this.buildPublicState(room),
      privateState: this.buildPrivateState(room, host),
      sessionToken,
      playerId,
      profileId,
      code,
    });
  }

  private handleJoinRoom(ws: WebSocket, msg: ClientToServerMessage): void {
    const code = sanitizeRoomCode(msg.roomCode);
    if (!code) {
      this.sendError(ws, 'Please enter a valid 5-character room code.');
      return;
    }
    const room = this.rooms.get(code);
    if (!room) {
      this.sendError(ws, `Room ${code} was not found. Double-check the code.`);
      return;
    }
    if (room.phase !== 'lobby') {
      this.sendError(ws, 'A round is already in progress in this room. Join once it returns to the lobby.');
      return;
    }
    if (room.players.length >= MAX_PLAYERS) {
      this.sendError(ws, `This room is full (maximum ${MAX_PLAYERS} players).`);
      return;
    }

    const nameResult = sanitizeUsername(msg.username);
    if (!nameResult.ok) {
      this.sendError(ws, nameResult.error);
      return;
    }

    // Disallow exact duplicate display names inside the same room (case-insensitive)
    const taken = room.players.some(
      (p) => p.username.toLowerCase() === nameResult.value.toLowerCase(),
    );
    if (taken) {
      this.sendError(ws, 'That name is already taken in this room. Please choose another.');
      return;
    }

    this.detachSocket(ws);

    const playerId = makeId('pl');
    const sessionToken = crypto.randomBytes(24).toString('hex');
    const profileId = sanitizeProfileId(msg.profileId);
    const avatarId = sanitizeAvatar(msg.avatarId);

    const player: ServerPlayer = {
      id: playerId,
      profileId,
      sessionToken,
      username: nameResult.value,
      avatarId,
      isHost: false,
      ready: false,
      connected: true,
      disconnectedAt: null,
      score: 0,
      wins: 0,
      losses: 0,
      seenWord: false,
      readyToVote: false,
      joinedAt: Date.now(),
    };

    room.players.push(player);
    room.lastActivityAt = Date.now();
    this.addActivity(room, `${player.username} joined the room`);
    this.clients.set(ws, { roomCode: code, playerId });
    this.playerSockets.set(this.socketKey(code, playerId), ws);

    this.send(ws, {
      type: 'joined',
      room: this.buildPublicState(room),
      privateState: this.buildPrivateState(room, player),
      sessionToken,
      playerId,
      profileId,
      code,
    });
    this.broadcastRoom(room);
  }

  private handleReconnectRoom(ws: WebSocket, msg: ClientToServerMessage): void {
    const code = sanitizeRoomCode(msg.roomCode);
    const token = typeof msg.sessionToken === 'string' ? msg.sessionToken : '';
    if (!code || !token) {
      this.send(ws, { type: 'left', error: 'Session expired.' });
      return;
    }
    const room = this.rooms.get(code);
    if (!room) {
      this.send(ws, { type: 'left', error: 'That room has closed.' });
      return;
    }
    const player = room.players.find((p) => safeTokenEqual(p.sessionToken, token));
    if (!player) {
      this.send(ws, { type: 'left', error: 'Could not restore your seat in that room.' });
      return;
    }

    this.detachSocket(ws);
    player.connected = true;
    player.disconnectedAt = null;
    if (player.id === room.hostId) {
      room.hostGraceEndsAt = null;
    }
    room.lastActivityAt = Date.now();

    this.clients.set(ws, { roomCode: code, playerId: player.id });
    this.playerSockets.set(this.socketKey(code, player.id), ws);
    this.addActivity(room, `${player.username} reconnected`);

    this.send(ws, {
      type: 'joined',
      room: this.buildPublicState(room),
      privateState: this.buildPrivateState(room, player),
      sessionToken: player.sessionToken,
      playerId: player.id,
      profileId: player.profileId,
      code: room.code,
    });
    this.broadcastRoom(room);
  }

  private handleLeaveRoom(ws: WebSocket): void {
    const bound = this.getBound(ws);
    if (!bound) return;
    const { room, player } = bound;
    this.detachSocket(ws);
    this.removePlayerFromRoom(room, player.id, `${player.username} left the room`);
    this.send(ws, { type: 'left' });
  }

  private removePlayerFromRoom(room: ServerRoom, playerId: string, reason: string): void {
    const idx = room.players.findIndex((p) => p.id === playerId);
    if (idx === -1) return;
    const [removed] = room.players.splice(idx, 1);
    const oldSocket = this.playerSockets.get(this.socketKey(room.code, playerId));
    if (oldSocket) {
      this.clients.delete(oldSocket);
      this.playerSockets.delete(this.socketKey(room.code, playerId));
    }

    this.addActivity(room, reason);
    room.lastActivityAt = Date.now();

    if (room.players.length === 0) {
      this.rooms.delete(room.code);
      return;
    }

    if (room.hostId === removed.id) {
      this.reassignHost(room);
    }

    // If active game loses too many players or loses the imposter directly
    if (room.phase !== 'lobby' && room.phase !== 'results') {
      const remainingActive = room.players.filter((p) => p.connected);
      if (room.players.length < 2) {
        this.resetToLobby(room, 'Not enough players remained. Returned to lobby.');
        this.broadcastRoom(room, true);
        return;
      }
      if (room.secret && room.secret.imposterId === removed.id) {
        this.resetToLobby(room, `${removed.username} left during the round. Starting fresh in lobby.`);
        this.broadcastRoom(room, true);
        return;
      }
      // Adjust turn order if needed
      if (room.phase === 'clue') {
        room.turnOrder = room.turnOrder.filter((id) => id !== removed.id);
        if (room.currentTurnIndex >= room.turnOrder.length) {
          this.advanceAfterClueTurn(room);
          return;
        }
      }
      if (remainingActive.length >= 1) {
        this.checkDisconnectedProgress(room);
      }
    }

    this.broadcastRoom(room);
  }

  private reassignHost(room: ServerRoom): void {
    const nextHost = room.players.find((p) => p.connected) ?? room.players[0];
    if (!nextHost) return;
    for (const p of room.players) {
      p.isHost = p.id === nextHost.id;
    }
    room.hostId = nextHost.id;
    room.hostGraceEndsAt = null;
    nextHost.ready = true;
    this.addActivity(room, `${nextHost.username} is now the host`);
  }

  private handleToggleReady(ws: WebSocket, msg: ClientToServerMessage): void {
    const bound = this.getBound(ws);
    if (!bound) return;
    const { room, player } = bound;
    if (room.phase !== 'lobby') return;

    player.ready = typeof msg.ready === 'boolean' ? msg.ready : !player.ready;
    room.lastActivityAt = Date.now();
    this.broadcastRoom(room);
  }

  private handleUpdateAvatar(ws: WebSocket, msg: ClientToServerMessage): void {
    const bound = this.getBound(ws);
    if (!bound) return;
    const { room, player } = bound;
    if (room.phase !== 'lobby' && room.phase !== 'results') return;
    if (!msg.avatarId || !VALID_AVATAR_IDS.has(msg.avatarId) || !isAvatarSelectable(msg.avatarId)) {
      this.sendError(ws, 'That emblem is not available to equip.');
      return;
    }
    player.avatarId = msg.avatarId;
    room.lastActivityAt = Date.now();
    this.broadcastRoom(room);
  }

  private handleUpdateSettings(ws: WebSocket, msg: ClientToServerMessage): void {
    const bound = this.getBound(ws);
    if (!bound) return;
    const { room, player } = bound;
    if (player.id !== room.hostId) {
      this.sendError(ws, 'Only the host can change room settings.');
      return;
    }
    if (room.phase !== 'lobby' && room.phase !== 'results') {
      this.sendError(ws, 'Settings can only be updated between rounds.');
      return;
    }
    if (msg.settings) {
      room.settings = clampSettings(room.settings, msg.settings);
      room.lastActivityAt = Date.now();
      this.broadcastRoom(room);
    }
  }

  private handleKickPlayer(ws: WebSocket, msg: ClientToServerMessage): void {
    const bound = this.getBound(ws);
    if (!bound) return;
    const { room, player } = bound;
    if (player.id !== room.hostId) {
      this.sendError(ws, 'Only the host can remove players.');
      return;
    }
    const targetId = msg.targetPlayerId;
    if (!targetId || targetId === player.id) return;
    const target = room.players.find((p) => p.id === targetId);
    if (!target) return;

    if (room.phase !== 'lobby' && target.connected) {
      this.sendError(ws, 'You can only remove disconnected players mid-round.');
      return;
    }

    const targetWs = this.playerSockets.get(this.socketKey(room.code, targetId));
    this.removePlayerFromRoom(room, targetId, `${target.username} was removed by the host`);
    if (targetWs) {
      this.send(targetWs, { type: 'left', error: 'You were removed from the room by the host.' });
    }
  }

  private handleStartGame(ws: WebSocket): void {
    const bound = this.getBound(ws);
    if (!bound) return;
    const { room, player } = bound;
    if (player.id !== room.hostId) {
      this.sendError(ws, 'Only the host can start the game.');
      return;
    }
    if (room.phase !== 'lobby') {
      this.sendError(ws, 'A game is already in progress.');
      return;
    }
    const connectedPlayers = room.players.filter((p) => p.connected);
    if (connectedPlayers.length < MIN_PLAYERS) {
      this.sendError(ws, `At least ${MIN_PLAYERS} connected players are required to start.`);
      return;
    }
    this.beginMatch(room);
  }

  private handleRematch(ws: WebSocket): void {
    const bound = this.getBound(ws);
    if (!bound) return;
    const { room, player } = bound;
    if (player.id !== room.hostId) {
      this.sendError(ws, 'Only the host can start a rematch.');
      return;
    }
    if (room.phase !== 'results') return;
    const connectedPlayers = room.players.filter((p) => p.connected);
    if (connectedPlayers.length < MIN_PLAYERS) {
      this.sendError(ws, `At least ${MIN_PLAYERS} connected players are required for a rematch.`);
      return;
    }
    this.beginMatch(room);
  }

  private handleReturnToLobby(ws: WebSocket): void {
    const bound = this.getBound(ws);
    if (!bound) return;
    const { room, player } = bound;
    if (player.id !== room.hostId) {
      this.sendError(ws, 'Only the host can return the room to the lobby.');
      return;
    }
    this.resetToLobby(room, `${player.username} returned the room to the lobby.`);
    this.broadcastRoom(room, true);
  }

  private resetToLobby(room: ServerRoom, message: string): void {
    room.phase = 'lobby';
    room.roundNumber = 1;
    room.turnOrder = [];
    room.currentTurnIndex = 0;
    room.clues = [];
    room.phaseEndsAt = null;
    room.revoteCandidateIds = [];
    room.secret = null;
    room.results = null;
    for (const p of room.players) {
      p.seenWord = false;
      p.readyToVote = false;
      p.ready = p.id === room.hostId;
    }
    this.addActivity(room, message);
  }

  private beginMatch(room: ServerRoom): void {
    // Only include connected players in the active round
    const participants = room.players.filter((p) => p.connected);
    const pool = filterWordPairs(room.settings.category, room.settings.difficulty, room.usedPairIds);
    const pair = pool[crypto.randomInt(pool.length)];
    room.usedPairIds.add(pair.id);
    if (room.usedPairIds.size >= 480) {
      room.usedPairIds.clear();
    }

    const participantIds = participants.map((p) => p.id);
    const dist = distributeWords(participantIds, pair.wordA, pair.wordB, (max) =>
      crypto.randomInt(max),
    );

    room.secret = {
      pairId: pair.id,
      category: pair.category,
      difficulty: pair.difficulty,
      mainWord: dist.mainWord,
      imposterWord: dist.imposterWord,
      imposterId: dist.imposterId,
      assignments: dist.assignments,
      votes: {},
      lastTallies: [],
      caughtImposter: false,
      wasTie: false,
      imposterGuess: null,
      imposterGuessCorrect: false,
    };

    room.phase = 'reveal';
    room.matchNumber += 1;
    room.roundNumber = 1;
    room.turnOrder = shuffleOrder(participantIds, (max) => crypto.randomInt(max));
    room.currentTurnIndex = 0;
    room.clues = [];
    room.chat = [];
    room.revoteCandidateIds = [];
    room.results = null;
    room.phaseEndsAt = Date.now() + REVEAL_DURATION_MS;
    room.lastActivityAt = Date.now();

    for (const p of room.players) {
      p.seenWord = false;
      p.readyToVote = false;
    }

    this.addActivity(room, `Match ${room.matchNumber} started · ${pair.category} (${pair.difficulty})`);
    this.addSystemChat(
      room,
      `Everyone received a secret word in ${pair.category}. One player has a different related word.`,
    );
    this.broadcastRoom(room, true);
  }

  private handleAckWord(ws: WebSocket): void {
    const bound = this.getBound(ws);
    if (!bound) return;
    const { room, player } = bound;
    if (room.phase !== 'reveal') return;

    player.seenWord = true;
    room.lastActivityAt = Date.now();

    const connected = room.players.filter((p) => p.connected && room.secret?.assignments[p.id]);
    if (connected.length > 0 && connected.every((p) => p.seenWord)) {
      this.enterCluePhase(room);
    } else {
      this.broadcastRoom(room);
    }
  }

  private enterCluePhase(room: ServerRoom): void {
    room.phase = 'clue';
    room.roundNumber = 1;
    room.currentTurnIndex = 0;
    this.skipDisconnectedTurnPlayers(room);
    room.phaseEndsAt = Date.now() + room.settings.clueDurationSec * 1000;
    room.lastActivityAt = Date.now();
    this.addActivity(room, 'Clue round started');
    this.broadcastRoom(room);
  }

  private skipDisconnectedTurnPlayers(room: ServerRoom): void {
    while (room.currentTurnIndex < room.turnOrder.length) {
      const candidateId = room.turnOrder[room.currentTurnIndex];
      const player = room.players.find((p) => p.id === candidateId);
      if (player && player.connected) return;

      // Record auto-skip for disconnected player
      if (player) {
        room.clues.push({
          id: makeId('clue'),
          playerId: player.id,
          username: player.username,
          round: room.roundNumber,
          text: '(disconnected)',
          submittedAt: Date.now(),
          skipped: true,
        });
      }
      room.currentTurnIndex += 1;
    }
  }

  private handleSubmitClue(ws: WebSocket, msg: ClientToServerMessage): void {
    const bound = this.getBound(ws);
    if (!bound) return;
    const { room, player } = bound;
    if (room.phase !== 'clue' || !room.secret) {
      this.sendError(ws, 'Clues can only be submitted during the clue phase.');
      return;
    }

    const activeId = room.turnOrder[room.currentTurnIndex];
    if (activeId !== player.id) {
      this.sendError(ws, 'It is not your turn to give a clue yet.');
      return;
    }

    // Prevent duplicate clue in the same round
    const alreadySubmitted = room.clues.some(
      (c) => c.playerId === player.id && c.round === room.roundNumber && !c.skipped,
    );
    if (alreadySubmitted) {
      this.sendError(ws, 'You have already submitted a clue for this round.');
      return;
    }

    const secretWord = room.secret.assignments[player.id];
    if (!secretWord) {
      this.sendError(ws, 'You are spectating this round.');
      return;
    }

    const check = validateClue(msg.text, secretWord);
    if (!check.ok) {
      this.sendError(ws, check.error);
      return;
    }

    room.clues.push({
      id: makeId('clue'),
      playerId: player.id,
      username: player.username,
      round: room.roundNumber,
      text: check.value,
      submittedAt: Date.now(),
    });
    room.lastActivityAt = Date.now();
    this.advanceAfterClueTurn(room);
  }

  private advanceAfterClueTurn(room: ServerRoom): void {
    room.currentTurnIndex += 1;
    this.skipDisconnectedTurnPlayers(room);

    if (room.currentTurnIndex >= room.turnOrder.length) {
      if (room.roundNumber < room.settings.clueRounds) {
        room.roundNumber += 1;
        room.currentTurnIndex = 0;
        this.skipDisconnectedTurnPlayers(room);
        if (room.currentTurnIndex >= room.turnOrder.length) {
          this.enterDiscussionPhase(room);
          return;
        }
        room.phaseEndsAt = Date.now() + room.settings.clueDurationSec * 1000;
        this.addActivity(room, `Clue round ${room.roundNumber} started`);
        this.broadcastRoom(room);
        return;
      }
      this.enterDiscussionPhase(room);
      return;
    }

    room.phaseEndsAt = Date.now() + room.settings.clueDurationSec * 1000;
    this.broadcastRoom(room);
  }

  private enterDiscussionPhase(room: ServerRoom): void {
    room.phase = 'discussion';
    room.phaseEndsAt = Date.now() + room.settings.discussionDurationSec * 1000;
    for (const p of room.players) {
      p.readyToVote = false;
    }
    this.addActivity(room, 'All clues are in — discussion started');
    this.addSystemChat(room, 'Compare every clue carefully. Who sounds slightly off-target?');
    this.broadcastRoom(room);
  }

  private handleSendChat(ws: WebSocket, msg: ClientToServerMessage): void {
    const bound = this.getBound(ws);
    if (!bound) return;
    const { room, player } = bound;
    if (room.phase !== 'discussion' && room.phase !== 'voting' && room.phase !== 'revote' && room.phase !== 'results') {
      this.sendError(ws, 'Chat opens during discussion.');
      return;
    }
    const check = sanitizeChatMessage(msg.text);
    if (!check.ok) {
      this.sendError(ws, check.error);
      return;
    }

    room.chat.push({
      id: makeId('msg'),
      playerId: player.id,
      username: player.username,
      avatarId: player.avatarId,
      text: check.value,
      kind: 'chat',
      createdAt: Date.now(),
    });
    if (room.chat.length > MAX_CHAT_HISTORY) {
      room.chat.splice(0, room.chat.length - MAX_CHAT_HISTORY);
    }
    room.lastActivityAt = Date.now();
    this.broadcastRoom(room);
  }

  private handleAskQuestion(ws: WebSocket, msg: ClientToServerMessage): void {
    const bound = this.getBound(ws);
    if (!bound) return;
    const { room, player } = bound;
    if (room.phase !== 'discussion') return;
    const target = room.players.find((p) => p.id === msg.targetPlayerId);
    if (!target || target.id === player.id) return;

    const latestClue = [...room.clues]
      .reverse()
      .find((c) => c.playerId === target.id && !c.skipped);

    const text = latestClue
      ? `Can you explain your clue "${latestClue.text}"?`
      : `Could you share a bit more about your word, ${target.username}?`;

    room.chat.push({
      id: makeId('msg'),
      playerId: player.id,
      username: player.username,
      avatarId: player.avatarId,
      text,
      kind: 'question',
      targetPlayerId: target.id,
      createdAt: Date.now(),
    });
    if (room.chat.length > MAX_CHAT_HISTORY) {
      room.chat.splice(0, room.chat.length - MAX_CHAT_HISTORY);
    }
    room.lastActivityAt = Date.now();
    this.broadcastRoom(room);
  }

  private handleToggleReadyToVote(ws: WebSocket, msg: ClientToServerMessage): void {
    const bound = this.getBound(ws);
    if (!bound) return;
    const { room, player } = bound;
    if (room.phase !== 'discussion') return;

    player.readyToVote = typeof msg.readyToVote === 'boolean' ? msg.readyToVote : !player.readyToVote;
    room.lastActivityAt = Date.now();

    const active = room.players.filter((p) => p.connected && room.secret?.assignments[p.id]);
    if (active.length > 0 && active.every((p) => p.readyToVote)) {
      this.enterVotingPhase(room, false, []);
    } else {
      this.broadcastRoom(room);
    }
  }

  private handleForceAdvance(ws: WebSocket): void {
    const bound = this.getBound(ws);
    if (!bound) return;
    const { room, player } = bound;
    if (player.id !== room.hostId) {
      this.sendError(ws, 'Only the host can advance the timer.');
      return;
    }

    if (room.phase === 'reveal') {
      this.enterCluePhase(room);
    } else if (room.phase === 'discussion') {
      this.enterVotingPhase(room, false, []);
    } else if (room.phase === 'voting' || room.phase === 'revote') {
      this.resolveVoting(room);
    } else if (room.phase === 'clue') {
      this.handleClueTimeout(room);
    }
  }

  private enterVotingPhase(room: ServerRoom, isRevote: boolean, candidateIds: string[]): void {
    if (!room.secret) return;
    room.secret.votes = {};
    room.phase = isRevote ? 'revote' : 'voting';
    room.revoteCandidateIds = isRevote ? candidateIds : [];
    room.phaseEndsAt = Date.now() + room.settings.votingDurationSec * 1000;
    room.lastActivityAt = Date.now();
    this.addActivity(room, isRevote ? 'Tie vote — revote started' : 'Voting started');
    this.broadcastRoom(room, true);
  }

  private handleSubmitVote(ws: WebSocket, msg: ClientToServerMessage): void {
    const bound = this.getBound(ws);
    if (!bound) return;
    const { room, player } = bound;
    if ((room.phase !== 'voting' && room.phase !== 'revote') || !room.secret) {
      this.sendError(ws, 'Voting is not open right now.');
      return;
    }
    if (!room.secret.assignments[player.id]) {
      this.sendError(ws, 'Only active players in this round can vote.');
      return;
    }

    const targetId = msg.targetPlayerId;
    if (!targetId || typeof targetId !== 'string') {
      this.sendError(ws, 'Select a player to vote for.');
      return;
    }
    if (targetId === player.id) {
      this.sendError(ws, 'You cannot vote for yourself.');
      return;
    }
    const target = room.players.find((p) => p.id === targetId && room.secret?.assignments[p.id]);
    if (!target) {
      this.sendError(ws, 'Invalid player selected.');
      return;
    }
    if (room.phase === 'revote' && !room.revoteCandidateIds.includes(targetId)) {
      this.sendError(ws, 'Please choose one of the tied players.');
      return;
    }

    room.secret.votes[player.id] = targetId;
    room.lastActivityAt = Date.now();
    this.sendPrivate(room, player);

    const eligibleVoters = room.players.filter(
      (p) => p.connected && Boolean(room.secret?.assignments[p.id]),
    );
    const allVoted = eligibleVoters.every((p) => Boolean(room.secret?.votes[p.id]));

    if (eligibleVoters.length > 0 && allVoted) {
      this.resolveVoting(room);
    } else {
      this.broadcastRoom(room);
    }
  }

  private resolveVoting(room: ServerRoom): void {
    const secret = room.secret;
    if (!secret) return;

    const participants = room.players.filter((p) => Boolean(secret.assignments[p.id]));
    const resolution = tallyVotes(
      participants.map((p) => ({ id: p.id, username: p.username })),
      secret.votes,
      room.phase === 'revote' ? room.revoteCandidateIds : undefined,
    );

    secret.lastTallies = resolution.tallies;

    if (resolution.isTie) {
      if (
        room.phase === 'voting' &&
        room.settings.tieBreaker === 'revote' &&
        resolution.topCandidateIds.length >= 2
      ) {
        this.addSystemChat(
          room,
          `It's a tie! Revote between the tied suspects now.`,
        );
        this.enterVotingPhase(room, true, resolution.topCandidateIds);
        return;
      }

      secret.caughtImposter = false;
      secret.wasTie = true;
      this.finalizeResults(room);
      return;
    }

    const caught = resolution.eliminatedId === secret.imposterId;
    secret.caughtImposter = caught;
    secret.wasTie = false;

    if (caught && room.settings.allowFinalGuess) {
      const imposter = room.players.find((p) => p.id === secret.imposterId);
      if (imposter && imposter.connected) {
        room.phase = 'imposter_guess';
        room.phaseEndsAt = Date.now() + FINAL_GUESS_DURATION_MS;
        room.lastActivityAt = Date.now();
        this.addActivity(room, `${imposter.username} was caught — final guess chance`);
        this.addSystemChat(
          room,
          `${imposter.username} was identified as the imposter! They have one final chance to guess the group's secret word.`,
        );
        this.broadcastRoom(room, true);
        return;
      }
    }

    this.finalizeResults(room);
  }

  private handleSubmitImposterGuess(ws: WebSocket, msg: ClientToServerMessage): void {
    const bound = this.getBound(ws);
    if (!bound) return;
    const { room, player } = bound;
    if (room.phase !== 'imposter_guess' || !room.secret) return;
    if (player.id !== room.secret.imposterId) {
      this.sendError(ws, 'Only the caught imposter can submit the final guess.');
      return;
    }

    const raw = typeof msg.guess === 'string' ? msg.guess.trim().slice(0, 60) : '';
    if (!raw) {
      this.sendError(ws, 'Enter your best guess for the group word.');
      return;
    }

    room.secret.imposterGuess = raw;
    room.secret.imposterGuessCorrect = isGuessMatch(raw, room.secret.mainWord);
    room.lastActivityAt = Date.now();
    this.finalizeResults(room);
  }

  private finalizeResults(room: ServerRoom): void {
    const secret = room.secret;
    if (!secret) return;

    const participants = room.players.filter((p) => Boolean(secret.assignments[p.id]));
    const results = computeMatchResults({
      players: participants.map((p) => ({ id: p.id, username: p.username })),
      imposterId: secret.imposterId,
      mainWord: secret.mainWord,
      imposterWord: secret.imposterWord,
      category: secret.category,
      difficulty: secret.difficulty,
      votes: secret.votes,
      tallies: secret.lastTallies,
      caughtImposter: secret.caughtImposter,
      wasTie: secret.wasTie,
      imposterGuess: secret.imposterGuess,
      imposterGuessCorrect: secret.imposterGuessCorrect,
    });

    room.phase = 'results';
    room.phaseEndsAt = null;
    room.results = results;
    room.lastActivityAt = Date.now();

    // Update room scores and persistent leaderboard
    for (const breakdown of results.roundScores) {
      const player = room.players.find((p) => p.id === breakdown.playerId);
      if (!player) continue;

      const isImposter = player.id === secret.imposterId;
      const won =
        (isImposter && results.winningTeam === 'imposter') ||
        (!isImposter && results.winningTeam === 'crew');

      player.score += breakdown.pointsEarned;
      if (won) player.wins += 1;
      else player.losses += 1;

      this.leaderboard.recordMatchPlayer({
        profileId: player.profileId,
        username: player.username,
        avatarId: player.avatarId,
        pointsEarned: breakdown.pointsEarned,
        won,
        correctVote: !isImposter && secret.votes[player.id] === secret.imposterId,
        imposterSurvived: isImposter && !secret.caughtImposter,
        imposterStole: isImposter && secret.caughtImposter && secret.imposterGuessCorrect,
      });
    }

    this.addActivity(
      room,
      results.winningTeam === 'imposter'
        ? `${results.imposterUsername} won as the imposter`
        : `The group caught ${results.imposterUsername}`,
    );
    this.broadcastRoom(room, true);
  }

  private handleClueTimeout(room: ServerRoom): void {
    const activeId = room.turnOrder[room.currentTurnIndex];
    const player = room.players.find((p) => p.id === activeId);
    if (player) {
      room.clues.push({
        id: makeId('clue'),
        playerId: player.id,
        username: player.username,
        round: room.roundNumber,
        text: '(passed)',
        submittedAt: Date.now(),
        skipped: true,
      });
    }
    this.advanceAfterClueTurn(room);
  }

  private checkDisconnectedProgress(room: ServerRoom): void {
    if (room.phase === 'reveal' && room.secret) {
      const active = room.players.filter((p) => p.connected && room.secret?.assignments[p.id]);
      if (active.length > 0 && active.every((p) => p.seenWord)) {
        this.enterCluePhase(room);
      }
    } else if (room.phase === 'clue') {
      const activeId = room.turnOrder[room.currentTurnIndex];
      const activePlayer = room.players.find((p) => p.id === activeId);
      if (!activePlayer || !activePlayer.connected) {
        this.advanceAfterClueTurn(room);
      }
    } else if (room.phase === 'discussion' && room.secret) {
      const active = room.players.filter((p) => p.connected && room.secret?.assignments[p.id]);
      if (active.length > 0 && active.every((p) => p.readyToVote)) {
        this.enterVotingPhase(room, false, []);
      }
    } else if ((room.phase === 'voting' || room.phase === 'revote') && room.secret) {
      const active = room.players.filter((p) => p.connected && room.secret?.assignments[p.id]);
      if (active.length > 0 && active.every((p) => Boolean(room.secret?.votes[p.id]))) {
        this.resolveVoting(room);
      }
    }
  }

  private tick(): void {
    const now = Date.now();
    for (const room of Array.from(this.rooms.values())) {
      // Clean up idle rooms
      const anyConnected = room.players.some((p) => p.connected);
      if (!anyConnected && now - room.lastActivityAt > ROOM_IDLE_TTL_MS) {
        this.rooms.delete(room.code);
        continue;
      }

      // Migrate host after short disconnect grace period
      if (room.hostGraceEndsAt && now >= room.hostGraceEndsAt) {
        const host = room.players.find((p) => p.id === room.hostId);
        if (!host || !host.connected) {
          this.reassignHost(room);
          this.broadcastRoom(room);
        } else {
          room.hostGraceEndsAt = null;
        }
      }

      // Server-authoritative phase deadlines
      if (!room.phaseEndsAt || now < room.phaseEndsAt) continue;

      if (room.phase === 'reveal') {
        this.enterCluePhase(room);
      } else if (room.phase === 'clue') {
        this.handleClueTimeout(room);
      } else if (room.phase === 'discussion') {
        this.enterVotingPhase(room, false, []);
      } else if (room.phase === 'voting' || room.phase === 'revote') {
        this.resolveVoting(room);
      } else if (room.phase === 'imposter_guess') {
        if (room.secret) {
          room.secret.imposterGuess = null;
          room.secret.imposterGuessCorrect = false;
        }
        this.finalizeResults(room);
      }
    }
  }
}
