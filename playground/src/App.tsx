import { useState, type CSSProperties } from 'react'
import mascotUrl from '../../assets/brand/mascot/FREDL_mascot_v1.png'
import { DesignPanel } from './DesignPanel.tsx'
import {
  getCurrentVersion,
  getDisplayText,
  getOriginalVersion,
  type Question,
} from './domain/learning-memory/question.ts'
import {
  languageLabel,
  loadCollection,
  type CollectionState,
} from './learningMemory/questionCapture.ts'
import type { QuestionStore } from './persistence/localQuestionStore.ts'
import { QuickCapture } from './QuickCapture.tsx'
import {
  DEFAULT_SETTINGS,
  settingsToCssVariables,
  type DesignSettings,
} from './designSettings.ts'
import {
  ACTIVE_SECTION,
  NAVIGATION,
  SAVED_QUESTIONS,
  THOUGHT_OF_THE_DAY,
} from './syntheticData.ts'

// The temporary design controls are hidden by default (FE-CORE.5b). They can
// still be opened for design work by adding "?design-controls" to the URL.
const SHOW_DESIGN_CONTROLS = new URLSearchParams(globalThis.location?.search ?? '').has('design-controls')

interface AppProps {
  questionStore: QuestionStore
}

export function App({ questionStore }: AppProps) {
  const [settings, setSettings] = useState<DesignSettings>(DEFAULT_SETTINGS)
  // Loaded once at start-up. Loading never writes to storage.
  const [collection, setCollection] = useState<CollectionState>(() => loadCollection(questionStore))

  const updateSetting = (key: keyof DesignSettings, value: number) => {
    setSettings((current) => ({ ...current, [key]: value }))
  }

  return (
    <div className="app" style={settingsToCssVariables(settings) as CSSProperties}>
      <nav className="sidebar" aria-label="Main navigation">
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
            const active = item === ACTIVE_SECTION
            return (
              <li key={item}>
                <a
                  href="#"
                  className={`nav__item${active ? ' nav__item--active' : ''}`}
                  aria-current={active ? 'page' : undefined}
                  onClick={(event) => event.preventDefault()}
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

      <main className="main">
        <header className="page-header">
          <p className="eyebrow">Your learning space</p>
          <h1 className="page-heading">My questions</h1>
          <p className="page-intro">A place for thoughts worth returning to.</p>
        </header>

        <div className="main__content">
          <section className="totd" aria-labelledby="totd-heading">
            <h2 id="totd-heading" className="totd__heading">
              Thought of the Day
            </h2>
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

          <section className="saved" aria-labelledby="saved-heading">
            <h2 id="saved-heading" className="section-heading saved__heading">
              Saved questions
            </h2>

            {collection.status === 'unavailable' ? (
              <p className="saved__error" role="alert">
                {collection.message}
              </p>
            ) : collection.questions.length === 0 ? (
              <p className="saved__empty">
                You have no saved questions yet. Use New question to write your first one.
              </p>
            ) : (
              <ul className="question-list">
                {[...collection.questions].reverse().map((question) => (
                  <SavedQuestionCard key={question.id} question={question} />
                ))}
              </ul>
            )}
          </section>

          <section className="examples" aria-labelledby="examples-heading">
            <h2 id="examples-heading" className="examples__heading">
              Synthetic examples
            </h2>
            <p className="examples__note">
              Illustrative only. These are not your questions and are never saved.
            </p>
            <ul className="question-list">
              {SAVED_QUESTIONS.map((question) => (
                <li key={question.id} className="question-card question-card--synthetic">
                  <span className="question-card__badge">Synthetic example</span>
                  <p className="question-card__text">{question.text}</p>
                  <div className="question-card__meta">
                    <span className="question-card__source">{question.source}</span>
                    <span className="question-card__date">{question.returnDate}</span>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <QuickCapture
          store={questionStore}
          captureAvailable={collection.status === 'ready'}
          onSaved={(questions) => setCollection({ status: 'ready', questions })}
        />
      </main>

      {SHOW_DESIGN_CONTROLS && (
        <DesignPanel
          settings={settings}
          onChange={updateSetting}
          onReset={() => setSettings(DEFAULT_SETTINGS)}
        />
      )}
    </div>
  )
}

const SAVED_ON = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })

function SavedQuestionCard({ question }: { question: Question }) {
  const original = getOriginalVersion(question)
  const latestReason = question.contexts[question.contexts.length - 1]
  return (
    <li className="question-card">
      <p className="question-card__text question-card__text--verbatim">{getDisplayText(question)}</p>
      {latestReason !== undefined && (
        <p className="question-card__context">
          <span className="question-card__context-label">Why now: </span>
          {latestReason.reason}
        </p>
      )}
      <div className="question-card__meta">
        <span className="question-card__source">{languageLabel(getCurrentVersion(question).text.originalLanguage)}</span>
        <span className="question-card__date">Saved on {SAVED_ON.format(new Date(original.createdAt))}</span>
      </div>
    </li>
  )
}

/** Owner-supplied paw-print geometry (FE-CORE.5); decorative only. */
function PawPrint({ className }: { className: string }) {
  return (
    <svg className={className} viewBox="0 0 40 40" fill="#215F55" aria-hidden="true" focusable="false">
      <ellipse cx="7.5" cy="15" rx="4" ry="5.6" transform="rotate(-24 7.5 15)" />
      <ellipse cx="15.3" cy="8.5" rx="4.3" ry="6" />
      <ellipse cx="25" cy="8.5" rx="4.3" ry="6" />
      <ellipse cx="33" cy="15" rx="4" ry="5.6" transform="rotate(24 33 15)" />
      <path d="M20 17 C14 17 13 23 8 27 C1 36 13 39 20 34 C27 39 39 36 32 27 C27 23 26 17 20 17Z" />
    </svg>
  )
}
