import { useEffect, useRef, useState } from 'react'
import { layers, original, type Layer } from '../config/settings'
import type { ArtworkEditor } from '../assets/useArtwork'

export type Sprites = Partial<Record<Layer, HTMLCanvasElement>>

// Rasterize each source once, especially SVG uploads with complex paths.
async function decode(id: Layer, url: string) {
  const img = new Image()
  img.src = url
  await img.decode()
  const max = { trees: 700, ornaments: 380, lights: 72, snow: 38, snowflakes: 80 }[id]
  const scale = Math.min(max / img.naturalWidth, max / img.naturalHeight)
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(img.naturalWidth * scale))
  canvas.height = Math.max(1, Math.round(img.naturalHeight * scale))
  canvas.getContext('2d')?.drawImage(img, 0, 0, canvas.width, canvas.height)
  return canvas
}

export function useSprites(art: ArtworkEditor['art']) {
  const cache = useRef(new Map<Layer, { url: string; image: Promise<HTMLCanvasElement | undefined> }>())
  const [images, setImages] = useState<Sprites>({})
  useEffect(() => {
    let active = true
    Promise.all(
      layers.map(async ({ id }) => {
        const builtIn = original(id)
        const source = art[id]?.url ?? builtIn
        let entry = cache.current.get(id)
        if (entry?.url !== source) {
          const image = decode(id, source).catch(() =>
            source === builtIn ? undefined : decode(id, builtIn).catch(() => undefined),
          )
          entry = { url: source, image }
          cache.current.set(id, entry)
        }
        return [id, await entry.image]
      }),
    ).then((entries) => {
      if (active) setImages(Object.fromEntries(entries))
    })
    return () => {
      active = false
    }
  }, [art])
  return images
}
