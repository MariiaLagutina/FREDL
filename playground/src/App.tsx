import { useState, type CSSProperties } from 'react'
import mascotUrl from '../../assets/brand/mascot/FREDL_mascot_v1.png'
import { DesignPanel } from './DesignPanel.tsx'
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

export function App() {
  const [settings, setSettings] = useState<DesignSettings>(DEFAULT_SETTINGS)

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
                  {item}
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
          <div className="saved__header">
            <h2 id="saved-heading" className="section-heading">
              Saved questions
            </h2>
            <button type="button" className="button-primary">
              New question
            </button>
          </div>

          <ul className="question-list">
            {SAVED_QUESTIONS.map((question) => (
              <li key={question.id} className="question-card">
                <p className="question-card__text">{question.text}</p>
                <div className="question-card__meta">
                  <span className="question-card__source">{question.source}</span>
                  <span className="question-card__date">{question.returnDate}</span>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </main>

      <DesignPanel
        settings={settings}
        onChange={updateSetting}
        onReset={() => setSettings(DEFAULT_SETTINGS)}
      />
    </div>
  )
}
