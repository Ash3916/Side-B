import type { CSSProperties } from 'react'
import type { Album, ReelMotion } from '../../types.ts'
import { Artwork } from '../Artwork/Artwork.tsx'
import './Cassette.css'

type CassetteProps = {
  album: Album
  reel?: ReelMotion
  variant?: 'deck' | 'shelf'
}

export function Cassette({ album, reel = 'idle', variant = 'shelf' }: CassetteProps) {
  const packRight = Math.min(0.82, Math.max(0.28, 1.05 - album.packLeft))

  return (
    <div
      className={`cassette cassette--${variant} cassette--${album.motif}`}
      style={
        {
          '--shell': album.colors.shell,
          '--shell-deep': album.colors.shellDeep,
          '--label': album.colors.label,
          '--ink': album.colors.ink,
          '--accent': album.colors.accent,
          '--paper': album.colors.paper,
        } as CSSProperties
      }
    >
      <div className="shell">
        <div className="window" />
        <Reel side="left" motion={reel} pack={album.packLeft} />
        <Reel side="right" motion={reel} pack={packRight} />
        <span className="tape-path" />
        <span className="pad" />
        <div className={`label label--${album.motif}`}>
          <div className="label__art">
            <Artwork motif={album.motif} />
          </div>
          <div className="label__copy">
            <span className="label__cat">{album.catalog}</span>
            <strong className="label__title">{album.title}</strong>
            <span className="label__artist">{album.artist}</span>
            <span className="label__meta">
              <em>SIDE A</em>
              <em>{album.tape}</em>
              <em>{album.year}</em>
            </span>
          </div>
        </div>
        <span className="tab tab--gone" />
        <span className="tab tab--kept" />
        <span className="holes" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
        </span>
        <span className="screw screw--tl" />
        <span className="screw screw--tr" />
        <span className="screw screw--bl" />
        <span className="screw screw--br" />
      </div>
    </div>
  )
}

function Reel({
  side,
  motion,
  pack,
}: {
  side: 'left' | 'right'
  motion: ReelMotion
  pack: number
}) {
  const motionClass = motion === 'idle' ? '' : `is-${motion}`
  return (
    <span
      className={`reel reel--${side} ${motionClass}`.trim()}
      style={{ '--pack': `${Math.round(pack * 100)}%` } as CSSProperties}
    >
      <span className="reel__tape" />
      <span className="reel__hub" />
    </span>
  )
}
