import { useState } from 'react';
import { Send, Sparkles } from 'lucide-react';
import type { PublicRoomState } from '../game/types';
import { sound } from '../utils/sound';
import { AvatarGlyph } from './AvatarGlyph';
import { useRemainingSeconds } from './TimerBar';

interface FinalGuessScreenProps {
  room: PublicRoomState;
  canGuessMainWord: boolean;
  myWord: string | null;
  clockOffsetMs: number;
  onSubmitGuess: (guess: string) => void;
}

export function FinalGuessScreen({
  room,
  canGuessMainWord,
  myWord,
  clockOffsetMs,
  onSubmitGuess,
}: FinalGuessScreenProps) {
  const [guess, setGuess] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const remaining = useRemainingSeconds(room.phaseEndsAt, clockOffsetMs);

  const caughtPlayer = room.players.find((p) => p.id === room.caughtImposterId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = guess.trim();
    if (!cleaned || submitted) return;
    sound.voteLock();
    setSubmitted(true);
    onSubmitGuess(cleaned);
  };

  return (
    <main className="max-w-2xl mx-auto px-4 sm:px-6 py-12 sm:py-16 animate-fade-rise">
      <div className="rounded-3xl border border-[#7C3AED]/55 bg-gradient-to-b from-[#171A36] to-[#101325] p-7 sm:p-10 text-center shadow-2xl space-y-6 glow-card-active">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-[#7C3AED]/20 border border-[#A78BFA]/40 mx-auto">
          <Sparkles className="w-7 h-7 text-[#C4B5FD]" aria-hidden="true" />
        </div>

        <div className="space-y-2">
          <div className="text-xs text-[#38BDF8]">
            Last chance · {remaining ?? 0}s left
          </div>
          <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-[#F8FAFF] tracking-tight">
            {canGuessMainWord
              ? 'You Were Caught — Guess the Group Word'
              : `${room.caughtImposterUsername ?? 'The imposter'} Was Caught`}
          </h1>
          <p className="text-sm sm:text-base text-slate-300 max-w-md mx-auto">
            {canGuessMainWord
              ? `Your word was "${myWord ?? ''}". If you guess the normal players' secret word right now, you steal the win for +2 bonus points.`
              : `They have one final attempt to guess the group's secret word and steal the victory!`}
          </p>
        </div>

        {caughtPlayer && (
          <div className="inline-flex items-center gap-3 rounded-xl bg-[#090B14] border border-white/10 px-4 py-2.5 mx-auto">
            <AvatarGlyph avatarId={caughtPlayer.avatarId} size="sm" />
            <div className="text-left">
              <div className="text-xs text-slate-400">Caught imposter</div>
              <div className="text-sm font-semibold text-[#F8FAFF]">{caughtPlayer.username}</div>
            </div>
          </div>
        )}

        {canGuessMainWord ? (
          <form onSubmit={handleSubmit} className="space-y-3 max-w-md mx-auto pt-2">
            <label htmlFor="imposter-guess" className="sr-only">
              Guess the group secret word
            </label>
            <input
              id="imposter-guess"
              type="text"
              maxLength={60}
              autoFocus
              value={guess}
              onChange={(e) => setGuess(e.target.value)}
              placeholder="Type the normal players' secret word"
              className="w-full h-13 px-4 rounded-xl bg-[#090B14] border border-[#7C3AED]/50 text-center text-lg font-display font-semibold text-[#F8FAFF] placeholder:text-slate-500 focus:outline-none focus:border-[#38BDF8] focus:ring-2 focus:ring-[#38BDF8]/30"
            />
            <button
              type="submit"
              disabled={!guess.trim() || submitted}
              className="w-full h-12 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#2563EB] hover:from-[#6D28D9] hover:to-[#1D4ED8] text-white font-semibold text-sm sm:text-base inline-flex items-center justify-center gap-2 transition-all disabled:opacity-50 cursor-pointer"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
              <span>{submitted ? 'Locking in guess...' : 'Submit Final Guess'}</span>
            </button>
          </form>
        ) : (
          <div className="pt-2">
            <div className="text-sm text-slate-400">
              Clues given in this round:{' '}
              <span className="text-slate-200 font-medium">
                {room.clues.filter((c) => !c.skipped).length}
              </span>
            </div>
            <p className="mt-2 text-xs text-slate-500">
              Don't say the word aloud — wait for their guess!
            </p>
          </div>
        )}
      </div>
    </main>
  );
}
