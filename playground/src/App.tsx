import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import mascotUrl from '../../assets/brand/mascot/FREDL_mascot_v1.png'
import { QuestionEditorDialog, ThoughtEditorDialog } from './editors.tsx'
import { PawPrint } from './icons.tsx'
import { LibraryWorkspace } from './library/LibraryWorkspace.tsx'
import {
  browserCaptureEnvironment,
  loadCollection,
  type CollectionState,
  type QuestionDraft,
} from './learningMemory/questionCapture.ts'
import { editQuestion, questionToDraft } from './learningMemory/questionEditing.ts'
import {
  cancelDeletion,
  confirmDeletion,
  IDLE_DELETION,
  requestDeletion,
  type DeletionState,
  type RecordKind,
} from './learningMemory/recordDeletion.ts'
import {
  loadRememberedLayout,
  rememberTabsLayout,
  resolveLayout,
  type SavedRecordsLayout,
  type SavedRecordsTab,
} from './learningMemory/savedRecordsView.ts'
import {
  editThought,
  loadThoughtCollection,
  thoughtToDraft,
  type ThoughtCollectionState,
  type ThoughtDraft,
} from './learningMemory/thoughtCapture.ts'
import {
  DEFAULT_SECTION,
  isImplementedSection,
  NAVIGATION,
  type NavigationItem,
} from './navigation.ts'
import type { KeyValueStorage, QuestionStore } from './persistence/localQuestionStore.ts'
import type { ThoughtStore } from './persistence/localThoughtStore.ts'
import { loadSidebarCollapsed, rememberSidebarCollapsed } from './navigationPreference.ts'
import { QuickCapture } from './QuickCapture.tsx'
import { DeleteRecordDialog, recordListStartId, recordMenuButtonId, SavedRecords } from './SavedRecords.tsx'
import { SidebarToggle } from './SidebarToggle.tsx'
import { THOUGHT_OF_THE_DAY } from './syntheticData.ts'

const ReadingWorkspace = lazy(() => import('./reading/ReadingWorkspace.tsx'))

interface AppProps {
  questionStore: QuestionStore
  thoughtStore: ThoughtStore
  /** Storage for display preferences (the saved-records layout). */
  preferenceStorage: () => KeyValueStorage
}

/** An edit in progress in the expanded editor. Its draft is separate from Quick capture drafts. */
type EditState =
  | { readonly kind: 'question'; readonly recordId: string; readonly draft: QuestionDraft; readonly error: string | null }
  | { readonly kind: 'thought'; readonly recordId: string; readonly draft: ThoughtDraft; readonly error: string | null }

