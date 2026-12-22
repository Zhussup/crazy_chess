import React from 'react'
import type { CardId } from '../engine/types'

export interface CardPalette {
  from: string
  to: string
  accent: string
  glow: string
}

export const CARD_PALETTE: Record<CardId, CardPalette> = {
  bomb: { from: '#3b1c1d', to: '#150d0f', accent: '#ff8a4c', glow: 'rgba(255,120,60,0.55)' },
  elPrimo: { from: '#331d3d', to: '#130f1d', accent: '#ffd24a', glow: 'rgba(255,210,74,0.5)' },
  dinosaur: { from: '#1d3524', to: '#0d1510', accent: '#8ce65a', glow: 'rgba(120,230,90,0.45)' },
  billiard: { from: '#132331', to: '#090f15', accent: '#6fd3ff', glow: 'rgba(90,200,255,0.45)' },
  archer: { from: '#28331f', to: '#0e130c', accent: '#f0d878', glow: 'rgba(240,216,120,0.45)' },
  bow: { from: '#302a18', to: '#121008', accent: '#ffcf6b', glow: 'rgba(255,207,107,0.5)' },
  tower: { from: '#2b3040', to: '#0f1219', accent: '#b9c8ff', glow: 'rgba(160,180,255,0.45)' },
  creeper: { from: '#1d3822', to: '#0a140c', accent: '#67d54c', glow: 'rgba(80,220,70,0.5)' },
  soldier: { from: '#2e2e33', to: '#111113', accent: '#dcd6c6', glow: 'rgba(220,214,198,0.4)' },
  heat: { from: '#43210f', to: '#170a04', accent: '#ff9b3d', glow: 'rgba(255,150,60,0.55)' },
  tornado: { from: '#1e3139', to: '#0a1115', accent: '#9fe4ff', glow: 'rgba(140,220,255,0.45)' },
  portal: { from: '#271c40', to: '#0d0a18', accent: '#b388ff', glow: 'rgba(150,110,255,0.55)' },
  tripleMove: { from: '#212d3d', to: '#0c1219', accent: '#ffd166', glow: 'rgba(255,209,102,0.45)' },
  block: { from: '#3d1d1d', to: '#150a0a', accent: '#ff6b6b', glow: 'rgba(255,90,90,0.45)' },
  reverse: { from: '#2e2138', to: '#120d18', accent: '#ff8ad4', glow: 'rgba(255,138,212,0.5)' },
  rewind: { from: '#252b36', to: '#0d0f14', accent: '#a8c2ff', glow: 'rgba(140,170,255,0.45)' },
  resurrection: { from: '#2f2c17', to: '#12110a', accent: '#ffe27a', glow: 'rgba(255,226,122,0.55)' },
  villager: { from: '#2c2619', to: '#121009', accent: '#c9b37a', glow: 'rgba(201,179,122,0.45)' },
  cube: { from: '#1b2537', to: '#0a0f16', accent: '#4fc3ff', glow: 'rgba(79,195,255,0.5)' },
  minecraft: { from: '#242424', to: '#0d0d0d', accent: '#7ee787', glow: 'rgba(126,231,135,0.45)' },
}

function Sparks({ a }: { a: string }) {
  const pts = [
    [16, 18, 1.3], [104, 16, 1], [12, 68, 0.9], [108, 62, 1.2], [88, 12, 0.8],
    [24, 40, 0.7], [96, 76, 0.9], [40, 12, 0.8],
  ]
  return (
    <g fill={a} opacity={0.55}>
      {pts.map(([x, y, r], i) => (
        <circle key={i} cx={x} cy={y} r={r} />
      ))}
    </g>
  )
}

const PATTERNS: Array<(a: string) => React.ReactNode> = [
  (a) => (
    <g stroke={a} strokeOpacity={0.1} fill="none">
      <circle cx="60" cy="44" r="46" strokeWidth="1" />
      <circle cx="60" cy="44" r="40" strokeWidth="1" strokeDasharray="1 6" />
    </g>
  ),
  (a) => (
    <g stroke={a} strokeOpacity={0.09}>
      <path d="M-10 78 L46 22 M10 96 L72 34 M42 110 L104 48" strokeWidth="1.4" />
    </g>
  ),
  (a) => (
    <g fill={a} opacity={0.12}>
      {Array.from({ length: 6 }).map((_, i) => (
        <rect key={i} x={8 + i * 19} y={0} width="1.2" height="90" />
      ))}
    </g>
  ),
  (a) => (
    <g fill="none" stroke={a} strokeOpacity={0.1} strokeWidth="1.2">
      <path d="M0 70 Q30 54 60 70 T120 70" />
      <path d="M0 82 Q30 66 60 82 T120 82" />
    </g>
  ),
  (a) => (
    <g stroke={a} strokeOpacity={0.1} strokeWidth="1.2">
      <path d="M0 22 L120 22 M0 66 L120 66 M32 0 L32 90 M88 0 L88 90" />
    </g>
  ),
]

