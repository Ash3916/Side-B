import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import type { Bands } from '../../audio/reactiveAudio.ts'
import type { Album } from '../../types.ts'
import { AlbumVisualizer } from '../AlbumVisualizer/AlbumVisualizer.tsx'
import './ListeningEnvironment.css'

type ListeningEnvironmentProps = {
  album: Album | null
  reactive: boolean
  sample: (active: boolean) => Bands
}

export function ListeningEnvironment({ album, reactive, sample }: ListeningEnvironmentProps) {
  const reduce = useReducedMotion()

  return (
    <AnimatePresence>
      {album && (
        <motion.section
          key={album.id}
          className="listening"
          aria-label={`${album.title} illustrated environment`}
          initial={reduce ? { opacity: 0 } : { opacity: 0, clipPath: 'circle(72px at 50% 42%)' }}
          animate={{ opacity: 1, clipPath: 'circle(4000px at 50% 42%)' }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, clipPath: 'circle(72px at 50% 42%)' }}
          transition={{ duration: reduce ? 0.2 : 0.7, ease: [0.22, 0.8, 0.2, 1] }}
        >
          <AlbumVisualizer album={album} reactive={reactive} sample={sample} />
        </motion.section>
      )}
    </AnimatePresence>
  )
}
