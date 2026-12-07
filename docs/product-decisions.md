# Product Decision Log

This log records product decisions that change what FREDL presents to the
reader or treats as learning content, and the technical boundaries that
constrain those decisions. Each entry preserves the reason for the decision,
the evidence available at the time, and the conditions that may justify
revisiting it.

Implementation history belongs in Git. This document records product meaning.

## PD-001: Represent a passage through its verified section and exact PDF page

**Date:** 12 October 2026
**Status:** accepted

### Context

A PDF may expose several page identities. Printed numbering can begin after
the cover and front matter, while a PDF viewer addresses physical pages from
the beginning of the file. An embedded outline may also include navigation
labels such as `Cover` and `Copyright`. These labels help navigate the file but
do not represent knowledge the reader wants to retrieve.

A chapter and section path is more meaningful in the interface than a page
number alone. FREDL still needs the physical PDF page because every retrieved
passage must lead back to an exact source location.

### Decision

- Present the verified chapter and section path as the primary structural
  context for a retrieved passage.
- Preserve the one-based physical PDF page as the exact navigation and
  provenance coordinate.
- Show a printed book page only when its relationship to the physical PDF page
  has been verified.
- Preserve embedded outline entries for extraction audit, but classify
  `Cover` and `Copyright` as non-content. They do not become section metadata
  or become retrieval content merely through the outline. This classification
  does not automatically exclude the corresponding page text from retrieval;
  text eligibility follows the corpus policy in PD-003.
- Treat an outline destination as a page hint. Confirm its heading against
  extracted text and layout before assigning the section to a passage.
- Keep unresolved or ambiguous headings explicit instead of inventing a
  section boundary.

### Evidence

The first active technical book contains 195 embedded outline entries.
Layout-aware matching confirmed all 193 content headings. The remaining two
entries, `Cover` and `Copyright`, describe file navigation rather than learning
content.

The experiment also exposed several PDF-specific cases: headings split across
visual lines, omitted whitespace in extracted text, ligature characters,
chapter markers stored separately from titles, and a heading repeated as the
first word of the following paragraph. Text, font size, and fragment position
were all needed to resolve these cases without guessing.

**Validation update, 15 October 2026:** technical PDF validation now covers
four books. An existing outline without destinations can supply verified
section context when its headings are independently located in the page text
and layout. Unresolved headings remain explicit. This does not establish
support for books without an outline or for all PDF layouts.

### Consequences

- PDF chunks need a verified section path alongside physical-page provenance.
- Reader links use physical PDF pages even when the interface also displays a
  printed page number.
- Outline labels alone are insufficient evidence for retrieval metadata.
- Unsectioned front matter remains searchable under the current experimental
  corpus policy; an outline label alone is not grounds for excluding it.

### Revisit when

Revisit this decision when representative books lack usable outlines, use page
labels that cannot be mapped reliably, or contain meaningful learning content
under a label currently classified as non-content.

## PD-002: Require direct evidence before treating retrieval as an answer

**Date:** 12 October 2026
**Status:** accepted

### Context

Lexical and semantic retrieval always return the closest passages, even when a
book does not answer the question. Similarity scores, score margins, and
agreement between BM25 and MiniLM did not separate answerable questions from
hard negatives in the first private PDF evaluation set.

The local Qwen3-0.6B model correctly classified 13 of 16 answerability cases.
It produced two false refusals and one false acceptance. Qwen3-1.7B, tested
with the same retrieved context and binary prompt, correctly classified 15 of
16 cases after generation was limited to the exact decision label. It accepted
all 12 answerable or partially answerable questions and rejected three of four
unsupported questions.

The remaining failure asked for advantages of React over Vue. The retrieved
passages mentioned React but did not discuss Vue or provide a comparison. The
model treated topic overlap as evidence for a relationship the book did not
state.

Qwen3-4B, quantized to Q4_K_M and served locally through llama.cpp, was then
tested against the same frozen cases, retrieved context, and prompt. Its own
binary decision classified all 16 cases correctly, including the React/Vue
hard negative. It also classified all 17 cases of a second golden-set version
correctly, including a new hard negative that Qwen3-1.7B accepted.

### Decision

- Keep retrieval ranking separate from answerability. A high similarity score
  does not prove that a passage answers the question.
- Use Qwen3-4B Q4_K_M as the current local experimental answerability model.
  It is an evaluated baseline, not a production guarantee. Qwen3-1.7B remains
  the previous baseline for comparison.
- Keep the llama.cpp runtime outside FREDL dependencies during this
  experiment. Adding a model runtime or adapter remains a separate decision.
- Run the answerability baseline with thinking disabled. Use thinking mode
  only as a diagnostic to inspect why the model reached a decision on a
  doubtful case, not as the evaluated configuration.
- Treat both complete and partial source support as answerable. A partial
  answer must preserve its limitation instead of becoming a full claim.
- Return `not found` when passages contain only related terms without the
  requested fact, relationship, comparison, or implementation detail.
- For a comparison, require material evidence about every compared subject and
  an explicit basis for comparison. Mentioning only one subject is not enough.
- Keep answerability output machine-checkable and limited to `ANSWERABLE` or
  `NOT_FOUND` before answer generation begins.
- Keep books, retrieved passages, questions, and evaluation cases local during
  this experiment.

### Evidence

**Historical scope, clarified 15 October 2026:** the results below were
obtained under the earlier single-book corpus and evaluation protocol, before
PDF Tasks 1–5. The original numbers remain historical evidence. They cannot
be directly compared with the pending new baselines, which have not yet been
measured under the current corpus and evaluation contract.

The private evaluation contains 16 questions: 10 completely answerable, two
partially answerable, and four hard negatives. Hybrid retrieval plus adjacent
same-section context covers every labelled evidence unit for the 12 answerable
questions.

With Qwen3-1.7B, the binary answerability experiment reached 93.75% accuracy,
100% answerable acceptance, 75% not-found rejection, and 87.5% balanced
accuracy. An additional relation-specific comparison verifier and an abstract
negative example did not change the remaining React/Vue error. The model still
treated two parallel framework examples as evidence for a comparative claim.
Further prompt tuning on this single case was rejected as golden-set overfit.

With Qwen3-4B Q4_K_M, prompt `pdf-answerability-v1`, temperature 0, thinking
disabled, and a 16K context, the experiment reached 100% accuracy, 100%
answerable acceptance, and 100% not-found rejection, with no false refusals or
false acceptances. The decision was recorded separately for the model, the
deterministic comparison-subject guard, and the comparison verifier. The
model's own decision was already correct for every case; the guard and the
verifier did not change any result. Two consecutive runs produced identical
context and decisions. All 16 cases took about 42 seconds on a 6 GB GPU.

