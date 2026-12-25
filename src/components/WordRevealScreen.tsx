import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, EyeOff, FastForward, Lock, ShieldCheck } from 'lucide-react';
import type { PublicRoomState, WordCategory } from '../game/types';
import { sound } from '../utils/sound';
import { AvatarGlyph } from './AvatarGlyph';

type RevealState = 'encrypted' | 'decrypting' | 'revealed' | 'secured';
type AmbientTheme = 'water_nature' | 'tech' | 'space' | 'ember' | 'gold';

const CIPHER_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789#$%&*';
const DECRYPT_DURATION_MS = 1750;
const SCRAMBLE_TICK_MS = 55;

interface WordRevealScreenProps {
  room: PublicRoomState;
  myPlayerId: string;
  myWord: string | null;
  onAckWord: () => void;
  onForceAdvance: () => void;
}

/**
 * Fairness invariant: ambient particle themes derive strictly from the shared
 * round category (`room.categoryLabel`), never from an individual player's
 * secret word, so every player (including the imposter) experiences the exact
 * same visuals, colors, timing, buttons, and audio cues.
 */
function getAmbientTheme(category: WordCategory | null): AmbientTheme {
  switch (category) {
    case 'Nature':
      return 'water_nature';
    case 'Technology':
      return 'tech';
    case 'Movies':
    case 'Abstract Concepts':
    case 'Difficult Vocabulary':
      return 'space';
    case 'Food':
    case 'Sports':
      return 'ember';
    case 'Places':
    case 'Animals':
    case 'Objects':
    case 'Professions':
    default:
      return 'gold';
  }
}

function randomCipherChar(): string {
  return CIPHER_CHARS[Math.floor(Math.random() * CIPHER_CHARS.length)];
}

function scrambleText(target: string, lockedCount: number): string {
  const upper = target.toUpperCase();
  let out = '';
  for (let i = 0; i < upper.length; i += 1) {
    const ch = upper[i];
    if (ch === ' ' || ch === '-' || ch === "'") {
      out += ch;
    } else if (i < lockedCount) {
      out += ch;
    } else {
      out += randomCipherChar();
    }
  }
  return out;
}

function randomCipherLine(length: number): string {
  let out = '';
  for (let i = 0; i < length; i += 1) {
    out += i > 0 && i % 4 === 0 ? ' ' : randomCipherChar();
  }
  return out;
}

const WATER_NATURE_PARTICLES = [
  'left-[10%] top-[24%] w-1.5 h-1.5 rounded-full bg-[#67E8F9]/55 [animation-duration:7.2s] [animation-delay:0s]',
  'left-[22%] top-[68%] w-2 h-2 rounded-full bg-[#A78BFA]/45 [animation-duration:8.4s] [animation-delay:1.1s]',
  'left-[36%] top-[32%] w-1 h-1 rounded-full bg-[#38BDF8]/60 [animation-duration:6.6s] [animation-delay:0.4s]',
  'left-[52%] top-[76%] w-1.5 h-1.5 rounded-full bg-[#67E8F9]/45 [animation-duration:7.8s] [animation-delay:2s]',
  'left-[67%] top-[22%] w-2 h-2 rounded-full bg-[#C4B5FD]/40 [animation-duration:8.8s] [animation-delay:0.7s]',
  'left-[78%] top-[58%] w-1 h-1 rounded-full bg-[#38BDF8]/55 [animation-duration:6.2s] [animation-delay:1.6s]',
  'left-[88%] top-[30%] w-1.5 h-1.5 rounded-full bg-[#D4AF37]/40 [animation-duration:7.4s] [animation-delay:0.9s]',
  'left-[16%] top-[46%] w-1 h-1 rounded-full bg-[#93C5FD]/50 [animation-duration:6.9s] [animation-delay:2.3s]',
];

