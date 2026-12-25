import type {
  Difficulty,
  ResultsPayload,
  RoomSettings,
  RoundScoreBreakdown,
  VoteTallyItem,
  WordCategory,
} from './types';
import { ALL_CATEGORIES, ALL_DIFFICULTIES, DEFAULT_SETTINGS } from './types';

export const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const ROOM_CODE_LENGTH = 5;

export function generateRoomCode(randInt: (max: number) => number): string {
  let code = '';
  for (let i = 0; i < ROOM_CODE_LENGTH; i++) {
    code += ROOM_CODE_ALPHABET[randInt(ROOM_CODE_ALPHABET.length)];
  }
  return code;
}

export function sanitizeRoomCode(raw?: string): string {
  if (!raw || typeof raw !== 'string') return '';
  return raw
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, ROOM_CODE_LENGTH);
}

export function sanitizeUsername(raw?: string): { ok: true; value: string } | { ok: false; error: string } {
  if (typeof raw !== 'string') {
    return { ok: false, error: 'Please enter a display name.' };
  }
  const cleaned = raw.trim().replace(/\s+/g, ' ');
  if (cleaned.length < 2) {
    return { ok: false, error: 'Name must be at least 2 characters.' };
  }
  if (cleaned.length > 18) {
    return { ok: false, error: 'Name must be 18 characters or fewer.' };
  }
  // Reject control characters
  if (/[\x00-\x1F\x7F]/.test(cleaned)) {
    return { ok: false, error: 'Name contains invalid characters.' };
  }
  return { ok: true, value: cleaned };
}

