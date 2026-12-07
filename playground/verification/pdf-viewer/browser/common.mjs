// Shared setup for the browser verification scripts.
//
// Each script runs Chrome (CHROME_PATH, default /usr/bin/google-chrome) with
// a fresh temporary profile. Requests outside the application origin are
// aborted and recorded with the phase in which they happened, so requests the
// application makes on its own are kept apart from navigation caused by a
// user's click on a link inside a PDF.
import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { chromium } from 'playwright-core'

/** Reads `<appUrl> <fixtureDir> <outDir>` and prepares the output directory. */
export function parseArguments(usage) {
  const [appUrl, fixtures, outDir] = process.argv.slice(2)
  if (appUrl === undefined || fixtures === undefined || outDir === undefined) {
    console.error(`Usage: ${usage}`)
    process.exit(2)
  }
  mkdirSync(outDir, { recursive: true })
  return { appUrl, fixtures: path.resolve(fixtures), outDir: path.resolve(outDir) }
}

export async function startBrowser(appUrl) {
  const origin = new URL(appUrl).origin
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH ?? '/usr/bin/google-chrome',
    headless: true,
  })
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 })
  const network = { phase: 'application', offOrigin: [] }
  await context.route('**/*', (route) => {
    const request = route.request()
    const url = request.url()
    if (url.startsWith(`${origin}/`) || url.startsWith('data:') || url.startsWith('blob:')) {
      return route.continue()
    }
    network.offOrigin.push({ phase: network.phase, url, navigation: request.isNavigationRequest() })
    return route.abort()
  })
  return { browser, context, origin, network }
}

/** Off-origin requests made without a user's click on a PDF link. */
export function applicationOffOrigin(network) {
  return network.offOrigin.filter((request) => request.phase === 'application')
}

/**
 * Chooses a file in the viewer and waits until that file is shown or refused.
 * The status line names the file once it is opened or has failed; a file that
 * is not a PDF is refused before opening and named only in the failure text.
 */
export async function openFixture(page, fixtures, fileName) {
  const started = Date.now()
  await page.setInputFiles('input[type=file]', path.join(fixtures, fileName))
  await page.waitForFunction(
    (name) => {
      const status = document.querySelector('.pdf-sandbox__status')?.textContent ?? ''
      const failure = document.querySelector('.pdf-sandbox__failure')?.textContent ?? ''
      if (!name.endsWith('.pdf')) {
        return failure.includes('not a PDF')
      }
      if (!status.includes(name) || status.startsWith('Opening')) {
        return false
      }
      return (
        failure !== '' ||
        (document.querySelector('.react-pdf__Page__canvas') !== null &&
          document.querySelector('.pdf-viewer__status') === null)
      )
    },
    fileName,
    { timeout: 60000 },
  )
  await page.waitForLoadState('networkidle')
  await page.waitForTimeout(300)
  return Date.now() - started
}

/** Records named boolean checks and writes the report; sets the exit code. */
export function finish(outDir, reportName, report, checks) {
  const failed = Object.entries(checks)
    .filter(([, passed]) => passed !== true)
    .map(([name]) => name)
  report.checks = checks
  report.failedChecks = failed
  writeFileSync(path.join(outDir, reportName), `${JSON.stringify(report, null, 2)}\n`)
  for (const [name, passed] of Object.entries(checks)) {
    console.log(`${passed === true ? 'ok  ' : 'FAIL'} ${name}`)
  }
  console.log(`Report: ${path.join(outDir, reportName)}`)
  process.exitCode = failed.length === 0 ? 0 : 1
}

export const sameMembers = (actual, expected) =>
  JSON.stringify([...actual].sort()) === JSON.stringify([...expected].sort())
