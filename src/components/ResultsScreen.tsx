import { Crown, Home, RotateCcw, Trophy } from 'lucide-react';
import { MIN_PLAYERS, type PublicRoomState } from '../game/types';
import { AvatarGlyph } from './AvatarGlyph';

interface ResultsScreenProps {
  room: PublicRoomState;
  myPlayerId: string;
  onRematch: () => void;
  onReturnToLobby: () => void;
  onOpenLeaderboard: () => void;
}

export function ResultsScreen({
  room,
  myPlayerId,
  onRematch,
  onReturnToLobby,
  onOpenLeaderboard,
}: ResultsScreenProps) {
  const results = room.results;
  if (!results) return null;

  const isHost = myPlayerId === room.hostId;
  const connectedCount = room.players.filter((p) => p.connected).length;
  const canRematch = isHost && connectedCount >= MIN_PLAYERS;

  const imposterPlayer = room.players.find((p) => p.id === results.imposterId);
  const maxVotes = Math.max(1, ...results.voteCounts.map((v) => v.votes));

  const outcomeTitle =
    results.outcome === 'imposter_caught'
      ? 'The Group Wins!'
      : results.outcome === 'imposter_stole_win'
        ? 'The Imposter Stole the Win!'
        : results.outcome === 'tie_survived'
          ? 'Tie Vote — Imposter Escapes!'
          : 'The Imposter Survived!';

  const outcomeSubtitle =
    results.outcome === 'imposter_caught'
      ? results.imposterGuess
        ? `${results.imposterUsername} was unmasked and guessed "${results.imposterGuess}", missing the group word.`
        : `${results.imposterUsername} was unmasked by the group.`
      : results.outcome === 'imposter_stole_win'
        ? `${results.imposterUsername} was caught, then guessed "${results.mainWord}" correctly for a +2 bonus steal.`
        : results.outcome === 'tie_survived'
          ? `The vote ended in a tie, allowing ${results.imposterUsername} to slip away with +3 points.`
          : `The group suspected the wrong player — ${results.imposterUsername} earns +3 points.`;

  const playerMap = new Map(room.players.map((p) => [p.id, p]));
  const standings = [...room.players].sort((a, b) => b.score - a.score || b.wins - a.wins);

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6 animate-fade-rise">
      {/* Winner hero reveal */}
      <section
        className={`rounded-3xl border p-6 sm:p-9 text-center space-y-5 ${
          results.winningTeam === 'crew'
            ? 'bg-gradient-to-b from-[#11203B] to-[#111526] border-[#38BDF8]/45'
            : 'bg-gradient-to-b from-[#2A1642] to-[#111526] border-[#A78BFA]/50'
        }`}
      >
        <div className="text-xs text-slate-300">
          {results.category} · {results.difficulty} · Match {room.matchNumber}
        </div>
        <h1 className="font-display font-extrabold text-3xl sm:text-5xl text-[#F8FAFF] tracking-tight [text-wrap:balance]">
          {outcomeTitle}
        </h1>
        <p className="text-sm sm:text-base text-slate-300 max-w-2xl mx-auto">
          {outcomeSubtitle}
        </p>

        {/* Imposter & Secret Words comparison */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-3 text-left max-w-4xl mx-auto">
          <div className="rounded-2xl bg-[#090B14]/85 border border-white/10 p-5 space-y-2">
            <div className="text-xs text-slate-400">The imposter was</div>
            <div className="flex items-center gap-3">
              <AvatarGlyph avatarId={imposterPlayer?.avatarId} size="md" />
              <div className="font-display font-bold text-xl text-[#F8FAFF] truncate">
                {results.imposterUsername}
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-[#090B14]/85 border border-[#38BDF8]/35 p-5 space-y-1">
            <div className="text-xs text-[#38BDF8]">Group secret word</div>
            <div className="font-display font-extrabold text-2xl text-[#F8FAFF]">
              {results.mainWord}
            </div>
          </div>

          <div className="rounded-2xl bg-[#090B14]/85 border border-[#7C3AED]/45 p-5 space-y-1">
            <div className="text-xs text-[#C4B5FD]">Imposter word</div>
            <div className="font-display font-extrabold text-2xl text-[#F8FAFF]">
              {results.imposterWord}
            </div>
            {results.imposterGuess && (
              <div className="text-xs text-slate-400 pt-1">
                Final guess: <span className="text-slate-200">{results.imposterGuess}</span>
              </div>
            )}
          </div>
        </div>

        {/* Action controls */}
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          {isHost ? (
            <>
              <button
                type="button"
                disabled={!canRematch}
                onClick={onRematch}
                className="h-12 px-7 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#2563EB] hover:from-[#6D28D9] hover:to-[#1D4ED8] text-white font-semibold text-sm sm:text-base inline-flex items-center gap-2 shadow-lg shadow-[#7C3AED]/25 transition-all disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                <span>Play Rematch</span>
              </button>
              <button
                type="button"
                onClick={onReturnToLobby}
                className="h-12 px-5 rounded-xl border border-white/15 bg-[#111526] hover:bg-[#171C33] text-sm font-medium text-[#F1F5FF] inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                <Home className="w-4 h-4 text-slate-400" aria-hidden="true" />
                <span>Back to Lobby</span>
              </button>
            </>
          ) : (
            <span className="text-sm text-slate-400">
              Waiting for the host to start a rematch or return to the lobby.
            </span>
          )}
          <button
            type="button"
            onClick={onOpenLeaderboard}
            className="h-12 px-5 rounded-xl border border-white/12 bg-[#090B14] hover:border-[#A78BFA]/50 text-sm font-medium text-slate-200 inline-flex items-center gap-2 transition-colors cursor-pointer"
          >
            <Trophy className="w-4 h-4 text-[#A78BFA]" aria-hidden="true" />
            <span>Leaderboard</span>
          </button>
        </div>
        {isHost && !canRematch && (
          <p className="text-xs text-slate-400">
            At least {MIN_PLAYERS} connected players are required to start a rematch.
          </p>
        )}
      </section>

      {/* Voting breakdown & scores */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Vote breakdown */}
        <section className="lg:col-span-7 rounded-2xl border border-white/10 bg-[#111526] p-6 space-y-4">
          <h2 className="font-display font-semibold text-lg text-[#F8FAFF]">Voting Breakdown</h2>
          <div className="space-y-3.5">
            {results.voteCounts.map((item) => {
              const target = playerMap.get(item.targetId);
              const isImposter = item.targetId === results.imposterId;
              const widthPct = Math.round((item.votes / maxVotes) * 100);
              const voterNames = item.voters
                .map((vid) => playerMap.get(vid)?.username)
                .filter(Boolean);

              return (
                <div key={item.targetId} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <AvatarGlyph avatarId={target?.avatarId} size="sm" />
                      <div className="min-w-0">
                        <span className="font-semibold text-sm text-[#F8FAFF]">
                          {item.username}
                        </span>
                        {isImposter && (
                          <span className="ml-2 text-xs text-[#C4B5FD]">Imposter</span>
                        )}
                      </div>
                    </div>
                    <span className="font-mono text-sm font-semibold tabular-nums text-slate-200">
                      {item.votes} {item.votes === 1 ? 'vote' : 'votes'}
                    </span>
                  </div>
                  <div className="h-2 bg-white/8 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        isImposter ? 'bg-[#7C3AED]' : 'bg-[#38BDF8]/75'
                      }`}
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                  <div className="text-xs text-slate-400">
                    {voterNames.length > 0
                      ? `Voted by: ${voterNames.join(', ')}`
                      : 'No votes received'}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Points earned + room standings */}
        <section className="lg:col-span-5 rounded-2xl border border-white/10 bg-[#111526] p-6 space-y-5">
          <div>
            <h2 className="font-display font-semibold text-lg text-[#F8FAFF] mb-3">
              Points Earned This Round
            </h2>
            <ul className="divide-y divide-white/8">
              {results.roundScores.map((row) => (
                <li key={row.playerId} className="py-2.5 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-semibold text-[#F8FAFF]">{row.username}</div>
                    <div className="text-xs text-slate-400">{row.reason}</div>
                  </div>
                  <span
                    className={`font-mono font-bold text-sm tabular-nums ${
                      row.pointsEarned > 0 ? 'text-emerald-300' : 'text-slate-500'
                    }`}
                  >
                    +{row.pointsEarned}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="pt-4 border-t border-white/10">
            <h3 className="font-display font-semibold text-sm text-slate-300 mb-3">
              Room Standings
            </h3>
            <ul className="space-y-2">
              {standings.map((p, idx) => (
                <li
                  key={p.id}
                  className="flex items-center justify-between gap-3 text-sm rounded-xl bg-[#090B14]/70 px-3.5 py-2"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="font-mono text-xs text-slate-500 w-4">{idx + 1}</span>
                    <AvatarGlyph avatarId={p.avatarId} size="sm" className="w-6 h-6 rounded-md" />
                    <span className="font-medium text-[#F1F5FF] truncate">{p.username}</span>
                    {idx === 0 && (
                      <Crown className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
                    )}
                  </div>
                  <span className="font-mono tabular-nums text-xs text-[#C4B5FD] font-semibold whitespace-nowrap">
                    {p.score} pts · {p.wins}W-{p.losses}L
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>
    </main>
  );
}
