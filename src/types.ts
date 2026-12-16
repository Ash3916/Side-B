export type Motif =
  | 'midnight'
  | 'afterglow'
  | 'bluehour'
  | 'static'
  | 'neon'
  | 'frequencies'

export type TapeType = 'Normal' | 'CrO2' | 'Metal'

export type ReelMotion = 'idle' | 'play' | 'fast' | 'rew'

export type DeckPhase = 'empty' | 'inserting' | 'loaded' | 'ejecting'

export type TransportMode = 'stopped' | 'connecting' | 'playing' | 'paused' | 'rewind' | 'forward'

export type Station = {
  id: string
  name: string
  country: string
  language: string
  tags: string
  favicon: string
  homepage: string
  streamUrl: string
  codec: string
  bitrate: number
}

export type AlbumColors = {
  shell: string
  shellDeep: string
  label: string
  ink: string
  accent: string
  paper: string
}

export type VisualizerType = Motif

export type VisualizerParams = {
  density: number
  speed: number
  bassHz: number
  midHz: number
  lfo: number
}

export type AlbumScene = {
  primary: string
  secondary: string
  background: string
  visualizer: VisualizerType
  params: VisualizerParams
}

export type Album = {
  id: string
  title: string
  artist: string
  year: string
  catalog: string
  tape: TapeType
  motif: Motif
  packLeft: number
  colors: AlbumColors
  scene: AlbumScene
  stations: Station[]
  custom?: boolean
}
