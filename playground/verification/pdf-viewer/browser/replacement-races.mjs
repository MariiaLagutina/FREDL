// Replacement, closing and failures while a document is still loading.
//
// Usage: node browser/replacement-races.mjs <appUrl> <fixtureDir> <outDir>
//
// Chooses files faster than they load and checks that the viewer always ends
// in the state of the last file chosen, with at most one PDF.js worker, and
// with none after closing. Each step settles for three seconds: the
// development server needs up to 2.5 seconds, a production build about 0.5.
import { applicationOffOrigin, finish, parseArguments, startBrowser } from './common.mjs'
import path from 'node:path'

const { appUrl, fixtures, outDir } = parseArguments('node browser/replacement-races.mjs <appUrl> <fixtureDir> <outDir>')
const { browser, context, network } = await startBrowser(appUrl)
const page = await context.newPage()
const errors = []
page.on('pageerror', (error) => errors.push(error.message))
await page.goto(`${appUrl}?pdf-viewer`)

const choose = (fileName) => page.setInputFiles('input[type=file]', path.join(fixtures, fileName))
const close = () => page.getByRole('button', { name: 'Close document' }).click()
async function settledState() {
  await page.waitForLoadState('networkidle')
  await page.waitForTimeout(3000)
  // evaluate, not a locator: a locator would wait for elements to appear.
  return page.evaluate(() => ({
    // The first text node is the status sentence, without the file size.
    status: document.querySelector('.pdf-sandbox__status')?.firstChild?.textContent?.trim() ?? null,
    failure: document.querySelector('.pdf-sandbox__failure p')?.textContent ?? null,
    renderedPage: document.querySelector('.react-pdf__Page')?.getAttribute('data-page-number') ?? null,
  })).then(async (state) => ({ ...state, workers: page.workers().length }))
}

const states = {}
await choose('large-1000-pages.pdf')
await choose('scientific-paper.pdf')
states.replaceWhileLoading = await settledState()
await choose('password-protected.pdf')
states.password = await settledState()
await choose('scientific-paper.pdf')
states.replaceAfterPassword = await settledState()
await choose('large-1000-pages.pdf')
await close()
states.closeWhileLoading = await settledState()
const sequence = ['large-1000-pages.pdf', 'scientific-paper.pdf', 'cjk-cmap.pdf', 'random-bytes.pdf', 'jpx-image.pdf']
for (let index = 0; index < 20; index += 1) {
  await choose(sequence[index % sequence.length])
}
states.twentyRapidReplacements = await settledState()
await choose('random-bytes.pdf')
await choose('standard-fonts.pdf')
states.failingThenValid = await settledState()
await choose('large-1000-pages.pdf')
await choose('empty.pdf')
states.validThenFailing = await settledState()
await close()
states.finalClose = await settledState()
await browser.close()

const shows = (state, fileName, pages) =>
  state.status === `${fileName}: ${pages}` && state.failure === null && state.renderedPage === '1' && state.workers === 1
const refuses = (state, fileName, text) =>
  state.status?.startsWith(`Could not open ${fileName}.`) && (state.failure ?? '').includes(text) && state.workers === 0
const closed = (state) => state.status === 'No document is open.' && state.renderedPage === null && state.workers === 0
const report = { appUrl, states, pageErrors: errors, offOrigin: network.offOrigin }
finish(outDir, 'replacement-races-report.json', report, {
  'replacing while loading shows the second file': shows(states.replaceWhileLoading, 'scientific-paper.pdf', '2 pages.'),
  'a password-protected file is refused without a worker': refuses(states.password, 'password-protected.pdf', 'password'),
  'a valid file replaces the refused one': shows(states.replaceAfterPassword, 'scientific-paper.pdf', '2 pages.'),
  'closing while loading leaves nothing open': closed(states.closeWhileLoading),
  'after 20 rapid replacements the last file is shown': shows(states.twentyRapidReplacements, 'jpx-image.pdf', '1 page.'),
  'a valid file chosen after a failing one is shown': shows(states.failingThenValid, 'standard-fonts.pdf', '1 page.'),
  'a failing file chosen after a valid one is refused': refuses(states.validThenFailing, 'empty.pdf', 'could not be opened'),
  'closing at the end leaves no worker': closed(states.finalClose),
  'no uncaught page error': errors.length === 0,
  'no request left the application origin': applicationOffOrigin(network).length === 0,
})
