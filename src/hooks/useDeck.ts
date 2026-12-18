import { useEffect, useRef, useState } from 'react'
import { playCassetteEject, playCassetteInsert } from '../audio/buttonClick.ts'
import { getPlayback } from '../audio/playbackManager.ts'
import type { Album, DeckPhase, Station, TransportMode } from '../types.ts'

function delay(ms: number, timers: { current: number[] }) {
  return new Promise<void>((resolve) => {
    const id = window.setTimeout(() => {
      timers.current = timers.current.filter((timer) => timer !== id)
      resolve()
    }, ms)
    timers.current.push(id)
  })
}

function isPlaybackBlocked(error: unknown) {
  return error instanceof DOMException && (error.name === 'NotAllowedError' || error.name === 'AbortError')
}

export function useDeck(catalog: Album[]) {
  const [loadedId, setLoadedId] = useState<string | null>(null)
  const [phase, setPhase] = useState<DeckPhase>('empty')
  const [transport, setTransport] = useState<TransportMode>('stopped')
  const [stationId, setStationId] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const busy = useRef(false)
  const mounted = useRef(true)
  const timers = useRef<number[]>([])
  const noticeToken = useRef(0)
  const transportRef = useRef(transport)
  const phaseRef = useRef(phase)
  const playToken = useRef(0)

  const album = catalog.find((item) => item.id === loadedId) ?? null
  const stationIndex = album ? Math.max(0, album.stations.findIndex((station) => station.id === stationId)) : 0
  const station = album?.stations.find((item) => item.id === stationId) ?? album?.stations[0] ?? null

  useEffect(() => {
    mounted.current = true
    const activeTimers = timers.current
    return () => {
      mounted.current = false
      activeTimers.forEach((id) => window.clearTimeout(id))
      playToken.current += 1
      getPlayback().release()
    }
  }, [])

  useEffect(() => {
    transportRef.current = transport
    phaseRef.current = phase
  }, [transport, phase])

  useEffect(() => {
    const player = getPlayback()
    player.onError = () => {
      if (!mounted.current || phaseRef.current !== 'loaded') return
      if (transportRef.current !== 'playing' && transportRef.current !== 'connecting') return
      playToken.current += 1
      player.release()
      setTransport('stopped')
      flash('NO LINK')
    }
    return () => {
      player.onError = null
    }
  }, [])

  function flash(text: string) {
    const token = noticeToken.current + 1
    noticeToken.current = token
    setNotice(text)
    if (text === 'NO LINK') return
    void delay(1600, timers).then(() => {
      if (!mounted.current || noticeToken.current !== token) return
      setNotice(null)
    })
  }

  async function releaseTape() {
    setPhase('ejecting')
    await delay(260, timers)
    if (!mounted.current) return
    setLoadedId(null)
    setStationId(null)
    playCassetteEject()
    await delay(460, timers)
  }

  async function loadAlbum(id: string) {
    if (busy.current) return
    if (id === loadedId && phase === 'loaded') return

    busy.current = true
    playToken.current += 1
    getPlayback().release()
    setTransport('stopped')

    if (loadedId) {
      await releaseTape()
      if (!mounted.current) return
    } else {
      setPhase('inserting')
      await delay(180, timers)
      if (!mounted.current) return
    }

    const next = catalog.find((item) => item.id === id)
    setLoadedId(id)
    setStationId(next?.stations[0]?.id ?? null)
    playCassetteInsert()
    setPhase('inserting')
    await delay(740, timers)
    if (!mounted.current) return
    setPhase('loaded')
    busy.current = false
  }

  async function ejectDeck() {
    if (busy.current) return
    if (!loadedId) {
      flash('NO TAPE')
      return
    }

    busy.current = true
    playToken.current += 1
    getPlayback().release()
    setTransport('stopped')
    await releaseTape()
    if (!mounted.current) return
    setPhase('empty')
    busy.current = false
  }

  async function start(next: Station) {
    const token = playToken.current + 1
    playToken.current = token
    setStationId(next.id)
    setNotice(null)
    setTransport('connecting')
    try {
      await getPlayback().playStream(next.streamUrl)
      if (!mounted.current || playToken.current !== token) return false
      setTransport('playing')
      return true
    } catch (error) {
      if (!mounted.current || playToken.current !== token || isPlaybackBlocked(error)) {
        if (mounted.current && playToken.current === token) setTransport('stopped')
        return false
      }
      getPlayback().release()
      setTransport('stopped')
      flash('NO LINK')
      return false
    }
  }

  function play() {
    if (phase === 'inserting' || phase === 'ejecting') {
      flash('LOAD')
      return false
    }
    if (phase !== 'loaded' || !album) {
      flash('NO TAPE')
      return false
    }
    if (!station) {
      flash('EMPTY')
      return false
    }
    if (transportRef.current === 'paused' && getPlayback().audio.src === station.streamUrl) {
      setTransport('connecting')
      void getPlayback().play().then(() => {
        if (mounted.current) setTransport('playing')
      }).catch(() => {
        if (!mounted.current) return
        setTransport('stopped')
        flash('NO LINK')
      })
      return true
    }
    void start(station)
    return true
  }

  function pause() {
    if (phase !== 'loaded' || !album) {
      flash(phase === 'empty' ? 'NO TAPE' : 'LOAD')
      return
    }
    if (transportRef.current === 'connecting') {
      playToken.current += 1
      getPlayback().release()
      setTransport('stopped')
      return
    }
    if (transportRef.current !== 'playing') return
    getPlayback().pause()
    setTransport('paused')
  }

  function skip(direction: 'previous' | 'next') {
    if (phase !== 'loaded' || !album || album.stations.length === 0) {
      flash(phase === 'loaded' ? 'EMPTY' : phase === 'empty' ? 'NO TAPE' : 'LOAD')
      return
    }
    const total = album.stations.length
    const nextIndex = direction === 'next'
      ? (stationIndex + 1) % total
      : (stationIndex - 1 + total) % total
    const next = album.stations[nextIndex]
    if (!next) return
    const shouldPlay = transportRef.current === 'playing' || transportRef.current === 'connecting'
    setStationId(next.id)
    if (shouldPlay) void start(next)
    else {
      getPlayback().release()
      setTransport('stopped')
    }
  }

  function tune(id: string) {
    if (phase !== 'loaded' || !album) return
    const next = album.stations.find((item) => item.id === id)
    if (!next) return
    const shouldPlay = transportRef.current === 'playing' || transportRef.current === 'connecting'
    setStationId(next.id)
    if (shouldPlay) void start(next)
  }

  return {
    album,
    station,
    loadedId,
    phase,
    transport,
    stationIndex,
    notice,
    selectAlbum: (id: string) => {
      void loadAlbum(id)
    },
    eject: () => {
      void ejectDeck()
    },
    play,
    pause,
    rewind: () => skip('previous'),
    forward: () => skip('next'),
    tune,
    releaseAlbum: (id: string) => {
      if (loadedId !== id) return
      playToken.current += 1
      getPlayback().release()
      busy.current = false
      setLoadedId(null)
      setStationId(null)
      setPhase('empty')
      setTransport('stopped')
    },
  }
}
