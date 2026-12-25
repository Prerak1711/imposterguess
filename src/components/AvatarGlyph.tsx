import { useId } from 'react';
import { getAvatarById, type EmblemRarity, type EmblemShape } from '../game/avatars';
import { renderEmblemArt } from './emblemArt';

interface AvatarGlyphProps {
  avatarId?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  locked?: boolean;
  showGlow?: boolean;
}

const SIZE_CLASSES: Record<NonNullable<AvatarGlyphProps['size']>, string> = {
  sm: 'w-8 h-8',
  md: 'w-11 h-11',
  lg: 'w-14 h-14',
  xl: 'w-24 h-24 sm:w-28 sm:h-28',
};

const RARITY_GLOW: Record<EmblemRarity, string> = {
  Common: 'drop-shadow-[0_0_6px_rgba(167,139,250,0.22)]',
  Uncommon: 'drop-shadow-[0_0_10px_rgba(124,58,237,0.34)]',
  Rare: 'drop-shadow-[0_0_12px_rgba(168,85,247,0.52)]',
  Legendary: 'drop-shadow-[0_0_16px_rgba(243,211,122,0.58)]',
};

function getShapePath(shape: EmblemShape, inset = 2.5): string {
  if (shape === 'circle') {
    const r = 24 - inset;
    return `M 24 ${24 - r} A ${r} ${r} 0 1 1 24 ${24 + r} A ${r} ${r} 0 1 1 24 ${24 - r} Z`;
  }
  if (shape === 'hex') {
    const r = 24 - inset;
    const dx = Math.round(r * 0.866 * 10) / 10;
    const dy = Math.round(r * 0.5 * 10) / 10;
    return `M 24 ${24 - r} L ${24 + dx} ${24 - dy} L ${24 + dx} ${24 + dy} L 24 ${24 + r} L ${24 - dx} ${24 + dy} L ${24 - dx} ${24 - dy} Z`;
  }
  if (shape === 'shield') {
    const l = inset + 2;
    const r = 48 - inset - 2;
    const t = inset + 0.5;
    const b = 48 - inset;
    return `M ${l} ${t + 5} L 24 ${t} L ${r} ${t + 5} L ${r} 24.5 C ${r} 35 33 41.5 24 ${b} C 15 41.5 ${l} 35 ${l} 24.5 Z`;
  }
  // rounded square crest
  const min = inset;
  const max = 48 - inset;
  const rad = 11;
  return `M ${min + rad} ${min} H ${max - rad} Q ${max} ${min} ${max} ${min + rad} V ${max - rad} Q ${max} ${max} ${max - rad} ${max} H ${min + rad} Q ${min} ${max} ${min} ${max - rad} V ${min + rad} Q ${min} ${min} ${min + rad} ${min} Z`;
}

function getFrameStops(rarity: EmblemRarity, ringColor: string): [string, string, string] {
  if (rarity === 'Legendary') return ['#FEF08A', '#D4AF37', '#9333EA'];
  if (rarity === 'Rare') return ['#F3D37A', '#A855F7', '#38BDF8'];
  if (rarity === 'Uncommon') return [ringColor, '#7C3AED', '#475569'];
  return [ringColor, 'rgba(255,255,255,0.28)', 'rgba(148,163,255,0.22)'];
}

export function AvatarGlyph({
  avatarId,
  size = 'md',
  className = '',
  locked = false,
  showGlow = false,
}: AvatarGlyphProps) {
  const uid = useId().replace(/:/g, '');
  const avatar = getAvatarById(avatarId);
  const bgId = `bg-${uid}`;
  const frameId = `fr-${uid}`;
  const shineId = `sh-${uid}`;
  const clipId = `cl-${uid}`;

  const outerPath = getShapePath(avatar.shape, 2);
  const innerPath = getShapePath(avatar.shape, 4.6);
  const [f0, f1, f2] = getFrameStops(avatar.rarity, avatar.ring);
  const frameWidth = avatar.rarity === 'Legendary' ? 2.4 : avatar.rarity === 'Rare' ? 2.1 : 1.75;

  return (
    <div
      className={`shrink-0 inline-flex items-center justify-center ${SIZE_CLASSES[size]} ${
        showGlow && !locked ? RARITY_GLOW[avatar.rarity] : ''
      } ${locked ? 'opacity-55 grayscale-[0.55]' : ''} ${className}`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 48 48" className="w-full h-full overflow-visible">
        <defs>
          <linearGradient id={bgId} x1="4" y1="4" x2="44" y2="44" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={avatar.bgFrom} />
            <stop offset="100%" stopColor={avatar.bgTo} />
          </linearGradient>
          <linearGradient id={frameId} x1="2" y1="2" x2="46" y2="46" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={f0} />
            <stop offset="52%" stopColor={f1} />
            <stop offset="100%" stopColor={f2} />
          </linearGradient>
          <linearGradient id={shineId} x1="24" y1="2" x2="24" y2="26" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.2" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>
          <clipPath id={clipId}>
            <path d={outerPath} />
          </clipPath>
        </defs>

        {/* Badge fill */}
        <path d={outerPath} fill={`url(#${bgId})`} />

        {/* Subtle glossy top sheen & bespoke artwork clipped inside badge */}
        <g clipPath={`url(#${clipId})`}>
          <ellipse cx="24" cy="8" rx="22" ry="13" fill={`url(#${shineId})`} />
          <circle cx="24" cy="24" r="14" fill={avatar.accentSoft} fillOpacity="0.16" />
          {renderEmblemArt(avatar.art, { accent: avatar.accent, soft: avatar.accentSoft })}
        </g>

        {/* Inner metallic pinstripe on Rare / Legendary emblems */}
        {(avatar.rarity === 'Rare' || avatar.rarity === 'Legendary') && (
          <path
            d={innerPath}
            fill="none"
            stroke={avatar.rarity === 'Legendary' ? '#FDE68A' : '#E9D5FF'}
            strokeOpacity="0.32"
            strokeWidth="0.9"
          />
        )}

        {/* Outer metallic bevel frame */}
        <path d={outerPath} fill="none" stroke={`url(#${frameId})`} strokeWidth={frameWidth} />
      </svg>
    </div>
  );
}
