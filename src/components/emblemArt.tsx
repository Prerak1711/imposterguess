import type { ReactNode } from 'react';
import type { EmblemArtKey } from '../game/avatars';

interface ArtProps {
  accent: string;
  soft: string;
}

/**
 * Multi-layered original vector illustrations for all 38 player emblems.
 * Crafted on a centered 48x48 badge canvas (safe illustration zone: x/y 9..39).
 * Zero emojis — every badge is an illustrated gaming crest.
 */
export function renderEmblemArt(art: EmblemArtKey, { accent, soft }: ArtProps): ReactNode {
  switch (art) {
    // ── MYSTERY ───────────────────────────────────────────────────────────
    case 'watcher':
      return (
        <g>
          <path d="M24 11c-5.6 0-10 4.4-10 10 0 3.7 2.1 7 5.2 8.7L17.4 38h13.2l-1.8-8.3C31.9 28 34 24.7 34 21c0-5.6-4.4-10-10-10z" fill={soft} fillOpacity="0.34" stroke={accent} strokeWidth="2" strokeLinejoin="round" />
          <path d="M18.2 21s2.6-3.2 5.8-3.2 5.8 3.2 5.8 3.2-2.6 3.2-5.8 3.2-5.8-3.2-5.8-3.2z" fill="#090B14" stroke={accent} strokeWidth="1.6" />
          <circle cx="24" cy="21" r="2" fill="#F3D37A" />
          <circle cx="24.7" cy="20.3" r="0.65" fill="#FFFFFF" />
        </g>
      );

    case 'eclipse':
      return (
        <g>
          <circle cx="24" cy="24" r="11.5" fill={accent} fillOpacity="0.14" stroke={accent} strokeWidth="1.6" strokeDasharray="2 3" />
          <circle cx="24" cy="24" r="8.2" fill="#090B14" stroke={accent} strokeWidth="2" />
          <path d="M27.5 16.7a7.5 7.5 0 0 1 0 14.6 8.2 8.2 0 1 0 0-14.6z" fill={accent} fillOpacity="0.72" />
          <path d="M32 14l0.9 2.4L35.3 17l-2.4 0.8L32 20.2l-0.8-2.4L28.8 17l2.4-0.6L32 14z" fill="#F3D37A" />
          <circle cx="15" cy="31" r="1.2" fill={soft} />
        </g>
      );

    case 'cipher':
      return (
        <g>
          <circle cx="24" cy="24" r="11" fill={soft} fillOpacity="0.2" stroke={accent} strokeWidth="2" />
          <circle cx="24" cy="24" r="6.8" fill="none" stroke={accent} strokeOpacity="0.45" strokeWidth="1.2" />
          <path d="M24 10.5v3M24 34.5v3M10.5 24h3M34.5 24h3" stroke={accent} strokeWidth="2" strokeLinecap="round" />
          <path d="M28.6 19.4l-2.8 6.8-6.8 2.8 2.8-6.8 6.8-2.8z" fill={accent} stroke="#090B14" strokeWidth="1.2" strokeLinejoin="round" />
          <circle cx="24" cy="24" r="1.7" fill="#090B14" />
        </g>
      );

    case 'prism':
      return (
        <g>
          <path d="M24 10.5l12.5 23H11.5L24 10.5z" fill={soft} fillOpacity="0.3" stroke={accent} strokeWidth="2" strokeLinejoin="round" />
          <path d="M24 10.5L18.5 33.5h11L24 10.5z" fill={accent} fillOpacity="0.24" />
          <path d="M10 21l8.8 2.5M29.2 22.5L38 19M30.5 25.5L38 26M31.5 28.5L37 31.5" stroke={accent} strokeWidth="1.5" strokeLinecap="round" strokeOpacity="0.85" />
          <circle cx="24" cy="24" r="2.2" fill="#F8FAFF" />
        </g>
      );

    case 'oracle':
      return (
        <g>
          <ellipse cx="24" cy="24" rx="13" ry="5.5" transform="rotate(-26 24 24)" fill="none" stroke={accent} strokeWidth="1.7" strokeOpacity="0.8" />
          <ellipse cx="24" cy="24" rx="13" ry="5.5" transform="rotate(26 24 24)" fill="none" stroke={soft} strokeWidth="1.5" strokeOpacity="0.7" />
          <circle cx="24" cy="24" r="6" fill="#090B14" stroke={accent} strokeWidth="2" />
          <path d="M24 19.5l1.3 3.2 3.2 1.3-3.2 1.3-1.3 3.2-1.3-3.2-3.2-1.3 3.2-1.3L24 19.5z" fill={accent} />
          <circle cx="34.5" cy="18.5" r="1.6" fill="#F3D37A" />
        </g>
      );

    case 'quantum-sphinx':
      return (
        <g>
          <path d="M13 18l3-5 8 2 8-2 3 5-3 15-8 5-8-5-3-15z" fill={soft} fillOpacity="0.28" stroke={accent} strokeWidth="2" strokeLinejoin="round" />
          <path d="M16 18h16l-2 11-6 4-6-4-2-11z" fill="#090B14" stroke={accent} strokeWidth="1.5" />
          <path d="M19 22l3 1.5-3 1.5M29 22l-3 1.5 3 1.5" stroke="#38BDF8" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M24 15v-3.5M21 15l-1-3M27 15l1-3" stroke="#F3D37A" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M21 28.5h6" stroke={accent} strokeWidth="1.8" strokeLinecap="round" />
        </g>
      );

    // ── ROYAL ─────────────────────────────────────────────────────────────
    case 'regent':
      return (
        <g>
          <path d="M11 31V18l6.5 5 6.5-9.5L30.5 23l6.5-5v13H11z" fill={soft} fillOpacity="0.32" stroke={accent} strokeWidth="2" strokeLinejoin="round" />
          <rect x="11" y="31" width="26" height="4.5" rx="1.5" fill={accent} fillOpacity="0.88" />
          <circle cx="24" cy="12" r="2" fill={accent} />
          <circle cx="11" cy="16.5" r="1.6" fill={accent} />
          <circle cx="37" cy="16.5" r="1.6" fill={accent} />
          <circle cx="24" cy="27" r="2.2" fill="#A855F7" stroke="#F8FAFF" strokeWidth="1" />
        </g>
      );

    case 'sovereign':
      return (
        <g>
          <path d="M24 10l11.5 14L24 38 12.5 24 24 10z" fill={soft} fillOpacity="0.35" stroke={accent} strokeWidth="2" strokeLinejoin="round" />
          <path d="M24 10l5.5 14L24 38l-5.5-14L24 10z" fill={accent} fillOpacity="0.28" />
          <path d="M12.5 24h23" stroke={accent} strokeWidth="1.4" strokeOpacity="0.85" />
          <path d="M24 16l3.2 8L24 32l-3.2-8L24 16z" fill="#F8FAFF" fillOpacity="0.75" />
        </g>
      );

    case 'empress':
      return (
        <g>
          <path d="M12 31l-1-11 6.5 4.5L24 13l6.5 11.5L37 20l-1 11H12z" fill={accent} fillOpacity="0.28" stroke={soft} strokeWidth="2" strokeLinejoin="round" />
          <path d="M15 34.5h18" stroke={soft} strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="24" cy="12.5" r="2.2" fill={accent} stroke={soft} strokeWidth="1.2" />
          <circle cx="17.5" cy="27" r="1.7" fill={accent} />
          <circle cx="30.5" cy="27" r="1.7" fill={accent} />
          <path d="M24 21l2.2 4.5L24 29l-2.2-3.5L24 21z" fill="#F3D37A" />
        </g>
      );

    case 'chalice':
      return (
        <g>
          <path d="M15 13h18v5.5c0 5.4-4 9.5-9 9.5s-9-4.1-9-9.5V13z" fill={accent} fillOpacity="0.32" stroke={accent} strokeWidth="2" strokeLinejoin="round" />
          <path d="M15 15h-3a3 3 0 0 0 0 6h3.5M33 15h3a3 3 0 0 1 0 6h-3.5" fill="none" stroke={accent} strokeWidth="1.8" strokeLinecap="round" />
          <path d="M24 28v7M17.5 35.5h13" stroke={accent} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M24 16l1.3 2.8 2.8 1.2-2.8 1.2L24 24l-1.3-2.8L20 20l2.7-1.2L24 16z" fill="#FFFFFF" fillOpacity="0.8" />
        </g>
      );

    case 'gilded-valkyrie':
      return (
        <g>
          <path d="M10 15l8 5-2 7-6-4V15zM38 15l-8 5 2 7 6-4V15z" fill={accent} fillOpacity="0.45" stroke={accent} strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M18 20c0-3.8 2.7-6.5 6-6.5s6 2.7 6 6.5v11l-6 5-6-5V20z" fill="#090B14" stroke={accent} strokeWidth="2" strokeLinejoin="round" />
          <path d="M24 13.5V35M19 23.5h10" stroke={accent} strokeWidth="2" strokeLinecap="round" />
          <path d="M21 20.5h6" stroke="#F8FAFF" strokeWidth="1.5" strokeLinecap="round" />
        </g>
      );

    // ── ANIMALS ───────────────────────────────────────────────────────────
    case 'night-fox':
      return (
        <g>
          <path d="M13 12l7.5 6.5h7L35 12l1 13.5L24 36 12 25.5 13 12z" fill={soft} fillOpacity="0.48" stroke={accent} strokeWidth="2" strokeLinejoin="round" />
          <path d="M14 14.5l4.2 3.6-3.5 3L14 14.5zM34 14.5l-4.2 3.6 3.5 3 .7-6.6z" fill="#090B14" />
          <path d="M12.5 25.5L24 28.5l11.5-3L24 36l-11.5-10.5z" fill="#F8FAFF" fillOpacity="0.88" />
          <circle cx="19.5" cy="23.5" r="1.5" fill="#090B14" />
          <circle cx="28.5" cy="23.5" r="1.5" fill="#090B14" />
          <path d="M22.2 31.8h3.6L24 34l-1.8-2.2z" fill="#090B14" />
        </g>
      );

    case 'silver-wolf':
      return (
        <g>
          <path d="M14 11l6 7h8l6-7 1.5 13L31 32l-7 5-7-5-4.5-8L14 11z" fill={soft} fillOpacity="0.35" stroke={accent} strokeWidth="2" strokeLinejoin="round" />
          <path d="M17.5 22l4 1.8-2.5 2-1.5-3.8zM30.5 22l-4 1.8 2.5 2 1.5-3.8z" fill="#38BDF8" />
          <path d="M24 24.5v5.5M21.5 30h5l-2.5 3-2.5-3z" fill="#090B14" stroke={accent} strokeWidth="1.2" strokeLinejoin="round" />
          <path d="M19 16l2.5 2M29 16l-2.5 2" stroke={accent} strokeWidth="1.6" strokeLinecap="round" />
        </g>
      );

    case 'midnight-raven':
      return (
        <g>
          <path d="M13 33c1.5-8 5-17 12.5-19 3.5-1 6.5 1 7.5 4l5.5 2.5-5.5 2.5c-1.5 7-7 12-14.5 12H13z" fill="#090B14" stroke={accent} strokeWidth="2" strokeLinejoin="round" />
          <path d="M17 31c3-4 6-6 10-6" stroke={soft} strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="28" cy="19.5" r="2" fill={accent} />
          <circle cx="28.6" cy="19.1" r="0.7" fill="#090B14" />
          <path d="M33 18l5.5 2.5-5.5 1.8V18z" fill={accent} fillOpacity="0.7" />
        </g>
      );

    case 'shadow-owl':
      return (
        <g>
          <path d="M14 14l5 3h10l5-3v13c0 6-4.5 10-10 10s-10-4-10-10V14z" fill={soft} fillOpacity="0.28" stroke={accent} strokeWidth="2" strokeLinejoin="round" />
          <circle cx="19.2" cy="23.5" r="4.2" fill="#090B14" stroke={accent} strokeWidth="1.8" />
          <circle cx="28.8" cy="23.5" r="4.2" fill="#090B14" stroke={accent} strokeWidth="1.8" />
          <circle cx="19.2" cy="23.5" r="1.7" fill="#FDE68A" />
          <circle cx="28.8" cy="23.5" r="1.7" fill="#FDE68A" />
          <path d="M22.2 27.5h3.6L24 31.2l-1.8-3.7z" fill={accent} />
        </g>
      );

    case 'crimson-viper':
      return (
        <g>
          <path d="M15 24c0-7 4.2-11.5 9-11.5s9 4.5 9 11.5c0 6.2-4 11.5-9 13.5-5-2-9-7.3-9-13.5z" fill={soft} fillOpacity="0.3" stroke={accent} strokeWidth="2" />
          <path d="M17.5 22.5l4.2 1.8-4.2 1.2v-3zM30.5 22.5l-4.2 1.8 4.2 1.2v-3z" fill="#FDE68A" />
          <path d="M24 30v4.5M24 34.5l-2 2.5M24 34.5l2 2.5" stroke="#FB7185" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M20 15.5l4 2 4-2" stroke={accent} strokeWidth="1.5" strokeLinecap="round" fill="none" />
        </g>
      );

    case 'obsidian-lion':
      return (
        <g>
          <path d="M24 10l4 2.5 4.5-.8 1.8 4.2 4.2 2.1-.6 4.6 2.1 4.1-3.2 3.3-1.4 4.3-4.6 1.2L24 38l-6.8-2.5-4.6-1.2-1.4-4.3-3.2-3.3 2.1-4.1-.6-4.6 4.2-2.1 1.8-4.2 4.5.8L24 10z" fill={soft} fillOpacity="0.34" stroke={accent} strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M17.5 20.5c0-3.2 2.8-5.5 6.5-5.5s6.5 2.3 6.5 5.5l-1.5 7.5-5 4-5-4-1.5-7.5z" fill="#090B14" stroke={accent} strokeWidth="1.7" strokeLinejoin="round" />
          <circle cx="21.2" cy="22.5" r="1.4" fill={accent} />
          <circle cx="26.8" cy="22.5" r="1.4" fill={accent} />
          <path d="M22.2 26.8h3.6L24 29l-1.8-2.2z" fill={accent} />
        </g>
      );

    // ── DETECTIVE ─────────────────────────────────────────────────────────
    case 'sleuth':
      return (
        <g>
          <path d="M10.5 24h27" stroke={accent} strokeWidth="2.8" strokeLinecap="round" />
          <path d="M15 24l2.2-10c.5-2 2.2-3 4.2-2.4l2.6.8 2.6-.8c2-.6 3.7.4 4.2 2.4L33 24H15z" fill="#090B14" stroke={accent} strokeWidth="1.9" strokeLinejoin="round" />
          <path d="M16 21h16" stroke={soft} strokeWidth="2.4" />
          <path d="M18.5 30.5c1.6 1 3.3 1.4 5.5 1.4s3.9-.4 5.5-1.4" stroke={accent} strokeWidth="1.7" strokeLinecap="round" fill="none" />
          <circle cx="19.5" cy="28" r="1.4" fill={accent} />
          <circle cx="28.5" cy="28" r="1.4" fill={accent} />
        </g>
      );

    case 'noir-trench':
      return (
        <g>
          <path d="M13 36l3-10-3-6 5-3 6 4 6-4 5 3-3 6 3 10H13z" fill="#090B14" stroke={accent} strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M16 14.5h16" stroke={accent} strokeWidth="2.2" strokeLinecap="round" />
          <path d="M18.5 14.5l1.5-5h8l1.5 5" fill={soft} fillOpacity="0.4" stroke={accent} strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M21 20.5h6" stroke={accent} strokeWidth="1.6" strokeLinecap="round" />
          <path d="M24 21v15" stroke={soft} strokeWidth="1.8" />
        </g>
      );

    case 'loupe':
      return (
        <g>
          <circle cx="21.5" cy="21" r="8.8" fill={soft} fillOpacity="0.24" stroke={accent} strokeWidth="2.4" />
          <circle cx="21.5" cy="21" r="5.8" fill="#090B14" fillOpacity="0.55" />
          <path d="M18 18.2a4.6 4.6 0 0 1 5-1.6" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M28 27.6l7.5 7.4" stroke={accent} strokeWidth="3.6" strokeLinecap="round" />
          <circle cx="21.5" cy="21" r="1.6" fill={accent} />
        </g>
      );

    case 'fingerprint':
      return (
        <g fill="none" stroke={accent} strokeWidth="1.7" strokeLinecap="round">
          <path d="M14 23c0-5.8 4.4-10.5 10-10.5 3.6 0 6.8 1.9 8.6 4.8" />
          <path d="M15.2 28.5c-.8-1.6-1.2-3.5-1.2-5.5" />
          <path d="M18 24c0-3.6 2.6-6.5 6-6.5s6 2.9 6 6.5c0 4.5-1.8 8.2-4.6 10.8" />
          <path d="M21.5 24c0-1.5 1.1-2.8 2.5-2.8s2.5 1.3 2.5 2.8c0 3.8-1.4 7-3.8 9.2" stroke={soft} />
          <path d="M18.8 33c1.6-1.7 2.7-4 2.7-6.8" />
          <path d="M33.2 22c.5 1.4.8 3 .8 4.5 0 3.2-1 6-2.8 8.2" strokeOpacity="0.7" />
        </g>
      );

    case 'dossier':
      return (
        <g>
          <path d="M12 15h9l2.5 3H36v18H12V15z" fill={soft} fillOpacity="0.28" stroke={accent} strokeWidth="2" strokeLinejoin="round" />
          <path d="M16 23h16M16 27.5h11" stroke={accent} strokeWidth="1.7" strokeLinecap="round" strokeOpacity="0.8" />
          <circle cx="30" cy="30" r="4.2" fill="#991B1B" stroke={accent} strokeWidth="1.5" />
          <path d="M28.5 30l1 1 2.2-2.2" stroke="#FDE68A" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </g>
      );

    // ── DARK ──────────────────────────────────────────────────────────────
    case 'iron-skull':
      return (
        <g>
          <path d="M13.5 22c0-6.2 4.6-10.5 10.5-10.5S34.5 15.8 34.5 22c0 3.8-1.8 7-4.5 8.8v4.7h-12v-4.7c-2.7-1.8-4.5-5-4.5-8.8z" fill={soft} fillOpacity="0.28" stroke={accent} strokeWidth="2" strokeLinejoin="round" />
          <circle cx="19.6" cy="22.5" r="2.7" fill="#090B14" stroke={accent} strokeWidth="1.2" />
          <circle cx="28.4" cy="22.5" r="2.7" fill="#090B14" stroke={accent} strokeWidth="1.2" />
          <path d="M24 26l-1.6 2.8h3.2L24 26z" fill="#090B14" />
          <path d="M21 32v3.5M24 32v3.5M27 32v3.5" stroke={accent} strokeWidth="1.5" strokeLinecap="round" />
        </g>
      );

    case 'blood-bat':
      return (
        <g>
          <path d="M24 19l-2.5-3.5L19 20c-3.5-2-7-2.5-10-1 2.5 3.5 3 6.5 2.5 10 3-1.2 5.2-.8 7.5 1 1.5-2 3.2-2.2 5-1 1.8-1.2 3.5-1 5 1 2.3-1.8 4.5-2.2 7.5-1-.5-3.5 0-6.5 2.5-10-3-1.5-6.5-1-10 1l-2.5-4.5L24 19z" fill="#090B14" stroke={accent} strokeWidth="1.9" strokeLinejoin="round" />
          <circle cx="21.5" cy="22.5" r="1.4" fill="#FB7185" />
          <circle cx="26.5" cy="22.5" r="1.4" fill="#FB7185" />
        </g>
      );

    case 'grim-hood':
      return (
        <g>
          <path d="M24 10c-6.5 3.5-10 10.5-10 21l4.5 5h11L34 31c0-10.5-3.5-17.5-10-21z" fill={soft} fillOpacity="0.26" stroke={accent} strokeWidth="2" strokeLinejoin="round" />
          <path d="M18.5 22c0-4 2.5-7 5.5-7s5.5 3 5.5 7l-1.5 9h-8l-1.5-9z" fill="#090B14" stroke={accent} strokeWidth="1.3" strokeLinejoin="round" />
          <circle cx="21.5" cy="22.5" r="1.5" fill={accent} />
          <circle cx="26.5" cy="22.5" r="1.5" fill={accent} />
          <path d="M31 12c3.8 1.5 5.8 4.5 6 8.5" stroke={accent} strokeWidth="1.8" strokeLinecap="round" fill="none" />
        </g>
      );

    case 'ember-imp':
      return (
        <g>
          <path d="M25.5 11c2 5.2 8.2 9 8.2 16.5a9.7 9.7 0 0 1-19.4 0c0-4.2 2-7.5 4.4-9.6.2 2.8 1.6 4.5 3.4 5-.4-4.3.7-8.6 3.4-11.9z" fill={soft} fillOpacity="0.45" stroke={accent} strokeWidth="2" strokeLinejoin="round" />
          <path d="M24.2 21.5c1.5 2.5 3.8 4.4 3.8 7.5a4 4 0 0 1-8 0c0-2.5 1.7-5 4.2-7.5z" fill="#FDE68A" />
        </g>
      );

    case 'plague-doctor':
      return (
        <g>
          <path d="M11 19h26" stroke={accent} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M16 19l1.8-7.5h12.4L32 19H16z" fill="#090B14" stroke={accent} strokeWidth="1.7" strokeLinejoin="round" />
          <path d="M16 21c0-1.5 1.5-2 3-2h10c1.5 0 3 .5 3 2v4l-5.5 4.5-6.5 6.5-1.5-8.5L16 25v-4z" fill={soft} fillOpacity="0.3" stroke={accent} strokeWidth="1.9" strokeLinejoin="round" />
          <circle cx="20.5" cy="24" r="2.3" fill="#090B14" stroke={accent} strokeWidth="1.5" />
          <circle cx="28" cy="24" r="2.3" fill="#090B14" stroke={accent} strokeWidth="1.5" />
        </g>
      );

    // ── FUNNY ─────────────────────────────────────────────────────────────
    case 'cheeky-jester':
      return (
        <g>
          <path d="M12 22c0-5 2-8.5 5-9 1 3 3.5 5.5 7 5.5s6-2.5 7-5.5c3 .5 5 4 5 9H12z" fill={soft} fillOpacity="0.45" stroke={accent} strokeWidth="1.9" strokeLinejoin="round" />
          <circle cx="11.5" cy="13.5" r="2.2" fill={accent} />
          <circle cx="36.5" cy="13.5" r="2.2" fill={accent} />
          <circle cx="24" cy="11.5" r="2.4" fill={accent} />
          <circle cx="24" cy="28" r="7" fill="#090B14" stroke={accent} strokeWidth="1.8" />
          <path d="M20.5 29.5c1.5 2.2 5.5 2.2 7 0" stroke={accent} strokeWidth="1.8" strokeLinecap="round" fill="none" />
          <circle cx="21.5" cy="26.5" r="1.2" fill="#F8FAFF" />
          <circle cx="26.5" cy="26.5" r="1.2" fill="#F8FAFF" />
        </g>
      );

    case 'cool-duck':
      return (
        <g>
          <circle cx="24" cy="24" r="11" fill={accent} fillOpacity="0.88" stroke="#090B14" strokeWidth="1.6" />
          <path d="M14 21h9v4.2a2 2 0 0 1-2 2h-5a2 2 0 0 1-2-2V21zM25 21h9v4.2a2 2 0 0 1-2 2h-5a2 2 0 0 1-2-2V21z" fill="#090B14" />
          <path d="M23 22h2" stroke="#090B14" strokeWidth="2.4" />
          <path d="M16 22.8l3.5-1" stroke="#38BDF8" strokeWidth="1.3" strokeLinecap="round" />
          <path d="M27 22.8l3.5-1" stroke="#38BDF8" strokeWidth="1.3" strokeLinecap="round" />
          <ellipse cx="24" cy="30.5" rx="5.5" ry="2.6" fill="#F97316" stroke="#090B14" strokeWidth="1.3" />
        </g>
      );

    case 'monocle-cat':
      return (
        <g>
          <path d="M14 12l5.5 5h9L34 12v14.5c0 5.5-4.5 9.5-10 9.5s-10-4-10-9.5V12z" fill={soft} fillOpacity="0.34" stroke={accent} strokeWidth="2" strokeLinejoin="round" />
          <circle cx="19.5" cy="24.5" r="1.6" fill="#090B14" />
          <circle cx="28.5" cy="24.5" r="4" fill="#090B14" fillOpacity="0.4" stroke="#F3D37A" strokeWidth="1.8" />
          <circle cx="28.5" cy="24.5" r="1.5" fill="#F3D37A" />
          <path d="M32.5 24.5L35 33" stroke="#F3D37A" strokeWidth="1.2" strokeLinecap="round" />
          <path d="M22.5 29.2h3L24 31l-1.5-1.8z" fill="#F9A8D4" />
        </g>
      );

    case 'glitch-goblin':
      return (
        <g>
          <rect x="13" y="15" width="22" height="19" rx="5" fill="#090B14" stroke={accent} strokeWidth="2" />
          <path d="M24 15v-3.5" stroke={accent} strokeWidth="2" strokeLinecap="round" />
          <circle cx="24" cy="11" r="1.8" fill={soft} />
          <rect x="17" y="21" width="5" height="4" rx="1" fill={accent} />
          <rect x="26" y="21" width="5" height="4" rx="1" fill={soft} />
          <path d="M18 29h3v1.8h3V29h3v1.8h3" stroke={accent} strokeWidth="1.8" strokeLinecap="round" fill="none" />
        </g>
      );

    case 'party-ghost':
      return (
        <g>
          <path d="M15 35V22a9 9 0 0 1 18 0v13l-3-2.5-3 2.5-3-2.5-3 2.5-3-2.5-3 2.5z" fill={accent} fillOpacity="0.88" stroke="#090B14" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M19 14l5-6 5 6H19z" fill={soft} stroke="#F3D37A" strokeWidth="1.4" strokeLinejoin="round" />
          <circle cx="21" cy="22.5" r="1.8" fill="#090B14" />
          <circle cx="27" cy="22.5" r="1.8" fill="#090B14" />
          <ellipse cx="24" cy="27.2" rx="2.2" ry="1.6" fill="#090B14" />
        </g>
      );

    // ── LEGENDARY ─────────────────────────────────────────────────────────
    case 'starlight-stag':
      return (
        <g>
          <path d="M18 21l-5-5-2-4M14 16l2-3M30 21l5-5 2-4M34 16l-2-3" stroke={accent} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <path d="M19 20h10l-1.5 11.5L24 36l-3.5-4.5L19 20z" fill={soft} fillOpacity="0.34" stroke={accent} strokeWidth="2" strokeLinejoin="round" />
          <path d="M24 12.5l1.2 2.8 2.8 1.2-2.8 1.2L24 20.5l-1.2-2.8L20 16.5l2.8-1.2L24 12.5z" fill="#FDE68A" />
          <circle cx="21.5" cy="25.5" r="1.4" fill="#FFFFFF" />
          <circle cx="26.5" cy="25.5" r="1.4" fill="#FFFFFF" />
        </g>
      );

    case 'astral-phoenix':
      return (
        <g>
          <path d="M24 12l2.5 5 5.5-2-2.5 6 7 1.5-5.5 4.5 2.5 5.5-6-2.5-3.5 6-3.5-6-6 2.5 2.5-5.5-5.5-4.5 7-1.5-2.5-6 5.5 2L24 12z" fill={soft} fillOpacity="0.45" stroke={accent} strokeWidth="1.9" strokeLinejoin="round" />
          <circle cx="24" cy="24" r="3.4" fill="#FEF08A" />
          <path d="M24 15v18" stroke="#FFFFFF" strokeWidth="1.2" strokeOpacity="0.55" />
        </g>
      );

    case 'void-dragon':
      return (
        <g>
          <path d="M12 14l7 5 5-7 5 7 7-5-1.5 11-5 7.5-5.5 4-5.5-4-5-7.5L12 14z" fill={soft} fillOpacity="0.34" stroke={accent} strokeWidth="2" strokeLinejoin="round" />
          <path d="M18 22.5l4 1.6-4 1.4v-3zM30 22.5l-4 1.6 4 1.4v-3z" fill="#FDE68A" />
          <path d="M24 19l2 4-2 5-2-5 2-4z" fill="#F3D37A" fillOpacity="0.7" />
          <path d="M21 31h6" stroke={accent} strokeWidth="1.8" strokeLinecap="round" />
        </g>
      );

    case 'solar-griffin':
      return (
        <g>
          <circle cx="24" cy="24" r="12" fill={soft} fillOpacity="0.2" stroke={accent} strokeWidth="1.4" strokeDasharray="3 3" />
          <path d="M14 21l7-3 3-6 3 6 7 3-3 8-7 6-7-6-3-8z" fill={soft} fillOpacity="0.38" stroke={accent} strokeWidth="2" strokeLinejoin="round" />
          <path d="M21 24.5h6L24 30l-3-5.5z" fill="#FEF08A" />
          <circle cx="20.5" cy="21" r="1.4" fill="#090B14" />
          <circle cx="27.5" cy="21" r="1.4" fill="#090B14" />
        </g>
      );

    case 'crowned-monarch':
      return (
        <g>
          <path d="M10.5 31L13 17l6 5.5L24 11l5 11.5L35 17l2.5 14h-27z" fill={accent} fillOpacity="0.35" stroke={accent} strokeWidth="2" strokeLinejoin="round" />
          <rect x="11" y="31" width="26" height="5" rx="1.8" fill={accent} />
          <path d="M24 19l2.4 5L24 28l-2.4-4L24 19z" fill="#A855F7" stroke="#FFFFFF" strokeWidth="1" />
          <circle cx="24" cy="10.5" r="2.1" fill="#FEF08A" />
          <circle cx="13" cy="15.5" r="1.6" fill="#FEF08A" />
          <circle cx="35" cy="15.5" r="1.6" fill="#FEF08A" />
        </g>
      );

    case 'abyssal-knight':
      return (
        <g>
          <path d="M15 15c0-2.5 4-4 9-4s9 1.5 9 4v11.5c0 4.8-4 8.5-9 10.5-5-2-9-5.7-9-10.5V15z" fill="#090B14" stroke={accent} strokeWidth="2" strokeLinejoin="round" />
          <path d="M16.5 21h15l-1.5 3h-12l-1.5-3z" fill={soft} fillOpacity="0.85" />
          <path d="M24 11v25.5" stroke={accent} strokeWidth="1.6" strokeOpacity="0.85" />
          <path d="M19 28.5h10" stroke={accent} strokeWidth="1.6" strokeLinecap="round" strokeOpacity="0.65" />
        </g>
      );
  }
}
