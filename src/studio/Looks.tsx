import { useRef, useState } from 'react'
import { Download, Save, Trash2, Upload } from 'lucide-react'
import { looks, makeLook, type Settings } from '../config/settings'
import { downloadSettings, loadLibrary, readSettings, writeLibrary, type SavedLook } from '../config/storage'
import type { SceneEditor } from '../config/useSettings'
import { photographs } from '../card/backdrops'
import { Group } from './Controls'

export default function Looks({ editor }: { editor: SceneEditor }) {
  const { settings, patch, setSettings } = editor
  const [library, setLibrary] = useState(loadLibrary)
  const [name, setName] = useState('')
  const [feedback, setFeedback] = useState('')
  const input = useRef<HTMLInputElement>(null)
  function save(list: SavedLook[], message: string) {
    try {
      writeLibrary(list)
      setLibrary(list)
      setFeedback(message)
      return true
    } catch {
      setFeedback('The browser could not save your looks.')
      return false
    }
  }
  function apply(config: Settings, label: string) {
    setSettings(config)
    setFeedback(label + ' applied.')
  }
  return (
    <>
      <Group title="Built-in looks">
        <div className="looks-list">
          {looks.map((look) => (
            <button
              key={look.id}
              className="look"
              onClick={() =>
                apply(
                  { ...makeLook(look.id), greeting: settings.greeting, paused: settings.paused },
                  look.name,
                )
              }
            >
              <img src={'/images/' + photographs[look.slide].id + '-thumb.webp'} alt="" />
              <span>
                <strong>{look.name}</strong>
                <small>{look.description}</small>
              </span>
            </button>
          ))}
        </div>
      </Group>
      <Group title="Saved looks">
        <form
          className="save-row"
          onSubmit={(e) => {
            e.preventDefault()
            const trimmed = name.trim()
            if (!trimmed) return
            const fresh = loadLibrary()
            const list = [
              ...fresh.filter((item) => item.name !== trimmed),
              { name: trimmed, config: settings },
            ]
            if (save(list, 'Look saved.')) setName('')
          }}
        >
          <input
            aria-label="Look name"
            placeholder="Name this look"
            value={name}
            maxLength={50}
            onChange={(e) => setName(e.target.value)}
          />
          <button className="studio-btn" disabled={!name.trim()}>
            <Save size={15} />
            Save
          </button>
        </form>
        {library.map((item) => (
          <div className="saved-row" key={item.name}>
            <button onClick={() => apply(item.config, item.name)}>{item.name}</button>
            <button
              aria-label={'Delete ' + item.name}
              onClick={() =>
                save(
                  loadLibrary().filter((p) => p.name !== item.name),
                  'Look deleted.',
                )
              }
            >
              <Trash2 size={15} />
            </button>
          </div>
        ))}
      </Group>
      <Group title="Transfer settings">
        <div className="tool-row">
          <button className="studio-btn" onClick={() => downloadSettings(settings)}>
            <Download size={15} />
            Export JSON
          </button>
          <button className="studio-btn" onClick={() => input.current?.click()}>
            <Upload size={15} />
            Import JSON
          </button>
        </div>
        <small>Transfers layer and slider settings. Upload artwork separately in Artwork.</small>
        <input
          ref={input}
          type="file"
          hidden
          accept=".json,application/json"
          onChange={async (e) => {
            const file = e.target.files?.[0]
            e.target.value = ''
            if (!file) return
            try {
              apply(await readSettings(file), 'Imported settings')
            } catch {
              setFeedback('Could not import this file. Choose an exported studio settings JSON.')
            }
          }}
        />
      </Group>
      <p className="feedback" role="status">
        {feedback}
      </p>
    </>
  )
}
