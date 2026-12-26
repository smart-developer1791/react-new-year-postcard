import { useCallback, useEffect, useMemo, useState, type RefObject } from 'react'
import type { Settings, LayerStyle } from '../config/settings'
import { createSnowdrift } from './snowdrift'
import { branchLedges, createTreeSnow } from './treeSnow'
import { treeRects } from './treeLayout'
import { createPowder, type Stroke } from './sweep'
import { useSurface, type Paint } from './surface'
import type { Sprites } from './sprites'

function createParticles() {
  let seed = 2027
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const group = (count: number) =>
    Array.from({ length: count }, () => ({
      x: random(),
      y: random(),
      depth: 0.12 + 0.88 * random(),
      phase: random() * Math.PI * 2,
    }))
  return { random, snow: group(180), crystals: group(28), time: 0 }
}

export default function Snowfall({
  settings,
  sprites,
  strokes,
  repaint,
}: {
  settings: Settings
  sprites: Sprites
  strokes: RefObject<Stroke[]>
  repaint: RefObject<(() => void) | null>
}) {
  const [particles] = useState(createParticles)
  const [drift] = useState(createSnowdrift)
  const [powder] = useState(createPowder)
  const { snow, snowflakes, trees } = settings.layers
  const { snowpack, speed, wind, treeReveal, paused } = settings
  const branchSnow = useMemo(() => {
    const ledges = sprites.trees ? branchLedges(sprites.trees) : []
    return [createTreeSnow(ledges), createTreeSnow(ledges)]
  }, [sprites.trees])

  const paint = useCallback<Paint>(
    (ctx, width, height, delta, animated) => {
      const maximum = Math.min(height * 0.21, snowpack.height * (width < 620 ? 0.68 : 1))
      const area = Math.min(1, Math.max(0.43, (width * height) / 990000))
      const step = (delta * speed) / 100
      particles.time += step
      const frames = treeRects(width, height, trees, treeReveal, sprites.trees)
      const brush = strokes.current.splice(0)
      const radius = Math.min(38, Math.max(21, width * 0.029))
      if (!animated) powder.stop()

      for (const stroke of brush) {
        const x0 = stroke.from.x * width,
          y0 = stroke.from.y * height
        const dx = stroke.to.x * width - x0,
          dy = stroke.to.y * height - y0
        const distance = Math.hypot(dx, dy)
        const steps = Math.max(1, Math.ceil(distance / (radius * 0.53)))
        const direction = { x: dx / Math.max(1, distance), y: dy / Math.max(1, distance) }
        for (let i = 1; i <= steps; i++) {
          const x = x0 + (dx * i) / steps,
            y = y0 + (dy * i) / steps
          let removed = snowpack.enabled ? drift.clearAt(x, y, radius, width, height, maximum) : 0
          if (snowpack.branches) {
            frames.forEach((frame, index) => {
              removed += branchSnow[index].clearAt(x, y, radius, frame) * 0.38
            })
          }
          if (removed > 0 && animated) powder.lift(x, y, direction, removed, particles.random)
        }
      }

      function draw(style: LayerStyle, image: HTMLCanvasElement | undefined, crystal: boolean) {
        if (!style.enabled || !image) return
        const group = crystal ? particles.crystals : particles.snow
        const count = Math.ceil(style.count * area)
        const gust = Math.sin(particles.time * 0.28) * 13
        for (let i = 0; i < count; i++) {
          const flake = group[i]
          const depth = flake.depth ** 2
          const previous = flake.y * height
          flake.y += ((19 + depth * (crystal ? 58 : 162)) * step) / height
          flake.x +=
            (((wind * 0.58 + gust) * (0.22 + 0.87 * depth) +
              Math.sin(particles.time * (0.53 + depth * 0.5) + flake.phase) * (6 + depth * 29)) *
              step) /
            width
          if (flake.x < -0.034) flake.x += 1.068
          if (flake.x > 1.034) flake.x -= 1.068
          const x = flake.x * width,
            y = flake.y * height
          const floor = snowpack.enabled ? 1 - (drift.surface(flake.x) * maximum) / height : 1
          const landsOnTree =
            step > 0 &&
            snowpack.branches &&
            depth < 0.79 &&
            x >= 0 &&
            x <= width &&
            frames.some((rect, index) => branchSnow[index].catchFlake(x, previous, y, snowpack.rate, rect))
          if (landsOnTree || flake.y >= floor) {
            if (!landsOnTree && step > 0 && snowpack.enabled && flake.x >= 0 && flake.x <= 1) {
              drift.deposit(flake.x, snowpack.rate, crystal)
            }
            flake.y = -0.023 - 0.19 * particles.random()
            flake.x = particles.random()
            continue
          }
          const size = ((crystal ? 6.5 + 14 * depth : 1.31 + 11 * depth ** 2.8) * style.size) / 100
          const ratio = size / Math.max(image.width, image.height)
          const w = image.width * ratio,
            h = image.height * ratio
          ctx.globalAlpha = (style.opacity / 100) * (0.28 + 0.63 * depth)
          if (crystal) {
            ctx.save()
            ctx.translate(x, y)
            ctx.rotate(flake.phase + particles.time * (0.12 - flake.depth * 0.35))
            ctx.drawImage(image, -w / 2, -h / 2, w, h)
            ctx.restore()
          } else ctx.drawImage(image, x - w / 2, y - h / 2, w, h)
        }
      }
      draw(snow, sprites.snow, false)
      draw(snowflakes, sprites.snowflakes, true)
      ctx.globalAlpha = 1
      if (snowpack.branches)
        frames.forEach((frame, index) => branchSnow[index].paint(ctx, frame, trees.opacity))
      if (snowpack.enabled) drift.paint(ctx, width, height, maximum, delta, brush.length > 0)
      return animated && powder.paint(ctx, sprites.snow, delta)
    },
    [
      snow,
      snowflakes,
      trees,
      sprites,
      snowpack,
      speed,
      wind,
      treeReveal,
      strokes,
      particles,
      drift,
      branchSnow,
      powder,
    ],
  )

  const moving =
    (snow.enabled && Boolean(sprites.snow)) || (snowflakes.enabled && Boolean(sprites.snowflakes))
  const { ref, invalidate } = useSurface(paint, moving, 1, !paused)
  useEffect(() => {
    repaint.current = invalidate
    return () => {
      repaint.current = null
    }
  }, [repaint, invalidate])
  return <canvas className="snowfall-canvas" aria-hidden="true" ref={ref} />
}
