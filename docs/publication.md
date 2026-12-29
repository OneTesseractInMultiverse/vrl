# Review a route for publication

This opt-in review applies to linear canyon documentation. Ordinary `compileRoute` still accepts a working draft. Supply the actual previously reviewed source from your own review record and an immutable revision key. Reusing the current editor buffer as approval would defeat the check.

```js
import { compileRoute, reviewRoutePublication } from "@subvertic/vrl-core";

const approval = {
  revision: "sample-1", audience: "public", purpose: "complete",
  approvedSource: "route Example\nstart\nwalk distance=20m\nexit"
};
const decision = reviewRoutePublication(compileRoute("route Example\nstart\nwalk distance=21m\nexit"), approval);
// decision.accepted is false, with VRL_PUBLICATION_REVISION.
```

Review only an unmodified built-in compiler result. The decision records the supplied revision, purpose and audience (`public`, `private` or `operator`). Keep approval records scoped to that edition and audience. The host authenticates reviewers and manages the revision history. This check does not grant access or validate field conditions.

| Blocker | How to address it |
| --- | --- |
| `VRL_PUBLICATION_START` or `VRL_PUBLICATION_EXIT` | Supply the missing boundary for a complete route. Use `purpose: "fragment"` only for a deliberately partial itinerary. |
| `VRL_PUBLICATION_EMPTY` | Include at least one actual movement. A pool or note alone is insufficient. |
| `VRL_PUBLICATION_PHASE_ORDER` | Check the indicated phase transition. Untagged entries stay unassigned. |
| `VRL_PUBLICATION_REVISION` | Review the changed source and issue a new edition. |
| Compiler errors and inconsistent measurements | Resolve the source contradiction. Acknowledging a warning cannot override it. |

The returned `issues` contain blockers in deterministic order, with source spans and owner IDs where available. `diagnostics` retains the full compiler result, including honest unknowns and schematic estimates. These warnings must travel with the publication. One accepted decision covers only the supplied source and intended use. Public disclosure, permissions and current conditions require separate evidence.

## Field review

A field with a unique, applicable spelling one edit away (including a neighboring letter swap) gets `VRL_PUBLICATION_FIELD_TYPO`. Check `depht` against `depth`. A recognized field on an unsupported owner gets `VRL_PUBLICATION_FIELD_OWNER`. For example, `pool_ref` belongs to a swim. Use `landing_pool_ref` only for a documented jump or rappel with a pool landing.

Review highlights the original key, preserves case and never repairs it automatically. Use the `x_` prefix for intentional extensions that resemble built-in keys. Ambiguous guesses, ordinary notes and free-form hazard types stay intact. These checks apply to fields in the current registry and cannot detect every authoring error.

Use one redirection list per owner. When both singular and plural spellings are supplied, `VRL_PUBLICATION_REDIRECTION_ALIASES` locates the second key and points to the first in `relatedSpan`. Even equal lists require review. For a drop with two confirmed positions, put them in the intended order in one field such as `redirections=2m:left,7m:right`. No automated deduplication is performed. The draft compiler’s alias precedence and list validation are unchanged.

## Saving a reviewed document

The advanced `createRoutePublication` export in `@subvertic/vrl-diagram` is available in the development tree after 0.4.0. Store the approved source separately from the editable document. Even a one-character edit requires fresh review. Do not generate approval by copying the current input when the reader presses Export.

```js
import { createRoutePublication } from "@subvertic/vrl-diagram";

const review = {
  revision: "guide-2", purpose: "complete", audience: "public",
  approvedSource: "route Example\nstart\nrappel R1 height=8m rope=unknown\nexit"
};
const current = "route Example\nstart\nrappel R1 height=8m rope=unknown\nexit";
const result = createRoutePublication(current, review, { diagram: { language: "es" } });
if (!result.artifact?.text.includes("VRL_ROPE_LENGTH_UNKNOWN")) throw new Error("Missing warning");
```

Save the complete `artifact.html` or `artifact.text`. The embedded diagram carries the review scope, owner and warning codes in both visible labels and an accessible description. It still requires the text companion. Surrounding text includes all ordered route facts. The stamp records a source review only. It cannot establish that a route is safe or open.

A compiler error prevents output. Correct contradictory measurements and review the revision again. Only a private review with `preview: true` can produce a marked unresolved draft after successful compilation. The low-level SVG renderer, diagram state and framework warning panels remain draft APIs.

For a dated edition, pass `evidence: { snapshot, context, policy }` alongside `diagram` using the [evidence contract](route-evidence.md). Match the review’s revision and audience. The image carries the evidence revision, status at export and failed refresh warning. Keep the accompanying text for the detailed record. Omitted evidence makes no freshness claim. A denied disclosure or failed compilation with evidence returns both `decision` and `artifact` as null. Never fall back to an unreviewed export. Invalid configuration or an incompatible snapshot throws.

## Printing a reviewed row edition

Available in the development tree after 0.4.0. Using the approved `current`
and `review` from the example above, request row flow and print the complete
HTML document. Keep all evidence and disclosure settings with the request.

```js
const edition = createRoutePublication(current, review, {
  diagram: { style: "soft-terrain", flow: "rows", layout: { width: 320 }, monochrome: true }
});
const htmlForPrinting = edition.artifact?.html;
if (!htmlForPrinting) throw new Error("No reviewed edition available");
```

Use portrait A4 or US Letter in Chromium, 100% scale, 12 mm margins and
browser headers and footers disabled. Check the preview for page numbers,
the revision and warnings. Use the light theme for paper. Keep the text
companion. Physical copies, custom paper sizes and other browser engines
still need independent checks.

The screen diagram keeps its requested width. Print media reflows the same
reviewed facts onto a 640 CSS pixel column. The heading repeats on each
sheet. Each section keeps the movement, its diagram, technical labels,
associated hazards and both applicable continuation markers together.
The route header and optional legend each occupy their own block.
Printing a detached SVG or a continuous diagram does not apply this policy.

When a complete block exceeds 832 CSS pixels or the notice band needs more
than seven lines, printing switches to a clearly marked text-only edition.
A notice band too tall to repeat moves into the companion. The fallback
repeats the review line when it fits. Check the full notice list before
reading a separate sheet. The screen diagram and plain-text export still
use the same source and warnings.

The advanced `renderRowPrintBlocks(route, layout, options)` helper in
`@subvertic/vrl-render-svg` requires a matching model and layout with
`style: "soft-terrain"` and `flow: "rows"`. It returns the ordered SVG
blocks or `null` if any block is too tall. The caller owns pagination,
disclosure and warning presentation when using this low-level API.
See the [test settings and observed results](research/experiments/008-paper-and-phone.md#retest-with-separate-paper-sections).
