import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode, type RefObject } from 'react'
import type { Question } from './domain/learning-memory/question.ts'
import {
  browserCaptureEnvironment,
  captureQuestion,
  DEFAULT_ORIGINAL_LANGUAGE,
  languageLabel,
  ORIGINAL_LANGUAGES,
  type QuestionDraft,
} from './learningMemory/questionCapture.ts'
import type { QuestionStore } from './persistence/localQuestionStore.ts'

interface QuickCaptureProps {
  store: QuestionStore
  /** False when stored data could not be read; capture is then disabled. */
  captureAvailable: boolean
  /** Called only after the question has been persisted. */
  onSaved: (questions: readonly Question[]) => void
}

const EMPTY_QUESTION_DRAFT: QuestionDraft = {
  questionText: '',
  originalLanguage: DEFAULT_ORIGINAL_LANGUAGE,
  whyNow: '',
}

const VOICE_UNAVAILABLE = 'Voice capture is not available yet'

/**
 * Quick capture column. Each card has a compact editor and an expanded one
 * that share a single draft, so text moves between them verbatim and is kept
 * until it is saved.
 */
export function QuickCapture({ store, captureAvailable, onSaved }: QuickCaptureProps) {
  const [questionDraft, setQuestionDraft] = useState<QuestionDraft>(EMPTY_QUESTION_DRAFT)
  const [questionError, setQuestionError] = useState<string | null>(null)
  const [questionEditorOpen, setQuestionEditorOpen] = useState(false)
  // Guards against a second submission arriving before React re-renders.
  // After a successful save it is released only once the cleared draft has
  // rendered, so a duplicate submit in the same tick cannot save it again.
  const submittingRef = useRef(false)
  useEffect(() => {
    submittingRef.current = false
  }, [questionDraft])

  // Notes have no persistence yet: the draft lives only in this component.
  const [noteDraft, setNoteDraft] = useState('')
  const [noteEditorOpen, setNoteEditorOpen] = useState(false)

  const updateQuestionDraft = (field: keyof QuestionDraft, value: string) => {
    setQuestionDraft((current) => ({ ...current, [field]: value }))
  }

  const openQuestionEditor = () => {
    if (captureAvailable) {
      setQuestionEditorOpen(true)
    }
  }

  const closeQuestionEditor = () => {
    setQuestionEditorOpen(false)
    setQuestionError(null)
  }

  /** Saves through the validated capture workflow; on failure the draft is kept. */
  const saveQuestion = () => {
    if (!captureAvailable || submittingRef.current) {
      return
    }
    submittingRef.current = true
    const result = captureQuestion(store, questionDraft, browserCaptureEnvironment)
    if (result.status === 'saved') {
      setQuestionDraft(EMPTY_QUESTION_DRAFT)
      setQuestionError(null)
      setQuestionEditorOpen(false)
      onSaved(result.questions)
      return
    }
    // The draft is unchanged, so a retry is allowed straight away. Errors are
    // shown in the expanded editor, which also holds the full draft.
    submittingRef.current = false
    setQuestionError(result.message)
    setQuestionEditorOpen(true)
  }

  const saveQuestionLabel = captureAvailable
    ? `Save question (original language: ${languageLabel(questionDraft.originalLanguage)})`
    : 'Saving is unavailable until your saved questions can be read'

  return (
    <aside className="quick-capture" aria-labelledby="quick-capture-heading">
      {/* Heading and cards move as one: the workspace stays in place as a whole. */}
      <div className="quick-capture__workspace">
        <h2 id="quick-capture-heading" className="section-heading quick-capture__heading">
          Quick capture
        </h2>

        <div className="quick-capture__cards">
          <section className="capture-card" aria-labelledby="new-question-title">
            <header className="capture-card__header">
              <QuestionBubbleIcon />
              <h3 id="new-question-title" className="capture-card__title">
                New question
              </h3>
            </header>

            <CompactEditor
              label="Start writing your question"
              placeholder="Start writing your question..."
              value={questionDraft.questionText}
              disabled={!captureAvailable}
              expandLabel="Continue in the expanded question editor"
              onChange={(value) => updateQuestionDraft('questionText', value)}
              onExpand={openQuestionEditor}
              // Enter asks for more room: continue in the expanded editor.
              expandOnEnter
            />

            <ActionRow
              voiceLabel={`Voice question: ${VOICE_UNAVAILABLE.toLowerCase()}`}
              saveLabel={saveQuestionLabel}
              saveEnabled={captureAvailable}
              onSave={saveQuestion}
            />
          </section>

          <section className="capture-card" aria-labelledby="quick-note-title">
            <header className="capture-card__header">
              <NotebookIcon />
              <h3 id="quick-note-title" className="capture-card__title">
                Quick note
              </h3>
            </header>

            <CompactEditor
              label="Start writing your notes"
              placeholder="Start writing your notes..."
              value={noteDraft}
              disabled={false}
              expandLabel="Continue in the expanded note editor"
              onChange={setNoteDraft}
              onExpand={() => setNoteEditorOpen(true)}
            />

            <ActionRow
              voiceLabel={`Voice note: ${VOICE_UNAVAILABLE.toLowerCase()}`}
              saveLabel="Saving notes is not available yet"
              saveEnabled={false}
              onSave={() => undefined}
            />
          </section>
        </div>
      </div>

      {questionEditorOpen && (
        <QuestionEditorDialog
          draft={questionDraft}
          error={questionError}
          onChange={updateQuestionDraft}
          onSave={saveQuestion}
          onClose={closeQuestionEditor}
        />
      )}

      {noteEditorOpen && (
        <NoteEditorDialog value={noteDraft} onChange={setNoteDraft} onClose={() => setNoteEditorOpen(false)} />
      )}
    </aside>
  )
}

