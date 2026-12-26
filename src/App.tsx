import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { BroomSparkles, Pause, Play, SlidersHorizontal } from 'lucide-react'
import SceneDressing from './atmosphere/SceneDressing'
import Snowfall from './atmosphere/Snowfall'
import { useSprites } from './atmosphere/sprites'
import Landscapes from './card/Landscapes'
import { photographs } from './card/backdrops'
import { readGreetingLink } from './card/greetingLink'
import { useBroom } from './card/useBroom'
import { greeting } from './config/settings'
import { useSettings } from './config/useSettings'
import { useArtwork } from './assets/useArtwork'

const Studio = lazy(() => import('./studio/Studio'))

export default function App() {
  const editor = useSettings()
  const { settings, patch } = editor
  const artwork = useArtwork()
  const sprites = useSprites(artwork.art)
  const [shared, setShared] = useState(readGreetingLink)
  const [open, setOpen] = useState(false)
  const [broom, setBroom] = useState(false)
  const scene = useRef<HTMLElement>(null)
  const settingsButton = useRef<HTMLButtonElement>(null)
  const broomButton = useRef<HTMLButtonElement>(null)
  const sweeping = useBroom(broom)
  const note = shared ?? settings.greeting

  useEffect(() => {
    const refresh = () => {
      const sharedNote = readGreetingLink()
      setShared(sharedNote)
      if (sharedNote) setOpen(false)
    }
    window.addEventListener('hashchange', refresh)
    return () => window.removeEventListener('hashchange', refresh)
  }, [])

  useEffect(() => {
    if (!settings.autoplay || settings.paused || broom) return
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    let timer = 0
    const resume = () => {
      clearTimeout(timer)
      if (!reduced.matches && !document.hidden) {
        timer = window.setTimeout(
          () => patch({ slide: (settings.slide + 1) % photographs.length }),
          settings.interval * 1000,
        )
      }
    }
    resume()
    reduced.addEventListener('change', resume)
    document.addEventListener('visibilitychange', resume)
    return () => {
      clearTimeout(timer)
      reduced.removeEventListener('change', resume)
      document.removeEventListener('visibilitychange', resume)
    }
  }, [settings.autoplay, settings.paused, settings.slide, settings.interval, patch, broom])

  const closeStudio = useCallback(() => {
    setOpen(false)
    requestAnimationFrame(() => settingsButton.current?.focus({ preventScroll: true }))
  }, [])

  function toggleBroom(useKeyboard: boolean) {
    sweeping.reset()
    setBroom(!broom)
    if (!broom && useKeyboard) requestAnimationFrame(() => scene.current?.focus({ preventScroll: true }))
  }

  useEffect(() => {
    const shortcuts = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey || event.repeat) return
      if (event.key === 'Escape') {
        if (open) closeStudio()
        else if (broom) {
          setBroom(false)
          broomButton.current?.focus({ preventScroll: true })
        }
      }
      if (
        event.target instanceof Element &&
        event.target.closest('input,textarea,select,[contenteditable=true]')
      )
        return
      if (!shared && event.key.toLowerCase() === 'h') {
        if (open) closeStudio()
        else setOpen(true)
      }
    }
    window.addEventListener('keydown', shortcuts)
    return () => window.removeEventListener('keydown', shortcuts)
  }, [open, shared, broom, closeStudio])

  return (
    <div className="card-app" data-studio-open={open && !shared}>
      <main
        ref={scene}
        className="postcard"
        data-broom={broom}
        aria-labelledby="card-title"
        aria-describedby={broom ? 'broom-instructions' : undefined}
        tabIndex={broom ? 0 : undefined}
        {...sweeping.pointerHandlers}
        onKeyDown={sweeping.keys}
      >
        <Landscapes
          slide={settings.slide}
          paused={settings.paused}
          transition={settings.transition}
          transitionMs={settings.transitionMs}
        />
        <div className="card-light" />
        <SceneDressing
          settings={settings}
          sprites={sprites}
          customTree={Boolean(artwork.art.trees)}
          customBulb={Boolean(artwork.art.lights)}
        />
        <Snowfall
          settings={settings}
          sprites={sprites}
          strokes={sweeping.strokes}
          repaint={sweeping.repaint}
        />
        <div className="greeting">
          {note.to.trim() && <p className="recipient">For {note.to}</p>}
          <h1 id="card-title">
            Happy <em>New Year</em>
          </h1>
          <p className="greeting-message">{note.text.trim() || greeting.text}</p>
        </div>
        {broom && <div className="brush-surface" aria-hidden="true" />}
        {broom && sweeping.keyboardPoint && (
          <span
            aria-hidden="true"
            className="keyboard-brush"
            style={{ left: sweeping.keyboardPoint.x * 100 + '%', top: sweeping.keyboardPoint.y * 100 + '%' }}
          />
        )}
        <div className="card-hud" data-controls>
          {broom && (
            <p role="status" className="broom-note" id="broom-instructions">
              <span>Brush over the snow</span>
              <span className="screen-reader">. You can also use the arrow keys.</span>
            </p>
          )}
          <div className="card-tools" aria-label="Postcard controls">
            <div className="backdrop-controls" role="group" aria-label="Landscape">
              {photographs.map((photo, index) => (
                <button
                  key={photo.id}
                  aria-label={photo.title}
                  title={photo.title}
                  aria-pressed={index === settings.slide}
                  onClick={() => patch({ slide: index })}
                >
                  <span />
                </button>
              ))}
            </div>
            <span className="control-divider" />
            <button
              className="tool-button"
              ref={broomButton}
              aria-label="Broom"
              title="Broom"
              aria-pressed={broom}
              onClick={(event) => toggleBroom(event.detail === 0)}
            >
              <BroomSparkles size={21} />
            </button>
            <button
              className="tool-button"
              aria-label={settings.paused ? 'Resume motion' : 'Pause motion'}
              title={settings.paused ? 'Resume motion' : 'Pause motion'}
              aria-pressed={settings.paused}
              onClick={() => patch({ paused: !settings.paused })}
            >
              {settings.paused ? <Play size={17} /> : <Pause size={17} />}
            </button>
            {!shared && (
              <button
                className="tool-button"
                ref={settingsButton}
                aria-label="Postcard settings"
                title="Postcard settings"
                aria-expanded={open}
                aria-controls={open ? 'studio' : undefined}
                onClick={() => (open ? closeStudio() : setOpen(true))}
              >
                <SlidersHorizontal size={17} />
              </button>
            )}
          </div>
        </div>
      </main>
      {!shared && open && (
        <Suspense fallback={null}>
          <Studio editor={editor} artwork={artwork} close={closeStudio} />
        </Suspense>
      )}
    </div>
  )
}
