export const layers = [
  { id: 'snow', name: 'Falling snow', unit: 'Particles', max: 180 },
  { id: 'snowflakes', name: 'Ice crystals', unit: 'Crystals', max: 28 },
  { id: 'ornaments', name: 'Glass ornaments', unit: 'Ornaments', max: 6 },
  { id: 'lights', name: 'Garland', unit: 'Bulbs', max: 42 },
  { id: 'trees', name: 'Firs', unit: '', max: 1 },
] as const

export type Layer = (typeof layers)[number]['id']
export type LayerStyle = { enabled: boolean; size: number; opacity: number; count: number }
export const palettes = ['Amber', 'Glacier', 'Multicolor'] as const
export const transitions = ['Frost dissolve', 'Crossfade', 'Fade and drift', 'Cut'] as const

export interface SnowpackSettings {
  enabled: boolean
  branches: boolean
  height: number
  rate: number
}

export const greeting = {
  to: '',
  text: 'Thank you for being part of our year. Wishing you a bright and peaceful 2027.',
}
export const greetingLimits = { to: 46, text: 240 }

export interface Settings {
  layers: Record<Layer, LayerStyle>
  palette: (typeof palettes)[number]
  garlandSag: number
  treeReveal: number
  ornamentDrop: number
  frost: { enabled: boolean; amount: number }
  wind: number
  speed: number
  snowpack: SnowpackSettings
  greeting: typeof greeting
  paused: boolean
  slide: number
  autoplay: boolean
  interval: number
  transition: (typeof transitions)[number]
  transitionMs: number
}

function layer(count: number, size: number, opacity: number, enabled = true): LayerStyle {
  return { enabled, size, opacity, count }
}

function base(): Settings {
  return {
    layers: {
      snow: layer(134, 100, 88),
      snowflakes: layer(6, 78, 54),
      ornaments: layer(2, 100, 91, false),
      lights: layer(26, 95, 94),
      trees: layer(1, 100, 97),
    },
    palette: 'Amber',
    garlandSag: 68,
    treeReveal: 47,
    ornamentDrop: 44,
    frost: { enabled: true, amount: 62 },
    wind: 13,
    speed: 79,
    snowpack: { enabled: true, branches: true, height: 104, rate: 69 },
    greeting: { ...greeting },
    paused: false,
    slide: 0,
    autoplay: false,
    interval: 10,
    transition: 'Frost dissolve',
    transitionMs: 950,
  }
}

export const looks = [
  { id: 'afterglow', name: 'Candlelight', description: 'Amber bulbs and a gentle snowfall', slide: 0 },
  { id: 'torchlight', name: 'Quiet winter', description: 'A light flurry and clear glass', slide: 1 },
  { id: 'blue-hour', name: 'Midnight frost', description: 'Blue lights and heavier snow', slide: 2 },
] as const

export function makeLook(id: string): Settings {
  const settings = base()
  if (id === 'torchlight') {
    settings.slide = 1
    settings.layers.snow.count = 76
    settings.layers.snowflakes.enabled = false
    settings.frost.amount = 34
    settings.snowpack.height = 71
  } else if (id === 'blue-hour') {
    settings.slide = 2
    settings.palette = 'Glacier'
    settings.layers.snow.count = 167
    settings.layers.snowflakes.count = 13
    settings.wind = -21
    settings.frost.amount = 79
    settings.snowpack = { enabled: true, branches: true, height: 135, rate: 85 }
  }
  return settings
}

export const object = (value: unknown): Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {}

function number(value: unknown, fallback: number, min: number, max: number) {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.max(min, Math.min(max, Math.round(value)))
    : fallback
}

function choice<T extends string>(value: unknown, options: readonly T[], fallback: T) {
  return options.find((option) => option === value) ?? fallback
}

export function normalizeGreeting(value: unknown) {
  const message = object(value)
  return {
    to: typeof message.to === 'string' ? message.to.trim().slice(0, greetingLimits.to) : greeting.to,
    text:
      typeof message.text === 'string' && message.text.trim()
        ? message.text.trim().slice(0, greetingLimits.text)
        : greeting.text,
  }
}

export function normalize(raw: unknown): Settings {
  const saved = object(raw)
  const settings = base()
  const savedLayers = object(saved.layers)
  const snowpack = object(saved.snowpack)
  const frost = object(saved.frost)
  for (const { id, max } of layers) {
    const style = object(savedLayers[id])
    const fallback = settings.layers[id]
    settings.layers[id] = {
      enabled: typeof style.enabled === 'boolean' ? style.enabled : fallback.enabled,
      size: number(style.size, fallback.size, 35, 200),
      opacity: number(style.opacity, fallback.opacity, 5, 100),
      count: number(style.count, fallback.count, 1, max),
    }
  }
  return {
    ...settings,
    palette: choice(saved.palette, palettes, settings.palette),
    garlandSag: number(saved.garlandSag, settings.garlandSag, 15, 155),
    treeReveal: number(saved.treeReveal, settings.treeReveal, 25, 65),
    ornamentDrop: number(saved.ornamentDrop, settings.ornamentDrop, 0, 130),
    frost: {
      enabled: typeof frost.enabled === 'boolean' ? frost.enabled : settings.frost.enabled,
      amount: number(frost.amount, settings.frost.amount, 10, 100),
    },
    wind: number(saved.wind, settings.wind, -100, 100),
    speed: number(saved.speed, settings.speed, 10, 200),
    snowpack: {
      enabled: typeof snowpack.enabled === 'boolean' ? snowpack.enabled : settings.snowpack.enabled,
      branches: typeof snowpack.branches === 'boolean' ? snowpack.branches : settings.snowpack.branches,
      height: number(snowpack.height, settings.snowpack.height, 24, 180),
      rate: number(snowpack.rate, settings.snowpack.rate, 0, 100),
    },
    greeting: normalizeGreeting(saved.greeting),
    paused: saved.paused === true,
    autoplay: saved.autoplay === true,
    slide: number(saved.slide, 0, 0, 2),
    interval: number(saved.interval, 10, 3, 30),
    transition: choice(saved.transition, transitions, settings.transition),
    transitionMs: number(saved.transitionMs, settings.transitionMs, 150, 1600),
  }
}

export const original = (id: Layer, format = 'svg') => '/decorations/' + id + '.' + format
