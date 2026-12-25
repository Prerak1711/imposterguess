export type WordCategory =
  | 'Food'
  | 'Animals'
  | 'Places'
  | 'Movies'
  | 'Technology'
  | 'Objects'
  | 'Sports'
  | 'Professions'
  | 'Nature'
  | 'Difficult Vocabulary'
  | 'Abstract Concepts';

export type Difficulty = 'Easy' | 'Medium' | 'Hard' | 'Extreme';

export type GamePhase =
  | 'lobby'
  | 'reveal'
  | 'clue'
  | 'discussion'
  | 'voting'
  | 'revote'
  | 'imposter_guess'
  | 'results';

export type TieBreakerMode = 'revote' | 'imposter_survives';

export type WinningTeam = 'crew' | 'imposter';

export interface WordPair {
  id: string;
  wordA: string;
  wordB: string;
  category: WordCategory;
  difficulty: Difficulty;
}

export interface RoomSettings {
  category: WordCategory | 'All';
  difficulty: Difficulty | 'All';
  clueDurationSec: number; // 20 - 90
  discussionDurationSec: number; // 30 - 180
  votingDurationSec: number; // 20 - 90
  clueRounds: number; // 1 - 2 rounds of clues before voting
  tieBreaker: TieBreakerMode;
  allowFinalGuess: boolean;
}

export interface PublicPlayer {
  id: string;
  profileId: string;
  username: string;
  avatarId: string;
  isHost: boolean;
  ready: boolean;
  connected: boolean;
  score: number;
  wins: number;
  losses: number;
  seenWord: boolean;
  readyToVote: boolean;
  hasVoted: boolean;
  joinedAt: number;
}

export interface ClueEntry {
  id: string;
  playerId: string;
  username: string;
  round: number;
  text: string;
  submittedAt: number;
  skipped?: boolean;
}

export interface ChatMessage {
  id: string;
  playerId: string | 'system';
  username: string;
  avatarId?: string;
  text: string;
  kind: 'chat' | 'system' | 'question';
  targetPlayerId?: string;
  createdAt: number;
}

export interface ActivityEvent {
  id: string;
  text: string;
  createdAt: number;
}

export interface VoteTallyItem {
  targetId: string;
  username: string;
  votes: number;
  voters: string[]; // voter IDs — only populated in RESULTS phase
}

export interface RoundScoreBreakdown {
  playerId: string;
  username: string;
  pointsEarned: number;
  reason: string;
}

export interface ResultsPayload {
  winningTeam: WinningTeam;
  outcome:
    | 'imposter_caught'
    | 'imposter_survived'
    | 'imposter_stole_win'
    | 'tie_survived';
  imposterId: string;
  imposterUsername: string;
  mainWord: string;
  imposterWord: string;
  category: WordCategory;
  difficulty: Difficulty;
  caughtImposter: boolean;
  imposterGuess: string | null;
  imposterGuessCorrect: boolean;
  voteCounts: VoteTallyItem[];
  voteMap: Record<string, string>; // voterId -> targetId
  roundScores: RoundScoreBreakdown[];
}

/**
 * Public room state broadcast to every player in the room.
 * NEVER contains secret words, imposterId, or hidden votes prior to results.
 */
export interface PublicRoomState {
  code: string;
  phase: GamePhase;
  settings: RoomSettings;
  hostId: string;
  players: PublicPlayer[];
  roundNumber: number; // Current clue round (1..settings.clueRounds)
  totalClueRounds: number;
  matchNumber: number;
  turnOrder: string[];
  currentTurnPlayerId: string | null;
  clues: ClueEntry[];
  chat: ChatMessage[];
  activity: ActivityEvent[];
  phaseEndsAt: number | null;
  serverTime: number;
  categoryLabel: WordCategory | null;
  difficultyLabel: Difficulty | null;
  votedPlayerIds: string[];
  revoteCandidateIds: string[];
  caughtImposterId: string | null; // ONLY populated in imposter_guess phase after majority catch
  caughtImposterUsername: string | null;
  results: ResultsPayload | null;
}

/**
 * Private per-player state sent strictly over that player's authenticated connection.
 * NEVER exposes isImposter or the other players' words before results.
 */
export interface PrivatePlayerState {
  playerId: string;
  profileId: string;
  myWord: string | null;
  myVote: string | null;
  canGuessMainWord: boolean;
}

export interface LeaderboardEntry {
  profileId: string;
  username: string;
  avatarId: string;
  points: number;
  wins: number;
  losses: number;
  gamesPlayed: number;
  correctVotes: number;
  imposterSurvivals: number;
  imposterSteals: number;
  updatedAt: number;
}

export interface ServerToClientMessage {
  type: 'state' | 'private' | 'error' | 'joined' | 'left' | 'leaderboard' | 'pong';
  room?: PublicRoomState;
  privateState?: PrivatePlayerState;
  sessionToken?: string;
  playerId?: string;
  profileId?: string;
  error?: string;
  code?: string;
  entries?: LeaderboardEntry[];
  timestamp?: number;
}

export interface ClientToServerMessage {
  type:
    | 'create_room'
    | 'join_room'
    | 'reconnect_room'
    | 'leave_room'
    | 'toggle_ready'
    | 'update_avatar'
    | 'update_settings'
    | 'start_game'
    | 'ack_word'
    | 'submit_clue'
    | 'send_chat'
    | 'ask_question'
    | 'toggle_ready_to_vote'
    | 'force_advance'
    | 'submit_vote'
    | 'submit_imposter_guess'
    | 'rematch'
    | 'return_to_lobby'
    | 'get_leaderboard'
    | 'kick_player'
    | 'ping';
  roomCode?: string;
  username?: string;
  avatarId?: string;
  profileId?: string;
  sessionToken?: string;
  ready?: boolean;
  settings?: Partial<RoomSettings>;
  text?: string;
  targetPlayerId?: string;
  readyToVote?: boolean;
  guess?: string;
}

export const DEFAULT_SETTINGS: RoomSettings = {
  category: 'All',
  difficulty: 'All',
  clueDurationSec: 45,
  discussionDurationSec: 75,
  votingDurationSec: 45,
  clueRounds: 1,
  tieBreaker: 'revote',
  allowFinalGuess: true,
};

export const ALL_CATEGORIES: WordCategory[] = [
  'Food',
  'Animals',
  'Places',
  'Movies',
  'Technology',
  'Objects',
  'Sports',
  'Professions',
  'Nature',
  'Difficult Vocabulary',
  'Abstract Concepts',
];

export const ALL_DIFFICULTIES: Difficulty[] = ['Easy', 'Medium', 'Hard', 'Extreme'];

export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 12;
