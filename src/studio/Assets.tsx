import { useRef, useState } from 'react'
import { CodeXml, Download, RotateCcw, Upload } from 'lucide-react'
import { acceptedTypes, type ArtworkEditor } from '../assets/useArtwork'
import { layers, original, type Layer } from '../config/settings'
import SvgEditor from './SvgEditor'

export default function Assets({
  artwork,
  selected,
  select,
  enable,
}: {
  artwork: ArtworkEditor
  selected: Layer
  select: (id: Layer) => void
  enable: (id: Layer) => void
}) {
  const file = useRef<HTMLInputElement>(null)
  const [editing, setEditing] = useState(false)
  const entry = artwork.art[selected]
  const source = entry?.file.type === 'image/svg+xml' ? entry.file : undefined
  const pending = artwork.busy || !artwork.ready

  async function save(upload: File) {
    const saved = await artwork.replace(selected, upload)
    if (saved) enable(selected)
    return saved
  }

  return (
    <div className="control-stack">
      <label className="choice">
        Element
        <select value={selected} onChange={(event) => select(event.target.value as Layer)}>
          {layers.map((layer) => (
            <option key={layer.id} value={layer.id}>
              {layer.name}
            </option>
          ))}
        </select>
      </label>
      <figure className="asset-preview">
        <img loading="lazy" src={entry?.url ?? original(selected)} alt="Selected element artwork" />
        <figcaption>{entry?.file.name ?? 'Original vector artwork'}</figcaption>
      </figure>
      <button className="studio-btn accented" aria-expanded={editing} onClick={() => setEditing(!editing)}>
        <CodeXml size={16} />
        {editing ? 'Hide SVG markup' : entry && !source ? 'Edit default SVG' : 'Edit SVG markup'}
      </button>
      {editing && <SvgEditor key={selected} id={selected} source={source} save={save} busy={pending} />}
      <div className="tool-row">
        <button className="studio-btn" disabled={pending} onClick={() => file.current?.click()}>
          <Upload size={15} />
          Upload artwork
        </button>
        {entry && (
          <button className="studio-btn" disabled={pending} onClick={() => void artwork.replace(selected)}>
            <RotateCcw size={15} />
            Restore original
          </button>
        )}
      </div>
      <input
        ref={file}
        hidden
        type="file"
        accept={acceptedTypes.join(',')}
        onChange={(event) => {
          const upload = event.target.files?.[0]
          event.target.value = ''
          if (upload) void save(upload)
        }}
      />
      <small>SVG, PNG or WebP · up to 4 MB</small>
      <div className="asset-downloads">
        {['svg', 'png'].map((extension) => (
          <a
            key={extension}
            href={original(selected, extension)}
            download={'postcard-' + selected + '.' + extension}
          >
            <Download size={14} /> Default {extension.toUpperCase()}
          </a>
        ))}
        {entry && (
          <a href={entry.url} download={entry.file.name}>
            <Download size={14} />
            Current file
          </a>
        )}
      </div>
      <p className="feedback" role="status">
        {artwork.message}
      </p>
    </div>
  )
}
