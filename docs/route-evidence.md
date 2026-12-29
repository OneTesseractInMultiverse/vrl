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
