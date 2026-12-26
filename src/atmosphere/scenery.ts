import type { Settings } from '../config/settings'
import { paintFrost } from './frost'
import { treeRects } from './treeLayout'
import type { Sprites } from './sprites'
import type { Paint } from './surface'

const pigments = {
  Amber: ['#ffe2af', '#ffb973', '#ffd393'],
  Glacier: ['#c9ecff', '#98cfff', '#d6eff7'],
  Multicolor: ['#ffd089', '#96d8c9', '#ffadb0', '#b7c7ff'],
}
const hues = { Amber: [0], Glacier: [162], Multicolor: [0, 115, 302, 172] }

type Dressing = Pick<Settings, 'palette' | 'garlandSag' | 'treeReveal' | 'ornamentDrop' | 'frost'> & {
  layers: Pick<Settings['layers'], 'trees' | 'lights' | 'ornaments'>
}

export function scenery(
  settings: Dressing,
  sprites: Sprites,
  customTree: boolean,
  customBulb: boolean,
): Paint {
  const { layers, palette, garlandSag, ornamentDrop, treeReveal, frost } = settings
  return (ctx, width, height) => {
    ctx.imageSmoothingQuality = 'high'
    const tree = sprites.trees
    if (tree) {
      for (const rect of treeRects(width, height, layers.trees, treeReveal, tree)) {
        ctx.save()
        ctx.globalAlpha = layers.trees.opacity / 100
        if (!customTree) ctx.filter = 'brightness(.75) saturate(.83)'
        if (rect.flipped) {
          ctx.translate(rect.x + rect.width, rect.y)
          ctx.scale(-1, 1)
          ctx.drawImage(tree, 0, 0, rect.width, rect.height)
        } else {
          ctx.drawImage(tree, rect.x, rect.y, rect.width, rect.height)
        }
        ctx.restore()
      }
    }

    // Each endpoint sits outside the frame. The weight creates one continuous sag.
    const sag = Math.min(garlandSag, height * 0.19, width * 0.16)
    const cable = (x: number) => {
      const t = (x + 22) / (width + 44)
      return 4 + 4 * t * (1 - t) * sag + 8 * t
    }
    const bulb = sprites.lights
    if (layers.lights.enabled && bulb) {
      const style = layers.lights
      const count = Math.max(6, Math.round(style.count * Math.min(1, width / 910)))
      const bulbHeight = (Math.min(27, Math.max(15, width * 0.019)) * style.size) / 100
      const bulbWidth = (bulb.width * bulbHeight) / bulb.height
      ctx.save()
      ctx.globalAlpha = style.opacity / 100
      ctx.beginPath()
      ctx.moveTo(-22, cable(-22))
      ctx.quadraticCurveTo(width * 0.5, 8 + 2 * sag, width + 22, cable(width + 22))
      ctx.strokeStyle = '#191c27'
      ctx.lineWidth = 2
      ctx.stroke()
      ctx.strokeStyle = '#75939b76'
      ctx.lineWidth = 0.55
      ctx.stroke()
      const colors = pigments[palette]
      const tint = hues[palette]
      for (let i = 0; i < count; i++) {
        const x = (width * (i + 0.56 + Math.sin(i * 1.63) * 0.12)) / count
        const y = cable(x)
        const light = colors[i % colors.length]
        const glowRadius = bulbHeight * 1.22
        const glow = ctx.createRadialGradient(
          x,
          y + bulbHeight * 0.73,
          0,
          x,
          y + bulbHeight * 0.73,
          glowRadius,
        )
        glow.addColorStop(0, light + '9f')
        glow.addColorStop(0.23, light + '51')
        glow.addColorStop(1, light + '00')
        ctx.fillStyle = glow
        ctx.fillRect(x - glowRadius, y + bulbHeight * 0.73 - glowRadius, glowRadius * 2, glowRadius * 2)
        ctx.save()
        ctx.translate(x, y)
        ctx.rotate(Math.atan((cable(x + 3) - cable(x - 3)) / 6) * 0.73 + Math.sin(i * 3.8) * 0.12)
        const angle = tint[i % tint.length]
        if (!customBulb && angle) ctx.filter = 'hue-rotate(' + angle + 'deg)'
        ctx.drawImage(bulb, -bulbWidth / 2, -1, bulbWidth, bulbHeight)
        ctx.restore()
      }
      ctx.restore()
    }

    const ornament = sprites.ornaments
    if (ornament && layers.ornaments.enabled) {
      const style = layers.ornaments
      const size = (Math.min(width * 0.11, height * 0.17, 124) * style.size) / 100
      ctx.save()
      ctx.globalAlpha = style.opacity / 100
      ctx.strokeStyle = '#ecd0a58f'
      ctx.lineWidth = 0.85
      for (let i = 0; i < style.count; i++) {
        const side = i % 2 === 0 ? 1 : -1
        const spacing = Math.floor(i / 2) * 0.081
        const x = width * (0.5 + side * (0.29 + spacing))
        const top = cable(x)
        const y = top + ornamentDrop + (i % 3) * 9
        const scale = (size * (1 - (i % 3) * 0.14)) / Math.max(ornament.width, ornament.height)
        ctx.beginPath()
        ctx.moveTo(x, top)
        ctx.lineTo(x, y + 5)
        ctx.stroke()
        ctx.drawImage(
          ornament,
          x - (ornament.width * scale) / 2,
          y,
          ornament.width * scale,
          ornament.height * scale,
        )
      }
      ctx.restore()
    }

    if (frost.enabled) paintFrost(ctx, width, height, frost.amount)
  }
}
