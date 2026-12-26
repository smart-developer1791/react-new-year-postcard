import { makeLook, normalize, object, type Settings } from './settings'

export const settingsKey = 'new-year-postcard:settings:v1'
const libraryKey = 'new-year-postcard:looks:v1'
const format = 'new-year-postcard/settings-v1'
const previousFormat = 'alpine-afterglow/settings-v2'

export function loadSettings(): Settings {
  try {
    const current = localStorage.getItem(settingsKey)
    if (current) return normalize(JSON.parse(current))
  } catch {
    /* Start with a fresh card if the preferences cannot be read. */
  }
  return makeLook('afterglow')
}

export interface SavedLook {
  name: string
  config: Settings
}
export function loadLibrary(): SavedLook[] {
  try {
    const entries = JSON.parse(
      localStorage.getItem(libraryKey) ?? localStorage.getItem('alpine-afterglow:looks:v1') ?? '[]',
    )
    return Array.isArray(entries)
      ? entries
          .filter((item) => typeof item?.name === 'string' && item.name.trim() && item.config)
          .map((item) => ({ name: item.name, config: normalize(item.config) }))
      : []
  } catch {
    return []
  }
}
export function writeLibrary(looks: SavedLook[]) {
  localStorage.setItem(libraryKey, JSON.stringify(looks))
}
export function downloadSettings(config: Settings) {
  const file = new Blob([JSON.stringify({ format, settings: config }, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = 'new-year-postcard.settings.json'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
export async function readSettings(file: File) {
  if (file.size > 256_000) throw new Error('Choose a settings file under 256 KB.')
  const raw = object(JSON.parse(await file.text()))
  if (
    (raw.format !== format && raw.format !== previousFormat) ||
    !Object.keys(object(object(raw.settings).layers)).length
  )
    throw new Error('Choose a settings file exported from this studio.')
  return normalize(raw.settings)
}
