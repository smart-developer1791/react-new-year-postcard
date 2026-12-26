const segments = 120

function organicHeight(x: number) {
  const mound = (center: number, width: number) => Math.exp(-((x - center) ** 2) / width ** 2)
  return Math.max(
    0,
    0.008 +
      0.26 * mound(0.97, 0.115) +
      0.18 * mound(0.055, 0.13) +
      0.103 * mound(0.42, 0.075) +
      0.035 * mound(0.69, 0.064) +
      0.014 * Math.sin(x * 52) * Math.sin(x * 7 + 0.6),
  )
}

function powderTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 96
  const ctx = canvas.getContext('2d')
  if (!ctx) return canvas
  const texture = ctx.createImageData(96, 96)
  let seed = 1928
  for (let i = 0; i < texture.data.length; i += 4) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    const light = seed >>> 24
    texture.data[i] = light > 108 ? 246 : 43
    texture.data[i + 1] = light > 108 ? 251 : 64
    texture.data[i + 2] = light > 108 ? 255 : 92
    texture.data[i + 3] = (14 + light * 0.064) * (light > 108 ? 1 : 0.66)
  }
  ctx.putImageData(texture, 0, 0)
  return canvas
}

/** Accumulation and sweeping alter the same bounded depth field. */
export function createSnowdrift() {
  const columns = Float32Array.from({ length: segments + 1 }, (_, index) => organicHeight(index / segments))
  const strip = document.createElement('canvas')
  const brush = strip.getContext('2d')
  const grain = powderTexture()
  let previousHeight = 0
  let dirty = true
  let sincePaint = 1

  function deposit(position: number, rate: number, crystal: boolean) {
    if (!rate) return
    const center = Math.round(position * segments)
    for (let offset = -10; offset <= 10; offset++) {
      const index = center + offset
      if (index < 0 || index > segments) continue
      const t = offset / 10
      const weight = (1 - t * t) ** 2
      columns[index] = Math.min(0.94, columns[index] + (weight * (crystal ? 0.039 : 0.026) * rate) / 100)
    }
    dirty = true
  }

  function clearAt(x: number, y: number, radius: number, width: number, height: number, maximum: number) {
    if (y + radius < height - maximum) return 0
    const cell = width / segments
    const first = Math.max(0, Math.floor((x - radius) / cell))
    const last = Math.min(segments, Math.ceil((x + radius) / cell))
    let removed = 0
    for (let i = first; i <= last; i++) {
      const dx = Math.abs(i * cell - x)
      if (dx >= radius || columns[i] === 0) continue
      const reach = Math.sqrt(radius * radius - dx * dx)
      const top = height - columns[i] * maximum
      const depth = Math.min(height, y + reach) - Math.max(top, y - reach)
      if (depth <= 0) continue
      const loss = Math.min(columns[i], depth / maximum)
      columns[i] -= loss
      removed += loss
    }
    if (removed) dirty = true
    return removed
  }

  function surface(position: number) {
    const index = Math.min(segments - 0.001, Math.max(0, position * segments))
    const start = Math.floor(index)
    return columns[start] + (columns[start + 1] - columns[start]) * (index - start)
  }

  function paint(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    maximum: number,
    delta: number,
    sweeping: boolean,
  ) {
    if (!brush) return
    sincePaint += delta
    const widthPixels = Math.min(1680, Math.ceil(width))
    const changed = strip.width !== widthPixels || previousHeight !== maximum
    if (changed || (dirty && (sweeping || sincePaint > 0.115 || delta === 0))) {
      if (changed) {
        strip.width = widthPixels
        strip.height = Math.ceil(maximum + 2)
        previousHeight = maximum
      } else brush.clearRect(0, 0, strip.width, strip.height)
      sincePaint = 0
      dirty = false
      const bottom = strip.height
      const span = strip.width / segments
      const edge = Array.from(columns, (amount) => bottom - amount * maximum)
      const peak = Math.min(...edge)
      if (peak < bottom - 0.5) {
        brush.beginPath()
        brush.moveTo(0, edge[0])
        for (let i = 1; i <= segments; i++) {
          brush.quadraticCurveTo((i - 1) * span, edge[i - 1], (i - 0.5) * span, (edge[i - 1] + edge[i]) / 2)
        }
        brush.lineTo(strip.width, edge[segments])
        brush.lineTo(strip.width, bottom + 1)
        brush.lineTo(0, bottom + 1)
        brush.closePath()
        const powder = brush.createLinearGradient(0, peak, 0, bottom)
        powder.addColorStop(0, '#e5eaf0')
        powder.addColorStop(0.33, '#bdcbd9')
        powder.addColorStop(0.73, '#96a9bf')
        powder.addColorStop(1, '#72859e')
        brush.fillStyle = powder
        brush.fill()
        brush.save()
        brush.clip()
        const pool = brush.createRadialGradient(
          strip.width * 0.79,
          bottom - maximum * 0.4,
          0,
          strip.width * 0.79,
          bottom - maximum * 0.4,
          strip.width * 0.26,
        )
        pool.addColorStop(0, '#e9c8a852')
        pool.addColorStop(0.5, '#e2c2a123')
        pool.addColorStop(1, '#e9c8a800')
        brush.fillStyle = pool
        brush.fillRect(0, 0, strip.width, bottom)
        const texture = brush.createPattern(grain, 'repeat')
        if (texture) {
          brush.fillStyle = texture
          brush.fillRect(0, 0, strip.width, bottom)
        }
        for (let i = 0; i < 170; i++) {
          const x = (i * 0.618034) % 1
          const offset = (i * 0.784321) % 1
          const crest = bottom - surface(x) * maximum
          brush.fillStyle = i % 3 === 0 ? '#f9fbff7d' : '#f6fbff35'
          brush.fillRect(
            x * strip.width,
            crest + offset * Math.min(19, bottom - crest),
            0.7 + 0.8 * offset,
            0.8,
          )
        }
        brush.restore()
      }
    }
    ctx.drawImage(strip, 0, height - strip.height, width, strip.height)
  }

  return { deposit, clearAt, surface, paint }
}
