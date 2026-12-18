import { useEffect, useState } from 'react'
import { installButtonClicks } from './audio/buttonClick.ts'
import { getPlayback } from './audio/playbackManager.ts'
import { CassetteCollection } from './components/CassetteCollection/CassetteCollection.tsx'
import { LibraryEnvironment } from './components/LibraryEnvironment/LibraryEnvironment.tsx'
import { ListeningEnvironment } from './components/ListeningEnvironment/ListeningEnvironment.tsx'
import { RadioGuide } from './components/RadioGuide/RadioGuide.tsx'
import { WalkmanPlayer } from './components/WalkmanPlayer/WalkmanPlayer.tsx'
import { useDeck } from './hooks/useDeck.ts'
import { useRadio } from './hooks/useRadio.ts'

export default function App() {
  const radio = useRadio()
  const deck = useDeck(radio.albums)
  const [dolby, setDolby] = useState(true)
  const [volume, setVolume] = useState(70)
  const [listeningId, setListeningId] = useState<string | null>(null)
  const listening = listeningId !== null && listeningId === deck.loadedId && deck.phase !== 'empty'
  const audible = listening && deck.transport === 'playing'
  const player = getPlayback()

  useEffect(() => installButtonClicks(), [])

  useEffect(() => {
    player.setVolume(volume)
  }, [player, volume])

  return (
    <LibraryEnvironment listening={listening}>
      <ListeningEnvironment
        album={listening ? deck.album : null}
        reactive={audible}
        sample={player.sample}
      />
      <div className="stage">
        <WalkmanPlayer
          album={deck.album}
          phase={deck.phase}
          transport={deck.transport}
          trackIndex={deck.stationIndex}
          notice={deck.notice}
          dolby={dolby}
          volume={volume}
          onVolume={setVolume}
          onDolby={setDolby}
          onPlay={() => {
            const started = deck.play()
            if (started && deck.loadedId) setListeningId(deck.loadedId)
          }}
          onPause={deck.pause}
          onRewind={deck.rewind}
          onForward={deck.forward}
          onEject={deck.eject}
        />
        <CassetteCollection
          albums={radio.albums}
          loadedId={deck.loadedId}
          visible={!listening}
          onSelect={deck.selectAlbum}
        />
        <RadioGuide
          visible={!listening}
          ready={radio.ready}
          searching={radio.searching}
          message={radio.message}
          albums={radio.albums}
          countries={radio.countries}
          languages={radio.languages}
          results={radio.results}
          activeAlbum={deck.phase === 'loaded' ? deck.album : null}
          activeStationId={deck.station?.id ?? null}
          onSearch={(query) => {
            void radio.search(query)
          }}
          onTune={deck.tune}
          onAdd={radio.addStation}
          onRemoveStation={(albumId, stationId) => {
            if (deck.station?.id === stationId && deck.transport !== 'stopped') {
              deck.pause()
            }
            radio.removeStation(albumId, stationId)
          }}
          onCreate={radio.createCassette}
          onRename={radio.renameCassette}
          onRemoveCassette={(albumId) => {
            deck.releaseAlbum(albumId)
            radio.removeCassette(albumId)
          }}
        />
      </div>
    </LibraryEnvironment>
  )
}
