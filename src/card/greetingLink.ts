import { normalizeGreeting, type Settings } from '../config/settings'

export function readGreetingLink() {
  const params = new URLSearchParams(location.hash.slice(1))
  if (params.get('card') !== '1') return null
  return normalizeGreeting({ to: params.get('to'), text: params.get('message') })
}

export function greetingLink(value: Settings['greeting']) {
  const url = new URL(location.href)
  const note = normalizeGreeting(value)
  const params = new URLSearchParams({ card: '1', message: note.text })
  if (note.to) params.set('to', note.to)
  url.hash = params.toString()
  return url.href
}
