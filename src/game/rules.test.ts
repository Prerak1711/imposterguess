import test from 'node:test';
import assert from 'node:assert/strict';
import {
  WORD_PAIRS,
  getWordBankStats,
  filterWordPairs,
} from './words';
import {
  clampSettings,
  computeMatchResults,
  distributeWords,
  generateRoomCode,
  isGuessMatch,
  sanitizeUsername,
  tallyVotes,
  validateClue,
} from './rules';
import { ALL_CATEGORIES, ALL_DIFFICULTIES, DEFAULT_SETTINGS } from './types';
import {
  AVATAR_OPTIONS,
  DEFAULT_AVATAR_ID,
  EMBLEM_CATEGORIES,
  getAvatarById,
  getUnlockedAvatars,
  isAvatarSelectable,
} from './avatars';
import {
  MAX_RECONNECT_DELAY_MS,
  buildApiUrl,
  computeReconnectDelayMs,
  resolveBackendEndpoints,
} from '../utils/serverConfig';

test('word bank has at least 500 unique pairs across all 11 categories and 4 difficulties', () => {
  const stats = getWordBankStats();
  assert.ok(stats.total >= 500, `Expected >= 500 word pairs, got ${stats.total}`);

  for (const cat of ALL_CATEGORIES) {
    assert.ok((stats.byCategory[cat] ?? 0) >= 40, `Category ${cat} should have >= 40 pairs`);
  }
  for (const diff of ALL_DIFFICULTIES) {
    assert.ok((stats.byDifficulty[diff] ?? 0) >= 50, `Difficulty ${diff} should have >= 50 pairs`);
  }

  const seenPairs = new Set<string>();
  for (const pair of WORD_PAIRS) {
    assert.ok(pair.wordA.trim().length > 0);
    assert.ok(pair.wordB.trim().length > 0);
    assert.notEqual(pair.wordA.toLowerCase(), pair.wordB.toLowerCase());
    const key = [pair.wordA.toLowerCase(), pair.wordB.toLowerCase()].sort().join('::');
    assert.ok(!seenPairs.has(key), `Duplicate word pair detected: ${key}`);
    seenPairs.add(key);
  }
});

test('filterWordPairs respects category, difficulty, and exclusion set', () => {
  const pool = filterWordPairs('Nature', 'Easy');
  assert.ok(pool.length > 0);
  for (const pair of pool) {
    assert.equal(pair.category, 'Nature');
    assert.equal(pair.difficulty, 'Easy');
  }

  const first = pool[0];
  const excluded = filterWordPairs('Nature', 'Easy', new Set([first.id]));
  assert.ok(!excluded.some((p) => p.id === first.id) || pool.length === 1);
});

test('distributeWords assigns identical main word to normal players and a different word to exactly one imposter', () => {
  const players = ['p1', 'p2', 'p3', 'p4'];
  let callCount = 0;
  const deterministicRand = (max: number) => {
    const seq = [2, 0]; // imposter index 2 (p3), flip 0
    return seq[callCount++] % max;
  };

  const result = distributeWords(players, 'Ocean', 'River', deterministicRand);
  assert.equal(result.imposterId, 'p3');
  assert.equal(result.mainWord, 'Ocean');
  assert.equal(result.imposterWord, 'River');
  assert.equal(result.assignments.p1, 'Ocean');
  assert.equal(result.assignments.p2, 'Ocean');
  assert.equal(result.assignments.p3, 'River');
  assert.equal(result.assignments.p4, 'Ocean');

  // Every player gets a non-empty word
  for (const pid of players) {
    assert.ok(result.assignments[pid] && result.assignments[pid].length > 0);
  }
});

test('validateClue blocks secret word leaks, plurals, and close stems while allowing clever clues', () => {
  assert.equal(validateClue('ocean', 'Ocean').ok, false);
  assert.equal(validateClue('big oceans', 'Ocean').ok, false);
  assert.equal(validateClue('salty oceanic water', 'Ocean').ok, false);
  assert.equal(validateClue('railway', 'Railway Station').ok, false);
  assert.equal(validateClue('   ', 'Ocean').ok, false);
  assert.equal(validateClue('one two three four five six', 'Ocean').ok, false);

  const valid = validateClue('Deep blue horizon', 'Ocean');
  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.value, 'Deep blue horizon');
  }

  const valid2 = validateClue('Currents and tides', 'River');
  assert.equal(valid2.ok, true);
});

