import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  ClientToServerMessage,
  LeaderboardEntry,
  PrivatePlayerState,
  PublicRoomState,
  RoomSettings,
  ServerToClientMessage,
} from '../game/types';

export type ConnectionStatus = 'connecting' | 'connected' | 'reconnecting' | 'disconnected';

interface SessionRef {
  roomCode: string;
  sessionToken: string;
  playerId: string;
  profileId: string;
}

const SESSION_KEY = 'gtwi_active_session';
const PROFILE_KEY = 'gtwi_profile_id';

function readStoredSession(): SessionRef | null {
  try {
    const raw = window.sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      typeof parsed.roomCode === 'string' &&
      typeof parsed.sessionToken === 'string' &&
      typeof parsed.playerId === 'string'
    ) {
      return parsed as SessionRef;
    }
  } catch {
    // ignore
  }
  return null;
}

function saveStoredSession(session: SessionRef | null): void {
  try {
    if (!session) {
      window.sessionStorage.removeItem(SESSION_KEY);
    } else {
      window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
    }
  } catch {
    // ignore
  }
}

function readStoredProfileId(): string | undefined {
  try {
    const raw = window.localStorage.getItem(PROFILE_KEY);
    if (raw && /^pf_[a-f0-9]{12,32}$/.test(raw)) return raw;
  } catch {
    // ignore
  }
  return undefined;
}

function saveStoredProfileId(id: string): void {
  try {
    window.localStorage.setItem(PROFILE_KEY, id);
  } catch {
    // ignore
  }
}

function getWsUrl(): string {
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${protocol}//${window.location.host}/ws`;
}

