// The user's choice to hide or show the global navigation sidebar. One
// preference for the whole application, kept across sections and reloads.
// A display preference only, stored under its own key.

import type { KeyValueStorage } from './persistence/localQuestionStore.ts'

export const SIDEBAR_COLLAPSED_KEY = 'fredl.navigation.sidebar-collapsed'

/** Missing, unknown or unreadable values mean the sidebar is shown. */
export function loadSidebarCollapsed(getStorage: () => KeyValueStorage): boolean {
  try {
    return getStorage().getItem(SIDEBAR_COLLAPSED_KEY) === 'true'
  } catch {
    return false
  }
}

/**
 * Remembers the choice. Returns false when storage is unavailable; the
 * choice then still applies for this page, but is not kept after a reload.
 */
export function rememberSidebarCollapsed(getStorage: () => KeyValueStorage, collapsed: boolean): boolean {
  try {
    getStorage().setItem(SIDEBAR_COLLAPSED_KEY, collapsed ? 'true' : 'false')
    return true
  } catch {
    return false
  }
}
