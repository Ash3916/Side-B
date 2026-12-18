import { motion, useReducedMotion } from 'framer-motion'
import type { CSSProperties } from 'react'
import type { Album } from '../../types.ts'
import { Cassette } from '../Cassette/Cassette.tsx'

type CassetteCardProps = {
  album: Album
  inDeck: boolean
  onSelect: (id: string) => void
}

export function CassetteCard({ album, inDeck, onSelect }: CassetteCardProps) {
  const reduce = useReducedMotion()

  return (
    <motion.button
      type="button"
      className={inDeck ? 'shelf__slot is-loaded' : 'shelf__slot'}
      style={
        {
          '--accent': album.colors.accent,
          '--shell': album.colors.shell,
        } as CSSProperties
      }
      data-sound="cassette"
      onClick={() => onSelect(album.id)}
      aria-pressed={inDeck}
      aria-label={
        inDeck
          ? `${album.title} by ${album.artist}, in the deck`
          : `Load ${album.title} by ${album.artist}`
      }
      whileHover={reduce || inDeck ? undefined : { y: -8 }}
      whileTap={reduce ? undefined : { scale: 0.985 }}
      transition={{ type: 'spring', stiffness: 420, damping: 28 }}
    >
      <span className="shelf__tape">
        {inDeck ? (
          <span className="cradle">
            <span>In deck</span>
          </span>
        ) : (
          <Cassette album={album} variant="shelf" />
        )}
      </span>
      <span className="shelf__name">{album.title}</span>
      <span className="shelf__artist">{album.artist}</span>
    </motion.button>
  )
}