export function normalizeWord(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function compactAlpha(input: string): string {
  return normalizeWord(input).replace(/\s+/g, '');
}

/**
 * Simple singularizer to catch trivial plural leaks like "rivers" when secret word is "RIVER".
 */
function basicStem(word: string): string {
  if (word.length <= 3) return word;
  if (word.endsWith('ies') && word.length > 4) return word.slice(0, -3) + 'y';
  if (word.endsWith('es') && word.length > 4) return word.slice(0, -2);
  if (word.endsWith('s') && !word.endsWith('ss')) return word.slice(0, -1);
  return word;
}

export function validateClue(
  rawClue: string | undefined,
  secretWord: string,
): { ok: true; value: string } | { ok: false; error: string } {
  if (typeof rawClue !== 'string') {
    return { ok: false, error: 'Please enter a clue.' };
  }
  const trimmed = rawClue.trim().replace(/\s+/g, ' ');
  if (trimmed.length === 0) {
    return { ok: false, error: 'Clue cannot be empty.' };
  }
  if (trimmed.length > 48) {
    return { ok: false, error: 'Keep your clue concise (max 48 characters).' };
  }
  const words = trimmed.split(' ');
  if (words.length > 5) {
    return { ok: false, error: 'Clues must be 5 words or fewer.' };
  }

  const normClue = normalizeWord(trimmed);
  const compactClue = compactAlpha(trimmed);
  const normSecret = normalizeWord(secretWord);
  const compactSecret = compactAlpha(secretWord);

  if (normClue.length === 0) {
    return { ok: false, error: 'Clue must contain letters or numbers.' };
  }

  // Block exact match or compact match
  if (compactClue === compactSecret || compactClue.includes(compactSecret)) {
    return { ok: false, error: 'You cannot include your secret word in your clue.' };
  }

  // Block token-level stem matches for meaningful words (>= 3 chars)
  const clueTokens = normClue.split(' ').map(basicStem);
  const secretTokens = normSecret.split(' ').filter((t) => t.length >= 3).map(basicStem);

  for (const sTok of secretTokens) {
    if (clueTokens.includes(sTok)) {
      return { ok: false, error: 'Your clue gives away part of your secret word.' };
    }
    for (const cTok of clueTokens) {
      if (sTok.length >= 4 && cTok.length >= 4 && (cTok.startsWith(sTok) || sTok.startsWith(cTok))) {
        return { ok: false, error: 'Your clue is too close to your secret word.' };
      }
    }
  }

  return { ok: true, value: trimmed };
}

export function sanitizeChatMessage(raw?: string): { ok: true; value: string } | { ok: false; error: string } {
  if (typeof raw !== 'string') {
    return { ok: false, error: 'Message cannot be empty.' };
  }
  const trimmed = raw.trim().replace(/\s+/g, ' ');
  if (trimmed.length === 0) {
    return { ok: false, error: 'Message cannot be empty.' };
  }
  if (trimmed.length > 220) {
    return { ok: false, error: 'Message is too long (max 220 characters).' };
  }
  return { ok: true, value: trimmed };
}

export function isGuessMatch(rawGuess: string, mainWord: string): boolean {
  const gNorm = normalizeWord(rawGuess);
  const mNorm = normalizeWord(mainWord);
  if (!gNorm || !mNorm) return false;
  if (gNorm === mNorm) return true;
  if (compactAlpha(gNorm) === compactAlpha(mNorm)) return true;

  const gTokens = gNorm.split(' ').map(basicStem).join(' ');
  const mTokens = mNorm.split(' ').map(basicStem).join(' ');
  return gTokens === mTokens;
}

export function clampSettings(
  current: RoomSettings,
  patch: Partial<RoomSettings>,
): RoomSettings {
  const next: RoomSettings = { ...current };

  if (patch.category === 'All' || (patch.category && ALL_CATEGORIES.includes(patch.category))) {
    next.category = patch.category;
  }
  if (patch.difficulty === 'All' || (patch.difficulty && ALL_DIFFICULTIES.includes(patch.difficulty))) {
    next.difficulty = patch.difficulty;
  }
  if (typeof patch.clueDurationSec === 'number' && Number.isFinite(patch.clueDurationSec)) {
    next.clueDurationSec = Math.min(90, Math.max(20, Math.round(patch.clueDurationSec)));
  }
  if (typeof patch.discussionDurationSec === 'number' && Number.isFinite(patch.discussionDurationSec)) {
    next.discussionDurationSec = Math.min(180, Math.max(30, Math.round(patch.discussionDurationSec)));
  }
  if (typeof patch.votingDurationSec === 'number' && Number.isFinite(patch.votingDurationSec)) {
    next.votingDurationSec = Math.min(90, Math.max(20, Math.round(patch.votingDurationSec)));
  }
  if (typeof patch.clueRounds === 'number' && Number.isFinite(patch.clueRounds)) {
    next.clueRounds = Math.min(2, Math.max(1, Math.round(patch.clueRounds)));
  }
  if (patch.tieBreaker === 'revote' || patch.tieBreaker === 'imposter_survives') {
    next.tieBreaker = patch.tieBreaker;
  }
  if (typeof patch.allowFinalGuess === 'boolean') {
    next.allowFinalGuess = patch.allowFinalGuess;
  }

  return next;
}

export function getDefaultSettings(): RoomSettings {
  return { ...DEFAULT_SETTINGS };
}

export interface VoteResolution {
  tallies: VoteTallyItem[];
  topCandidateIds: string[];
  isTie: boolean;
  eliminatedId: string | null;
}

export function tallyVotes(
  players: Array<{ id: string; username: string }>,
  votes: Record<string, string>,
  allowedCandidateIds?: string[],
): VoteResolution {
  const allowedSet = allowedCandidateIds ? new Set(allowedCandidateIds) : null;
  const counts = new Map<string, string[]>();

  for (const player of players) {
    if (!allowedSet || allowedSet.has(player.id)) {
      counts.set(player.id, []);
    }
  }

  for (const [voterId, targetId] of Object.entries(votes)) {
    if (voterId === targetId) continue; // Self-votes never count
    if (!counts.has(targetId)) continue;
    counts.get(targetId)!.push(voterId);
  }

  const tallies: VoteTallyItem[] = [];
  let maxVotes = 0;

  for (const player of players) {
    const voters = counts.get(player.id);
    if (!voters) continue;
    if (voters.length > maxVotes) {
      maxVotes = voters.length;
    }
    tallies.push({
      targetId: player.id,
      username: player.username,
      votes: voters.length,
      voters: [...voters],
    });
  }

  tallies.sort((a, b) => b.votes - a.votes || a.username.localeCompare(b.username));

  if (maxVotes === 0) {
    return {
      tallies,
      topCandidateIds: [],
      isTie: true,
      eliminatedId: null,
    };
  }

  const topCandidateIds = tallies
    .filter((item) => item.votes === maxVotes)
    .map((item) => item.targetId);

  const isTie = topCandidateIds.length > 1;
  return {
    tallies,
    topCandidateIds,
    isTie,
    eliminatedId: isTie ? null : topCandidateIds[0],
  };
}

export interface ComputeResultsInput {
  players: Array<{ id: string; username: string }>;
  imposterId: string;
  mainWord: string;
  imposterWord: string;
  category: WordCategory;
  difficulty: Difficulty;
  votes: Record<string, string>;
  tallies: VoteTallyItem[];
  caughtImposter: boolean;
  wasTie: boolean;
  imposterGuess: string | null;
  imposterGuessCorrect: boolean;
}

export function computeMatchResults(input: ComputeResultsInput): ResultsPayload {
  const {
    players,
    imposterId,
    mainWord,
    imposterWord,
    category,
    difficulty,
    votes,
    tallies,
    caughtImposter,
    wasTie,
    imposterGuess,
    imposterGuessCorrect,
  } = input;

  const imposter = players.find((p) => p.id === imposterId);
  const imposterUsername = imposter?.username ?? 'Unknown';

  let winningTeam: 'crew' | 'imposter';
  let outcome: ResultsPayload['outcome'];

  if (!caughtImposter) {
    winningTeam = 'imposter';
    outcome = wasTie ? 'tie_survived' : 'imposter_survived';
  } else if (imposterGuessCorrect) {
    winningTeam = 'imposter';
    outcome = 'imposter_stole_win';
  } else {
    winningTeam = 'crew';
    outcome = 'imposter_caught';
  }

  const roundScores: RoundScoreBreakdown[] = players.map((player) => {
    if (player.id === imposterId) {
      if (!caughtImposter) {
        return {
          playerId: player.id,
          username: player.username,
          pointsEarned: 3,
          reason: wasTie ? 'Escaped on a tie vote' : 'Avoided detection',
        };
      }
      if (imposterGuessCorrect) {
        return {
          playerId: player.id,
          username: player.username,
          pointsEarned: 2,
          reason: 'Guessed the secret word',
        };
      }
      return {
        playerId: player.id,
        username: player.username,
        pointsEarned: 0,
        reason: 'Caught by the group',
      };
    }

    const votedCorrectly = votes[player.id] === imposterId;
    if (votedCorrectly) {
      return {
        playerId: player.id,
        username: player.username,
        pointsEarned: 2,
        reason: 'Identified the imposter',
      };
    }

    return {
      playerId: player.id,
      username: player.username,
      pointsEarned: 0,
      reason: votes[player.id] ? 'Voted for an innocent player' : 'Did not cast a vote',
    };
  });

  return {
    winningTeam,
    outcome,
    imposterId,
    imposterUsername,
    mainWord,
    imposterWord,
    category,
    difficulty,
    caughtImposter,
    imposterGuess,
    imposterGuessCorrect,
    voteCounts: tallies,
    voteMap: { ...votes },
    roundScores,
  };
}

/**
 * Picks an imposter index and assigns words to every player.
 * Every player receives a real word — never empty, never labeled as imposter.
 */
export function distributeWords(
  playerIds: string[],
  wordA: string,
  wordB: string,
  randInt: (max: number) => number,
): {
  imposterId: string;
  mainWord: string;
  imposterWord: string;
  assignments: Record<string, string>;
} {
  if (playerIds.length < 2) {
    throw new Error('At least 2 players are required to distribute words.');
  }
  const imposterIndex = randInt(playerIds.length);
  const flip = randInt(2) === 1;
  const mainWord = flip ? wordB : wordA;
  const imposterWord = flip ? wordA : wordB;
  const imposterId = playerIds[imposterIndex];

  const assignments: Record<string, string> = {};
  for (const id of playerIds) {
    assignments[id] = id === imposterId ? imposterWord : mainWord;
  }

  return { imposterId, mainWord, imposterWord, assignments };
}

export function shuffleOrder<T>(items: T[], randInt: (max: number) => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = randInt(i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