test('isGuessMatch handles case, punctuation, spacing, and plurals', () => {
  assert.equal(isGuessMatch('ocean', 'Ocean'), true);
  assert.equal(isGuessMatch('  railway  station! ', 'Railway Station'), true);
  assert.equal(isGuessMatch('oceans', 'Ocean'), true);
  assert.equal(isGuessMatch('mountain', 'Volcano'), false);
});

test('tallyVotes resolves majority, tie, and ignores self votes', () => {
  const players = [
    { id: 'a', username: 'Alice' },
    { id: 'b', username: 'Bob' },
    { id: 'c', username: 'Cara' },
    { id: 'd', username: 'Dan' },
  ];

  // Majority for c
  const resMajority = tallyVotes(players, {
    a: 'c',
    b: 'c',
    c: 'c', // self vote ignored
    d: 'a',
  });
  assert.equal(resMajority.isTie, false);
  assert.equal(resMajority.eliminatedId, 'c');
  assert.equal(resMajority.tallies[0].votes, 2);

  // Tie between b and c
  const resTie = tallyVotes(players, {
    a: 'b',
    b: 'c',
    c: 'b',
    d: 'c',
  });
  assert.equal(resTie.isTie, true);
  assert.equal(resTie.eliminatedId, null);
  assert.deepEqual(resTie.topCandidateIds.sort(), ['b', 'c']);
});

test('computeMatchResults awards accurate scores for crew win, imposter survival, and final-guess steal', () => {
  const players = [
    { id: 'p1', username: 'Maya' },
    { id: 'p2', username: 'Liam' },
    { id: 'p3', username: 'Zoe' },
  ];
  const votes = { p1: 'p3', p2: 'p1', p3: 'p2' };
  const tally = tallyVotes(players, votes);

  // Crew catches imposter, imposter misses guess
  const crewWin = computeMatchResults({
    players,
    imposterId: 'p3',
    mainWord: 'Diamond',
    imposterWord: 'Crystal',
    category: 'Nature',
    difficulty: 'Easy',
    votes: { p1: 'p3', p2: 'p3', p3: 'p1' },
    tallies: tallyVotes(players, { p1: 'p3', p2: 'p3', p3: 'p1' }).tallies,
    caughtImposter: true,
    wasTie: false,
    imposterGuess: 'Ruby',
    imposterGuessCorrect: false,
  });
  assert.equal(crewWin.winningTeam, 'crew');
  assert.equal(crewWin.outcome, 'imposter_caught');
  assert.equal(crewWin.roundScores.find((r) => r.playerId === 'p1')?.pointsEarned, 2);
  assert.equal(crewWin.roundScores.find((r) => r.playerId === 'p3')?.pointsEarned, 0);

  // Imposter caught, steals win with correct guess (+2 bonus)
  const stealWin = computeMatchResults({
    players,
    imposterId: 'p3',
    mainWord: 'Diamond',
    imposterWord: 'Crystal',
    category: 'Nature',
    difficulty: 'Easy',
    votes: { p1: 'p3', p2: 'p3', p3: 'p1' },
    tallies: tallyVotes(players, { p1: 'p3', p2: 'p3', p3: 'p1' }).tallies,
    caughtImposter: true,
    wasTie: false,
    imposterGuess: 'diamond',
    imposterGuessCorrect: true,
  });
  assert.equal(stealWin.winningTeam, 'imposter');
  assert.equal(stealWin.outcome, 'imposter_stole_win');
  assert.equal(stealWin.roundScores.find((r) => r.playerId === 'p3')?.pointsEarned, 2);

  // Imposter survives without being caught (+3)
  const surviveWin = computeMatchResults({
    players,
    imposterId: 'p3',
    mainWord: 'Diamond',
    imposterWord: 'Crystal',
    category: 'Nature',
    difficulty: 'Easy',
    votes,
    tallies: tally.tallies,
    caughtImposter: false,
    wasTie: true,
    imposterGuess: null,
    imposterGuessCorrect: false,
  });
  assert.equal(surviveWin.winningTeam, 'imposter');
  assert.equal(surviveWin.outcome, 'tie_survived');
  assert.equal(surviveWin.roundScores.find((r) => r.playerId === 'p3')?.pointsEarned, 3);
});