A second golden-set version keeps the 16 original cases unchanged and adds one
hard negative: it asks what a Dockerfile for the book's Express backend should
contain. Docker, containers, Express, and production deployment all occur in
the book, but only for agent sandboxes, backend scaffolding, and general
deployment practice. The label was fixed before any model run. On this
17-case version with five unsupported questions, Qwen3-4B Q4_K_M again reached
100% accuracy with no false refusals or false acceptances, reproduced in two
runs. Qwen3-1.7B, given the identical context, accepted the new hard negative
in two of two runs.

The first formulation of the new case was withdrawn because of a labelling
error. It asked how much AI speeds up senior, mid-level, and junior
developers and was labelled unsupported. A diagnostic run with thinking
enabled exposed a passage the pre-run review had missed: a junior example in
which an endpoint taking a day drops to about an hour. The thinking run itself
still answered `NOT_FOUND` because it misread that example as not tied to a
level, so the reasoning was useful for review, not as a decision. The case
would have been partially answerable, so the model without thinking had
accepted it correctly. The case was replaced before it was used as evidence,
and the withdrawal is recorded with the private evaluation data. Labels are
now reviewed by reading the relevant sections in full rather than by
searching for figure patterns alone.

On the replacement case, thinking mode also returned `NOT_FOUND`, and its
reasoning found no Dockerfile content in any retrieved passage. Thinking
generated about 340 tokens for this decision instead of a single label, and
its reasoning length varied between runs at temperature 0 in an earlier
diagnostic. The model reached the same decision without thinking, which
supports keeping thinking disabled in the baseline.

The 1.7B and 4B results differ in both model size and runtime: the 1.7B model
ran through Transformers, and the 4B model ran quantized through llama.cpp.
The comparison therefore shows a better configuration, not an isolated
effect of model size.

Neither model is validated for automatic production refusal because the
dataset contains only five negative cases from one book. A perfect score on
this set is not evidence of general reliability.

### Consequences

- FREDL needs an answerability stage after retrieval and before grounded answer
  generation.
- False acceptance and false refusal remain separate reported metrics.
- Model size and prompt changes must be compared on the same versioned golden
  set without changing expected labels after seeing a prediction.
- A generated answer cannot mark itself useful or correct. Source support and
  later user feedback remain separate concerns.

### Revisit when

Revisit the model choice or decision rule after the evaluation includes more
books, more unsupported relationships, tables and figures, or when a different
local model materially improves not-found rejection without increasing false
refusals. A larger model should be tested only against the same frozen cases
and reported with both error types. Revisit the runtime boundary before any
production answerability stage depends on llama.cpp.

## PD-003: Keep navigation and repeated boilerplate out of experimental search

**Date:** 15 October 2026
**Status:** accepted for the current experiment

### Context

Navigation can repeat the terms a reader searches for without explaining them.
Repeated boilerplate can similarly compete with substantive passages. Removing
uncertain material, however, risks hiding useful or unique evidence.

### Decision

- Use P2 (`exclude_navigation_and_boilerplate`) as the current experimental
  policy: exclude confidently identified navigation and mask confirmed repeated
  boilerplate in searchable text while preserving original source text.
- Keep uncertain content and unsectioned front matter searchable. A title or
  an extraction warning alone does not justify exclusion.
- Keep this choice reversible. P0 (`all_records`) and P1
  (`exclude_navigation`) remain available for comparison.

### Evidence

Four-book structural diagnostics identified navigation and repeated boilerplate
that affect search inputs. These diagnostics and page-overlap probes are not
human relevance judgments and do not establish improved retrieval quality or
answerability. New baselines remain pending.

### Consequences

Search may omit confidently identified navigation or ignore repeated boilerplate
without deleting the source. Reliability findings remain diagnostic and do not
by themselves suppress content or change its rank.

### Revisit when

Revisit the policy after measured baselines, reviewed relevance judgments, or
new document types expose lost evidence or unreliable classification.

## PD-004: Show the original PDF page when extracted text cannot carry the evidence

**Date:** 15 October 2026
**Status:** accepted requirement; not implemented

### Context

Text extraction can flatten formulas and tables, drop the content of figures
and diagrams, or lose other structure. Retrieval may still locate the right
record or physical page while its extracted text lacks what the reader needs.
Filling that gap with reconstructed content would look like a source quotation
without being one.

### Decision

- FREDL never reconstructs missing source content and presents it as a
  verified quotation. When extracted text is insufficient for a reliable
  answer, FREDL says so and helps the reader inspect the original source.
- **Phase 1, Open in PDF:** offer an action that opens the original local PDF
  at the exact physical page, preserving book identity and physical-page
  provenance. State clearly when the extracted text is insufficient, and never
  claim the original content was verified when only extracted text was read.
- **Phase 2, original source preview:** show a rendered image of the original
  PDF page inside FREDL, later a focused crop around a formula, table or figure
  once reliable coordinates exist. Use the original PDF rendering, never an
  AI-reconstructed image, and let the reader open the full PDF from the
  preview.
- Rendering stays local, like the PDFs themselves.

### Evidence

The multi-book candidate review contains a reviewed formula case: the original
page shows the complete equation, while the extracted text keeps its symbols
but loses exponents, indices and the fraction structure. Its expected outcome
is `extraction_limited`. Retrieval can locate that page, but the extracted text
alone cannot support an exact answer.

### Consequences

Evaluation keeps three questions apart:

1. whether retrieval located the relevant record or physical page;
2. whether the extracted text supplies sufficient evidence for an exact answer;
3. whether the reader can inspect the original page through source navigation.

Source navigation does not change human relevance judgments, does not make
extracted evidence sufficient, and does not change an `extraction_limited`
outcome. This is a future reading-flow feature, not part of the current
multi-book evaluation, and no viewer, renderer or navigation is implemented.

### Revisit when

Revisit the preview design when layout-aware extraction recovers formulas,
tables or figures reliably enough to verify, when crop coordinates prove
unreliable, or when a real reading session shows that page navigation alone
does not let the reader resolve the evidence.

## PD-005: Ask for clarification instead of guessing the user's meaning

**Date:** 15 October 2026
**Status:** accepted for evaluation; product behavior not implemented

### Context

A technical library can give one short question several valid meanings. The
same word can name a software library and an unrelated technique, and a metric
can have several definitions in different books. Choosing one meaning silently
would answer a question the reader may not have asked, and evidence for one
meaning could look like support for another.

Ambiguous intent is a different problem from insufficient evidence. A clear
question can still be only partially supported, unsupported, limited by
extraction, or incomplete in the source itself. Treating either problem as the
other would hide what actually went wrong.

### Decision

- Record what a question means separately from how well the books support it.
  Intent is `answer` or `clarification_required`; evidence sufficiency remains
  the expected outcome.
- Require clarification only when two or more materially different valid
  meanings remain open within the question and its scope. A question that names
  its book, method, figure, table or measurement is treated as scoped.
- When clarification is required, FREDL should ask which meaning the reader
  intends instead of choosing one, and must not merge evidence from different
  meanings into one answer.
- Evaluate each meaning as its own interpretation, with a clarified question,
  expected outcome and evidence.
