import { useEffect, useId, useRef, type FormEvent, type ReactNode, type RefObject } from 'react'
import { MicrophoneIcon } from './icons.tsx'
import { ORIGINAL_LANGUAGES, type QuestionDraft } from './learningMemory/questionCapture.ts'
import type { ThoughtDraft } from './learningMemory/thoughtCapture.ts'

// Expanded editors for questions and thoughts. The same dialogs are used to
// write a new record from Quick capture and to edit a saved one; only the
// title, the save label and the draft they are given differ.

const VOICE_UNAVAILABLE = 'voice capture is not available yet'

/**
 * A text field with its own microphone control in the lower-right corner,
 * inside the field's boundary. Voice capture is not implemented: the control
 * is always unavailable (aria-disabled, so it keeps focus and its tooltip)
 * and never requests microphone access. When it is implemented, each control
 * will dictate into its own field only.
 */
function VoiceField({ fieldName, children }: { fieldName: string; children: ReactNode }) {
  const label = `Voice input for ${fieldName}: ${VOICE_UNAVAILABLE}`
  return (
    <div className="question-form__field">
      {children}
      <button type="button" className="question-form__voice" aria-label={label} aria-disabled="true" title={label}>
        <MicrophoneIcon />
      </button>
    </div>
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

function LanguageSelect({ id, value, onChange }: { id: string; value: string; onChange: (value: string) => void }) {
  return (
    <>
      <label className="question-form__label" htmlFor={id}>
        Original language
      </label>
      <select id={id} className="question-form__input" value={value} onChange={(event) => onChange(event.target.value)}>
        {ORIGINAL_LANGUAGES.map((language) => (
          <option key={language.tag} value={language.tag}>
            {language.label}
          </option>
        ))}
      </select>
    </>
  )
}

interface EditorShellProps {
  title: string
  saveLabel: string
  error: string | null
  onSave: () => void
  onClose: () => void
  fieldRef: RefObject<HTMLTextAreaElement | null>
  children: (ids: string) => ReactNode
}

/** Modal form shared by both editors. Cancel and Escape close without saving. */
function EditorShell({ title, saveLabel, error, onSave, onClose, fieldRef, children }: EditorShellProps) {
  const dialogRef = useModalDialog(fieldRef)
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
          {title}
        </h2>

        {children(ids)}

        {error !== null && (
          <p className="question-form__error" role="alert">
            {error}
          </p>
        )}

        <div className="question-form__actions">
          <button type="button" className="button-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="button-primary">
            {saveLabel}
          </button>
        </div>
      </form>
    </dialog>
  )
}

interface QuestionEditorDialogProps {
  title: string
  saveLabel: string
  draft: QuestionDraft
  error: string | null
  onChange: (field: keyof QuestionDraft, value: string) => void
  onSave: () => void
  onClose: () => void
}

export function QuestionEditorDialog({ title, saveLabel, draft, error, onChange, onSave, onClose }: QuestionEditorDialogProps) {
  const questionRef = useRef<HTMLTextAreaElement>(null)
  return (
    <EditorShell title={title} saveLabel={saveLabel} error={error} onSave={onSave} onClose={onClose} fieldRef={questionRef}>
      {(ids) => (
        <>
          <label className="question-form__label" htmlFor={`${ids}-question`}>
            Question <span className="question-form__required">(required)</span>
          </label>
          <VoiceField fieldName="the question">
            <textarea
              id={`${ids}-question`}
              className="question-form__input question-form__input--question question-form__input--voice"
              rows={4}
              required
              ref={questionRef}
              aria-invalid={error !== null && draft.questionText.trim() === ''}
              value={draft.questionText}
              onChange={(event) => onChange('questionText', event.target.value)}
            />
          </VoiceField>

          <LanguageSelect
            id={`${ids}-language`}
            value={draft.originalLanguage}
            onChange={(value) => onChange('originalLanguage', value)}
          />

          <label className="question-form__label" htmlFor={`${ids}-why`}>
            Why now? <span className="question-form__optional">(optional)</span>
          </label>
          <VoiceField fieldName="Why now?">
            <textarea
              id={`${ids}-why`}
              className="question-form__input question-form__input--voice"
              rows={3}
              value={draft.whyNow}
              onChange={(event) => onChange('whyNow', event.target.value)}
            />
          </VoiceField>
        </>
      )}
    </EditorShell>
  )
}

interface ThoughtEditorDialogProps {
  title: string
  saveLabel: string
  draft: ThoughtDraft
  error: string | null
  onChange: (field: keyof ThoughtDraft, value: string) => void
  onSave: () => void
  onClose: () => void
}

export function ThoughtEditorDialog({ title, saveLabel, draft, error, onChange, onSave, onClose }: ThoughtEditorDialogProps) {
  const thoughtRef = useRef<HTMLTextAreaElement>(null)
  return (
    <EditorShell title={title} saveLabel={saveLabel} error={error} onSave={onSave} onClose={onClose} fieldRef={thoughtRef}>
      {(ids) => (
        <>
          <label className="question-form__label" htmlFor={`${ids}-thought`}>
            Thought <span className="question-form__required">(required)</span>
          </label>
          <VoiceField fieldName="the thought">
            <textarea
              id={`${ids}-thought`}
              className="question-form__input question-form__input--question question-form__input--voice"
              rows={8}
              required
              ref={thoughtRef}
              aria-invalid={error !== null && draft.text.trim() === ''}
              value={draft.text}
              onChange={(event) => onChange('text', event.target.value)}
            />
          </VoiceField>

          <LanguageSelect
            id={`${ids}-language`}
            value={draft.originalLanguage}
            onChange={(value) => onChange('originalLanguage', value)}
          />
        </>
      )}
    </EditorShell>
  )
}