test('sanitizeUsername, generateRoomCode, and clampSettings enforce safe bounds', () => {
  assert.equal(sanitizeUsername('A').ok, false);
  assert.equal(sanitizeUsername('  Aria   Vance  ').ok, true);
  assert.equal(generateRoomCode(() => 0), 'AAAAA');

  const clamped = clampSettings(DEFAULT_SETTINGS, {
    clueDurationSec: 999,
    discussionDurationSec: 5,
    votingDurationSec: 12,
    clueRounds: 9,
  });
  assert.equal(clamped.clueDurationSec, 90);
  assert.equal(clamped.discussionDurationSec, 30);
  assert.equal(clamped.votingDurationSec, 20);
  assert.equal(clamped.clueRounds, 2);
});

test('emblem collection has >= 30 selectable badges across all 7 categories plus Rare/Legendary rewards', () => {
  const unlocked = getUnlockedAvatars();
  assert.ok(unlocked.length >= 30, `Expected >= 30 selectable emblems, got ${unlocked.length}`);
  assert.ok(AVATAR_OPTIONS.length >= 38, `Expected >= 38 total emblems, got ${AVATAR_OPTIONS.length}`);

  const ids = new Set(AVATAR_OPTIONS.map((a) => a.id));
  assert.equal(ids.size, AVATAR_OPTIONS.length, 'Emblem IDs must be unique');

  for (const cat of EMBLEM_CATEGORIES) {
    assert.ok(
      AVATAR_OPTIONS.some((a) => a.category === cat),
      `Missing emblems for category ${cat}`,
    );
  }

  const locked = AVATAR_OPTIONS.filter((a) => a.locked);
  assert.ok(locked.some((a) => a.rarity === 'Rare'), 'Expected unlockable Rare reward emblem');
  assert.ok(locked.some((a) => a.rarity === 'Legendary'), 'Expected unlockable Legendary reward emblem');
  for (const reward of locked) {
    assert.ok(reward.unlockRequirement && reward.unlockRequirement.length > 5);
    assert.equal(isAvatarSelectable(reward.id), false);
  }

  assert.equal(isAvatarSelectable(DEFAULT_AVATAR_ID), true);
  assert.equal(getAvatarById('nonexistent-id').id, DEFAULT_AVATAR_ID);
});

