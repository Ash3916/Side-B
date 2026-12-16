import { useEffect, useRef } from 'react'
import type { Bands } from '../../audio/reactiveAudio.ts'
import type { Album } from '../../types.ts'
import { drawScene } from './drawScene.ts'
import './AlbumVisualizer.css'

type AlbumVisualizerProps = {
  album: Album
  reactive: boolean
  sample: (active: boolean) => Bands
}

export function AlbumVisualizer({ album, reactive, sample }: AlbumVisualizerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const albumRef = useRef(album)
  const reactiveRef = useRef(reactive)
  const sampleRef = useRef(sample)
  const redrawRef = useRef<(() => void) | null>(null)

  useEffect(() => {
    albumRef.current = album
    reactiveRef.current = reactive
    sampleRef.current = sample
  }, [album, reactive, sample])

  useEffect(() => {
    const canvas = canvasRef.current
    const parent = canvas?.parentElement
    if (!canvas || !parent) return

    const resize = () => {
      const rect = parent.getBoundingClientRect()
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      canvas.width = Math.max(1, Math.floor(rect.width * dpr))
      canvas.height = Math.max(1, Math.floor(rect.height * dpr))
    }
    resize()
    const observer = new ResizeObserver(() => {
      resize()
      redrawRef.current?.()
    })
    observer.observe(parent)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const context = canvas.getContext('2d')
    if (!context) return

    let frame = 0
    let time = 0
    let last = performance.now()
    let stopped = false
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')

    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const reduce = media.matches
      const current = albumRef.current
      const active = reactiveRef.current && !reduce
      if (active) time += dt * current.scene.params.speed
      const bands = sampleRef.current(active)
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      const width = canvas.width / dpr
      const height = canvas.height / dpr
      if (width <= 0 || height <= 0) return
      context.setTransform(dpr, 0, 0, dpr, 0, 0)
      drawScene({
        ctx: context,
        width,
        height,
        time: reduce ? 0 : time,
        bands: active ? bands : { bass: bands.bass * 0.2, mid: 0, treble: 0 },
        reactive: active,
        album: current,
      })
    }

    const loop = (now: number) => {
      if (stopped || document.hidden) return
      draw(now)
      if (!media.matches) frame = window.requestAnimationFrame(loop)
    }

    const resume = () => {
      if (stopped || document.hidden || media.matches) return
      last = performance.now()
      frame = window.requestAnimationFrame(loop)
    }

    redrawRef.current = () => draw(performance.now())
    frame = window.requestAnimationFrame(loop)
    document.addEventListener('visibilitychange', resume)
    media.addEventListener('change', resume)
    return () => {
      stopped = true
      redrawRef.current = null
      window.cancelAnimationFrame(frame)
      document.removeEventListener('visibilitychange', resume)
      media.removeEventListener('change', resume)
    }
  }, [])

  return <canvas ref={canvasRef} className="visualizer" aria-hidden="true" />
}
