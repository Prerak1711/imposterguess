import { Check, FastForward, Lock } from 'lucide-react';
import type { PublicRoomState } from '../game/types';
import { sound } from '../utils/sound';
import { AvatarGlyph } from './AvatarGlyph';

interface VotingPhaseScreenProps {
  room: PublicRoomState;
  myPlayerId: string;
  myVote: string | null;
  onVote: (targetPlayerId: string) => void;
  onForceAdvance: () => void;
}

export function VotingPhaseScreen({
  room,
  myPlayerId,
  myVote,
  onVote,
  onForceAdvance,
}: VotingPhaseScreenProps) {
  const isHost = myPlayerId === room.hostId;
  const isRevote = room.phase === 'revote';
  const eligibleCandidates = isRevote
    ? new Set(room.revoteCandidateIds)
    : new Set(room.players.map((p) => p.id));

  const activePlayers = room.players.filter((p) => p.connected);
  const castCount = room.votedPlayerIds.length;
  const totalVoters = Math.max(activePlayers.length, 1);
  const progressPct = Math.min(100, Math.round((castCount / totalVoters) * 100));

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-7 animate-fade-rise">
      <div className="text-center max-w-xl mx-auto space-y-2">
        <div className="text-xs text-[#A78BFA]">
          {isRevote ? 'Tie-breaker revote' : 'Secret ballot'}
          {room.categoryLabel ? ` · ${room.categoryLabel}` : ''}
        </div>
        <h1 className="font-display font-bold text-3xl sm:text-4xl text-[#F8FAFF] tracking-tight">
          {isRevote ? 'Break the Tie' : 'Who Is the Imposter?'}
        </h1>
        <p className="text-sm text-slate-400">
          {isRevote
            ? 'Votes were tied. Choose among the highlighted players below.'
            : 'Cast your vote privately. Nobody sees who you voted for until voting ends.'}
        </p>
      </div>

      {/* Voting progress meter */}
      <div className="max-w-lg mx-auto rounded-2xl border border-white/10 bg-[#111526] px-5 py-4 space-y-2.5">
        <div className="flex items-center justify-between text-xs">
          <span className="inline-flex items-center gap-1.5 text-slate-300">
            <Lock className="w-3.5 h-3.5 text-[#38BDF8]" aria-hidden="true" />
            <span>Votes remain hidden until reveal</span>
          </span>
          <span className="font-mono tabular-nums font-semibold text-[#F8FAFF]">
            {castCount} / {activePlayers.length} voted
          </span>
        </div>
        <div className="h-2 bg-white/8 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-[#7C3AED] to-[#38BDF8] rounded-full transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Interactive player cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {room.players.map((player) => {
          const isSelf = player.id === myPlayerId;
          const isEligible = !isSelf && eligibleCandidates.has(player.id);
          const isSelected = myVote === player.id;
          const playerClues = room.clues.filter((c) => c.playerId === player.id);
          const hasVoted = room.votedPlayerIds.includes(player.id);

          return (
            <button
              key={player.id}
              type="button"
              disabled={!isEligible}
              onClick={() => {
                if (!isEligible) return;
                sound.voteLock();
                onVote(player.id);
              }}
              aria-pressed={isSelected}
              aria-label={
                isSelf
                  ? `${player.username} (cannot vote for yourself)`
                  : !isEligible
                    ? `${player.username} (not part of tie-breaker)`
                    : isSelected
                      ? `Voted for ${player.username}`
                      : `Vote for ${player.username}`
              }
              className={`text-left rounded-2xl border p-5 flex flex-col justify-between gap-4 transition-all ${
                isSelected
                  ? 'bg-[#1D1840] border-[#38BDF8] ring-2 ring-[#38BDF8]/30 cursor-pointer'
                  : isEligible
                    ? 'bg-[#111526] border-white/12 hover:border-[#7C3AED]/70 hover:bg-[#161B33] cursor-pointer'
                    : 'bg-[#0E1220] border-white/6 opacity-50 cursor-not-allowed'
              }`}
            >
              <div className="space-y-3 w-full">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <AvatarGlyph avatarId={player.avatarId} size="md" />
                    <div className="min-w-0">
                      <div className="font-semibold text-base text-[#F8FAFF] truncate">
                        {player.username}
                      </div>
                      <div className="text-xs text-slate-400">
                        {isSelf
                          ? 'You cannot vote for yourself'
                          : isRevote && !eligibleCandidates.has(player.id)
                            ? 'Not tied'
                            : hasVoted
                              ? 'Ballot submitted'
                              : 'Still deciding'}
                      </div>
                    </div>
                  </div>

                  {isSelected && (
                    <span className="w-7 h-7 rounded-full bg-[#38BDF8] text-[#090B14] flex items-center justify-center shrink-0">
                      <Check className="w-4 h-4 stroke-[3]" aria-hidden="true" />
                    </span>
                  )}
                </div>

                {/* Remind voter of this player's clues */}
                <div className="space-y-1.5">
                  {playerClues.length === 0 ? (
                    <span className="text-xs text-slate-500">No clue recorded</span>
                  ) : (
                    playerClues.map((c) => (
                      <div
                        key={c.id}
                        className="rounded-lg bg-[#090B14] border border-white/8 px-3 py-1.5 text-sm text-slate-200"
                      >
                        {c.text}
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="pt-2 border-t border-white/8 flex items-center justify-between text-xs font-medium">
                <span
                  className={
                    isSelected
                      ? 'text-[#38BDF8]'
                      : isEligible
                        ? 'text-[#A78BFA]'
                        : 'text-slate-500'
                  }
                >
                  {isSelected
                    ? 'Selected — click another to change'
                    : isEligible
                      ? 'Vote as imposter'
                      : 'Unavailable'}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {isHost && (
        <div className="flex justify-center pt-2">
          <button
            type="button"
            onClick={onForceAdvance}
            className="h-10 px-4 rounded-xl border border-white/12 bg-[#111526] text-xs font-medium text-slate-300 hover:text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <FastForward className="w-3.5 h-3.5 text-[#38BDF8]" aria-hidden="true" />
            <span>Close voting & reveal results</span>
          </button>
        </div>
      )}
    </main>
  );
}
