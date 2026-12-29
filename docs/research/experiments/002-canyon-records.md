# Experiment 002 · Canyon records beside the linear itinerary

**Scope.** These are synthetic fixtures and research computations. They do not change the released grammar or describe actual routes. Use `node --test tests/canyon-candidates.test.js` to repeat the bounded comparisons. Inputs and expected answers live together in the versioned test file. The production control is VRL at `832c568`.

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

## Terminal escapes · #147

The [Garganta Verde visitor notice](https://www.juntadeandalucia.es/medioambiente/portal/web/ventanadelvisitante/detalle-buscador-mapa/-/asset_publisher/Jlbxh2qB3NwR/content/la-garganta-verde/255035) illustrates why an exit and a descent may have independent notices. Its changing contents supply no access decision for these synthetic examples.

```text
Trail → A → P → B → End
  ?         ↘ W [S2] · notice N2
 [S1]
```

Ordered text preserves two reports. S1 reports an unmapped spur at Trail on the approach. It has no resolved destination. S2 identifies a terminal escape from P in the canyon to W, associated with notice N2. English labels are “Unverified report” and “Escape to W”. Spanish uses “Informe sin verificar” and “Escape a W”. S1 and S2 are fictional document IDs.

**Decision.** Keep the named origin, its phase, source ID, status and one of literal report or explicit destination. A documented connection establishes identity only. Neither an unresolved account nor a documented exit affects ordinary totals or proves current availability. Reject missing sources, duplicate destinations, cycles, dangling links and continuation markers. Defer escape travel distances, route selection and public syntax. The two phases need separate record owners, while a terminal destination needs independent access evidence.

## Slides · #148

Two documentary observations constrain the candidate. The [FFME classification extract, 2015, pp. 1–2](https://www.ffme.fr/wp-content/uploads/2020/04/Syst%C3%A8me-de-cotations-en-canyonisme.pdf) uses the label “toboggan” with qualitative length and slope categories. It supplies no individual vertical drop. The [US Forest Service map entry for Sliding Rock](https://www.fs.usda.gov/sites/nfs/files/r08/northcarolina/publication/Pisgah%20--%20PRD%20--%20Pisgah%20RD%20Map.pdf#page=1) distinguishes a cascade from a receiving pool. The axis of the historical extent is ambiguous. Preserve that wording as documentary evidence with unresolved metric axes. This is a comparison of terms alone. No route text, map or real measurement is reproduced.

The executable cases are newly authored synthetic examples under the repository license. The optional slide L starts at A, shares pool P with jump J, has an independently declared 9 m path and an unknown drop. Selecting J contributes its stated 4 m. Selecting L leaves the drop unknown. Prose such as `note Optional slide L` retains words but cannot express the association. The control rejects a `slide` statement today.

| Experimental record only | Presentation as a labelled line |
| --- | --- |
| `slide L from=A to=P length=9m height=unknown` | A ↘ L slide · path 9 m · drop unknown → P |
| `{id:"L",kind:"slide",label:"Toboggan",from:"A",to:"P",length:9,drop:null}` | “L is a slide from A to P. Path 9 m. Drop unknown.” |

**Decision.** Keep length, positive vertical height and landing identity independent. Reject nonmetric units, a height exceeding measured path length and wrong or missing pool targets. Defer production grammar pending permitted field cases and comprehension tests. Existing notes, jumps and depth observations would remain unchanged. No inference about landing conditions is supported.

## Independent traverses · #149

The [UIAA overview](https://www.theuiaa.org/canyoning-handbook/) separates negotiating obstacles from other parts of progression. This comparison uses synthetic access and station points. A legacy `traverse=12m` field on a rappel stores one length. It identifies neither endpoint. A note naming an access trail T and two stations S1 and S2 preserves text but cannot reject an absent station.

```text
T ── X, 12 m, change unknown ──→ S1 ── Y, length unknown, −1 m ──→ S2
                                                                   ↓ R
```

In ordered text, X crosses from T to S1 on the approach to R. It has a 12 m path and unknown elevation change. Y runs east from S1 to S2, descends 1 m and has unknown path length. Both can carry independently declared exposure and direction. Distances are positive path meters. Signed elevation change is arrival minus departure in meters. A declared zero elevation change is distinct from absence.

**Decision.** Test explicit movement owners separately. Reject duplicate ordered pairs, duplicate IDs, unsupported units, missing locations and changes exceeding measured length. This bounded rule excludes repeated passages. The attribute control has identical movement and totals with and without that metric. Defer a new keyword until evidence warrants revising the element union, traversal, layout and accessible output. Preserve legacy attributes without automatic expansion.

## Access to stations · #150

The [UIAA handbook announcement, 2 September 2026](https://www.theuiaa.org/uiaa-and-petzl-foundation-release-new-canyoning-handbook/) discusses hand lines for reaching obstacles separately from rope descent. The diagram below is a synthetic comparison. No installation, present condition or technique should be inferred from it.

```text
T ── X ──→ S1 ── Y ──→ S2
     D1 ↗        D2 ↗
     D3 ↗
```

**Ordered text equivalent.** X runs from trail T to station S1. D1 reports a hand line on X at S1, without an observation date. D3 describes the approach and reports no hardware observation. Y runs from S1 to S2. D2 records a hand-line observation on Y at S2 dated 1 June 2026. The evidence leaves current availability unspecified.

**Decision.** Keep a lightweight record naming the existing access movement and station, evidence kind, source ID, literal text and an ISO calendar date only for a direct observation. This permits multiple independent sources on the same movement. Repeated reports, wrong arrivals, unknown stations and impossible or missing observation dates fail. An actual new access movement requires independent itinerary evidence. Encoding a hand line as an extra movement would duplicate the approach. Existing prose remains literal and changes neither rope declarations nor movement counts. Defer grammar while testing whether an association to the station alone is needed for incomplete routes.

## Station identity and reference frame · #151

An existing `station=tree` has no side. An existing `station=left` has no independent material or viewpoint. The original [Davis inventory](../cases/davis-first-three.json) leaves the viewing convention uncertain. A geometric mirror operation cannot resolve it.

| Synthetic identity | Movements at O | Support | Position | Reference frame | Source text |
| --- | --- | --- | --- | --- | --- |
| S1 | R, R2 | Natural | Left | Looking downstream | L |
| S2 | R2 | Tree | Unknown | Unknown | Tree |

**Decision.** Retain exact local station IDs, separate optional categories, the original label and ordered movement references. A later hardware observation can identify S1 independently of any current drawing coordinate, bound to the corresponding document revision. The English and Spanish text probes preserve the literal wording, including when the viewpoint is unknown. Missing, repeated and cross-obstacle owner IDs fail. The small candidate vocabulary tests separation of concerns and is not a complete taxonomy.

Leave legacy `station` untouched. If promoting a legacy category, preserve it as evidence for exactly one axis and leave other axes unknown. Do not materialize a station identity from its label, derive a side from support, or translate a reported left into a downstream left without documentary evidence. Defer changes to the public model pending field examples and a durable identity policy.

## Literal grade reports · #152

The [FFME classification, 28 November 2015, `1.1](https://www.ffme.fr/wp-content/uploads/2020/04/Syst%C3%A8me-de-cotations-en-canyonisme.pdf) describes a reference party and ordinary seasonal flow. Its three scales are open upwards. The [3 December 2026 announcement](https://www.ffme.fr/nouvelle-convention-de-la-commission-de-canyon-interfederale/) is reason to monitor revisions. It supplies no grade conversion for this experiment.

**Decision.** Preserve each report, including conflicting editions. Keep existing `difficulty` metadata verbatim. A separate research record can carry a literal alone, or optional issuer, scheme, edition, reference conditions and components. Transfer a literal like `easy` unchanged. Do not derive a current grade from a water observation. An unfamiliar scheme retains its own components without validation.

Only the explicit triple `FFME / canyonisme / 2015-11-28` selects the [isolated edition probe](../../../scripts/research/grades.mjs). It tests the two example spellings `v2 a3 III` and `2.3.III` against optional complete vertical, aquatic and commitment parts, preserving whitespace. In the printed table the first two range from 1 to 7 and the third from I to VI. Reordered, zero, incomplete and contradictory inputs fail this bounded comparison. Higher examples such as `8.1.VII` remain unassessed. The spelling check covers Roman numerals through XXXIX only. Failure outside the sample spellings cannot establish invalidity in other documents.

Withhold grammar promotion. For each official update, archive the issuer, source URL, adoption date, affected reference conditions and examples. Obtain independent extraction and check disagreement cases before adding a separate immutable edition rule. Replay earlier fixtures unchanged and record the compatibility decision. Never pick an edition by recency or automatically translate between systems.
