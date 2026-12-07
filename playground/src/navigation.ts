// Main navigation of the playground. Only "My questions" exists; the other
// entries do nothing yet. "Search" is reserved for a future workspace for
// retrieving English-language scientific literature; it is not connected to
// any retrieval and shows no results.

export const NAVIGATION = [
  'My library',
  'Search',
  'Reading',
  'My questions',
  'Return later',
  'Archive',
  'Reading stats',
] as const

export const ACTIVE_SECTION: (typeof NAVIGATION)[number] = 'My questions'
