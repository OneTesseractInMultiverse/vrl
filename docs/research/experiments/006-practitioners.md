# Practitioner trial · #166

**Pre-registration, 29 December 2026.** The [protocol](../README.md) still applies. There are no participants or observed times, preferences, errors or accuracy values. The [automated test panel](../../../tests/research-practitioners.test.js) is artificial. The [reader study](005-reader-trial.md) measures separate evidence.

## Matched materials

Use `node scripts/research/practitioner-export.mjs rows-icons en current` with standard output redirected to a neutral local SVG filename. Choose `classic`, `soft-minimal`, `soft-icons`, `rows-minimal` or `rows-icons`. For `text` save the ordered HTML fragment in a UTF-8 page. Languages are `en` and `es`. Keep the same 736-unit source width, device, theme, language and case for a comparison. Provide the same dated source card and warning list for each. Use clean output first and administer `omitted` (missing H1) and `reversed` (reported side flipped) separately with neutral filenames. These are faults to detect, never additional routes.

The generator uses the same fictional control as the screen-reader study. Before enrollment, independently review the fixed answers against the source, including translations and warning availability. Test the procedure on synthetic materials first. Then freeze the candidate revisions, task keys and modes before a custodian releases the independently reviewed [reserved cases](004-acquisition.md) for blind scoring. Keep each case, revision, language, device, output mode and fault condition in its own dataset. Do not infer evidence on withheld documents from the pilot.

| Task ID | Prompt | Required control answer |
| --- | --- | --- |
| station | Which side is declared for R1? From which viewpoint? | Left, viewpoint unspecified |
| drop | What is the first physical height? | 10 m |
| rope | What rope length is declared? What equipment is required? | 20 m declared. Requirements undetermined. |
| pool | Identify the landing and swim targets. | Both P2 |
| hazard | Which hazard occurs immediately after the second pool? | H1, slippery |
| estimate | Is the stated walking distance measured? | The 5 m estimate is prose. |
| alternate | Is another path selected? | Reported only |
| access | What permission does the record provide? | None established |
| unknown | Give the R2 measurements. | Height and rope both unknown |
| order | Reconstruct the first six elements. | R1, P1, P2, H1, S1, R2 |

Obtain accessible informed consent and eligibility from at least five canyon practitioners. Follow the reader protocol for privacy and withdrawal. Rotate treatments with `treatmentOrder(slot)` from [the study module](../../../scripts/research/practitioners.mjs), using zero-based enrollment slots. Prefer complete cycles of six. Document residual order effects and recognition across repeated presentations. Collect familiarity before exposure and preference only after tasks. Mask the expected answers from participants. Do not trade accuracy for speed.

## Authoring and correction

Present the same fact inventory in a randomized candidate order, comparing VRL, an explicit evidence record and conventional notes. Record start-to-completion time per person, edits, errors, omissions, unsupported semantics and correction count independently. Fix editor assistance for a block. In a new copy change only the first anchor count from two to three. Check remaining fields, order and referenced targets. `checkTranscription(source, language, revised)` compares this synthetic VRL exercise against the original or revised normalized facts. A blinded second reviewer assesses factual equivalence and the other two representations. Keep disagreement visible. Missing candidates preclude an authoring-effort conclusion.

## Scoring and results

Have two scorers independently code each task from anonymous raw answers. Retain both assessments and the reason for any resolution. Unresolved differences remain `disputed`. Submit one cell at a time to `scoreTreatment(mode, records)`. Each record has a code like `P001`, slot, position, mode, confirmed consent, practitioner eligibility, independent scoring, familiarity (`new` or `familiar`) and ten ordered answers. See the [artificial inputs](../../../tests/research-practitioners.test.js) for exact fields. Each answer carries its task ID, elapsed seconds and one outcome. Use `correct`, `wrong`, `omitted`, `disputed` or a critical category. Retain all simultaneous error codes separately, with critical errors taking precedence in the scorer.

Require at least 90% correct in **every** tested mode, no invented equipment and no unknown read as zero. Additionally preregister **zero invented permissions and zero invented station sides**. A fabricated or reversed side fails. In seeded trials score detection of the change against the original source. Record missed faults explicitly. An absent mode, incomplete sample or unresolved dispute blocks a positive result. No averages across modes. The scorer checks internal consistency of a single dataset. It cannot verify consent, independence, case eligibility or factual truth.

| Treatment | Participants | Accuracy, omissions and errors | Disagreements, raw times, preference, authoring results |
| --- | --- | --- | --- |
| Classic | 0 | Pending | Pending |
| Soft minimal | 0 | Pending | Pending |
| Soft icons | 0 | Pending | Pending |
| Rows minimal | 0 | Pending | Pending |
| Rows icons | 0 | Pending | Pending |
| Ordered text | 0 | Pending | Pending |

Report anonymous per-person task rows, order, familiarity and adjudication alongside these cells after privacy review. Distinguish zero observations from zero failures. A missed material fault requires revision and retest even when the numerical threshold passes. No style or authoring default changes on present evidence.
