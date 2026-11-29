# Research Questions

> **Status (29 November 2026):** all questions are `proposed`. They are
> starting points, not an approved or exhaustive research agenda, and they are
> not prioritized. Their formulation, scope, terminology, and scientific
> relevance will be reviewed through literature analysis and further
> investigation. No hypotheses or experimental designs are attached yet.

Statuses and record relationships are defined in [README.md](README.md).
Changes to a question are added to its history; earlier wording is kept.

| ID | Short title | Status |
| --- | --- | --- |
| [RQ-001](#rq-001-reliability-of-llm-based-evaluation) | Reliability of LLM-based evaluation | `proposed` |
| [RQ-002](#rq-002-evidence-sufficiency-and-grounded-answering) | Evidence sufficiency and grounded answering | `proposed` |
| [RQ-003](#rq-003-validity-of-retrieval-evaluation-without-validated-relevance-labels) | Validity of retrieval evaluation without validated relevance labels | `proposed` |
| [RQ-004](#rq-004-information-loss-and-representation-reliability) | Information loss and representation reliability | `proposed` |

## RQ-001: Reliability of LLM-based evaluation

**Question:** Under what conditions can LLM-based judgments provide reliable
evidence of retrieval relevance?

- **Status:** `proposed`
- **Opened:** 29 November 2026
- **Related historical records:**
  [R120](../pdf-retrieval-experiments.md#r120-120-question-retrieval-pool-and-local-model-judge-18-october-2026),
  [PD-009](../product-decisions.md#pd-009-evaluate-without-mandatory-manual-annotation)
- **Hypotheses, investigations, findings:** none

**History:**

- 29 November 2026: proposed.

## RQ-002: Evidence sufficiency and grounded answering

**Question:** How reliably can language models distinguish sufficient,
insufficient, and ambiguous evidence when generating grounded answers?

- **Status:** `proposed`
- **Opened:** 29 November 2026
- **Related historical records:**
  [B1-2](../pdf-retrieval-experiments.md#b1-2-qwen3-4b-grounded-answer-smoke-test-16-october-2026),
  [B1-3](../pdf-retrieval-experiments.md#b1-3-qwen3-4b-with-hybrid-top-5-versus-top-10-16-october-2026),
  M2-B ([preparation](../pdf-retrieval-experiments.md#m2-b-controlled-comparison-preparation-17-october-2026),
  [execution](../pdf-retrieval-experiments.md#m2-b-controlled-comparison-execution-17-october-2026)),
  [PD-002](../product-decisions.md#pd-002-require-direct-evidence-before-treating-retrieval-as-an-answer),
  [PD-005](../product-decisions.md#pd-005-ask-for-clarification-instead-of-guessing-the-users-meaning)
- **Hypotheses, investigations, findings:** none

**History:**

- 29 November 2026: proposed.

## RQ-003: Validity of retrieval evaluation without validated relevance labels

**Question:** Which properties of retrieval systems can be validly assessed
without human-validated relevance judgments, and what are the limits of such
assessments?

- **Status:** `proposed`
- **Opened:** 29 November 2026
- **Related historical records:**
  [B1](../pdf-retrieval-experiments.md#b1-multi-book-retrieval-baseline-16-october-2026),
  [PD-009](../product-decisions.md#pd-009-evaluate-without-mandatory-manual-annotation)
- **Hypotheses, investigations, findings:** none

**History:**

- 29 November 2026: proposed.

## RQ-004: Information loss and representation reliability

**Question:** How do information loss and representation choices affect the
reliability of evidence retrieval?

- **Status:** `proposed`
- **Opened:** 29 November 2026
- **Scope note:** a preliminary question, potentially connected to future
  embedding, chunking, and representation investigations.
- **Related historical records:**
  [B1 MiniLM truncation diagnostic](../pdf-retrieval-experiments.md#preliminary-failure-analysis),
  [historical embedding comparison roadmap](../retrieval-inference-roadmap.md#3-embedding-model-alternatives)
- **Motivation:** in B1, 1,346 of 2,043 eligible records exceeded MiniLM's
  256-word-piece input limit, so their embeddings did not represent the end of
  the record. This behavioral diagnostic motivates the question. It does not,
  by itself, establish that truncation reduces retrieval relevance or evidence
  sufficiency.
- **Hypotheses, investigations, findings:** none

**History:**

- 29 November 2026: proposed.
- 29 November 2026: historical records and motivation added; status
  unchanged.