- Never use clarification to cover missing evidence, and never present
  insufficient evidence as ambiguity.
- Do not infer why the reader asked or what they intend to learn.

### Evidence

An intent-clarity review of the 22 human-approved multi-book candidates
identified two questions with materially different valid interpretations. This
demonstrated the need to evaluate question intent separately from evidence
sufficiency.

The multi-book golden schema version 2 encodes the decision for evaluation.
Each question records its expected behavior, each meaning of an ambiguous
question is an interpretation with its own evidence, interpretations never
share evidence units, and freezing requires a clarified question for every
interpretation. The draft is not frozen, and no retrieval or model run has
measured it.

### Consequences

- Multi-book retrieval metrics are planned per interpretation for ambiguous
  questions and are reported apart from clear questions. They show whether
  evidence for each meaning is found, not whether FREDL asks.
- The planned multi-book answerability scoring keeps ambiguous questions out of
  its primary binary accuracy.
- No implemented FREDL component detects ambiguity or asks a clarifying
  question. Designing and evaluating that behavior is separate future work.

### Revisit when

Revisit this decision when real reading sessions show that clarification
prompts interrupt more than they help, when ambiguous questions become common
enough to need an ordering of readings, or when a component that asks for
clarification is designed and needs its own evaluation contract.

## PD-006: Prefer GPU acceleration for experiments without making CUDA a product dependency

**Recorded:** 17 October 2026 (agreed in discussion; the date of agreement was
not recorded)
**Status:** agreed direction; no implementation

### Context

The first grounded-answer smoke tests ran entirely on the CPU because the
CUDA backend of the external llama.cpp runtime could not load its libraries.
With the GPU active on the same machine, the same prompts took seconds instead
of minutes. Faster runs make research iterations practical, but the
measurements come from one development machine with a dedicated NVIDIA GPU.

### Decision

- Prefer GPU acceleration for current research, because it allows faster
  experimentation.
- CUDA is not a mandatory product dependency.
- CPU-only operation remains a future compatibility and usability
  investigation, after the core mechanisms have been validated.
- Do not generalize GPU results to CPU-only hardware.
- Avoid unnecessary hardware-specific coupling in the architecture.
- This decision approves no CPU optimization and no alternative model.

### Evidence

[Inference Performance Diagnostics](inference-performance-diagnostics.md):
twelve B1 prompts took 81–331 s with CPU-only execution and 2.9–9.0 s of model
time with all layers offloaded to a 6 GB GPU, without prompt-cache reuse. One
run per prompt, one machine, one model and one runtime build. GPU execution
did not resolve the observed answer-behavior problems.

### Consequences

- Performance reports state whether the GPU was used and how offload was
  confirmed.
- GPU timings describe the measured machine only and set no product-wide
  requirement.