function emblem(cardId: CardId, a: string): React.ReactNode {
  switch (cardId) {
    case 'bomb':
      return (
        <g>
          <circle cx="58" cy="52" r="18" fill="#141519" stroke={a} strokeWidth="2" />
          <path d="M58 34 q4-9 14-7" fill="none" stroke={a} strokeWidth="3" strokeLinecap="round" />
          <path d="M74 24 l3 5 -6 1 z" fill={a} />
          <circle cx="77" cy="21" r="2.6" fill="#ffe08a" />
          <circle cx="51" cy="46" r="4.5" fill="#ffffff" opacity="0.16" />
        </g>
      )
    case 'elPrimo':
      return (
        <g>
          <path
            d="M40 28 q20-12 40 0 q3 18 -8 26 q-12 8 -24 0 q-11-8 -8-26 z"
            fill={a} stroke="#3a1515" strokeWidth="1.5"
          />
          <ellipse cx="52" cy="40" rx="5" ry="4" fill="#2a1010" />
          <ellipse cx="68" cy="40" rx="5" ry="4" fill="#2a1010" />
          <path d="M54 53 q6 4 12 0" stroke="#2a1010" strokeWidth="2" fill="none" />
          <path d="M33 30 l-8-5 M87 30 l8-5" stroke={a} strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="24" cy="23" r="3" fill={a} />
          <circle cx="96" cy="23" r="3" fill={a} />
        </g>
      )
    case 'dinosaur':
      return (
        <g>
          <path
            d="M26 62 C28 44 40 34 56 34 C64 34 70 37 74 42 L88 38 L80 48 L88 56 M54 62 v8 M66 62 v8"
            fill="none" stroke={a} strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round"
          />
          <circle cx="66" cy="38" r="1.8" fill={a} />
          <path d="M44 34 l3-6 3 6 M52 32 l3-6 3 6" fill={a} stroke="none" />
        </g>
      )
    case 'billiard':
      return (
        <g>
          <circle cx="52" cy="48" r="19" fill="#0c0d12" stroke="#efece2" strokeWidth="1.6" />
          <circle cx="52" cy="48" r="8" fill="#f2efe6" />
          <text
            x="52" y="52" textAnchor="middle" fontSize="9" fontWeight="700"
            fill="#16171c" fontFamily="Manrope, sans-serif"
          >8</text>
          <line x1="92" y1="70" x2="72" y2="58" stroke={a} strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="92" cy="70" r="3" fill={a} />
        </g>
      )
    case 'archer':
      return (
        <g>
          <path d="M44 18 q26 24 0 52" fill="none" stroke={a} strokeWidth="3" strokeLinecap="round" />
          <line x1="44" y1="18" x2="44" y2="70" stroke="#efece2" strokeWidth="1.2" />
          <path d="M40 44 h42" stroke="#efece2" strokeWidth="2" strokeLinecap="round" />
          <path d="M82 44 l-7-3.5 v7 z" fill="#efece2" />
          <circle cx="36" cy="44" r="4" fill={a} />
        </g>
      )
    case 'bow':
      return (
        <g>
          <g stroke={a} strokeWidth="3" fill="none" strokeLinecap="round">
            <path d="M34 64 L76 22" />
            <path d="M34 22 L76 64" />
          </g>
          <path d="M76 22 l-10 2 4 8 z" fill={a} />
          <path d="M76 64 l-10-2 4-8 z" fill={a} />
          <circle cx="92" cy="72" r="9" fill="none" stroke={a} strokeWidth="1.4" opacity="0.7" />
          <circle cx="92" cy="72" r="3" fill={a} opacity="0.8" />
        </g>
      )
    case 'tower':
      return (
        <g>
          <path
            d="M36 70 V40 h5 v-9 h5 v9 h5 v-9 h5 v9 h5 v-9 h5 v39 z"
            fill={a} stroke="#1a1c24" strokeWidth="1.4"
          />
          <path d="M52 70 V58 a5 5 0 0 1 10 0 v12" fill="#1a1c24" stroke="none" />
          <path d="M51 46 l6 2 v6 c0 3-3 5-6 6-3-1-6-3-6-6v-6z" fill="none" stroke="#1a1c24" strokeWidth="1.2" />
        </g>
      )
    case 'creeper':
      return (
        <g>
          <rect x="34" y="20" width="52" height="52" rx="3" fill="#57a63e" stroke="#c9ffb5" strokeWidth="1.5" />
          <rect x="42" y="30" width="12" height="12" fill="#152411" />
          <rect x="66" y="30" width="12" height="12" fill="#152411" />
          <path d="M49 48 h22 v8 h-8 v8 h-6 v-8 h-8 z" fill="#152411" />
        </g>
      )
    case 'soldier':
      return (
        <g>
          <path
            d="M60 18 c-11 0-17 6-17 14 v13 c0 12 8 21 17 26 9-5 17-14 17-26 V32 c0-8-6-14-17-14z"
            fill="#d9d7cf" stroke={a} strokeWidth="1.6"
          />
          <path d="M60 30 v26 M47 42 h26" stroke="#8a6d3b" strokeWidth="3" strokeLinecap="round" />
        </g>
      )
    case 'heat':
      return (
        <g>
          <circle cx="60" cy="38" r="13" fill={a} />
          {Array.from({ length: 12 }).map((_, i) => {
            const ang = (i * Math.PI) / 6
            const x1 = 60 + Math.cos(ang) * 17
            const y1 = 38 + Math.sin(ang) * 17
            const x2 = 60 + Math.cos(ang) * 23
            const y2 = 38 + Math.sin(ang) * 23
            return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={a} strokeWidth="2" strokeLinecap="round" />
          })}
          <path d="M32 66 q6-6 12 0 t12 0 t12 0 t12 0" fill="none" stroke={a} strokeWidth="2" opacity="0.7" />
          <path d="M38 74 q6-6 12 0 t12 0 t12 0" fill="none" stroke={a} strokeWidth="2" opacity="0.45" />
        </g>
      )
    case 'tornado':
      return (
        <g stroke={a} strokeLinecap="round">
          <path d="M32 22 h56 M38 32 h44 M44 42 h32 M50 52 h20 M54 62 h12 M58 72 h4" strokeWidth="5" />
          <path d="M32 22 q-8 6 2 10" strokeWidth="2" fill="none" />
        </g>
      )
    case 'portal':
      return (
        <g fill="none" stroke={a}>
          <ellipse cx="60" cy="46" rx="26" ry="32" strokeWidth="2.4" />
          <ellipse cx="60" cy="46" rx="18" ry="23" strokeWidth="2" opacity="0.8" transform="rotate(18 60 46)" />
          <ellipse cx="60" cy="46" rx="10" ry="14" strokeWidth="1.6" opacity="0.6" transform="rotate(-20 60 46)" />
          <circle cx="60" cy="46" r="4" fill={a} stroke="none" />
          <circle cx="30" cy="26" r="2" fill={a} stroke="none" />
          <circle cx="92" cy="64" r="2" fill={a} stroke="none" />
        </g>
      )
    case 'tripleMove':
      return (
        <g fill={a}>
          <path d="M24 44 l14-12 v8 h12 v8 h-12 v8 z" />
          <path d="M50 44 l14-12 v8 h12 v8 h-12 v8 z" opacity="0.7" />
          <path d="M76 44 l12-10 v7 h10 v7 h-10 v7 z" opacity="0.45" />
        </g>
      )
    case 'block':
      return (
        <g>
          <circle cx="60" cy="45" r="24" fill="none" stroke={a} strokeWidth="4" />
          <line x1="43" y1="62" x2="77" y2="28" stroke={a} strokeWidth="4" strokeLinecap="round" />
          <circle cx="60" cy="45" r="30" fill="none" stroke={a} strokeOpacity="0.2" strokeDasharray="3 5" />
        </g>
      )
    case 'reverse':
      return (
        <g>
          <path
            d="M34 64 C34 38 44 26 60 26 C76 26 86 38 86 64"
            fill="none" stroke="#7fd3ff" strokeWidth="4" strokeLinecap="round"
          />
          <path d="M86 64 l-6-8 h12 z" fill="#7fd3ff" />
          <path
            d="M92 26 C92 52 82 64 66 64" fill="none" stroke="#ff8ad4"
            strokeWidth="2.4" strokeLinecap="round" opacity="0.75"
          />
        </g>
      )
    case 'rewind':
      return (
        <g>
          <circle cx="60" cy="45" r="22" fill="#10141b" stroke="#dfe6ff" strokeWidth="2" />
          <path d="M60 33 v13 l9 5" stroke="#dfe6ff" strokeWidth="2.4" fill="none" strokeLinecap="round" />
          <path d="M34 45 a26 26 0 1 1 6 16" fill="none" stroke={a} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M31 57 l3-10 8 5 z" fill={a} />
        </g>
      )
    case 'resurrection':
      return (
        <g>
          <path
            d="M60 74 c-12-6-16-16-10-26 3 6 6 8 8 6-2-8 0-14 4-18 0 8 4 10 6 16 3 7 1 16-8 22z"
            fill="#ff9c4a" opacity="0.9"
          />
          <circle cx="60" cy="36" r="7" fill={a} />
          <path d="M51 58 q9-11 18 0 z" fill={a} />
          <path d="M36 26 l2 5 5 2 -5 2 -2 5 -2-5 -5-2 5-2z" fill={a} opacity="0.8" />
          <path d="M86 34 l1.6 4 4 1.6 -4 1.6 -1.6 4 -1.6-4 -4-1.6 4-1.6z" fill={a} opacity="0.6" />
        </g>
      )
    case 'villager':
      return (
        <g>
          <line x1="60" y1="22" x2="60" y2="68" stroke={a} strokeWidth="2.2" strokeLinecap="round" />
          <line x1="32" y1="32" x2="88" y2="32" stroke={a} strokeWidth="2.2" strokeLinecap="round" />
          <path d="M26 44 a7 7 0 0 0 14 0" fill="none" stroke={a} strokeWidth="2" />
          <path d="M80 44 a7 7 0 0 0 14 0" fill="none" stroke={a} strokeWidth="2" />
          <line x1="33" y1="32" x2="26" y2="42" stroke={a} strokeWidth="1.4" />
          <line x1="33" y1="32" x2="40" y2="42" stroke={a} strokeWidth="1.4" />
          <line x1="87" y1="32" x2="80" y2="42" stroke={a} strokeWidth="1.4" />
          <line x1="87" y1="32" x2="94" y2="42" stroke={a} strokeWidth="1.4" />
          <circle cx="60" cy="20" r="4" fill={a} />
        </g>
      )
    case 'cube':
      return (
        <g>
          <path d="M60 16 L88 32 V62 L60 78 L32 62 V32 Z" fill="#16263f" stroke={a} strokeWidth="2" />
          <path d="M32 32 L60 48 L88 32 M60 48 V78" fill="none" stroke={a} strokeWidth="1.6" opacity="0.8" />
          <rect x="48" y="52" width="7" height="7" fill={a} />
          <rect x="65" y="52" width="7" height="7" fill={a} />
          <path d="M18 40 h10 M14 50 h10 M18 60 h6" stroke={a} strokeWidth="2" opacity="0.55" strokeLinecap="round" />
        </g>
      )
    case 'minecraft':
      return (
        <g>
          <g fill={a}>
            <rect x="40" y="30" width="10" height="10" />
            <rect x="70" y="30" width="10" height="10" />
            <rect x="30" y="40" width="60" height="10" />
            <rect x="30" y="50" width="60" height="10" />
            <rect x="40" y="60" width="40" height="10" />
            <rect x="50" y="70" width="20" height="10" />
          </g>
          <g fill="#0d0d0d" opacity="0.35">
            <rect x="50" y="30" width="10" height="10" />
            <rect x="60" y="60" width="10" height="10" />
          </g>
        </g>
      )
  }
}

export function CardArt({ cardId }: { cardId: CardId }) {
  const p = CARD_PALETTE[cardId]
  const patternIndex = cardId.length % PATTERNS.length
  return (
    <svg
      viewBox="0 0 120 90"
      preserveAspectRatio="xMidYMid slice"
      className="card-art-svg"
      aria-hidden="true"
    >
      <rect width="120" height="90" fill={p.to} />
      <rect width="120" height="90" fill={p.from} opacity="0.85" />
      {PATTERNS[patternIndex](p.accent)}
      <circle cx="60" cy="44" r="34" fill={p.glow} opacity="0.28" />
      <circle cx="60" cy="44" r="31" fill="none" stroke={p.accent} strokeOpacity="0.22" strokeDasharray="2 5" />
      {emblem(cardId, p.accent)}
      <Sparks a={p.accent} />
    </svg>
  )
}
