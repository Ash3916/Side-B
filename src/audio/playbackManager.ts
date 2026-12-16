import { silentBands, type Bands } from './reactiveAudio.ts'

function average(data: Uint8Array, start: number, end: number) {
  let sum = 0
  const from = Math.max(0, start)
  const to = Math.min(data.length, end)
  for (let index = from; index < to; index += 1) sum += data[index] ?? 0
  return sum / Math.max(1, to - from) / 255
}

function peak(data: Uint8Array, start: number, end: number) {
  let max = 0
  const to = Math.min(data.length, end)
  for (let index = Math.max(0, start); index < to; index += 1) {
    const value = data[index] ?? 0
    if (value > max) max = value
  }
  return max / 255
}

/**
 * One HTMLAudioElement for the whole deck.
 * The element is wired through an AnalyserNode so a visualizer can read it later
 * without opening a second playback instance.
 */
class PlaybackManager {
  readonly audio = new Audio()
  private src = ''
  private context: AudioContext | null = null
  private analyser: AnalyserNode | null = null
  private streamSource: MediaStreamAudioSourceNode | null = null
  private capture: MediaStream | null = null
  private data: Uint8Array<ArrayBuffer> | null = null
  private analysable = false
  private quiet = false
  private readonly smooth: Bands = { bass: 0, mid: 0, treble: 0 }

  onTime: ((seconds: number) => void) | null = null
  onDuration: ((seconds: number) => void) | null = null
  onEnded: (() => void) | null = null
  onError: (() => void) | null = null

  constructor() {
    this.audio.preload = 'auto'
    this.audio.volume = 0.7
    this.audio.addEventListener('timeupdate', () => {
      this.onTime?.(this.audio.currentTime)
    })
    this.audio.addEventListener('ended', () => {
      this.onEnded?.()
    })
    this.audio.addEventListener('error', () => {
      if (this.quiet || !this.src || !this.audio.error) return
      this.onError?.()
    })
    const publishDuration = () => {
      if (Number.isFinite(this.audio.duration)) this.onDuration?.(this.audio.duration)
    }
    this.audio.addEventListener('loadedmetadata', publishDuration)
    this.audio.addEventListener('durationchange', publishDuration)
  }

  currentTime() {
    return Number.isFinite(this.audio.currentTime) ? this.audio.currentTime : 0
  }

  setVolume(percent: number) {
    const level = Math.min(100, Math.max(0, percent)) / 100
    this.audio.volume = level
  }

  /** Returns true when the element source is (re)loaded. */
  load(src: string) {
    this.quiet = false
    const current = this.audio.getAttribute('src')
    if (current === src && !this.audio.error) return false
    this.src = src
    this.audio.src = src
    if (this.audio.error) this.audio.load()
    return true
  }

  seek(seconds: number) {
    if (!Number.isFinite(seconds)) return
    try {
      this.audio.currentTime = Math.max(0, seconds)
    } catch {
      /* The element is not seekable until metadata arrives. */
    }
  }

  async play() {
    this.mount()
    if (this.context?.state === 'suspended') void this.context.resume()
    await this.audio.play()
  }

  /**
   * Play one remote stream. Analysis is attached only when the browser can
   * capture that stream; playback itself does not depend on the analyser.
   */
  async playStream(url: string) {
    this.mount()
    this.stopAnalysis()
    this.src = url
    this.audio.crossOrigin = null
    this.audio.src = url
    await this.audio.play()
    this.quiet = false
    this.tryAnalysis()
  }

  pause() {
    this.audio.pause()
  }

  halt() {
    this.audio.pause()
    this.seek(0)
  }

  /** Stop playback and detach the source without treating that as a missing file. */
  release() {
    this.quiet = true
    this.stopAnalysis()
    this.audio.pause()
    this.src = ''
    this.audio.removeAttribute('src')
    this.audio.load()
  }

  sample = (active: boolean): Bands => {
    const heard = active && !this.audio.paused
    if (heard && this.analysable && this.analyser && this.data && this.context?.state === 'running') {
      this.analyser.getByteFrequencyData(this.data)
      const bass = average(this.data, 1, 4)
      const mid = average(this.data, 5, 16)
      const treble = peak(this.data, 24, 140)
      this.smooth.bass += (bass - this.smooth.bass) * 0.28
      this.smooth.mid += (mid - this.smooth.mid) * 0.28
      this.smooth.treble += (treble - this.smooth.treble) * 0.34
    } else if (heard && !this.analysable) {
      const time = performance.now() / 1000
      this.smooth.bass += (0.1 + Math.sin(time * 0.28) * 0.035 - this.smooth.bass) * 0.06
      this.smooth.mid += (0.07 + Math.sin(time * 0.16 + 1.2) * 0.025 - this.smooth.mid) * 0.06
      this.smooth.treble += (0.04 + Math.sin(time * 0.11 + 2) * 0.015 - this.smooth.treble) * 0.06
    } else {
      this.smooth.bass *= 0.84
      this.smooth.mid *= 0.84
      this.smooth.treble *= 0.84
    }
    return this.smooth
  }

  private mount() {
    if (this.audio.isConnected || typeof document === 'undefined') return
    this.audio.hidden = true
    this.audio.setAttribute('data-sideb-player', 'true')
    document.body.appendChild(this.audio)
  }

  private tryAnalysis() {
    const media = this.audio as HTMLAudioElement & { captureStream?: () => MediaStream }
    if (!media.captureStream) return
    try {
      const capture = media.captureStream()
      const Context = window.AudioContext
      if (!Context) return
      if (!this.context) this.context = new Context()
      if (!this.analyser) {
        const analyser = this.context.createAnalyser()
        analyser.fftSize = 1024
        analyser.minDecibels = -80
        analyser.maxDecibels = -18
        analyser.smoothingTimeConstant = 0.65
        this.analyser = analyser
        this.data = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount))
      }
      this.streamSource = this.context.createMediaStreamSource(capture)
      this.streamSource.connect(this.analyser)
      this.capture = capture
      this.analysable = true
      void this.context.resume()
    } catch {
      this.analysable = false
    }
  }

  private stopAnalysis() {
    this.streamSource?.disconnect()
    this.streamSource = null
    this.capture?.getTracks().forEach((track) => track.stop())
    this.capture = null
    this.analysable = false
  }
}

let playback: PlaybackManager | null = null

export function getPlayback() {
  if (!playback) playback = new PlaybackManager()
  return playback
}

export { silentBands }
