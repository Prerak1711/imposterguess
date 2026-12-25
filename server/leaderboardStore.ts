import fs from 'fs';
import path from 'path';
import type { LeaderboardEntry } from '../src/game/types';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'leaderboard.json');

function ensureSafePath(target: string): string {
  const resolved = path.resolve(target);
  if (!resolved.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Unsafe storage path');
  }
  return resolved;
}

export class LeaderboardStore {
  private entries = new Map<string, LeaderboardEntry>();

  constructor() {
    this.load();
  }

  private load(): void {
    try {
      const safePath = ensureSafePath(STORE_PATH);
      if (!fs.existsSync(safePath)) return;
      const raw = fs.readFileSync(safePath, 'utf-8');
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return;
      for (const item of parsed) {
        if (item && typeof item.profileId === 'string' && typeof item.username === 'string') {
          this.entries.set(item.profileId, {
            profileId: item.profileId,
            username: item.username,
            avatarId: typeof item.avatarId === 'string' ? item.avatarId : 'violet-eye',
            points: Number(item.points) || 0,
            wins: Number(item.wins) || 0,
            losses: Number(item.losses) || 0,
            gamesPlayed: Number(item.gamesPlayed) || 0,
            correctVotes: Number(item.correctVotes) || 0,
            imposterSurvivals: Number(item.imposterSurvivals) || 0,
            imposterSteals: Number(item.imposterSteals) || 0,
            updatedAt: Number(item.updatedAt) || Date.now(),
          });
        }
      }
    } catch {
      // Corrupt or unreadable file starts fresh cleanly
      this.entries.clear();
    }
  }

  private persist(): void {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      const safePath = ensureSafePath(STORE_PATH);
      const tmpPath = ensureSafePath(path.join(DATA_DIR, `leaderboard.${process.pid}.tmp`));
      const data = JSON.stringify(this.getTop(200), null, 2);
      fs.writeFileSync(tmpPath, data, 'utf-8');
      fs.renameSync(tmpPath, safePath);
    } catch {
      // Keep running in memory if disk is read-only
    }
  }

  recordMatchPlayer(update: {
    profileId: string;
    username: string;
    avatarId: string;
    pointsEarned: number;
    won: boolean;
    correctVote: boolean;
    imposterSurvived: boolean;
    imposterStole: boolean;
  }): void {
    const existing = this.entries.get(update.profileId);
    const next: LeaderboardEntry = existing
      ? {
          ...existing,
          username: update.username,
          avatarId: update.avatarId,
          points: existing.points + update.pointsEarned,
          wins: existing.wins + (update.won ? 1 : 0),
          losses: existing.losses + (update.won ? 0 : 1),
          gamesPlayed: existing.gamesPlayed + 1,
          correctVotes: existing.correctVotes + (update.correctVote ? 1 : 0),
          imposterSurvivals: existing.imposterSurvivals + (update.imposterSurvived ? 1 : 0),
          imposterSteals: existing.imposterSteals + (update.imposterStole ? 1 : 0),
          updatedAt: Date.now(),
        }
      : {
          profileId: update.profileId,
          username: update.username,
          avatarId: update.avatarId,
          points: update.pointsEarned,
          wins: update.won ? 1 : 0,
          losses: update.won ? 0 : 1,
          gamesPlayed: 1,
          correctVotes: update.correctVote ? 1 : 0,
          imposterSurvivals: update.imposterSurvived ? 1 : 0,
          imposterSteals: update.imposterStole ? 1 : 0,
          updatedAt: Date.now(),
        };

    this.entries.set(update.profileId, next);
    this.persist();
  }

  getTop(limit = 50): LeaderboardEntry[] {
    return Array.from(this.entries.values())
      .sort((a, b) => {
        if (b.points !== a.points) return b.points - a.points;
        if (b.wins !== a.wins) return b.wins - a.wins;
        return a.losses - b.losses;
      })
      .slice(0, limit);
  }
}
