import { motion, useReducedMotion } from 'framer-motion'
import type { ReactNode } from 'react'
import type { TransportMode } from '../../types.ts'
import './Transport.css'

type TransportProps = {
  transport: TransportMode
  onPlay: () => void
  onPause: () => void
  onRewind: () => void
  onForward: () => void
  onEject: () => void
}

const keys = [
  { id: 'rewind', label: 'REW' },
  { id: 'play', label: 'PLAY' },
  { id: 'forward', label: 'FF' },
  { id: 'pause', label: 'PAUSE' },
  { id: 'eject', label: 'EJECT' },
] as const

type KeyId = (typeof keys)[number]['id']

export function Transport({
  transport,
  onPlay,
  onPause,
  onRewind,
  onForward,
  onEject,
}: TransportProps) {
  const reduce = useReducedMotion()
  const handlers: Record<KeyId, () => void> = {
    rewind: onRewind,
    play: onPlay,
    forward: onForward,
    pause: onPause,
    eject: onEject,
  }

  return (
    <div className="transport" role="group" aria-label="Playback controls">
      {keys.map((key) => {
        const latched =
          (key.id === 'play' && transport === 'playing') ||
          (key.id === 'pause' && transport === 'paused') ||
          (key.id === 'rewind' && transport === 'rewind') ||
          (key.id === 'forward' && transport === 'forward')

        return (
          <motion.button
            key={key.id}
            type="button"
            className={[
              'key',
              `key--${key.id}`,
              latched ? 'is-latched' : '',
            ]
              .filter(Boolean)
              .join(' ')}
            data-sound={key.id === 'eject' ? 'cassette' : undefined}
            aria-label={key.label === 'FF' ? 'Fast forward' : key.label === 'REW' ? 'Rewind' : key.label.charAt(0) + key.label.slice(1).toLowerCase()}
            aria-pressed={key.id === 'play' || key.id === 'pause' ? latched : undefined}
            onClick={handlers[key.id]}
            whileHover={reduce ? undefined : { y: -1 }}
            whileTap={reduce ? undefined : { y: 2, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 520, damping: 28 }}
          >
            <span className="key__glyph">{glyph(key.id)}</span>
            <span className="key__name">{key.label}</span>
          </motion.button>
        )
      })}
    </div>
  )
}

function glyph(id: KeyId): ReactNode {
  if (id === 'play') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M7 5.5v13l12-6.5z" />
      </svg>
    )
  }
  if (id === 'pause') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M7 5h3.2v14H7zM13.8 5H17v14h-3.2z" />
      </svg>
    )
  }
  if (id === 'rewind') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M11 6.2 4.5 12 11 17.8zM19 6.2 12.5 12 19 17.8z" />
      </svg>
    )
  }
  if (id === 'forward') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M5 6.2 11.5 12 5 17.8zM13 6.2 19.5 12 13 17.8z" />
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M6 15.5h12L12 7.2zM6 18h12v2H6z" />
    </svg>
  )
}
