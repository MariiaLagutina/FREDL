// Reproducible browser verification for the Reading workspace (RW.0–RW.2).
// Usage: node verify-reading-workspace.mjs <appUrl> <fixturesDir> <outDir>

import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { chromium } from '../pdf-viewer/node_modules/playwright-core/index.mjs'

const [appUrl, fixturesDir, outDir] = process.argv.slice(2)
if (appUrl === undefined || fixturesDir === undefined || outDir === undefined) {
  console.error('Usage: node verify-reading-workspace.mjs <appUrl> <fixturesDir> <outDir>')
  process.exit(2)
}

mkdirSync(outDir, { recursive: true })

const paperPdf = path.resolve(fixturesDir, 'scientific-paper.pdf')
const cmykPdf = path.resolve(fixturesDir, 'cmyk-figures.pdf')
const largePdf = path.resolve(fixturesDir, 'large-1000-pages.pdf')

function assert(condition, message) {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`)
  }
}

const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH ?? '/usr/bin/google-chrome',
  headless: true,
})

const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })
const page = await context.newPage()

const requests = []
const consoleErrors = []
page.on('request', (req) => requests.push(req.url()))
page.on('pageerror', (err) => consoleErrors.push(err.message))
page.on('console', (msg) => {
  if (msg.type() === 'error') consoleErrors.push(msg.text())
})

async function measureSidebar() {
  return page.evaluate(() => {
    const img = document.querySelector('.lockup__mascot')
    const wm = document.querySelector('.lockup__wordmark')
    const items = Array.from(document.querySelectorAll('.nav__item')).map((el) => {
      const r = el.getBoundingClientRect()
      return { text: el.textContent?.trim(), x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }
    })
    const imgRect = img?.getBoundingClientRect()
    const wmRect = wm?.getBoundingClientRect()
    return {
      mascotSrc: img?.getAttribute('src'),
      imgBox: imgRect ? { x: Math.round(imgRect.x), y: Math.round(imgRect.y), w: Math.round(imgRect.width), h: Math.round(imgRect.height) } : null,
      wmBox: wmRect ? { x: Math.round(wmRect.x), y: Math.round(wmRect.y), w: Math.round(wmRect.width), h: Math.round(wmRect.height) } : null,
      items,
    }
  })
}

// 1. My questions isolation & shared sidebar stability
await page.goto(appUrl, { waitUntil: 'networkidle' })
const pdfRequestsBeforeReading = requests.filter((u) => u.includes('PdfViewer') || u.includes('pdf.worker')).length
assert(pdfRequestsBeforeReading === 0, `Expected 0 PDF requests on My questions, got ${pdfRequestsBeforeReading}`)

const sb1 = await measureSidebar()
await page.click('.nav__item:has-text("Reading")')
await page.waitForSelector('.reading-workspace')
const sb2 = await measureSidebar()
await page.click('.nav__item:has-text("My questions")')
await page.waitForSelector('.totd')
const sb3 = await measureSidebar()
await page.click('.nav__item:has-text("Reading")')
await page.waitForSelector('.reading-workspace')
const sb4 = await measureSidebar()
assert(
  JSON.stringify(sb1) === JSON.stringify(sb2) &&
    JSON.stringify(sb2) === JSON.stringify(sb3) &&
    JSON.stringify(sb3) === JSON.stringify(sb4),
  'Shared sidebar shifted when switching sections',
)

// 2. Empty state consistency
await page.waitForTimeout(200)
const emptyVisible = await page.isVisible('.reading-empty__btn')
const panelVisibleEmpty = await page.isVisible('.reading-panel')
assert(emptyVisible && panelVisibleEmpty, 'Expected Open PDF button and right panel in empty state')

// 3. Single page + Fit page centering, no adjacent page fragment, free scrolling
await page.setInputFiles('.reading-file-input', paperPdf)
await page.waitForFunction(() => document.querySelectorAll('.react-pdf__Page__textContent span').length > 20)
await page.waitForTimeout(350)

const singlePagerLabel = await page.textContent('.reading-pager__label')
assert(singlePagerLabel?.trim() === 'Page', `Expected Page label, got ${singlePagerLabel}`)

const fitGeometry = await page.evaluate(() => {
  const stage = document.querySelector('.reading-stage')?.getBoundingClientRect()
  const p1 = document.querySelector('[data-page="1"] .pdf-viewer__page-frame')?.getBoundingClientRect()
  const p2 = document.querySelector('[data-page="2"] .pdf-viewer__page-frame')?.getBoundingClientRect()
  return {
    overflowX: stage ? document.querySelector('.reading-stage').scrollWidth > document.querySelector('.reading-stage').clientWidth : true,
    p2Visible: stage && p2 ? p2.top < stage.bottom : false,
    topGap: stage && p1 ? Math.round(p1.top - stage.top) : -1,
    bottomGap: stage && p1 ? Math.round(stage.bottom - p1.bottom) : -1,
  }
})
assert(!fitGeometry.overflowX, 'Unexpected horizontal overflow in Fit page')
assert(!fitGeometry.p2Visible, 'Adjacent page fragment visible in centred Fit page state')

// Scroll down -> bottom page indicator updates & stays where scrolled
await page.evaluate(() => {
  const s = document.querySelector('.reading-stage')
  if (s) s.scrollTop = s.scrollHeight
})
await page.waitForTimeout(400)
assert((await page.inputValue('.reading-pager__input')) === '2', 'Page indicator did not update on scroll')

// 4. Two pages stability (Fit page + Fit width) & simplified pagination
await page.click('.reading-segmented__btn:has-text("Two pages")')
await page.waitForFunction(() => document.querySelectorAll('.react-pdf__Page__textContent span').length > 20)
await page.waitForTimeout(350)
const twoPageLabel = await page.textContent('.reading-pager__label')
const twoPageDraft = await page.inputValue('.reading-pager__input')
assert(twoPageLabel?.trim() === 'Pages', `Expected Pages label, got ${twoPageLabel}`)
assert(twoPageDraft === '1–2', `Expected spread 1–2, got ${twoPageDraft}`)

const twoPageFitPageMutations = await page.evaluate(async () => {
  const stage = document.querySelector('.reading-stage')
  let m = 0
  const obs = new MutationObserver(() => { m += 1 })
  if (stage) obs.observe(stage, { childList: true, subtree: true, attributes: true })
  await new Promise((r) => setTimeout(r, 900))
  obs.disconnect()
  return m
})
assert(twoPageFitPageMutations === 0, `Two pages Fit page unstable (${twoPageFitPageMutations} mutations)`)

await page.click('.reading-fit-btn:has-text("Fit width")')
await page.waitForTimeout(350)
const twoPageFitWidthMutations = await page.evaluate(async () => {
  const stage = document.querySelector('.reading-stage')
  let m = 0
  const obs = new MutationObserver(() => { m += 1 })
  if (stage) obs.observe(stage, { childList: true, subtree: true, attributes: true })
  await new Promise((r) => setTimeout(r, 900))
  obs.disconnect()
  return m
})
assert(twoPageFitWidthMutations === 0, `Two pages Fit width unstable (${twoPageFitWidthMutations} mutations)`)

// 5. Context preservation across My questions <-> Reading
await page.click('.nav__item:has-text("My questions")')
await page.waitForSelector('.totd')
await page.click('.nav__item:has-text("Reading")')
await page.waitForSelector('.reading-workspace')
assert((await page.textContent('.reading-title')) === 'scientific-paper.pdf', 'Document lost on section switch')

// 6. Large 1000-page PDF windowed rendering & position restoration on reopen
await page.click('.reading-segmented__btn:has-text("Single page")')
await page.click('.reading-fit-btn:has-text("Fit page")')
await page.setInputFiles('.reading-file-input', largePdf)
await page.waitForFunction(() => document.querySelector('.reading-pager__total')?.textContent === 'of 1000')
await page.fill('.reading-pager__input', '42')
await page.press('.reading-pager__input', 'Enter')
await page.waitForTimeout(400)
const mountedCanvases = await page.locator('.pdf-viewer canvas').count()
assert(mountedCanvases <= 6, `Expected windowed rendering (<=6 canvases), got ${mountedCanvases}`)

await page.setInputFiles('.reading-file-input', cmykPdf)
await page.waitForSelector('.pdf-viewer canvas')
await page.waitForTimeout(300)

await page.reload({ waitUntil: 'networkidle' })
await page.click('.nav__item:has-text("Reading")')
await page.waitForSelector('.reading-workspace')
await page.setInputFiles('.reading-file-input', largePdf)
await page.waitForFunction(() => document.querySelector('.reading-pager__total')?.textContent === 'of 1000')
await page.waitForTimeout(400)
assert((await page.inputValue('.reading-pager__input')) === '42', 'Did not restore page 42 on reopen')

assert(consoleErrors.length === 0, `Console errors observed: ${consoleErrors.join('; ')}`)

await browser.close()

const summary = {
  ok: true,
  pdfRequestsBeforeReading,
  sidebarStationary: true,
  fitGeometry,
  twoPageFitPageMutations,
  twoPageFitWidthMutations,
  mountedCanvasesOn1000PagePdf: mountedCanvases,
  restoredPageOnReopen: 42,
  consoleErrors,
}
writeFileSync(path.join(outDir, 'report.json'), JSON.stringify(summary, null, 2))
console.log(JSON.stringify(summary, null, 2))
