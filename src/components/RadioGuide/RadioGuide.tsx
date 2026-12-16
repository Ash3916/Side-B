import { useState } from 'react'
import type { Album, Station } from '../../types.ts'
import '../MusicLibrary/MusicLibrary.css'

type RadioGuideProps = {
  visible: boolean
  ready: boolean
  searching: boolean
  message: string | null
  albums: Album[]
  countries: string[]
  languages: string[]
  results: Station[]
  activeAlbum: Album | null
  activeStationId: string | null
  onSearch: (query: { name: string; country: string; language: string; tag: string }) => void
  onTune: (stationId: string) => void
  onAdd: (albumId: string, station: Station) => void
  onRemoveStation: (albumId: string, stationId: string) => void
  onCreate: (title: string, artist: string) => void
  onRename: (albumId: string, title: string, artist: string) => void
  onRemoveCassette: (albumId: string) => void
}

export function RadioGuide({
  visible,
  ready,
  searching,
  message,
  albums,
  countries,
  languages,
  results,
  activeAlbum,
  activeStationId,
  onSearch,
  onTune,
  onAdd,
  onRemoveStation,
  onCreate,
  onRename,
  onRemoveCassette,
}: RadioGuideProps) {
  const [name, setName] = useState('')
  const [country, setCountry] = useState('')
  const [language, setLanguage] = useState('')
  const [tag, setTag] = useState('')
  const [title, setTitle] = useState('')
  const [artist, setArtist] = useState('')

  if (!visible) return null

  return (
    <section className="library" aria-label="Radio directory">
      <div className="library__bar">
        <div>
          <h2>Radio directory</h2>
          <p>Stations are streamed live. Nothing is downloaded or stored as audio. Lists are saved in this browser.</p>
        </div>
      </div>
      {message ? <p className="library__message">{message}</p> : null}
      {!ready ? <p className="library__empty">Finding stations for each cassette…</p> : null}

      <form
        className="library__create"
        onSubmit={(event) => {
          event.preventDefault()
          onSearch({ name, country, language, tag })
        }}
      >
        <h3>Find a station</h3>
        <label>
          Name
          <input value={name} onChange={(event) => setName(event.target.value)} />
        </label>
        <label>
          Country
          <select value={country} onChange={(event) => setCountry(event.target.value)}>
            <option value="">Any</option>
            {countries.map((item) => (
              <option key={item} value={item}>{item}</option>
            ))}
          </select>
        </label>
        <label>
          Language
          <select value={language} onChange={(event) => setLanguage(event.target.value)}>
            <option value="">Any</option>
            {languages.map((item) => (
              <option key={item} value={item}>{item}</option>
            ))}
          </select>
        </label>
        <label>
          Genre
          <input value={tag} onChange={(event) => setTag(event.target.value)} placeholder="jazz" />
        </label>
        <button type="submit" className="library__import" disabled={searching}>
          {searching ? 'Searching…' : 'Search'}
        </button>
      </form>

      {results.length > 0 ? (
        <div className="library__tracks">
          <h3>Results</h3>
          <ul>
            {results.map((station) => (
              <StationRow key={station.id} station={station} albums={albums} onAdd={onAdd} />
            ))}
          </ul>
        </div>
      ) : null}

      <div className="library__albums">
        <h3>{activeAlbum ? activeAlbum.title : 'Cassette'}</h3>
        {activeAlbum ? (
          <ol>
            {activeAlbum.stations.map((station) => (
              <li key={station.id}>
                <button type="button" onClick={() => onTune(station.id)}>
                  {station.id === activeStationId ? 'Tuned' : 'Tune'}
                </button>
                <span>
                  {station.name} · {station.country}{station.tags ? ` · ${station.tags.split(',')[0]}` : ''}
                  {station.codec ? ` · ${station.codec}` : ''}
                  {station.bitrate ? ` ${station.bitrate}kbps` : ''}
                </span>
                <button type="button" onClick={() => onRemoveStation(activeAlbum.id, station.id)}>
                  Remove
                </button>
              </li>
            ))}
          </ol>
        ) : (
          <p className="library__empty">Insert a cassette to browse its stations. Rewind and fast forward step through them.</p>
        )}
        {activeAlbum && activeAlbum.stations.length === 0 ? (
          <p className="library__empty">No stations on this cassette yet.</p>
        ) : null}

        {albums.filter((album) => album.custom).map((album) => (
          <CustomEditor key={album.id} album={album} onRename={onRename} onRemove={onRemoveCassette} />
        ))}

        <form
          className="library__create"
          onSubmit={(event) => {
            event.preventDefault()
            onCreate(title, artist)
            setTitle('')
            setArtist('')
          }}
        >
          <h3>New cassette</h3>
          <label>
            Name
            <input value={title} onChange={(event) => setTitle(event.target.value)} required />
          </label>
          <label>
            Vibe
            <input value={artist} onChange={(event) => setArtist(event.target.value)} />
          </label>
          <button type="submit">Create cassette</button>
        </form>
      </div>
    </section>
  )
}

function StationRow({
  station,
  albums,
  onAdd,
}: {
  station: Station
  albums: Album[]
  onAdd: (albumId: string, station: Station) => void
}) {
  const [albumId, setAlbumId] = useState(albums[0]?.id ?? '')
  return (
    <li>
      <div className="library__identity">
        <strong>{station.name}</strong>
        <span>
          {station.country}
          {station.language ? ` · ${station.language}` : ''}
          {station.tags ? ` · ${station.tags.split(',').slice(0, 3).join(', ')}` : ''}
          {station.codec ? ` · ${station.codec}` : ''}
          {station.bitrate ? ` ${station.bitrate}kbps` : ''}
        </span>
      </div>
      <select value={albumId} onChange={(event) => setAlbumId(event.target.value)}>
        {albums.map((album) => (
          <option key={album.id} value={album.id}>{album.title}</option>
        ))}
      </select>
      <button type="button" disabled={!albumId} onClick={() => onAdd(albumId, station)}>
        Add
      </button>
    </li>
  )
}

function CustomEditor({
  album,
  onRename,
  onRemove,
}: {
  album: Album
  onRename: (albumId: string, title: string, artist: string) => void
  onRemove: (albumId: string) => void
}) {
  const [title, setTitle] = useState(album.title)
  const [artist, setArtist] = useState(album.artist)
  return (
    <article className="library__album">
      <form
        onSubmit={(event) => {
          event.preventDefault()
          onRename(album.id, title, artist)
        }}
      >
        <label>
          Cassette
          <input value={title} onChange={(event) => setTitle(event.target.value)} required />
        </label>
        <label>
          Vibe
          <input value={artist} onChange={(event) => setArtist(event.target.value)} />
        </label>
        <button type="submit">Rename</button>
        <button type="button" onClick={() => onRemove(album.id)}>Remove cassette</button>
      </form>
    </article>
  )
}
