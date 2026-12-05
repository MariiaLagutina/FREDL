// Synthetic content for visual evaluation only. Sources are invented.

export interface SavedQuestion {
  id: string
  text: string
  source: string
  returnDate: string
}

export interface Thought {
  text: string
  source: string
  savedOn: string
}

export const NAVIGATION = [
  'My library',
  'Reading',
  'My questions',
  'Return later',
  'Archive',
  'Reading stats',
] as const

export const ACTIVE_SECTION: (typeof NAVIGATION)[number] = 'My questions'

export const THOUGHT_OF_THE_DAY: Thought = {
  text: 'A question I still care about is worth more than an answer I have already forgotten.',
  source: 'The Patient Reader (synthetic), chapter 3',
  savedOn: 'Saved on 14 November 2026',
}

export const SAVED_QUESTIONS: SavedQuestion[] = [
  {
    id: 'q1',
    text: 'Why does retrieving a memory seem to make it easier to recall later?',
    source: 'Notes on Remembering (synthetic), p. 42',
    returnDate: 'Return on 9 December 2026',
  },
  {
    id: 'q2',
    text: 'What is the difference between recognising an idea and being able to explain it?',
    source: 'Learning in Slow Motion (synthetic), p. 117',
    returnDate: 'Return on 16 December 2026',
  },
  {
    id: 'q3',
    text: 'How can I tell when a summary has lost the reason the passage mattered?',
    source: 'The Patient Reader (synthetic), chapter 5',
    returnDate: 'Return on 4 January 2027',
  },
]