const EMBER_PARTICLES = [
  'left-[14%] bottom-[16%] w-1.5 h-1.5 rounded-full bg-[#F3D37A]/70 [animation-duration:5.2s] [animation-delay:0s]',
  'left-[28%] bottom-[10%] w-1 h-1 rounded-full bg-[#D4AF37]/80 [animation-duration:4.6s] [animation-delay:0.9s]',
  'left-[44%] bottom-[14%] w-1.5 h-1.5 rounded-full bg-[#F59E0B]/60 [animation-duration:5.8s] [animation-delay:1.7s]',
  'left-[61%] bottom-[8%] w-1 h-1 rounded-full bg-[#F3D37A]/75 [animation-duration:4.9s] [animation-delay:0.4s]',
  'left-[74%] bottom-[18%] w-1.5 h-1.5 rounded-full bg-[#D4AF37]/65 [animation-duration:5.5s] [animation-delay:2.1s]',
  'left-[86%] bottom-[12%] w-1 h-1 rounded-full bg-[#A78BFA]/55 [animation-duration:6s] [animation-delay:1.2s]',
  'left-[34%] bottom-[22%] w-1 h-1 rounded-full bg-[#FDE68A]/60 [animation-duration:5.1s] [animation-delay:2.6s]',
];

const STAR_PARTICLES = [
  'left-[9%] top-[20%] w-1 h-1 rounded-full bg-[#F8FAFF]/80 [animation-duration:3.4s] [animation-delay:0s]',
  'left-[21%] top-[74%] w-1.5 h-1.5 rounded-full bg-[#F3D37A]/70 [animation-duration:4.2s] [animation-delay:0.8s]',
  'left-[31%] top-[16%] w-1 h-1 rounded-full bg-[#C4B5FD]/75 [animation-duration:3.1s] [animation-delay:1.5s]',
  'left-[46%] top-[82%] w-1 h-1 rounded-full bg-[#F8FAFF]/65 [animation-duration:4.6s] [animation-delay:0.3s]',
  'left-[64%] top-[18%] w-1.5 h-1.5 rounded-full bg-[#A78BFA]/70 [animation-duration:3.7s] [animation-delay:1.9s]',
  'left-[76%] top-[76%] w-1 h-1 rounded-full bg-[#F3D37A]/65 [animation-duration:3.3s] [animation-delay:0.6s]',
  'left-[89%] top-[26%] w-1 h-1 rounded-full bg-[#F8FAFF]/75 [animation-duration:4s] [animation-delay:1.2s]',
  'left-[84%] top-[54%] w-1 h-1 rounded-full bg-[#C4B5FD]/60 [animation-duration:4.8s] [animation-delay:2.2s]',
  'left-[14%] top-[48%] w-1 h-1 rounded-full bg-[#F3D37A]/55 [animation-duration:3.9s] [animation-delay:1.1s]',
];

const GOLD_PARTICLES = [
  'left-[12%] top-[26%] w-1 h-1 rounded-full bg-[#F3D37A]/60 [animation-duration:7.5s] [animation-delay:0.2s]',
  'left-[26%] top-[70%] w-1.5 h-1.5 rounded-full bg-[#D4AF37]/45 [animation-duration:8.2s] [animation-delay:1.4s]',
  'left-[41%] top-[22%] w-1 h-1 rounded-full bg-[#A78BFA]/50 [animation-duration:6.8s] [animation-delay:0.7s]',
  'left-[58%] top-[78%] w-1 h-1 rounded-full bg-[#F3D37A]/55 [animation-duration:7.9s] [animation-delay:2.1s]',
  'left-[72%] top-[24%] w-1.5 h-1.5 rounded-full bg-[#D4AF37]/45 [animation-duration:8.5s] [animation-delay:0.5s]',
  'left-[86%] top-[62%] w-1 h-1 rounded-full bg-[#C4B5FD]/45 [animation-duration:7.1s] [animation-delay:1.7s]',
];

function AmbientEffects({ theme }: { theme: AmbientTheme }) {
  if (theme === 'tech') {
    return (
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute inset-0 bg-[repeating-linear-gradient(0deg,transparent_0px,transparent_5px,rgba(167,139,250,0.045)_5px,rgba(167,139,250,0.045)_6px)]" />
        <div className="absolute left-0 right-0 h-16 bg-gradient-to-b from-transparent via-[#A78BFA]/12 to-transparent animate-ambient-scanline" />
        <div className="absolute top-12 left-6 w-10 h-px bg-[#D4AF37]/30" />
        <div className="absolute bottom-12 right-6 w-10 h-px bg-[#A78BFA]/35" />
      </div>
    );
  }

  if (theme === 'water_nature') {
    return (
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#38BDF8]/8 via-[#7C3AED]/6 to-transparent" />
        {WATER_NATURE_PARTICLES.map((cls, i) => (
          <span key={i} className={`absolute animate-ambient-float ${cls}`} />
        ))}
      </div>
    );
  }

  if (theme === 'ember') {
    return (
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#D4AF37]/10 via-[#7C3AED]/5 to-transparent" />
        {EMBER_PARTICLES.map((cls, i) => (
          <span key={i} className={`absolute animate-ambient-rise ${cls}`} />
        ))}
      </div>
    );
  }

  if (theme === 'space') {
    return (
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        {STAR_PARTICLES.map((cls, i) => (
          <span key={i} className={`absolute animate-ambient-twinkle ${cls}`} />
        ))}
      </div>
    );
  }

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      {GOLD_PARTICLES.map((cls, i) => (
        <span key={i} className={`absolute animate-ambient-float ${cls}`} />
      ))}
    </div>
  );
}

