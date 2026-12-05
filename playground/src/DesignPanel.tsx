import { useState } from 'react'
import {
  CONTROL_GROUPS,
  type DesignSettings,
} from './designSettings.ts'

interface DesignPanelProps {
  settings: DesignSettings
  onChange: (key: keyof DesignSettings, value: number) => void
  onReset: () => void
}

export function DesignPanel({ settings, onChange, onReset }: DesignPanelProps) {
  const [open, setOpen] = useState(true)
  const [exported, setExported] = useState<string | null>(null)

  const exportJson = () => {
    const json = JSON.stringify(settings, null, 2)
    setExported(json)
    const blob = new Blob([json + '\n'], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'fredl-design-settings.json'
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <aside className={`design-panel${open ? ' design-panel--open' : ''}`} aria-label="Design controls">
      <button
        type="button"
        className="design-panel__toggle"
        aria-expanded={open}
        aria-controls="design-panel-body"
        onClick={() => setOpen(!open)}
      >
        {open ? 'Hide design controls' : 'Design controls'}
      </button>

      {open && (
        <div id="design-panel-body" className="design-panel__body">
          <p className="design-panel__note">Temporary controls for visual evaluation.</p>

          {CONTROL_GROUPS.map((group) => (
            <fieldset key={group.title} className="design-panel__group">
              <legend>{group.title}</legend>
              {group.controls.map((control) => {
                const id = `control-${control.key}`
                const value = settings[control.key]
                return (
                  <div key={control.key} className="design-panel__control">
                    <label htmlFor={id}>
                      <span>{control.label}</span>
                      <output htmlFor={id}>
                        {value}
                        {control.unit}
                      </output>
                    </label>
                    <input
                      id={id}
                      type="range"
                      min={control.min}
                      max={control.max}
                      step={control.step}
                      value={value}
                      onChange={(event) => onChange(control.key, Number(event.target.value))}
                    />
                  </div>
                )
              })}
            </fieldset>
          ))}

          <div className="design-panel__actions">
            <button type="button" onClick={onReset}>
              Reset
            </button>
            <button type="button" onClick={exportJson}>
              Export JSON
            </button>
          </div>

          {exported !== null && (
            <textarea
              className="design-panel__export"
              aria-label="Exported design settings"
              readOnly
              value={exported}
              rows={8}
            />
          )}
        </div>
      )}
    </aside>
  )
}
