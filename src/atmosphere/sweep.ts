export type Point = { x: number; y: number }
export type Stroke = { from: Point; to: Point }

type Grain = Point & { vx: number; vy: number; age: number; life: number; size: number }

export function createPowder() {
  const dust: Grain[] = []

  function lift(x: number, y: number, direction: Point, mass: number, random: () => number) {
    const count = Math.min(7, Math.ceil(mass * 1.45), 84 - dust.length)
    for (let i = 0; i < count; i++) {
      dust.push({
        x: x + (random() - 0.5) * 16,
        y: y + (random() - 0.5) * 8,
        vx: direction.x * (45 + random() * 139) + (random() - 0.5) * 59,
        vy: -20 - random() * 105 + Math.min(0, direction.y) * 38,
        age: 0,
        life: 0.19 + random() * 0.43,
        size: 1.3 + random() * 4.1,
      })
    }
  }

  function paint(ctx: CanvasRenderingContext2D, sprite: HTMLCanvasElement | undefined, delta: number) {
    for (let i = dust.length - 1; i >= 0; i--) {
      const flake = dust[i]
      flake.age += delta
      if (flake.age >= flake.life) {
        dust.splice(i, 1)
        continue
      }
      flake.x += flake.vx * delta
      flake.y += flake.vy * delta
      flake.vy += 155 * delta
      ctx.globalAlpha = (1 - flake.age / flake.life) * 0.79
      if (sprite) ctx.drawImage(sprite, flake.x, flake.y, flake.size, flake.size)
      else {
        ctx.fillStyle = '#e4efff'
        ctx.fillRect(flake.x, flake.y, flake.size * 0.51, flake.size * 0.51)
      }
    }
    ctx.globalAlpha = 1
    return dust.length > 0
  }

  return {
    lift,
    paint,
    stop: () => {
      dust.length = 0
    },
  }
}
