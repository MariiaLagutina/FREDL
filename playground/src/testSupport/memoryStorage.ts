// Test helpers only; not used by the application.

import type { KeyValueStorage } from '../persistence/localQuestionStore.ts'
import type { CaptureEnvironment } from '../learningMemory/questionCapture.ts'

/** In-memory Web Storage stand-in that can simulate read and write failures. */
export class MemoryStorage implements KeyValueStorage {
  readonly items = new Map<string, string>()
  failReads = false
  failWrites = false
  reads = 0
  writes = 0

  getItem(key: string): string | null {
    if (this.failReads) {
      throw new Error('read blocked')
    }
    this.reads += 1
    return this.items.get(key) ?? null
  }

  setItem(key: string, value: string): void {
    if (this.failWrites) {
      throw new Error('QuotaExceededError')
    }
    this.writes += 1
    this.items.set(key, value)
  }
}

/** Deterministic identifiers and a clock that advances one second per call. */
export function testEnvironment(prefix = 'id'): CaptureEnvironment {
  let ids = 0
  let seconds = 0
  return {
    newId: () => `${prefix}-${++ids}`,
    now: () => new Date(Date.UTC(2026, 11, 6, 10, 0, seconds++)).toISOString(),
  }
}
