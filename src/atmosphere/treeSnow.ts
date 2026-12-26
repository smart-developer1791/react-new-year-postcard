import type { TreeRect } from './treeLayout'

const columns = 66
const rows = 144

export function branchLedges(sprite: HTMLCanvasElement) {
  const sample = document.createElement('canvas')
  sample.width = columns
  sample.height = rows
  const ctx = sample.getContext('2d')
  if (!ctx) return []
  ctx.drawImage(sprite, 0, 0, columns, rows)
  const { data } = ctx.getImageData(0, 0, columns, rows)
  const alpha = (x: number, y: number) =>
    data[(y * columns + Math.max(0, Math.min(columns - 1, x))) * 4 + 3] / 255
  return Array.from({ length: columns }, (_, x) => {
    const spots: number[] = []
    let previous = -8
    for (let y = 3; y < rows - 5; y++) {
      const above = (alpha(x, y - 3) + alpha(x, y - 2) + alpha(x, y - 1)) / 3
      const below = (alpha(x, y + 1) + alpha(x, y + 3) + alpha(x - 1, y + 2) + alpha(x + 1, y + 2)) / 4
      if (below > 0.38 && below - above > 0.22 && y - previous >= 6) {
        spots.push(y / rows)
        previous = y
      }
    }
    return spots
  })
}

export function createTreeSnow(ledges: readonly number[][]) {
  const deposits = ledges.map((places) => new Float32Array(places.length))
  const cache = document.createElement('canvas')
  cache.width = 240
  cache.height = 360
  const brush = cache.getContext('2d')
  let dirty = true
  let visible = false

  function localX(x: number, rect: TreeRect) {
    const t = (x - rect.x) / rect.width
    return rect.flipped ? 1 - t : t
  }
  function screenX(x: number, rect: TreeRect) {
    return rect.x + (rect.flipped ? 1 - x : x) * rect.width
  }

  function catchFlake(x: number, start: number, end: number, rate: number, rect: TreeRect) {
    if (!rate || end < rect.y || start > rect.y + rect.height) return false
    const column = Math.floor(localX(x, rect) * columns)
    const from = (start - rect.y) / rect.height
    const to = (end - rect.y) / rect.height
    const hit = ledges[column]?.find((y) => y >= from && y <= to)
    if (hit === undefined) return false
    for (let offset = -4; offset <= 4; offset++) {
      const index = column + offset
      const depth = deposits[index]
      if (!depth) continue
      let nearest = -1,
        distance = 0.035
      ledges[index].forEach((level, i) => {
        const difference = Math.abs(hit - level)
        if (difference < distance) {
          nearest = i
          distance = difference
        }
      })
      if (nearest < 0) continue
      const amount = (1 - Math.abs(offset) / 5) * (0.17 + rate * 0.0042)
      depth[nearest] = Math.min(1, depth[nearest] + amount)
    }
    visible = dirty = true
    return true
  }

  function clearAt(x: number, y: number, radius: number, rect: TreeRect) {
    if (!visible || y + radius < rect.y || y - radius > rect.y + rect.height) return 0
    const center = localX(x, rect) * columns
    const range = (radius * columns) / rect.width
    let removed = 0
    const first = Math.max(0, Math.floor(center - range))
    const last = Math.min(columns - 1, Math.ceil(center + range))
    for (let col = first; col <= last; col++) {
      const depth = deposits[col]
      if (!depth) continue
      const dx = x - screenX((col + 0.5) / columns, rect)
      ledges[col].forEach((level, index) => {
        if (!depth[index]) return
        const dy = y - (rect.y + level * rect.height - 2)
        if (dx * dx + dy * dy > radius * radius) return
        removed += depth[index]
        depth[index] = 0
      })
    }
    if (removed > 0) dirty = true
    return removed
  }

  function paint(ctx: CanvasRenderingContext2D, rect: TreeRect, opacity: number) {
    if (!brush || !visible) return
    if (dirty) {
      brush.clearRect(0, 0, cache.width, cache.height)
      dirty = false
      visible = false
      const cell = cache.width / columns
      for (let col = 0; col < ledges.length; col++) {
        ledges[col].forEach((level, index) => {
          const amount = deposits[col][index]
          if (amount < 0.015) return
          visible = true
          const x = (col + 0.5) * cell
          const y = level * cache.height
          const spread = cell * (1.1 + amount * 0.68)
          const cap = 1.15 + 3.7 * amount
          const next = ledges[col + 1]?.findIndex((tier) => Math.abs(tier - level) < 0.029) ?? -1
          const join = next >= 0 && deposits[col + 1][next] > 0.07
          const endY = join ? ledges[col + 1][next] * cache.height : y
          brush!.fillStyle = `rgba(149,179,203,${0.51 + amount * 0.35})`
          brush!.beginPath()
          brush!.moveTo(x - spread, y)
          brush!.quadraticCurveTo(x - spread * 0.28, y - cap * 1.4, x + spread * 0.67, endY - cap * 0.33)
          brush!.quadraticCurveTo(x + spread, endY + cap * 0.19, x + spread * 0.5, endY + cap * 0.39)
          brush!.quadraticCurveTo(x - spread * 0.28, y + cap * 0.4, x - spread, y)
          brush!.fill()
          brush!.fillStyle = `rgba(215,232,242,${0.34 + amount * 0.44})`
          brush!.beginPath()
          brush!.ellipse(x - 0.9, y - cap * 0.46, spread * 0.54, cap * 0.42, -0.13, 0, Math.PI * 2)
          brush!.fill()
        })
      }
    }
    if (!visible) return
    ctx.save()
    ctx.globalAlpha = opacity / 100
    if (rect.flipped) {
      ctx.translate(rect.x + rect.width, rect.y)
      ctx.scale(-1, 1)
      ctx.drawImage(cache, 0, 0, rect.width, rect.height)
    } else ctx.drawImage(cache, rect.x, rect.y, rect.width, rect.height)
    ctx.restore()
  }

  return { catchFlake, clearAt, paint }
}
