// Full browser check of one running playground build (or the dev server).
//
// Usage: node browser/verify-build.mjs <appUrl> <fixtureDir> <outDir>
//   appUrl: the application address with its base path, for example
//           http://127.0.0.1:4173/ or http://127.0.0.1:4174/FREDL/
//
// Checks that My questions loads no PDF code and still saves a question, that
// every fixture renders or fails as expected and fetches only the runtime
// assets it needs, page navigation, text selection, zoom, a 1000-page
// document, document replacement and disposal, and that no request leaves the
// application origin. Writes report.json and screenshots to outDir. The
// question it saves stays only in the temporary browser profile.
import path from 'node:path'
import { applicationOffOrigin, finish, openFixture, parseArguments, sameMembers, startBrowser } from './common.mjs'

const { appUrl, fixtures, outDir } = parseArguments('node browser/verify-build.mjs <appUrl> <fixtureDir> <outDir>')
const { browser, context, origin, network } = await startBrowser(appUrl)
const requests = []
context.on('request', (request) => requests.push(request.url().replace(origin, '')))
const page = await context.newPage()
const cdp = await context.newCDPSession(page)
await cdp.send('Performance.enable')
const consoleLines = []
page.on('console', (message) => consoleLines.push(`${message.type()}: ${message.text()}`))
page.on('pageerror', (error) => consoleLines.push(`pageerror: ${error.message}`))
const shot = (name) => page.screenshot({ path: path.join(outDir, name) })
const report = { appUrl, app: {}, fixtures: {}, navigation: {}, zoom: {}, large: {}, disposal: {} }

async function heapMB() {
  await cdp.send('HeapProfiler.collectGarbage').catch(() => {})
  const { metrics } = await cdp.send('Performance.getMetrics')
  const used = metrics.find((metric) => metric.name === 'JSHeapUsedSize')?.value ?? 0
  return Math.round((used / 1048576) * 10) / 10
}

