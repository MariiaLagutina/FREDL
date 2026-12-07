// What the viewer does when a deployment lacks runtime assets.
//
// Usage: node browser/missing-runtime-assets.mjs <buildDir> <base> <fixtureDir> <outDir>
//   buildDir: a production build made with the given base, for example
//             ../../dist after `PLAYGROUND_BASE=/FREDL/ npm run build`
//
// Copies the build into a temporary directory (not below playground/, where
// the dev server would scan its index.html), removes four runtime assets,
// serves the copy on 127.0.0.1 and opens the documents that need them. The
// build itself refuses to omit these files; this covers a broken deployment.
// The checks record the documented behaviour (see "Missing runtime assets" in
// docs/pdf-viewer-integration.md): the document opens without an error in the
// viewer, the missing file gets 404 and PDF.js logs a warning.
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { finish, openFixture, startBrowser } from './common.mjs'

const [buildDir, base, fixtures, outDir] = process.argv.slice(2)
if (outDir === undefined || !base.startsWith('/') || !base.endsWith('/')) {
  console.error('Usage: node browser/missing-runtime-assets.mjs <buildDir> <base> <fixtureDir> <outDir>')
  process.exit(2)
}
mkdirSync(outDir, { recursive: true })
const REMOVED = {
  'jpx-image.pdf': 'wasm/openjpeg.wasm',
  'cjk-cmap.pdf': 'cmaps/UniJIS-UCS2-H.bcmap',
  'standard-fonts.pdf': 'standard_fonts/FoxitSymbol.pfb',
  'cmyk-figures.pdf': 'wasm/qcms_bg.wasm',
}
const copy = mkdtempSync(path.join(tmpdir(), 'fredl-build-without-assets-'))
cpSync(path.resolve(buildDir), copy, { recursive: true })
for (const asset of Object.values(REMOVED)) {
  rmSync(path.join(copy, 'pdfjs', asset))
}

const TYPES = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.css': 'text/css',
  '.wasm': 'application/wasm',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
}
const server = createServer((request, response) => {
  const pathname = decodeURIComponent(new URL(request.url ?? '/', 'http://127.0.0.1').pathname)
  const relative = pathname.startsWith(base) ? pathname.slice(base.length) || 'index.html' : null
  const file = relative === null ? null : path.join(copy, relative)
  if (file === null || !file.startsWith(`${copy}${path.sep}`) || !existsSync(file) || !statSync(file).isFile()) {
    response.statusCode = 404
    response.end()
    return
  }
  response.setHeader('Content-Type', TYPES[path.extname(file)] ?? 'application/octet-stream')
  response.end(readFileSync(file))
})
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
const appUrl = `http://127.0.0.1:${server.address().port}${base}`

const { browser, context, origin, network } = await startBrowser(appUrl)
const responses = []
context.on('response', (response) => {
  if (response.url().includes('/pdfjs/')) responses.push(`${response.status()} ${response.url().replace(origin, '')}`)
})
const page = await context.newPage()
const warnings = []
page.on('console', (message) => {
  if (message.type() === 'warning' || message.type() === 'error') warnings.push(message.text().slice(0, 240))
})
await page.goto(`${appUrl}?pdf-viewer`)
const documents = {}
for (const [fileName, removed] of Object.entries(REMOVED)) {
  responses.length = 0
  warnings.length = 0
  await openFixture(page, fixtures, fileName)
  await page.waitForTimeout(800)
  await page.screenshot({ path: path.join(outDir, `missing-${path.basename(removed)}.png`) })
  documents[fileName] = {
    removed,
    status: (await page.locator('.pdf-sandbox__status').textContent())?.trim(),
    failure: (await page.locator('.pdf-sandbox__failure').count()) > 0,
    pageError: (await page.locator('.pdf-viewer__page-error').count()) > 0,
    responses: [...responses],
    warnings: [...warnings],
  }
}
await browser.close()
server.close()
rmSync(copy, { recursive: true, force: true })

const checks = { 'no request left the application origin': network.offOrigin.length === 0 }
for (const [fileName, entry] of Object.entries(documents)) {
  checks[`${fileName} without ${entry.removed}: opens with no viewer error, 404 and a console warning`] =
    !entry.failure &&
    !entry.pageError &&
    entry.responses.some((line) => line.startsWith('404') && line.endsWith(entry.removed)) &&
    entry.warnings.length > 0
}
finish(outDir, 'missing-runtime-assets-report.json', { appUrl, documents }, checks)
