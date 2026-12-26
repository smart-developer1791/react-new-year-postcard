import { useEffect, useState } from 'react'
import { Check, Undo2 } from 'lucide-react'
import { original, type Layer } from '../config/settings'

function svgFile(text: string, name: string) {
  const svg = new DOMParser().parseFromString(text, 'image/svg+xml')
  if (svg.querySelector('parsererror') || svg.documentElement.localName !== 'svg') {
    throw new Error('Enter valid SVG markup with an opening and closing svg element.')
  }
  if (svg.documentElement.namespaceURI !== 'http://www.w3.org/2000/svg') {
    throw new Error('Add xmlns="http://www.w3.org/2000/svg" to the opening svg tag.')
  }
  return new File([text], name, { type: 'image/svg+xml' })
}

export default function SvgEditor({
  id,
  source,
  save,
  busy,
}: {
  id: Layer
  source?: File
  save: (file: File) => Promise<boolean>
  busy: boolean
}) {
  const [base, setBase] = useState<string | null>(null)
  const [draft, setDraft] = useState('')
  const [error, setError] = useState('')
  useEffect(() => {
    const controller = new AbortController()
    const text = source
      ? source.text()
      : fetch(original(id), { signal: controller.signal }).then((response) => {
          if (!response.ok) throw new Error('Source could not be read.')
          return response.text()
        })
    text
      .then((value) => {
        if (controller.signal.aborted) return
        setBase(value)
        setDraft(value)
      })
      .catch(() => {
        if (!controller.signal.aborted) setError('Could not open the SVG source.')
      })
    return () => controller.abort()
  }, [id, source])

  async function apply() {
    setError('')
    try {
      const name = source?.name ?? 'postcard-' + id + '.svg'
      if (await save(svgFile(draft, name))) setBase(draft)
    } catch (issue) {
      if (issue instanceof Error) setError(issue.message)
    }
  }

  return (
    <div className="svg-editor">
      <label htmlFor="svg-source">SVG markup</label>
      <textarea
        id="svg-source"
        value={draft}
        rows={11}
        spellCheck={false}
        autoCapitalize="off"
        autoComplete="off"
        disabled={base === null || busy}
        onChange={(event) => {
          setDraft(event.target.value)
          setError('')
        }}
      />
      <div className="tool-row">
        <button
          className="studio-btn accented"
          disabled={busy || base === null || draft === base}
          onClick={() => void apply()}
        >
          <Check size={15} />
          Apply SVG
        </button>
        <button
          className="studio-btn"
          disabled={base === null || draft === base || busy}
          onClick={() => {
            setDraft(base ?? '')
            setError('')
          }}
        >
          <Undo2 size={15} />
          Revert draft
        </button>
      </div>
      {error && (
        <p className="feedback" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
