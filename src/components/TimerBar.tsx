import { useEffect, useState } from 'react';
import { Clock } from 'lucide-react';

interface TimerBarProps {
  phaseEndsAt: number | null;
  totalDurationSec: number;
  clockOffsetMs: number;
  label?: string;
}

export function useRemainingSeconds(phaseEndsAt: number | null, clockOffsetMs: number): number | null {
  const [remaining, setRemaining] = useState<number | null>(() => {
    if (!phaseEndsAt) return null;
    return Math.max(0, Math.ceil((phaseEndsAt - (Date.now() + clockOffsetMs)) / 1000));
  });

  useEffect(() => {
    if (!phaseEndsAt) {
      setRemaining(null);
      return;
    }
    const update = () => {
      const msLeft = phaseEndsAt - (Date.now() + clockOffsetMs);
      setRemaining(Math.max(0, Math.ceil(msLeft / 1000)));
    };
    update();
    const id = window.setInterval(update, 250);
    return () => window.clearInterval(id);
  }, [phaseEndsAt, clockOffsetMs]);

  return remaining;
}

export function TimerBar({ phaseEndsAt, totalDurationSec, clockOffsetMs, label }: TimerBarProps) {
  const remaining = useRemainingSeconds(phaseEndsAt, clockOffsetMs);
  if (remaining === null) return null;

  const pct = totalDurationSec > 0 ? Math.min(100, Math.max(0, (remaining / totalDurationSec) * 100)) : 0;
  const urgent = remaining <= 10;

  return (
    <div className="flex items-center gap-3 min-w-0">
      <div className="flex items-center gap-1.5 shrink-0">
        <Clock className={`w-4 h-4 ${urgent ? 'text-rose-400' : 'text-[#38BDF8]'}`} aria-hidden="true" />
        <span
          className={`font-mono text-sm font-semibold tabular-nums ${
            urgent ? 'text-rose-400' : 'text-[#F1F5FF]'
          }`}
        >
          {remaining}s
        </span>
      </div>
      <div className="hidden sm:block w-28 md:w-36 h-1.5 bg-white/10 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-transform duration-300 origin-left ${
            urgent
              ? 'bg-rose-500'
              : 'bg-gradient-to-r from-[#7C3AED] to-[#38BDF8]'
          }`}
          style={{ transform: `scaleX(${pct / 100})` }}
        />
      </div>
      {label && <span className="hidden lg:inline text-xs text-slate-400 whitespace-nowrap">{label}</span>}
    </div>
  );
}
