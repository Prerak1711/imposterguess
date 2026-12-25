export type EmblemCategory =
  | 'Mystery'
  | 'Royal'
  | 'Animals'
  | 'Legendary'
  | 'Detective'
  | 'Dark'
  | 'Funny';

export type EmblemRarity = 'Common' | 'Uncommon' | 'Rare' | 'Legendary';

export type EmblemShape = 'rounded' | 'circle' | 'shield' | 'hex';

export type EmblemArtKey =
  // Mystery (6)
  | 'watcher'
  | 'eclipse'
  | 'cipher'
  | 'prism'
  | 'oracle'
  | 'quantum-sphinx'
  // Royal (5)
  | 'regent'
  | 'sovereign'
  | 'empress'
  | 'chalice'
  | 'gilded-valkyrie'
  // Animals (6)
  | 'night-fox'
  | 'silver-wolf'
  | 'midnight-raven'
  | 'shadow-owl'
  | 'crimson-viper'
  | 'obsidian-lion'
  // Detective (5)
  | 'sleuth'
  | 'noir-trench'
  | 'loupe'
  | 'fingerprint'
  | 'dossier'
  // Dark (5)
  | 'iron-skull'
  | 'blood-bat'
  | 'grim-hood'
  | 'ember-imp'
  | 'plague-doctor'
  // Funny (5)
  | 'cheeky-jester'
  | 'cool-duck'
  | 'monocle-cat'
  | 'glitch-goblin'
  | 'party-ghost'
  // Legendary (6)
  | 'starlight-stag'
  | 'astral-phoenix'
  | 'void-dragon'
  | 'solar-griffin'
  | 'crowned-monarch'
  | 'abyssal-knight';

export interface AvatarOption {
  id: string;
  label: string;
  category: EmblemCategory;
  rarity: EmblemRarity;
  shape: EmblemShape;
  bgFrom: string;
  bgTo: string;
  accent: string;
  accentSoft: string;
  ring: string;
  art: EmblemArtKey;
  tagline: string;
  locked?: boolean;
  unlockRequirement?: string;
}

export const EMBLEM_CATEGORIES: EmblemCategory[] = [
  'Mystery',
  'Royal',
  'Animals',
  'Legendary',
  'Detective',
  'Dark',
  'Funny',
];

export const DEFAULT_AVATAR_ID = 'violet-eye';
export const AVATAR_STORAGE_KEY = 'gtwi_last_avatar';

/**
 * 38 bespoke illustrated player emblems across 7 categories.
 * 30 emblems are unlocked and selectable immediately (including the legacy
 * starter IDs so existing saved profiles and leaderboard entries keep working).
 * 8 Rare / Legendary emblems serve as future progression rewards.
 */
