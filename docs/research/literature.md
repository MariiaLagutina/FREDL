# Literature Register

> **Status (30 November 2026):** one entry (L-001).

This register lists literature cited by research records. Syntheses and
critical discussion belong in literature reviews (`reviews/LR-nnn.md`, from
the [template](templates/literature-review.md)); conclusions drawn from
literature are recorded in [findings.md](findings.md) with the type
`literature-derived`.

## Rules

- Each entry has a verifiable identifier: DOI, arXiv identifier, or a stable
  URL to the primary source.
- The identifier is checked against the title and authors, and the check is
  dated.
- **Consulted** states what was actually read: `full text`, `sections <list>`,
  `abstract`, or `secondary: <source>`. A record cites a claim only at the
  level that was consulted.
- An entry that cannot be verified is marked `unverified` and is not used as
  support for a claim.
- Entries are not deleted. A wrong or withdrawn entry is marked with a dated
  note.

## Entry format

| ID | Reference | Identifier | Consulted | Verified | Related records | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| L-nnn | Authors (year). Title. Venue. | DOI / arXiv / URL | full text | yyyy-mm-dd | RQ-nnn, LR-nnn | |

## Related sources outside this register

Model cards, licenses, and runtime documentation checked for earlier model
selection are listed in
[M1 public sources](../retrieval-inference-roadmap.md#m1-public-sources).
They are technical documentation, not scientific literature, and are not
copied here.

## Entries

| ID | Reference | Identifier | Consulted | Verified | Related records | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| L-001 | Bruch, S., Gai, S., Ingber, A. An Analysis of Fusion Functions for Hybrid Retrieval. ACM Transactions on Information Systems 42(1), Article 20, pp. 20:1–20:35 (2024); online 18 August 2023, issue dated January 2024. Preprint: arXiv 2210.11934, v1 21 October 2022, v2 4 May 2023. | DOI [10.1145/3596512](https://doi.org/10.1145/3596512); arXiv [2210.11934v2](https://arxiv.org/abs/2210.11934v2) | arXiv v2: sections 1–7 full text and Table 2 values; appendices A–D and Tables 3–4 values not read. The ACM version was not read. | 2026-11-30 | RQ-003, RQ-004, [LR-001](reviews/LR-001.md) | Metadata checked on 2026-11-30: the arXiv page (title, authors, DOI, v2 date); Crossref and OpenAlex for the DOI (title, authors, journal, volume 42, issue 1, pages 1–35, online 2023-08-18, print 2024-01-31). Article number 20 and pages 20:1–20:35 checked on 2026-11-30 in the IR Anthology record [DBLP:journals/tois/BruchGI24](https://ir.webis.de/anthology/publications/rec%2Bjournals%2Btois%2BBruchGI24), which mirrors the dblp record [journals/tois/BruchGI24](https://dblp.org/rec/journals/tois/BruchGI24.html); the dblp page itself could not be retrieved automatically. Crossref and OpenAlex list pages 1–35 without an article number. These are bibliographic sources only; the ACM full text was not consulted. Affiliations per the arXiv v2 header and Crossref: S. Bruch (Pinecone, USA); S. Gai (University of California, Berkeley; contributed during a research internship at Pinecone); A. Ingber (Pinecone, Israel). α denotes the weight of the semantic score: f = α·φ(f_Sem) + (1 − α)·φ(f_Lex). |
