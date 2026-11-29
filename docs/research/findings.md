# Research Findings

> **Status (29 November 2026):** no findings are recorded in this register
> yet.

This register lists findings produced by research records in this directory.
Each entry is a short, scoped statement with a link to its source; reasoning,
data, and limitations stay in the source record. Research decisions are kept
separately in [decisions.md](decisions.md).

## Finding types

Every entry has exactly one type:

- **empirical:** derived from an observation or experiment in a cited record.
  It names its [evidence class](README.md#evidence-classes) and its
  [reproducibility level](README.md#reproducibility), and whether it comes
  from exploratory or confirmatory research.
- **theoretical:** derived from an argument, proof, or analysis without new
  data. It states its assumptions.
- **literature-derived:** a conclusion drawn from cited literature
  ([literature.md](literature.md)). It states what the sources claim and how
  strongly their evidence supports that claim.

## Status

| Status | Meaning |
| --- | --- |
| `exploratory observation` | Seen in an exploratory investigation; not tested |
| `supported` | Consistent with the predefined criteria of a confirmatory experiment, under its stated conditions |
| `not supported` | Contradicts or fails the predefined criteria, under the stated conditions |
| `inconclusive` | The evidence does not decide the question |
| `argued` | A theoretical or literature-derived statement; not empirically tested here |
| `superseded` | Replaced by a later entry, which is linked |

A status never implies validity beyond the conditions, inputs, and evidence of
its source, and never implies a stronger evidence class than the source has.
Statuses change only through a dated history entry.

## Entry format

```markdown
### F-nnn: <short statement>

- **Type:** empirical | theoretical | literature-derived
- **Status:** <status>
- **Statement:** <scoped statement, including conditions>
- **Evidence class:** <PD-009 class> (empirical only)
- **Study type:** exploratory | confirmatory (empirical only)
- **Reproducibility:** environment | independent (empirical only)
- **Source:** <EX-nnn, CE-nnn, LR-nnn, or historical record>
- **Related:** <RQ-nnn, H-nnn>
- **Limitations:** <one or two lines; details in the source>
- **History:** <date>: <change>
```

## Historical records

Results of research carried out before this register keep their own statuses
and limitations in their original documents (see
[README.md](README.md#historical-records)). They are not restated here. A
historical result enters this register only when a later record reviews it,
and the entry then cites both.

## Entries

None yet.