// 1. My questions: no PDF code, and learning memory still works.
await page.goto(appUrl)
await page.getByRole('heading', { name: 'My questions' }).waitFor()
await page.waitForLoadState('networkidle')
report.app.requests = [...requests]
report.app.loadsPdfCode = requests.some((url) => /PdfViewerSandbox|pdf\.worker|\/pdfjs\//.test(url))
await shot('01-my-questions.png')
const questionText = 'Verification: does the PDF viewer leave My questions unchanged?'
await page.getByRole('textbox', { name: 'Start writing your question' }).fill(questionText)
await page.getByRole('button', { name: /^Save question/ }).click()
await page.reload()
await page.getByRole('heading', { name: 'My questions' }).waitFor()
report.app.questionSurvivesReload = (await page.getByText(questionText).count()) > 0
report.app.navigation = await page.locator('.nav__label').allTextContents()

// 2. The technical viewer page.
requests.length = 0
await page.goto(`${appUrl}?pdf-viewer`)
await page.getByRole('heading', { name: 'Technical PDF viewer' }).waitFor()
await page.waitForLoadState('networkidle')
report.viewerInitialRequests = [...requests]
const status = page.locator('.pdf-sandbox__status')
const failureBox = page.locator('.pdf-sandbox__failure')
const pageInput = page.getByLabel('Page', { exact: true })

async function describePage() {
  return page.evaluate(() => {
    const textLayer = document.querySelector('.react-pdf__Page__textContent')
    const canvas = document.querySelector('.react-pdf__Page__canvas')
    return {
      renderedPage: document.querySelector('.react-pdf__Page')?.getAttribute('data-page-number') ?? null,
      textSpans: textLayer?.querySelectorAll('span').length ?? 0,
      text: (textLayer?.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 600),
      canvas: canvas === null ? null : { width: canvas.width, height: canvas.height },
      links: [...document.querySelectorAll('.annotationLayer a')].map((anchor) => ({
        href: anchor.getAttribute('href'),
        target: anchor.getAttribute('target'),
        rel: anchor.getAttribute('rel'),
      })),
      pageError: document.querySelector('.pdf-viewer__page-error')?.textContent ?? null,
    }
  })
}

async function record(fileName, screenshot) {
  requests.length = 0
  consoleLines.length = 0
  const ms = await openFixture(page, fixtures, fileName)
  const entry = {
    ms,
    status: (await status.textContent())?.trim(),
    failure: (await failureBox.count()) > 0 ? (await failureBox.innerText()).split('\n')[0] : null,
    assetRequests: requests.filter((url) => /\/pdfjs\//.test(url)).map((url) => url.replace(/^.*\/pdfjs\//, '')),
    workerRequested: requests.some((url) => /pdf\.worker/.test(url)),
    warnings: consoleLines.filter((line) => /^(warning|error|pageerror)/.test(line)).map((line) => line.slice(0, 240)),
  }
  if (entry.failure === null) {
    // The text layer is drawn after the canvas; an image-only page has none.
    await page
      .waitForFunction(() => document.querySelector('.react-pdf__Page__textContent span') !== null, null, {
        timeout: 5000,
      })
      .catch(() => {})
    Object.assign(entry, await describePage())
  }
  if (screenshot !== undefined) {
    await shot(screenshot)
  }
  report.fixtures[fileName] = entry
  return entry
}

await record('scientific-paper.pdf', '02-scientific-page1.png')

// Text selection with the mouse across the abstract.
const boxOf = async (needle) => {
  const span = page.locator('.react-pdf__Page__textContent span[role=presentation]', { hasText: needle }).first()
  await span.scrollIntoViewIfNeeded()
  return span.boundingBox()
}
const first = await boxOf('This synthetic paper')
const last = await boxOf('links to')
await page.mouse.move(first.x + 2, first.y + first.height / 2)
await page.mouse.down()
await page.mouse.move(last.x + last.width - 2, last.y + last.height / 2, { steps: 12 })
await page.mouse.up()
report.selection = await page.evaluate(() => window.getSelection()?.toString() ?? '')
await shot('03-text-selection.png')
await page.evaluate(() => window.getSelection()?.removeAllRanges())

// Page navigation, invalid page input and an internal link.
await page.getByRole('button', { name: 'Next' }).click()
await page.waitForTimeout(600)
report.navigation.afterNext = await pageInput.inputValue()
await page.getByRole('button', { name: 'Previous' }).click()
await page.waitForTimeout(400)
report.navigation.afterPrevious = await pageInput.inputValue()
await pageInput.fill('0')
await page.getByRole('button', { name: 'Go' }).click()
report.navigation.outOfRangeMessage = await page.locator('.pdf-sandbox__input-error').textContent()
await pageInput.fill('abc')
await pageInput.press('Enter')
report.navigation.textMessage = await page.locator('.pdf-sandbox__input-error').textContent()
await pageInput.fill('2')
await pageInput.press('Enter')
await page.waitForTimeout(800)
report.navigation.direct = await pageInput.inputValue()
await shot('04-scientific-page2.png')
// Follow every internal link on page 2 and record the page it opens.
const internalLinks = page.locator('.annotationLayer a[href="#"]')
report.navigation.internalLinkTargetsFromPage2 = []
const internalLinkCount = await internalLinks.count()
for (let index = 0; index < internalLinkCount; index += 1) {
  await pageInput.fill('2')
  await pageInput.press('Enter')
  await page.locator('.react-pdf__Page[data-page-number="2"] .annotationLayer a[href="#"]').nth(index).waitFor()
  await internalLinks.nth(index).click()
  await page.waitForTimeout(600)
  report.navigation.internalLinkTargetsFromPage2.push(await pageInput.inputValue())
}
await pageInput.fill('1')
await pageInput.press('Enter')
await page.waitForTimeout(600)

// Zoom.
report.zoom.before = (await describePage()).canvas
for (let step = 0; step < 3; step += 1) {
  await page.getByRole('button', { name: 'Zoom in' }).click()
}
await page.waitForTimeout(900)
report.zoom.label = await page.locator('.pdf-sandbox__zoom').textContent()
report.zoom.after = (await describePage()).canvas
await shot('05-zoom-150.png')
await page.getByRole('button', { name: 'Reset' }).click()
report.zoom.afterReset = await page.locator('.pdf-sandbox__zoom').textContent()

// Documents that need runtime assets, a scan and a damaged file.
await record('standard-fonts.pdf', '06-standard-fonts.png')
await record('cjk-cmap.pdf', '07-cjk-cmap.png')
await record('jpx-image.pdf', '08-jpx-image.png')
await record('cmyk-figures.pdf', '09-cmyk.png')
await record('scanned-image-only.pdf', '10-scanned-image-only.png')
await record('broken-xref.pdf', '11-broken-xref.png')

// Files that must be refused.
await record('empty.pdf', '12-error-empty.png')
await record('random-bytes.pdf')
await record('plain-text.pdf')
await record('truncated.pdf', '13-error-truncated.png')
await record('password-protected.pdf', '14-error-password.png')
await record('figure.png', '15-error-not-pdf.png')

// A 1000-page document.
report.large.heapBeforeMB = await heapMB()
report.large.firstPageMs = (await record('large-1000-pages.pdf', '16-large-page1.png')).ms
let started = Date.now()
await pageInput.fill('1000')
await pageInput.press('Enter')
await page.waitForFunction(() => document.querySelector('.react-pdf__Page')?.getAttribute('data-page-number') === '1000')
await page.waitForFunction(() => document.querySelector('.pdf-viewer__status') === null)
report.large.jumpToLastMs = Date.now() - started
await shot('17-large-page1000.png')
started = Date.now()
for (let step = 0; step < 30; step += 1) {
  await page.getByRole('button', { name: 'Previous' }).click()
}
await page.waitForFunction(() => document.querySelector('.react-pdf__Page')?.getAttribute('data-page-number') === '970')
await page.waitForFunction(() => document.querySelector('.pdf-viewer__status') === null)
report.large.thirtyPreviousMs = Date.now() - started
report.large.heapWhileOpenMB = await heapMB()
report.large.workersWhileOpen = page.workers().length

// Replacement and disposal.
for (let round = 0; round < 3; round += 1) {
  await openFixture(page, fixtures, 'scientific-paper.pdf')
  await openFixture(page, fixtures, 'large-1000-pages.pdf')
}
await page.waitForTimeout(500)
report.disposal.workersAfterSixReplacements = page.workers().length
await page.getByRole('button', { name: 'Close document' }).click()
await page.waitForTimeout(1000)
report.disposal.workersAfterClose = page.workers().length
report.disposal.heapAfterCloseMB = await heapMB()
report.disposal.statusAfterClose = (await status.textContent())?.trim()

report.offOrigin = network.offOrigin
await browser.close()

const fixture = (name) => report.fixtures[name]
const rendered = (name) => fixture(name).failure === null && fixture(name).canvas !== null
const refused = (name, text) => (fixture(name).failure ?? '').includes(text)
finish(outDir, 'report.json', report, {
  'no request left the application origin': applicationOffOrigin(network).length === 0 && network.offOrigin.length === 0,
  'My questions loads no PDF code': report.app.loadsPdfCode === false,
  'a saved question survives a reload': report.app.questionSurvivesReload,
  'the viewer page loads no PDF.js asset before a file is chosen': !report.viewerInitialRequests.some((url) =>
    /pdf\.worker|\/pdfjs\//.test(url),
  ),
  'scientific paper renders with a text layer and an external link': rendered('scientific-paper.pdf') &&
    fixture('scientific-paper.pdf').textSpans > 100 &&
    fixture('scientific-paper.pdf').links.some(
      (link) => link.href === 'https://example.org/synthetic' && link.rel === 'noopener noreferrer nofollow',
    ),
  'scientific paper needs no runtime asset': sameMembers(fixture('scientific-paper.pdf').assetRequests, []),
  'mouse selection returns text': report.selection.includes('synthetic paper'),
  'Next, Previous, page input and an internal link navigate': report.navigation.afterNext === '2' &&
    report.navigation.afterPrevious === '1' &&
    report.navigation.direct === '2' &&
    report.navigation.internalLinkTargetsFromPage2.includes('1'),
  'invalid page input is explained': report.navigation.outOfRangeMessage === 'This document has pages 1 to 2.' &&
    report.navigation.textMessage === 'Enter a page number from 1 to 2.',
  'zoom to 150 % enlarges the canvas, Reset returns to 100 %': report.zoom.label === '150%' &&
    report.zoom.after.width > report.zoom.before.width * 1.4 &&
    report.zoom.afterReset === '100%',
  'standard fonts fetch only the Foxit Symbol and Dingbats programs':
    rendered('standard-fonts.pdf') &&
    sameMembers(fixture('standard-fonts.pdf').assetRequests, [
      'standard_fonts/FoxitSymbol.pfb',
      'standard_fonts/FoxitDingbats.pfb',
    ]),
  'CJK text fetches its CMaps': rendered('cjk-cmap.pdf') &&
    sameMembers(fixture('cjk-cmap.pdf').assetRequests, ['cmaps/UniJIS-UCS2-H.bcmap', 'cmaps/Adobe-Japan1-UCS2.bcmap']),
  'JPEG 2000 fetches the OpenJPEG decoder': rendered('jpx-image.pdf') &&
    sameMembers(fixture('jpx-image.pdf').assetRequests, ['wasm/openjpeg.wasm']),
  'CMYK fetches qcms and the CMYK profile': rendered('cmyk-figures.pdf') &&
    sameMembers(fixture('cmyk-figures.pdf').assetRequests, ['wasm/qcms_bg.wasm', 'iccs/CGATS001Compat-v2-micro.icc']),
  'image-only page renders without text': rendered('scanned-image-only.pdf') &&
    fixture('scanned-image-only.pdf').textSpans === 0,
  'damaged cross-reference table is recovered': rendered('broken-xref.pdf') &&
    fixture('broken-xref.pdf').status.includes('2 pages'),
  'empty, random, text and truncated files are refused as invalid': [
    'empty.pdf',
    'random-bytes.pdf',
    'plain-text.pdf',
    'truncated.pdf',
  ].every((name) => refused(name, 'could not be opened')),
  'password-protected file is refused as such': refused('password-protected.pdf', 'protected by a password'),
  'PNG file is refused as not a PDF': refused('figure.png', 'not a PDF'),
  '1000-page document opens and reaches page 1000': rendered('large-1000-pages.pdf') &&
    fixture('large-1000-pages.pdf').status.includes('1000 pages') &&
    report.large.jumpToLastMs > 0,
  'one worker while a document is open': report.large.workersWhileOpen === 1 &&
    report.disposal.workersAfterSixReplacements === 1,
  'no worker after closing': report.disposal.workersAfterClose === 0 &&
    report.disposal.statusAfterClose === 'No document is open.',
})
