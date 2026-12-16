import type { Motif } from '../../types.ts'
import './Artwork.css'

type ArtworkProps = {
  motif: Motif
}

export function Artwork({ motif }: ArtworkProps) {
  return (
    <div className={`artwork artwork--${motif}`} aria-hidden="true">
      {motif === 'midnight' && <Midnight />}
      {motif === 'afterglow' && <Afterglow />}
      {motif === 'bluehour' && <BlueHour />}
      {motif === 'static' && <StaticDreams />}
      {motif === 'neon' && <NeonSummer />}
      {motif === 'frequencies' && <Frequencies />}
    </div>
  )
}

function Midnight() {
  return (
    <svg viewBox="0 0 80 70">
      <rect width="80" height="70" fill="#100814" />
      <circle cx="40" cy="36" r="18" fill="#3a1860" />
      <circle cx="40" cy="36" r="10" fill="#120816" />
      <path d="M8 54c10-14 22-20 32-20s22 6 32 20" fill="none" stroke="#d2b4ff" strokeWidth="1.6" />
      <path d="M16 50c7-8 15-12 24-12s17 4 24 12" fill="none" stroke="#7d4fb5" strokeWidth="1.2" />
      <path d="M40 36 L58 18" stroke="#ffb15a" strokeWidth="1.7" />
      <circle cx="40" cy="36" r="2.2" fill="#f4e9ff" />
      {Array.from({ length: 7 }, (_, index) => (
        <line
          key={index}
          x1={14 + index * 9}
          y1="62"
          x2={14 + index * 9}
          y2={index % 2 === 0 ? 56 : 58}
          stroke="#c9a6ff"
          strokeWidth="1"
        />
      ))}
    </svg>
  )
}

function Afterglow() {
  return (
    <svg viewBox="0 0 80 70">
      <rect width="80" height="70" fill="#ff9a3c" />
      <circle cx="40" cy="32" r="16" fill="#ffe3bf" />
      <circle cx="40" cy="32" r="8" fill="#ffb15a" />
      <path d="M0 46h80v24H0z" fill="#5c2a10" />
      <path d="M0 46c10 4 18 4 28 0s18-4 28 0 16 4 24 0v6H0z" fill="#3a1c0c" />
      <path d="M8 28h6M66 28h6M18 16l4 4M58 20l4-4M40 8v6" stroke="#fff1dc" strokeWidth="1.4" />
    </svg>
  )
}

function BlueHour() {
  return (
    <svg viewBox="0 0 80 70">
      <rect width="80" height="70" fill="#0d2744" />
      <circle cx="58" cy="18" r="7" fill="#d5e6f6" />
      <circle cx="54" cy="18" r="6" fill="#0d2744" />
      <path d="M0 40h80" stroke="#9fb8d0" strokeWidth="1.2" />
      <path d="M0 48c8 3 12 3 20 0s12-3 20 0 12 3 20 0 12-3 20 0" fill="none" stroke="#d5e6f6" strokeWidth="1.3" />
      <path d="M0 56c8 3 12 3 20 0s12-3 20 0 12 3 20 0 12-3 20 0" fill="none" stroke="#6f8eae" strokeWidth="1.2" />
      <path d="M0 63h80" stroke="#243e5c" strokeWidth="3" />
    </svg>
  )
}

function StaticDreams() {
  return (
    <svg viewBox="0 0 80 70">
      <rect width="80" height="70" fill="#2a2e33" />
      <path d="M0 70 L34 0 H48 L14 70Z" fill="#d6453d" />
      <rect x="50" y="8" width="8" height="14" fill="#f2f2f2" />
      <rect x="62" y="8" width="5" height="14" fill="#8d939c" />
      <rect x="70" y="8" width="3" height="14" fill="#f2f2f2" />
      <rect x="50" y="28" width="22" height="3" fill="#f2f2f2" opacity="0.8" />
      <rect x="50" y="34" width="14" height="3" fill="#d6453d" />
      <rect x="50" y="40" width="18" height="3" fill="#8d939c" />
      <rect x="8" y="48" width="10" height="12" fill="#111" />
      <rect x="20" y="52" width="6" height="8" fill="#f2f2f2" />
    </svg>
  )
}

function NeonSummer() {
  return (
    <svg viewBox="0 0 80 70">
      <rect width="80" height="70" fill="#ff4f9a" />
      <circle cx="40" cy="35" r="18" fill="none" stroke="#fff7fc" strokeWidth="3" />
      <circle cx="40" cy="35" r="7" fill="#6a3cff" />
      <path d="M40 8v8M40 54v8M12 35h8M60 35h8M20 16l5 5M55 49l5 5M55 16l-5 5M25 49l-5 5" stroke="#fff7fc" strokeWidth="1.6" />
    </svg>
  )
}

function Frequencies() {
  return (
    <svg viewBox="0 0 80 70">
      <rect width="80" height="70" fill="#14201b" />
      <path
        d="M4 36 H14 L20 18 L28 52 L36 28 L44 44 L52 22 L60 40 H76"
        fill="none"
        stroke="#7df0b0"
        strokeWidth="2.2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <path d="M4 58 H76" stroke="#2e5a44" strokeWidth="1" />
      <circle cx="14" cy="16" r="2" fill="#7df0b0" />
      <circle cx="66" cy="16" r="2" fill="#3e8f66" />
    </svg>
  )
}