export function App({ questionStore, thoughtStore, preferenceStorage }: AppProps) {
  const [activeSection, setActiveSection] = useState<NavigationItem>(DEFAULT_SECTION)
  const [hasVisitedReading, setHasVisitedReading] = useState(false)
  // One sidebar preference for every section, remembered across reloads.
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => loadSidebarCollapsed(preferenceStorage))
  const toggleSidebar = () => {
    const next = !sidebarCollapsed
    setSidebarCollapsed(next)
    rememberSidebarCollapsed(preferenceStorage, next)
  }
  // Loaded once at start-up. Loading never writes to storage.
  const [questions, setQuestions] = useState<CollectionState>(() => loadCollection(questionStore))
  const [thoughts, setThoughts] = useState<ThoughtCollectionState>(() => loadThoughtCollection(thoughtStore))
  const [deletion, setDeletion] = useState<DeletionState>(IDLE_DELETION)
  const [editing, setEditing] = useState<EditState | null>(null)

  // Saved-records layout: tab mode is entered at the first category with more
  // than five records and then remembered, also after deletions and reloads.
  const [rememberedLayout, setRememberedLayout] = useState<SavedRecordsLayout>(() =>
    loadRememberedLayout(preferenceStorage),
  )
  const [selectedTab, setSelectedTab] = useState<SavedRecordsTab>('questions')
  const layout = resolveLayout(
    rememberedLayout,
    questions.status === 'ready' ? questions.questions.length : 0,
    thoughts.status === 'ready' ? thoughts.thoughts.length : 0,
  )
  useEffect(() => {
    if (layout === 'tabs' && rememberedLayout !== 'tabs') {
      // If storage is unavailable, tab mode still applies for this page.
      rememberTabsLayout(preferenceStorage)
      setRememberedLayout('tabs')
    }
  }, [layout, rememberedLayout, preferenceStorage])

  // Where focus goes once a modal dialog has closed. While a modal dialog is
  // open the rest of the page is inert and cannot take focus.
  const focusAfterDialogRef = useRef<(() => void) | null>(null)
  const dialogOpen = deletion.status === 'confirming' || editing !== null
  useEffect(() => {
    if (!dialogOpen && focusAfterDialogRef.current !== null) {
      focusAfterDialogRef.current()
      focusAfterDialogRef.current = null
    }
  }, [dialogOpen])

  const focusAfterDialog = (elementId: string) => {
    focusAfterDialogRef.current = () => document.getElementById(elementId)?.focus()
  }

  // Deletion

  const cancelRecordDeletion = () => {
    if (deletion.status === 'confirming') {
      focusAfterDialog(recordMenuButtonId(deletion.kind, deletion.recordId))
    }
    setDeletion(cancelDeletion())
  }

  /** The list changes only after the deletion has been persisted. */
  const confirmRecordDeletion = () => {
    if (deletion.status !== 'confirming') {
      return
    }
    const outcome = confirmDeletion(deletion, { questions: questionStore, thoughts: thoughtStore })
    setDeletion(outcome.state)
    if (outcome.questions !== undefined) {
      setQuestions({ status: 'ready', questions: outcome.questions })
    }
    if (outcome.thoughts !== undefined) {
      setThoughts({ status: 'ready', thoughts: outcome.thoughts })
    }
    if (outcome.state.status === 'idle') {
      // The card and its menu button are gone; continue from the list start.
      focusAfterDialog(recordListStartId(deletion.kind, layout))
    }
  }

  // Editing

  const startEditing = (kind: RecordKind, recordId: string) => {
    if (kind === 'question' && questions.status === 'ready') {
      const question = questions.questions.find((record) => record.id === recordId)
      if (question !== undefined) {
        setEditing({ kind, recordId, draft: questionToDraft(question), error: null })
      }
    }
    if (kind === 'thought' && thoughts.status === 'ready') {
      const thought = thoughts.thoughts.find((record) => record.id === recordId)
      if (thought !== undefined) {
        setEditing({ kind, recordId, draft: thoughtToDraft(thought), error: null })
      }
    }
  }

  /** Cancelling never reads or writes storage. */
  const closeEditor = () => {
    if (editing !== null) {
      focusAfterDialog(recordMenuButtonId(editing.kind, editing.recordId))
    }
    setEditing(null)
  }

  /** Saves through the validated editing workflow; on failure the draft is kept. */
  const saveEdit = () => {
    if (editing === null) {
      return
    }
    if (editing.kind === 'question') {
      const result = editQuestion(questionStore, editing.recordId, editing.draft, browserCaptureEnvironment)
      if (result.status === 'saved') {
        setQuestions({ status: 'ready', questions: result.questions })
      }
      if (result.status === 'saved' || result.status === 'unchanged') {
        closeEditor()
        return
      }
      if (result.status === 'not-found') {
        setQuestions({ status: 'ready', questions: result.questions })
      }
      setEditing({ ...editing, error: result.message })
      return
    }
    const result = editThought(thoughtStore, editing.recordId, editing.draft, browserCaptureEnvironment)
    if (result.status === 'saved') {
      setThoughts({ status: 'ready', thoughts: result.thoughts })
    }
    if (result.status === 'saved' || result.status === 'unchanged') {
      closeEditor()
      return
    }
    if (result.status === 'not-found') {
      setThoughts({ status: 'ready', thoughts: result.thoughts })
    }
    setEditing({ ...editing, error: result.message })
  }

  const isReading = activeSection === 'Reading'
  const isLibrary = activeSection === 'My library'
  const hideSidebar = sidebarCollapsed

  return (
    <div className={`app${hideSidebar ? ' app--sidebar-collapsed' : ''}`}>
      {!hideSidebar && (
        <nav id="app-sidebar" className="sidebar" aria-label="Main navigation">
        <div className="lockup">
          <img
            className="lockup__mascot"
            src={mascotUrl}
            alt="FREDL golden retriever mascot"
            width={785}
            height={750}
          />
          <p className="lockup__wordmark">FREDL</p>
        </div>

        <ul className="nav">
          {NAVIGATION.map((item) => {
            const active = item === activeSection
            return (
              <li key={item}>
                <a
                  href="#"
                  className={`nav__item${active ? ' nav__item--active' : ''}`}
                  aria-current={active ? 'page' : undefined}
                  onClick={(event) => {
                    event.preventDefault()
                    if (isImplementedSection(item)) {
                      if (item === 'Reading') {
                        setHasVisitedReading(true)
                      }
                      setActiveSection(item)
                    }
                  }}
                >
                  <span className="nav__indicator" aria-hidden="true">
                    {active ? (
                      <PawPrint className="nav__paw nav__paw--active" />
                    ) : (
                      <>
                        <PawPrint className="nav__paw nav__paw--step nav__paw--step-1" />
                        <PawPrint className="nav__paw nav__paw--step nav__paw--step-2" />
                      </>
                    )}
                  </span>
                  <span className="nav__label">{item}</span>
                </a>
              </li>
            )
          })}
        </ul>
        </nav>
      )}

      <main className={isReading ? 'main main--reading' : isLibrary ? 'main main--library' : 'main'}>
        {hasVisitedReading && (
          <div className="reading-host" hidden={!isReading}>
            <Suspense fallback={<p className="reading-loading">Loading Reading workspace…</p>}>
              <ReadingWorkspace
                active={isReading}
                sidebarCollapsed={sidebarCollapsed}
                sidebarId="app-sidebar"
                onToggleSidebar={toggleSidebar}
              />
            </Suspense>
          </div>
        )}
        {isLibrary && (
          <LibraryWorkspace sidebarCollapsed={sidebarCollapsed} sidebarId="app-sidebar" onToggleSidebar={toggleSidebar} />
        )}
        {!isReading && !isLibrary && (
          <>
            <header className="page-header">
              <SidebarToggle
                className="sidebar-toggle"
                collapsed={sidebarCollapsed}
                sidebarId="app-sidebar"
                onToggle={toggleSidebar}
              />
              <h1 className="page-heading">My questions</h1>
            </header>

            <div className="main__content">
              <section className="totd" aria-labelledby="totd-heading">
                <div className="totd__header">
                  <h2 id="totd-heading" className="totd__heading">
                    Thought of the Day
                  </h2>
                  {/* Thought of the Day is not implemented: the card shows a labelled example. */}
                  <span className="totd__badge">Example</span>
                </div>
                <div className="totd__body">
                  <span className="totd__quote" aria-hidden="true">
                    “
                  </span>
                  <blockquote className="totd__text">{THOUGHT_OF_THE_DAY.text}</blockquote>
                </div>
                <p className="totd__meta">
                  {THOUGHT_OF_THE_DAY.source} · {THOUGHT_OF_THE_DAY.savedOn}
                </p>
                <a href="#" className="totd__link" onClick={(event) => event.preventDefault()}>
                  Return to this thought
                </a>
              </section>

              <SavedRecords
                layout={layout}
                selectedTab={selectedTab}
                onSelectTab={setSelectedTab}
                questions={questions}
                thoughts={thoughts}
                onEdit={startEditing}
                onDelete={(kind, recordId) => setDeletion(requestDeletion(kind, recordId))}
              />
            </div>

            {deletion.status === 'confirming' && (
              <DeleteRecordDialog
                kind={deletion.kind}
                error={deletion.error}
                onConfirm={confirmRecordDeletion}
                onCancel={cancelRecordDeletion}
              />
            )}

            {editing?.kind === 'question' && (
              <QuestionEditorDialog
                title="Edit question"
                saveLabel="Save changes"
                draft={editing.draft}
                error={editing.error}
                onChange={(field, value) =>
                  setEditing((current) =>
                    current?.kind === 'question' ? { ...current, draft: { ...current.draft, [field]: value } } : current,
                  )
                }
                onSave={saveEdit}
                onClose={closeEditor}
              />
            )}

            {editing?.kind === 'thought' && (
              <ThoughtEditorDialog
                title="Edit thought"
                saveLabel="Save changes"
                draft={editing.draft}
                error={editing.error}
                onChange={(field, value) =>
                  setEditing((current) =>
                    current?.kind === 'thought' ? { ...current, draft: { ...current.draft, [field]: value } } : current,
                  )
                }
                onSave={saveEdit}
                onClose={closeEditor}
              />
            )}

            <QuickCapture
              questionStore={questionStore}
              thoughtStore={thoughtStore}
              questionCaptureAvailable={questions.status === 'ready'}
              thoughtCaptureAvailable={thoughts.status === 'ready'}
              onQuestionSaved={(saved) => {
                setQuestions({ status: 'ready', questions: saved })
                // Show the category that now holds the new record.
                setSelectedTab('questions')
              }}
              onThoughtSaved={(saved) => {
                setThoughts({ status: 'ready', thoughts: saved })
                setSelectedTab('thoughts')
              }}
            />
          </>
        )}
      </main>
    </div>
  )
}
