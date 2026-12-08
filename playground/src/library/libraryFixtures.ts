// Synthetic documents for the visual preview of My library (ML.2.1).
// Shown only with the `?library-fixtures` URL parameter and labelled
// "Fixture preview"; they are not user data and are never stored. Titles,
// authors and venues are invented.

import type { LibraryDocument } from './libraryModel.ts'

/**
 * Sample book covers stand in for original covers until ML.3 extracts them
 * from the PDF. Papers and other documents use generated templates.
 */
export type SampleBookCover = 'monograph' | 'handbook' | 'pdf-page'

export interface FixtureDocument extends LibraryDocument {
  readonly sampleCover?: SampleBookCover
}

export const FIXTURE_QUERY_PARAMETER = 'library-fixtures'

export function fixturesRequested(search: string): boolean {
  return new URLSearchParams(search).has(FIXTURE_QUERY_PARAMETER)
}

/** `?library-fixtures=8` shows the first eight fixtures; no number shows all. */
export function selectFixtures(search: string): readonly FixtureDocument[] {
  const count = Number.parseInt(new URLSearchParams(search).get(FIXTURE_QUERY_PARAMETER) ?? '', 10)
  return Number.isInteger(count) && count >= 0 ? LIBRARY_FIXTURES.slice(0, count) : LIBRARY_FIXTURES
}

const OPENED = '2026-12-0'

export const LIBRARY_FIXTURES: readonly FixtureDocument[] = [
  {
    id: 'fixture-01',
    documentKind: 'book',
    sampleCover: 'monograph',
    title: 'Distributed Storage Foundations',
    authors: ['E. Lindqvist', 'M. Sato'],
    year: 2024,
    venue: null,
    publisher: 'Northbound Press',
    originalFilename: 'distributed-storage-foundations.pdf',
    isFavourite: true,
    lastOpenedAt: `${OPENED}6T18:20:00Z`,
  },
  {
    id: 'fixture-02',
    documentKind: 'paper',
    title: 'Hybrid Lexical and Dense Retrieval Under Strict Provenance Constraints',
    authors: ['R. Chen', 'L. Ortiz', 'M. Ito'],
    year: 2025,
    venue: 'Proceedings of Experimental IR Systems',
    publisher: null,
    originalFilename: 'hybrid-retrieval-provenance.pdf',
    isFavourite: false,
    lastOpenedAt: `${OPENED}5T09:10:00Z`,
  },
  {
    id: 'fixture-03',
    documentKind: 'book',
    sampleCover: 'handbook',
    title: 'Compiler Diagnostics: A Practical Handbook',
    authors: ['H. Navarro'],
    year: 2023,
    venue: null,
    publisher: null,
    originalFilename: 'compiler-diagnostics.pdf',
    isFavourite: false,
    lastOpenedAt: null,
  },
  {
    id: 'fixture-04',
    documentKind: 'paper',
    title: 'Evaluating Section-Boundary Preservation in Long Technical PDFs',
    authors: ['K. Okafor', 'T. Bergmann'],
    year: 2024,
    venue: 'Document Engineering Workshop',
    publisher: null,
    originalFilename: 'section-boundary-preservation.pdf',
    isFavourite: true,
    lastOpenedAt: null,
  },
  {
    id: 'fixture-05',
    documentKind: 'book',
    sampleCover: 'pdf-page',
    title: 'Local-First Data Structures for Personal Knowledge Tools',
    authors: ['J. Kowalski'],
    year: 2022,
    venue: null,
    publisher: null,
    originalFilename: 'local-first-data-structures.pdf',
    isFavourite: false,
    lastOpenedAt: `${OPENED}3T20:45:00Z`,
  },
  {
    id: 'fixture-06',
    documentKind: 'paper',
    title: 'Calibrating User-Controlled Resurfacing Without Engagement Metrics',
    authors: ['A. Lindholm', 'N. Verma'],
    year: 2025,
    venue: 'Human-Centred Learning Systems',
    publisher: null,
    originalFilename: 'user-controlled-resurfacing.pdf',
    isFavourite: false,
    lastOpenedAt: null,
  },
  {
    id: 'fixture-07',
    documentKind: 'other',
    title: 'Retrieval Evaluation Protocol & Fixture Checklist',
    authors: ['Lab Working Group'],
    year: null,
    venue: null,
    publisher: null,
    originalFilename: 'evaluation-protocol-checklist.pdf',
    isFavourite: false,
    lastOpenedAt: `${OPENED}2T11:30:00Z`,
  },
  {
    id: 'fixture-08',
    documentKind: 'paper',
    title: 'Deterministic Chunking Policies for Multi-Column Scientific Articles',
    authors: ['P. Moreau', 'Y. Takahashi'],
    year: 2024,
    venue: null,
    publisher: null,
    originalFilename: 'deterministic-chunking.pdf',
    isFavourite: true,
    lastOpenedAt: null,
  },
  {
    id: 'fixture-09',
    documentKind: 'book',
    sampleCover: 'monograph',
    title: 'Numerical Methods for Careful Engineers',
    authors: ['S. Haddad'],
    year: 2021,
    venue: null,
    publisher: 'Quarry Lane Books',
    originalFilename: 'numerical-methods.pdf',
    isFavourite: false,
    lastOpenedAt: null,
  },
  {
    id: 'fixture-10',
    documentKind: 'paper',
    title: 'Reading Positions as Signals, Not Proof of Attention',
    authors: ['C. Abara'],
    year: 2026,
    venue: 'Workshop on Interaction Evidence',
    publisher: null,
    originalFilename: 'reading-positions-signals.pdf',
    isFavourite: false,
    lastOpenedAt: `${OPENED}1T08:05:00Z`,
  },
]
