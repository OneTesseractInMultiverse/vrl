# Experiment 002 · Canyon records beside the linear itinerary

**Scope.** These are synthetic fixtures and research computations. They do not change the released grammar or describe actual routes. Use `node --test tests/canyon-candidates.test.js` to repeat the bounded comparisons. Inputs and expected answers live together in the versioned test file. The production control is VRL at `cbbe957`.

**Protocol.** Hold identities, order, quantities and unknowns constant between candidates. Require exact expected ownership and totals, distinguish unknown from zero, and detect every listed fault. Stop at a disagreement and revise the candidate before considering promotion. The [research protocol](../README.md) still governs independent review and reader testing. No field or practitioner results are implied.

## Mutually exclusive descents · #145

A fictional obstacle O has one lip A and landing P. Both R (rappel) and J (jump) name this same interval and report 4 m. The [UIAA handbook announcement](https://www.theuiaa.org/uiaa-and-petzl-foundation-release-new-canyoning-handbook/) supports allowing different solutions at one obstacle. The example values and choices here are original, with no suitability claim.

| Candidate | Authored representation | Selected R / selected J / unspecified |
| --- | --- | --- |
| Ordered references | O carries `[R,J]` and looks up each movement by exact ID | 4 m / 4 m / unknown |
| Bounded branches | Outgoing edges name O and share A and P, with order given by the edge collection | 4 m / 4 m / unknown |
| Existing linear control | Two separate movements with no association | Two consecutive 4 m descents |

The ordered alternative list reads “O at A → P, choose at most one of R rappel or J jump, selection unspecified.” A reported unavailable option stays visible but cannot be selected. Unknown selection leaves the movement ID and drop null. Explicit choice is a record of the author's itinerary. Neither candidate assigns preferences.

**Decision.** Retain ordered references as the smaller experimental description. They preserve option order even when records are reorganized. The branch version needs an independent ordering rule if edges move. Both reject a different destination as a simple choice. Missing or duplicate IDs, unavailable options, multiple selections and nonfinite quantities fail. Defer new statements pending a permitted counterexample that needs a wider graph. Existing adjacent entries retain their sequential meaning.

## Forward bypass · #146

A synthetic control has four measured movements. Arrows represent order, and brackets show the interval a bypass would replace.

```text
Trail → A [→ P → B] → End
        A ─Shelf→ B     rejoin at B
```

The main path walks to A, descends to P, swims to B and returns to End. Shelf departs A and rejoins B, skipping both the drop and the swim. It is not an exit. This test supplies a measured path length and signed elevation change on each movement. These are research totals, separate from the existing walk-only aggregate.

| Authored selection | Movement owners | Length | Net signed change |
| --- | --- | --- | --- |
| Omitted, main by convention | Approach, Drop, Swim, Return | 26 m | −3 m |
| Shelf | Approach, Shelf, Return | 37 m | −3 m |
| Explicitly unresolved | Unknown | Unknown | Unknown |
| Shelf with missing elevation | Approach, Shelf, Return | 37 m | Unknown, flagged on Shelf |

**Decision.** A single forward replacement interval preserves ordinary order and avoids doubling the skipped movements. Reject disconnected segments, repeated IDs, isolated departures, unresolved destinations and backwards or self links before selection. Keep overlapping branches and loops outside this candidate. Defer syntax until an independently documented bypass tests the single-interval assumption.
