import { CircleDot, CodeXml, Lightbulb, TreePine } from 'lucide-react'
import { layers, palettes, type Layer } from '../config/settings'
import type { SceneEditor } from '../config/useSettings'
import { Group, Range, Switch } from './Controls'

type PropLayer = Extract<Layer, 'trees' | 'lights' | 'ornaments'>
const props = [
  { id: 'trees', icon: TreePine },
  { id: 'lights', icon: Lightbulb },
  { id: 'ornaments', icon: CircleDot },
] as const
const swatches = {
  Amber: '#ffc99a',
  Glacier: '#b1dff5',
  Multicolor: 'linear-gradient(110deg,#ef9687,#d4ca8f,#8dc5d6)',
}

export default function Layers({
  editor,
  selected,
  select,
  openArtwork,
}: {
  editor: SceneEditor
  selected: PropLayer
  select: (layer: PropLayer) => void
  openArtwork: (layer: Layer) => void
}) {
  const { settings, adjust, patch } = editor
  const style = settings.layers[selected]
  const meta = layers.find((layer) => layer.id === selected)!
  return (
    <>
      <div className="prop-list" role="group" aria-label="Scene decorations">
        {props.map(({ id, icon: Icon }) => (
          <button key={id} aria-pressed={selected === id} onClick={() => select(id)}>
            <Icon size={16} />
            <span>{layers.find((layer) => layer.id === id)!.name}</span>
          </button>
        ))}
      </div>
      <Group title={meta.name}>
        <Switch
          label={'Show ' + meta.name.toLowerCase()}
          enabled={style.enabled}
          onChange={(enabled) => adjust(selected, { enabled })}
        />
        <div className="control-pair">
          <Range
            label="Size"
            min={35}
            max={200}
            value={style.size}
            unit="%"
            onChange={(size) => adjust(selected, { size })}
          />
          <Range
            label="Opacity"
            min={5}
            max={100}
            value={style.opacity}
            unit="%"
            onChange={(opacity) => adjust(selected, { opacity })}
          />
        </div>
        {meta.unit && (
          <Range
            label={meta.unit}
            min={1}
            max={meta.max}
            value={style.count}
            onChange={(count) => adjust(selected, { count })}
          />
        )}
        {selected === 'trees' && (
          <Range
            label="Visible at edges"
            min={25}
            max={65}
            value={settings.treeReveal}
            unit="%"
            onChange={(treeReveal) => patch({ treeReveal })}
          />
        )}
        {selected === 'ornaments' && (
          <Range
            label="Hanging length"
            min={0}
            max={130}
            unit=" px"
            value={settings.ornamentDrop}
            onChange={(ornamentDrop) => patch({ ornamentDrop })}
          />
        )}
        {selected === 'lights' && (
          <>
            <Range
              label="String sag"
              min={15}
              max={155}
              unit=" px"
              value={settings.garlandSag}
              onChange={(garlandSag) => patch({ garlandSag })}
            />
            <div className="palette-list" role="group" aria-label="Light palette">
              {palettes.map((palette) => (
                <button
                  key={palette}
                  aria-pressed={settings.palette === palette}
                  onClick={() => patch({ palette })}
                >
                  <span style={{ background: swatches[palette] }} />
                  {palette}
                </button>
              ))}
            </div>
          </>
        )}
        <button className="studio-btn" onClick={() => openArtwork(selected)}>
          <CodeXml size={16} />
          Artwork
        </button>
      </Group>
    </>
  )
}
