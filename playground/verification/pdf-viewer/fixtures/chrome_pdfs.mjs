// Synthetic PDFs printed by Chrome (Skia PDF backend).
//
//   paper: scientific-paper.pdf (embedded subset fonts, MathML formulas, a
//          table, vector figures, two columns, internal and external links)
//          and large-1000-pages.pdf.
//   scan:  scanned-image-only.pdf, one page holding only the raster image
//          scan-page.png, which generate.sh renders from the paper.
//
// Usage: node chrome_pdfs.mjs <outDir> <paper|scan>
// Chrome: CHROME_PATH, default /usr/bin/google-chrome. Every request other
// than inline data is blocked, so nothing is fetched while printing.
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { chromium } from 'playwright-core'

const [outDir, mode] = process.argv.slice(2)
if (outDir === undefined || !['paper', 'scan'].includes(mode)) {
  console.error('Usage: node chrome_pdfs.mjs <outDir> <paper|scan>')
  process.exit(2)
}

const math = (body) => `<math display="block">${body}</math>`

const scientific = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Synthetic paper</title>
<style>
  @page { size: A4; margin: 18mm 16mm; }
  body { font-family: 'DejaVu Serif', serif; font-size: 10pt; line-height: 1.35; }
  h1 { font-size: 17pt; text-align: center; margin: 0 0 4pt; }
  .authors { text-align: center; font-style: italic; margin-bottom: 8pt; }
  .abstract { margin: 0 8mm 10pt; font-size: 9pt; }
  .columns { column-count: 2; column-gap: 7mm; text-align: justify; hyphens: auto; }
  h2 { font-size: 11.5pt; margin: 8pt 0 4pt; break-after: avoid; }
  table { border-collapse: collapse; width: 100%; font-size: 8.5pt; margin: 6pt 0; break-inside: avoid; }
  th, td { border-top: 1px solid #000; border-bottom: 1px solid #000; padding: 2pt 3pt; text-align: right; }
  th:first-child, td:first-child { text-align: left; }
  caption { caption-side: top; font-size: 8.5pt; text-align: left; margin-bottom: 2pt; }
  figure { margin: 6pt 0; break-inside: avoid; }
  figcaption { font-size: 8.5pt; }
  .wide { column-span: all; }
  math[display=block] { margin: 5pt 0; }
  sup a, a { color: #0645ad; }
  .refs li { font-size: 8.5pt; }
  .pb { break-before: page; }
</style></head><body>
<h1>On Bounded Variation of Synthetic Retrieval Scores</h1>
<p class="authors">A. Example and B. Placeholder — synthetic test document, not a real publication</p>
<p class="abstract"><b>Abstract.</b> This synthetic paper exercises scientific PDF rendering: inline and display mathematics such as
<math><msub><mi>x</mi><mi>i</mi></msub><mo>∈</mo><msup><mi>ℝ</mi><mi>d</mi></msup></math>, Greek letters α, β, γ, δ, ε, θ, λ, μ, σ, ω, Ω,
operators ∀ ∃ ∑ ∏ ∫ ∮ √ ∞ ≤ ≥ ≈ ≠ ± × · ∂ ∇ ⊂ ⊆ ∪ ∩ → ⇒ ⇔, a numeric table, vector figures, two columns,
footnotes, and links to <a href="#sec-results">Section 3</a>, <a href="#tab-1">Table 1</a>, <a href="#ref-2">[2]</a> and
<a href="https://example.org/synthetic">an external page</a>.</p>
<div class="columns">
<h2 id="sec-intro">1. Introduction</h2>
<p>Let <math><mi>f</mi><mo>:</mo><mo>[</mo><mi>a</mi><mo>,</mo><mi>b</mi><mo>]</mo><mo>→</mo><mi>ℝ</mi></math> be a function of bounded variation.
Its total variation is defined as the supremum over all partitions, see equation (1) and the discussion in <a href="#sec-method">Section 2</a>.
Lorem ipsum style filler text follows so that columns wrap naturally across the page and text selection crosses column boundaries.
${'Retrieval systems rank passages by a score, and the stability of that score under small perturbations matters for reproducibility. '.repeat(5)}</p>
${math(`<msubsup><mi>V</mi><mi>a</mi><mi>b</mi></msubsup><mo>(</mo><mi>f</mi><mo>)</mo><mo>=</mo><munder><mo>sup</mo><mi>P</mi></munder><munderover><mo>∑</mo><mrow><mi>i</mi><mo>=</mo><mn>1</mn></mrow><mi>n</mi></munderover><mo>|</mo><mi>f</mi><mo>(</mo><msub><mi>x</mi><mi>i</mi></msub><mo>)</mo><mo>−</mo><mi>f</mi><mo>(</mo><msub><mi>x</mi><mrow><mi>i</mi><mo>−</mo><mn>1</mn></mrow></msub><mo>)</mo><mo>|</mo><mspace width="1em"/><mtext>(1)</mtext>`)}
<h2 id="sec-method">2. Method</h2>
<p>We consider the Gaussian kernel and the normalised integral in equation (2).${'Scores are aggregated with reciprocal rank fusion and compared with a dense baseline. '.repeat(6)}</p>
${math(`<mi>K</mi><mo>(</mo><mi>x</mi><mo>,</mo><mi>y</mi><mo>)</mo><mo>=</mo><mfrac><mn>1</mn><msqrt><mn>2</mn><mi>π</mi><msup><mi>σ</mi><mn>2</mn></msup></msqrt></mfrac><mi>exp</mi><mrow><mo>(</mo><mo>−</mo><mfrac><msup><mrow><mo>‖</mo><mi>x</mi><mo>−</mo><mi>y</mi><mo>‖</mo></mrow><mn>2</mn></msup><mrow><mn>2</mn><msup><mi>σ</mi><mn>2</mn></msup></mrow></mfrac><mo>)</mo></mrow><mspace width="1em"/><mtext>(2)</mtext>`)}
${math(`<msubsup><mo>∫</mo><mn>0</mn><mi>∞</mi></msubsup><msup><mi>e</mi><mrow><mo>−</mo><msup><mi>x</mi><mn>2</mn></msup></mrow></msup><mi>d</mi><mi>x</mi><mo>=</mo><mfrac><msqrt><mi>π</mi></msqrt><mn>2</mn></mfrac><mo>,</mo><mspace width="1em"/><mo>∀</mo><mi>ε</mi><mo>&gt;</mo><mn>0</mn><mo>∃</mo><mi>δ</mi><mo>:</mo><mo>|</mo><mi>x</mi><mo>−</mo><mi>y</mi><mo>|</mo><mo>&lt;</mo><mi>δ</mi><mo>⇒</mo><mo>|</mo><mi>K</mi><mo>|</mo><mo>≤</mo><mi>ε</mi>`)}
<p>A matrix form is also used:</p>
${math(`<mi>A</mi><mo>=</mo><mrow><mo>(</mo><mtable><mtr><mtd><msub><mi>a</mi><mn>11</mn></msub></mtd><mtd><mo>⋯</mo></mtd><mtd><msub><mi>a</mi><mrow><mn>1</mn><mi>n</mi></mrow></msub></mtd></mtr><mtr><mtd><mo>⋮</mo></mtd><mtd><mo>⋱</mo></mtd><mtd><mo>⋮</mo></mtd></mtr><mtr><mtd><msub><mi>a</mi><mrow><mi>m</mi><mn>1</mn></mrow></msub></mtd><mtd><mo>⋯</mo></mtd><mtd><msub><mi>a</mi><mrow><mi>m</mi><mi>n</mi></mrow></msub></mtd></mtr></mtable><mo>)</mo></mrow>`)}
<figure id="fig-1">
<svg viewBox="0 0 300 180" width="100%" xmlns="http://www.w3.org/2000/svg" font-family="DejaVu Sans" font-size="9">
  <line x1="30" y1="150" x2="290" y2="150" stroke="black"/><line x1="30" y1="10" x2="30" y2="150" stroke="black"/>
  <polyline fill="none" stroke="#1f77b4" stroke-width="2" points="30,140 60,120 90,95 120,80 150,70 180,62 210,58 240,55 270,54"/>
  <polyline fill="none" stroke="#d62728" stroke-width="2" stroke-dasharray="5 3" points="30,145 60,135 90,118 120,100 150,85 180,75 210,68 240,64 270,62"/>
  <text x="150" y="168" text-anchor="middle">k (rank cut-off)</text><text x="12" y="80" transform="rotate(-90 12 80)" text-anchor="middle">Recall@k</text>
  <rect x="190" y="105" width="90" height="34" fill="white" stroke="#999"/>
  <line x1="196" y1="116" x2="214" y2="116" stroke="#1f77b4" stroke-width="2"/><text x="218" y="119">hybrid (α = 0.6)</text>
  <line x1="196" y1="131" x2="214" y2="131" stroke="#d62728" stroke-width="2" stroke-dasharray="5 3"/><text x="218" y="134">BM25</text>
</svg>
<figcaption><b>Figure 1.</b> Vector chart drawn as SVG: recall as a function of the rank cut-off k.</figcaption></figure>
<h2 id="sec-results" class="pb">3. Results</h2>
<p>Table 1 reports synthetic numbers. Units and uncertainties use special characters: ± and µ (micro) and ‰.
${'The differences are not statistically meaningful because every number is synthetic. '.repeat(4)}</p>
<table id="tab-1"><caption><b>Table 1.</b> Synthetic retrieval results (mean ± s.d., n = 120).</caption>
<thead><tr><th>Method</th><th>nDCG@10</th><th>Recall@50</th><th>Latency (ms)</th></tr></thead>
<tbody>
<tr><td>BM25</td><td>0.412 ± 0.03</td><td>0.701</td><td>12.4</td></tr>
<tr><td>Dense (MiniLM)</td><td>0.455 ± 0.02</td><td>0.748</td><td>38.9</td></tr>
<tr><td>Hybrid RRF, k = 60</td><td><b>0.487 ± 0.02</b></td><td><b>0.792</b></td><td>51.0</td></tr>
<tr><td>Hybrid, α = 0.6</td><td>0.481 ± 0.03</td><td>0.785</td><td>50.2</td></tr>
</tbody></table>
<figure id="fig-2"><svg viewBox="0 0 300 120" width="100%" xmlns="http://www.w3.org/2000/svg" font-family="DejaVu Sans" font-size="9">
  <rect x="10" y="40" width="70" height="36" rx="4" fill="#e8f0f8" stroke="#163b60"/><text x="45" y="62" text-anchor="middle">Query q</text>
  <rect x="115" y="10" width="70" height="36" rx="4" fill="#eef6ee" stroke="#215f55"/><text x="150" y="32" text-anchor="middle">BM25</text>
  <rect x="115" y="70" width="70" height="36" rx="4" fill="#eef6ee" stroke="#215f55"/><text x="150" y="92" text-anchor="middle">Dense</text>
  <rect x="220" y="40" width="70" height="36" rx="4" fill="#fbf3e4" stroke="#8a5a00"/><text x="255" y="62" text-anchor="middle">RRF ∑ 1/(k+r)</text>
  <path d="M80 58 L115 28 M80 58 L115 88 M185 28 L220 58 M185 88 L220 58" stroke="black" fill="none" marker-end="url(#a)"/>
  <defs><marker id="a" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0,0 L6,3 L0,6 z"/></marker></defs>
</svg><figcaption><b>Figure 2.</b> Diagram with boxes and arrows (vector).</figcaption></figure>
<p>Footnote-style remark.<sup><a href="#fn-1">1</a></sup> ${'Further filler text describes the experimental setting in detail. '.repeat(8)}</p>
<h2 id="sec-refs">References</h2>
<ol class="refs">
<li id="ref-1">A. Example. Synthetic placeholder reference one. 2026.</li>
<li id="ref-2">B. Placeholder. Synthetic placeholder reference two, with a DOI-like link <a href="https://doi.org/10.0000/synthetic">doi:10.0000/synthetic</a>.</li>
</ol>
<p id="fn-1" style="font-size:8pt">¹ A footnote. Back to <a href="#sec-intro">Section 1</a>.</p>
</div></body></html>`

function largeDocument(pages) {
  const parts = []
  for (let page = 1; page <= pages; page += 1) {
    parts.push(`<section style="break-after: page"><h2>Chapter ${Math.ceil(page / 20)}, section ${page}</h2>
<p>${`Page ${page}. Synthetic running text for a large-document test, with a formula x<sub>${page}</sub> = ∑ a<sub>i</sub>·b<sub>i</sub> and the bound |ε| ≤ 10<sup>−6</sup>. `.repeat(14)}</p>
<svg viewBox="0 0 400 60" width="60%"><rect x="0" y="0" width="${(page % 40) * 10}" height="20" fill="#528278"/></svg></section>`)
  }
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><style>@page{size:A4;margin:20mm}body{font-family:'DejaVu Serif',serif;font-size:10.5pt;line-height:1.4}</style></head><body>${parts.join('')}</body></html>`
}

const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH ?? '/usr/bin/google-chrome',
  headless: true,
})
const page = await browser.newPage()
await page.route('**/*', (route) => (route.request().url().startsWith('data:') ? route.continue() : route.abort()))

if (mode === 'paper') {
  await page.setContent(scientific, { waitUntil: 'load' })
  await page.pdf({
    path: path.join(outDir, 'scientific-paper.pdf'),
    format: 'A4',
    printBackground: true,
    preferCSSPageSize: true,
    tagged: true,
    outline: true,
  })
  await page.setContent(largeDocument(1000), { waitUntil: 'load' })
  await page.pdf({ path: path.join(outDir, 'large-1000-pages.pdf'), format: 'A4', preferCSSPageSize: true })
} else {
  const png = readFileSync(path.join(outDir, 'scan-page.png')).toString('base64')
  await page.setContent(
    `<!doctype html><html><head><style>@page{size:A4;margin:0}body{margin:0}img{width:210mm;height:297mm;display:block;filter:grayscale(1) contrast(1.1)}</style></head><body><img src="data:image/png;base64,${png}"></body></html>`,
    { waitUntil: 'load' },
  )
  await page.pdf({ path: path.join(outDir, 'scanned-image-only.pdf'), format: 'A4', preferCSSPageSize: true })
}

await browser.close()