export function useGameSocket() {
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);
  const queueRef = useRef<ClientToServerMessage[]>([]);
  const mountedRef = useRef(true);
  const sessionRef = useRef<SessionRef | null>(readStoredSession());

  const [status, setStatus] = useState<ConnectionStatus>('connecting');
  const [room, setRoom] = useState<PublicRoomState | null>(null);
  const [privateState, setPrivateState] = useState<PrivatePlayerState | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [clockOffsetMs, setClockOffsetMs] = useState(0);
  const [joining, setJoining] = useState(false);

  const flushQueue = useCallback((ws: WebSocket) => {
    while (queueRef.current.length > 0 && ws.readyState === WebSocket.OPEN) {
      const next = queueRef.current.shift()!;
      ws.send(JSON.stringify(next));
    }
  }, []);

  const send = useCallback((msg: ClientToServerMessage) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(msg));
    } else {
      queueRef.current.push(msg);
    }
  }, []);

  const clearError = useCallback(() => setError(null), []);

  const connect = useCallback(() => {
    if (!mountedRef.current) return;
    if (wsRef.current && (wsRef.current.readyState === WebSocket.OPEN || wsRef.current.readyState === WebSocket.CONNECTING)) {
      return;
    }

    const ws = new WebSocket(getWsUrl());
    wsRef.current = ws;

    ws.onopen = () => {
      if (!mountedRef.current) {
        ws.close();
        return;
      }
      setStatus('connected');

      // Attempt automatic seat reconnection if this tab had an active session
      if (sessionRef.current) {
        ws.send(
          JSON.stringify({
            type: 'reconnect_room',
            roomCode: sessionRef.current.roomCode,
            sessionToken: sessionRef.current.sessionToken,
          } satisfies ClientToServerMessage),
        );
      }

      flushQueue(ws);
    };

    ws.onmessage = (event) => {
      if (!mountedRef.current) return;
      let msg: ServerToClientMessage;
      try {
        msg = JSON.parse(event.data);
      } catch {
        return;
      }

      if (msg.type === 'joined' && msg.room && msg.privateState && msg.sessionToken && msg.playerId) {
        const nextSession: SessionRef = {
          roomCode: msg.room.code,
          sessionToken: msg.sessionToken,
          playerId: msg.playerId,
          profileId: msg.profileId ?? msg.privateState.profileId,
        };
        sessionRef.current = nextSession;
        saveStoredSession(nextSession);
        if (nextSession.profileId) {
          saveStoredProfileId(nextSession.profileId);
        }
        setClockOffsetMs(msg.room.serverTime - Date.now());
        setRoom(msg.room);
        setPrivateState(msg.privateState);
        setJoining(false);
        setError(null);
      } else if (msg.type === 'state' && msg.room) {
        setClockOffsetMs(msg.room.serverTime - Date.now());
        setRoom(msg.room);
      } else if (msg.type === 'private' && msg.privateState) {
        setPrivateState(msg.privateState);
      } else if (msg.type === 'left') {
        sessionRef.current = null;
        saveStoredSession(null);
        setRoom(null);
        setPrivateState(null);
        setJoining(false);
        if (msg.error) setError(msg.error);
      } else if (msg.type === 'leaderboard' && msg.entries) {
        setLeaderboard(msg.entries);
      } else if (msg.type === 'error' && msg.error) {
        setJoining(false);
        setError(msg.error);
      }
    };

    ws.onclose = () => {
      if (!mountedRef.current) return;
      wsRef.current = null;
      setStatus('reconnecting');
      if (reconnectTimerRef.current !== null) {
        window.clearTimeout(reconnectTimerRef.current);
      }
      reconnectTimerRef.current = window.setTimeout(() => {
        connect();
      }, 1500);
    };

    ws.onerror = () => {
      // onclose handles reconnect
    };
  }, [flushQueue]);

  useEffect(() => {
    mountedRef.current = true;
    connect();
    return () => {
      mountedRef.current = false;
      if (reconnectTimerRef.current !== null) {
        window.clearTimeout(reconnectTimerRef.current);
      }
      wsRef.current?.close();
    };
  }, [connect]);

  // Actions
  const createRoom = useCallback(
    (username: string, avatarId: string, settings?: Partial<RoomSettings>) => {
      setError(null);
      setJoining(true);
      send({
        type: 'create_room',
        username,
        avatarId,
        profileId: readStoredProfileId(),
        settings,
      });
    },
    [send],
  );

  const joinRoom = useCallback(
    (roomCode: string, username: string, avatarId: string) => {
      setError(null);
      setJoining(true);
      send({
        type: 'join_room',
        roomCode,
        username,
        avatarId,
        profileId: readStoredProfileId(),
      });
    },
    [send],
  );

  const leaveRoom = useCallback(() => {
    send({ type: 'leave_room' });
    sessionRef.current = null;
    saveStoredSession(null);
    setRoom(null);
    setPrivateState(null);
  }, [send]);

  const toggleReady = useCallback(
    (ready?: boolean) => send({ type: 'toggle_ready', ready }),
    [send],
  );

  const updateAvatar = useCallback(
    (avatarId: string) => send({ type: 'update_avatar', avatarId }),
    [send],
  );

  const updateSettings = useCallback(
    (settings: Partial<RoomSettings>) => send({ type: 'update_settings', settings }),
    [send],
  );

  const startGame = useCallback(() => send({ type: 'start_game' }), [send]);
  const ackWord = useCallback(() => send({ type: 'ack_word' }), [send]);
  const submitClue = useCallback((text: string) => send({ type: 'submit_clue', text }), [send]);
  const sendChat = useCallback((text: string) => send({ type: 'send_chat', text }), [send]);
  const askQuestion = useCallback(
    (targetPlayerId: string) => send({ type: 'ask_question', targetPlayerId }),
    [send],
  );
  const toggleReadyToVote = useCallback(
    (readyToVote?: boolean) => send({ type: 'toggle_ready_to_vote', readyToVote }),
    [send],
  );
  const forceAdvance = useCallback(() => send({ type: 'force_advance' }), [send]);
  const submitVote = useCallback(
    (targetPlayerId: string) => send({ type: 'submit_vote', targetPlayerId }),
    [send],
  );
  const submitImposterGuess = useCallback(
    (guess: string) => send({ type: 'submit_imposter_guess', guess }),
    [send],
  );
  const rematch = useCallback(() => send({ type: 'rematch' }), [send]);
  const returnToLobby = useCallback(() => send({ type: 'return_to_lobby' }), [send]);
  const kickPlayer = useCallback(
    (targetPlayerId: string) => send({ type: 'kick_player', targetPlayerId }),
    [send],
  );
  const requestLeaderboard = useCallback(() => send({ type: 'get_leaderboard' }), [send]);

  return {
    status,
    room,
    privateState,
    leaderboard,
    error,
    clearError,
    joining,
    clockOffsetMs,
    createRoom,
    joinRoom,
    leaveRoom,
    toggleReady,
    updateAvatar,
    updateSettings,
    startGame,
    ackWord,
    submitClue,
    sendChat,
    askQuestion,
    toggleReadyToVote,
    forceAdvance,
    submitVote,
    submitImposterGuess,
    rematch,
    returnToLobby,
    kickPlayer,
    requestLeaderboard,
  };
}
