import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { Question } from './domain/learning-memory/question.ts'
import type { Thought } from './domain/learning-memory/thought.ts'
import { QuestionEditorDialog, ThoughtEditorDialog } from './editors.tsx'
import { ExpandIcon, MicrophoneIcon, SaveIcon } from './icons.tsx'
import thinkingRetrieverUrl from '../../assets/brand/illustrations/thinking-retriever.png'
import {
  browserCaptureEnvironment,
  captureQuestion,
  DEFAULT_ORIGINAL_LANGUAGE,
  languageLabel,
  type QuestionDraft,
} from './learningMemory/questionCapture.ts'
import { captureThought, type ThoughtDraft } from './learningMemory/thoughtCapture.ts'
import type { QuestionStore } from './persistence/localQuestionStore.ts'
import type { ThoughtStore } from './persistence/localThoughtStore.ts'

interface QuickCaptureProps {
  questionStore: QuestionStore
  thoughtStore: ThoughtStore
  /** False when stored questions could not be read; question capture is then disabled. */
  questionCaptureAvailable: boolean
  /** False when stored thoughts could not be read; thought capture is then disabled. */
  thoughtCaptureAvailable: boolean
  /** Called only after the question has been persisted. */
  onQuestionSaved: (questions: readonly Question[]) => void
  /** Called only after the thought has been persisted. */
  onThoughtSaved: (thoughts: readonly Thought[]) => void
}

const EMPTY_QUESTION_DRAFT: QuestionDraft = {
  questionText: '',
  originalLanguage: DEFAULT_ORIGINAL_LANGUAGE,
  whyNow: '',
}

const EMPTY_THOUGHT_DRAFT: ThoughtDraft = {
  text: '',
  originalLanguage: DEFAULT_ORIGINAL_LANGUAGE,
}

const VOICE_UNAVAILABLE = 'Voice capture is not available yet'

/**
 * Keeps a draft for one Quick capture card and saves it through a validated
 * workflow. The compact and expanded editors share the draft, so text moves
 * between them verbatim and is kept until it is saved. On a failure the
 * draft is kept and the error is shown in the expanded editor.
 *
 * When the expanded editor closes (Escape, Cancel or a save), focus returns
 * to the control that opened it, as for the saved-record dialogs in App.
 */
function useCaptureDraft<D>(empty: D, save: (draft: D) => { ok: true } | { ok: false; message: string }) {
  const [draft, setDraft] = useState<D>(empty)
  const [error, setError] = useState<string | null>(null)
  const [editorOpen, setEditorOpen] = useState(false)
  // Guards against a second submission arriving before React re-renders.
  // After a successful save it is released only once the cleared draft has
  // rendered, so a duplicate submit in the same tick cannot save it again.
  const submittingRef = useRef(false)
  useEffect(() => {
    submittingRef.current = false
  }, [draft])

  // The control that opened the expanded editor. While the modal dialog is
  // open the rest of the page is inert, so focus is restored once it closes.
  const openerRef = useRef<HTMLElement | null>(null)
  useEffect(() => {
    if (!editorOpen && openerRef.current !== null) {
      openerRef.current.focus()
      openerRef.current = null
    }
  }, [editorOpen])

  const open = (opener: HTMLElement) => {
    if (!editorOpen) {
      openerRef.current = opener
      setEditorOpen(true)
    }
  }

  const update = (field: keyof D, value: string) => {
    setDraft((current) => ({ ...current, [field]: value }))
  }

  /** `opener` is the compact save control; omitted when saving from the editor. */
  const submit = (opener?: HTMLElement) => {
    if (submittingRef.current) {
      return
    }
    submittingRef.current = true
    const result = save(draft)
    if (result.ok) {
      setDraft(empty)
      setError(null)
      setEditorOpen(false)
      return
    }
    // The draft is unchanged, so a retry is allowed straight away.
    submittingRef.current = false
    setError(result.message)
    if (opener !== undefined) {
      open(opener)
    }
  }

  const close = () => {
    setEditorOpen(false)
    setError(null)
  }

  return { draft, error, editorOpen, update, submit, open, close }
}

