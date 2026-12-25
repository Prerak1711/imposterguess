import { useMemo, useState } from 'react';
import { ArrowLeft, Check, Crown, Lock, Search, ShieldCheck, Sparkles } from 'lucide-react';
import {
  AVATAR_OPTIONS,
  EMBLEM_CATEGORIES,
  getAvatarById,
  type AvatarOption,
  type EmblemCategory,
  type EmblemRarity,
} from '../game/avatars';
import { sound } from '../utils/sound';
import { AvatarGlyph } from './AvatarGlyph';

interface EmblemCollectionScreenProps {
  equippedAvatarId: string;
  username?: string;
  inLobby?: boolean;
  onSelectAvatar: (avatarId: string) => void;
  onBack: () => void;
}

const RARITY_STYLE: Record<EmblemRarity, { text: string; dot: string; border: string; bg: string }> = {
  Common: {
    text: 'text-slate-300',
    dot: 'bg-slate-400',
    border: 'border-slate-500/35',
    bg: 'bg-slate-800/40',
  },
  Uncommon: {
    text: 'text-[#C4B5FD]',
    dot: 'bg-[#A78BFA]',
    border: 'border-[#7C3AED]/45',
    bg: 'bg-[#4C1D95]/30',
  },
  Rare: {
    text: 'text-[#7DD3FC]',
    dot: 'bg-[#38BDF8]',
    border: 'border-[#38BDF8]/45',
    bg: 'bg-[#0C4A6E]/30',
  },
  Legendary: {
    text: 'text-[#F3D37A]',
    dot: 'bg-[#F3D37A]',
    border: 'border-[#D4AF37]/55',
    bg: 'bg-[#78350F]/30',
  },
};

