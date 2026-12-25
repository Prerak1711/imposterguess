import { Copy, Check, LogOut, Volume2, VolumeX } from 'lucide-react';
import { useState } from 'react';
import type { GamePhase } from '../game/types';
import { TimerBar } from './TimerBar';

interface GameHeaderProps {
  roomCode: string;
  phase: GamePhase;
  phaseEndsAt: number | null;
  totalDurationSec: number;
  clockOffsetMs: number;
  muted: boolean;
  onToggleMute: () => void;
  onLeave: () => void;
}

const PHASE_LABEL: Record<GamePhase, string> = {
  lobby: 'Lobby',
  reveal: 'Secret Word',
  clue: 'Clue Round',
  discussion: 'Discussion',
  voting: 'Voting',
  revote: 'Revote',
  imposter_guess: 'Final Guess',
  results: 'Results',
};

export function GameHeader({
  roomCode,
  phase,
  phaseEndsAt,
  totalDurationSec,
  clockOffsetMs,
  muted,
  onToggleMute,
  onLeave,
}: GameHeaderProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(roomCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // clipboard fallback silently ignored
    }
  };

  return (
    <header className="sticky top-0 z-30 border-b border-[rgba(148,163,255,0.14)] bg-[#090B14]/90 backdrop-blur-md">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <span className="font-display font-bold tracking-tight text-sm sm:text-base text-[#F1F5FF] whitespace-nowrap">
            Word Imposter
          </span>
          <span className="text-slate-600 select-none" aria-hidden="true">·</span>
          <span className="text-xs sm:text-sm font-medium text-[#A78BFA] whitespace-nowrap">
            {PHASE_LABEL[phase]}
          </span>
          <span className="hidden sm:inline text-slate-600 select-none" aria-hidden="true">·</span>
          <button
            type="button"
            onClick={handleCopyCode}
            className="hidden sm:inline-flex items-center gap-1.5 text-xs font-mono text-slate-300 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            title="Copy room code"
            aria-label={`Copy room code ${roomCode}`}
          >
            <span>Room {roomCode}</span>
            {copied ? (
              <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
            ) : (
              <Copy className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
            )}
          </button>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <TimerBar
            phaseEndsAt={phaseEndsAt}
            totalDurationSec={totalDurationSec}
            clockOffsetMs={clockOffsetMs}
          />
          <button
            type="button"
            onClick={onToggleMute}
            className="w-9 h-9 flex items-center justify-center rounded-lg border border-white/10 bg-[#111526] text-slate-300 hover:text-white hover:border-white/20 transition-colors cursor-pointer"
            aria-label={muted ? 'Unmute sound effects' : 'Mute sound effects'}
            title={muted ? 'Unmute sound [M]' : 'Mute sound [M]'}
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={onLeave}
            className="h-9 px-3 inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#111526] text-xs font-medium text-slate-300 hover:text-white hover:border-rose-400/40 transition-colors whitespace-nowrap cursor-pointer"
            aria-label="Leave room"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Leave</span>
          </button>
        </div>
      </div>
    </header>
  );
}
