import type { DeckPhase, ReelMotion, TransportMode } from './types.ts'

export function formatTime(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds))
  const minutes = Math.floor(safe / 60)
  const seconds = safe % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

export function deckStatus(
  phase: DeckPhase,
  transport: TransportMode,
  notice: string | null,
): string {
  if (notice) return notice
  if (phase === 'empty') return 'NO TAPE'
  if (phase === 'inserting') return 'LOAD'
  if (phase === 'ejecting') return 'EJECT'
  if (transport === 'connecting') return 'TUNE'
  if (transport === 'playing') return 'PLAY'
  if (transport === 'paused') return 'PAUSE'
  if (transport === 'rewind') return 'REW'
  if (transport === 'forward') return 'F.FWD'
  return 'STOP'
}

export function reelMotion(phase: DeckPhase, transport: TransportMode): ReelMotion {
  if (phase !== 'loaded') return 'idle'
  if (transport === 'playing') return 'play'
  if (transport === 'forward') return 'fast'
  if (transport === 'rewind') return 'rew'
  return 'idle'
}
