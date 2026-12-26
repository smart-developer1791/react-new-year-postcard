import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import {
  ChevronDown,
  CloudSnow,
  CodeXml,
  Images,
  Mail,
  Layers3,
  Snowflake,
  Sparkles,
  X,
  type LucideIcon,
} from 'lucide-react'
import type { SceneEditor } from '../config/useSettings'
import type { ArtworkEditor } from '../assets/useArtwork'
import type { Layer } from '../config/settings'
import Layers from './Layers'
import Looks from './Looks'
import Assets from './Assets'
import Weather from './Weather'
import Scene from './Scene'
import Message from './Message'
import '../styles/studio.css'

function Section({
  title,
  icon: Icon,
  initial,
  sectionRef,
  children,
}: {
  title: string
  icon: LucideIcon
  initial?: boolean
  sectionRef?: RefObject<HTMLDetailsElement | null>
  children: ReactNode
}) {
  return (
    <details ref={sectionRef} open={initial} className="studio-section">
      <summary>
        <Icon size={16} />
        <span>{title}</span>
        <ChevronDown size={15} />
      </summary>
      <div className="section-content">{children}</div>
    </details>
  )
}

export default function Studio({
  editor,
  artwork,
  close,
}: {
  editor: SceneEditor
  artwork: ArtworkEditor
  close: () => void
}) {
  const [prop, setProp] = useState<'trees' | 'lights' | 'ornaments'>('trees')
  const [asset, setAsset] = useState<Layer>('trees')
  const closeButton = useRef<HTMLButtonElement>(null)
  const artworkSection = useRef<HTMLDetailsElement>(null)
  useEffect(() => {
    closeButton.current?.focus({ preventScroll: true })
  }, [])

  function openArtwork(layer: Layer) {
    setAsset(layer)
    const section = artworkSection.current
    if (!section) return
    section.open = true
    section.querySelector('summary')?.focus({ preventScroll: true })
    section.scrollIntoView({ block: 'start' })
  }
  return (
    <aside className="studio" id="studio" aria-label="Postcard settings">
      <header className="studio-head">
        <span className="panel-mark">
          <Snowflake size={18} />
        </span>
        <h2>Postcard settings</h2>
        <button aria-label="Close studio" ref={closeButton} onClick={close}>
          <X size={18} />
        </button>
      </header>
      <div className="panel-body">
        <Section title="Greeting" icon={Mail} initial>
          <Message editor={editor} />
        </Section>
        <Section title="Scene" icon={Images} initial>
          <Scene editor={editor} />
        </Section>
        <Section title="Weather" icon={CloudSnow}>
          <Weather editor={editor} />
        </Section>
        <Section title="Decorations" icon={Layers3}>
          <Layers editor={editor} selected={prop} select={setProp} openArtwork={openArtwork} />
        </Section>
        <Section title="Artwork" icon={CodeXml} sectionRef={artworkSection}>
          <Assets
            artwork={artwork}
            selected={asset}
            select={setAsset}
            enable={(id) => editor.adjust(id, { enabled: true })}
          />
        </Section>
        <Section title="Looks & presets" icon={Sparkles}>
          <Looks editor={editor} />
        </Section>
      </div>
      <footer className="studio-foot">
        <span>{editor.saveFailed ? 'Browser storage unavailable' : 'Autosave'}</span>
        <span>
          <kbd>H</kbd> Show or hide
        </span>
      </footer>
    </aside>
  )
}