export const AVATAR_OPTIONS: AvatarOption[] = [
  // ── MYSTERY (6: 5 unlocked, 1 Rare locked) ─────────────────────────────
  {
    id: 'violet-eye',
    label: 'Watcher',
    category: 'Mystery',
    rarity: 'Common',
    shape: 'rounded',
    bgFrom: '#2E1065',
    bgTo: '#0F172A',
    accent: '#C4B5FD',
    accentSoft: '#7C3AED',
    ring: '#A78BFA',
    art: 'watcher',
    tagline: 'Nothing escapes a quiet glance across the room.',
  },
  {
    id: 'indigo-crescent',
    label: 'Eclipse',
    category: 'Mystery',
    rarity: 'Uncommon',
    shape: 'circle',
    bgFrom: '#1E1B4B',
    bgTo: '#3B0764',
    accent: '#F3D37A',
    accentSoft: '#818CF8',
    ring: '#C4B5FD',
    art: 'eclipse',
    tagline: 'Hides in plain sight between two half-truths.',
  },
  {
    id: 'slate-compass',
    label: 'Cipher',
    category: 'Mystery',
    rarity: 'Common',
    shape: 'hex',
    bgFrom: '#0F172A',
    bgTo: '#1E3A8A',
    accent: '#7DD3FC',
    accentSoft: '#3B82F6',
    ring: '#93C5FD',
    art: 'cipher',
    tagline: 'Reads the subtle drift behind every single clue.',
  },
  {
    id: 'orchid-prism',
    label: 'Prism',
    category: 'Mystery',
    rarity: 'Uncommon',
    shape: 'rounded',
    bgFrom: '#4A044E',
    bgTo: '#1E1B4B',
    accent: '#F0ABFC',
    accentSoft: '#9333EA',
    ring: '#D8B4FE',
    art: 'prism',
    tagline: 'Splits one careless word into seven suspicions.',
  },
  {
    id: 'dusk-orbit',
    label: 'Oracle',
    category: 'Mystery',
    rarity: 'Rare',
    shape: 'circle',
    bgFrom: '#1E1B4B',
    bgTo: '#0C4A6E',
    accent: '#FDE68A',
    accentSoft: '#38BDF8',
    ring: '#7DD3FC',
    art: 'oracle',
    tagline: 'Knows the vote tally before the timer runs dry.',
  },
  {
    id: 'quantum-sphinx',
    label: 'Quantum Sphinx',
    category: 'Mystery',
    rarity: 'Rare',
    shape: 'shield',
    bgFrom: '#2E1065',
    bgTo: '#172554',
    accent: '#F3D37A',
    accentSoft: '#38BDF8',
    ring: '#D4AF37',
    art: 'quantum-sphinx',
    tagline: 'Speaks solely in riddles nobody dares to copy.',
    locked: true,
    unlockRequirement: 'Win 10 rounds without revealing a direct hint',
  },

  // ── ROYAL (5: 4 unlocked, 1 Rare locked) ───────────────────────────────
  {
    id: 'plum-crown',
    label: 'Regent',
    category: 'Royal',
    rarity: 'Uncommon',
    shape: 'shield',
    bgFrom: '#3B0764',
    bgTo: '#111827',
    accent: '#F3D37A',
    accentSoft: '#A855F7',
    ring: '#D4AF37',
    art: 'regent',
    tagline: 'Rules the table with poised silence and sharp timing.',
  },
  {
    id: 'cobalt-diamond',
    label: 'Sovereign',
    category: 'Royal',
    rarity: 'Common',
    shape: 'shield',
    bgFrom: '#172554',
    bgTo: '#1E1B4B',
    accent: '#93C5FD',
    accentSoft: '#38BDF8',
    ring: '#60A5FA',
    art: 'sovereign',
    tagline: 'Forged from cold logic and unshakable composure.',
  },
  {
    id: 'royal-empress',
    label: 'Empress',
    category: 'Royal',
    rarity: 'Rare',
    shape: 'shield',
    bgFrom: '#581C87',
    bgTo: '#31102F',
    accent: '#F9A8D4',
    accentSoft: '#D4AF37',
    ring: '#F3D37A',
    art: 'empress',
    tagline: 'Commands every alliance with a single raised brow.',
  },
  {
    id: 'amber-star',
    label: 'Gilded Chalice',
    category: 'Royal',
    rarity: 'Uncommon',
    shape: 'rounded',
    bgFrom: '#451A03',
    bgTo: '#1F1033',
    accent: '#FDE68A',
    accentSoft: '#D97706',
    ring: '#F59E0B',
    art: 'chalice',
    tagline: 'Toasts to flawless reads and dramatic reveals.',
  },
  {
    id: 'gilded-valkyrie',
    label: 'Gilded Valkyrie',
    category: 'Royal',
    rarity: 'Rare',
    shape: 'shield',
    bgFrom: '#3B0764',
    bgTo: '#451A03',
    accent: '#FDE68A',
    accentSoft: '#D4AF37',
    ring: '#F3D37A',
    art: 'gilded-valkyrie',
    tagline: 'Guardian of the crown when the final guess drops.',
    locked: true,
    unlockRequirement: 'Reach Top 5 on the global leaderboard',
  },

  // ── ANIMALS (6: all unlocked) ──────────────────────────────────────────
  {
    id: 'night-fox',
    label: 'Night Fox',
    category: 'Animals',
    rarity: 'Common',
    shape: 'rounded',
    bgFrom: '#431407',
    bgTo: '#1E1B4B',
    accent: '#FDBA74',
    accentSoft: '#EA580C',
    ring: '#FB923C',
    art: 'night-fox',
    tagline: 'Clever enough to slip past the sharpest vote.',
  },
  {
    id: 'silver-wolf',
    label: 'Silver Wolf',
    category: 'Animals',
    rarity: 'Uncommon',
    shape: 'shield',
    bgFrom: '#1E293B',
    bgTo: '#0F172A',
    accent: '#E2E8F0',
    accentSoft: '#64748B',
    ring: '#94A3B8',
    art: 'silver-wolf',
    tagline: 'Hunts inconsistencies right alongside the pack.',
  },
  {
    id: 'midnight-raven',
    label: 'Midnight Raven',
    category: 'Animals',
    rarity: 'Uncommon',
    shape: 'hex',
    bgFrom: '#1E1B4B',
    bgTo: '#09090B',
    accent: '#C4B5FD',
    accentSoft: '#6366F1',
    ring: '#818CF8',
    art: 'midnight-raven',
    tagline: 'Never forgets a clue spoken two rounds ago.',
  },
  {
    id: 'shadow-owl',
    label: 'Shadow Owl',
    category: 'Animals',
    rarity: 'Common',
    shape: 'circle',
    bgFrom: '#2E1065',
    bgTo: '#1E293B',
    accent: '#FDE68A',
    accentSoft: '#A78BFA',
    ring: '#D4AF37',
    art: 'shadow-owl',
    tagline: 'Watches quietly while everyone talks themselves in.',
  },
  {
    id: 'emerald-hex',
    label: 'Emerald Viper',
    category: 'Animals',
    rarity: 'Rare',
    shape: 'hex',
    bgFrom: '#022C22',
    bgTo: '#0F172A',
    accent: '#6EE7B7',
    accentSoft: '#10B981',
    ring: '#34D399',
    art: 'crimson-viper',
    tagline: 'Waits for the exact second to flip the room.',
  },
  {
    id: 'obsidian-lion',
    label: 'Obsidian Lion',
    category: 'Animals',
    rarity: 'Rare',
    shape: 'shield',
    bgFrom: '#1C1917',
    bgTo: '#3B0764',
    accent: '#F3D37A',
    accentSoft: '#D4AF37',
    ring: '#EAB308',
    art: 'obsidian-lion',
    tagline: 'Calm authority with a golden mane of courage.',
  },

  // ── DETECTIVE (5: all unlocked) ────────────────────────────────────────
  {
    id: 'detective-sleuth',
    label: 'Sleuth',
    category: 'Detective',
    rarity: 'Common',
    shape: 'rounded',
    bgFrom: '#1F2937',
    bgTo: '#0C0A09',
    accent: '#FDE68A',
    accentSoft: '#D4AF37',
    ring: '#D4AF37',
    art: 'sleuth',
    tagline: 'Classic trench coat instincts for tricky clues.',
  },
  {
    id: 'noir-trench',
    label: 'Noir Agent',
    category: 'Detective',
    rarity: 'Uncommon',
    shape: 'shield',
    bgFrom: '#18181B',
    bgTo: '#2E1065',
    accent: '#E9D5FF',
    accentSoft: '#7C3AED',
    ring: '#A78BFA',
    art: 'noir-trench',
    tagline: 'Spots the lone shadow inside a bright room.',
  },
  {
    id: 'teal-wave',
    label: 'Case Loupe',
    category: 'Detective',
    rarity: 'Common',
    shape: 'circle',
    bgFrom: '#042F2E',
    bgTo: '#0F172A',
    accent: '#67E8F9',
    accentSoft: '#06B6D4',
    ring: '#22D3EE',
    art: 'loupe',
    tagline: 'Zooms straight in on the slightest slip of tongue.',
  },
  {
    id: 'fingerprint-key',
    label: 'Evidence Key',
    category: 'Detective',
    rarity: 'Uncommon',
    shape: 'hex',
    bgFrom: '#1E1B4B',
    bgTo: '#111827',
    accent: '#93C5FD',
    accentSoft: '#6366F1',
    ring: '#818CF8',
    art: 'fingerprint',
    tagline: 'Connects scattered hints into an airtight case.',
  },
  {
    id: 'midnight-dossier',
    label: 'Classified File',
    category: 'Detective',
    rarity: 'Rare',
    shape: 'rounded',
    bgFrom: '#1C1030',
    bgTo: '#090B14',
    accent: '#F3D37A',
    accentSoft: '#9333EA',
    ring: '#D4AF37',
    art: 'dossier',
    tagline: 'Top-secret instincts sealed under wax and gold.',
  },

  // ── DARK (5: 4 unlocked, 1 Rare locked) ────────────────────────────────
  {
    id: 'crimson-spade',
    label: 'Iron Skull',
    category: 'Dark',
    rarity: 'Uncommon',
    shape: 'shield',
    bgFrom: '#450A0A',
    bgTo: '#111827',
    accent: '#FDA4AF',
    accentSoft: '#BE123C',
    ring: '#FB7185',
    art: 'iron-skull',
    tagline: 'Ice-cold bluffs that leave suspects breathless.',
  },
  {
    id: 'blood-bat',
    label: 'Night Bat',
    category: 'Dark',
    rarity: 'Common',
    shape: 'circle',
    bgFrom: '#2E1065',
    bgTo: '#3B0764',
    accent: '#F0ABFC',
    accentSoft: '#9D174D',
    ring: '#E879F9',
    art: 'blood-bat',
    tagline: 'Glides silently over panicked table chatter.',
  },
  {
    id: 'grim-hood',
    label: 'Reaper',
    category: 'Dark',
    rarity: 'Rare',
    shape: 'shield',
    bgFrom: '#09090B',
    bgTo: '#312E81',
    accent: '#CBD5E1',
    accentSoft: '#6366F1',
    ring: '#94A3B8',
    art: 'grim-hood',
    tagline: 'Brings the final verdict when everyone guesses wrong.',
  },
  {
    id: 'flare-flame',
    label: 'Ember Imp',
    category: 'Dark',
    rarity: 'Uncommon',
    shape: 'rounded',
    bgFrom: '#431407',
    bgTo: '#3B0764',
    accent: '#FDBA74',
    accentSoft: '#EA580C',
    ring: '#F97316',
    art: 'ember-imp',
    tagline: 'Sparks lively chaos with suspiciously bold clues.',
  },
  {
    id: 'plague-doctor',
    label: 'Plague Mask',
    category: 'Dark',
    rarity: 'Rare',
    shape: 'shield',
    bgFrom: '#18181B',
    bgTo: '#1E1B4B',
    accent: '#F3D37A',
    accentSoft: '#7C3AED',
    ring: '#D4AF37',
    art: 'plague-doctor',
    tagline: 'A chilling silhouette reserved for ruthless tacticians.',
    locked: true,
    unlockRequirement: 'Survive 5 rounds as the Imposter',
  },

  // ── FUNNY (5: all unlocked) ────────────────────────────────────────────
  {
    id: 'cheeky-jester',
    label: 'Jester',
    category: 'Funny',
    rarity: 'Common',
    shape: 'rounded',
    bgFrom: '#4C1D95',
    bgTo: '#701A75',
    accent: '#FDE047',
    accentSoft: '#EC4899',
    ring: '#F472B6',
    art: 'cheeky-jester',
    tagline: 'Makes the room laugh while stealing the win.',
  },
  {
    id: 'cool-duck',
    label: 'Shades Duck',
    category: 'Funny',
    rarity: 'Common',
    shape: 'circle',
    bgFrom: '#0C4A6E',
    bgTo: '#1E3A8A',
    accent: '#FDE047',
    accentSoft: '#38BDF8',
    ring: '#7DD3FC',
    art: 'cool-duck',
    tagline: 'Zero stress, maximal style, questionable alibi.',
  },
  {
    id: 'monocle-cat',
    label: 'Lord Whiskers',
    category: 'Funny',
    rarity: 'Uncommon',
    shape: 'rounded',
    bgFrom: '#3B0764',
    bgTo: '#1F2937',
    accent: '#F3D37A',
    accentSoft: '#A78BFA',
    ring: '#D4AF37',
    art: 'monocle-cat',
    tagline: 'Finds your clue dreadfully suspicious, old sport.',
  },
  {
    id: 'glitch-goblin',
    label: 'Glitch Sprite',
    category: 'Funny',
    rarity: 'Uncommon',
    shape: 'hex',
    bgFrom: '#064E3B',
    bgTo: '#3B0764',
    accent: '#6EE7B7',
    accentSoft: '#A855F7',
    ring: '#34D399',
    art: 'glitch-goblin',
    tagline: 'Clearly totally innocent. Definitely not lagging.',
  },
  {
    id: 'party-ghost',
    label: 'Disguise Ghost',
    category: 'Funny',
    rarity: 'Common',
    shape: 'circle',
    bgFrom: '#312E81',
    bgTo: '#1E1B4B',
    accent: '#F8FAFF',
    accentSoft: '#C084FC',
    ring: '#DDD6FE',
    art: 'party-ghost',
    tagline: 'Pretending very hard to belong at the party.',
  },

  // ── LEGENDARY (6: 1 unlocked showcase + 5 Legendary/Rare rewards) ──────
  {
    id: 'starlight-stag',
    label: 'Starlight Stag',
    category: 'Legendary',
    rarity: 'Legendary',
    shape: 'shield',
    bgFrom: '#2E1065',
    bgTo: '#172554',
    accent: '#FDE68A',
    accentSoft: '#D4AF37',
    ring: '#F3D37A',
    art: 'starlight-stag',
    tagline: 'A gleaming crown of antlers forged in midnight gold.',
  },
  {
    id: 'astral-phoenix',
    label: 'Astral Phoenix',
    category: 'Legendary',
    rarity: 'Legendary',
    shape: 'shield',
    bgFrom: '#4A044E',
    bgTo: '#7C2D12',
    accent: '#FDE68A',
    accentSoft: '#F59E0B',
    ring: '#F3D37A',
    art: 'astral-phoenix',
    tagline: 'Rises straight back after a narrow vote scare.',
    locked: true,
    unlockRequirement: 'Steal 3 victories with the final word guess',
  },
  {
    id: 'void-dragon',
    label: 'Void Dragon',
    category: 'Legendary',
    rarity: 'Legendary',
    shape: 'hex',
    bgFrom: '#1E1B4B',
    bgTo: '#4C0519',
    accent: '#F3D37A',
    accentSoft: '#A855F7',
    ring: '#D4AF37',
    art: 'void-dragon',
    tagline: 'Mythic master of misdirection and gilded fire.',
    locked: true,
    unlockRequirement: 'Reach 500 total leaderboard points',
  },
  {
    id: 'solar-griffin',
    label: 'Solar Griffin',
    category: 'Legendary',
    rarity: 'Legendary',
    shape: 'shield',
    bgFrom: '#451A03',
    bgTo: '#2E1065',
    accent: '#FEF08A',
    accentSoft: '#D4AF37',
    ring: '#F3D37A',
    art: 'solar-griffin',
    tagline: 'Radiant crest awarded to unbeaten champions.',
    locked: true,
    unlockRequirement: 'Win 5 matches in a row',
  },
  {
    id: 'crowned-monarch',
    label: 'Grand Monarch',
    category: 'Legendary',
    rarity: 'Legendary',
    shape: 'shield',
    bgFrom: '#3B0764',
    bgTo: '#090B14',
    accent: '#FDE68A',
    accentSoft: '#D4AF37',
    ring: '#F3D37A',
    art: 'crowned-monarch',
    tagline: 'The supreme sovereign emblem of Word Imposter.',
    locked: true,
    unlockRequirement: 'Claim #1 on the leaderboard',
  },
  {
    id: 'abyssal-knight',
    label: 'Abyssal Knight',
    category: 'Legendary',
    rarity: 'Rare',
    shape: 'shield',
    bgFrom: '#0F172A',
    bgTo: '#3B0764',
    accent: '#C4B5FD',
    accentSoft: '#D4AF37',
    ring: '#D4AF37',
    art: 'abyssal-knight',
    tagline: 'Unbroken visor defending the secret guild.',
    locked: true,
    unlockRequirement: 'Cast 15 accurate imposter votes',
  },
];

export function getAvatarById(id?: string): AvatarOption {
  return AVATAR_OPTIONS.find((a) => a.id === id) ?? AVATAR_OPTIONS[0];
}

export function isAvatarSelectable(id?: string): boolean {
  const found = AVATAR_OPTIONS.find((a) => a.id === id);
  return Boolean(found && !found.locked);
}

export function getUnlockedAvatars(): AvatarOption[] {
  return AVATAR_OPTIONS.filter((a) => !a.locked);
}

export function readSavedAvatarId(): string {
  try {
    const saved = window.localStorage.getItem(AVATAR_STORAGE_KEY);
    if (saved && isAvatarSelectable(saved)) return saved;
  } catch {
    // ignore
  }
  return DEFAULT_AVATAR_ID;
}

export function saveAvatarId(id: string): void {
  if (!isAvatarSelectable(id)) return;
  try {
    window.localStorage.setItem(AVATAR_STORAGE_KEY, id);
  } catch {
    // ignore
  }
}
