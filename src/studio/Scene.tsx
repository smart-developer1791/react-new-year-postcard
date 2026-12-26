import { photographs } from '../card/backdrops'
import { transitions } from '../config/settings'
import type { SceneEditor } from '../config/useSettings'
import { Choice, Range, Switch } from './Controls'

export default function Scene({ editor }: { editor: SceneEditor }) {
  const { settings, patch } = editor
  return (
    <>
      <div className="scene-tiles" role="group" aria-label="Scene photographs">
        {photographs.map((photo, index) => (
          <button
            key={photo.id}
            aria-pressed={index === settings.slide}
            onClick={() => patch({ slide: index })}
          >
            <img src={'/images/' + photo.id + '-thumb.webp'} alt="" />
            <span>{photo.title}</span>
          </button>
        ))}
      </div>
      <details className="sub-section">
        <summary>Transition & autoplay</summary>
        <div className="control-stack">
          <Choice
            label="Transition"
            value={settings.transition}
            options={transitions}
            onChange={(transition) => patch({ transition })}
          />
          {settings.transition !== 'Cut' && (
            <Range
              label="Transition duration"
              value={settings.transitionMs}
              min={150}
              max={1600}
              unit=" ms"
              onChange={(transitionMs) => patch({ transitionMs })}
            />
          )}
          <Switch label="Autoplay" enabled={settings.autoplay} onChange={(autoplay) => patch({ autoplay })} />
          <Range
            label="Slide interval"
            min={3}
            max={30}
            value={settings.interval}
            unit=" s"
            onChange={(interval) => patch({ interval })}
          />
        </div>
      </details>
    </>
  )
}
