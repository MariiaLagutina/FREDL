// Presentation of the saved-record area: "Saved questions" and "Saved
// thoughts" stacked, or a tab selector that shows one category at a time.
//
// The two sections are stacked while both categories hold at most
// SAVED_RECORDS_STACK_LIMIT records. As soon as either holds more, the area
// switches to tabs, and that choice is remembered: it stays in tab mode after
// records are deleted and after a reload. The remembered value is a display
// preference only, stored under its own key, separate from the records.

import type { KeyValueStorage } from '../persistence/localQuestionStore.ts'

export const SAVED_RECORDS_STACK_LIMIT = 5

export const SAVED_RECORDS_LAYOUT_KEY = 'fredl.my-questions.saved-records-layout'

export type SavedRecordsLayout = 'stacked' | 'tabs'
export type SavedRecordsTab = 'questions' | 'thoughts'

export const SAVED_RECORDS_TABS: readonly SavedRecordsTab[] = ['questions', 'thoughts']

/** The layout to show for the given counts and the remembered preference. */
export function resolveLayout(
  remembered: SavedRecordsLayout,
  questionCount: number,
  thoughtCount: number,
): SavedRecordsLayout {
  if (remembered === 'tabs') {
    return 'tabs'
  }
  return questionCount > SAVED_RECORDS_STACK_LIMIT || thoughtCount > SAVED_RECORDS_STACK_LIMIT ? 'tabs' : 'stacked'
}

/** Reads the remembered layout. Any missing, unknown or unreadable value means stacked. */
export function loadRememberedLayout(getStorage: () => KeyValueStorage): SavedRecordsLayout {
  try {
    return getStorage().getItem(SAVED_RECORDS_LAYOUT_KEY) === 'tabs' ? 'tabs' : 'stacked'
  } catch {
    return 'stacked'
  }
}

/**
 * Remembers tab mode. Returns false when storage is unavailable; tab mode then
 * still applies for this page, but is not kept after a reload.
 */
export function rememberTabsLayout(getStorage: () => KeyValueStorage): boolean {
  try {
    getStorage().setItem(SAVED_RECORDS_LAYOUT_KEY, 'tabs')
    return true
  } catch {
    return false
  }
}

/**
 * Keyboard navigation of the tab list (automatic activation): the arrow keys
 * move to the neighbouring tab and wrap around, Home and End go to the first
 * and last tab. Returns null for any other key.
 */
export function tabForKey(key: string, current: SavedRecordsTab): SavedRecordsTab | null {
  const index = SAVED_RECORDS_TABS.indexOf(current)
  const last = SAVED_RECORDS_TABS.length - 1
  let next: number
  switch (key) {
    case 'ArrowRight':
      next = index === last ? 0 : index + 1
      break
    case 'ArrowLeft':
      next = index === 0 ? last : index - 1
      break
    case 'Home':
      next = 0
      break
    case 'End':
      next = last
      break
    default:
      return null
  }
  return SAVED_RECORDS_TABS[next] ?? null
}
