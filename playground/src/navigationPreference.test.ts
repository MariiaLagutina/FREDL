import { describe, expect, it } from 'vitest'
import type { KeyValueStorage } from './persistence/localQuestionStore.ts'
import { loadSidebarCollapsed, rememberSidebarCollapsed, SIDEBAR_COLLAPSED_KEY } from './navigationPreference.ts'

function memoryStorage(initial: Record<string, string> = {}): KeyValueStorage & { values: Record<string, string> } {
  const values = { ...initial }
  return {
    values,
    getItem: (key) => values[key] ?? null,
    setItem: (key, value) => {
      values[key] = value
    },
  }
}

const unavailable = (): KeyValueStorage => {
  throw new Error('storage unavailable')
}

describe('sidebar collapse preference', () => {
  it('shows the sidebar unless the stored value is exactly true', () => {
    expect(loadSidebarCollapsed(() => memoryStorage())).toBe(false)
    expect(loadSidebarCollapsed(() => memoryStorage({ [SIDEBAR_COLLAPSED_KEY]: 'yes' }))).toBe(false)
    expect(loadSidebarCollapsed(() => memoryStorage({ [SIDEBAR_COLLAPSED_KEY]: 'true' }))).toBe(true)
    expect(loadSidebarCollapsed(unavailable)).toBe(false)
  })

  it('remembers both choices under its own key', () => {
    const storage = memoryStorage()
    expect(rememberSidebarCollapsed(() => storage, true)).toBe(true)
    expect(storage.values).toEqual({ [SIDEBAR_COLLAPSED_KEY]: 'true' })
    rememberSidebarCollapsed(() => storage, false)
    expect(loadSidebarCollapsed(() => storage)).toBe(false)
  })

  it('reports when storage is unavailable', () => {
    expect(rememberSidebarCollapsed(unavailable, true)).toBe(false)
  })
})
