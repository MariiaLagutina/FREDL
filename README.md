# FREDL

FREDL is a local, evidence-based retrieval system and a research testbed for the
reliability of retrieval evaluation and LLM-based judgements.

**FREDL helps you return not only to what you read, but to why it mattered.**

FREDL is an AI-assisted learning system for technical, scientific, and
educational materials. Its first intended user is its developer, who is
studying programming and AI engineering. The longer-term ambition is to
support learning across other disciplines, subject to future validation.

It is built around the questions that bring someone to a source, why a question
mattered, and what changed after applying an idea. Source-grounded explanations,
verifiable book/page provenance, and inspection of original sources are core
requirements. FREDL is not a general-purpose PDF reader or fiction-reading
application.

> [!IMPORTANT]
> FREDL is a research prototype. A tested PDF ingestion and retrieval
> foundation exists and has been checked on four technical books, but it is not
> yet connected to a complete reading and learning workflow. Retrieval and
> local-model experiments have been run; they record system behavior and do not
> establish retrieval or answer quality. The visual playground has a working
> "My questions" page that stores questions and thoughts in the browser; it is
> not connected to the PDF library or retrieval. The production frontend and
> an adaptive learning memory are not implemented. See
> [Current Project State](#current-project-state).

## Research record

Beyond the product, FREDL is a testbed for a research question: **when can we trust
retrieval results and the way we evaluate them?** All experiments are documented,
including their limitations and open questions:

- **[PDF retrieval experiments](docs/pdf-retrieval-experiments.md)** — research journal
  with configurations, procedures, results and failure analyses.
- **[PDF evaluation design](docs/pdf-evaluation.md)** — evaluation contracts, metric
  policies and the blind human-review workflow.
- **[Inference performance diagnostics](docs/inference-performance-diagnostics.md)**
- **[Research workstream](docs/research/README.md)** — research questions,
  findings, decisions and record conventions.

Key observations so far:

- **LLM judge vs. human assessment (R120).** A local Qwen3-4B judge rated 2,389
  question–record pairs. An interim, partial blinded human review covered 89 pairs;
  denominators differ by metric because some review fields were left blank. Binary
  agreement was 67% (58 of 87) and weighted Cohen's kappa was 0.29 linear / 0.42
  quadratic. These figures describe the judge, not the
  retrievers, and do not validate it as a substitute for human judgments.
- **Retrieval baselines (B1).** BM25, MiniLM and hybrid (RRF) retrieval were run on a
  four-book technical corpus (2,043 searchable records) with a draft golden set and a
  blind judgment pool. A judged baseline is not yet computed, so no retrieval-quality
  metric is claimed.
- **Diagnostics.** 66% of searchable records exceed MiniLM's configured 256-token
  limit, so most semantic embeddings ignore the end of their record, and equal-weight
  RRF does not always preserve a strong lexical hit.
- **Grounded answering (B1-2).** In a six-question smoke test, a local Qwen3-4B model
  answered a multi-book question from prior knowledge when evidence was missing
  instead of abstaining, and answered an ambiguous question for one meaning instead
  of asking for clarification.

Status: early research and development. Results are provisional and are reported with
their limitations.

## Why FREDL

Technical and scientific books are rarely read in a straight line. Sometimes
someone reads an author from cover to cover. More often, a real question leads
to one chapter, one explanation, or one piece of code because a project needs
an answer now.

Months later, the important context is easy to lose:

- Where did this idea come from?
- Why was I looking for it?
- Which project needed it?
- What did I implement?
- Did it work?
- What would I do differently now?

Most reading tools preserve documents, highlights, or completion. FREDL is
designed to preserve the reader's path from a question to an experience.

Its central memory is not an isolated quote. It is the relationship between a
question, **why the question mattered**, the supporting source, and what the
reader later learned from applying it.

## The Product Idea

FREDL is intended to connect two searchable spaces:

1. **The library** — user-provided PDFs, their topics, exact passages, and the
   relationships between explanations in different books.
2. **The learning memory** — the user's questions, reasons, notes, returns,
   decisions, and later reflections.

The long-term experience is designed around a simple loop:

```mermaid
flowchart LR
    Add["Add personal PDFs"] --> Explore["Explore a book and its topics"]
    Explore --> Ask["Ask a real question"]
    Ask --> Compare["Compare grounded passages"]
    Compare --> Save["Save the question and why it matters"]
    Save --> Apply["Use the idea in practice"]
    Apply --> Return["Return to the earlier understanding"]
    Return --> Reflect["Keep, revise, branch, or close the question"]
    Reflect --> Ask
```

The user remains in control. FREDL may retrieve, compare, suggest, and ask, but
only the user decides whether a question is resolved or their understanding has
changed.

## What Returning Means

A return is not a quiz and it is not a generic spaced-repetition card. FREDL
brings back the user's own context:

- the original question;
- why it arose at that moment;
- the book and exact supporting passage;
- what the user previously thought;
- what happened after the idea was applied;
- any new question that grew from it.

The first prototype tests six lightweight reactions:

- still think the same;
- understand it better;
- think differently now;
- want to reread the source;
- found the answer;
- no longer interested.

There are no reading percentages, mandatory streaks, or penalties for not
returning. Different books and subjects need different rhythms. The first
experiment lets the user choose when to return. Automatic adaptation of return
timing to the user's own patterns, under the user's control and without
silently overriding a return they scheduled, is an intended direction that is
not implemented. A question marked `no longer interested` is meant to stay
searchable without coming back on its own, with an optional reason in the
user's own words
([PD-010](docs/product-decisions.md#pd-010-preserve-questions-and-let-them-rest-without-inferring-lost-interest)).

## Current Interface

The current interface is the "My questions" page of the visual playground
(`playground/`), a React, TypeScript and Vite application that runs in the
browser without the Python backend
([PD-011](docs/product-decisions.md#pd-011-build-the-visual-playground-as-an-independent-react-typescript-and-vite-application)).
It is where the frontend is being designed and evaluated. It is not the
production frontend, and it is not yet connected to the PDF library or to
retrieval. The screenshots use synthetic records.

![The My questions workspace with Thought of the Day, saved questions and the Quick capture column](docs/assets/readme/my-questions-workspace.png)

*The workspace: a labelled Thought of the Day example, the user's saved
questions and thoughts, and Quick capture with the thinking-retriever
illustration.*

![The expanded editor for a new question, with Question, Original language and Why now? fields](docs/assets/readme/expanded-question-editor.png)

*The expanded editor keeps the question in the user's own words, its original
language and an optional reason for asking it now.*

![Saved questions and saved thoughts shown as two tabs with their record counts](docs/assets/readme/saved-record-tabs.png)

*When either category holds more than five records, saved questions and
thoughts move into tabs.*

### Implemented

- **Question and thought capture.** Questions and thoughts are captured
  independently, each in a compact editor and an expanded dialog that share
  one draft. A draft is kept when a dialog is closed or a save fails.
- **Original wording and language.** Text is stored exactly as typed, with an
  original language the user chooses. A question can carry an optional
  "Why now?" reason in the user's own words.
- **Versioned editing.** Changing the wording or language of a saved question
  or thought appends a new version and keeps every earlier one. A changed
  "Why now?" reason is added to the question's context history. An unchanged
  edit writes nothing.
- **Confirmed permanent deletion.** Deleting a record requires explicit
  confirmation and removes it with all its versions. There is no undo.
- **Browser-local storage.** Questions and thoughts are kept under separate
  `localStorage` keys, each with its own validated, versioned format. Damaged
  or newer data is reported and never overwritten, and a problem with one
  category does not block the other.
- **Adaptive saved-record layout.** The two categories are stacked while each
  holds at most five records and switch to tabs as soon as either holds more.
  The tab layout is remembered as a separate presentation preference.
- **Keyboard access.** The tabs and the card actions menu follow the standard
  keyboard patterns. A closed dialog returns focus to the control that opened
  it; after a deletion, focus moves to the start of that category.
- **Technical PDF viewer (temporary).** Opening the playground with
  `?pdf-viewer` shows a technical page that opens a PDF chosen from the
  computer and renders one original page at a time with React-PDF and PDF.js:
  page navigation, zoom, a selectable text layer and document links. The file
  stays in the browser tab; it is not uploaded or saved. The page is not
  linked from the navigation and is not the Reading workspace
  ([PDF viewer integration](docs/pdf-viewer-integration.md)).

### Not implemented

- No backend, account or cross-device synchronisation; records stay in the
  current browser profile, with no export or backup.
- No voice capture: the microphone controls are shown as unavailable.
- No automatic translation or text correction.
- The Search navigation entry and the other sections apart from "My questions"
  do nothing; there is no retrieval in this interface.
- No Reading workspace or library: the "Reading" entry does nothing, and the
  temporary PDF viewer does not connect a PDF to questions, thoughts or
  retrieval.
- Thought of the Day is a labelled synthetic example, not one of the user's
  thoughts.
- No resurfacing, topics or sources: these records are not yet an adaptive
  learning memory.
- The interactive public demo on GitHub Pages is planned and not deployed.

A future mobile interface is intended as a separate, capture-oriented
companion for questions, thoughts and, later, voice input, while the desktop
remains the place for reading and research
([product direction](docs/product-direction.md#desktop-and-mobile)). It is not
implemented.

The page layout, colours and typography are recorded in
[`docs/design/`](docs/design/).

## Historical Manual Prototype

The earlier manual prototype, version 0.8, is preserved unchanged in
[`prototype/v0.8/`](prototype/v0.8/README.md). It was a single HTML file built
to test product behaviour before any frontend code existed: a small library,
saved thought cards, `Why` and `Born from`, branching questions, return history,
statistics and export. It is a historical baseline, not the current
interface and not evidence that a feature exists in FREDL.

### Founder-led validation

The prototype is currently tested only by FREDL's founder, using her own books,
questions, and engineering work. The purpose is to learn whether returning to
the original question and its context is genuinely useful before investing in
the complete application.

A positive result will be a signal to continue, not proof that the approach
works for everyone. A negative result will be equally valuable because it can
change the product before the prototype becomes infrastructure. Wider testing
will be considered only after the founder experiment produces evidence worth
carrying forward.

## Current Project State

| Area | Current state |
| --- | --- |
| Product concept | Defined and being refined through use |
| Manual prototype | Version 0.8 in founder-led self-testing; preserved unchanged as a historical baseline in [`prototype/v0.8/`](prototype/v0.8/README.md) |
| Retrieval foundation | Implemented for code, text, and local PDF index records |
| Code and Markdown ingestion | Implemented |
| PDF ingestion and page provenance | Local utilities checked on four text-based technical books; complex layouts have explicit limitations |
| PDF section-aware chunking | Verified headings, outline-without-destinations fallback, unresolved structural status and exact physical-page provenance |
| PDF retrieval evaluation | Historical single-book baselines; multi-book BM25, MiniLM and hybrid runs recorded; retrieval quality not established; human relevance judgments optional since [PD-009](docs/product-decisions.md#pd-009-evaluate-without-mandatory-manual-annotation) |
| Answerability check | Local experimental runner with separate metrics; not part of a product reading flow |
| Multi-book PDF evaluation | Golden contract, import, library-wide retrieval runner, pooling and metrics tooling implemented and tested synthetically; private query sets (22 reviewed candidates, 120 curated questions) and recorded runs; no judged retrieval metrics |
| Grounded-answer and inference research | Six-question smoke test, inference diagnostics and a controlled Qwen3-4B / Phi-4-mini comparison run recorded in [research reports](docs/pdf-retrieval-experiments.md); no model choice or answer-quality conclusion; no grounded PDF answer workflow is implemented |
| Embedding model comparison | Planned next technical work: MiniLM versus BGE small and base ([roadmap](docs/retrieval-inference-roadmap.md#3-embedding-model-alternatives)); not implemented |
| Clarification of ambiguous questions | Evaluation reference only ([PD-005](docs/product-decisions.md#pd-005-ask-for-clarification-instead-of-guessing-the-users-meaning)); not implemented |
| Production frontend | Not implemented |
| PDF viewing in the playground | Technical integration of React-PDF 11.1.0 and PDF.js 6.5.438 on a temporary page (`?pdf-viewer`), loaded on demand and checked with synthetic scientific PDFs ([PDF viewer integration](docs/pdf-viewer-integration.md)); no Reading workspace, library, annotations or source links |
| Visual playground (`playground/`) | Design evaluation application, not the production frontend; the "My questions" page with Quick capture, saved records and paw-print navigation ([Current Interface](#current-interface), [page design](docs/design/my-questions-page.md)); the other navigation sections and Search do nothing |
| Question and thought capture | Implemented in the visual playground: questions and thoughts in their original wording and language, with an optional user-written "Why now?" for questions; versioned editing and confirmed permanent deletion; restored after a reload |
| Learning-memory storage | Immutable question and thought domain models with independent, versioned and validated browser `localStorage` formats; no export, backup or synchronisation; concurrent saves in several tabs can overwrite each other; topics, sources, events and server-side storage not implemented |
| Voice capture, automatic correction and translation | Not implemented |
| Interactive public demo | Planned on GitHub Pages; not deployed |
| Mobile interface | Future direction: a separate capture-oriented interface ([product direction](docs/product-direction.md#desktop-and-mobile)); not implemented |
| Adaptive resurfacing | Intended product direction ([PD-010](docs/product-decisions.md#pd-010-preserve-questions-and-let-them-rest-without-inferring-lost-interest)); not implemented; the prototype uses manually chosen return times |
| Earlier-question history and Thought of the Day | Product concepts ([product direction](docs/product-direction.md#earlier-questions)); not implemented; the playground shows one labelled synthetic Thought of the Day example |
| External model integrations | Future direction; not implemented |

FREDL is also part of its founder's own engineering development. She is using
the prototype to study from technical books while building the retrieval,
memory, and product systems that the project requires. Its portfolio value
comes from that documented work: real decisions, implementation, measurement,
and revision as the evidence changes.

## Retrieval and PDF Foundation Available Today

The repository contains a tested retrieval foundation for code, Markdown,
plain text, and local PDFs. PDF files remain in a user-controlled library
outside the repository. The current pipeline prepares exact, index-neutral PDF
records locally; it does not upload a book or silently send its text to an
external model.

| Capability | Current implementation |
| --- | --- |
| Lexical retrieval | Custom two-field BM25 with bounded reranking |
| Exact evidence | Project-relative paths and character ranges |
| Code ingestion | AST-aware Python chunking |
| Text ingestion | Structure-aware Markdown and plain-text chunking |
| PDF extraction | Physical pages, positioned text, font metadata, and observable page classification |
| PDF reading text | Margin removal preserves raw line separators; cross-page reconstruction keeps source provenance |
| PDF structure | Verified outline matching, layout-supported fallback without destinations, and explicit unresolved boundaries |
| PDF chunking | Section-aware bounded chunks with balanced tails and stable identifiers |
| PDF provenance | Reading-flow ranges plus exact source ranges on every contributing physical page |
| PDF index records | Index-neutral local records with text and structural metadata kept separate |
| PDF retrieval corpus | Reversible P0/P1/P2 policies; navigation exclusion and searchable-text boilerplate masking without altering source records |
| Optional semantic search | Pinned CPU MiniLM embeddings |
| Optional hybrid search | Weighted Reciprocal Rank Fusion for documentation and PDF records |
| PDF evaluation | Canonical ordering, layered fingerprints, manifests, judgment migration, and ranked/context evidence-unit coverage |
| Multi-book evaluation contract | Library corpus with per-book policy; golden schema v2 with OR-of-AND evidence sets and clarification-aware interpretations; per-unit human judgments, blind pools and label-preserving migration; library-wide retrieval runner and multi-book retrieval metrics tooling implemented; metrics require complete human judgments, which are optional |
| PDF neighbor context | Eligible touching records in the same known section interval; equal section titles alone are insufficient |
| Answerability experiment | Binary `ANSWERABLE` / `NOT_FOUND` decision with false refusals and false acceptances reported separately |
| Answer generation | Transformers backend for the code and text pipeline (default `Qwen/Qwen3-0.6B`) with citation validation; PDF model experiments use a separate local llama.cpp server outside FREDL's dependencies |
| Interfaces | Python Fire CLI and local FastAPI server |
| Persistence | Corpus, pipeline, schema, and checksum validation |

Retrieval is evaluated separately from generation. The foundation keeps exact
source text separate from ranking metadata, rejects stale or incompatible
indexes, and treats an invalid generated citation as an error rather than
presenting an unsupported answer. Its earlier benchmark results are not used as
evidence for PDF quality.

PDF workflows use the separate `pdf_*` commands, not the general `index` or
API indexing path. Figures and formulas are not faithfully interpreted; tables,
footnotes and code can lose structure, and some PDFs already contain clipped
source content. Reliability reports expose findings without changing ranking.
See [PDF evaluation and CLI](docs/pdf-evaluation.md) for interfaces and limits.

### First PDF evaluation

The results below are historical, from the earlier corpus and evaluation
protocol. They cannot be directly compared with later multi-book runs after the
PDF extraction, corpus and evaluation-contract changes.

The first PDF evaluation uses one private technical book and 17 real
questions: 10 completely answerable, two partially answerable, and five hard
negatives whose terms appear in the book without supporting the requested
answer. Questions, labels, and book text stay outside the repository.

- Retrieval alone cannot refuse. On the first 16 questions, BM25 and MiniLM
  each found 60.4% of required passages in the top five on average;
  equal-weight hybrid fusion found 77.1%. With adjacent same-section context,
  hybrid retrieval covered every labelled evidence item for the answerable
  questions. No similarity score separated answerable questions from hard
  negatives.
- A separate answerability check therefore decides whether retrieved passages
  actually support an answer. A local Qwen3-4B model (Q4 quantization, run
  through llama.cpp outside FREDL's dependencies) classified all 17 cases
  correctly. Qwen3-1.7B, given the same context, accepted two of the five
  hard negatives as answerable.
- These results come from one book and five negatives. They select an
  experimental baseline; they do not establish general reliability. The
  reasoning and limits are recorded in
  [PD-002](docs/product-decisions.md#pd-002-require-direct-evidence-before-treating-retrieval-as-an-answer).

## Product Principles

- **The question belongs to the user.** A model may suggest that something is
  understood, but it cannot close or rewrite the question without confirmation.
- **Context matters more than collection.** FREDL preserves why a question was
  asked and what happened next, not only what was highlighted.
- **Sources stay visible.** Retrieved evidence must lead back to the exact book
  location. Generated explanations must be visually separate from source text.
- **Feedback is intentional.** A written or spoken reflection is stronger than
  a quick marker; a quick marker is stronger than passive behavior. Time on a
  page never proves attention or understanding.
- **Adaptation stays transparent.** A preference or suggestion should explain
  the events behind it and remain correctable by the user.
- **Learning stays non-linear.** FREDL preserves unchanged ideas, dead ends,
  abandoned questions, and changes of mind without forcing a universal path.
- **Models remain replaceable.** Future external model integrations should be
  selected and connected by the user, with an explicit boundary around the
  context they receive.

## Development Direction

The next work is deliberately narrower than the complete product vision.

### 1. Prepare the embedding model comparison

The PDF evaluation tooling, the multi-book runs and the local-model
comparison are recorded in the [research reports](docs/pdf-retrieval-experiments.md).
Since [PD-009](docs/product-decisions.md#pd-009-evaluate-without-mandatory-manual-annotation), manual relevance annotation is not a required milestone; the
existing judgment tools remain available.

The next technical work, *Embedding Comparison Readiness*, makes the semantic
encoder configurable so the current MiniLM baseline can be compared with
`BAAI/bge-small-en-v1.5` and `BAAI/bge-base-en-v1.5` on the same corpus,
chunking and queries. Planned measurements are ranking overlap and rank
changes, query paraphrase stability, input truncation, latency and resource
use. These are behavioral diagnostics; they do not show which model retrieves
more relevant evidence.

Broader multimodal support, OCR and faithful complex-layout extraction remain
future work. Four-book validation does not establish general PDF compatibility.

### 2. First production user flow

- add a PDF;
- see an overview of the book and its topics;
- ask a question;
- compare exact passages;
- open the original PDF at the exact physical page, and later preview it,
  when extracted text cannot carry a formula, table or figure
  ([PD-004](docs/product-decisions.md#pd-004-show-the-original-pdf-page-when-extracted-text-cannot-carry-the-evidence));
- save the question, its reason, and its source;
- return to it and record what changed.

### 3. Learning memory

- store questions, intents, topics, sources, and events as separate entities;
- keep explicit notes, quick markers, and passive observations distinguishable;
- derive source preferences from events rather than storing an unexplained
  score;
- make every inferred preference visible and correctable.

### 4. Later experiments

- compare explanations from different books;
- test calm, adaptive resurfacing without streaks or engagement pressure;
- explore alternative explanations through examples, diagrams, images, and
  step-by-step reasoning;
- connect user-selected model providers;
- expose selected library and memory capabilities through MCP;
- generate practical exercises from verified context.

These are hypotheses and planned experiments, not release promises.

## Development

FREDL is currently a research repository rather than a finished application.
The Python foundation can be installed and checked locally with Python 3.10 or
later and `uv`.

Install the locked environment:

```bash
make install
```

```bash
make run          # show the CLI
make debug        # run the CLI through pdb
make test         # run pytest
make lint         # run project lint and type checks
make lint-strict  # run flake8 and strict mypy
make clean        # remove local Python check caches
```

The visual playground is a separate npm project and needs Node.js 22:

```bash
cd playground
npm ci
npm run dev        # http://127.0.0.1:5173/
npm test           # run the Vitest unit tests
npm run build      # type-check and build into playground/dist/
```

A build for a GitHub Pages project site sets the base path, for example
`PLAYGROUND_BASE=/FREDL/ npm run build`. Questions and thoughts written in
the playground stay in that browser profile's `localStorage`. The temporary
technical PDF viewer opens at `http://127.0.0.1:5173/?pdf-viewer`. Its
synthetic test PDFs and browser checks are run by hand from
[`playground/verification/pdf-viewer/`](playground/verification/pdf-viewer/README.md).

Optional local Git hooks are defined in `.pre-commit-config.yaml`. They are
not part of the locked environment; install the `pre-commit` tool separately,
then run `pre-commit install --hook-type pre-commit --hook-type pre-push`.
Commits check whitespace, file endings, YAML/TOML, large files, private file
names and flake8; pushes also run `make lint-strict` and `make test`. The
private-file check (`scripts/check_private_files.py`) inspects names and paths
only. It does not detect book text copied into an allowed file.

## Documentation

- [`docs/developer-guide.md`](docs/developer-guide.md) explains setup, tests,
  repository entry points and how experiments are made reproducible.
- [`docs/product-direction.md`](docs/product-direction.md) explains the learning
  problem, the product loop, and the signals FREDL intends to test.
- [`docs/product-decisions.md`](docs/product-decisions.md) records accepted
  product decisions, their evidence, and the conditions for revisiting them.
- [`docs/design/`](docs/design/) records the brand lockup, colour palette,
  typography and the approved "My questions" page layout of the visual
  playground.
- [`docs/pdf-viewer-integration.md`](docs/pdf-viewer-integration.md) records
  the React-PDF integration: dependency choice, PDF.js worker and runtime
  assets, licences, verification with synthetic scientific PDFs, measured
  sizes, limitations and future integration questions.
- [`docs/technical-foundation.md`](docs/technical-foundation.md) records which
  parts of the current retrieval code are reusable and what PDF support must
  prove next.
- [`docs/pdf-evaluation.md`](docs/pdf-evaluation.md) describes the existing
  single-book evaluation utilities, CLI commands, the multi-book golden and
  relevance-judgment contract, and the work not yet measured.
- [`docs/retrieval-inference-roadmap.md`](docs/retrieval-inference-roadmap.md)
  lists retrieval and inference investigations, which are proposed until
  separately approved, and how their results are decided.
- [`docs/pdf-retrieval-experiments.md`](docs/pdf-retrieval-experiments.md) and
  [`docs/inference-performance-diagnostics.md`](docs/inference-performance-diagnostics.md)
  record the multi-book retrieval runs, the local grounded-answer smoke test
  and the inference performance diagnosis as aggregate results.

## Verification

CI runs the quality gates on Python 3.10 for every pull request and push to
`main`. The suite has also been run locally on Python 3.13. The supported
checks are:

```text
make test
make lint
make lint-strict
```

The local test run reports one third-party deprecation warning from Starlette's
AnyIO compatibility alias.

## License

FREDL is available under the [MIT License](LICENSE).

The fonts used by the visual playground are third-party software under the SIL
Open Font License 1.1, not the MIT License: Libre Baskerville and Lora in
`playground/public/fonts/`, and Inter through the `@fontsource-variable/inter`
package. Their licence texts are in `playground/public/licenses/`.

PDF viewing is powered by React-PDF by Wojciech Maj, built on Mozilla's PDF.js.
React-PDF is available under the MIT License and PDF.js under the Apache
License 2.0. A playground build lists the licences of all bundled npm code in
`licenses/third-party-code.md` and ships the licences of the PDF.js worker,
character maps, fonts, image decoders and colour profile in
`licenses/pdfjs-dist/`.
