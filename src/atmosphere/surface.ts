import { useCallback, useEffect, useRef } from 'react'

export type Paint = (
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  delta: number,
  animated: boolean,
) => boolean | void

/** A surface can be invalidated by input even while its animation is paused. */
export function useSurface(paint: Paint, moving = false, maxDpr = 1.5, motion = true) {
  const ref = useRef<HTMLCanvasElement>(null)
  const requestPaint = useRef<(() => void) | null>(null)
  const invalidate = useCallback(() => requestPaint.current?.(), [])

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0
    let timer = 0
    let last = 0
    let width = 0
    let height = 0
    let scale = 0

    const stop = () => {
      cancelAnimationFrame(frame)
      clearTimeout(timer)
      frame = timer = last = 0
    }

    const draw = (now: number) => {
      frame = 0
      if (document.hidden || !width || !height) return
      const animated = motion && !reduced.matches
      const delta = animated && last ? Math.min((now - last) / 1000, 0.1) : 0
      last = now
      ctx.clearRect(0, 0, width, height)
      const needsMotion = paint(ctx, width, height, delta, animated)
      if (animated && (moving || needsMotion)) {
        timer = window.setTimeout(() => {
          timer = 0
          frame = requestAnimationFrame(draw)
        }, 23)
      } else last = 0
    }
    const request = () => {
      if (!frame && !timer && !document.hidden) frame = requestAnimationFrame(draw)
    }
    requestPaint.current = request

    const refresh = (force = true) => {
      const nextWidth = canvas.clientWidth
      const nextHeight = canvas.clientHeight
      const nextScale = Math.min(
        devicePixelRatio || 1,
        maxDpr,
        Math.sqrt(2_400_000 / Math.max(1, nextWidth * nextHeight)),
      )
      if (!force && nextWidth === width && nextHeight === height && nextScale === scale) return
      stop()
      width = nextWidth
      height = nextHeight
      scale = nextScale
      const pixelsWide = Math.round(width * scale)
      const pixelsHigh = Math.round(height * scale)
      if (canvas.width !== pixelsWide || canvas.height !== pixelsHigh) {
        canvas.width = pixelsWide
        canvas.height = pixelsHigh
      }
      ctx.setTransform(scale, 0, 0, scale, 0, 0)
      draw(performance.now())
    }

    const observer = new ResizeObserver(() => refresh(false))
    const refreshMotion = () => refresh()
    observer.observe(canvas)
    reduced.addEventListener('change', refreshMotion)
    document.addEventListener('visibilitychange', refreshMotion)
    refresh()
    return () => {
      stop()
      requestPaint.current = null
      observer.disconnect()
      reduced.removeEventListener('change', refreshMotion)
      document.removeEventListener('visibilitychange', refreshMotion)
    }
  }, [paint, moving, maxDpr, motion])

  return { ref, invalidate }
}
