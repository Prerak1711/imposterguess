import { useEffect } from 'react';
import { Play, Trophy, Volume2, VolumeX, ArrowRight } from 'lucide-react';
import { AvatarGlyph } from './AvatarGlyph';

const TITLE_BACKDROP_SRC = '/src/assets/images/title_backdrop_1798191260437.jpg';

interface LandingScreenProps {
  wordCount: number;
  equippedAvatarId: string;
  muted: boolean;
  onToggleMute: () => void;
  onPlay: (mode?: 'create' | 'join') => void;
  onOpenLeaderboard: () => void;
  onOpenEmblems: () => void;
}

export function LandingScreen({
  wordCount,
  equippedAvatarId,
  muted,
  onToggleMute,
  onPlay,
  onOpenLeaderboard,
  onOpenEmblems,
}: LandingScreenProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onPlay('create');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onPlay]);

  return (
    <main className="relative min-h-screen w-full overflow-hidden bg-[#090B14] flex flex-col justify-between">
      {/* Full-bleed atmospheric backdrop */}
      <div className="pointer-events-none fixed inset-0">
        <img
          src={TITLE_BACKDROP_SRC}
          alt=""
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center opacity-85"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#090B14] via-[#090B14]/80 to-[#090B14]/25" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#090B14] via-transparent to-[#090B14]/45" />
      </div>

      {/* Top utility row — minimal Game Shell chrome */}
      <div className="relative z-10 max-w-6xl w-full mx-auto px-6 sm:px-10 pt-6 flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs text-slate-400">
          <span>3–12 players</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{wordCount}+ word pairs</span>
          <span aria-hidden="true">·</span>
          <span>Live multiplayer</span>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenEmblems}
            className="h-10 pl-2 pr-3.5 inline-flex items-center gap-2 rounded-xl border border-[#D4AF37]/35 bg-[#111526]/85 text-xs font-semibold text-[#F8FAFF] hover:border-[#F3D37A]/70 hover:bg-[#191D38] transition-colors cursor-pointer whitespace-nowrap"
            aria-label="Open Emblem Collection"
          >
            <AvatarGlyph avatarId={equippedAvatarId} size="sm" className="w-6 h-6" />
            <span>Emblems</span>
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            className="w-10 h-10 flex items-center justify-center rounded-xl border border-white/12 bg-[#111526]/80 text-slate-200 hover:text-white hover:border-[#7C3AED]/60 transition-colors cursor-pointer"
            aria-label={muted ? 'Unmute sound effects' : 'Mute sound effects'}
            title={muted ? 'Unmute sound [M]' : 'Mute sound [M]'}
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Hero Title Composition anchored in the calm left negative space */}
      <section className="relative z-10 max-w-6xl w-full mx-auto px-6 sm:px-10 py-14 sm:py-20 flex-1 flex flex-col justify-center">
        <div className="max-w-xl animate-fade-rise">
          {/* Bespoke inline SVG keyhole-wordmark crest */}
          <div className="mb-6 flex items-center gap-4">
            <svg
              width="54"
              height="54"
              viewBox="0 0 64 64"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
              className="shrink-0"
            >
              <rect
                x="4"
                y="4"
                width="56"
                height="56"
                rx="16"
                fill="#111526"
                stroke="#7C3AED"
                strokeWidth="2"
              />
              <path
                d="M32 16c-6.6 0-12 5.4-12 12 0 4.6 2.6 8.6 6.4 10.6L24 49h16l-2.4-10.4C41.4 36.6 44 32.6 44 28c0-6.6-5.4-12-12-12z"
                fill="#7C3AED"
                fillOpacity="0.24"
                stroke="#A78BFA"
                strokeWidth="2"
                strokeLinejoin="round"
              />
              <path
                d="M25.5 28s2.9-3.8 6.5-3.8 6.5 3.8 6.5 3.8-2.9 3.8-6.5 3.8-6.5-3.8-6.5-3.8z"
                stroke="#38BDF8"
                strokeWidth="1.9"
                fill="none"
              />
              <circle cx="32" cy="28" r="2.2" fill="#38BDF8" />
            </svg>
            <div className="h-px flex-1 max-w-[140px] bg-gradient-to-r from-[#7C3AED]/70 to-transparent" />
          </div>

          <h1 className="font-display font-extrabold tracking-tight text-[#F8FAFF] leading-[1.02] text-[clamp(2.6rem,6vw,4.6rem)] [text-wrap:balance]">
            Guess the Word Imposter
          </h1>

          <p className="mt-5 text-base sm:text-lg text-slate-300 leading-relaxed max-w-lg">
            Everyone receives a secret word. One player gets a closely related word instead — and doesn't even know it.
          </p>

          {/* Primary CTAs (<= 3 menu actions) */}
          <div className="mt-9 flex flex-wrap items-center gap-3.5">
            <button
              type="button"
              data-start="true"
              onClick={() => onPlay('create')}
              className="h-12 px-7 inline-flex items-center gap-2.5 rounded-xl bg-[#7C3AED] hover:bg-[#6D28D9] text-white font-semibold text-sm sm:text-base shadow-lg shadow-[#7C3AED]/30 transition-all cursor-pointer whitespace-nowrap"
            >
              <Play className="w-4 h-4 fill-current" aria-hidden="true" />
              <span>Create Room</span>
            </button>

            <button
              type="button"
              onClick={() => onPlay('join')}
              className="h-12 px-6 inline-flex items-center gap-2 rounded-xl border border-white/15 bg-[#111526]/85 hover:bg-[#171C33] hover:border-[#38BDF8]/50 text-[#F1F5FF] font-semibold text-sm sm:text-base transition-all cursor-pointer whitespace-nowrap"
            >
              <span>Join Room</span>
              <ArrowRight className="w-4 h-4 text-[#38BDF8]" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onOpenLeaderboard}
              className="h-12 px-5 inline-flex items-center gap-2 rounded-xl text-slate-300 hover:text-white font-medium text-sm sm:text-base transition-colors cursor-pointer whitespace-nowrap"
            >
              <Trophy className="w-4 h-4 text-[#A78BFA]" aria-hidden="true" />
              <span>Leaderboard</span>
            </button>
          </div>

          {/* Compact tactile example illustrating the central mechanic */}
          <div className="mt-12 pt-7 border-t border-white/10">
            <p className="text-xs text-slate-400 mb-3">
              Example round — nobody is told who the imposter is
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 max-w-lg">
              {[
                { player: 'Maya', word: 'Ocean', diff: false },
                { player: 'Liam', word: 'Ocean', diff: false },
                { player: 'Zoe', word: 'River', diff: true },
                { player: 'Noah', word: 'Ocean', diff: false },
              ].map((card) => (
                <div
                  key={card.player}
                  className={`rounded-xl px-3.5 py-2.5 border transition-transform ${
                    card.diff
                      ? 'bg-[#1A1635]/90 border-[#7C3AED]/50'
                      : 'bg-[#111526]/85 border-white/10'
                  }`}
                >
                  <div className="text-xs text-slate-400">{card.player}</div>
                  <div
                    className={`mt-0.5 font-display font-bold text-base ${
                      card.diff ? 'text-[#C4B5FD]' : 'text-[#F1F5FF]'
                    }`}
                  >
                    {card.word}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Quiet single-line control hint */}
      <footer className="relative z-10 max-w-6xl w-full mx-auto px-6 sm:px-10 pb-6 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
        <span>Give one clue · Discuss suspicions · Vote the imposter · Final word steal</span>
        <span>Press Enter to create a room · M to mute</span>
      </footer>
    </main>
  );
}
