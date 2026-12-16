import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { deckStatus } from '../../format.ts'
import type { Album, DeckPhase, TransportMode } from '../../types.ts'
import './Display.css'

type DisplayProps = {
  album: Album | null
  phase: DeckPhase
  transport: TransportMode
  trackIndex: number
  notice: string | null
  dolby: boolean
}

export function Display({
  album,
  phase,
  transport,
  trackIndex,
  notice,
  dolby,
}: DisplayProps) {
  const reduce = useReducedMotion()
  const status = deckStatus(phase, transport, notice)
  const station = album?.stations[trackIndex]
  const genre = station?.tags.split(',')[0]?.trim() || ''
  const reading = phase === 'inserting' || phase === 'ejecting' || notice !== null || transport === 'connecting'

  return (
    <div className="display-housing">
      <div
        className={[
          'lcd',
          transport === 'playing' ? 'is-playing' : '',
          reading ? 'is-reading' : '',
          notice ? 'is-alert' : '',
        ]
          .filter(Boolean)
          .join(' ')}
        aria-hidden="true"
      >
        <div className="lcd__top">
          <span>WM-SB1</span>
          <span className="lcd__status">{status}</span>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={album ? album.id : 'empty'}
            className="lcd__body"
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: -4 }}
            transition={{ duration: 0.28 }}
          >
            {album ? (
              <>
                <strong className="lcd__title">{album.title}</strong>
                <span className="lcd__artist">{station ? station.name : album.artist}</span>
                <span className="lcd__track">
                  {station ? `${station.country}${genre ? ` · ${genre}` : ''}` : 'NO STATION'}
                </span>
              </>
            ) : (
              <div className="lcd__empty">
                <strong>NO TAPE</strong>
                <span>SELECT A CASSETTE</span>
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        <div className="lcd__bottom">
          <span className="time">{station && transport !== 'stopped' ? 'LIVE' : '----'}</span>
          <span className="lcd__flags">
            <em>{station?.codec || (album ? album.tape : '----')}</em>
            <em className={dolby ? 'is-on' : ''}>{station?.bitrate ? `${station.bitrate}K` : 'DOLBY'}</em>
          </span>
          <span className="meter" aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
          </span>
        </div>
      </div>
      <p className="sr-only" aria-live="polite">
        {album
          ? station
            ? `${album.title}. ${station.name}, ${station.country}. ${genre}. ${status}.`
            : `${album.title}. No station on this cassette.`
          : 'No tape inserted. Select a cassette.'}
      </p>
    </div>
  )
}
