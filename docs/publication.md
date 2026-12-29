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