interface CompactEditorProps {
  label: string
  placeholder: string
  value: string
  disabled: boolean
  expandLabel: string
  onChange: (value: string) => void
  onExpand: () => void
  expandOnEnter?: boolean
}

function CompactEditor({
  label,
  placeholder,
  value,
  disabled,
  expandLabel,
  onChange,
  onExpand,
  expandOnEnter = false,
}: CompactEditorProps) {
  return (
    <div className="capture-card__starter">
      <textarea
        className="capture-card__input"
        aria-label={label}
        placeholder={placeholder}
        disabled={disabled}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (expandOnEnter && event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
            event.preventDefault()
            onExpand()
          }
        }}
      />
      <button
        type="button"
        className="capture-card__expand"
        aria-label={expandLabel}
        title={expandLabel}
        disabled={disabled}
        onClick={onExpand}
      >
        <ExpandIcon />
      </button>
    </div>
  )
}

interface ActionRowProps {
  voiceLabel: string
  saveLabel: string
  saveEnabled: boolean
  onSave: () => void
}

/** Microphone and save controls, centred as one compact group. */
function ActionRow({ voiceLabel, saveLabel, saveEnabled, onSave }: ActionRowProps) {
  return (
    <div className="capture-card__actions">
      <ActionButton label={voiceLabel} enabled={false} onClick={() => undefined}>
        <MicrophoneIcon />
      </ActionButton>
      <ActionButton label={saveLabel} enabled={saveEnabled} onClick={onSave}>
        <SaveIcon />
      </ActionButton>
    </div>
  )
}

/**
 * Unavailable actions use aria-disabled rather than disabled so they stay
 * focusable and keep their tooltip; the click handler is never called.
 */
function ActionButton({
  label,
  enabled,
  onClick,
  children,
}: {
  label: string
  enabled: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      className="capture-card__action"
      aria-label={label}
      aria-disabled={enabled ? undefined : 'true'}
      title={label}
      onClick={() => {
        if (enabled) {
          onClick()
        }
      }}
    >
      {children}
    </button>
  )
}

/** Opens a modal dialog on mount and puts the caret at the end of the field. */
function useModalDialog(fieldRef: RefObject<HTMLTextAreaElement | null>) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog !== null && !dialog.open) {
      dialog.showModal()
      const field = fieldRef.current
      field?.focus()
      field?.setSelectionRange(field.value.length, field.value.length)
    }
    return () => dialog?.close()
  }, [fieldRef])
  return dialogRef
}

interface QuestionEditorDialogProps {
  draft: QuestionDraft
  error: string | null
  onChange: (field: keyof QuestionDraft, value: string) => void
  onSave: () => void
  onClose: () => void
}

