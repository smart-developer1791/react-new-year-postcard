import type { SnowpackSettings } from '../config/settings'
import type { SceneEditor } from '../config/useSettings'
import { Group, Range, Switch } from './Controls'

export default function Weather({ editor }: { editor: SceneEditor }) {
  const { settings, patch, setSettings, adjust } = editor
  const { snowpack, frost, layers } = settings
  function updateSnowpack(change: Partial<SnowpackSettings>) {
    setSettings((previous) => ({ ...previous, snowpack: { ...previous.snowpack, ...change } }))
  }
  return (
    <>
      <div className="control-stack">
        <Switch
          label="Falling snow"
          enabled={layers.snow.enabled}
          onChange={(enabled) => adjust('snow', { enabled })}
        />
        <Range
          label="Density"
          min={1}
          max={180}
          value={layers.snow.count}
          onChange={(count) => adjust('snow', { count })}
        />
        <div className="control-pair">
          <Range
            label="Fall speed"
            min={10}
            max={200}
            unit="%"
            value={settings.speed}
            onChange={(speed) => patch({ speed })}
          />
          <Range
            label="Wind"
            min={-100}
            max={100}
            value={settings.wind}
            onChange={(wind) => patch({ wind })}
          />
        </div>
        <details className="sub-section">
          <summary>Flakes & crystals</summary>
          <div className="control-stack">
            <div className="control-pair">
              <Range
                label="Flake size"
                min={35}
                max={200}
                unit="%"
                value={layers.snow.size}
                onChange={(size) => adjust('snow', { size })}
              />
              <Range
                label="Flake opacity"
                min={5}
                max={100}
                unit="%"
                value={layers.snow.opacity}
                onChange={(opacity) => adjust('snow', { opacity })}
              />
            </div>
            <Switch
              label="Ice crystals"
              enabled={layers.snowflakes.enabled}
              onChange={(enabled) => adjust('snowflakes', { enabled })}
            />
            <Range
              label="Crystals"
              min={1}
              max={28}
              value={layers.snowflakes.count}
              onChange={(count) => adjust('snowflakes', { count })}
            />
            <div className="control-pair">
              <Range
                label="Crystal size"
                min={35}
                max={200}
                unit="%"
                value={layers.snowflakes.size}
                onChange={(size) => adjust('snowflakes', { size })}
              />
              <Range
                label="Crystal opacity"
                min={5}
                max={100}
                unit="%"
                value={layers.snowflakes.opacity}
                onChange={(opacity) => adjust('snowflakes', { opacity })}
              />
            </div>
          </div>
        </details>
      </div>
      <Group title="Accumulation">
        <Switch
          label="Snow along the bottom"
          enabled={snowpack.enabled}
          onChange={(enabled) => updateSnowpack({ enabled })}
        />
        <Switch
          label="Snow on branches"
          enabled={snowpack.branches}
          onChange={(branches) => updateSnowpack({ branches })}
        />
        <div className="control-pair">
          <Range
            label="Drift limit"
            min={24}
            max={180}
            unit=" px"
            value={snowpack.height}
            onChange={(height) => updateSnowpack({ height })}
          />
          <Range
            label="Build rate"
            min={0}
            max={100}
            unit="%"
            value={snowpack.rate}
            onChange={(rate) => updateSnowpack({ rate })}
          />
        </div>
      </Group>
      <Group title="Glass frost">
        <Switch
          label="Frosted corners"
          enabled={frost.enabled}
          onChange={(enabled) => patch({ frost: { ...frost, enabled } })}
        />
        <Range
          label="Frost intensity"
          min={10}
          max={100}
          unit="%"
          value={frost.amount}
          onChange={(amount) => patch({ frost: { ...frost, amount } })}
        />
      </Group>
    </>
  )
}
