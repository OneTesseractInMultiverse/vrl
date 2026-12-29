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
