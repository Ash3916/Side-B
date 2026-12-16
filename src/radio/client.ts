import type { Station } from '../types.ts'
import { cassetteTags } from './presets.ts'

const servers = [
  'https://de1.api.radio-browser.info',
  'https://fi1.api.radio-browser.info',
  'https://de2.api.radio-browser.info',
]

type RawStation = {
  stationuuid?: string
  name?: string
  country?: string
  language?: string
  tags?: string
  favicon?: string
  homepage?: string
  url?: string
  url_resolved?: string
  codec?: string
  bitrate?: number
  lastcheckok?: number
}

export type StationQuery = {
  name?: string
  country?: string
  language?: string
  tag?: string
  limit?: number
}

let preferredServer = servers[0] ?? ''

const maxInFlight = 2
let inFlight = 0
const waiters: Array<() => void> = []

function acquireSlot() {
  if (inFlight < maxInFlight) {
    inFlight += 1
    return Promise.resolve()
  }
  return new Promise<void>((resolve) => {
    waiters.push(() => {
      inFlight += 1
      resolve()
    })
  })
}

function releaseSlot() {
  inFlight -= 1
  const next = waiters.shift()
  if (next) next()
}

async function requestJson<T>(path: string): Promise<T> {
  await acquireSlot()
  try {
    const order = [preferredServer, ...servers.filter((server) => server !== preferredServer)]
    let lastError: unknown = new Error('Radio directory unavailable')
    for (const server of order) {
      try {
        const response = await fetch(`${server}${path}`, { headers: { Accept: 'application/json' } })
        if (response.status === 429 || response.status === 503) {
          await new Promise((resolve) => window.setTimeout(resolve, 700))
          throw new Error(`Directory responded ${response.status}`)
        }
        if (!response.ok) throw new Error(`Directory responded ${response.status}`)
        preferredServer = server
        return (await response.json()) as T
      } catch (error) {
        lastError = error
      }
    }
    throw lastError
  } finally {
    releaseSlot()
  }
}

function httpsUrl(station: RawStation) {
  const resolved = station.url_resolved || station.url || ''
  return resolved.startsWith('https://') ? resolved : ''
}

export function toStation(station: RawStation): Station | null {
  const streamUrl = httpsUrl(station)
  if (!streamUrl || station.lastcheckok === 0 || !station.stationuuid || !station.name) return null
  return {
    id: station.stationuuid,
    name: station.name,
    country: station.country || 'Unknown',
    language: station.language || '',
    tags: station.tags || '',
    favicon: station.favicon || '',
    homepage: station.homepage || '',
    streamUrl,
    codec: station.codec || '',
    bitrate: station.bitrate || 0,
  }
}

function searchPath(query: StationQuery) {
  const params = new URLSearchParams({
    hidebroken: 'true',
    order: 'votes',
    reverse: 'true',
    limit: String(query.limit ?? 40),
  })
  if (query.name?.trim()) params.set('name', query.name.trim())
  if (query.country?.trim()) params.set('country', query.country.trim())
  if (query.language?.trim()) params.set('language', query.language.trim())
  if (query.tag?.trim()) params.set('tag', query.tag.trim())
  return `/json/stations/search?${params.toString()}`
}

export async function searchStations(query: StationQuery) {
  const rows = await requestJson<RawStation[]>(searchPath(query))
  const unique = new Map<string, Station>()
  for (const row of rows) {
    const station = toStation(row)
    if (station) unique.set(station.id, station)
  }
  return [...unique.values()]
}

export async function loadCassetteDirectory() {
  const entries = Object.entries(cassetteTags)
  const directory: Record<string, Station[]> = {}
  await Promise.all(
    entries.map(async ([id, tags]) => {
      const batches = await Promise.all(tags.map(async (tag) => {
        try {
          return await searchStations({ tag, limit: 12 })
        } catch {
          return []
        }
      }))
      const unique = new Map<string, Station>()
      for (const station of batches.flat()) unique.set(station.id, station)
      directory[id] = [...unique.values()].slice(0, 16)
    }),
  )
  return directory
}

export async function loadPlaces() {
  const [countries, languages] = await Promise.all([
    requestJson<Array<{ name: string; stationcount: number }>>('/json/countries'),
    requestJson<Array<{ name: string; stationcount: number }>>('/json/languages'),
  ])
  const byCount = (left: { stationcount: number }, right: { stationcount: number }) => right.stationcount - left.stationcount
  return {
    countries: countries.filter((item) => item.name && item.stationcount > 15).sort(byCount).slice(0, 40).map((item) => item.name).sort(),
    languages: languages.filter((item) => item.name && item.stationcount > 10).sort(byCount).slice(0, 24).map((item) => item.name).sort(),
  }
}