function ClassifiedEmblem() {
  return (
    <div className="relative flex items-center justify-center">
      <div
        aria-hidden="true"
        className="absolute w-24 h-24 rounded-full bg-[#7C3AED]/22 blur-2xl"
      />
      <svg
        width="64"
        height="64"
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="relative shrink-0 drop-shadow-[0_0_20px_rgba(124,58,237,0.45)]"
      >
        <defs>
          <linearGradient id="gtwiGoldRim" x1="6" y1="6" x2="58" y2="58" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F3D37A" />
            <stop offset="48%" stopColor="#D4AF37" />
            <stop offset="100%" stopColor="#7C3AED" />
          </linearGradient>
        </defs>
        <rect
          x="4"
          y="4"
          width="56"
          height="56"
          rx="16"
          fill="#0E1122"
          stroke="url(#gtwiGoldRim)"
          strokeWidth="2"
        />
        <rect
          x="8.5"
          y="8.5"
          width="47"
          height="47"
          rx="12.5"
          stroke="#A78BFA"
          strokeOpacity="0.22"
          strokeWidth="1"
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
          stroke="#F3D37A"
          strokeWidth="1.9"
          fill="none"
        />
        <circle cx="32" cy="28" r="2.2" fill="#F3D37A" />
      </svg>
    </div>
  );
}

