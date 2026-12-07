// Checks generated fixtures against fixtures/expected.json.
//
// Usage: node check-fixtures.mjs [fixture directory]   (default: out/fixtures)
//
// Several generators are not byte-stable (see README.md), so this checks
// properties, not checksums. Documents are parsed with the pdfjs-dist that the
// playground already installs, so no further dependency is needed; run
// `npm ci` in playground/ first. Exits with 1 if any check fails.
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const directory = path.resolve(process.argv[2] ?? path.join(here, 'out/fixtures'))
const expected = JSON.parse(readFileSync(path.join(here, 'fixtures/expected.json'), 'utf8'))
const fromPlayground = createRequire(path.join(here, '../../package.json'))
const pdfjs = await import(pathToFileURL(fromPlayground.resolve('pdfjs-dist/legacy/build/pdf.mjs')).href)

async function inspect(data, password) {
  const task = pdfjs.getDocument({ data: new Uint8Array(data), password, verbosity: 0 })
  try {
    const document = await task.promise
    const links = []
    for (let number = 1; number <= document.numPages; number += 1) {
      const page = await document.getPage(number)
      links.push(...(await page.getAnnotations()).filter((annotation) => annotation.subtype === 'Link'))
    }
    return { pages: document.numPages, links }
  } finally {
    await task.destroy()
  }
}

async function check(name, spec) {
  const problems = []
  const fail = (message) => problems.push(message)
  let data
  try {
    data = readFileSync(path.join(directory, name))
  } catch {
    return ['file is missing']
  }
  const text = data.toString('latin1')
  if (spec.size !== undefined && data.length !== spec.size) fail(`size ${data.length}, expected ${spec.size}`)
  if (spec.signature !== undefined && !data.subarray(0, 8).equals(Buffer.from(spec.signature, 'hex'))) {
    fail('wrong file signature')
  }
  for (const marker of spec.contains ?? []) if (!text.includes(marker)) fail(`lacks ${JSON.stringify(marker)}`)
  for (const marker of spec.lacks ?? []) if (text.includes(marker)) fail(`contains ${JSON.stringify(marker)}`)
  if (spec.sameSizeAs !== undefined) {
    const other = readFileSync(path.join(directory, spec.sameSizeAs))
    if (other.length !== data.length) fail(`size differs from ${spec.sameSizeAs}`)
  }
  if (spec.prefixOf !== undefined) {
    const source = readFileSync(path.join(directory, spec.prefixOf.file))
    const length = Math.floor(source.length * spec.prefixOf.fraction)
    if (data.length !== length || !source.subarray(0, length).equals(data)) {
      fail(`not the first ${spec.prefixOf.fraction * 100} % of ${spec.prefixOf.file}`)
    }
  }
  if (spec.invalid !== undefined) {
    const outcome = await inspect(data).then(
      () => 'opened',
      (error) => error.name,
    )
    if (outcome !== spec.invalid) fail(`PDF.js result ${outcome}, expected ${spec.invalid}`)
  }
  if (spec.password !== undefined) {
    const withoutPassword = await inspect(data).then(
      () => 'opened',
      (error) => error.name,
    )
    if (withoutPassword !== 'PasswordException') fail(`opens without its password (${withoutPassword})`)
  }
  if (spec.pages !== undefined) {
    const result = await inspect(data, spec.password).catch((error) => error)
    if (result instanceof Error) {
      fail(`PDF.js cannot open it: ${result.name}: ${result.message}`)
    } else {
      if (result.pages !== spec.pages) fail(`${result.pages} pages, expected ${spec.pages}`)
      const external = [...new Set(result.links.map((link) => link.url).filter(Boolean))].sort()
      if (spec.externalLinks !== undefined && JSON.stringify(external) !== JSON.stringify(spec.externalLinks)) {
        fail(`external links ${JSON.stringify(external)}, expected ${JSON.stringify(spec.externalLinks)}`)
      }
      const internal = result.links.filter((link) => link.dest !== undefined).length
      if (spec.minInternalLinks !== undefined && internal < spec.minInternalLinks) {
        fail(`${internal} internal links, expected at least ${spec.minInternalLinks}`)
      }
      if (spec.linkAnnotations !== undefined && result.links.length !== spec.linkAnnotations) {
        fail(`${result.links.length} link annotations, expected ${spec.linkAnnotations}`)
      }
    }
  }
  return problems
}

let failed = 0
for (const [name, spec] of Object.entries(expected)) {
  const problems = await check(name, spec)
  failed += problems.length > 0 ? 1 : 0
  console.log(`${problems.length === 0 ? 'ok  ' : 'FAIL'} ${name}${problems.length > 0 ? `: ${problems.join('; ')}` : ''}`)
}
console.log(failed === 0 ? 'All fixtures match fixtures/expected.json.' : `${failed} fixture(s) do not match.`)
process.exitCode = failed === 0 ? 0 : 1