/** Quick capture column: New question and Quick thought. */
export function QuickCapture({
  questionStore,
  thoughtStore,
  questionCaptureAvailable,
  thoughtCaptureAvailable,
  onQuestionSaved,
  onThoughtSaved,
}: QuickCaptureProps) {
  const question = useCaptureDraft<QuestionDraft>(EMPTY_QUESTION_DRAFT, (draft) => {
    const result = captureQuestion(questionStore, draft, browserCaptureEnvironment)
    if (result.status === 'saved') {
      onQuestionSaved(result.questions)
      return { ok: true }
    }
    return { ok: false, message: result.message }
  })

  const thought = useCaptureDraft<ThoughtDraft>(EMPTY_THOUGHT_DRAFT, (draft) => {
    const result = captureThought(thoughtStore, draft, browserCaptureEnvironment)
    switch (result.status) {
      case 'saved':
        onThoughtSaved(result.thoughts)
        return { ok: true }
      case 'unchanged':
        // The shared result type includes it, but only editing reports it.
        throw new Error('captureThought never reports an unchanged draft')
      default:
        return { ok: false, message: result.message }
    }
  })

  const saveQuestionLabel = questionCaptureAvailable
    ? `Save question (original language: ${languageLabel(question.draft.originalLanguage)})`
    : 'Saving is unavailable until your saved questions can be read'
  const saveThoughtLabel = thoughtCaptureAvailable
    ? `Save thought (original language: ${languageLabel(thought.draft.originalLanguage)})`
    : 'Saving is unavailable until your saved thoughts can be read'

  return (
    <aside className="quick-capture" aria-labelledby="quick-capture-heading">
      {/* Heading and cards move as one: the workspace stays in place as a whole. */}
      <div className="quick-capture__workspace">
        <div className="quick-capture__intro">
          {/* Decorative: a retriever thinking of a stick. */}
          <div className="quick-capture__illustration" aria-hidden="true">
            <img src={thinkingRetrieverUrl} alt="" width={920} height={1024} decoding="async" />
          </div>
          <h2 id="quick-capture-heading" className="section-heading quick-capture__heading">
            Quick capture
          </h2>
        </div>

        <div className="quick-capture__cards">
          <section className="capture-card" aria-labelledby="new-question-title">
            <header className="capture-card__header">
              <QuestionCloudIcon />
              <h3 id="new-question-title" className="capture-card__title">
                New question
              </h3>
            </header>

            <CompactEditor
              label="Start writing your question"
              placeholder="Start writing your question..."
              value={question.draft.questionText}
              disabled={!questionCaptureAvailable}
              expandLabel="Continue in the expanded question editor"
              onChange={(value) => question.update('questionText', value)}
              onExpand={(opener) => questionCaptureAvailable && question.open(opener)}
              // Enter asks for more room: continue in the expanded editor.
              expandOnEnter
            />

            <ActionRow
              voiceLabel={`Voice question: ${VOICE_UNAVAILABLE.toLowerCase()}`}
              saveLabel={saveQuestionLabel}
              saveEnabled={questionCaptureAvailable}
              onSave={question.submit}
            />
          </section>

          <section className="capture-card" aria-labelledby="quick-thought-title">
            <header className="capture-card__header">
              <NotebookIcon />
              <h3 id="quick-thought-title" className="capture-card__title">
                Quick thought
              </h3>
            </header>

            <CompactEditor
              label="Write down your thoughts"
              placeholder="Write down your thoughts..."
              value={thought.draft.text}
              disabled={!thoughtCaptureAvailable}
              expandLabel="Continue in the expanded thought editor"
              onChange={(value) => thought.update('text', value)}
              onExpand={(opener) => thoughtCaptureAvailable && thought.open(opener)}
            />

            <ActionRow
              voiceLabel={`Voice thought: ${VOICE_UNAVAILABLE.toLowerCase()}`}
              saveLabel={saveThoughtLabel}
              saveEnabled={thoughtCaptureAvailable}
              onSave={thought.submit}
            />
          </section>
        </div>
      </div>

      {question.editorOpen && (
        <QuestionEditorDialog
          title="New question"
          saveLabel="Save question"
          draft={question.draft}
          error={question.error}
          onChange={question.update}
          onSave={() => question.submit()}
          onClose={question.close}
        />
      )}

      {thought.editorOpen && (
        <ThoughtEditorDialog
          title="New thought"
          saveLabel="Save thought"
          draft={thought.draft}
          error={thought.error}
          onChange={thought.update}
          onSave={() => thought.submit()}
          onClose={thought.close}
        />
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
  /** `opener` is the control that asked for the expanded editor. */
  onExpand: (opener: HTMLElement) => void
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
            onExpand(event.currentTarget)
          }
        }}
      />
      <button
        type="button"
        className="capture-card__expand"
        aria-label={expandLabel}
        title={expandLabel}
        disabled={disabled}
        onClick={(event) => onExpand(event.currentTarget)}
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
  /** `opener` is the save control; a failed save opens the expanded editor. */
  onSave: (opener: HTMLElement) => void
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
  onClick: (opener: HTMLElement) => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      className="capture-card__action"
      aria-label={label}
      aria-disabled={enabled ? undefined : 'true'}
      title={label}
      onClick={(event) => {
        if (enabled) {
          onClick(event.currentTarget)
        }
      }}
    >
      {children}
    </button>
  )
}

// Heading icons: exact owner-supplied geometry, decorative only. The curly
// cloud with a smaller question mark replaced the rectangular speech bubble.

function QuestionCloudIcon() {
  return (
    <svg className="capture-card__icon" viewBox="0 0 80 80" width="32" height="32" aria-hidden="true" focusable="false">
      <path
        d="M22 60 C8 61 3 48 13 38
       C4 25 17 12 30 18
       C34 3 55 5 59 19
       C76 16 81 35 69 43
       C78 57 62 68 49 61
       C40 68 34 66 29 62
       L16 72 Z"
        fill="none"
        stroke="#215F55"
        strokeWidth="3.5"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <g transform="translate(40 37) scale(.65) translate(-40 -37)">
        <path
          d="M29 30 C29 18 51 18 51 31
         C51 40 40 39 40 47"
          fill="none"
          stroke="#215F55"
          strokeWidth="4.5"
          strokeLinecap="round"
        />
        <circle cx="40" cy="54" r="2.5" fill="#215F55" />
      </g>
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
