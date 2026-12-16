import type { Album, VisualizerType } from '../../types.ts'
import type { Bands } from '../../audio/reactiveAudio.ts'

const INK = '#1A1423'

export type DrawView = {
  ctx: CanvasRenderingContext2D
  width: number
  height: number
  time: number
  bands: Bands
  reactive: boolean
  album: Album
}

type Star = { x: number; y: number; r: number; p: number }
type Float = { x: number; y: number; s: number; p: number; kind: number }

type Field = { stars: Star[]; floats: Float[] }

const fields = new Map<string, Field>()

function hash(id: string) {
  let value = 2166136261
  for (let index = 0; index < id.length; index += 1) {
    value ^= id.charCodeAt(index)
    value = Math.imul(value, 16777619)
  }
  return value >>> 0
}

function mulberry32(seed: number) {
  let state = seed
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let next = Math.imul(state ^ (state >>> 15), 1 | state)
    next = (next + Math.imul(next ^ (next >>> 7), 61 | next)) ^ next
    return ((next ^ (next >>> 14)) >>> 0) / 4294967296
  }
}

function fieldFor(album: Album, width: number, height: number): Field {
  const key = `${album.id}:${Math.round(width)}:${Math.round(height)}`
  const cached = fields.get(key)
  if (cached) return cached
  const random = mulberry32(hash(album.id))
  const count = Math.round(16 * album.scene.params.density)
  const stars = Array.from({ length: count }, () => ({
    x: random(),
    y: random() * 0.72,
    r: 1.4 + random() * 2.8,
    p: random() * Math.PI * 2,
  }))
  const floats = Array.from({ length: Math.round(7 * album.scene.params.density) }, () => ({
    x: random(),
    y: 0.15 + random() * 0.62,
    s: 18 + random() * 42,
    p: random() * Math.PI * 2,
    kind: Math.floor(random() * 3),
  }))
  const field = { stars, floats }
  fields.set(key, field)
  return field
}

function prep(ctx: CanvasRenderingContext2D) {
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  ctx.strokeStyle = INK
  ctx.lineWidth = 3
}

function fillStroke(ctx: CanvasRenderingContext2D, color: string) {
  ctx.fillStyle = color
  ctx.fill()
  ctx.stroke()
}

function drawMidnight(view: DrawView, field: Field) {
  const { ctx, width, height, time, bands } = view
  const { primary, secondary, background } = view.album.scene
  ctx.fillStyle = background
  ctx.fillRect(0, 0, width, height)

  const pulse = 1 + bands.bass * 0.34
  const moonX = width * 0.74
  const moonY = height * 0.24
  const moonR = Math.min(width, height) * 0.11 * pulse
  ctx.beginPath()
  ctx.arc(moonX, moonY, moonR, 0, Math.PI * 2)
  fillStroke(ctx, primary)
  ctx.beginPath()
  ctx.arc(moonX + moonR * 0.28, moonY - moonR * 0.08, moonR * 0.72, 0, Math.PI * 2)
  ctx.fillStyle = background
  ctx.fill()

  for (const star of field.stars) {
    const twinkle = bands.treble * Math.sin(time * 3 + star.p)
    const radius = star.r + twinkle * 2.2
    ctx.beginPath()
    ctx.arc(star.x * width, star.y * height * 0.7, Math.max(0.8, radius), 0, Math.PI * 2)
    ctx.fillStyle = '#F7E7A1'
    ctx.fill()
  }

  const lift = bands.mid * 18
  ridge(ctx, width, height, height * 0.62 - lift, secondary, 0.16, 0)
  ridge(ctx, width, height, height * 0.74 - lift * 0.45, '#12081F', 0.1, 40)
}

function ridge(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  base: number,
  color: string,
  amp: number,
  shift: number,
) {
  ctx.beginPath()
  ctx.moveTo(0, height)
  ctx.lineTo(0, base)
  const steps = 6
  for (let index = 0; index <= steps; index += 1) {
    const x = (width / steps) * index
    const peak = index % 2 === 0 ? height * amp : height * amp * 0.35
    ctx.lineTo(x + shift * 0.2, base - peak)
  }
  ctx.lineTo(width, height)
  ctx.closePath()
  fillStroke(ctx, color)
}

function drawAfterglow(view: DrawView, field: Field) {
  const { ctx, width, height, time, bands } = view
  const { primary, secondary, background } = view.album.scene
  ctx.fillStyle = background
  ctx.fillRect(0, 0, width, height)

  const sunR = Math.min(width, height) * (0.14 + bands.bass * 0.1)
  ctx.beginPath()
  ctx.arc(width * 0.32, height * 0.4, sunR, 0, Math.PI * 2)
  fillStroke(ctx, primary)
  ctx.beginPath()
  ctx.arc(width * 0.58, height * 0.34, sunR * 0.62, 0, Math.PI * 2)
  fillStroke(ctx, '#FF5D73')

  ctx.fillStyle = secondary
  ctx.fillRect(0, height * 0.62, width, height * 0.38)
  ctx.strokeRect(0, height * 0.62, width, height * 0.38)

  hill(ctx, width, height * 0.7 - bands.mid * 16, '#FFB703', 0.12)
  hill(ctx, width, height * 0.82 - bands.mid * 8, '#E25B32', 0.08)

  field.stars.forEach((star, index) => {
    if (index % 2 !== 0) return
    const y = height * 0.2 + Math.sin(time * 1.4 + star.p) * bands.treble * 16
    ctx.beginPath()
    ctx.moveTo(star.x * width, y)
    ctx.lineTo(star.x * width + 10, y + 8)
    ctx.lineTo(star.x * width - 8, y + 12)
    ctx.closePath()
    fillStroke(ctx, '#FFF3C4')
  })
}

