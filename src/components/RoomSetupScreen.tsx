import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Plus, Users, AlertCircle, RefreshCw, Sparkles } from 'lucide-react';
import { getAvatarById, getUnlockedAvatars } from '../game/avatars';
import { buildApiUrl } from '../utils/serverConfig';
import type { ConnectionStatus } from '../hooks/useGameSocket';
import {
  ALL_CATEGORIES,
  ALL_DIFFICULTIES,
  DEFAULT_SETTINGS,
  type Difficulty,
  type RoomSettings,
  type WordCategory,
} from '../game/types';
import { AvatarGlyph } from './AvatarGlyph';

interface RoomPreview {
  exists: boolean;
  code: string;
  phase?: string;
  playerCount?: number;
  maxPlayers?: number;
  category?: string;
  difficulty?: string;
}

interface RoomSetupScreenProps {
  initialMode: 'create' | 'join';
  initialRoomCode?: string;
  selectedAvatarId: string;
  onSelectAvatar: (avatarId: string) => void;
  onOpenEmblems: () => void;
  joining: boolean;
  error: string | null;
  connectionStatus: ConnectionStatus;
  connectionError: string | null;
  onRetryConnect: () => void;
  onClearError: () => void;
  onBack: () => void;
  onCreateRoom: (username: string, avatarId: string, settings: Partial<RoomSettings>) => void;
  onJoinRoom: (roomCode: string, username: string, avatarId: string) => void;
}

const QUICK_PICKS = getUnlockedAvatars().slice(0, 6);

