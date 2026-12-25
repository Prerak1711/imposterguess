import { useState } from 'react';
import { Send, AlertCircle, FastForward } from 'lucide-react';
import type { PublicRoomState } from '../game/types';
import { validateClue } from '../game/rules';
import { sound } from '../utils/sound';
import { AvatarGlyph } from './AvatarGlyph';
import { SecretWordPeek } from './SecretWordPeek';

interface CluePhaseScreenProps {
  room: PublicRoomState;
  myPlayerId: string;
  myWord: string | null;
  error: string | null;
  onClearError: () => void;
  onSubmitClue: (clue: string) => void;
  onForceAdvance: () => void;
}

export function CluePhaseScreen({
  room,
  myPlayerId,
  myWord,
  error,
  onClearError,
  onSubmitClue,
  onForceAdvance,
}: CluePhaseScreenProps) {
  const [clueInput, setClueInput] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  const isHost = myPlayerId === room.hostId;
  const activePlayer = room.players.find((p) => p.id === room.currentTurnPlayerId);
  const isMyTurn = room.currentTurnPlayerId === myPlayerId;

  const alreadySubmittedThisRound = room.clues.some(
    (c) => c.playerId === myPlayerId && c.round === room.roundNumber && !c.skipped,
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    onClearError();
    if (!myWord) return;

    const check = validateClue(clueInput, myWord);
    if (!check.ok) {
      setLocalError(check.error);
      return;
    }

    sound.clueSubmit();
    onSubmitClue(check.value);
    setClueInput('');
  };

  const displayError = localError || error;

  // Order player cards by turnOrder
  const orderedPlayers = room.turnOrder
    .map((id) => room.players.find((p) => p.id === id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-6 animate-fade-rise">
      {/* Top heading + private word peek */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="text-xs text-slate-400">
            Clue round {room.roundNumber} of {room.totalClueRounds}
            {room.categoryLabel ? ` · ${room.categoryLabel}` : ''}
            {room.difficultyLabel ? ` · ${room.difficultyLabel}` : ''}
          </div>
          <h1 className="mt-1 font-display font-bold text-2xl sm:text-3xl text-[#F8FAFF] tracking-tight">
            {isMyTurn
              ? "It's your turn to give a clue"
              : `Waiting for ${activePlayer?.username ?? 'player'}'s clue`}
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Give one short clue (up to 5 words) that connects to your word without saying it directly.
          </p>
        </div>

        <SecretWordPeek word={myWord} category={room.categoryLabel} />
      </div>

      {/* Clue submission box */}
      <section
        className={`rounded-2xl border p-5 sm:p-6 transition-all ${
          isMyTurn
            ? 'bg-[#151A33] border-[#7C3AED]/60 glow-card-active'
            : 'bg-[#111526] border-white/10'
        }`}
      >
        {isMyTurn && !alreadySubmittedThisRound ? (
          <form onSubmit={handleSubmit} className="space-y-3">
            <label htmlFor="clue-input" className="block text-sm font-medium text-[#F1F5FF]">
              Enter your clue
            </label>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                id="clue-input"
                type="text"
                maxLength={48}
                autoFocus
                value={clueInput}
                onChange={(e) => {
                  setClueInput(e.target.value);
                  setLocalError(null);
                  if (error) onClearError();
                }}
                placeholder="e.g. Deep horizon, Salty breeze, Flowing cold..."
                className="flex-1 h-12 px-4 rounded-xl bg-[#090B14] border border-white/15 text-[#F8FAFF] placeholder:text-slate-500 focus:outline-none focus:border-[#38BDF8] focus:ring-2 focus:ring-[#38BDF8]/25"
              />
              <button
                type="submit"
                className="h-12 px-6 rounded-xl bg-[#7C3AED] hover:bg-[#6D28D9] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shrink-0"
              >
                <Send className="w-4 h-4" aria-hidden="true" />
                <span>Submit Clue</span>
              </button>
            </div>
            {displayError && (
              <div
                role="alert"
                className="flex items-center gap-2 text-xs text-rose-300 pt-1"
              >
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" aria-hidden="true" />
                <span>{displayError}</span>
              </div>
            )}
          </form>
        ) : (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              {activePlayer && <AvatarGlyph avatarId={activePlayer.avatarId} size="md" />}
              <div>
                <div className="text-sm font-semibold text-[#F8FAFF]">
                  {alreadySubmittedThisRound
                    ? 'Your clue is locked in'
                    : `${activePlayer?.username ?? 'Player'} is thinking...`}
                </div>
                <div className="text-xs text-slate-400">
                  {alreadySubmittedThisRound
                    ? 'Watch everyone else’s clues closely for subtle mismatches.'
                    : 'Only the active player can submit a clue right now.'}
                </div>
              </div>
            </div>

            {isHost && (
              <button
                type="button"
                onClick={onForceAdvance}
                className="self-start sm:self-auto h-9 px-3.5 rounded-lg border border-white/12 bg-[#090B14] text-xs font-medium text-slate-300 hover:text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <FastForward className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Skip turn</span>
              </button>
            )}
          </div>
        )}
      </section>

      {/* Turn order & clues board */}
      <section className="space-y-3">
        <h2 className="font-display font-semibold text-lg text-[#F8FAFF]">Submitted clues</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {orderedPlayers.map((player, index) => {
            const isActive = player.id === room.currentTurnPlayerId;
            const playerClues = room.clues.filter((c) => c.playerId === player.id);
            return (
              <div
                key={player.id}
                className={`rounded-2xl border p-4 space-y-3 transition-all ${
                  isActive
                    ? 'bg-[#171C36] border-[#38BDF8]/55'
                    : 'bg-[#111526] border-white/10'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <AvatarGlyph avatarId={player.avatarId} size="sm" />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#F8FAFF] truncate">
                        {player.username}
                        {player.id === myPlayerId && (
                          <span className="ml-1.5 text-xs text-[#A78BFA] font-normal">(You)</span>
                        )}
                      </div>
                      <div className="text-xs text-slate-400">
                        Turn {index + 1}
                        {!player.connected ? ' · Disconnected' : isActive ? ' · Speaking now' : ''}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="min-h-[48px] flex flex-col justify-center gap-1.5">
                  {playerClues.length === 0 ? (
                    <span className="text-xs text-slate-500">
                      {isActive ? 'Typing a clue...' : 'No clue yet'}
                    </span>
                  ) : (
                    playerClues.map((clue) => (
                      <div
                        key={clue.id}
                        className={`rounded-xl px-3.5 py-2 text-sm border ${
                          clue.skipped
                            ? 'bg-[#090B14]/60 border-white/5 text-slate-500 italic'
                            : 'bg-[#090B14] border-[#7C3AED]/30 text-[#F8FAFF] font-medium'
                        }`}
                      >
                        <span className="text-xs text-slate-500 mr-2 font-mono">R{clue.round}</span>
                        <span>{clue.text}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </main>
  );
}
