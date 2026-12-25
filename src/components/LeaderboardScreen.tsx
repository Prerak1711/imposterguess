import { useMemo, useState } from 'react';
import { ArrowLeft, Search, Trophy } from 'lucide-react';
import type { LeaderboardEntry } from '../game/types';
import { AvatarGlyph } from './AvatarGlyph';

interface LeaderboardScreenProps {
  entries: LeaderboardEntry[];
  onBack: () => void;
  onRefresh: () => void;
}

type SortKey = 'points' | 'wins' | 'winRate' | 'imposterSteals';

export function LeaderboardScreen({ entries, onBack, onRefresh }: LeaderboardScreenProps) {
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortKey>('points');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q
      ? entries.filter((e) => e.username.toLowerCase().includes(q))
      : [...entries];

    list.sort((a, b) => {
      if (sortBy === 'wins') return b.wins - a.wins || b.points - a.points;
      if (sortBy === 'imposterSteals') {
        return b.imposterSteals - a.imposterSteals || b.points - a.points;
      }
      if (sortBy === 'winRate') {
        const ra = a.gamesPlayed > 0 ? a.wins / a.gamesPlayed : 0;
        const rb = b.gamesPlayed > 0 ? b.wins / b.gamesPlayed : 0;
        return rb - ra || b.wins - a.wins;
      }
      return b.points - a.points || b.wins - a.wins;
    });
    return list;
  }, [entries, query, sortBy]);

  return (
    <main className="min-h-screen bg-[#090B14] px-4 sm:px-6 py-8 sm:py-12">
      <div className="max-w-5xl mx-auto space-y-6 animate-fade-rise">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-400 hover:text-white transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back</span>
          </button>

          <button
            type="button"
            onClick={onRefresh}
            className="h-9 px-4 rounded-lg border border-white/12 bg-[#111526] text-xs font-medium text-slate-300 hover:text-white transition-colors cursor-pointer"
          >
            Refresh
          </button>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <Trophy className="w-6 h-6 text-[#A78BFA]" aria-hidden="true" />
              <h1 className="font-display font-bold text-3xl text-[#F8FAFF] tracking-tight">
                Leaderboard
              </h1>
            </div>
            <p className="mt-1.5 text-sm text-slate-400">
              Persistent player rankings updated automatically after every completed match.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search
                className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search player"
                aria-label="Search player"
                className="h-10 pl-9 pr-3 w-44 rounded-xl bg-[#111526] border border-white/12 text-sm text-[#F1F5FF] placeholder:text-slate-500 focus:outline-none focus:border-[#7C3AED]"
              />
            </div>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              aria-label="Sort leaderboard"
              className="h-10 px-3 rounded-xl bg-[#111526] border border-white/12 text-sm text-[#F1F5FF] focus:outline-none focus:border-[#7C3AED]"
            >
              <option value="points">Sort by Points</option>
              <option value="wins">Sort by Wins</option>
              <option value="winRate">Sort by Win Rate</option>
              <option value="imposterSteals">Sort by Word Steals</option>
            </select>
          </div>
        </div>

        <div className="rounded-2xl border border-[rgba(148,163,255,0.14)] bg-[#111526] overflow-hidden">
          {filtered.length === 0 ? (
            <div className="px-6 py-16 text-center space-y-2">
              <p className="font-display font-semibold text-lg text-[#F1F5FF]">
                {entries.length === 0 ? 'No matches recorded yet' : 'No matching players'}
              </p>
              <p className="text-sm text-slate-400">
                {entries.length === 0
                  ? 'Finish a multiplayer round to claim the top spot on the leaderboard.'
                  : 'Try clearing your search filter.'}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/10 text-xs text-slate-400">
                    <th className="py-3.5 px-5 font-medium w-16">Rank</th>
                    <th className="py-3.5 px-4 font-medium">Player</th>
                    <th className="py-3.5 px-4 font-medium text-right">Points</th>
                    <th className="py-3.5 px-4 font-medium text-right">Wins</th>
                    <th className="py-3.5 px-4 font-medium text-right">Losses</th>
                    <th className="py-3.5 px-4 font-medium text-right">Win Rate</th>
                    <th className="py-3.5 px-4 font-medium text-right hidden sm:table-cell">
                      Accurate Votes
                    </th>
                    <th className="py-3.5 px-5 font-medium text-right hidden md:table-cell">
                      Word Steals
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/6 text-sm">
                  {filtered.map((entry, idx) => {
                    const winRate =
                      entry.gamesPlayed > 0
                        ? Math.round((entry.wins / entry.gamesPlayed) * 100)
                        : 0;
                    return (
                      <tr
                        key={entry.profileId}
                        className="hover:bg-white/[0.03] transition-colors"
                      >
                        <td className="py-3.5 px-5 font-mono tabular-nums text-slate-400">
                          {idx + 1}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <AvatarGlyph avatarId={entry.avatarId} size="sm" />
                            <span className="font-semibold text-[#F8FAFF]">{entry.username}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono font-bold tabular-nums text-[#C4B5FD]">
                          {entry.points}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums text-emerald-300">
                          {entry.wins}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-400">
                          {entry.losses}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-200">
                          {winRate}%
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-300 hidden sm:table-cell">
                          {entry.correctVotes}
                        </td>
                        <td className="py-3.5 px-5 text-right font-mono tabular-nums text-[#38BDF8] hidden md:table-cell">
                          {entry.imposterSteals}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
