import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import {
  getDisplayText,
  getOriginalVersion,
  type Question,
} from './domain/learning-memory/question.ts'
import {
  getOriginalThoughtVersion,
  getThoughtDisplayText,
  type Thought,
} from './domain/learning-memory/thought.ts'
import { EditIcon, MoreIcon, TrashIcon } from './icons.tsx'
import type { CollectionState } from './learningMemory/questionCapture.ts'
import type { RecordKind } from './learningMemory/recordDeletion.ts'
import {
  tabForKey,
  type SavedRecordsLayout,
  type SavedRecordsTab,
} from './learningMemory/savedRecordsView.ts'
import type { ThoughtCollectionState } from './learningMemory/thoughtCapture.ts'

const SAVED_ON = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })

const NOUN: Record<RecordKind, string> = { question: 'question', thought: 'thought' }

/** Stable DOM id of a card's actions button, used to return focus to it. */
export function recordMenuButtonId(kind: RecordKind, recordId: string): string {
  return `${kind}-actions-${recordId}`
}

/** DOM id of the element that starts a category: its tab in tab mode, otherwise its heading. */
export function recordListStartId(kind: RecordKind, layout: SavedRecordsLayout): string {
  const tab: SavedRecordsTab = kind === 'question' ? 'questions' : 'thoughts'
  return layout === 'tabs' ? `saved-tab-${tab}` : `saved-${tab}-heading`
}

export interface RecordActions {
  onEdit: (kind: RecordKind, recordId: string) => void
  onDelete: (kind: RecordKind, recordId: string) => void
}

interface SavedRecordsProps extends RecordActions {
  layout: SavedRecordsLayout
  selectedTab: SavedRecordsTab
  onSelectTab: (tab: SavedRecordsTab) => void
  questions: CollectionState
  thoughts: ThoughtCollectionState
}

/**
 * "Saved questions" and "Saved thoughts": two stacked sections, or one tab
 * list that shows the selected category. The layout is decided by the caller
 * (see savedRecordsView.ts).
 */
