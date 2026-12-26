import { useId, type ReactNode } from 'react'
export function Range({
  label,
  value,
  min,
  max,
  unit = '',
  onChange,
}: {
  label: string
  value: number
  min: number
  max: number
  unit?: string
  onChange: (value: number) => void
}) {
  const id = useId()
  return (
    <div className="range-field">
      <div>
        <label htmlFor={id}>{label}</label>
        <span>
          {value}
          {unit}
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        value={value}
        aria-valuetext={value + unit}
        style={{
          background: `linear-gradient(to right,var(--accent) ${((value - min) * 100) / (max - min)}%,#30343f 0)`,
        }}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </div>
  )
}
export function Choice<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: T
  options: readonly T[]
  onChange: (value: T) => void
}) {
  return (
    <label className="choice">
      {label}
      <select value={value} onChange={(e) => onChange(e.target.value as T)}>
        {options.map((s) => (
          <option key={s}>{s}</option>
        ))}
      </select>
    </label>
  )
}
export function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="panel-group">
      <h3>{title}</h3>
      {children}
    </section>
  )
}

export function Switch({
  label,
  enabled,
  onChange,
}: {
  label: string
  enabled: boolean
  onChange: (enabled: boolean) => void
}) {
  return (
    <label className="switch-line">
      {label}
      <input
        className="switch"
        type="checkbox"
        role="switch"
        checked={enabled}
        onChange={(event) => onChange(event.target.checked)}
      />
    </label>
  )
}
