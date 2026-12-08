// Main navigation of the playground. "My library", "Reading" and "My questions"
// are active sections; the other entries are reserved placeholders. "Search" is reserved
// for a future workspace for retrieving English-language scientific literature;
// it is not connected to any retrieval and shows no results.

export const NAVIGATION = [
  'My library',
  'Search',
  'Reading',
  'My questions',
  'Return later',
  'Archive',
  'Reading stats',
] as const

export type NavigationItem = (typeof NAVIGATION)[number]

export const DEFAULT_SECTION: NavigationItem = 'My questions'

export function isImplementedSection(item: NavigationItem): item is 'My library' | 'Reading' | 'My questions' {
  return item === 'My library' || item === 'Reading' || item === 'My questions'
}
