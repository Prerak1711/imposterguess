import { Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';

interface SecretWordPeekProps {
  word: string | null;
  category?: string | null;
}

export function SecretWordPeek({ word, category }: SecretWordPeekProps) {
  const [visible, setVisible] = useState(false);
  if (!word) return null;

  return (
    <div className="inline-flex items-center gap-3 rounded-xl border border-white/12 bg-[#111526] px-4 py-2.5">
      <div className="min-w-0">
        <div className="text-xs text-slate-400">
          Your secret word{category ? ` · ${category}` : ''}
        </div>
        <div className="mt-0.5 font-display font-bold text-lg tracking-wide text-[#F8FAFF] min-w-[120px]">
          {visible ? word : '••••••••'}
        </div>
      </div>
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        className="h-9 px-3 rounded-lg border border-white/12 bg-[#090B14] text-xs font-medium text-slate-200 hover:text-white hover:border-[#7C3AED]/60 inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
        aria-pressed={visible}
        aria-label={visible ? 'Hide your secret word' : 'Reveal your secret word'}
      >
        {visible ? (
          <>
            <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Hide</span>
          </>
        ) : (
          <>
            <Eye className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Peek</span>
          </>
        )}
      </button>
    </div>
  );
}
