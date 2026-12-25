import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  ClientToServerMessage,
  LeaderboardEntry,
  PrivatePlayerState,
  PublicRoomState,
  RoomSettings,
  ServerToClientMessage,
} from '../game/types';
import {
  MAX_RECONNECT_ATTEMPTS,
  computeReconnectDelayMs,
  getBackendEndpoints,
} from '../utils/serverConfig';

export type ConnectionStatus = 'connecting' | 'connected' | 'reconnecting' | 'disconnected';

interface SessionRef {
  roomCode: string;
  sessionToken: string;
  playerId: string;
  profileId: string;
}

const SESSION_KEY = 'gtwi_active_session';
const PROFILE_KEY = 'gtwi_profile_id';
const MAX_QUEUED_MESSAGES = 20;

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

export function useGameSocket() {
  const wsRef = useRef<WebSocket | null>(null);
  const connectingRef = useRef(false);
  const warnedFallbackRef = useRef(false);
  const reconnectTimerRef = useRef<number | null>(null);
  const attemptRef = useRef(0);
  const queueRef = useRef<ClientToServerMessage[]>([]);
  const mountedRef = useRef(true);
  const sessionRef = useRef<SessionRef | null>(readStoredSession());
  const endpointsRef = useRef(getBackendEndpoints());

  const [status, setStatus] = useState<ConnectionStatus>(() =>
    endpointsRef.current.configError ? 'disconnected' : 'connecting',
  );
  const [connectionError, setConnectionError] = useState<string | null>(
    () => endpointsRef.current.configError,
  );
  const [reconnectAttempt, setReconnectAttempt] = useState(0);
  const [room, setRoom] = useState<PublicRoomState | null>(null);
  const [privateState, setPrivateState] = useState<PrivatePlayerState | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [clockOffsetMs, setClockOffsetMs] = useState(0);
  const [joining, setJoining] = useState(false);

  const clearReconnectTimer = useCallback(() => {
    if (reconnectTimerRef.current !== null) {
      window.clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }
  }, []);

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
    } else if (queueRef.current.length < MAX_QUEUED_MESSAGES && !endpointsRef.current.configError) {
      queueRef.current.push(msg);
    }
  }, []);

  const clearError = useCallback(() => setError(null), []);

  const scheduleReconnect = useCallback(
    (connectFn: () => void) => {
      if (!mountedRef.current || endpointsRef.current.configError) return;

      const nextAttempt = attemptRef.current + 1;
      if (nextAttempt > MAX_RECONNECT_ATTEMPTS) {
        console.error(
          `[GTWI WS] Max reconnect attempts (${MAX_RECONNECT_ATTEMPTS}) reached. Stopping automatic retries.`,
        );
        setStatus('disconnected');
        setJoining(false);
        setReconnectAttempt(MAX_RECONNECT_ATTEMPTS);
        setConnectionError(
          'Unable to reach the game server after multiple attempts. The server may be waking up or offline — please try reconnecting.',
        );
        return;
      }

      attemptRef.current = nextAttempt;
      setReconnectAttempt(nextAttempt);
      const delayMs = computeReconnectDelayMs(nextAttempt);
      const delaySec = Math.max(1, Math.round(delayMs / 1000));
      console.warn(
        `[GTWI WS] Scheduling reconnect attempt ${nextAttempt}/${MAX_RECONNECT_ATTEMPTS} in ${delayMs}ms`,
      );
      setStatus('reconnecting');
      setConnectionError(
        `Connection lost. Reconnecting in ${delaySec}s (attempt ${nextAttempt} of ${MAX_RECONNECT_ATTEMPTS})...`,
      );

      clearReconnectTimer();
      reconnectTimerRef.current = window.setTimeout(() => {
        reconnectTimerRef.current = null;
        connectFn();
      }, delayMs);
    },
    [clearReconnectTimer],
  );

  const connect = useCallback(() => {
    if (!mountedRef.current) return;

    const endpoints = getBackendEndpoints();
    endpointsRef.current = endpoints;
    if (endpoints.configError || !endpoints.wsUrl) {
      console.error(
        '[GTWI WS] Invalid backend configuration:',
        endpoints.configError ?? 'Missing WebSocket URL.',
      );
      clearReconnectTimer();
      connectingRef.current = false;
      setStatus('disconnected');
      setJoining(false);
      setConnectionError(endpoints.configError ?? 'WebSocket endpoint is not configured.');
      return;
    }

    if (endpoints.usedProductionFallback && !warnedFallbackRef.current) {
      warnedFallbackRef.current = true;
      console.warn(
        `[GTWI WS] VITE_WS_URL is not set; using production fallback ${endpoints.wsUrl} (API: ${endpoints.apiBaseUrl}).`,
      );
    }

    if (
      connectingRef.current ||
      (wsRef.current &&
        (wsRef.current.readyState === WebSocket.OPEN ||
          wsRef.current.readyState === WebSocket.CONNECTING))
    ) {
      return;
    }

    const targetWsUrl = endpoints.wsUrl;
    clearReconnectTimer();
    connectingRef.current = true;
    setStatus(attemptRef.current > 0 ? 'reconnecting' : 'connecting');
    console.info('[GTWI WS] Connecting', {
      wsUrl: targetWsUrl,
      apiBaseUrl: endpoints.apiBaseUrl || '(same-origin)',
      attempt: attemptRef.current,
    });

    let ws: WebSocket;
    try {
      ws = new WebSocket(targetWsUrl);
    } catch (err) {
      connectingRef.current = false;
      console.error('[GTWI WS] Failed to initialize WebSocket:', err);
      scheduleReconnect(connect);
      return;
    }

    wsRef.current = ws;

    ws.onopen = () => {
      if (!mountedRef.current || wsRef.current !== ws) {
        ws.close();
        return;
      }
      connectingRef.current = false;
      attemptRef.current = 0;
      setReconnectAttempt(0);
      setStatus('connected');
      setConnectionError(null);
      console.info('[GTWI WS] Connected to', targetWsUrl);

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

      if (
        msg.type === 'joined' &&
        msg.room &&
        msg.privateState &&
        msg.sessionToken &&
        msg.playerId
      ) {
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

    ws.onclose = (event) => {
      if (!mountedRef.current) return;
      // Ignore stale close events from superseded sockets
      if (wsRef.current !== ws) return;
      wsRef.current = null;
      connectingRef.current = false;

      // Do not retry on intentional unmount or explicit policy rejection (403 origin / 1008)
      if (event.code === 1008) {
        console.error('[GTWI WS] Connection rejected by server policy:', {
          code: event.code,
          reason: event.reason || 'policy rejection',
        });
        setStatus('disconnected');
        setJoining(false);
        setConnectionError('Connection rejected by the game server.');
        return;
      }

      console.warn('[GTWI WS] Disconnected:', {
        code: event.code,
        reason: event.reason || 'none',
        wasClean: event.wasClean,
      });
      scheduleReconnect(connect);
    };

    ws.onerror = () => {
      if (!mountedRef.current || wsRef.current !== ws) return;
      console.error('[GTWI WS] WebSocket error on', targetWsUrl);
      // onclose handles backoff reconnection cleanly
      if (attemptRef.current === 0) {
        setConnectionError('Connecting to the game server failed. Retrying...');
      }
    };
  }, [clearReconnectTimer, flushQueue, scheduleReconnect]);

  const retryConnect = useCallback(() => {
    clearReconnectTimer();
    attemptRef.current = 0;
    connectingRef.current = false;
    setReconnectAttempt(0);
    setConnectionError(null);
    if (wsRef.current) {
      const old = wsRef.current;
      wsRef.current = null;
      try {
        old.close();
      } catch {
        // ignore
      }
    }
    connect();
  }, [clearReconnectTimer, connect]);

  useEffect(() => {
    mountedRef.current = true;
    connect();

    const handleOnline = () => {
      if (
        !connectingRef.current &&
        (!wsRef.current || wsRef.current.readyState === WebSocket.CLOSED)
      ) {
        console.info('[GTWI WS] Browser back online — retrying connection');
        retryConnect();
      }
    };
    window.addEventListener('online', handleOnline);

    return () => {
      mountedRef.current = false;
      connectingRef.current = false;
      window.removeEventListener('online', handleOnline);
      clearReconnectTimer();
      const current = wsRef.current;
      wsRef.current = null;
      current?.close();
    };
  }, [clearReconnectTimer, connect, retryConnect]);

  // Actions
  const createRoom = useCallback(
    (username: string, avatarId: string, settings?: Partial<RoomSettings>) => {
      setError(null);
      if (endpointsRef.current.configError) {
        setError(endpointsRef.current.configError);
        return;
      }
      if (status === 'disconnected') {
        setError('Not connected to the game server. Click Retry Connection and try again.');
        return;
      }
      setJoining(true);
      send({
        type: 'create_room',
        username,
        avatarId,
        profileId: readStoredProfileId(),
        settings,
      });
    },
    [send, status],
  );

  const joinRoom = useCallback(
    (roomCode: string, username: string, avatarId: string) => {
      setError(null);
      if (endpointsRef.current.configError) {
        setError(endpointsRef.current.configError);
        return;
      }
      if (status === 'disconnected') {
        setError('Not connected to the game server. Click Retry Connection and try again.');
        return;
      }
      setJoining(true);
      send({
        type: 'join_room',
        roomCode,
        username,
        avatarId,
        profileId: readStoredProfileId(),
      });
    },
    [send, status],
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
    connectionError,
    isConfigError: Boolean(endpointsRef.current.configError),
    reconnectAttempt,
    maxReconnectAttempts: MAX_RECONNECT_ATTEMPTS,
    retryConnect,
    wsUrl: endpointsRef.current.wsUrl,
    apiBaseUrl: endpointsRef.current.apiBaseUrl,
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