export function EmblemCollectionScreen({
  equippedAvatarId,
  username,
  inLobby = false,
  onSelectAvatar,
  onBack,
}: EmblemCollectionScreenProps) {
  const [category, setCategory] = useState<EmblemCategory | 'All'>('All');
  const [search, setSearch] = useState('');
  const [unlockedOnly, setUnlockedOnly] = useState(false);
  const [previewId, setPreviewId] = useState<string>(equippedAvatarId);
  const [justEquippedId, setJustEquippedId] = useState<string | null>(null);

  const previewAvatar: AvatarOption = getAvatarById(previewId);
  const equippedAvatar: AvatarOption = getAvatarById(equippedAvatarId);
  const unlockedCount = useMemo(() => AVATAR_OPTIONS.filter((a) => !a.locked).length, []);
  const previewRarity = RARITY_STYLE[previewAvatar.rarity];

  const displayName = useMemo(() => {
    const clean = username?.trim();
    if (clean) return clean;
    try {
      const saved = window.localStorage.getItem('gtwi_last_name')?.trim();
      if (saved) return saved;
    } catch {
      // ignore
    }
    return 'Agent';
  }, [username]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return AVATAR_OPTIONS.filter((item) => {
      if (category !== 'All' && item.category !== category) return false;
      if (unlockedOnly && item.locked) return false;
      if (q) {
        return (
          item.label.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q) ||
          item.rarity.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [category, search, unlockedOnly]);

  const handleEquip = () => {
    if (previewAvatar.locked) return;
    sound.decryptReveal();
    onSelectAvatar(previewAvatar.id);
    setJustEquippedId(previewAvatar.id);
    window.setTimeout(() => {
      setJustEquippedId((prev) => (prev === previewAvatar.id ? null : prev));
    }, 1800);
  };

  const isPreviewEquipped = previewAvatar.id === equippedAvatar.id;

  return (
    <main className="relative min-h-screen bg-[#090B14] text-[#F1F5FF] overflow-x-hidden">
      {/* Subtle atmospheric royal purple & gold glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_75%_45%_at_50%_0%,rgba(91,33,182,0.22),transparent_65%),radial-gradient(ellipse_55%_40%_at_90%_90%,rgba(212,175,55,0.08),transparent_68%)]"
      />

      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 py-7 sm:py-10 space-y-6 animate-fade-rise">
        {/* Top bar */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => {
              sound.click();
              onBack();
            }}
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-300 hover:text-white transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>{inLobby ? 'Back to lobby' : 'Back'}</span>
          </button>

          <div className="flex items-center gap-2.5 text-xs font-mono text-[#F3D37A]/90">
            <Sparkles className="w-3.5 h-3.5 text-[#D4AF37]" aria-hidden="true" />
            <span className="tabular-nums">
              {unlockedCount} / {AVATAR_OPTIONS.length} unlocked
            </span>
          </div>
        </div>

        {/* Heading */}
        <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-white/10">
          <div>
            <div className="font-mono text-[11px] tracking-[0.26em] text-[#D4AF37]/85 uppercase">
              Agent Identity Vault
            </div>
            <h1 className="mt-1.5 font-display font-bold text-3xl sm:text-4xl text-[#F8FAFF] tracking-tight">
              Emblem Collection
            </h1>
            <p className="mt-1.5 text-sm text-slate-400 max-w-xl">
              Preview illustrated gaming crests and equip your signature emblem across lobbies, clues, votes, and the leaderboard.
            </p>
          </div>

          <div className="flex items-center gap-3 px-4 py-2.5 rounded-xl border border-[#D4AF37]/35 bg-[#111526]/90 self-start">
            <AvatarGlyph avatarId={equippedAvatar.id} size="sm" showGlow />
            <div className="leading-tight">
              <div className="text-[10px] font-mono tracking-[0.16em] text-[#D4AF37]/85 uppercase">
                Equipped
              </div>
              <div className="text-sm font-semibold text-[#F8FAFF]">{equippedAvatar.label}</div>
            </div>
          </div>
        </header>

        {/* Main layout: Preview panel + Filterable emblem grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Preview Dossier (shows first on mobile so preview is immediate, sticky right on desktop) */}
          <aside className="lg:col-span-4 lg:order-2 lg:sticky lg:top-6">
            <section
              aria-label="Emblem preview"
              className={`rounded-2xl border p-6 space-y-5 bg-gradient-to-b from-[#151831]/95 via-[#0E1122]/95 to-[#090B14]/98 shadow-2xl ${
                previewAvatar.rarity === 'Legendary'
                  ? 'border-[#D4AF37]/55 shadow-[0_0_48px_-16px_rgba(212,175,55,0.45)]'
                  : 'border-[#7C3AED]/40 shadow-[0_0_44px_-16px_rgba(124,58,237,0.45)]'
              }`}
            >
              {/* Large Crest Preview */}
              <div className="relative flex flex-col items-center justify-center py-6 rounded-xl border border-white/[0.06] bg-[#090B14]/70 overflow-hidden">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute w-40 h-40 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(124,58,237,0.28),transparent_70%)] blur-2xl"
                />
                <AvatarGlyph
                  avatarId={previewAvatar.id}
                  size="xl"
                  locked={previewAvatar.locked}
                  showGlow
                  className="relative"
                />
                {previewAvatar.locked && (
                  <div className="relative mt-3 inline-flex items-center gap-1.5 text-[11px] font-mono tracking-[0.14em] text-[#F3D37A] uppercase">
                    <Lock className="w-3 h-3" aria-hidden="true" />
                    <span>Future Reward</span>
                  </div>
                )}
              </div>

              {/* Metadata */}
              <div className="space-y-2.5 text-center">
                <div className="flex items-center justify-center gap-2">
                  {previewAvatar.category !== previewAvatar.rarity && (
                    <>
                      <span className="text-xs font-mono tracking-[0.16em] text-slate-400 uppercase">
                        {previewAvatar.category}
                      </span>
                      <span className="text-slate-600" aria-hidden="true">·</span>
                    </>
                  )}
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md border text-[10px] font-mono font-semibold tracking-[0.14em] uppercase ${previewRarity.border} ${previewRarity.bg} ${previewRarity.text}`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${previewRarity.dot}`} />
                    <span>{previewAvatar.rarity}</span>
                  </span>
                </div>

                <h2 className="font-display font-bold text-2xl text-[#F8FAFF] tracking-tight">
                  {previewAvatar.label}
                </h2>
                <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                  {previewAvatar.tagline}
                </p>
              </div>

              {/* Live In-Game Identity Preview */}
              <div className="rounded-xl border border-white/10 bg-[#0B0E1A] px-4 py-3 space-y-1.5">
                <div className="text-[10px] font-mono tracking-[0.18em] text-slate-500 uppercase">
                  In-game preview
                </div>
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <AvatarGlyph
                      avatarId={previewAvatar.id}
                      size="md"
                      locked={previewAvatar.locked}
                      showGlow={!previewAvatar.locked}
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-semibold text-sm text-[#F8FAFF] truncate">
                          {displayName}
                        </span>
                        <Crown className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" aria-hidden="true" />
                      </div>
                      <div className="text-xs text-emerald-300">Ready · Signal clear</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Action button */}
              {previewAvatar.locked ? (
                <div className="space-y-3">
                  <div className="rounded-xl border border-[#D4AF37]/30 bg-[#1B142C]/70 px-4 py-3 text-center">
                    <div className="text-[10px] font-mono tracking-[0.16em] text-[#F3D37A] uppercase mb-1">
                      How to unlock
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {previewAvatar.unlockRequirement ?? 'Complete special challenges in future seasons.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled
                    className="w-full h-12 rounded-xl border border-white/10 bg-[#111526] text-slate-400 font-semibold text-xs tracking-[0.18em] uppercase inline-flex items-center justify-center gap-2 cursor-not-allowed"
                  >
                    <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Locked Reward</span>
                  </button>
                </div>
              ) : isPreviewEquipped ? (
                <div className="w-full h-12 rounded-xl border border-[#D4AF37]/60 bg-[#1F1738] text-[#F3D37A] font-semibold text-xs tracking-[0.18em] uppercase inline-flex items-center justify-center gap-2 shadow-[0_0_24px_-8px_rgba(212,175,55,0.55)]">
                  <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                  <span>{justEquippedId === previewAvatar.id ? 'Emblem Saved!' : 'Currently Equipped'}</span>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleEquip}
                  className="btn-classified relative overflow-hidden w-full h-12 rounded-xl border border-[#D4AF37]/75 bg-gradient-to-b from-[#7C3AED] to-[#5B21B6] hover:from-[#8B5CF6] hover:to-[#6D28D9] text-[#F8FAFF] font-semibold text-xs sm:text-sm tracking-[0.18em] uppercase shadow-[0_0_28px_-8px_rgba(124,58,237,0.8)] transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F3D37A]"
                >
                  <span
                    aria-hidden="true"
                    className="btn-classified-sheen pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-[#F3D37A]/25 to-transparent -translate-x-full"
                  />
                  <span className="relative">Equip Emblem</span>
                </button>
              )}
            </section>
          </aside>

          {/* Filter controls + Emblem Grid */}
          <div className="lg:col-span-8 lg:order-1 space-y-5">
            {/* Search & toggle row */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-xs">
                <Search
                  className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search emblems..."
                  aria-label="Search emblems"
                  className="w-full h-10 pl-9 pr-3 rounded-xl bg-[#111526] border border-white/12 text-sm text-[#F1F5FF] placeholder:text-slate-500 focus:outline-none focus:border-[#D4AF37]/70"
                />
              </div>

              <label className="inline-flex items-center gap-2.5 text-xs sm:text-sm text-slate-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={unlockedOnly}
                  onChange={(e) => setUnlockedOnly(e.target.checked)}
                  className="sr-only peer"
                />
                <span
                  aria-hidden="true"
                  className="w-4 h-4 rounded border border-white/25 bg-[#111526] flex items-center justify-center peer-checked:bg-[#7C3AED] peer-checked:border-[#A78BFA] peer-focus-visible:ring-2 peer-focus-visible:ring-[#F3D37A] transition-colors"
                >
                  {unlockedOnly && <Check className="w-3 h-3 text-white stroke-[3]" />}
                </span>
                <span>Show unlocked only ({unlockedCount})</span>
              </label>
            </div>

            {/* Category filter bar */}
            <div
              role="tablist"
              aria-label="Emblem categories"
              className="flex flex-wrap gap-2"
            >
              {(['All', ...EMBLEM_CATEGORIES] as const).map((cat) => {
                const active = category === cat;
                const count =
                  cat === 'All'
                    ? AVATAR_OPTIONS.length
                    : AVATAR_OPTIONS.filter((a) => a.category === cat).length;
                return (
                  <button
                    key={cat}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      sound.click();
                      setCategory(cat);
                    }}
                    className={`h-9 px-3.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                      active
                        ? 'border-[#D4AF37]/70 bg-[#2E1065]/75 text-[#F8FAFF] shadow-[0_0_18px_-6px_rgba(212,175,55,0.45)]'
                        : 'border-white/10 bg-[#111526]/80 text-slate-400 hover:text-white hover:border-white/25'
                    }`}
                  >
                    <span>{cat}</span>
                    <span className="text-[10px] font-mono opacity-65">{count}</span>
                  </button>
                );
              })}
            </div>

            {/* Emblem Grid */}
            {filtered.length === 0 ? (
              <div className="rounded-2xl border border-white/10 bg-[#111526]/70 py-14 px-6 text-center space-y-2">
                <p className="font-display font-semibold text-lg text-[#F1F5FF]">No matching emblems</p>
                <p className="text-sm text-slate-400">Try clearing your search or choosing another category.</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {filtered.map((emblem) => {
                  const isEquipped = emblem.id === equippedAvatar.id;
                  const isPreviewed = emblem.id === previewAvatar.id;
                  const rarity = RARITY_STYLE[emblem.rarity];
                  return (
                    <button
                      key={emblem.id}
                      type="button"
                      onClick={() => {
                        sound.click();
                        setPreviewId(emblem.id);
                      }}
                      aria-label={`Preview ${emblem.label} emblem${isEquipped ? ' (currently equipped)' : emblem.locked ? ' (locked reward)' : ''}`}
                      aria-pressed={isPreviewed}
                      className={`group relative rounded-xl p-3.5 border flex flex-col items-center text-center gap-2.5 transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F3D37A] ${
                        isEquipped
                          ? 'border-[#F3D37A] bg-gradient-to-b from-[#231842] to-[#111526] shadow-[0_0_24px_-6px_rgba(243,211,122,0.58),inset_0_0_16px_rgba(124,58,237,0.22)]'
                          : isPreviewed
                            ? 'border-[#A78BFA] bg-[#191D38] shadow-[0_0_22px_-8px_rgba(124,58,237,0.7)]'
                            : 'border-white/10 bg-[#111526]/85 hover:border-[#7C3AED]/55 hover:bg-[#161B33]'
                      }`}
                    >
                      {/* Equipped / Locked tiny corner indicator */}
                      {isEquipped && (
                        <span
                          aria-hidden="true"
                          className="absolute top-2 right-2 w-5 h-5 rounded-md bg-[#D4AF37] text-[#090B14] flex items-center justify-center shadow"
                        >
                          <Check className="w-3 h-3 stroke-[3]" />
                        </span>
                      )}
                      {!isEquipped && emblem.locked && (
                        <span
                          aria-hidden="true"
                          className="absolute top-2 right-2 w-5 h-5 rounded-md bg-[#090B14]/90 border border-[#D4AF37]/40 text-[#F3D37A] flex items-center justify-center"
                        >
                          <Lock className="w-2.5 h-2.5" />
                        </span>
                      )}

                      <AvatarGlyph
                        avatarId={emblem.id}
                        size="lg"
                        locked={emblem.locked}
                        showGlow={isEquipped || isPreviewed || emblem.rarity === 'Legendary'}
                        className="transition-transform duration-200 group-hover:scale-105"
                      />

                      <div className="min-w-0 w-full">
                        <div className="text-xs font-semibold text-[#F8FAFF] truncate">
                          {emblem.label}
                        </div>
                        <div className="mt-1 flex items-center justify-center gap-1.5">
                          <span className={`w-1.5 h-1.5 rounded-full ${rarity.dot}`} />
                          <span className={`text-[10px] font-mono uppercase tracking-[0.08em] ${rarity.text}`}>
                            {emblem.rarity}
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
