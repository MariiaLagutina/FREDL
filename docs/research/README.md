# FREDL Research

FREDL is a personal learning and engineering project and a testbed for a
research question stated in the [project README](../../README.md#research-record):
**when can we trust retrieval results and the way we evaluate them?**

This directory organizes that research as an independent workstream alongside
product development and engineering. Research does not advance, close, or
reorder product phases, and a research result changes the product only through
a separate, explicit decision.

> **Status (29 November 2026):** organization only. The research questions
> below are proposed starting points, not an approved agenda. No hypotheses,
> experimental designs, or new findings are recorded yet.

## Contents

| File | Purpose |
| --- | --- |
| [questions.md](questions.md) | Register of research questions (`RQ-nnn`) |
| [findings.md](findings.md) | Register of findings (`F-nnn`), each with its type, status, and source |
| [decisions.md](decisions.md) | Log of research decisions (`RD-nnn`) about organization, direction, and method |
| [literature.md](literature.md) | Register of literature (`L-nnn`) with verification details |
| [templates/](templates/) | Templates for hypotheses, exploratory investigations, confirmatory protocols, and literature reviews |

Directories for individual records (`hypotheses/`, `investigations/`,
`experiments/`, `reviews/`) are created when their first record is needed.

## Record types and relationships

| Record | ID | Location |
| --- | --- | --- |
| Research question | `RQ-nnn` | [questions.md](questions.md) |
| Hypothesis | `H-nnn` | `hypotheses/H-nnn.md` |
| Exploratory investigation | `EX-nnn` | `investigations/EX-nnn.md` |
| Confirmatory experiment | `CE-nnn` | `experiments/CE-nnn.md` |
| Literature review | `LR-nnn` | `reviews/LR-nnn.md` |
| Literature entry | `L-nnn` | [literature.md](literature.md) |
| Finding | `F-nnn` | [findings.md](findings.md) |
| Research decision | `RD-nnn` | [decisions.md](decisions.md) |

Research is iterative, not a fixed pipeline. Relationships are many-to-many
where scientifically appropriate:

- An exploratory investigation may start from a research question or from an
  observed phenomenon, with or without a hypothesis.
- Literature reviews, exploratory investigations, theoretical reasoning, and
  unexpected findings may each produce new research questions or hypotheses.
- A hypothesis may address several questions, and a question may have several
  competing hypotheses.
- A confirmatory experiment must reference an explicitly formulated hypothesis
  and an approved protocol.
- A finding always cites the record or records it comes from.

Product decisions (`PD-nnn`) stay in
[product-decisions.md](../product-decisions.md). Research decisions (`RD-nnn`)
do not change them.

## Conventions

### Claims

Records distinguish substantive scientific claims, observations, hypotheses,
empirical findings, theoretical arguments, literature-derived statements, and
interpretations. Uncertainty, limitations, alternative explanations, and
possible sources of bias are stated where they apply.

### Evidence classes

Every empirical result names its evidence class as defined in
[PD-009](../product-decisions.md#pd-009-evaluate-without-mandatory-manual-annotation):
behavioral diagnostic, synthetic known-provenance check, model judgment, or
human judgment. No other evidence classes are used. Synthetic labels and model
judgments are never presented as human ground truth, and agreement, stability,
or overlap is never presented as evidence of relevance.

Research does not depend on mandatory large-scale manual annotation. A study
that uses human judgments is possible when it is scientifically justified, its
workload is stated in advance, and the researcher explicitly agrees to it.

### Exploratory and confirmatory research

Every study is labelled before it runs.

- **Exploratory** investigations support curiosity-driven work, small
  diagnostic checks, and hypothesis generation. They need no formal protocol,
  only a minimum record. Their results are exploratory observations, never
  confirmation.
- **Confirmatory** experiments test a stated hypothesis under a dated,
  approved protocol written before execution. The approved protocol is not
  edited; deviations are added as dated amendments with their reason and
  possible effect.
- A hypothesis generated from certain data is not confirmed by the same data.
  When inputs are reused, the record states this limitation.

### Reproducibility

Every experimental record states the level it supports:

- **environment reproducibility:** rerunnable in the original research
  environment from preserved artifacts (scripts, configuration, inputs,
  environment), including artifacts that are not public;
- **independent reproducibility:** rerunnable by others from public artifacts.

Records list the artifacts that are not public and note any artifact that was
not preserved. Code commits, model identifiers with pinned revisions, software
versions, configurations, seeds, and input fingerprints are recorded where
they apply.

### Privacy

Private book text, questions, model answers, and paths are not published. As
in the [PDF retrieval experiments](../pdf-retrieval-experiments.md), results
from private material are reported as aggregate counts.

### Literature

References carry a verifiable identifier (DOI, arXiv identifier, or stable URL
to the primary source) and state what was consulted: full text, sections,
abstract, or a secondary description. Unverified references are marked as
such. Novelty is not claimed without a literature review of stated scope.

### History

Records are not rewritten. Corrections, reinterpretations, and status changes
are added as dated entries. Rejected hypotheses, negative and inconclusive
results, and unsuccessful experiments are kept.

## Status vocabulary

| Record | Statuses |
| --- | --- |
| Research question | `proposed`, `active`, `parked`, `provisionally answered`, `retired` |
| Hypothesis | `proposed`, `under investigation`, `supported`, `not supported`, `inconclusive`, `revised`, `withdrawn` |
| Exploratory investigation | `planned`, `open`, `closed` |
| Confirmatory experiment | `draft`, `approved`, `running`, `analysed`, `closed`, `abandoned` |
| Finding | see [findings.md](findings.md#status) |
| Research decision | `accepted`, `superseded` |

`supported` and `not supported` always refer to the stated conditions and
evidence of the cited records, never to universal validity.

## Historical records

Research carried out before this organization keeps its original identifiers
and documents. It is referenced, not rewritten or copied:

- [PDF retrieval experiments](../pdf-retrieval-experiments.md): B1, B1-2, B1-3,
  M2-A, M2-B, and R120.
- [Retrieval and inference roadmap](../retrieval-inference-roadmap.md#m1-select-alternative-local-models):
  M1 model selection.
- [Inference performance diagnostics](../inference-performance-diagnostics.md):
  Investigations 1, 1A, and 1B.
- [PDF evaluation design](../pdf-evaluation.md): evaluation contracts and
  metric policies.
- [Product decisions](../product-decisions.md): PD-001 to PD-009.

Their statuses and limitations are the ones stated in those documents.
