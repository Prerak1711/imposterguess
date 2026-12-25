import { useState } from 'react';
import {
  Check,
  Copy,
  Crown,
  Link2,
  Play,
  SlidersHorizontal,
  Sparkles,
  UserX,
  Users,
} from 'lucide-react';
import {
  ALL_CATEGORIES,
  ALL_DIFFICULTIES,
  MAX_PLAYERS,
  MIN_PLAYERS,
  type Difficulty,
  type PublicRoomState,
  type RoomSettings,
  type WordCategory,
} from '../game/types';
import { AvatarGlyph } from './AvatarGlyph';

interface LobbyScreenProps {
  room: PublicRoomState;
  myPlayerId: string;
  onToggleReady: () => void;
  onOpenEmblems: () => void;
  onUpdateSettings: (patch: Partial<RoomSettings>) => void;
  onStartGame: () => void;
  onKickPlayer: (targetId: string) => void;
}

export function LobbyScreen({
  room,
  myPlayerId,
  onToggleReady,
  onOpenEmblems,
  onUpdateSettings,
  onStartGame,
  onKickPlayer,
}: LobbyScreenProps) {
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const me = room.players.find((p) => p.id === myPlayerId);
  const isHost = myPlayerId === room.hostId;
  const connectedCount = room.players.filter((p) => p.connected).length;
  const readyCount = room.players.filter((p) => p.connected && (p.ready || p.isHost)).length;
  const canStart = isHost && connectedCount >= MIN_PLAYERS;

  const inviteUrl = `${window.location.origin}/?room=${encodeURIComponent(room.code)}`;

  const copyText = async (value: string, setter: (v: boolean) => void) => {
    try {
      await navigator.clipboard.writeText(value);
      setter(true);
      window.setTimeout(() => setter(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-6 animate-fade-rise">
      {/* Top invite hero strip */}
      <section className="rounded-2xl border border-[rgba(148,163,255,0.16)] bg-[#111526] p-5 sm:p-7 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Users className="w-3.5 h-3.5 text-[#38BDF8]" aria-hidden="true" />
            <span>
              {room.players.length} of {MAX_PLAYERS} players
            </span>
            <span aria-hidden="true">·</span>
            <span>{readyCount} ready</span>
            <span aria-hidden="true">·</span>
            <span>Minimum {MIN_PLAYERS} to start</span>
          </div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-[#F8FAFF] tracking-tight">
            Waiting in the Lobby
          </h1>
          <p className="text-sm text-slate-400 max-w-xl">
            Share the code or invite link below. Once everyone joins, the server privately deals one word to every player.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => copyText(room.code, setCopiedCode)}
            className="h-12 px-4 rounded-xl bg-[#090B14] border border-white/15 hover:border-[#7C3AED]/60 inline-flex items-center gap-3 transition-colors cursor-pointer"
            aria-label={`Copy room code ${room.code}`}
          >
            <span className="font-mono font-bold text-xl tracking-[0.22em] text-[#F8FAFF]">
              {room.code}
            </span>
            {copiedCode ? (
              <Check className="w-4 h-4 text-emerald-400" aria-hidden="true" />
            ) : (
              <Copy className="w-4 h-4 text-slate-400" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={() => copyText(inviteUrl, setCopiedLink)}
            className="h-12 px-4 rounded-xl bg-[#171C33] border border-white/12 hover:border-[#38BDF8]/60 text-sm font-medium text-[#F1F5FF] inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
          >
            {copiedLink ? (
              <>
                <Check className="w-4 h-4 text-emerald-400" aria-hidden="true" />
                <span>Invite link copied</span>
              </>
            ) : (
              <>
                <Link2 className="w-4 h-4 text-[#38BDF8]" aria-hidden="true" />
                <span>Copy invite link</span>
              </>
            )}
          </button>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Player roster */}
        <section className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <h2 className="font-display font-semibold text-lg text-[#F8FAFF]">Players</h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onOpenEmblems}
                className="h-10 px-3.5 rounded-xl border border-[#D4AF37]/40 bg-[#171B33] hover:border-[#F3D37A]/70 text-xs font-semibold text-[#F3D37A] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Emblems</span>
              </button>
              {!isHost && me && (
                <button
                  type="button"
                  onClick={onToggleReady}
                  className={`h-10 px-5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
                    me.ready
                      ? 'bg-emerald-600/20 border border-emerald-400/40 text-emerald-200 hover:bg-emerald-600/30'
                      : 'bg-[#7C3AED] hover:bg-[#6D28D9] text-white'
                  }`}
                >
                  {me.ready ? 'Ready' : 'Mark as Ready'}
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {room.players.map((player) => {
              const isSelf = player.id === myPlayerId;
              const isReadyState = player.ready || player.isHost;
              return (
                <div
                  key={player.id}
                  className={`rounded-xl p-4 border flex items-center justify-between gap-3 transition-all animate-soft-pop ${
                    isSelf
                      ? 'bg-[#161B33] border-[#7C3AED]/45'
                      : 'bg-[#111526] border-white/10'
                  } ${!player.connected ? 'opacity-60' : ''}`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {isSelf ? (
                      <button
                        type="button"
                        onClick={onOpenEmblems}
                        title="Change your emblem"
                        aria-label="Change your emblem"
                        className="shrink-0 rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F3D37A] hover:scale-105 transition-transform cursor-pointer"
                      >
                        <AvatarGlyph avatarId={player.avatarId} size="md" showGlow />
                      </button>
                    ) : (
                      <AvatarGlyph avatarId={player.avatarId} size="md" />
                    )}
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-semibold text-sm text-[#F8FAFF] truncate">
                          {player.username}
                        </span>
                        {isSelf && (
                          <span className="text-xs text-[#A78BFA] shrink-0">(You)</span>
                        )}
                        {player.isHost && (
                          <Crown
                            className="w-3.5 h-3.5 text-amber-400 shrink-0"
                            aria-label="Room host"
                          />
                        )}
                      </div>
                      <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-400">
                        <span
                          className={
                            !player.connected
                              ? 'text-rose-300'
                              : isReadyState
                                ? 'text-emerald-300'
                                : 'text-slate-400'
                          }
                        >
                          {!player.connected
                            ? 'Disconnected'
                            : player.isHost
                              ? 'Host'
                              : player.ready
                                ? 'Ready'
                                : 'Not ready'}
                        </span>
                        {player.score > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums text-slate-300">
                              {player.score} pts
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {isHost && !player.isHost && (
                    <button
                      type="button"
                      onClick={() => onKickPlayer(player.id)}
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:text-rose-400 hover:bg-rose-950/30 transition-colors cursor-pointer shrink-0"
                      aria-label={`Remove ${player.username}`}
                      title={`Remove ${player.username}`}
                    >
                      <UserX className="w-4 h-4" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {/* Primary start action bar */}
          <div className="pt-2">
            {isHost ? (
              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                <button
                  type="button"
                  onClick={onStartGame}
                  disabled={!canStart}
                  className="h-12 px-7 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#2563EB] hover:from-[#6D28D9] hover:to-[#1D4ED8] text-white font-semibold text-sm sm:text-base inline-flex items-center justify-center gap-2 shadow-lg shadow-[#7C3AED]/25 transition-all disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                  <span>Start Game</span>
                </button>
                <span className="text-xs text-slate-400">
                  {connectedCount < MIN_PLAYERS
                    ? `Waiting for ${MIN_PLAYERS - connectedCount} more player${MIN_PLAYERS - connectedCount === 1 ? '' : 's'} to join.`
                    : readyCount < connectedCount
                      ? `${readyCount} of ${connectedCount} players marked ready. You can start anytime.`
                      : 'Everyone is ready to receive their secret word.'}
                </span>
              </div>
            ) : (
              <p className="text-sm text-slate-400">
                Waiting for the host to start the round. Toggle Ready when you are set.
              </p>
            )}
          </div>
        </section>

        {/* Settings & Activity side column */}
        <aside className="lg:col-span-5 space-y-5">
          <div className="rounded-2xl border border-white/10 bg-[#111526] p-5 space-y-4">
            <div className="flex items-center gap-2 text-[#F8FAFF]">
              <SlidersHorizontal className="w-4 h-4 text-[#A78BFA]" aria-hidden="true" />
              <h2 className="font-display font-semibold text-base">Round Settings</h2>
              {!isHost && (
                <span className="ml-auto text-xs text-slate-500">Host controls</span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label htmlFor="lobby-category" className="block text-xs text-slate-400 mb-1">
                  Word category
                </label>
                <select
                  id="lobby-category"
                  disabled={!isHost}
                  value={room.settings.category}
                  onChange={(e) =>
                    onUpdateSettings({ category: e.target.value as WordCategory | 'All' })
                  }
                  className="w-full h-10 px-3 rounded-lg bg-[#090B14] border border-white/12 text-sm text-[#F1F5FF] disabled:opacity-65 focus:outline-none focus:border-[#7C3AED]"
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
                <label htmlFor="lobby-difficulty" className="block text-xs text-slate-400 mb-1">
                  Difficulty
                </label>
                <select
                  id="lobby-difficulty"
                  disabled={!isHost}
                  value={room.settings.difficulty}
                  onChange={(e) =>
                    onUpdateSettings({ difficulty: e.target.value as Difficulty | 'All' })
                  }
                  className="w-full h-10 px-3 rounded-lg bg-[#090B14] border border-white/12 text-sm text-[#F1F5FF] disabled:opacity-65 focus:outline-none focus:border-[#7C3AED]"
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
                <label htmlFor="lobby-clue-time" className="block text-xs text-slate-400 mb-1">
                  Clue timer
                </label>
                <select
                  id="lobby-clue-time"
                  disabled={!isHost}
                  value={room.settings.clueDurationSec}
                  onChange={(e) =>
                    onUpdateSettings({ clueDurationSec: Number(e.target.value) })
                  }
                  className="w-full h-10 px-3 rounded-lg bg-[#090B14] border border-white/12 text-sm text-[#F1F5FF] disabled:opacity-65 focus:outline-none focus:border-[#7C3AED]"
                >
                  <option value={25}>25s</option>
                  <option value={45}>45s</option>
                  <option value={60}>60s</option>
                  <option value={90}>90s</option>
                </select>
              </div>

              <div>
                <label htmlFor="lobby-disc-time" className="block text-xs text-slate-400 mb-1">
                  Discussion timer
                </label>
                <select
                  id="lobby-disc-time"
                  disabled={!isHost}
                  value={room.settings.discussionDurationSec}
                  onChange={(e) =>
                    onUpdateSettings({ discussionDurationSec: Number(e.target.value) })
                  }
                  className="w-full h-10 px-3 rounded-lg bg-[#090B14] border border-white/12 text-sm text-[#F1F5FF] disabled:opacity-65 focus:outline-none focus:border-[#7C3AED]"
                >
                  <option value={45}>45s</option>
                  <option value={75}>75s</option>
                  <option value={120}>120s</option>
                  <option value={180}>180s</option>
                </select>
              </div>

              <div>
                <label htmlFor="lobby-vote-time" className="block text-xs text-slate-400 mb-1">
                  Voting timer
                </label>
                <select
                  id="lobby-vote-time"
                  disabled={!isHost}
                  value={room.settings.votingDurationSec}
                  onChange={(e) =>
                    onUpdateSettings({ votingDurationSec: Number(e.target.value) })
                  }
                  className="w-full h-10 px-3 rounded-lg bg-[#090B14] border border-white/12 text-sm text-[#F1F5FF] disabled:opacity-65 focus:outline-none focus:border-[#7C3AED]"
                >
                  <option value={25}>25s</option>
                  <option value={45}>45s</option>
                  <option value={60}>60s</option>
                  <option value={90}>90s</option>
                </select>
              </div>

              <div>
                <label htmlFor="lobby-rounds" className="block text-xs text-slate-400 mb-1">
                  Clue rounds
                </label>
                <select
                  id="lobby-rounds"
                  disabled={!isHost}
                  value={room.settings.clueRounds}
                  onChange={(e) =>
                    onUpdateSettings({ clueRounds: Number(e.target.value) })
                  }
                  className="w-full h-10 px-3 rounded-lg bg-[#090B14] border border-white/12 text-sm text-[#F1F5FF] disabled:opacity-65 focus:outline-none focus:border-[#7C3AED]"
                >
                  <option value={1}>1 round</option>
                  <option value={2}>2 rounds</option>
                </select>
              </div>
            </div>

            <div className="pt-2 border-t border-white/8 space-y-3">
              <div>
                <label htmlFor="lobby-tie" className="block text-xs text-slate-400 mb-1">
                  On tied vote
                </label>
                <select
                  id="lobby-tie"
                  disabled={!isHost}
                  value={room.settings.tieBreaker}
                  onChange={(e) =>
                    onUpdateSettings({
                      tieBreaker: e.target.value as 'revote' | 'imposter_survives',
                    })
                  }
                  className="w-full h-10 px-3 rounded-lg bg-[#090B14] border border-white/12 text-sm text-[#F1F5FF] disabled:opacity-65 focus:outline-none focus:border-[#7C3AED]"
                >
                  <option value="revote">Run a tie-breaker revote</option>
                  <option value="imposter_survives">Imposter escapes on a tie</option>
                </select>
              </div>

              <label className="flex items-center gap-3 text-sm text-slate-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  disabled={!isHost}
                  checked={room.settings.allowFinalGuess}
                  onChange={(e) => onUpdateSettings({ allowFinalGuess: e.target.checked })}
                  className="w-4 h-4 rounded accent-[#7C3AED] disabled:opacity-60"
                />
                <span>Allow caught imposter to guess main word</span>
              </label>
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#111526] p-5">
            <h2 className="font-display font-semibold text-sm text-[#F8FAFF] mb-3">
              Room activity
            </h2>
            <ul className="space-y-2 max-h-40 overflow-y-auto pr-1 text-xs text-slate-400">
              {[...room.activity].reverse().map((ev) => (
                <li key={ev.id} className="leading-relaxed">
                  {ev.text}
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </main>
  );
}
