const clips = {
  click: {
    src: '/sounds/emilianodleon-select-button-ui-395763.mp3',
    volume: 0.2,
    marker: 'data-sideb-click',
  },
  insert: {
    src: '/sounds/soundreality-tape-cassette-insert-172758.mp3',
    volume: 0.32,
    marker: 'data-sideb-insert',
  },
  eject: {
    src: '/sounds/soundreality-cassette-eject-172757.mp3',
    volume: 0.32,
    marker: 'data-sideb-eject',
  },
} as const

type ClipName = keyof typeof clips

const players = new Map<ClipName, HTMLAudioElement>()
let lastCassette: { name: ClipName; at: number } | null = null

function player(name: ClipName) {
  const existing = players.get(name)
  if (existing) return existing
  const clip = clips[name]
  const audio = new Audio(clip.src)
  audio.preload = 'auto'
  audio.volume = clip.volume
  audio.hidden = true
  audio.setAttribute(clip.marker, 'true')
  document.body.appendChild(audio)
  players.set(name, audio)
  return audio
}

function prime(audio: HTMLAudioElement) {
  if (audio.dataset.primed) return
  const token = 'prime'
  audio.dataset.primed = token
  audio.muted = true
  void audio
    .play()
    .then(() => {
      if (audio.dataset.primed !== token) return
      audio.pause()
      try {
        audio.currentTime = 0
      } catch {
        /* Not seekable until the first load settles. */
      }
      audio.muted = false
      audio.dataset.primed = 'ready'
    })
    .catch(() => {
      audio.muted = false
      if (audio.dataset.primed === token) audio.dataset.primed = 'ready'
    })
}

function start(audio: HTMLAudioElement) {
  audio.dataset.primed = 'playing'
  audio.muted = false
  audio.pause()
  try {
    audio.currentTime = 0
  } catch {
    /* Not seekable until the first load settles. */
  }
  void audio.play().catch(() => {})
}

function playCassette(name: 'insert' | 'eject') {
  const now = performance.now()
  if (lastCassette && lastCassette.name === name && now - lastCassette.at < 400) return
  lastCassette = { name, at: now }
  const other = player(name === 'insert' ? 'eject' : 'insert')
  if (!other.paused) other.pause()
  start(player(name))
}

/** Starts with the cassette entering the door, once per successful insertion. */
export function playCassetteInsert() {
  playCassette('insert')
}

/** Starts with the cassette leaving the door, once per successful ejection. */
export function playCassetteEject() {
  playCassette('eject')
}

function isCassetteAction(button: HTMLButtonElement) {
  return button.dataset.sound === 'cassette'
}

/** One document listener. Radio playback uses a different element. */
export function installButtonClicks() {
  const onClick = (event: MouseEvent) => {
    const target = event.target
    if (!(target instanceof Element)) return
    const button = target.closest('button')
    if (!(button instanceof HTMLButtonElement)) return
    if (button.disabled || button.getAttribute('aria-disabled') === 'true') return
    for (const name of Object.keys(clips) as ClipName[]) prime(player(name))
    if (isCassetteAction(button)) return
    start(player('click'))
  }

  document.addEventListener('click', onClick, true)
  return () => document.removeEventListener('click', onClick, true)
}