export function SavedRecords({ layout, selectedTab, onSelectTab, questions, thoughts, ...actions }: SavedRecordsProps) {
  const questionList = <QuestionList state={questions} actions={actions} />
  const thoughtList = <ThoughtList state={thoughts} actions={actions} />

  if (layout === 'stacked') {
    return (
      <>
        <section className="saved" aria-labelledby="saved-questions-heading">
          <h2 id="saved-questions-heading" tabIndex={-1} className="section-heading saved__heading">
            Saved questions
          </h2>
          {questionList}
        </section>
        <section className="saved" aria-labelledby="saved-thoughts-heading">
          <h2 id="saved-thoughts-heading" tabIndex={-1} className="section-heading saved__heading">
            Saved thoughts
          </h2>
          {thoughtList}
        </section>
      </>
    )
  }

  const tabs: { id: SavedRecordsTab; label: string; count: number }[] = [
    { id: 'questions', label: 'Saved questions', count: countOf(questions) },
    { id: 'thoughts', label: 'Saved thoughts', count: countOf(thoughts) },
  ]

  const onTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const next = tabForKey(event.key, selectedTab)
    if (next !== null) {
      event.preventDefault()
      onSelectTab(next)
      document.getElementById(`saved-tab-${next}`)?.focus()
    }
  }

  return (
    <section className="saved" aria-labelledby="saved-records-heading">
      <h2 id="saved-records-heading" className="visually-hidden">
        Saved records
      </h2>
      <div className="saved-tabs" role="tablist" aria-labelledby="saved-records-heading">
        {tabs.map((tab) => {
          const selected = tab.id === selectedTab
          return (
            <button
              key={tab.id}
              id={`saved-tab-${tab.id}`}
              type="button"
              role="tab"
              className="saved-tabs__tab"
              aria-selected={selected}
              aria-controls={`saved-panel-${tab.id}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => onSelectTab(tab.id)}
              onKeyDown={onTabKeyDown}
            >
              {tab.label}
              <span className="saved-tabs__count">{tab.count}</span>
            </button>
          )
        })}
      </div>
      <div
        id={`saved-panel-${selectedTab}`}
        className="saved-tabs__panel"
        role="tabpanel"
        aria-labelledby={`saved-tab-${selectedTab}`}
      >
        {selectedTab === 'questions' ? questionList : thoughtList}
      </div>
    </section>
  )
}

function countOf(state: CollectionState | ThoughtCollectionState): number {
  if (state.status !== 'ready') {
    return 0
  }
  return 'questions' in state ? state.questions.length : state.thoughts.length
}

function QuestionList({ state, actions }: { state: CollectionState; actions: RecordActions }) {
  if (state.status === 'unavailable') {
    return (
      <p className="saved__error" role="alert">
        {state.message}
      </p>
    )
  }
  if (state.questions.length === 0) {
    return <p className="saved__empty">You have no saved questions yet. Use New question to write your first one.</p>
  }
  return (
    <ul className="question-list">
      {[...state.questions].reverse().map((question) => (
        <QuestionCard key={question.id} question={question} actions={actions} />
      ))}
    </ul>
  )
}

function ThoughtList({ state, actions }: { state: ThoughtCollectionState; actions: RecordActions }) {
  if (state.status === 'unavailable') {
    return (
      <p className="saved__error" role="alert">
        {state.message}
      </p>
    )
  }
  if (state.thoughts.length === 0) {
    return <p className="saved__empty">You have no saved thoughts yet. Use Quick thought to write your first one.</p>
  }
  return (
    <ul className="question-list">
      {[...state.thoughts].reverse().map((thought) => (
        <ThoughtCard key={thought.id} thought={thought} actions={actions} />
      ))}
    </ul>
  )
}

/**
 * A question created by the user. The language of each version is kept in
 * the record for future translation and retrieval, but is not shown.
 */
function QuestionCard({ question, actions }: { question: Question; actions: RecordActions }) {
  const latestReason = question.contexts[question.contexts.length - 1]
  return (
    <RecordCard
      kind="question"
      recordId={question.id}
      text={getDisplayText(question)}
      savedAt={getOriginalVersion(question).createdAt}
      actions={actions}
    >
      {latestReason !== undefined && (
        <p className="question-card__context">
          <span className="question-card__context-label">Why now: </span>
          {latestReason.reason}
        </p>
      )}
    </RecordCard>
  )
}

function ThoughtCard({ thought, actions }: { thought: Thought; actions: RecordActions }) {
  return (
    <RecordCard
      kind="thought"
      recordId={thought.id}
      text={getThoughtDisplayText(thought)}
      savedAt={getOriginalThoughtVersion(thought).createdAt}
      actions={actions}
    />
  )
}

interface RecordCardProps {
  kind: RecordKind
  recordId: string
  text: string
  /** When the original wording was saved; edits do not change it. */
  savedAt: string
  actions: RecordActions
  children?: ReactNode
}

function RecordCard({ kind, recordId, text, savedAt, actions, children }: RecordCardProps) {
  const textId = useId()
  return (
    <li className="question-card question-card--own">
      <p id={textId} className="question-card__text question-card__text--verbatim">
        {text}
      </p>
      <RecordActionsMenu
        kind={kind}
        buttonId={recordMenuButtonId(kind, recordId)}
        describedBy={textId}
        onEdit={() => actions.onEdit(kind, recordId)}
        onDelete={() => actions.onDelete(kind, recordId)}
      />
      {children}
      <div className="question-card__meta">
        <span className="question-card__date">Saved on {SAVED_ON.format(new Date(savedAt))}</span>
      </div>
    </li>
  )
}

interface RecordActionsMenuProps {
  kind: RecordKind
  buttonId: string
  /** The record text, so screen readers announce which record the menu is for. */
  describedBy: string
  onEdit: () => void
  onDelete: () => void
}

/**
 * Menu button pattern: the button opens a menu and focus moves to its first
 * item. Arrow keys, Home and End move between items; Escape closes the menu
 * and returns focus to the button; Tab, a click outside or moving focus
 * elsewhere closes it.
 */
function RecordActionsMenu({ kind, buttonId, describedBy, onEdit, onDelete }: RecordActionsMenuProps) {
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLUListElement>(null)
  const menuId = useId()
  const noun = NOUN[kind]
  const label = `${noun === 'question' ? 'Question' : 'Thought'} actions`

  const menuItems = () => [...(menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])]

  useEffect(() => {
    if (!open) {
      return
    }
    menuItems()[0]?.focus()
    const closeOnOutsidePointer = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('pointerdown', closeOnOutsidePointer)
    return () => document.removeEventListener('pointerdown', closeOnOutsidePointer)
  }, [open])

  const closeAndFocusButton = () => {
    setOpen(false)
    buttonRef.current?.focus()
  }

  const onButtonKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      setOpen(true)
    }
  }

  const onMenuKeyDown = (event: KeyboardEvent<HTMLUListElement>) => {
    const items = menuItems()
    const index = items.indexOf(document.activeElement as HTMLElement)
    switch (event.key) {
      case 'Escape':
        event.preventDefault()
        closeAndFocusButton()
        break
      case 'Tab':
        setOpen(false)
        break
      case 'ArrowDown':
        event.preventDefault()
        items[(index + 1) % items.length]?.focus()
        break
      case 'ArrowUp':
        event.preventDefault()
        items[(index - 1 + items.length) % items.length]?.focus()
        break
      case 'Home':
        event.preventDefault()
        items[0]?.focus()
        break
      case 'End':
        event.preventDefault()
        items[items.length - 1]?.focus()
        break
    }
  }

  // Focus returns to the button before a dialog opens, so it is restored
  // there when the dialog is cancelled.
  const choose = (action: () => void) => () => {
    closeAndFocusButton()
    action()
  }

  return (
    <div
      ref={containerRef}
      className="question-card__actions"
      onBlur={(event) => {
        if (open && !containerRef.current?.contains(event.relatedTarget as Node | null)) {
          setOpen(false)
        }
      }}
    >
      <button
        ref={buttonRef}
        id={buttonId}
        type="button"
        className="question-card__menu-button"
        aria-label={label}
        aria-describedby={describedBy}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        title={label}
        onClick={() => setOpen((current) => !current)}
        onKeyDown={onButtonKeyDown}
      >
        <MoreIcon />
      </button>
      {open && (
        <ul
          ref={menuRef}
          id={menuId}
          className="question-card__menu"
          role="menu"
          aria-labelledby={buttonId}
          onKeyDown={onMenuKeyDown}
        >
          <li role="none">
            <button type="button" role="menuitem" className="question-card__menu-item" onClick={choose(onEdit)}>
              <EditIcon />
              Edit {noun}
            </button>
          </li>
          <li role="none">
            <button type="button" role="menuitem" className="question-card__menu-item" onClick={choose(onDelete)}>
              <TrashIcon />
              Delete {noun}
            </button>
          </li>
        </ul>
      )}
    </div>
  )
}

interface DeleteRecordDialogProps {
  kind: RecordKind
  error: string | null
  onConfirm: () => void
  onCancel: () => void
}

/** Permanent deletion needs explicit confirmation. Cancel has the initial focus. */
export function DeleteRecordDialog({ kind, error, onConfirm, onCancel }: DeleteRecordDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const cancelRef = useRef<HTMLButtonElement>(null)
  const ids = useId()
  const noun = NOUN[kind]

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog !== null && !dialog.open) {
      dialog.showModal()
      cancelRef.current?.focus()
    }
    return () => dialog?.close()
  }, [])

  return (
    <dialog
      ref={dialogRef}
      className="question-dialog question-dialog--confirm"
      role="alertdialog"
      aria-labelledby={`${ids}-title`}
      aria-describedby={`${ids}-description`}
      onCancel={(event) => {
        event.preventDefault()
        onCancel()
      }}
    >
      <div className="question-form">
        <h2 id={`${ids}-title`} className="question-form__title">
          Delete {noun}?
        </h2>
        <p id={`${ids}-description`} className="question-form__message">
          This {noun} and its history will be permanently deleted.
        </p>

        {error !== null && (
          <p className="question-form__error" role="alert">
            {error}
          </p>
        )}

        <div className="question-form__actions">
          <button ref={cancelRef} type="button" className="button-secondary" onClick={onCancel}>
            Cancel
          </button>
          <button type="button" className="button-danger" onClick={onConfirm}>
            Delete
          </button>
        </div>
      </div>
    </dialog>
  )
}
