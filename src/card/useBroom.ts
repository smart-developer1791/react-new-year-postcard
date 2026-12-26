import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import type { Point, Stroke } from '../atmosphere/sweep'

const home = { x: 0.5, y: 0.94 }
const clamp = (value: number) => Math.max(0, Math.min(1, value))

export function useBroom(active: boolean) {
  const strokes = useRef<Stroke[]>([])
  const repaint = useRef<(() => void) | null>(null)
  const previous = useRef<Point | null>(null)
  const touch = useRef<number | null>(null)
  const [keyboardPoint, setKeyboardPoint] = useState<Point | null>(null)

  function reset() {
    previous.current = null
    touch.current = null
    setKeyboardPoint(null)
  }

  function submit(from: Point, to: Point) {
    if (strokes.current.length >= 160) strokes.current.shift()
    strokes.current.push({ from, to })
    repaint.current?.()
  }

  function move(event: PointerEvent<HTMLElement>) {
    if (!active || (event.pointerType !== 'mouse' && event.pointerId !== touch.current)) return
    if (
      event.target instanceof Element &&
      event.target.closest('button,a,input,textarea,select,[data-controls]')
    ) {
      previous.current = null
      return
    }
    const frame = event.currentTarget.getBoundingClientRect()
    const point = {
      x: clamp((event.clientX - frame.left) / frame.width),
      y: clamp((event.clientY - frame.top) / frame.height),
    }
    submit(previous.current ?? point, point)
    previous.current = point
    if (keyboardPoint) setKeyboardPoint(null)
  }

  function start(event: PointerEvent<HTMLElement>) {
    if (!active || (event.target instanceof Element && event.target.closest('button,a,[data-controls]')))
      return
    if (event.pointerType !== 'mouse') {
      if (touch.current !== null) return
      touch.current = event.pointerId
    }
    move(event)
  }

  function stop(event: PointerEvent<HTMLElement>) {
    if (event.pointerType === 'mouse' || event.pointerId === touch.current) {
      previous.current = null
      touch.current = null
    }
  }

  function keys(event: KeyboardEvent<HTMLElement>) {
    if (!active || event.target !== event.currentTarget) return
    const direction: Record<string, Point> = {
      ArrowLeft: { x: -1, y: 0 },
      ArrowRight: { x: 1, y: 0 },
      ArrowUp: { x: 0, y: -1 },
      ArrowDown: { x: 0, y: 1 },
    }
    const vector = direction[event.key]
    if (!vector) return
    event.preventDefault()
    const frame = event.currentTarget.getBoundingClientRect()
    const from = keyboardPoint ?? home
    const to = {
      x: clamp(from.x + (vector.x * 24) / frame.width),
      y: clamp(from.y + (vector.y * 24) / frame.height),
    }
    setKeyboardPoint(to)
    submit(from, to)
  }

  return {
    strokes,
    repaint,
    keyboardPoint,
    reset,
    keys,
    pointerHandlers: {
      onPointerDown: start,
      onPointerMove: move,
      onPointerCancel: stop,
      onLostPointerCapture: stop,
      onPointerLeave: stop,
      onPointerUp: (event: PointerEvent<HTMLElement>) => {
        if (event.pointerType !== 'mouse') stop(event)
      },
    },
  }
}
