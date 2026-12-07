# Product Direction

FREDL is an AI-assisted learning system for technical, scientific, and
educational materials. It is not a general-purpose PDF reader or a
fiction-reading application. Its first intended user is its developer, who is
studying programming and AI engineering. Supporting learning across other
disciplines is a longer-term ambition that requires future validation.

Source-grounded explanations, verifiable book/page provenance, and the ability
to inspect original sources are core product requirements; how the original
page is shown when extracted text falls short is recorded in
[PD-004](product-decisions.md#pd-004-show-the-original-pdf-page-when-extracted-text-cannot-carry-the-evidence).
Personal learning memory and broader multimodal document support remain future
product work; the current PDF utilities do not implement the complete learning
flow.

## The problem FREDL is exploring

People who learn from technical and scientific books often collect more PDFs
than they can read. The collection itself is not the failure. A book may be
useful for one urgent question, one project decision, or one explanation, and
there may be no reason to read it from beginning to end.

The harder problem appears later. The reader remembers an idea but forgets
where it came from, why it mattered, what they tried, and whether the result was
useful. Highlights preserve source text. They rarely preserve the reader's
reason for looking, the project around the question, or the way their
understanding changed.

FREDL explores whether a learning tool can preserve that personal path and
bring it back at a useful moment without creating guilt, streaks, or a rigid
reading plan.

## The learning object

FREDL treats a question as more than a search string. A useful learning record
connects:

- the question in the reader's own words;
- why it arose;
- the book, page, and passage that informed it;
- a note, voice reflection, code fragment, or quick reaction;
- the project or practical situation in which the idea was used;
- a later return and what changed after it.

The product should show the reader's own thoughts more prominently than copied
quotes. Source passages remain available as evidence and context.

## Two retrieval spaces

FREDL needs two related retrieval systems.

The first searches the user's PDFs. It must find relevant passages, preserve
page-level provenance, and allow explanations from several books to be
compared. The user supplies the documents and controls which model, if any,
receives their content.

The second searches the user's learning memory. It returns earlier questions,
reasons, notes, decisions, attempts, and follow-up questions. It should retain
short records of what mattered rather than copying entire books into memory.

## Model choice

FREDL is local-first and designed initially for one person working through a
personal library one question at a time
([PD-007](product-decisions.md#pd-007-evaluate-performance-as-one-users-sequential-question-workflow)).
Its value lies in grounded, inspectable answers rather than fluent ones, so it
should not be tied to one model family. A user may later choose the model
provider: a locally hosted model, a local inference service, or a remote
API-based model. A remote provider would receive selected passages or
questions from the user's device, so that transfer must be visible to the
user and requires a deliberate product and privacy decision first.

This is a future capability. FREDL currently uses one local experimental model
and has no provider choice or remote integration; the agreed boundaries are
recorded in
[PD-006](product-decisions.md#pd-006-prefer-gpu-acceleration-for-experiments-without-making-cuda-a-product-dependency)
and
[PD-008](product-decisions.md#pd-008-treat-qwen3-4b-as-a-baseline-and-keep-model-providers-replaceable).

## Feedback and evidence

Signals do not have equal meaning. FREDL should prefer them in this order:

1. a written or spoken reflection;
2. an explicit quick action;
3. a return to a suggested book, passage, or question;
4. passive interaction such as scrolling or time on a page.

Passive behavior is weak evidence. Time on a page may mean careful reading, a
break, or distraction. FREDL should keep the observed event separate from any
inference and let the user correct inferred preferences.

Useful quick actions may include:

- return later;
- understood;
- concept unclear;
- interesting;
- find another explanation;
- this source does not suit me.

Repeated negative feedback about a source may reduce how often it is suggested,
while still allowing it to appear when it contains uniquely relevant evidence.

## When a concept is unclear

An unclear concept should open choices rather than a single forced answer. The
reader may ask for another book, a simpler explanation, a concrete example, a
diagram, a step-by-step path, or a later return after an easier prerequisite.

FREDL may learn which explanation style the reader often chooses and make that
option more prominent. Other options must remain easy to reach, especially when
the preferred style did not help. New external sources require the reader's
explicit choice.

## Resurfacing

The first version lets the reader choose when to return. The intended direction
is for FREDL to adapt resurfacing intervals automatically to each reader's own
patterns of returning, by book, topic and question, under the reader's control.
This is not implemented. Interests change: a question may stay important,
matter only for one project, recur, or be set aside. A universal schedule is
unlikely to fit every book or every kind of learning. The rules for explicitly
scheduled returns, missing interaction and question states are recorded in
[PD-010](product-decisions.md#pd-010-preserve-questions-and-let-them-rest-without-inferring-lost-interest).

The interface should make resurfacing calm and dismissible. A retriever helper
may offer one earlier thought or question in a side area. Closing it, continuing
to read, asking another question, opening another source, or returning to the
original passage are ambiguous interaction signals, not automatic evidence of
usefulness. Their meaning requires combined evidence and explicit feedback.
FREDL should not ask for a rating after every explanation.

## Earlier questions

*Accepted product direction; not implemented.*

Earlier questions remain available to browse and search whether or not they
are currently resurfacing, including questions the reader has marked
`no longer interested`. How questions keep their original wording, change
state, and record an optional reason in the reader's own words is recorded in
[PD-010](product-decisions.md#pd-010-preserve-questions-and-let-them-rest-without-inferring-lost-interest).

Browsing earlier questions voluntarily may later help decide which dormant
questions to bring back. How that selection works is an open design question.

## Thought of the Day

*Product concept; not implemented and not part of the manual prototype. The
visual playground shows one labelled synthetic example of how it may look; it
is not chosen from the reader's thoughts.*

Thought of the Day offers one of the reader's own earlier thoughts as an
opportunity for spontaneous reflection, not an obligation to return. It is a
separate concept from question resurfacing and from the retriever helper,
although it may later share an interface area or retrieval infrastructure with
them.

- The preview starts at the beginning of the original thought in the reader's
  own words. It is not a quotation taken from another part of the thought, a
  generated summary or a rewritten excerpt.
- The preview occupies a small area and does not interrupt reading or other
  work.
- The reader can expand it to the complete original record and its related
  questions, sources, context and later reflections.
- At most one thought appears per day during normal use of the application.
  There are no notifications, required actions or feedback requests.
- Its daily availability is independent of question resurfacing intervals.
- A thought that is not opened is not evidence of lost interest.

How a thought is chosen is an open design question.

## Desktop and mobile

*Direction only; no mobile interface is implemented or planned in detail.*

The desktop remains FREDL's primary environment. Retrieving scientific and
technical literature, reading PDFs and comparing sources, and deeper research
work need the space and attention of a desktop workspace.

A future mobile experience is intended as a separate, capture-oriented
interface, not a responsive reproduction of the desktop reading workspace. Its
purpose is to catch what arises away from the desk:

- capturing questions;
- capturing thoughts;
- later, voice input for both.

Captured records would then be available for deeper work on the desktop. That
requires cross-device synchronisation, which is future work: the current
playground keeps records only in one browser profile.

## Current validation boundary

The founder is the first user. The immediate goal is to learn whether the
question-and-context loop helps with real engineering study and project work.
The prototype is evidence only about that use. Broader claims require broader
testing later.

Technical PDF validation covers four books, with known extraction and layout
limitations. Recorded retrieval and local-model experiments describe system
behavior; they do not establish cross-book retrieval quality, answerability or
the usefulness of the full learning loop. Manual relevance annotation is not a
required milestone
([PD-009](product-decisions.md#pd-009-evaluate-without-mandatory-manual-annotation)).
The current capabilities and their limits are summarized in the
[README](../README.md#current-project-state) and described in
[Technical Foundation](technical-foundation.md).

The contract records what a question means separately from how well the books
support it. When a question has several materially different meanings, FREDL
should ask which one the reader intends instead of guessing, as recorded in
[PD-005](product-decisions.md#pd-005-ask-for-clarification-instead-of-guessing-the-users-meaning).
This is an evaluation reference; FREDL does not yet ask for clarification.
