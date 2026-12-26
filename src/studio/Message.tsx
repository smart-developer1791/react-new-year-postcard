import { useState } from 'react'
import { Link2 } from 'lucide-react'
import { greetingLimits } from '../config/settings'
import type { SceneEditor } from '../config/useSettings'
import { greetingLink } from '../card/greetingLink'

export default function Message({ editor }: { editor: SceneEditor }) {
  const { settings, patch } = editor
  const [url, setUrl] = useState('')
  const [feedback, setFeedback] = useState('')
  const greeting = settings.greeting
  async function copyLink() {
    const link = greetingLink(greeting)
    setUrl(link)
    try {
      await navigator.clipboard.writeText(link)
      setFeedback('Postcard link copied.')
    } catch {
      setFeedback('Select the link below to copy it.')
    }
  }
  return (
    <div className="control-stack">
      <label className="choice">
        Recipient
        <input
          value={greeting.to}
          maxLength={greetingLimits.to}
          placeholder="Optional"
          onChange={(event) => {
            patch({ greeting: { ...greeting, to: event.target.value } })
            setUrl('')
            setFeedback('')
          }}
        />
      </label>
      <label className="choice">
        Message
        <textarea
          rows={3}
          maxLength={greetingLimits.text}
          value={greeting.text}
          onChange={(event) => {
            patch({ greeting: { ...greeting, text: event.target.value } })
            setUrl('')
            setFeedback('')
          }}
        />
      </label>
      <button className="studio-btn accented" onClick={() => void copyLink()}>
        <Link2 size={16} />
        Copy postcard link
      </button>
      <p className="feedback" role="status">
        {feedback}
      </p>
      {url && (
        <label className="choice">
          Postcard link
          <input readOnly value={url} onFocus={(event) => event.target.select()} />
        </label>
      )}
    </div>
  )
}
