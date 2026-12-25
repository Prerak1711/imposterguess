import { useEffect, useRef, useState } from 'react';
import { AlertCircle, RefreshCw, X } from 'lucide-react';
import { useGameSocket } from './hooks/useGameSocket';
import { getWordBankStats } from './game/words';
import { sound } from './utils/sound';
import { LandingScreen } from './components/LandingScreen';
import { RoomSetupScreen } from './components/RoomSetupScreen';
import { LobbyScreen } from './components/LobbyScreen';
import { GameHeader } from './components/GameHeader';
import { WordRevealScreen } from './components/WordRevealScreen';
import { CluePhaseScreen } from './components/CluePhaseScreen';
import { DiscussionPhaseScreen } from './components/DiscussionPhaseScreen';
import { VotingPhaseScreen } from './components/VotingPhaseScreen';
import { FinalGuessScreen } from './components/FinalGuessScreen';
import { ResultsScreen } from './components/ResultsScreen';
import { LeaderboardScreen } from './components/LeaderboardScreen';
import { EmblemCollectionScreen } from './components/EmblemCollectionScreen';
import { readSavedAvatarId, saveAvatarId } from './game/avatars';

type OverlayRoute = 'none' | 'setup' | 'leaderboard' | 'emblems';

const WORD_COUNT = getWordBankStats().total;

