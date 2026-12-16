import { useEffect, useMemo, useState } from 'react'
import { cassetteShells } from '../data/albums.ts'
import { loadCassetteDirectory, loadPlaces, searchStations, type StationQuery } from '../radio/client.ts'
import type { Album, Motif, Station } from '../types.ts'

const directoryKey = 'side-b-radio-directory'
const libraryKey = 'side-b-radio-cassettes'
const directoryTtl = 1000 * 60 * 60 * 6
const motifs: Motif[] = ['midnight', 'afterglow', 'bluehour', 'static', 'neon', 'frequencies']

type CustomCassette = {
  id: string
  title: string
  artist: string
  motif: Motif
  stations: Station[]
}

type LibrarySave = {
  custom: CustomCassette[]
  extra: Record<string, Station[]>
  hidden: Record<string, string[]>
}

const emptyLibrary: LibrarySave = { custom: [], extra: {}, hidden: {} }

function readJson<T>(storage: Storage, key: string): T | null {
  try {
    const raw = storage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : null
  } catch {
    return null
  }
}

function loadLibrary(): LibrarySave {
  return readJson<LibrarySave>(localStorage, libraryKey) ?? emptyLibrary
}

function saveLibrary(library: LibrarySave) {
  localStorage.setItem(libraryKey, JSON.stringify(library))
}

function composeStations(id: string, directory: Record<string, Station[]>, library: LibrarySave, custom?: CustomCassette) {
  const hidden = new Set(library.hidden[id] ?? [])
  const base = (custom?.stations ?? directory[id] ?? []).filter((station) => !hidden.has(station.id))
  const extra = (library.extra[id] ?? []).filter((station) => !base.some((item) => item.id === station.id) && !hidden.has(station.id))
  return [...base, ...extra]
}

export function useRadio() {
  const [directory, setDirectory] = useState<Record<string, Station[]>>({})
  const [library, setLibrary] = useState<LibrarySave>(() => loadLibrary())
  const [ready, setReady] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [countries, setCountries] = useState<string[]>([])
  const [languages, setLanguages] = useState<string[]>([])
  const [results, setResults] = useState<Station[]>([])
  const [searching, setSearching] = useState(false)

  useEffect(() => {
    const cached = readJson<{ at: number; directory: Record<string, Station[]> }>(sessionStorage, directoryKey)
    if (cached && Date.now() - cached.at < directoryTtl) setDirectory(cached.directory)
    let active = true
    loadPlaces()
      .then((places) => {
        if (!active) return
        setCountries(places.countries)
        setLanguages(places.languages)
      })
      .catch(() => {
        /* Country and language lists are optional filters. */
      })
    const directoryPromise = cached ? Promise.resolve(cached.directory) : loadCassetteDirectory()
    directoryPromise
      .then((nextDirectory) => {
        if (!active) return
        setDirectory(nextDirectory)
        sessionStorage.setItem(directoryKey, JSON.stringify({ at: Date.now(), directory: nextDirectory }))
        setReady(true)
      })
      .catch(() => {
        if (!active) return
        setReady(true)
        setMessage('The radio directory could not be reached. Check the connection and try again.')
      })
    return () => {
      active = false
    }
  }, [])

  const albums = useMemo(() => {
    const builtIn = cassetteShells.map((shell) => ({
      ...shell,
      stations: composeStations(shell.id, directory, library),
    }))
    const custom: Album[] = []
    library.custom.forEach((cassette, index) => {
      const shell = cassetteShells.find((item) => item.motif === cassette.motif) ?? cassetteShells[0]
      if (!shell) return
      custom.push({
        ...shell,
        id: cassette.id,
        title: cassette.title,
        artist: cassette.artist || 'Personal',
        year: '----',
        catalog: `CU-${String(index + 1).padStart(2, '0')}`,
        tape: 'Normal',
        packLeft: 0.35 + (index % 5) * 0.1,
        stations: composeStations(cassette.id, directory, library, cassette),
        custom: true,
      })
    })
    return [...builtIn, ...custom]
  }, [directory, library])

  function update(next: LibrarySave) {
    setLibrary(next)
    saveLibrary(next)
  }

  function addStation(albumId: string, station: Station) {
    const custom = library.custom.find((item) => item.id === albumId)
    if (custom) {
      if (custom.stations.some((item) => item.id === station.id)) return
      update({
        ...library,
        custom: library.custom.map((item) =>
          item.id === albumId ? { ...item, stations: [...item.stations, station] } : item,
        ),
      })
      return
    }
    const hidden = (library.hidden[albumId] ?? []).filter((id) => id !== station.id)
    const extra = library.extra[albumId] ?? []
    const inDirectory = (directory[albumId] ?? []).some((item) => item.id === station.id)
    update({
      ...library,
      hidden: { ...library.hidden, [albumId]: hidden },
      extra: inDirectory || extra.some((item) => item.id === station.id)
        ? library.extra
        : { ...library.extra, [albumId]: [...extra, station] },
    })
  }

  function removeStation(albumId: string, stationId: string) {
    const custom = library.custom.find((item) => item.id === albumId)
    if (custom) {
      update({
        ...library,
        custom: library.custom.map((item) =>
          item.id === albumId ? { ...item, stations: item.stations.filter((station) => station.id !== stationId) } : item,
        ),
      })
      return
    }
    const hidden = [...new Set([...(library.hidden[albumId] ?? []), stationId])]
    update({
      ...library,
      hidden: { ...library.hidden, [albumId]: hidden },
      extra: {
        ...library.extra,
        [albumId]: (library.extra[albumId] ?? []).filter((station) => station.id !== stationId),
      },
    })
  }

  function createCassette(title: string, artist: string) {
    const name = title.trim()
    if (!name) return
    const cassette: CustomCassette = {
      id: `custom-${crypto.randomUUID()}`,
      title: name,
      artist: artist.trim() || 'Personal',
      motif: motifs[library.custom.length % motifs.length] ?? 'midnight',
      stations: [],
    }
    update({ ...library, custom: [...library.custom, cassette] })
  }

  function renameCassette(albumId: string, title: string, artist: string) {
    const name = title.trim()
    if (!name) return
    const custom = library.custom.find((item) => item.id === albumId)
    if (!custom) return
    update({
      ...library,
      custom: library.custom.map((item) =>
        item.id === albumId ? { ...item, title: name, artist: artist.trim() || item.artist } : item,
      ),
    })
  }

  function removeCassette(albumId: string) {
    update({
      ...library,
      custom: library.custom.filter((item) => item.id !== albumId),
    })
  }

  async function search(query: StationQuery) {
    setSearching(true)
    try {
      const stations = await searchStations(query)
      setResults(stations)
      setMessage(stations.length === 0 ? 'No matching stations with a working HTTPS stream.' : null)
    } catch {
      setResults([])
      setMessage('The radio directory could not be reached.')
    } finally {
      setSearching(false)
    }
  }

  return {
    ready,
    message,
    albums,
    countries,
    languages,
    results,
    searching,
    addStation,
    removeStation,
    createCassette,
    renameCassette,
    removeCassette,
    search,
  }
}
