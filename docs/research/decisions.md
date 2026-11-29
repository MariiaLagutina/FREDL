# Research Decisions

This log records decisions about how research is organized, directed, and
conducted. Decisions are not scientific findings; findings are kept in
[findings.md](findings.md). Product decisions (`PD-nnn`) remain in
[product-decisions.md](../product-decisions.md) and are not changed by
entries here.

Each entry states its kind (`organizational`, `direction`, or
`methodological`), status (`accepted` or `superseded`), context, decision,
alternatives considered, and consequences. An entry is not rewritten; a later
entry supersedes it and links back.

## RD-001: Establish research as an independent workstream

- **Kind:** organizational
- **Status:** accepted
- **Recorded:** 29 November 2026
- **Classification:** an organizational research decision, not a scientific
  finding.

### Context

Earlier experiments (B1, B1-2, B1-3, M1, M2-A, M2-B, R120, and
Investigations 1, 1A, and 1B) were planned and recorded inside the product
phase for technical PDFs. Their records already separate observations,
limitations, and open questions, but there was no common place for research
questions, hypotheses, protocols, and their relationships, and no explicit
separation between scientific investigation, product development, and
engineering optimization.

### Decision

Scientific research is organized as an independent workstream alongside
product development and engineering, with FREDL as its initial experimental
platform. Its principles:

1. **Independence from product phases.** Research is not subordinate to the
   product phases and does not advance, close, or reorder them. It may
   investigate approaches outside the current FREDL architecture, isolated
   from production code and without implicitly overriding existing product
   decisions. A result informs the product only through a separate review and
   decision.
2. **Public scientific documentation.** Research questions, hypotheses,
   protocols, findings, rejected hypotheses, negative results, and unresolved
   problems are documented publicly in `docs/research/`, each with its status
   and limitations. Internal working notes and private material stay outside
   the repository.
3. **Evidence classes.** The evidence classes of
   [PD-009](../product-decisions.md#pd-009-evaluate-without-mandatory-manual-annotation)
   are reused; no competing terminology is introduced.
4. **Annotation boundary.** Research progress does not depend on mandatory
   large-scale manual annotation. Studies with human judgments remain possible
   when scientifically justified and voluntarily agreed to by the researcher.
5. **Exploratory and confirmatory research.** Exploratory work allows
   curiosity-driven investigation and small diagnostic checks without
   unnecessary procedure. Confirmatory experiments require a dated, approved
   protocol with predefined conditions and criteria, and document deviations.
6. **Verification and reproducibility.** Literature references are verifiable
   and state what was consulted. Records state whether they support
   environment or independent reproducibility.
7. **Approval checkpoints.** Changes of direction or methodology, dataset or
   label changes, resource-intensive runs, new dependencies or models, and
   publication require the researcher's explicit approval.
8. **Revisability.** Questions, hypotheses, and interpretations remain
   revisable. Negative and inconclusive results are valuable outcomes, and
   historical records are referenced, not rewritten.

### Alternatives considered

- **Keep research inside the technical product phase.** Rejected: research
  questions would remain subordinate to product milestones, and a scientific
  result could be read as phase progress.
- **Keep research records private.** Rejected: public records make the work
  traceable and reviewable. Private material stays private through the
  aggregate-only reporting rule.
- **Combine findings and decisions with the overview.** Rejected: scientific
  findings and organizational or methodological decisions serve different
  purposes and are kept in separate registers.

### Consequences

- `docs/research/` holds the research registers and templates; record
  directories are created when first needed.
- Existing research records keep their identifiers, statuses, and limitations
  and are referenced from the new registers.
- The planned embedding-comparison work is split: its engineering preparation
  stays in the product roadmap, and the comparison itself will be designed as
  a separate research investigation. That design is not yet approved.
- Where isolated research code lives is decided when the first experiment is
  designed.
- Initial research questions RQ-001 to RQ-004 are recorded as `proposed`.
