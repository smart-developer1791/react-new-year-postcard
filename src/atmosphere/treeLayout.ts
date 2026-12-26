import type { LayerStyle } from '../config/settings'

export type TreeRect = { x: number; y: number; width: number; height: number; flipped: boolean }

export function treeRects(
  width: number,
  height: number,
  style: LayerStyle,
  reveal: number,
  sprite: HTMLCanvasElement | undefined,
): TreeRect[] {
  if (!sprite || !style.enabled) return []
  const treeHeight = (Math.min(height * 0.56, width * 0.52, 495) * style.size) / 100
  const treeWidth = (treeHeight * sprite.width) / sprite.height
  const visible = reveal / 100
  return [
    {
      x: -treeWidth * (1 - visible),
      y: height - treeHeight * 0.96,
      width: treeWidth,
      height: treeHeight,
      flipped: true,
    },
    {
      x: width - treeWidth * 0.9 * visible,
      y: height - treeHeight * 0.86,
      width: treeWidth * 0.9,
      height: treeHeight * 0.9,
      flipped: false,
    },
  ]
}
