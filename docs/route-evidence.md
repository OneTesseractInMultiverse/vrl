# Versioned route evidence

The advanced `@subvertic/vrl-core` API `assessRouteEvidence` accepts a successful compilation and a version 1 companion. It keeps dated claims separate from the language, route model, geometry and JSON. The application supplies a read-only `EvidenceSnapshot` port. Resolve storage, source acquisition, time zones and wall clocks in the caller. Core never fetches a source or uses the host's current time.

## Binding a report

The example uses a fictional source. The application assigns an immutable key to an exact source revision and looks it up independently of the companion. Reusing an edit key after changing source invalidates this guarantee. The key belongs to the application's version store. It does not verify the truth or authorship of a report.

```js
import { compileRoute, assessRouteEvidence } from "@subvertic/vrl-core";

const compiled = compileRoute("route Canyon\npool P1 depth=unknown");
const context = {
  routeRevision: "route-5", activity: "canyoning", audience: "private",
  at: "2026-12-28T06:00:00Z"
};
const snapshot = {
  version: 1, routeRevision: "route-5", evidenceRevision: "edition-7",
  sources: [{
    id: "log", issuer: "Example club", revision: "notes-2",
    locator: "https://example.org/notes", retrievedAt: "2026-12-03T00:00:00Z",
    reuse: "Private study"
  }],
  records: [{
    id: "report-1", sourceId: "log", wording: "Dry on last visit",
    scope: { kind: "feature", id: "P1" }, observedAt: null,
    confidence: "reported", conflict: "unreviewed", detail: { kind: "report" }
  }]
};
const assessment = assessRouteEvidence(compiled, snapshot, context);
```

Each record keeps a unique ID, source, literal single-line wording, observation instant or explicit `null`, confidence (`reported`, `observed`, `inferred` or `unknown`) and separate conflict status (`unreviewed`, `disputed` or `undisputed`). Keep incompatible statements in separate records. Preserve prior snapshots when permitted. Retrieval dates belong to source revisions and never supply observation dates. Evaluation returns frozen copies in source order, including the resolved source for each claim. These are private review data.

| Scope | Required facts |
| --- | --- |
| `route` | Entire bound revision |
| `feature` | `id` of an explicit AST element |
| `station` | `id` of an explicit rappel, climb or downclimb owning that station |
| `segment` | `from` and `to` explicit IDs in increasing source order, describing the interval between them |

Use `public`, `private` or `operator` for the intended audience. This context alone confers no authorization. Every timestamp needs calendar date, seconds and `Z` or a numeric UTC offset. Optional fractional seconds have three digits. Use ordinary JSON values. Each string accepts up to 4,096 UTF-16 units and must be nonblank and single-line. A companion accepts at most 1,024 sources and 1,024 records. Applications must also bound file size before decoding.

`TypeError` signals malformed values. `RangeError` signals unsupported version, invalid compilation, capacity failure or unresolved binding, including generated-only references. Keep review inputs with the source revision, rebuild explicit references after edits, and never use arbitrary deserialized records in place of a compiler result.

## Water and forecasts

Use a `water` detail for one point and observation time. Supply `location`, `method`, an explicit `reviewBy` instant and at least one of `depthMeters` (nonnegative numeric meters or `"unknown"`) and `flow` (`dry`, `low`, `medium`, `high` or `unknown`). A missing depth, unknown depth, 0 m reading and dry report have distinct meanings. A report with unknown time remains unchecked. The review interval starts at observation and ends immediately before the deadline. Preserve disagreements at different positions and dates.

A `forecast` detail instead has `issuedAt`, `location`, `from` and `until`, with `observedAt: null` on the record. The forecast wording and source identify the prediction. The interval includes the start and excludes the end. Unissued forecasts stay future. Time status describes only that record. A static pool dimension, historic reading or forecast cannot establish current access or suitability for any maneuver.