function hill(ctx: CanvasRenderingContext2D, width: number, base: number, color: string, amp: number) {
  ctx.beginPath()
  ctx.moveTo(0, base + 80)
  for (let x = 0; x <= width; x += 28) {
    const y = base - Math.sin(x * 0.01) * width * amp
    ctx.lineTo(x, y)
  }
  ctx.lineTo(width, base + 120)
  ctx.closePath()
  fillStroke(ctx, color)
}

function drawBlueHour(view: DrawView, field: Field) {
  const { ctx, width, height, time, bands } = view
  const { primary, secondary, background } = view.album.scene
  ctx.fillStyle = background
  ctx.fillRect(0, 0, width, height)

  waveBand(ctx, width, height, 0.42, primary, 18 + bands.bass * 36, time)
  waveBand(ctx, width, height, 0.58, '#1F6FE5', 14 + bands.bass * 22, time * 0.8 + 1)
  waveBand(ctx, width, height, 0.74, secondary, 10 + bands.bass * 14, time * 0.6 + 2)

  for (const item of field.floats) {
    const drift = Math.sin(time + item.p) * (10 + bands.mid * 28)
    const x = item.x * width + drift
    const y = item.y * height
    ctx.beginPath()
    if (item.kind === 0) ctx.arc(x, y, item.s * 0.35, 0, Math.PI * 2)
    else if (item.kind === 1) ctx.rect(x, y, item.s * 0.7, item.s * 0.45)
    else {
      ctx.moveTo(x, y)
      ctx.lineTo(x + item.s * 0.5, y + item.s * 0.4)
      ctx.lineTo(x - item.s * 0.2, y + item.s * 0.45)
      ctx.closePath()
    }
    fillStroke(ctx, item.kind === 1 ? '#F2E9D5' : '#7CFFEA')
  }

  for (const star of field.stars) {
    const radius = 1.5 + bands.treble * (2 + Math.sin(time * 4 + star.p))
    ctx.beginPath()
    ctx.arc(star.x * width, star.y * height, Math.max(1, radius), 0, Math.PI * 2)
    ctx.fillStyle = '#F2E9D5'
    ctx.fill()
  }
}

function waveBand(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  start: number,
  color: string,
  amplitude: number,
  phase: number,
) {
  ctx.beginPath()
  ctx.moveTo(0, height)
  for (let x = 0; x <= width; x += 16) {
    const y = height * start + Math.sin(x * 0.012 + phase) * amplitude
    ctx.lineTo(x, y)
  }
  ctx.lineTo(width, height)
  ctx.closePath()
  fillStroke(ctx, color)
}

function drawStatic(view: DrawView, field: Field) {
  const { ctx, width, height, time, bands } = view
  const { primary, secondary, background } = view.album.scene
  ctx.fillStyle = background
  ctx.fillRect(0, 0, width, height)

  const tilt = bands.mid * 0.12
  blocks(ctx, width * 0.12, height * 0.18, width * 0.34, height * 0.22, -0.08 - tilt, primary)
  blocks(ctx, width * 0.48, height * 0.12, width * 0.28, height * 0.16, 0.12 + tilt, secondary)
  blocks(ctx, width * 0.2, height * 0.58, width * 0.5, height * 0.12, -0.04, '#F2E9D5')

  const radius = Math.min(width, height) * (0.1 + bands.bass * 0.04)
  ctx.beginPath()
  ctx.arc(width * 0.72, height * 0.48, radius, 0, Math.PI * 2)
  fillStroke(ctx, '#FFD23F')
  ctx.beginPath()
  ctx.arc(width * 0.68, height * 0.44, radius * 0.22, 0, Math.PI * 2)
  ctx.fillStyle = INK
  ctx.fill()

  field.stars.forEach((star, index) => {
    const jump = bands.treble * Math.sin(time * 6 + star.p) * 10
    const size = 8 + (index % 3) * 4
    ctx.fillStyle = index % 2 === 0 ? '#FFF6F8' : '#2B2B33'
    ctx.fillRect(star.x * width, star.y * height + jump, size, size)
    ctx.strokeRect(star.x * width, star.y * height + jump, size, size)
  })
}

