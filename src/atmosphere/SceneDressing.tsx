import { useMemo } from 'react'
import type { Settings } from '../config/settings'
import { scenery } from './scenery'
import { useSurface } from './surface'
import type { Sprites } from './sprites'

export default function SceneDressing({
  settings,
  sprites,
  customTree,
  customBulb,
}: {
  settings: Settings
  sprites: Sprites
  customTree: boolean
  customBulb: boolean
}) {
  const { trees, lights, ornaments } = settings.layers
  const { palette, garlandSag, treeReveal, ornamentDrop, frost } = settings
  const paint = useMemo(
    () =>
      scenery(
        {
          layers: { trees, lights, ornaments },
          palette,
          garlandSag,
          treeReveal,
          ornamentDrop,
          frost,
        },
        sprites,
        customTree,
        customBulb,
      ),
    [
      trees,
      lights,
      ornaments,
      palette,
      garlandSag,
      treeReveal,
      ornamentDrop,
      frost,
      sprites,
      customTree,
      customBulb,
    ],
  )
  const { ref } = useSurface(paint)
  return <canvas ref={ref} className="scene-dressing" aria-hidden="true" />
}
