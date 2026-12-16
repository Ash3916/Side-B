import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import type { Album } from '../../types.ts'
import { CassetteCard } from '../CassetteCard/CassetteCard.tsx'
import '../AlbumLibrary/AlbumLibrary.css'

type CassetteCollectionProps = {
  albums: Album[]
  loadedId: string | null
  visible: boolean
  onSelect: (id: string) => void
}

export function CassetteCollection({ albums, loadedId, visible, onSelect }: CassetteCollectionProps) {
  const reduce = useReducedMotion()

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          className="collection-wrap"
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, y: 24 }}
          transition={{ duration: 0.35 }}
        >
          <section className="shelf" aria-label="Cassette collection">
            <div className="shelf__rail">
              <span>Collection</span>
              <span>{albums.length} tapes</span>
            </div>
            <div className="shelf__row">
              {albums.map((album) => (
                <CassetteCard
                  key={album.id}
                  album={album}
                  inDeck={album.id === loadedId}
                  onSelect={onSelect}
                />
              ))}
            </div>
          </section>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
