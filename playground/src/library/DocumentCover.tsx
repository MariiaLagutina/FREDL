import { DocumentIcon, PawPrint } from '../icons.tsx'
import type { SampleBookCover } from './libraryFixtures.ts'
import { formatAuthors, PAW_STATE_LABEL, pawState, type LibraryDocument, type PawState } from './libraryModel.ts'

interface DocumentCoverProps {
  readonly document: LibraryDocument
  readonly sampleCover?: SampleBookCover | undefined
}

/** Warm Walnut, as the library tool icons. */
const WALNUT = '#79543B'

/**
 * Document cover with its paw-print indicator placed directly on the cover.
 * Papers and other documents use generated templates from metadata; books
 * show a sample cover until ML.3 extracts the original cover from the PDF.
 */
export function DocumentCover({ document, sampleCover }: DocumentCoverProps) {
  const variant = coverVariant(document, sampleCover)
  return (
    <div className={`doc-cover doc-cover--${variant}`}>
      <CoverContent document={document} variant={variant} />
      <PawIndicator state={pawState(document)} />
    </div>
  )
}

type CoverVariant = 'paper' | 'other' | SampleBookCover

function coverVariant(document: LibraryDocument, sampleCover: SampleBookCover | undefined): CoverVariant {
  if (document.documentKind === 'paper') {
    return 'paper'
  }
  if (document.documentKind === 'other') {
    return 'other'
  }
  return sampleCover ?? 'pdf-page'
}

function CoverContent({ document, variant }: { document: LibraryDocument; variant: CoverVariant }) {
  const authors = formatAuthors(document.authors)
  switch (variant) {
    case 'paper':
      return (
        <>
          <p className="doc-cover__label">
            <span className="doc-cover__rule" aria-hidden="true" />
            Paper
          </p>
          <p className="doc-cover__title">{document.title}</p>
          <div className="doc-cover__footer">
            <p className="doc-cover__authors">{authors}</p>
            <p className="doc-cover__meta">{document.venue ?? document.year ?? ''}</p>
          </div>
        </>
      )
    case 'other':
      return (
        <>
          <p className="doc-cover__label">
            <DocumentIcon />
            Document
          </p>
          <p className="doc-cover__title">{document.title}</p>
          <div className="doc-cover__footer">
            <p className="doc-cover__meta">{document.originalFilename}</p>
          </div>
        </>
      )
    case 'monograph':
      return (
        <div className="doc-cover__frame">
          <p className="doc-cover__label">Technical monograph</p>
          <p className="doc-cover__title">{document.title}</p>
          <div className="doc-cover__footer">
            <p className="doc-cover__authors">{document.authors.join(' & ')}</p>
            <p className="doc-cover__meta">
              {[document.publisher, document.year].filter((value) => value !== null).join(' · ')}
            </p>
          </div>
        </div>
      )
    case 'handbook':
      return (
        <>
          <div className="doc-cover__plate">
            <p className="doc-cover__title">{document.title.split(':')[0]}</p>
            <p className="doc-cover__label">Practical handbook</p>
          </div>
          <p className="doc-cover__note">Synthetic sample cover</p>
          <div className="doc-cover__footer">
            <p className="doc-cover__authors">{authors}</p>
            <p className="doc-cover__meta">{document.year ?? ''}</p>
          </div>
        </>
      )
    case 'pdf-page':
      return (
        <>
          <p className="doc-cover__title">{document.title}</p>
          <div className="doc-cover__footer">
            <p className="doc-cover__meta">{authors}</p>
            <p className="doc-cover__meta">Sample PDF page cover</p>
          </div>
        </>
      )
  }
}

/** Exactly one of three states; the state is announced by the card's text. */
function PawIndicator({ state }: { state: PawState }) {
  const color = WALNUT
  return (
    <span className={`doc-paw doc-paw--${state}`} title={PAW_STATE_LABEL[state]} aria-hidden="true">
      {state === 'unopened' && <PawPrint className="doc-paw__print" color={color} outline />}
      {state === 'opened' && (
        <>
          <PawPrint className="doc-paw__print doc-paw__print--step-1" color={color} />
          <PawPrint className="doc-paw__print doc-paw__print--step-2" color={color} />
        </>
      )}
      {state === 'favourite' && <PawPrint className="doc-paw__print" color={color} />}
    </span>
  )
}