function blocks(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  rotation: number,
  color: string,
) {
  ctx.save()
  ctx.translate(x + w / 2, y + h / 2)
  ctx.rotate(rotation)
  ctx.fillStyle = color
  ctx.fillRect(-w / 2, -h / 2, w, h)
  ctx.strokeRect(-w / 2, -h / 2, w, h)
  ctx.restore()
}

function drawNeon(view: DrawView, field: Field) {
  const { ctx, width, height, time, bands } = view
  const { primary, secondary } = view.album.scene
  ctx.fillStyle = secondary
  ctx.fillRect(0, 0, width, height * 0.62)
  ctx.fillStyle = primary
  ctx.fillRect(0, height * 0.62, width, height * 0.38)
  ctx.beginPath()
  ctx.moveTo(0, height * 0.62)
  ctx.lineTo(width, height * 0.62)
  ctx.stroke()

  const sunR = Math.min(width, height) * (0.12 + bands.bass * 0.045)
  ctx.beginPath()
  ctx.arc(width * 0.7, height * 0.4, sunR, 0, Math.PI * 2)
  fillStroke(ctx, '#FFF3A0')

  palm(ctx, width * 0.18, height * 0.78, Math.sin(time) * bands.mid * 0.08)
  palm(ctx, width * 0.38, height * 0.84, Math.sin(time + 1) * bands.mid * 0.06)
  palm(ctx, width * 0.86, height * 0.8, Math.sin(time + 2) * bands.mid * -0.07)

  for (const star of field.stars) {
    const y = star.y * height * 0.5 + Math.sin(time * 2 + star.p) * bands.treble * 14
    ctx.beginPath()
    ctx.arc(star.x * width, y, 3 + bands.treble * 2, 0, Math.PI * 2)
    fillStroke(ctx, star.p > 2 ? '#7CFFEA' : '#FFFFFF')
  }
}

function palm(ctx: CanvasRenderingContext2D, x: number, y: number, sway: number) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(sway)
  ctx.fillStyle = INK
  ctx.fillRect(-7, -70, 14, 90)
  ctx.strokeRect(-7, -70, 14, 90)
  const colors = ['#146C43', '#FF7AD9', '#1F8A4C', '#FFE14A', '#146C43']
  for (let index = 0; index < 5; index += 1) {
    ctx.beginPath()
    ctx.ellipse(0, -78, 48, 12, -1 + index * 0.48, 0, Math.PI * 2)
    fillStroke(ctx, colors[index] ?? '#146C43')
  }
  ctx.restore()
}

function drawFrequencies(view: DrawView, field: Field) {
  const { ctx, width, height, time, bands } = view
  const { primary, secondary, background } = view.album.scene
  ctx.fillStyle = background
  ctx.fillRect(0, 0, width, height)

  organicHill(ctx, width, height, 0.58, secondary, 0.08 + bands.bass * 0.05, time * 0.4)
  organicHill(ctx, width, height, 0.72, '#147A4B', 0.06 + bands.bass * 0.03, time * 0.25)
  organicHill(ctx, width, height, 0.86, primary, 0.045, 0)

  for (const item of field.floats) {
    const y = item.y * height + Math.sin(time * 0.8 + item.p) * bands.mid * 26
    const x = item.x * width
    ctx.beginPath()
    ctx.arc(x, y, item.s * 0.42, 0, Math.PI * 2)
    fillStroke(ctx, item.kind === 0 ? '#F2E9D5' : '#FFD23F')
    if (item.kind === 2) {
      ctx.beginPath()
      ctx.arc(x + 16, y - 10, item.s * 0.22, 0, Math.PI * 2)
      fillStroke(ctx, primary)
    }
  }

  for (const star of field.stars) {
    const radius = 2 + bands.treble * 3 * (0.5 + 0.5 * Math.sin(time * 3 + star.p))
    ctx.beginPath()
    ctx.ellipse(star.x * width, star.y * height * 0.55, radius * 1.6, radius, star.p, 0, Math.PI * 2)
    ctx.fillStyle = '#E9FFF1'
    ctx.fill()
  }
}

function organicHill(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  start: number,
  color: string,
  amp: number,
  phase: number,
) {
  ctx.beginPath()
  ctx.moveTo(0, height)
  for (let x = 0; x <= width; x += 20) {
    const y =
      height * start +
      Math.sin(x * 0.008 + phase) * height * amp +
      Math.sin(x * 0.02 + phase) * height * amp * 0.35
    ctx.lineTo(x, y)
  }
  ctx.lineTo(width, height)
  ctx.closePath()
  fillStroke(ctx, color)
}

const drawers: Record<VisualizerType, (view: DrawView, field: Field) => void> = {
  midnight: drawMidnight,
  afterglow: drawAfterglow,
  bluehour: drawBlueHour,
  static: drawStatic,
  neon: drawNeon,
  frequencies: drawFrequencies,
}

export function drawScene(view: DrawView) {
  prep(view.ctx)
  const field = fieldFor(view.album, view.width, view.height)
  drawers[view.album.scene.visualizer](view, field)
}