test('resolveBackendEndpoints handles VITE_WS_URL, VITE_API_URL, Vercel fallback, malformed env, and local dev', () => {
  // Explicit Render WebSocket URL (with trailing slash) derives matching API origin
  const render = resolveBackendEndpoints(
    { VITE_WS_URL: 'wss://imposterguess.onrender.com/' },
    { protocol: 'https:', host: 'imposterguess.vercel.app', hostname: 'imposterguess.vercel.app' },
  );
  assert.equal(render.wsUrl, 'wss://imposterguess.onrender.com/ws');
  assert.equal(render.apiBaseUrl, 'https://imposterguess.onrender.com');
  assert.equal(render.isExternal, true);
  assert.equal(render.usedProductionFallback, false);
  assert.equal(render.configError, null);
  assert.equal(
    buildApiUrl('/api/room/ABCDE/preview', render.apiBaseUrl),
    'https://imposterguess.onrender.com/api/room/ABCDE/preview',
  );

  // Explicit VITE_WS_URL and VITE_API_URL are respected independently
  const separate = resolveBackendEndpoints(
    {
      VITE_WS_URL: 'wss://ws.example.com/ws',
      VITE_API_URL: 'https://api.example.com/',
    },
    { protocol: 'https:', host: 'imposterguess.vercel.app', hostname: 'imposterguess.vercel.app' },
  );
  assert.equal(separate.wsUrl, 'wss://ws.example.com/ws');
  assert.equal(separate.apiBaseUrl, 'https://api.example.com');
  assert.equal(separate.usedProductionFallback, false);
  assert.equal(separate.configError, null);

  // Upgrades insecure ws:// on https:// pages to prevent mixed-content failures
  const upgraded = resolveBackendEndpoints(
    { VITE_WS_URL: 'ws://imposterguess.onrender.com/ws' },
    { protocol: 'https:', host: 'imposterguess.vercel.app', hostname: 'imposterguess.vercel.app' },
  );
  assert.equal(upgraded.wsUrl, 'wss://imposterguess.onrender.com/ws');
  assert.equal(upgraded.apiBaseUrl, 'https://imposterguess.onrender.com');

  // Derives ws URL from VITE_API_URL fallback
  const fromApi = resolveBackendEndpoints(
    { VITE_API_URL: 'https://imposterguess.onrender.com' },
    { protocol: 'https:', host: 'imposterguess.vercel.app', hostname: 'imposterguess.vercel.app' },
  );
  assert.equal(fromApi.wsUrl, 'wss://imposterguess.onrender.com/ws');
  assert.equal(fromApi.apiBaseUrl, 'https://imposterguess.onrender.com');

  // Vercel without env vars safely falls back to the standalone Render backend (never vercel.app/ws)
  const vercelFallback = resolveBackendEndpoints(
    {},
    { protocol: 'https:', host: 'imposterguess.vercel.app', hostname: 'imposterguess.vercel.app' },
  );
  assert.equal(vercelFallback.wsUrl, 'wss://imposterguess.onrender.com/ws');
  assert.equal(vercelFallback.apiBaseUrl, 'https://imposterguess.onrender.com');
  assert.equal(vercelFallback.isExternal, true);
  assert.equal(vercelFallback.usedProductionFallback, true);
  assert.equal(vercelFallback.configError, null);

  // Malformed VITE_WS_URL fails fast with clear error instead of falling back to Vercel
  const badWs = resolveBackendEndpoints(
    { VITE_WS_URL: 'http://[::1' },
    { protocol: 'https:', host: 'imposterguess.vercel.app', hostname: 'imposterguess.vercel.app' },
  );
  assert.equal(badWs.wsUrl, null);
  assert.ok(badWs.configError?.includes('VITE_WS_URL'));

  // Malformed VITE_API_URL fails fast with clear error
  const badApi = resolveBackendEndpoints(
    { VITE_API_URL: 'https://[::1' },
    { protocol: 'https:', host: 'imposterguess.vercel.app', hostname: 'imposterguess.vercel.app' },
  );
  assert.equal(badApi.wsUrl, null);
  assert.ok(badApi.configError?.includes('VITE_API_URL'));

  // Local dev uses same-origin ws://
  const local = resolveBackendEndpoints(
    {},
    { protocol: 'http:', host: 'localhost:3000', hostname: 'localhost' },
  );
  assert.equal(local.wsUrl, 'ws://localhost:3000/ws');
  assert.equal(local.apiBaseUrl, '');
  assert.equal(local.isExternal, false);
  assert.equal(local.usedProductionFallback, false);
  assert.equal(local.configError, null);
});

test('computeReconnectDelayMs uses exponential backoff capped at MAX_RECONNECT_DELAY_MS', () => {
  const d1 = computeReconnectDelayMs(1, 0.5);
  const d2 = computeReconnectDelayMs(2, 0.5);
  const d3 = computeReconnectDelayMs(3, 0.5);
  const d8 = computeReconnectDelayMs(8, 1);

  assert.ok(d1 >= 800 && d1 <= 1300, `Expected d1 ~1s, got ${d1}`);
  assert.ok(d2 > d1, `Expected exponential growth: d2=${d2} > d1=${d1}`);
  assert.ok(d3 > d2, `Expected exponential growth: d3=${d3} > d2=${d2}`);
  assert.ok(d8 <= MAX_RECONNECT_DELAY_MS, `Expected capped delay <= ${MAX_RECONNECT_DELAY_MS}, got ${d8}`);
});