export function WordRevealScreen({
  room,
  myPlayerId,
  myWord,
  onAckWord,
  onForceAdvance,
}: WordRevealScreenProps) {
  const [revealState, setRevealState] = useState<RevealState>('encrypted');
  const [hasRevealedOnce, setHasRevealedOnce] = useState(false);
  const [scrambledWord, setScrambledWord] = useState('');
  const [cipherStream, setCipherStream] = useState(() => randomCipherLine(20));
  const [scanCycle, setScanCycle] = useState(0);

  const intervalRef = useRef<number | null>(null);
  const timeoutRef = useRef<number | null>(null);
  const isAnimatingRef = useRef(false);

  const clearTimers = useCallback(() => {
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    isAnimatingRef.current = false;
  }, []);

  // Reset reveal state cleanly if the match or assigned word changes
  useEffect(() => {
    clearTimers();
    setRevealState('encrypted');
    setHasRevealedOnce(false);
    setScrambledWord('');
    return clearTimers;
  }, [room.matchNumber, myWord, clearTimers]);

  const me = room.players.find((p) => p.id === myPlayerId);
  const isHost = myPlayerId === room.hostId;
  const activePlayers = room.players.filter((p) => p.connected);
  const seenCount = activePlayers.filter((p) => p.seenWord).length;
  const ambientTheme = useMemo(() => getAmbientTheme(room.categoryLabel), [room.categoryLabel]);

  const handleDecrypt = useCallback(() => {
    if (!myWord || isAnimatingRef.current || revealState === 'decrypting' || revealState === 'revealed') {
      return;
    }

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      sound.decryptReveal();
      setRevealState('revealed');
      setHasRevealedOnce(true);
      return;
    }

    clearTimers();
    isAnimatingRef.current = true;
    setScanCycle((n) => n + 1);
    setScrambledWord(scrambleText(myWord, 0));
    setCipherStream(randomCipherLine(20));
    setRevealState('decrypting');
    sound.decryptStart();

    const startedAt = performance.now();
    const totalLen = myWord.length;

    intervalRef.current = window.setInterval(() => {
      const elapsed = performance.now() - startedAt;
      const progress = Math.min(1, elapsed / DECRYPT_DURATION_MS);
      // Lock letters left-to-right smoothly after a brief initial scramble burst
      const lockProgress = Math.max(0, (progress - 0.14) / 0.82);
      const lockedCount = Math.floor(lockProgress * totalLen);
      setScrambledWord(scrambleText(myWord, lockedCount));
      setCipherStream(randomCipherLine(20));
    }, SCRAMBLE_TICK_MS);

    timeoutRef.current = window.setTimeout(() => {
      clearTimers();
      setScrambledWord('');
      setRevealState('revealed');
      setHasRevealedOnce(true);
      sound.decryptReveal();
    }, DECRYPT_DURATION_MS);
  }, [clearTimers, myWord, revealState]);

  const handleHideWord = useCallback(() => {
    clearTimers();
    setScrambledWord('');
    setRevealState('secured');
    sound.wordSecure();
  }, [clearTimers]);

  const upperWord = myWord ? myWord.toUpperCase() : '';
  const wordSizeClass = useMemo(() => {
    const len = upperWord.length;
    if (len >= 16) {
      return 'text-2xl sm:text-3xl tracking-[0.14em] sm:tracking-[0.2em] pl-[0.14em] sm:pl-[0.2em]';
    }
    if (len >= 10) {
      return 'text-3xl sm:text-4xl tracking-[0.18em] sm:tracking-[0.26em] pl-[0.18em] sm:pl-[0.26em]';
    }
    return 'text-4xl sm:text-5xl md:text-[3.5rem] tracking-[0.26em] sm:tracking-[0.38em] pl-[0.26em] sm:pl-[0.38em]';
  }, [upperWord]);

  const isRevealedOrDecrypting = revealState === 'decrypting' || revealState === 'revealed';

  return (
    <main className="relative max-w-4xl mx-auto px-4 sm:px-6 py-7 sm:py-11 flex flex-col items-center animate-fade-rise">
      {/* Subtle deep royal-purple environmental backdrop glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-12 mx-auto w-[620px] max-w-[95vw] h-[420px] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(91,33,182,0.22),transparent_70%)] blur-3xl -z-10"
      />

      {/* Emblem & Classified Header */}
      <header className="text-center max-w-xl flex flex-col items-center mb-7 sm:mb-8">
        <ClassifiedEmblem />

        <div className="mt-5 flex items-center gap-3 w-48 sm:w-64">
          <div className="h-px flex-1 bg-gradient-to-r from-transparent to-[#D4AF37]/60" />
          <span className="font-mono text-[10px] tracking-[0.26em] text-[#F3D37A]/85 uppercase">
            Match {room.matchNumber}
          </span>
          <div className="h-px flex-1 bg-gradient-to-l from-transparent to-[#D4AF37]/60" />
        </div>

        <h1 className="mt-3 font-display font-bold text-2xl sm:text-4xl text-[#F8FAFF] tracking-[0.12em] uppercase [text-wrap:balance]">
          CLASSIFIED INFORMATION
        </h1>
        <p className="mt-2 font-mono text-[11px] sm:text-xs tracking-[0.22em] text-[#C4B5FD]/90 uppercase">
          YOUR SECRET WORD IS READY
        </p>
        {(room.categoryLabel || room.difficultyLabel) && (
          <div className="mt-2 text-xs text-slate-400">
            {room.categoryLabel ?? 'Secret round'}
            {room.difficultyLabel ? ` · ${room.difficultyLabel}` : ''}
          </div>
        )}
      </header>

      {/* Stationary Classified Intelligence Panel */}
      <section
        aria-label="Secret word intelligence terminal"
        className={`intel-panel w-full max-w-[560px] min-h-[300px] sm:min-h-[326px] rounded-2xl overflow-hidden transition-shadow duration-500 flex flex-col ${
          isRevealedOrDecrypting ? 'intel-panel-active' : ''
        }`}
      >
        {/* Subtle stationary grid texture */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 intel-panel-grid opacity-80" />

        {/* Metallic gold corner brackets */}
        <span aria-hidden="true" className="pointer-events-none absolute top-3 left-3 w-5 h-5 border-t-2 border-l-2 border-[#D4AF37]/75 rounded-tl-sm" />
        <span aria-hidden="true" className="pointer-events-none absolute top-3 right-3 w-5 h-5 border-t-2 border-r-2 border-[#D4AF37]/75 rounded-tr-sm" />
        <span aria-hidden="true" className="pointer-events-none absolute bottom-3 left-3 w-5 h-5 border-b-2 border-l-2 border-[#D4AF37]/75 rounded-bl-sm" />
        <span aria-hidden="true" className="pointer-events-none absolute bottom-3 right-3 w-5 h-5 border-b-2 border-r-2 border-[#D4AF37]/75 rounded-br-sm" />

        {/* Category-based subtle ambient layer (visible only after decryption starts/completes) */}
        {isRevealedOrDecrypting && <AmbientEffects theme={ambientTheme} />}

        {/* Horizontal scanning laser beam during decryption */}
        {revealState === 'decrypting' && (
          <div
            key={scanCycle}
            aria-hidden="true"
            className="pointer-events-none absolute left-0 right-0 top-0 z-20 animate-scan-laser"
          >
            <div className="h-[2px] w-full bg-gradient-to-r from-transparent via-[#F3D37A] to-transparent shadow-[0_0_16px_3px_rgba(243,211,122,0.72),0_0_32px_8px_rgba(124,58,237,0.65)]" />
            <div className="h-14 w-full -mt-7 bg-gradient-to-b from-transparent via-[#7C3AED]/18 to-transparent" />
          </div>
        )}

        {/* Thin metallic top bar inside panel */}
        <div className="relative z-10 flex items-center justify-between px-6 sm:px-8 pt-5 pb-3 border-b border-white/[0.06]">
          <span className="font-mono text-[10px] tracking-[0.2em] text-[#D4AF37]/80 uppercase">
            {revealState === 'revealed'
              ? 'Clearance Active'
              : revealState === 'decrypting'
                ? 'Decrypting Signal'
                : 'Channel Encrypted'}
          </span>
          <span className="font-mono text-[10px] tracking-[0.18em] text-slate-500 uppercase">
            {room.code}
          </span>
        </div>

        {/* Panel body — strictly stationary across all states */}
        <div
          aria-live="polite"
          className="relative z-10 flex-1 px-6 sm:px-10 py-8 flex flex-col items-center justify-center text-center"
        >
          {(revealState === 'encrypted' || revealState === 'secured') && (
            <div className="flex flex-col items-center gap-5 animate-fade-rise w-full">
              <div className="w-12 h-12 rounded-xl border border-[#D4AF37]/35 bg-[#7C3AED]/15 flex items-center justify-center shadow-[0_0_24px_-6px_rgba(124,58,237,0.6)]">
                {revealState === 'secured' ? (
                  <ShieldCheck className="w-5 h-5 text-[#F3D37A]" aria-hidden="true" />
                ) : (
                  <Lock className="w-5 h-5 text-[#F3D37A]" aria-hidden="true" />
                )}
              </div>

              <div className="space-y-2">
                <div className="font-mono text-sm sm:text-base font-semibold tracking-[0.24em] text-[#F8FAFF] uppercase">
                  IDENTITY ENCRYPTED
                </div>
                <p className="font-mono text-xs sm:text-[13px] tracking-[0.08em] text-[#C4B5FD]/85">
                  {revealState === 'secured'
                    ? 'YOUR WORD HAS BEEN SECURED'
                    : 'Awaiting player authorisation...'}
                </p>
              </div>

              <div className="pt-1">
                <button
                  type="button"
                  disabled={!myWord}
                  onClick={handleDecrypt}
                  className="btn-classified relative overflow-hidden h-12 px-8 rounded-xl border border-[#D4AF37]/70 bg-gradient-to-b from-[#6D28D9] to-[#4C1D95] hover:from-[#7C3AED] hover:to-[#5B21B6] text-[#F8FAFF] font-semibold text-xs sm:text-sm tracking-[0.18em] uppercase shadow-[0_0_28px_-6px_rgba(124,58,237,0.75)] transition-colors duration-200 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F3D37A]"
                >
                  <span
                    aria-hidden="true"
                    className="btn-classified-sheen pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-[#F3D37A]/25 to-transparent -translate-x-full"
                  />
                  <span className="relative">{myWord ? 'DECRYPT MY WORD' : 'WAITING FOR WORD...'}</span>
                </button>
              </div>
            </div>
          )}

          {revealState === 'decrypting' && (
            <div className="relative flex flex-col items-center justify-center gap-4 w-full min-h-[168px]">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 mx-auto my-auto w-72 h-24 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(212,175,55,0.18),rgba(124,58,237,0.28),transparent_72%)] blur-2xl"
              />
              <div className="relative font-mono text-[10px] tracking-[0.28em] text-[#D4AF37]/80 uppercase">
                {cipherStream}
              </div>
              <div
                className={`relative font-display font-extrabold text-[#F8FAFF] uppercase break-words max-w-full animate-decrypt-clear drop-shadow-[0_0_18px_rgba(167,139,250,0.65)] ${wordSizeClass}`}
              >
                {scrambledWord}
              </div>
              <div className="relative font-mono text-[10px] tracking-[0.24em] text-[#C4B5FD]/70 uppercase">
                Authorising dossier...
              </div>
            </div>
          )}

          {revealState === 'revealed' && (
            <div className="relative flex flex-col items-center justify-center gap-4 w-full min-h-[168px] animate-fade-rise">
              {/* Animated subtle golden & royal-purple halo behind the word */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 mx-auto my-auto w-80 h-28 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(243,211,122,0.18),rgba(124,58,237,0.28)_50%,transparent_75%)] blur-2xl animate-word-aura"
              />

              <div className="relative font-mono text-[11px] tracking-[0.3em] text-[#F3D37A]/90 uppercase">
                YOUR SECRET WORD
              </div>

              <div className="relative flex items-center justify-center w-full py-1">
                <div
                  className={`font-display font-extrabold text-[#F8FAFF] uppercase break-words [text-wrap:balance] max-w-full leading-tight drop-shadow-[0_0_24px_rgba(167,139,250,0.55)] ${wordSizeClass}`}
                >
                  {upperWord}
                </div>
              </div>

              <div className="relative h-px w-36 bg-gradient-to-r from-transparent via-[#D4AF37]/55 to-transparent" />

              <p className="relative text-xs text-slate-300/90 max-w-[270px] leading-relaxed">
                Keep this screen private. Give subtle clues without saying the word directly.
              </p>

              <div className="relative pt-1">
                <button
                  type="button"
                  onClick={handleHideWord}
                  className="h-10 px-6 rounded-xl border border-[#D4AF37]/45 bg-[#12162A]/90 hover:bg-[#191F3A] hover:border-[#F3D37A]/75 text-[#F8FAFF] font-medium text-xs tracking-[0.18em] uppercase inline-flex items-center gap-2 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F3D37A]"
                >
                  <EyeOff className="w-3.5 h-3.5 text-[#F3D37A]" aria-hidden="true" />
                  <span>HIDE MY WORD</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Primary confirmation CTA + player readiness */}
      <div className="mt-7 flex flex-col items-center gap-4 w-full max-w-md">
        {me?.seenWord ? (
          <div className="h-12 px-7 rounded-xl bg-emerald-950/40 border border-emerald-500/35 text-emerald-200 font-semibold text-sm inline-flex items-center gap-2">
            <Check className="w-4 h-4" aria-hidden="true" />
            <span>Ready — waiting for {Math.max(0, activePlayers.length - seenCount)} more</span>
          </div>
        ) : (
          <button
            type="button"
            disabled={!hasRevealedOnce && Boolean(myWord)}
            onClick={() => {
              sound.click();
              onAckWord();
            }}
            className="h-12 px-8 rounded-xl bg-[#7C3AED] hover:bg-[#6D28D9] text-white font-semibold text-sm sm:text-base shadow-lg shadow-[#7C3AED]/30 transition-all disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
          >
            {hasRevealedOnce ? "I've memorized my word" : 'Decrypt your word first'}
          </button>
        )}

        {/* Who has viewed progress */}
        <div className="w-full pt-4 border-t border-white/10">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-3">
            <span>
              {seenCount} of {activePlayers.length} players ready
            </span>
            {isHost && (
              <button
                type="button"
                onClick={onForceAdvance}
                className="inline-flex items-center gap-1 text-[#A78BFA] hover:text-white transition-colors cursor-pointer"
              >
                <FastForward className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Start clues now</span>
              </button>
            )}
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            {room.players.map((p) => (
              <div
                key={p.id}
                className={`inline-flex items-center gap-2 pr-3 pl-1.5 py-1 rounded-xl border text-xs ${
                  p.seenWord
                    ? 'bg-emerald-950/30 border-emerald-500/35 text-emerald-200'
                    : 'bg-[#111526] border-white/10 text-slate-400'
                }`}
              >
                <AvatarGlyph avatarId={p.avatarId} size="sm" className="w-6 h-6 rounded-md" />
                <span className="truncate max-w-[100px]">{p.username}</span>
                {p.seenWord && <Check className="w-3 h-3 text-emerald-400" aria-hidden="true" />}
              </div>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
