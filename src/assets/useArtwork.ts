import { useEffect, useRef, useState } from 'react'
import { layers, type Layer } from '../config/settings'

export const acceptedTypes = ['image/svg+xml', 'image/png', 'image/webp']
export type ArtworkEntry = { url: string; file: File }
type Artwork = Partial<Record<Layer, ArtworkEntry>>
let database: Promise<IDBDatabase> | undefined

// Like the slider's image store, keep binary uploads separate from localStorage preferences.
function openStore() {
  database ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('winter-post-artwork', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('artwork')
    request.onsuccess = () => {
      const db = request.result
      db.onversionchange = () => {
        db.close()
        database = undefined
      }
      resolve(db)
    }
    request.onerror = () => reject(request.error)
  }).catch((error) => {
    database = undefined
    throw error
  })
  return database
}

async function access<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>) {
  const db = await openStore()
  return new Promise<T>((resolve, reject) => {
    const transaction = db.transaction('artwork', mode)
    const request = run(transaction.objectStore('artwork'))
    transaction.oncomplete = () => resolve(request.result)
    transaction.onabort = () => reject(transaction.error)
  })
}

export function useArtwork() {
  const [art, setArt] = useState<Artwork>({})
  const [ready, setReady] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const owned = useRef(new Map<Layer, string>())
  const lock = useRef(false)
  useEffect(() => {
    let active = true
    const urls = owned.current
    Promise.all(
      layers.map(async ({ id }) => {
        const file: unknown = await access('readonly', (store) => store.get(id))
        return { id, file }
      }),
    )
      .then((entries) => {
        if (!active) return
        const next: Artwork = {}
        for (const { id, file } of entries) {
          if (!(file instanceof File)) continue
          const url = URL.createObjectURL(file)
          urls.set(id, url)
          next[id] = { url, file }
        }
        if (Object.keys(next).length) setArt(next)
      })
      .catch(() => {
        if (active) setMessage('Artwork storage is unavailable in this browser.')
      })
      .finally(() => {
        if (active) setReady(true)
      })
    return () => {
      active = false
      for (const url of urls.values()) URL.revokeObjectURL(url)
      urls.clear()
    }
  }, [])

  async function replace(id: Layer, file?: File) {
    if (lock.current || !ready) return false
    lock.current = true
    setBusy(true)
    let url: string | undefined
    try {
      if (file) {
        if (!acceptedTypes.includes(file.type)) throw new Error('Choose an SVG, PNG or WebP image.')
        if (file.size > 4 * 1024 * 1024) throw new Error('Choose an image smaller than 4 MB.')
        url = URL.createObjectURL(file)
        const image = new Image()
        image.src = url
        await image.decode().catch(() => {
          throw new Error('This image could not be opened.')
        })
        await access('readwrite', (store) => store.put(file, id))
      } else {
        await access('readwrite', (store) => store.delete(id))
      }
      const previous = owned.current.get(id)
      const entry = url && file ? { url, file } : undefined
      if (url) owned.current.set(id, url)
      else owned.current.delete(id)
      setArt((current) => ({ ...current, [id]: entry }))
      if (previous) URL.revokeObjectURL(previous)
      setMessage(file ? 'Custom artwork applied.' : 'Original artwork restored.')
      return true
    } catch (error) {
      if (url) URL.revokeObjectURL(url)
      setMessage(error instanceof Error ? error.message : 'Artwork could not be saved.')
      return false
    } finally {
      lock.current = false
      setBusy(false)
    }
  }

  return { art, ready, busy, message, replace }
}
export type ArtworkEditor = ReturnType<typeof useArtwork>