function QuestionEditorDialog({ draft, error, onChange, onSave, onClose }: QuestionEditorDialogProps) {
  const questionRef = useRef<HTMLTextAreaElement>(null)
  const dialogRef = useModalDialog(questionRef)
  const ids = useId()

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    onSave()
  }

  return (
    <dialog
      ref={dialogRef}
      className="question-dialog"
      aria-labelledby={`${ids}-title`}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
    >
      <form className="question-form" onSubmit={submit} noValidate>
        <h2 id={`${ids}-title`} className="question-form__title">
          New question
        </h2>

        <label className="question-form__label" htmlFor={`${ids}-question`}>
          Question <span className="question-form__required">(required)</span>
        </label>
        <textarea
          id={`${ids}-question`}
          className="question-form__input question-form__input--question"
          rows={4}
          required
          ref={questionRef}
          aria-invalid={error !== null && draft.questionText.trim() === ''}
          value={draft.questionText}
          onChange={(event) => onChange('questionText', event.target.value)}
        />

        <label className="question-form__label" htmlFor={`${ids}-language`}>
          Original language
        </label>
        <select
          id={`${ids}-language`}
          className="question-form__input"
          value={draft.originalLanguage}
          onChange={(event) => onChange('originalLanguage', event.target.value)}
        >
          {ORIGINAL_LANGUAGES.map((language) => (
            <option key={language.tag} value={language.tag}>
              {language.label}
            </option>
          ))}
        </select>

        <label className="question-form__label" htmlFor={`${ids}-why`}>
          Why now? <span className="question-form__optional">(optional)</span>
        </label>
        <textarea
          id={`${ids}-why`}
          className="question-form__input"
          rows={3}
          value={draft.whyNow}
          onChange={(event) => onChange('whyNow', event.target.value)}
        />

        {error !== null && (
          <p className="question-form__error" role="alert">
            {error}
          </p>
        )}

        <div className="question-form__actions">
          {/* Closing keeps the draft in the compact card. */}
          <button type="button" className="button-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="button-primary">
            Save question
          </button>
        </div>
      </form>
    </dialog>
  )
}

interface NoteEditorDialogProps {
  value: string
  onChange: (value: string) => void
  onClose: () => void
}

function NoteEditorDialog({ value, onChange, onClose }: NoteEditorDialogProps) {
  const noteRef = useRef<HTMLTextAreaElement>(null)
  const dialogRef = useModalDialog(noteRef)
  const ids = useId()

  return (
    <dialog
      ref={dialogRef}
      className="question-dialog"
      aria-labelledby={`${ids}-title`}
      aria-describedby={`${ids}-limitation`}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
    >
      <div className="question-form">
        <h2 id={`${ids}-title`} className="question-form__title">
          Quick note
        </h2>

        <label className="question-form__label" htmlFor={`${ids}-note`}>
          Note
        </label>
        <textarea
          id={`${ids}-note`}
          className="question-form__input question-form__input--question"
          rows={8}
          ref={noteRef}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />

        <p id={`${ids}-limitation`} className="question-form__notice">
          Notes cannot be saved yet. This draft stays in the Quick note card only while this page is open.
        </p>

        <div className="question-form__actions">
          <button type="button" className="button-secondary" onClick={onClose}>
            Back to card
          </button>
        </div>
      </div>
    </dialog>
  )
}

// Heading icons: exact owner-supplied geometry (FE-CORE.5c), decorative only.

function QuestionBubbleIcon() {
  return (
    <svg className="capture-card__icon" viewBox="0 0 80 80" width="32" height="32" fill="none" aria-hidden="true" focusable="false">
      <path
        d="M17 10 H63 Q71 10 71 18 V53 Q71 61 63 61 H35 L17 73 V61 Q9 61 9 53 V18 Q9 10 17 10Z"
        stroke="#215F55"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <path d="M29 27 C29 13 54 15 53 29 C53 39 40 38 40 46" stroke="#215F55" strokeWidth="4" strokeLinecap="round" />
      <circle cx="40" cy="53" r="2" fill="#215F55" />
    </svg>
  )
}

function NotebookIcon() {
  return (
    <svg className="capture-card__icon" viewBox="0 0 80 80" width="32" height="32" fill="none" aria-hidden="true" focusable="false">
      <rect x="17" y="7" width="48" height="65" rx="5" stroke="#215F55" strokeWidth="3.5" />
      <path
        d="M29 8 V71 M10 19 H23 M10 32 H23 M10 45 H23 M10 58 H23 M37 23 H54 M37 33 H54 M37 43 H51"
        stroke="#215F55"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
    </svg>
  )
}

// Functional outline icons, 24 × 24, drawn in the current text colour.

function LineIcon({ size = 24, children }: { size?: number; children: ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" focusable="false">
      <g fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        {children}
      </g>
    </svg>
  )
}

function MicrophoneIcon() {
  return (
    <LineIcon>
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" />
    </LineIcon>
  )
}

function SaveIcon() {
  return (
    <LineIcon>
      <path d="M5.75 3.75H16.2l4.05 4.05v10.45a2 2 0 0 1-2 2H5.75a2 2 0 0 1-2-2V5.75a2 2 0 0 1 2-2z" />
      <path d="M8 3.75v4.5h7v-4.5" />
      <rect x="7.25" y="13" width="9.5" height="7.25" rx="1" />
    </LineIcon>
  )
}

function ExpandIcon() {
  return (
    <LineIcon size={18}>
      <path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7" />
    </LineIcon>
  )
}
