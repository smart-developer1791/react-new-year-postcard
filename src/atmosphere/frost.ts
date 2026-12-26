export function paintFrost(ctx: CanvasRenderingContext2D, width: number, height: number, amount: number) {
  const intensity = amount / 100
  const reach = Math.min(width * 0.31, height * 0.37, 278)
  const corners = [
    { x: 0, y: 0 },
    { x: width, y: 0 },
    { x: 0, y: height },
    { x: width, y: height },
  ]
  let seed = 6931
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }

  ctx.save()
  ctx.lineCap = 'round'
  for (const { x, y } of corners) {
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, reach)
    gradient.addColorStop(0, `rgba(197,220,235,${intensity * 0.44})`)
    gradient.addColorStop(0.28, `rgba(166,197,221,${intensity * 0.21})`)
    gradient.addColorStop(1, 'rgba(184,216,242,0)')
    ctx.fillStyle = gradient
    ctx.fillRect(x - reach, y - reach, reach * 2, reach * 2)
  }

  function fern(x: number, y: number, angle: number, length: number, depth: number) {
    const dx = Math.cos(angle),
      dy = Math.sin(angle)
    ctx.moveTo(x, y)
    ctx.lineTo(x + dx * length, y + dy * length)
    if (!depth) return
    for (let node = 1; node <= 5; node++) {
      const distance = length * (0.2 + node * 0.124)
      const px = x + dx * distance,
        py = y + dy * distance
      const size = length * (0.47 - node * 0.068) * (0.63 + random() * 0.63)
      const pitch = 0.54 + random() * 0.28
      fern(px, py, angle - pitch, size, depth - 1)
      fern(px, py, angle + pitch, size * (0.7 + random() * 0.42), depth - 1)
    }
  }

  for (const { x, y } of corners) {
    const horizontal = x === 0 ? 1 : -1
    const vertical = y === 0 ? 1 : -1
    for (let branch = 0; branch < 11; branch++) {
      const offset = random() * reach * 0.56
      const edge = branch % 3 === 0
      const originX = x + horizontal * (edge ? offset : random() * reach * 0.045)
      const originY = y + vertical * (edge ? random() * reach * 0.045 : offset)
      const length = reach * (0.1 + random() * 0.51) * (1 - (offset / reach) * 0.34)
      const angle = Math.atan2(vertical * (0.12 + random() * 0.91), horizontal * (0.22 + random() * 0.89))
      ctx.lineWidth = 0.42 + random() * 0.3
      ctx.strokeStyle = `rgba(${branch % 3 === 0 ? '228,244,255' : '169,210,238'},${intensity * (0.2 + random() * 0.72)})`
      ctx.beginPath()
      fern(originX, originY, angle, length, 2)
      ctx.stroke()
    }
    ctx.fillStyle = `rgba(232,246,255,${intensity * 0.35})`
    for (let grain = 0; grain < 145; grain++) {
      const xOff = random() ** 2 * reach * 0.59
      const yOff = random() ** 2 * reach * 0.72
      const radius = 0.34 + random() * 0.85
      ctx.fillRect(x + horizontal * xOff, y + vertical * yOff, radius, radius)
    }
  }
  ctx.restore()
}
