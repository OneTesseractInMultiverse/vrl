# Experiment 003 · What two explicit unknowns recover

**Decision for #162.** Keep the original [experiment 001](001-documentary-fidelity.md) and its historical results. A provisional transcription can now compile without supplying numbers. Reject full conversion. Neither an unconfirmed anchor association nor an alternate descent becomes a confirmed itinerary by compilation.

**Reproduce.** Compare baseline `7c02422817d375f5d9f7971984870aab56a2bea5` to core `832c5680cfb749421fdf35681febe94cfde75771`, using Node 25.9.0 and the same [revision 1 inventory](../cases/davis-first-three.json) from `a77f379`. Run `node --test tests/research-davis.test.js` in this revision. The test contains the entire candidate generator and independent answer key. The three short labels come only from this inventory, with its original attribution and reuse limits. No new upstream data, illustration or import is required.

## Frozen comparison

Take the three descriptions in inventory order. Assign synthetic IDs F1–F3 and a synthetic route title. Encode **provisional** rappel movements with unknown height and rope. Put each literal in a quoted note, replacing each LF with one space, and report any other change. Stop at the first discrepancy. Declaring three movements and their order is a modeling assumption for this probe. Publishing those assumptions as verified itinerary claims would introduce unsupported facts.

| Inventory ID | Primary outcome in provisional technical record | Documentary detail and limit |
| --- | --- | --- |
| label-15 | Unsupported | F1 carries text with one line boundary lost. Prime, side and alternative remain literal, viewpoint unresolved. |
| label-17 | Preserved as text | F2 carries the exact single line. No interpretation of prime or L. |
| label-19 | Unsupported | F3 carries text with one line boundary lost. Prime, side and alternative remain literal, viewpoint unresolved. |
| anchor-14 | Unsupported | Category and count remain only in the inventory. |
| anchor-16 | Unsupported | Category, count and supplied name remain only in the inventory. |
| anchor-18 | Unsupported | Category, count and absent name remain only in the inventory. |
| physical-drop-heights | Preserved | All three heights are explicitly unknown with null descent deltas. |
| declared-rope-lengths | Preserved | All three declarations are explicitly unknown, independent of the heights. |
| measured-pool-depths | Unsupported | No independent measurement. No pool created. |
| observation-date | Unsupported | No observation or date inserted. |
| association-14-15 | Unsupported | Drawing overlap remains an inference in the inventory only. |
| association-16-17 | Unsupported | No confirmed target. |
| association-18-19 | Unsupported | No confirmed target. |

## Outcomes and limits

The compiler issued `VRL_ROPE_LENGTH_UNKNOWN` on lines 2, 3 and 4, then `VRL_GEOMETRY_HEIGHT_UNKNOWN` on those same lines. All six were warnings. This improves on the historical inability to express either unknown. No claim is made for exact multiline recovery, structured alternatives, station sides, relationships, provenance or lack of features. Never read zero-valued aggregate defaults as measurements.

A zero rope failed range validation. An invented positive height, an assigned bolt pair, a station side, expansion of an unresolved abbreviation, changing a synthetic ID and inserting another movement all produced differences in the bounded comparison. Validation alone accepted these latter edits. Keep the inventory alongside any demonstration. Require independent source review before interpretation, with field accuracy and practitioner comprehension still unevaluated.
