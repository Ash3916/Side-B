import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import type { CSSProperties } from 'react'
import { reelMotion } from '../../format.ts'
import type { Album, DeckPhase, TransportMode } from '../../types.ts'
import { Cassette } from '../Cassette/Cassette.tsx'
import { Display } from '../Display/Display.tsx'
import { Transport } from '../Transport/Transport.tsx'
import './Walkman.css'

type WalkmanProps = {
  album: Album | null
  phase: DeckPhase
  transport: TransportMode
  trackIndex: number
  notice: string | null
  dolby: boolean
  volume: number
  onVolume: (volume: number) => void
  onDolby: (on: boolean) => void
  onPlay: () => void
  onPause: () => void
  onRewind: () => void
  onForward: () => void
  onEject: () => void
}

export function Walkman({
  album,
  phase,
  transport,
  trackIndex,
  notice,
  dolby,
  volume,
  onVolume,
  onDolby,
  onPlay,
  onPause,
  onRewind,
  onForward,
  onEject,
}: WalkmanProps) {
  const reduce = useReducedMotion()

  return (
    <div className="player">
      <section
        className="walkman"
        aria-label="SIDE B personal stereo"
        style={{ '--tape-glow': album?.colors.accent ?? 'transparent' } as CSSProperties}
      >
        <span className="body-screw body-screw--tl" />
        <span className="body-screw body-screw--tr" />
        <span className="body-screw body-screw--bl" />
        <span className="body-screw body-screw--br" />

        <div className="face">
          <div className="brand">
            <span className={`lamp ${transport === 'playing' ? 'is-on' : ''}`} aria-hidden="true" />
            <div className="brand__mark">SIDE B</div>
            <div className="brand__sub">Personal Stereo</div>
            <div className="brand__model">WM-SB1</div>
          </div>
          <Display
            album={album}
            phase={phase}
            transport={transport}
            trackIndex={trackIndex}
            notice={notice}
            dolby={dolby}
          />
        </div>

        <div className="bay">
          <div className="bay__well">
            <div className="mech" aria-hidden="true">
              <span className="spindle spindle--left" />
              <span className="spindle spindle--right" />
              <span className="head" />
              <span className="capstan" />
              <span className="roller" />
            </div>
            <AnimatePresence>
              {album && (
                <motion.div
                  key={album.id}
                  className="bay__tape"
                  initial={reduce ? { opacity: 0 } : { y: -180, opacity: 0, rotateX: 18 }}
                  animate={{ y: 0, opacity: 1, rotateX: 0 }}
                  exit={reduce ? { opacity: 0 } : { y: -190, opacity: 0, rotateX: -14 }}
                  transition={
                    reduce
                      ? { duration: 0.01 }
                      : { type: 'spring', stiffness: 150, damping: 17, mass: 0.82 }
                  }
                >
                  <Cassette album={album} variant="deck" reel={reelMotion(phase, transport)} />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          <span className="hinge" aria-hidden="true" />
          <div className="door" aria-hidden="true">
            <span className="door__shine" />
            <span className="door__glint" />
            <span className="door__tab" />
          </div>
        </div>

        <Transport
          transport={transport}
          onPlay={onPlay}
          onPause={onPause}
          onRewind={onRewind}
          onForward={onForward}
          onEject={onEject}
        />

        <div className="lower">
          <div className="jack">
            <span className="jack__port" aria-hidden="true" />
            <span className="jack__label">Phones</span>
          </div>
          <label className="volume">
            <span>Volume</span>
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={volume}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={volume}
              aria-valuetext={`${volume}%`}
              onChange={(event) => onVolume(Number(event.target.value))}
            />
          </label>
          <button
            type="button"
            className={dolby ? 'switch is-on' : 'switch'}
            aria-pressed={dolby}
            onClick={() => onDolby(!dolby)}
          >
            <span className="switch__label">Dolby NR</span>
            <span className="switch__track">
              <span className="switch__knob" />
            </span>
          </button>
        </div>
      </section>
    </div>
  )
}