- The external runtime and its launch procedure stay outside FREDL
  dependencies, as in
  [PD-002](#pd-002-require-direct-evidence-before-treating-retrieval-as-an-answer).

### Revisit when

Revisit when CPU-only operation is investigated, when a supported runtime
setup is designed, or when a component would need a specific accelerator to
work at all.

## PD-007: Evaluate performance as one user's sequential question workflow

**Recorded:** 17 October 2026 (agreed in discussion; the date of agreement was
not recorded)
**Status:** agreed direction; no implementation

### Context

The inference diagnostics measured model time in isolation. PDF preparation
and retrieval were outside the timed requests, and no product flow yet shows
evidence before the answer. A reader experiences the whole path from asking a
question to inspecting its evidence and answer.

### Decision

- FREDL initially targets a single-user workflow.
- Optimize the experience of one question at a time, not concurrent request
  throughput.
- Measure the complete question-answer workflow, reporting library
  preparation, retrieval, context preparation, inference and validation
  separately.
- Measure time to the first useful retrieved evidence where feasible.
- Set no universal latency thresholds at this stage.
- Use one reproducible reference question for routine performance
  comparisons, and broader evaluation sets when needed.
- Introduce no multi-user infrastructure or concurrency optimization
  prematurely.

### Evidence

[Investigation 1B](inference-performance-diagnostics.md#investigation-1b-gpu-baseline-for-all-twelve-b1-prompts-16-october-2026)
timed model inference only. PDF preparation took about 33 s per experiment
script run, and per-query retrieval latency and time to first useful result
were not measured.

### Consequences

- Performance comparisons report each workflow stage rather than one total.
- The reference question is not yet chosen. When it is, it should come from
  the existing private evaluation set; have fixed retrieved context and a
  fixed prompt identified by hash; have its expected evidence present in that
  context, so that the complete answer path is exercised; be replayable
  sequentially without prompt-cache reuse; and use a prompt length typical of
  routine questions rather than an extreme case. Its text stays private.
- Multi-user use remains the deferred direction described in the
  [retrieval and inference roadmap](retrieval-inference-roadmap.md#possible-multi-user-direction).

### Revisit when

Revisit when concurrent use becomes a product requirement or when measured
workflow stages show that a single reference question no longer represents
routine use.

## PD-008: Treat Qwen3-4B as a baseline and keep model providers replaceable

**Recorded:** 17 October 2026 (agreed in discussion; the date of agreement was
not recorded)
**Status:** agreed direction; the comparison phase and any provider work are
not implemented

### Context

Qwen3-4B Q4_K_M is the current local experimental model
([PD-002](#pd-002-require-direct-evidence-before-treating-retrieval-as-an-answer)).
In the six-question grounded-answer smoke test it omitted citations, answered
without sufficient evidence, did not ask for clarification and once produced a
quotation that occurs in no supplied passage. Faster GPU inference did not
change these behaviors.

### Decision

- Qwen3-4B is the current baseline, not a permanent or exclusive model choice.
- The next research phase compares a small number of alternative LLMs.
- Comparisons preserve equivalent retrieved evidence and evaluation
  conditions.
- Evaluate grounding, citations, quotation fidelity, abstention, clarification
  behavior, latency and resource consumption.
- Prefer local experimentation first, to keep private book data local.
- User-selectable local and remote model providers are a product direction,
  not an approved implementation task.
- Do not tie FREDL conceptually to one LLM family, and avoid hard-coding
  Qwen-specific assumptions into future architecture.
- Any remote provider integration requires explicit privacy and data-transfer
  decisions first. Selected passages or questions sent to such a provider must
  be visible to the user.
- Do not implement a provider abstraction, settings UI or API integrations
  now.

### Evidence

[B1-2 and B1-3](pdf-retrieval-experiments.md#b1-2-qwen3-4b-grounded-answer-smoke-test-16-october-2026)
and the GPU comparison in
[Investigation 1B](inference-performance-diagnostics.md#answer-behavior-gpu-versus-cpu).
These are assistant checks on six questions, not human judgments.

### Consequences

- Candidate models, the evaluation set and acceptance criteria are chosen
  when the comparison phase is planned and approved.
- A model comparison reports each quality and resource dimension separately.
- Books, passages, questions and evaluation cases stay local unless a later
  decision approves a specific data transfer.

### Revisit when

Revisit after the model comparison, or before any remote provider, provider
abstraction or model settings interface is designed.

## PD-009: Evaluate without mandatory manual annotation

**Recorded:** 1 November 2026
**Status:** accepted development strategy; supersedes the mandatory-annotation
plans listed below

### Context

The multi-book evaluation contract can publish retrieval metrics only after a
human label exists for every unit/record binding in each engine's top-10 and
direct context. The B1 pool requires 1,233 such labels, estimated at roughly
28 hours of reading
([B1-1](pdf-retrieval-experiments.md#judgment-readiness)). The Qwen3-4B
versus Phi-4-mini comparison likewise waits for a blind human review of 24
responses
([M2-B](pdf-retrieval-experiments.md#m2-b-controlled-comparison-execution-17-october-2026)).
FREDL is developed by one person. Making this work a prerequisite stops
engineering experiments that do not need it.

### Decision

- Manual relevance annotation is not a required development milestone.
- Completing the remaining 1,233 B1 judgments is not required.
- A frozen, human-labelled Golden Set is not a prerequisite for further
  development.
- A blind human comparison of Qwen3-4B and Phi-4-mini is not required.
- No new large-scale manual labelling task is planned.
- Small qualitative spot checks remain optional and never become a hidden
  prerequisite for continuing development.
- Human curation of questions (selecting, rejecting and composing an
  evaluation query set) remains welcome and is distinct from passage-level
  relevance annotation. A curated query set is not a validated Golden Set.
- Future experiments prefer lightweight, reproducible measurements: retrieval
  overlap and rank changes, query paraphrase stability, latency, CPU, RAM and
  VRAM use, synthetic cases with known provenance, and optional local
  LLM-as-judge runs.
- Every result states its evidence class:
  1. *behavioral diagnostic*: how a system behaves, not whether a result is
     relevant;
  2. *synthetic known-provenance check*: whether a known source is found for
     a query constructed from it; the label is synthetic;
  3. *model judgment*: an opinion of a named, pinned model, not ground truth;
  4. *human judgment*: only when a person explicitly supplied it.
- Synthetic labels and model judgments are never presented as human ground
  truth. Agreement between engines, stability or overlap is never presented as
  evidence that one engine is more relevant.

### Preserved

All existing human judgments (the 29-label anchor pilot, the migrated
single-book judgments and any partial reviews), the draft Golden Set v2, the
B1 pool and worksheets, the judgment, pooling and metrics tools, and all
experiment records remain unchanged and usable. Superseded plans are marked
with a dated note, not removed.

### Superseded plans

- The B1 next action "human labelling of the 1233 required worksheet rows".
- Golden Set freezing as a precondition for retrieval comparisons.
- The M2-B decision step that requires human evaluation before any model
  comparison conclusion.
- The roadmap's judged-subset requirement for preliminary comparisons
  (provisional decision 1 and the evaluation scope of 16 October 2026).

### Consequences

- Retrieval comparisons report behavior and cost, not validated relevance.
  These methods cannot establish retrieval quality.
- A model, configuration or engine may be adopted for further experiments on
  diagnostic grounds, with its assumptions stated; this is not a claim of
  better relevance.
- The existing evaluator still refuses headline metrics without complete
  judgments. Lightweight diagnostics need separate, clearly named tools.
- Product decisions about what a reader sees still require the evidence named
  in their own entries.

### Revisit when

Revisit if a decision cannot responsibly be made without validated relevance,
for example before presenting retrieval quality to other users, or if a
cheaper source of human judgments becomes available.

## PD-010: Preserve questions and let them rest without inferring lost interest

**Recorded:** 5 December 2026
**Status:** accepted product direction; not implemented

### Context

FREDL's learning memory is built around the user's own questions. Manual
prototype 0.8 saves a question with `Why`, lets the user choose a return time,
and records a reaction on return, including `Not interested anymore`, which
sets the internal status `dropped`. This decision uses `no longer interested`
for the intended product state. The product documentation does not yet define
how a question's wording may change, what happens to a question that is never
reopened, or how earlier questions are browsed.

Interests change. A question may stay important for months, matter only during
one project, recur, or be set aside. A resurfacing system that reads silence as
rejection, rewrites the user's words, or brings back a question the user
deliberately set aside would contradict the principle that the question belongs
to the user.

### Decision

#### Wording and context

- The original wording of a question is preserved in full. The user may revise
  their own question; the original and every revision remain in the question's
  history. A model never silently overwrites or rewrites the user's
  formulation.
- The reason behind a question (`why now`) is stored when the user gives it. A
  missing reason is not inferred or generated.
- Learning memory stores compact records with exact source references rather
  than copies of source text. Recovering a source location verified by FREDL is
  distinct from reconstructing the surrounding context. A reconstruction is
  labelled as uncertain and is never presented as the original record.

#### Signals

- Observed events, such as reading time, page navigation, source switching,
  repeated visits, voluntary returns, notes and recorded practical use, are
  stored separately from any inference about interest, understanding or
  usefulness.
- Each event records whether the user acted spontaneously or in response to
  something FREDL showed.
- Explicit feedback takes precedence over inferred preferences. Missing
  feedback is not negative feedback.

#### Resurfacing

- A return the user schedules explicitly is distinct from a resurfacing
  interval FREDL calculates.
- The first version keeps return times that the user selects manually.
- The intended product direction is automatic adaptation of resurfacing
  intervals to the individual user's patterns of returning, under user control.
  This direction is not limited to recommending an interval.
- Automatic adaptation never silently overrides an explicit user decision,
  such as a scheduled return or a question state.
- Visible explanations, manual overrides and a reset of the adaptive schedule
  are acceptable safeguards; their implementation is open.
- A lack of interaction may lower how often a question resurfaces. It is never
  treated as evidence that the user has lost interest.
- Resurfacing priority is separate from preservation. A lower priority never
  removes a question from history or search.

#### Question states

- A question awaiting a return and a question the user explicitly marked
  `no longer interested` are distinct states. Only the user changes a
  question's state.
- Earlier questions in every state remain browsable and searchable.
- Voluntary exploration of earlier questions may inform the future resurfacing
  of dormant questions.
- A question marked `no longer interested` is excluded from automatic
  reactivation unless the user explicitly changes its state.
- When marking a question `no longer interested`, the user may add a reason in
  their own words, for example a rejected assumption, an approach that did not
  work, changed circumstances, or lost interest. The reason is stored verbatim
  with the original question, its context and the decision. If no reason is
  given, it remains unknown; FREDL never supplies one.

### Open implementation decisions

- how dormant questions are selected for resurfacing and how voluntary
  exploration influences that selection;
- how interval adaptation is computed, how much observed behavior it needs
  before it starts, and how its explanations, overrides and reset work;
- how an uncertain context reconstruction is presented;
- how question revisions, states and state-change reasons are stored.

### Preliminary research considerations

These are open scientific questions raised by this decision. They are not
registered research questions, hypotheses or findings, and no study is
planned:

- whether a user's changing intentions can be identified from observed
  behavior at all;
- what information is lost when memory keeps compact records instead of full
  context;
- how to model interests that change over time;
- how adaptive resurfacing changes the behavior it later learns from;
- how relevance, personal usefulness and understanding differ as targets.

### Evidence

These are design commitments that follow from FREDL's product principles and
founder-led use of manual prototype 0.8. They are not measured results. No
evidence yet supports a particular resurfacing method.

### Consequences

- Learning-memory storage needs question revisions, question states, optional
  user-written reasons for a state change, the origin of each signal, and a
  distinction between explicitly scheduled returns and calculated intervals.
- Every resurfacing surface follows these rules. The proposed
  [Thought of the Day](product-direction.md#thought-of-the-day) is a separate
  concept from question resurfacing and follows its own description.
- Manual prototype 0.8 is the reference for manually chosen return times and
  does not implement adaptive resurfacing. In the prototype, editing a
  question overwrites its earlier wording, the `Saved passages` view filters
  questions by `Open`, `Closed` or `All`, and there is no search
  ([prototype v0.8 notes](../prototype/v0.8/README.md#saved-passages-and-questions)).

### Revisit when

Revisit if founder-led use shows that question states, revisions or optional
reasons create friction, or if adaptive resurfacing cannot be made explainable
and correctable.

## PD-011: Build the visual playground as an independent React, TypeScript and Vite application

**Recorded:** 5 December 2026
**Status:** approved direction; the playground is bootstrapped, and the
interface is not implemented. Font hosting revised by PD-012 (6 December 2026).
Notices for bundled third-party code resolved on 6 December 2026; see
[Third-party licence notices](#third-party-licence-notices).

*Implementation status, 6 December 2026 (FE-CORE.5): the "My questions"
page of the playground now captures and stores questions written by the
user. The decision below is unchanged; see "Personal questions in the
playground".*

*Implementation status, 7 December 2026: the page also stores thoughts, edits
and deletes saved records, and remembers a saved-record layout preference. The
"Synthetic examples" section has been removed. The decision below is unchanged;
see "Implementation clarification, 7 December 2026".*

*Implementation status, 7 December 2026 (FE-READING.1 to FE-READING.3): the
playground also renders local PDFs on a temporary technical page; see PD-013.
Its licence notices are described in [PDF viewer notices](#pdf-viewer-notices).
The decision below is unchanged.*

### Context

The colour palette, brand lockup and typography in `docs/design/` need to be
evaluated in a real browser before the production frontend is designed. The
manual prototype tests product hypotheses. It is not a foundation for frontend
code. The repository previously contained no JavaScript tooling. A browser
evaluation must not depend on the Python backend or on private library data.

### Decision

- The visual playground uses React, strict TypeScript and Vite.
- npm is the package manager, and its lockfile is committed.
- The playground lives in an independent root-level `playground/` directory.
  It has no dependency on the Python backend.
- The playground uses synthetic data only.
  *Clarified 6 December 2026 (FE-CORE.5): the playground also stores
  questions that the user writes. Synthetic examples stay in a separate,
  labelled "Synthetic examples" section, are never saved, and are never
  mixed with the user's own questions.*
  *Updated 7 December 2026: the "Synthetic examples" section has been
  removed. The only synthetic content left is the Thought of the Day example,
  which is labelled "Example", is never saved and is never mixed with the
  user's records.*
- GitHub Pages is the future public demo target. The base path is
  configurable, and deployment is a separate step.
- Fonts are hosted locally through Fontsource variable packages for Libre
  Baskerville, Lora and Inter. No third-party font service is used at runtime.
  *Revised 6 December 2026 by PD-012: Libre Baskerville and Lora are now
  served from unmodified official upstream files; Inter stays on Fontsource.*
- Lora is the Cyrillic fallback for Libre Baskerville, which has no Cyrillic
  glyphs.
- The playground is not the production frontend. This decision does not choose
  the production frontend architecture.

### Evidence

Node.js 22 meets the requirements of the current Vite release. Libre
Baskerville's published font files contain no Cyrillic code points. Lora and
Inter cover Latin, extended Latin and Cyrillic. All three fonts are licensed
under the SIL Open Font License 1.1.

### Consequences

- `playground/node_modules/` and `playground/dist/` are ignored by Git.
- Font licence texts are shipped with the playground build.
- Before public deployment, the Reserved Font Name conditions for Libre
  Baskerville and Lora, and the notices for bundled third-party code, must be
  reviewed. The font blockers, including a licence-notice discrepancy for
  Libre Baskerville, are listed under "Public deployment blockers" in
  [Typography](design/typography.md#public-deployment-blockers).
  *6 December 2026: both font blockers are resolved by PD-012. The notices for
  bundled third-party code are still to be reviewed.*
  *Later on 6 December 2026: the notices for bundled third-party code are
  resolved; see [Third-party licence notices](#third-party-licence-notices).*
- Python CI does not build or check the playground.

### Third-party licence notices

*Added 6 December 2026. This resolves the review of notices for bundled
third-party code. It is not a public deployment, and it does not resolve other
requirements for one.*

**Finding.** The source map of a playground build showed that the
distributed JavaScript contains, apart from the playground's own code, only
React 19.3.1, React DOM 19.3.1 and Scheduler 0.28.0 (all MIT, copyright Meta
Platforms, Inc. and affiliates). The build also injects small runtime helpers
from Rolldown 1.3.4, the bundler used by Vite (a CommonJS wrapper and the
module preload polyfill). The minifier removes the `@license` comments of the
React files, and no React licence was shipped. The CSS contains the
`@font-face` rules of `@fontsource-variable/inter` 5.3.0 (SIL Open Font
License 1.1). Development tools under Apache-2.0, MPL-2.0, ISC and
BSD-3-Clause licences are not distributed. No incompatible licence was found.

**Resolution.**

- Vite's built-in `build.license` option is enabled in
  `playground/vite.config.ts`. Every build generates
  `licenses/third-party-code.md`, which contains the full licence text,
  copyright notice and version of each bundled npm dependency: React, React
  DOM, Scheduler and Inter.
- Rolldown's helpers are not an npm dependency of the bundle, so the generator
  does not list them. The two original licence files of the installed Rolldown
  1.3.4 package (`registry.npmjs.org/rolldown/-/rolldown-1.3.4.tgz`, lockfile
  integrity `sha512-p2rq4bfB…6u+2Q==`) are kept, byte for byte, in
  `playground/public/licenses/`:

  | File | Source file in the package | Size | SHA-256 |
  | --- | --- | --- | --- |
  | `rolldown-MIT.txt` | `LICENSE` | 1302 bytes | `23ecfff35a5a2e80d92142f75228912c3b1abc4b5a8337a821ff4397e2f9f734` |
  | `rolldown-THIRD-PARTY-LICENSE.txt` | `THIRD-PARTY-LICENSE` | 28720 bytes | `06ca95d152cebd84d9b67ca6db331a35918fc6a4958f7fb4c6f235a86f74f8e0` |

  The first is Rolldown's MIT License. The second lists the licences of the
  projects Rolldown's code is derived from, including Rollup and esbuild. Both
  files pass the existing pre-commit hooks unchanged and need no hook
  exceptions.

The `licenses/` directory of the current build contains six files:

| File | Covers | Origin |
| --- | --- | --- |
| `third-party-code.md` | React, React DOM, Scheduler, Inter (Fontsource) | Generated by Vite at build time |
| `rolldown-MIT.txt` | Rolldown runtime helpers | Rolldown 1.3.4 package, unchanged |
| `rolldown-THIRD-PARTY-LICENSE.txt` | Projects Rolldown's code is derived from | Rolldown 1.3.4 package, unchanged |
| `inter-OFL.txt` | Inter | Fontsource package, unchanged |
| `libre-baskerville-OFL.txt` | Libre Baskerville | Upstream, unchanged (PD-012) |
| `lora-OFL.txt` | Lora | Upstream, unchanged (PD-012) |

The Inter licence appears both in its own file and in the generated notice.

**Verified for the current build (6 December 2026).** These checks apply to
the lockfile and build tools present on that date:

- Type checking and the default build pass. A build with
  `PLAYGROUND_BASE=/FREDL/` also passes and produces an identical generated
  notice.
- The generated notice has exactly four sections. Each matches the installed
  package version and contains that package's `LICENSE` file verbatim,
  including its copyright line.
- The two Rolldown files and the three font licences are byte-identical in the
  source tree and in both builds. The font licence checksums match
  [Typography](design/typography.md#upstream-file-provenance).
- All six files are served with HTTP status 200 by the Vite preview server
  under the base paths `/` and `/FREDL/`.

**Not guaranteed for future builds.** The generated notice follows the
dependencies that are actually bundled, but the Rolldown files and the font
licences are static copies, and Python CI does not build or check the
playground. When the dependencies, the build tools or the fonts change:

- review the actual bundle composition, for example from a source map, rather
  than relying on the `dependencies` field in `package.json`;
- verify that the generated notice lists every bundled package with its full
  licence, copyright notice and version;
- when the Rolldown version changes, review the code it injects and replace
  both Rolldown licence files with the new package's originals, recording
  their checksums here;
- keep the upstream font licences byte for byte and verify their checksums
  against [Typography](design/typography.md#upstream-file-provenance).

### PDF viewer notices

*Added 7 December 2026 (FE-READING.1 to FE-READING.3, PD-013).*

**Bundled code.** A source-map build shows that the viewer chunk contains
React-PDF 11.1.0, the PDF.js API from `pdfjs-dist` 6.5.438 (`build/pdf.mjs`
and `web/pdf_viewer.mjs`), clsx 2.1.1, dequal 2.0.3, es-toolkit 1.53.2,
make-cancellable-promise 2.0.0, make-event-props 2.0.0, merge-refs 2.0.1,
tiny-invariant 1.3.3 and warning 4.0.3, and the playground's own code. The
main chunk is unchanged in composition: React, React DOM, Scheduler and the
playground's code. The generated `licenses/third-party-code.md` lists exactly
these packages, together with Inter, in 14 sections. React-PDF (© 2017–2026
Wojciech Maj) and the eight small packages are under the MIT License; the
PDF.js API is under the Apache License 2.0 (© Mozilla Foundation).

**Copied at build time.** The PDF.js worker
(`build/pdf.worker.min.mjs`, emitted as `assets/pdf.worker.min-<hash>.mjs`)
and the runtime data are separate files that do not pass through the bundler,
so the generated notice does not cover them. The Vite plugin
`playground/vite/pdfjsRuntimeAssets.ts` copies their licence files, byte for
byte, from the installed `pdfjs-dist` into `licenses/pdfjs-dist/` on every
build.

Which files are shipped is fixed by a complete inventory of the pinned
version, `playground/vite/pdfjsDistInventory.ts`. It lists every file of the
package's `cmaps/`, `standard_fonts/`, `wasm/` and `iccs/` directories as a
shipped asset, a shipped licence file, or a deliberately excluded file with
its reason. The plugin refuses to build, and to start the development server,
when the installed `pdfjs-dist` is not the exact version React-PDF requires,
when two copies are installed, when the installed version is not the one the
inventory describes, when the worker or the PDF.js licence is missing, when a
directory lacks any file of the inventory or holds any file the inventory
does not list, or when the inventory disagrees with the asset groups in
`playground/src/reading/pdfRuntimeAssets.ts`. Every problem is named in one
error. `pdfjs-dist` has no `NOTICE` file.

The complete inventory of the copied licence files for `pdfjs-dist` 6.5.438
(`registry.npmjs.org/pdfjs-dist/-/pdfjs-dist-6.5.438.tgz`, lockfile integrity
`sha512-vg8Pw1x+…boddFxpA==`). Each file is copied from the package path
that follows `licenses/pdfjs-dist/`; for example,
`licenses/pdfjs-dist/wasm/LICENSE_QCMS` comes from `wasm/LICENSE_QCMS`:

| File in the build | Covers | Licence | Size | SHA-256 |
| --- | --- | --- | --- | --- |
| `licenses/pdfjs-dist/LICENSE` | PDF.js API and worker | Apache License 2.0, © Mozilla Foundation | 10174 bytes | `0d542e0c8804e39aa7f37eb00da5a762149dc682d7829451287e11b938e94594` |
| `licenses/pdfjs-dist/cmaps/LICENSE` | CMaps | BSD-3-Clause style, © Adobe Systems | 2080 bytes | `aa92ab5a472974865a96fd4a4e9c13bb41bf6fe1b309cb6b8da48bc9e19839a2` |
| `licenses/pdfjs-dist/iccs/LICENSE` | CMYK ICC profile | CC0 1.0 | 6553 bytes | `286e4fd7b447330b2c88e23890e3cd0a9d38cb398d4a59cb247f578ccbda3213` |
| `licenses/pdfjs-dist/standard_fonts/LICENSE_FOXIT` | Foxit Symbol and Dingbats fonts | BSD-3-Clause style, © PDFium Authors | 1553 bytes | `b578cdd2345840ada550bd12519533812320d5f1d21cf4c1c7e1b1b0a31c98b7` |
| `licenses/pdfjs-dist/wasm/LICENSE_JBIG2` | JBIG2 decoder (PDFium code) | BSD-3-Clause style | 12862 bytes | `9e66b7f1b934a28b37f3bc4dac97915de1674271e79a0a88182a18ed9731b4d1` |
| `licenses/pdfjs-dist/wasm/LICENSE_PDFJS_JBIG2` | JBIG2 decoder (Mozilla build) | Apache License 2.0 | 555 bytes | `aad3cce09842e00e9e11ad5e8fef8cc02fbc3a3768fe2f007443b9cee37aaee5` |
| `licenses/pdfjs-dist/wasm/LICENSE_OPENJPEG` | OpenJPEG decoder (OpenJPEG code) | BSD-2-Clause | 2112 bytes | `a6af136f3e15038a666b61f376612a07d9a4e48cb7c01adbf3e33b3f14ab49b6` |
| `licenses/pdfjs-dist/wasm/LICENSE_PDFJS_OPENJPEG` | OpenJPEG decoder (Mozilla build) | BSD-2-Clause | 1285 bytes | `717fc62da03292dbb4dd0c8280bd4ce7bb8550dcf31d772bc93455fb50313425` |
| `licenses/pdfjs-dist/wasm/LICENSE_QCMS` | qcms colour management (qcms code) | MIT | 1121 bytes | `36d847ae882f6574ebc72f56a4f354e4f104fde4a584373496482e97d52d31bc` |
| `licenses/pdfjs-dist/wasm/LICENSE_PDFJS_QCMS` | qcms colour management (Mozilla build) | MIT | 1036 bytes | `508a77d2e7b51d98adeed32648ad124b7b30241a8e70b2e72c99f92d8e5874d1` |

The worker keeps its own `@licstart` header. The scripting engine (QuickJS),
the decoders for browsers without WebAssembly, the Foxit serif and fixed fonts
and Liberation Sans are not shipped, and neither are their licences.
Liberation Sans stays excluded; the resulting system-font fallback is
described in [PDF viewer integration](pdf-viewer-integration.md#standard-fonts-and-system-font-fallback).

The `licenses/` directory of the build now contains 16 files: the six listed
above under "Third-party licence notices" and the ten in this table.

**Verified for the current build (7 December 2026).**

- Builds with the base paths `/` and `/FREDL/` succeed. All ten copied files
  are byte-identical to the installed package in both builds, and the six
  existing files are unchanged.
- All 175 shipped runtime files (174 data files and the worker) are
  byte-identical to the package.
- A rebuild from the same lockfile produced byte-identical output for both
  base paths.
- Regression tests in `playground/vite/pdfjsRuntimeAssets.test.ts` run the
  plugin's checks against altered copies of the package and of the
  inventory: each missing licence file, the missing worker, each missing named
  asset, a missing or an extra CMap, a renamed CMap, a named asset or licence
  replaced by another file with the file count unchanged, an unexpected file
  in any group, a missing excluded file, a missing directory, a version other
  than the inventory's or React-PDF's, a second `pdfjs-dist`, and an inventory
  that disagrees with the asset groups stop the build. A production build with
  a file removed from the installed package also stops, naming the file.

**Known gaps.**

- The plugin compares file names, not contents, and does not compare
  checksums. A file whose content changes under the same name, including a
  licence text, is copied as it is; the checksums in this table are checked
  only by the update audit below.
- A runtime file lost from a deployment after the build is not reported in
  the viewer.

**When React-PDF or PDF.js is updated.** In addition to the general rules
above:

- update React-PDF and let it bring its exact `pdfjs-dist`; never add
  `pdfjs-dist` directly with a different version;
- run `npm ls pdfjs-dist --all` and confirm a single copy;
- the build stops until `playground/vite/pdfjsDistInventory.ts` describes
  the new version; update it from the new package's `cmaps/`,
  `standard_fonts/`, `wasm/` and `iccs/` directories, and decide for every
  new, renamed or removed file, every new licence file and any changed
  `useSystemFonts` behaviour whether it is shipped or excluded, adjusting the
  asset groups in `src/reading/pdfRuntimeAssets.ts` to match;
- read every licence file in the new package that the build copies, check for
  a new `NOTICE` file, and record the new sizes and SHA-256 values in this
  table;
- review the bundle composition from a source map and confirm that the
  generated notice lists every bundled package;
- repeat the browser verification in `playground/verification/pdf-viewer/`
  for the base paths `/` and `/FREDL/`.

### Personal questions in the playground

*Added 6 December 2026 (FE-CORE.5).*

- The playground stores a user's questions: the original wording verbatim,
  the original language, an optional "Why now?" context and timestamps, in a
  versioned format under the browser storage key
  `fredl.learning-memory.questions`.
- These questions are kept only in the `localStorage` of the current browser
  profile. They are not sent to a server, and there is no export,
  synchronisation or backup.
- The playground remains a design evaluation application. It is not the
  production frontend or a production research application, and its storage
  format is not a production data model.
- Public deployment remains a separate step, and the requirements of this
  decision for it still apply. A public demo must not include private library
  data or anyone's personal questions in the repository or the build, and a
  visitor's questions must stay in that visitor's own browser.

### Implementation clarification, 7 December 2026

*Added 7 December 2026. This records how the decision is implemented. It does
not change the decision or the requirements above.*

- **Thoughts.** The playground also stores the user's thoughts: the original
  wording verbatim, the original language and timestamps, under the browser
  storage key `fredl.learning-memory.thoughts`.
- **Independent formats.** Questions (`fredl.learning-memory.questions`) and
  thoughts are stored separately, each with its own schema version; both are
  currently version 1. Each is validated on its own: damaged data or a newer
  version in one key is reported, left untouched and never written over, and
  it does not block the other category.
- **Editing and deletion.** Editing appends a new version and keeps every
  earlier one; a changed "Why now?" reason is added to a question's context
  history. Deletion is permanent after explicit confirmation, removes the
  record with all its versions, and has no undo.
- **Layout preference.** The saved-record tab layout is remembered under
  `fredl.my-questions.saved-records-layout` (value `tabs`). This is a
  presentation preference, not a learning record: it is stored apart from the
  records, has no schema version, and is never part of them. Deleting records
  does not reset it.
- **Synthetic content.** The separate "Synthetic examples" section has been
  removed. The only synthetic content on the page is the Thought of the Day
  example, labelled "Example", which is never stored.
- **Browser-local limitations.** All records and the preference stay in the
  `localStorage` of the current browser profile. They are not sent to a
  server, and there is no export, synchronisation, backup or undo. Clearing the
  browser's site data deletes them. Saves in several open tabs at almost the
  same moment can overwrite each other, and other tabs do not refresh until
  they are reloaded.
- **Public demo.** The requirements in "Personal questions in the playground"
  apply unchanged to thoughts and to the layout preference: a public demo must
  not include private library data or anyone's personal questions or thoughts
  in the repository or the build, and a visitor's records must stay in that
  visitor's own browser. Deployment remains a separate step and has not been
  made.

### Revisit when

Revisit when the production frontend architecture is chosen, when the
playground needs backend data, or before the first public deployment.

## PD-012: Serve Libre Baskerville and Lora from unmodified upstream files

**Recorded:** 6 December 2026
**Status:** approved; implemented in the visual playground. Revises the font
hosting part of PD-011.

### Context

PD-011 hosted all three fonts through Fontsource variable packages. A licence
audit found that the Fontsource files for Libre Baskerville and Lora are
subsets of the Google Fonts build with reduced name metadata, distributed
under the original font names. Both fonts have Reserved Font Names. Under the
SIL Open Font License 1.1, a subsetted font is a Modified Version, which may
use a Reserved Font Name only with written permission from the copyright
holder. No public permission covering these files was found. The Fontsource
licence file for Libre Baskerville also omits the Reserved Font Name statement
of the upstream `OFL.txt`. Inter has no Reserved Font Name.

### Decision

- Libre Baskerville 2.005 and Lora 3.021 are served from the variable WOFF2
  files published in the copyright holders' repositories, pinned to exact
  commits and verified by SHA-256 checksums.
- These files are not subsetted, converted, instanced or renamed. Each is
  shipped with its upstream `OFL.txt`, byte for byte.
- Inter stays on `@fontsource-variable/inter` 5.3.0.
- The CSS family names, variable weight ranges and the Lora fallback for
  Cyrillic text are unchanged.
- The fonts keep their own SIL Open Font License, independent of FREDL's MIT
  License.

### Evidence

The provenance, checksums and migration checks are recorded in
[Typography](design/typography.md#upstream-file-provenance). Layout is
unchanged within 0.06 pixels at viewport widths of 1400, 1024 and 390 pixels.
Rendering differences are limited to glyph edge anti-aliasing in Lora at
weight 400, whose version changed from 3.008 to 3.021, and in the Libre
Baskerville capital sharp s.

### Consequences

- The playground loads one complete file for each of the two families instead
  of per-script subsets. On a Latin-only page this is about 148 KB instead of
  about 72 KB.
- Updating either font means downloading a new pinned upstream file, recording
  its checksum and repeating the visual comparison.
- The two upstream licence files are excluded, by exact path, from end-of-line
  conversion and whitespace hooks so that they stay identical to upstream.
- The Reserved Font Name and licence-notice blockers for public deployment are
  resolved. The review of notices for bundled third-party code from PD-011
  remains.
  *Later on 6 December 2026: that review is complete; see
  [Third-party licence notices](#third-party-licence-notices) in PD-011.*

### Revisit when

Revisit when the production frontend architecture is chosen, when a font
version is updated, when another font is added, or if a copyright holder
publishes a permission or an official subset that changes the trade-off.

## PD-013: Render original PDF pages in the browser through an isolated viewer boundary

**Recorded:** 7 December 2026
**Status:** approved; implemented as a technical integration in the visual
playground (FE-READING.1 to FE-READING.3). The Reading workspace is not
implemented.

### Context

PD-001 makes the one-based physical PDF page the navigation and provenance
coordinate of a passage. PD-004 requires showing the original page when
extracted text cannot carry the evidence, for example formulas, tables and
figures. The playground (PD-011) had no way to display a PDF. The Reading
workspace, the library, indexing and retrieval are later work and must be able
to build on a viewer without the viewer depending on them.

### Decision

- PDFs are rendered in the browser by React-PDF 11.1.0 on top of Mozilla's
  PDF.js (`pdfjs-dist` 6.5.438). Both are pinned exactly; `pdfjs-dist` is
  taken only through React-PDF, and the build refuses a second copy or a
  different version.
- A reusable `PdfViewer` component renders one page of a local file: the
  original page on a canvas, a selectable text layer and the annotation layer
  for links. It is controlled by its owner (file, physical page number, zoom)
  and has no toolbar.
- The viewer is independent of the domain. It does not know about questions,
  thoughts, storage, the library, retrieval, indexing or a backend. Later work
  connects to it through its props and callbacks.
- A PDF chosen by the user stays in the browser tab. It is read locally and
  handed to the PDF.js worker; it is not uploaded, stored or sent anywhere.
- The PDF.js worker and runtime data (CMaps, Symbol and Dingbats fonts,
  WebAssembly decoders, CMYK profile) are served by the application itself
  under its base path. No CDN or other origin is contacted by the
  application. The build stops unless the installed package's asset
  directories hold exactly the files of a version-specific inventory, so a
  missing, renamed or unexpected file or licence is noticed.
- PDF scripting, XFA and form rendering stay disabled. Links inside a PDF are
  limited to PDF.js's allowed protocols and open only when the user clicks
  them; external links open in a new tab with
  `rel="noopener noreferrer nofollow"`.
- Liberation Sans is not shipped. Non-embedded standard fonts other than
  Symbol and ZapfDingbats use fonts installed on the user's system.
- PDF code is loaded only on demand. Until the Reading workspace exists, the
  only entry is the temporary technical page `?pdf-viewer`, which is not part
  of the navigation.
- Synthetic fixtures and browser checks are kept in
  `playground/verification/pdf-viewer/` with their own isolated
  dependencies. They are run by hand; generated PDFs and screenshots are not
  committed.

### Evidence

Verified on 7 December 2026 in Chrome 153 against production builds with base
paths `/` and `/FREDL/` and against the development server, with synthetic
fixtures only. The My questions page loads no PDF code and still saves a
question. The application made no request outside its origin; the only
off-origin request in the link check was the navigation caused by a user's
click on an external link. Each runtime asset was fetched only by a document
that needs it. Document replacement while loading, closing while loading,
password and invalid files, and 20 rapid replacements ended in the state of
the last file with at most one worker, and none after closing. A
`javascript:` URI, a JavaScript action, a Launch action, a `file:` URI, a
relative URI and a JavaScript open action produced no link and ran nothing.
Regression tests show that an incomplete, altered or conflicting
`pdfjs-dist` stops the build. Details are in [PDF viewer integration](pdf-viewer-integration.md).

### Consequences

- The deployed playground grows from about 1.70 MB to about 5.34 MB, mostly
  the worker (1.27 MB) and CMaps (1.17 MB). The main chunk grows by about
  3 KB; the 653 KB viewer chunk loads only with the viewer.
- Licence notices of PDF.js and its runtime data are copied from the installed
  package at build time; see [PDF viewer notices](#pdf-viewer-notices) in
  PD-011.
- Rendering of PDFs with non-embedded fonts other than Symbol and
  ZapfDingbats depends on fonts installed on the reader's system, and differs
  between machines.
- A runtime file lost from a deployment is not reported in the viewer: the
  affected image or text is missing, and only a console warning appears.
- Relative URIs in PDF links are dropped.
- The text layer is suitable for selection, not as evidence text: formula and
  table structure is lost. Evidence extraction stays with the Python pipeline
  (PD-001 to PD-004).
- JBIG2 images, Firefox, Safari and high-density displays are not verified.
- Every update of React-PDF or PDF.js requires the dependency audit listed in
  PD-011.

### Revisit when

Revisit when the Reading workspace is designed, when the production frontend
architecture is chosen, before the first public deployment, when React-PDF or
PDF.js changes major version, or if scripting, forms, password entry or
Liberation Sans become necessary.