export function RoomSetupScreen({
  initialMode,
  initialRoomCode = '',
  selectedAvatarId,
  onSelectAvatar,
  onOpenEmblems,
  joining,
  error,
  connectionStatus,
  connectionError,
  onRetryConnect,
  onClearError,
  onBack,
  onCreateRoom,
  onJoinRoom,
}: RoomSetupScreenProps) {
  const [mode, setMode] = useState<'create' | 'join'>(initialRoomCode ? 'join' : initialMode);
  const [username, setUsername] = useState(() => {
    try {
      return window.localStorage.getItem('gtwi_last_name') ?? '';
    } catch {
      return '';
    }
  });
  const avatarId = selectedAvatarId;
  const equippedEmblem = getAvatarById(avatarId);
  const [roomCode, setRoomCode] = useState(initialRoomCode.toUpperCase().slice(0, 5));
  const [category, setCategory] = useState<WordCategory | 'All'>(DEFAULT_SETTINGS.category);
  const [difficulty, setDifficulty] = useState<Difficulty | 'All'>(DEFAULT_SETTINGS.difficulty);
  const [clueDurationSec, setClueDurationSec] = useState(DEFAULT_SETTINGS.clueDurationSec);
  const [allowFinalGuess, setAllowFinalGuess] = useState(DEFAULT_SETTINGS.allowFinalGuess);
  const [preview, setPreview] = useState<RoomPreview | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (mode !== 'join' || roomCode.length !== 5) {
      setPreview(null);
      return;
    }
    let cancelled = false;
    fetch(buildApiUrl(`/api/room/${encodeURIComponent(roomCode)}/preview`))
      .then((res) => (res.ok ? res.json() : null))
      .then((data: RoomPreview | null) => {
        if (!cancelled && data) setPreview(data);
      })
      .catch(() => {
        if (!cancelled) setPreview(null);
      });
    return () => {
      cancelled = true;
    };
  }, [mode, roomCode]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    onClearError();

    const cleanedName = username.trim();
    if (cleanedName.length < 2) {
      setLocalError('Enter a player name of at least 2 characters.');
      return;
    }

    try {
      window.localStorage.setItem('gtwi_last_name', cleanedName);
      window.localStorage.setItem('gtwi_last_avatar', avatarId);
    } catch {
      // ignore
    }

    if (mode === 'create') {
      onCreateRoom(cleanedName, avatarId, {
        category,
        difficulty,
        clueDurationSec,
        allowFinalGuess,
      });
    } else {
      const cleanedCode = roomCode.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
      if (cleanedCode.length !== 5) {
        setLocalError('Enter a 5-character room code to join.');
        return;
      }
      onJoinRoom(cleanedCode, cleanedName, avatarId);
    }
  };

  const displayError = localError || error;

  return (
    <main className="relative min-h-screen bg-[#090B14] flex flex-col">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <img
          src="/src/assets/images/lobby_atmosphere_1798191256978.jpg"
          alt=""
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover opacity-20"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#090B14]/70 via-[#090B14]/88 to-[#090B14]" />
      </div>

      <div className="relative z-10 max-w-2xl w-full mx-auto px-5 py-8 sm:py-12 flex-1 flex flex-col justify-center">
        <button
          type="button"
          onClick={onBack}
          className="self-start mb-6 inline-flex items-center gap-2 text-sm font-medium text-slate-400 hover:text-white transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to title</span>
        </button>

        <div className="rounded-2xl border border-[rgba(148,163,255,0.16)] bg-[#111526]/95 shadow-2xl p-6 sm:p-8 animate-fade-rise">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-white/10">
            <div>
              <h1 className="font-display font-bold text-2xl sm:text-3xl text-[#F8FAFF] tracking-tight">
                {mode === 'create' ? 'Create a Room' : 'Join a Room'}
              </h1>
              <p className="mt-1 text-sm text-slate-400">
                {mode === 'create'
                  ? 'Host a private table and invite 3 to 12 players.'
                  : 'Enter the 5-character room code shared by your host.'}
              </p>
            </div>

            <div className="inline-flex p-1 rounded-xl bg-[#090B14] border border-white/10 self-start">
              <button
                type="button"
                onClick={() => {
                  setMode('create');
                  setLocalError(null);
                  onClearError();
                }}
                className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  mode === 'create'
                    ? 'bg-[#7C3AED] text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Create
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('join');
                  setLocalError(null);
                  onClearError();
                }}
                className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  mode === 'join'
                    ? 'bg-[#2563EB] text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Join
              </button>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-6">
            {/* Player identity */}
            <div className="space-y-4">
              <div>
                <label htmlFor="player-name" className="block text-sm font-medium text-slate-200 mb-2">
                  Display name
                </label>
                <input
                  id="player-name"
                  type="text"
                  maxLength={18}
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value);
                    setLocalError(null);
                  }}
                  placeholder="Enter your name"
                  autoComplete="nickname"
                  className="w-full h-12 px-4 rounded-xl bg-[#090B14] border border-white/15 text-[#F8FAFF] placeholder:text-slate-500 focus:outline-none focus:border-[#7C3AED] focus:ring-2 focus:ring-[#7C3AED]/25 transition-colors"
                />
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm font-medium text-slate-200">Player emblem</span>
                  <button
                    type="button"
                    onClick={onOpenEmblems}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F3D37A] hover:text-[#FEF08A] transition-colors cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Browse all 38 emblems</span>
                  </button>
                </div>

                {/* Equipped emblem summary */}
                <div className="rounded-xl border border-[#D4AF37]/35 bg-[#090B14]/85 p-3.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <AvatarGlyph avatarId={equippedEmblem.id} size="lg" showGlow />
                    <div className="min-w-0">
                      <div className="text-[10px] font-mono tracking-[0.16em] text-[#D4AF37]/85 uppercase">
                        {equippedEmblem.category === equippedEmblem.rarity
                          ? `${equippedEmblem.rarity} Crest`
                          : `${equippedEmblem.category} · ${equippedEmblem.rarity}`}
                      </div>
                      <div className="font-display font-bold text-base text-[#F8FAFF] truncate">
                        {equippedEmblem.label}
                      </div>
                      <div className="text-xs text-slate-400 truncate max-w-[260px]">
                        {equippedEmblem.tagline}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenEmblems}
                    className="shrink-0 h-9 px-3.5 rounded-lg border border-[#7C3AED]/55 bg-[#2E1065]/65 hover:bg-[#4C1D95]/75 text-xs font-semibold text-[#F8FAFF] transition-colors cursor-pointer"
                  >
                    Customize
                  </button>
                </div>

                {/* Quick pick strip */}
                <div className="grid grid-cols-6 gap-2">
                  {QUICK_PICKS.map((av) => {
                    const selected = av.id === avatarId;
                    return (
                      <button
                        key={av.id}
                        type="button"
                        onClick={() => onSelectAvatar(av.id)}
                        aria-label={`Select ${av.label} emblem`}
                        aria-pressed={selected}
                        className={`p-1.5 rounded-xl border flex flex-col items-center justify-center transition-all cursor-pointer ${
                          selected
                            ? 'border-[#F3D37A] bg-[#1E1638] shadow-[0_0_16px_-6px_rgba(243,211,122,0.65)]'
                            : 'border-white/8 bg-[#090B14]/70 hover:border-[#7C3AED]/50'
                        }`}
                      >
                        <AvatarGlyph avatarId={av.id} size="sm" />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {mode === 'join' ? (
              <div className="space-y-3">
                <label htmlFor="room-code" className="block text-sm font-medium text-slate-200">
                  Room code
                </label>
                <input
                  id="room-code"
                  type="text"
                  maxLength={5}
                  value={roomCode}
                  onChange={(e) => {
                    const val = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
                    setRoomCode(val);
                    setLocalError(null);
                  }}
                  placeholder="ABCDE"
                  autoCapitalize="characters"
                  className="w-full h-14 px-4 rounded-xl bg-[#090B14] border border-white/15 font-mono text-2xl tracking-[0.28em] text-center text-[#F8FAFF] placeholder:text-slate-600 focus:outline-none focus:border-[#38BDF8] focus:ring-2 focus:ring-[#38BDF8]/25 transition-colors uppercase"
                />
                {preview && (
                  <div
                    className={`flex items-center justify-between px-4 py-2.5 rounded-xl text-xs border ${
                      preview.exists
                        ? 'bg-emerald-950/35 border-emerald-500/30 text-emerald-200'
                        : 'bg-rose-950/35 border-rose-500/30 text-rose-200'
                    }`}
                  >
                    {preview.exists ? (
                      <>
                        <span className="inline-flex items-center gap-1.5">
                          <Users className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>
                            Room found · {preview.playerCount}/{preview.maxPlayers} players
                          </span>
                        </span>
                        <span className="capitalize text-slate-300">
                          {preview.phase === 'lobby' ? 'Open lobby' : 'In progress'}
                        </span>
                      </>
                    ) : (
                      <span>No active room matches code {preview.code}.</span>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="pt-4 border-t border-white/10 space-y-4">
                <p className="text-sm font-medium text-slate-200">Initial room settings</p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label htmlFor="setup-category" className="block text-xs text-slate-400 mb-1.5">
                      Category
                    </label>
                    <select
                      id="setup-category"
                      value={category}
                      onChange={(e) => setCategory(e.target.value as WordCategory | 'All')}
                      className="w-full h-10 px-3 rounded-lg bg-[#090B14] border border-white/15 text-sm text-[#F1F5FF] focus:outline-none focus:border-[#7C3AED]"
                    >
                      <option value="All">All categories</option>
                      {ALL_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="setup-difficulty" className="block text-xs text-slate-400 mb-1.5">
                      Difficulty
                    </label>
                    <select
                      id="setup-difficulty"
                      value={difficulty}
                      onChange={(e) => setDifficulty(e.target.value as Difficulty | 'All')}
                      className="w-full h-10 px-3 rounded-lg bg-[#090B14] border border-white/15 text-sm text-[#F1F5FF] focus:outline-none focus:border-[#7C3AED]"
                    >
                      <option value="All">All difficulties</option>
                      {ALL_DIFFICULTIES.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="setup-clue-time" className="block text-xs text-slate-400 mb-1.5">
                      Clue timer
                    </label>
                    <select
                      id="setup-clue-time"
                      value={clueDurationSec}
                      onChange={(e) => setClueDurationSec(Number(e.target.value))}
                      className="w-full h-10 px-3 rounded-lg bg-[#090B14] border border-white/15 text-sm text-[#F1F5FF] focus:outline-none focus:border-[#7C3AED]"
                    >
                      <option value={30}>30 seconds</option>
                      <option value={45}>45 seconds</option>
                      <option value={60}>60 seconds</option>
                      <option value={90}>90 seconds</option>
                    </select>
                  </div>
                </div>

                <label className="flex items-center gap-3 text-sm text-slate-300 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={allowFinalGuess}
                    onChange={(e) => setAllowFinalGuess(e.target.checked)}
                    className="w-4 h-4 rounded accent-[#7C3AED]"
                  />
                  <span>Give caught imposter one final chance to guess the group word (+2 steal)</span>
                </label>
              </div>
            )}

            {(connectionStatus === 'reconnecting' || connectionStatus === 'disconnected') && connectionError && (
              <div
                role="alert"
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl bg-amber-950/40 border border-amber-500/35 text-xs sm:text-sm text-amber-100"
              >
                <span className="flex items-start gap-2.5 flex-1 min-w-[200px]">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" aria-hidden="true" />
                  <span>{connectionError}</span>
                </span>
                <button
                  type="button"
                  onClick={onRetryConnect}
                  className="h-8 px-3 rounded-lg border border-amber-400/45 bg-amber-500/15 hover:bg-amber-500/25 text-xs font-semibold text-amber-100 inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Retry</span>
                </button>
              </div>
            )}

            {displayError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 px-4 py-3 rounded-xl bg-rose-950/40 border border-rose-500/35 text-sm text-rose-200"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" aria-hidden="true" />
                <span>{displayError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={joining}
              className={`w-full h-12 rounded-xl font-semibold text-sm sm:text-base text-white inline-flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
                mode === 'create'
                  ? 'bg-[#7C3AED] hover:bg-[#6D28D9] shadow-lg shadow-[#7C3AED]/25'
                  : 'bg-[#2563EB] hover:bg-[#1D4ED8] shadow-lg shadow-[#2563EB]/25'
              }`}
            >
              {mode === 'create' ? (
                <>
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>{joining ? 'Creating room...' : 'Create & Enter Lobby'}</span>
                </>
              ) : (
                <>
                  <span>{joining ? 'Joining room...' : 'Join Lobby'}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}