Use the observation and forecast distinctions in [the federation prevention bulletin](https://www.ffme.fr/wp-content/uploads/2026/10/261030_LETTRE-PREVENTION-SECURITE_OCT-2026.pdf#page=19) and [Zion’s flash flood guidance](https://www.nps.gov/zion/planyourvisit/flash-flood.htm) as research examples. Verify local guidance at the time of publication.

## Station history

Use `scope: { kind: "station", id: "R1" }` for the station associated with an explicitly identified technical feature. This version cannot resolve multiple independently identified stations on one owner. Preserve such distinctions as documentary reports until the route contract provides appropriate targets.

- A `hardware` detail records the supplied `type`, positive integer `count`, `installedYear` (four-digit calendar range or `null` for unknown) and `replaces`. Use `null` for an original installation or name the earlier inventory record at the same station. Use separate entries for mixed components.
- A `condition` detail has `componentId` referring to an earlier inventory record, or `null` for the station as a whole. Its `reviewBy` governs freshness of the dated report only. A natural station can have conditions with no declared hardware.

A replacement retains history. Adding inspections never increases inventory. Do not sum historical entries as a present count or infer serviceability from age, type or a disputed report. The [New Zealand Canyoning Association guidance, p. 15](https://nzcanyoningassociation.org/wp-content/uploads/2022/12/NZCA-Bolting-Code-of-Practice-v2.0-NOV-22.pdf#page=15) motivates documenting type and installation year.

## Authority notices

A `notice` detail carries the literal `activity`, `jurisdiction`, `contact`, `audience` (an edition audience or `all`), `force` (`mandatory` or `advisory`), `measure` (`permit`, `limit`, `closure` or `suspension`), `condition` and `exceptions` (wording or `null`). Use a specific authority source revision with a public HTTP(S) locator. `checkedAt` may be `null`. `reviewBy` is the verification deadline. `from` and `until` give the inclusive start and exclusive end of a dated rule. Keep text in the original language alongside any independent explanation.

Additional scope variants are `{kind:"phase", phase:"approach"}` (also `canyon` or `return`), `{kind:"bypass", name:"Upper path", from:"W1", to:"W3"}` and `{kind:"unknown"}`. A phase denotes that named part only, even on an incomplete itinerary. A named bypass is documentary scope between two explicit points. It creates no traversal edges. Use an unresolved scope for an uncertain area. A supplied broken reference is an error.

The comparison `scopeMatch` tests only the activity and audience. `other-context` means the notice concerns a different activity or audience. `unresolved` means the area is unspecified. `same-context` still requires reading its precise area, conditions and exceptions. A permit reference never grants access to another segment or constitutes proof that the reader holds a permit.

The [Garganta Verde notice](https://www.juntadeandalucia.es/medioambiente/portal/web/ventanadelvisitante/detalle-buscador-mapa/-/asset_publisher/Jlbxh2qB3NwR/content/la-garganta-verde/255035) and [Zion wilderness rules](https://www.nps.gov/zion/planyourvisit/wilderness-regulations.htm) motivate the separate scope and force fields. Tests use fictional statements. Verify the issuing authority before making location-specific claims.

## Time windows and corrections

Each notice carries its own inclusive `from` and exclusive `until`. Use `until: null` only for an indefinite notice with a known start and a verification deadline. For alternating years, sections, emergency suspensions or seasonal changes, store separate records with the exact local offsets at their boundaries. Resolve authority calendar rules, daylight saving transitions and ambiguous local times in an adapter before freezing the snapshot. A named timezone alone is insufficient to disambiguate every local instant.

An optional `correction: { reason: "withdrawn", at: "2026-12-28T06:00:00Z", sourceId: "update" }` changes only the affected record, starting at `at`. `superseded` is the other supported reason. Preserve the old bulletin and separately identify the revising source. The assessed `window` is temporal only (`future`, `applicable`, `expired`, `withdrawn` or `superseded`). Examine scope, conflict status, freshness, competing notices and the authority together. No combination of these fields grants permission.

Synthetic timing tests reflect independent [seasonal](https://parks.canada.ca/pn-np/ab/jasper/bulletins/FDD743E3-A8E1-4D7F-9DF7-557E8E11BF81?v=a) and [park recovery](https://parks.canada.ca/pn-np/ab/jasper/visit/ouvert-fermee-open-closed) records in Jasper, [Yangmingshan’s river-tracing pilot](https://www.ymsnp.gov.tw/ch/titlelist/single-window/4748) and [CapeNature suspension guidance](https://www.capenature.co.za/reserves/hottentots-holland-nature-reserve). They test the model rather than transcribe live orders.

## Offline editions

`prepareEvidenceEdition(compiled, snapshot, publication, policy)` is the advanced delivery boundary in `@subvertic/vrl-core`. For the earlier example, a private edition could use these separately supplied values.

```js
const publication = {
  ...context, publisher: "Example club", contact: "Club records desk",
  reviewedAt: "2026-12-04T06:00:00Z", reviewBy: "2026-12-31T06:00:00Z"
};
const policy = {
  visibility: "restricted", routeRevision: "route-5", evidenceRevision: "edition-7",
  approvedSource: "route Canyon\npool P1 depth=unknown"
};
```

The application must resolve the intended audience from trusted authorization and supply an independently reviewed policy. Never generate the policy automatically from the input. Expanding a public audience must be a separate editorial decision. A `withheld` route yields `null`. A `restricted` route also yields `null` for the public. Other policy or revision failures throw. Suppress all downstream artifacts on either outcome.

`publication.at` supplies the export instant. The frozen result carries an edition stamp and a plain English `text` supplement. Keep this text with the reviewed route on paper, in narrow views and in accessible copies. Wrap long names, dates and citations without truncation. Embed as literal text using the host’s appropriate text encoder. The supplement contains no HTML, QR dependency, live fetches or georeferenced position. Map attachments require their own review.

Retain a previous cached snapshot on refresh failure and set `refreshFailed: true`. Use `reviewedAt: null` for an unchecked edition. A deadline crossing changes review status only on explicit reevaluation with a later `at` value. Already exported files keep their original stamps. A stale edition or conflicting record needs editorial review before distribution. See [OpenCanyon’s documented offline update model](https://www.opencanyon.org/en/community/app) for context.

## Controlled operator references

Only an authorized `operator` edition resolves `snapshot.operatorDocuments`. Each entry records an explicit document `id`, `category` (`briefing`, `procedure` or `emergency`), exact `revision`, `routeRevision`, `evidenceRevision`, `reviewBy`, controlled `locator` (a reference key or `null` when absent), and `hazardIds`. IDs must belong to explicitly identified hazards in the route source. Empty lists describe documents without hazard references. The combined limit is 1,024 links.

The operator receives readable text and a structured `operator` property with missing categories and outstanding warnings. A revised evidence snapshot prompts review of linked hazards even when a document still points to the same route. An obsolete or missing link never substitutes for a plan. Private and public editions ignore operator documents entirely. Keep controlled references out of ordinary records. Participant data, briefing confirmations, credentials and document content belong exclusively in the operator's system.

The [Costa Rican adventure tourism framework](https://sinalevi.go.cr/ResultadosNormativa/Informacion?param1=81647&param2=133297&param3=1) and [WorkSafe New Zealand operator policy](https://www.worksafe.govt.nz/dmsdocument/65472-how-we-apply-adventure-activity-regulation-8a/latest/) motivate different audiences. The three categories are documentary checks. Their presence cannot demonstrate compliance or delivery of a briefing.

## Disclosure before delivery

The edition check is all-or-nothing. The route policy applies to the full reviewed source and evidence revision. Individual `sources` and `records` may further restrict their usage with a `visibility` value of `public`, `restricted` or `withheld`. Omission inherits the reviewed route policy. A restriction also applies when the affected fact is referenced indirectly. Apply the same review to all delivery channels with `policy.channels`, for example `{ identifiers: "restricted", attachments: "withheld" }`. Supported keys are `diagram`, `description`, `identifiers`, `json`, `source`, `links`, `filename`, `metadata` and `attachments`.

A single unavailable channel, source or claim blocks the entire edition before serialization. Never silently remove a safety fact or a target of another record. Prepare a separate source and companion with independently reviewed revisions for a reduced public edition, and rerun validation on every reference. Preserve the private revision under its original policy. A withheld route stays withheld even for a private delivery request.

The trusted host must check the result **before** calling any renderer, generating filenames, copying attachments or displaying diagnostics. `null` or a thrown error means emit no public artifact. Keep diagnostic details, compiled source, raw snapshots, internal policy and private assessments inside the trusted application. This opt-in API does not intercept direct calls to the draft compiler, renderers or arbitrary downstream storage APIs. Record immutable revisions, control access to them, and authorize the audience independently. A caller inventing its own authorization cannot establish permission.

[New South Wales National Parks guidance](https://www.nationalparks.nsw.gov.au/conservation-and-heritage/care-for-parks/adventure-sports) illustrates a conservation reason for withholding particular routes. It is a policy example, not a blanket legal prohibition.