export default function App() {
  const game = useGameSocket();

  const [muted, setMuted] = useState(() => sound.isMuted());
  const [selectedAvatarId, setSelectedAvatarId] = useState<string>(() => readSavedAvatarId());
  const [emblemReturn, setEmblemReturn] = useState<OverlayRoute>('none');
  const [overlay, setOverlay] = useState<OverlayRoute>(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('room')) return 'setup';
    if (params.get('autostart') === '1') return 'setup';
    return 'none';
  });
  const [setupMode, setSetupMode] = useState<'create' | 'join'>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('room') ? 'join' : 'create';
  });
  const [inviteCode] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return (params.get('room') ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
  });

  const prevPhaseRef = useRef<string | null>(null);

  // Mirror state for automated checks & accessibility clarity
  useEffect(() => {
    const activePhase = game.room?.phase;
    if (!activePhase) {
      document.body.dataset.state = overlay === 'none' ? 'title' : overlay;
    } else {
      document.body.dataset.state = activePhase === 'results' ? 'gameover' : 'playing';
      document.body.dataset.phase = activePhase;
    }
  }, [game.room?.phase, overlay]);

  // Subtle sound cues on phase transitions
  useEffect(() => {
    const phase = game.room?.phase ?? null;
    if (phase && phase !== prevPhaseRef.current) {
      if (phase !== 'lobby' && phase !== 'results') {
        setOverlay((curr) => (curr === 'emblems' ? 'none' : curr));
      }
      if (phase === 'results' && game.room?.results) {
        if (game.room.results.winningTeam === 'crew') {
          sound.revealCrewWin();
        } else {
          sound.revealImposterWin();
        }
      } else if (prevPhaseRef.current !== null) {
        sound.phaseShift();
      }
    }
    prevPhaseRef.current = phase;
  }, [game.room?.phase, game.room?.results]);

  // Global [M] mute shortcut when not typing in an input
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) {
        return;
      }
      if (e.key === 'm' || e.key === 'M') {
        setMuted(sound.toggleMute());
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Load leaderboard whenever opened
  useEffect(() => {
    if (overlay === 'leaderboard') {
      game.requestLeaderboard();
    }
  }, [overlay, game.requestLeaderboard]);

  const handleToggleMute = () => {
    setMuted(sound.toggleMute());
  };

  const handleOpenPlay = (mode: 'create' | 'join' = 'create') => {
    sound.click();
    game.clearError();
    setSetupMode(mode);
    setOverlay('setup');
  };

  const handleOpenLeaderboard = () => {
    sound.click();
    game.requestLeaderboard();
    setOverlay('leaderboard');
  };

  const handleOpenEmblems = (returnTo: OverlayRoute) => {
    sound.click();
    setEmblemReturn(returnTo);
    setOverlay('emblems');
  };

  const handleSelectAvatar = (avatarId: string) => {
    setSelectedAvatarId(avatarId);
    saveAvatarId(avatarId);
    if (game.room && (game.room.phase === 'lobby' || game.room.phase === 'results')) {
      game.updateAvatar(avatarId);
    }
  };

  // Emblem Collection overlay (accessible from Landing, Room Setup, and Lobby)
  if (overlay === 'emblems') {
    const myPlayer = game.room && game.privateState
      ? game.room.players.find((p) => p.id === game.privateState?.playerId)
      : undefined;
    return (
      <EmblemCollectionScreen
        equippedAvatarId={myPlayer?.avatarId ?? selectedAvatarId}
        username={myPlayer?.username}
        inLobby={Boolean(game.room)}
        onSelectAvatar={handleSelectAvatar}
        onBack={() => setOverlay(emblemReturn)}
      />
    );
  }

  // Leaderboard overlay can be viewed anytime (even from results)
  if (overlay === 'leaderboard') {
    return (
      <LeaderboardScreen
        entries={game.leaderboard}
        onBack={() => setOverlay(game.room ? 'none' : 'none')}
        onRefresh={game.requestLeaderboard}
      />
    );
  }

  // Active multiplayer room view
  if (game.room && game.privateState) {
    const room = game.room;
    const myId = game.privateState.playerId;

    const totalDurationSec =
      room.phase === 'reveal'
        ? 28
        : room.phase === 'clue'
          ? room.settings.clueDurationSec
          : room.phase === 'discussion'
            ? room.settings.discussionDurationSec
            : room.phase === 'voting' || room.phase === 'revote'
              ? room.settings.votingDurationSec
              : room.phase === 'imposter_guess'
                ? 22
                : 0;

    return (
      <div className="min-h-screen bg-[#090B14] text-[#F1F5FF] flex flex-col">
        <GameHeader
          roomCode={room.code}
          phase={room.phase}
          phaseEndsAt={room.phaseEndsAt}
          totalDurationSec={totalDurationSec}
          clockOffsetMs={game.clockOffsetMs}
          muted={muted}
          onToggleMute={handleToggleMute}
          onLeave={() => {
            sound.click();
            game.leaveRoom();
            setOverlay('none');
          }}
        />

        {(game.status === 'reconnecting' || game.status === 'disconnected') && game.connectionError && (
          <div className="max-w-6xl w-full mx-auto px-4 sm:px-6 pt-4">
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl bg-amber-950/45 border border-amber-500/35 text-sm text-amber-100"
            >
              <span className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-amber-400" aria-hidden="true" />
                <span>{game.connectionError}</span>
              </span>
              <button
                type="button"
                onClick={game.retryConnect}
                className="h-8 px-3 rounded-lg border border-amber-400/45 bg-amber-500/15 hover:bg-amber-500/25 text-xs font-semibold text-amber-100 inline-flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Retry</span>
              </button>
            </div>
          </div>
        )}

        {game.error && room.phase !== 'clue' && (
          <div className="max-w-6xl w-full mx-auto px-4 sm:px-6 pt-4">
            <div
              role="alert"
              className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-rose-950/45 border border-rose-500/35 text-sm text-rose-200"
            >
              <span className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" aria-hidden="true" />
                <span>{game.error}</span>
              </span>
              <button
                type="button"
                onClick={game.clearError}
                aria-label="Dismiss error"
                className="text-rose-300 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        <div className="flex-1">
          {room.phase === 'lobby' && (
            <LobbyScreen
              room={room}
              myPlayerId={myId}
              onToggleReady={() => {
                sound.click();
                game.toggleReady();
              }}
              onOpenEmblems={() => handleOpenEmblems('none')}
              onUpdateSettings={game.updateSettings}
              onStartGame={() => {
                sound.phaseShift();
                game.startGame();
              }}
              onKickPlayer={game.kickPlayer}
            />
          )}

          {room.phase === 'reveal' && (
            <WordRevealScreen
              room={room}
              myPlayerId={myId}
              myWord={game.privateState.myWord}
              onAckWord={game.ackWord}
              onForceAdvance={game.forceAdvance}
            />
          )}

          {room.phase === 'clue' && (
            <CluePhaseScreen
              room={room}
              myPlayerId={myId}
              myWord={game.privateState.myWord}
              error={game.error}
              onClearError={game.clearError}
              onSubmitClue={game.submitClue}
              onForceAdvance={game.forceAdvance}
            />
          )}

          {room.phase === 'discussion' && (
            <DiscussionPhaseScreen
              room={room}
              myPlayerId={myId}
              myWord={game.privateState.myWord}
              onSendChat={game.sendChat}
              onAskQuestion={game.askQuestion}
              onToggleReadyToVote={game.toggleReadyToVote}
              onForceAdvance={game.forceAdvance}
            />
          )}

          {(room.phase === 'voting' || room.phase === 'revote') && (
            <VotingPhaseScreen
              room={room}
              myPlayerId={myId}
              myVote={game.privateState.myVote}
              onVote={game.submitVote}
              onForceAdvance={game.forceAdvance}
            />
          )}

          {room.phase === 'imposter_guess' && (
            <FinalGuessScreen
              room={room}
              canGuessMainWord={game.privateState.canGuessMainWord}
              myWord={game.privateState.myWord}
              clockOffsetMs={game.clockOffsetMs}
              onSubmitGuess={game.submitImposterGuess}
            />
          )}

          {room.phase === 'results' && (
            <ResultsScreen
              room={room}
              myPlayerId={myId}
              onRematch={() => {
                sound.phaseShift();
                game.rematch();
              }}
              onReturnToLobby={game.returnToLobby}
              onOpenLeaderboard={handleOpenLeaderboard}
            />
          )}
        </div>
      </div>
    );
  }

  // Create / Join room screen
  if (overlay === 'setup') {
    return (
      <RoomSetupScreen
        initialMode={setupMode}
        initialRoomCode={inviteCode}
        selectedAvatarId={selectedAvatarId}
        onSelectAvatar={handleSelectAvatar}
        onOpenEmblems={() => handleOpenEmblems('setup')}
        joining={game.joining}
        error={game.error}
        connectionStatus={game.status}
        connectionError={game.connectionError}
        onRetryConnect={game.retryConnect}
        onClearError={game.clearError}
        onBack={() => {
          game.clearError();
          setOverlay('none');
        }}
        onCreateRoom={(username, avatarId, settings) => {
          game.createRoom(username, avatarId, settings);
        }}
        onJoinRoom={(code, username, avatarId) => {
          game.joinRoom(code, username, avatarId);
        }}
      />
    );
  }

  // Landing screen
  return (
    <LandingScreen
      wordCount={WORD_COUNT}
      equippedAvatarId={selectedAvatarId}
      muted={muted}
      onToggleMute={handleToggleMute}
      onPlay={handleOpenPlay}
      onOpenLeaderboard={handleOpenLeaderboard}
      onOpenEmblems={() => handleOpenEmblems('none')}
    />
  );
}
