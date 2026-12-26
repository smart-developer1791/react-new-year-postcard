import { useCallback, useEffect, useRef, useState } from 'react'
import { loadSettings, settingsKey } from './storage'
import type { Layer, LayerStyle, Settings } from './settings'

export function useSettings() {
  const [settings, setSettings] = useState(loadSettings)
  const [saveFailed, setSaveFailed] = useState(false)
  const current = useRef(settings)
  current.current = settings
  const persist = useCallback(() => {
    try {
      localStorage.setItem(settingsKey, JSON.stringify(current.current))
      setSaveFailed(false)
    } catch {
      setSaveFailed(true)
    }
  }, [])
  useEffect(() => {
    const timer = setTimeout(persist, 150)
    return () => clearTimeout(timer)
  }, [settings, persist])
  useEffect(() => {
    window.addEventListener('pagehide', persist)
    return () => window.removeEventListener('pagehide', persist)
  }, [persist])
  const patch = useCallback((values: Partial<Settings>) => setSettings((old) => ({ ...old, ...values })), [])
  const adjust = useCallback((id: Layer, values: Partial<LayerStyle>) => {
    setSettings((old) => ({ ...old, layers: { ...old.layers, [id]: { ...old.layers[id], ...values } } }))
  }, [])
  return { settings, setSettings, patch, adjust, saveFailed }
}
export type SceneEditor = ReturnType<typeof useSettings>
