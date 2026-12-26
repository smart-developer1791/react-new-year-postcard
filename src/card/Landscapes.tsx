import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import type { Settings } from '../config/settings'
import type { createFrost } from './frost/transition'
import { photographs } from './backdrops'

type Props = Pick<Settings, 'slide' | 'paused' | 'transition' | 'transitionMs'>

export default function Landscapes({ slide, paused, transition, transitionMs }: Props) {
  const [shown, setShown] = useState(slide)
  const [loaded, setLoaded] = useState<Record<number, boolean>>({})
  const [immediate, setImmediate] = useState(false)
  const images = useRef<(HTMLImageElement | null)[]>([])
  const surface = useRef<HTMLCanvasElement>(null)
  const renderer = useRef<ReturnType<typeof createFrost> | undefined>(undefined)

  useEffect(
    () => () => {
      renderer.current?.dispose()
      renderer.current = undefined
    },
    [],
  )
  useLayoutEffect(() => surface.current?.classList.remove('active'), [shown])

  useEffect(() => {
    const canvas = surface.current
    if (!loaded[slide] || slide === shown || !canvas) return
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    const from = images.current[shown]
    const to = images.current[slide]
    if (document.hidden || reduced.matches || paused || transition !== 'Frost dissolve' || !from || !to) {
      setImmediate(document.hidden || reduced.matches || paused)
      setShown(slide)
      return
    }
    let finished = false
    let frame = 0
    let lastProgress = 0
    const finish = (direct: boolean) => {
      if (finished) return
      finished = true
      clearTimeout(watchdog)
      cancelAnimationFrame(frame)
      setImmediate(direct)
      setShown(slide)
      if (!direct) canvas.classList.remove('active')
    }
    const watchdog = window.setTimeout(() => finish(lastProgress > 0.85), transitionMs + 400)
    const suspend = () => {
      if (document.hidden || reduced.matches) finish(true)
    }
    document.addEventListener('visibilitychange', suspend)
    reduced.addEventListener('change', suspend)
    import('./frost/transition')
      .then(({ createFrost }) => {
        if (finished) return
        renderer.current ??= createFrost(canvas)
        const effect = renderer.current
        if (!effect) {
          finish(false)
          return
        }
        let start: number | undefined
        let lastDraw = 0
        const draw = (now: number) => {
          start ??= now
          const elapsed = Math.min(1, (now - start) / transitionMs)
          if (now - lastDraw < 39 && elapsed < 1) {
            frame = requestAnimationFrame(draw)
            return
          }
          lastDraw = now
          // Same cubic ease-in-out as the slider.
          const eased = elapsed < 0.5 ? 4 * elapsed ** 3 : 1 - (-2 * elapsed + 2) ** 3 / 2
          try {
            if (!effect.draw(from, to, eased)) {
              finish(false)
              return
            }
            lastProgress = elapsed
            canvas.classList.add('active')
            if (elapsed < 1) frame = requestAnimationFrame(draw)
            else finish(true)
          } catch {
            finish(false)
          }
        }
        frame = requestAnimationFrame(draw)
      })
      .catch(() => finish(false))
    return () => {
      finished = true
      clearTimeout(watchdog)
      cancelAnimationFrame(frame)
      canvas.classList.remove('active')
      document.removeEventListener('visibilitychange', suspend)
      reduced.removeEventListener('change', suspend)
    }
  }, [slide, shown, loaded, paused, transition, transitionMs])

  return (
    <div
      className="hero-photographs"
      data-transition={paused || immediate ? 'Cut' : transition}
      style={{ '--fade-ms': transitionMs + 'ms' } as CSSProperties}
    >
      {photographs.map(
        (photo, index) =>
          (index === slide || index === shown || loaded[index]) && (
            <picture
              key={photo.id}
              className={index === shown ? 'visible' : ''}
              aria-hidden={index !== shown}
            >
              <source media="(max-width: 680px)" srcSet={'/images/' + photo.id + '-sm.webp'} />
              <img
                src={'/images/' + photo.id + '.webp'}
                alt={photo.alt}
                ref={(node) => {
                  images.current[index] = node
                }}
                fetchPriority={index === shown || index === slide ? 'high' : 'auto'}
                onLoad={() =>
                  setLoaded((previous) => (previous[index] ? previous : { ...previous, [index]: true }))
                }
              />
            </picture>
          ),
      )}
      <canvas ref={surface} className="frost-transition" aria-hidden="true" />
    </div>
  )
}
