# Public API and compatibility contracts

VRL publishes ESM JavaScript with bundled TypeScript declarations for all seven packages. No compilation step or third-party runtime dependency is added to core, SVG rendering, or the shared diagram package. React uses a structural `createElement` port; Svelte component declarations refer to the existing Svelte peer. Development checks use TypeScript 7, React 19 types, and Svelte 5 types. Use `ComponentProps<typeof VrlDiagram>` for the exported Svelte component.

## Recommended rendering path

Use `createDiagramState` from `@subvertic/vrl-diagram` for one source, one compilation, a paired layout and a draft SVG. Check `ok` before using derived artifacts and keep diagnostics with successful output. A draft still needs the publication checks appropriate to its audience. Call `compileRoute` directly when you need only compiler data. If you already have a successful compilation, pass its model and layout together to `renderTopoSvg`.

This example runs against packed packages. It round-trips two separately stored artifacts from one result, then deliberately mixes an old layout with a new rope declaration.

```ts
import { createDiagramState } from "@subvertic/vrl-diagram";
import { renderTopoSvg } from "@subvertic/vrl-render-svg";
import type { RouteLayout, RouteModel } from "@subvertic/vrl-core";

const source = "route Canyon\nrappel R1 height=10m rope=20m";
const options = { style: "soft-terrain", idPrefix: "guide" } as const;
const state = createDiagramState(source, options);
if (!state.ok) throw new Error(state.diagnosticsText);
const draft = { svg: state.svg, warnings: state.diagnostics, modelJson: state.json };

// Only reload trusted artifacts from this exact revision and option set.
const model: RouteModel = JSON.parse(draft.modelJson);
const layout: RouteLayout = JSON.parse(JSON.stringify(state.layout));
const reloaded = renderTopoSvg(model, layout, options);
if (reloaded !== draft.svg) throw new Error("Paired export changed");

const edited = createDiagramState(source.replace("20m", "40m"), options);
if (!edited.ok) throw new Error(edited.diagnosticsText);
let staleRejected = false;
try {
  renderTopoSvg(edited.model, layout, options);
} catch (error) {
  if (!(error instanceof RangeError)) throw error;
  staleRejected = true;
}
if (!staleRejected) throw new Error("Mixed revision accepted");
// Discard both cached artifacts after an edit. Use edited.svg and edited.diagnostics.
```

### Cache and extension boundaries

- Give the source and all derived data one immutable revision key. Include the package and contract versions, source bytes, compiler limits, layout settings and all render options in cache identity. An SVG occurrence also needs its own stable `idPrefix`. Keep the exact same prefix across SSR and hydration for that occurrence.
- Keep a complete snapshot. Invalidate it on edits, incompatible options, changed contract revisions, missing artifacts or any failed [layout correspondence check](row-layout.md#pairing-model-and-geometry). Rebuild from trusted source. A matching ID or height alone does not establish a match. Mutating shared element objects in place can change both sides of a comparison.
- `JSON.parse` and type annotations do not validate external data. Treat stored SVG as trusted markup only in an appropriately controlled system. Recompile unfamiliar source under the intended budgets. Keep publication review, evidence revision, audience and disclosure decisions separate from cached drafts.
- The inventory linked below lists every retained advanced drawing export. These include scene and line geometry, label placement and formatting, symbols, language, legends, station and anchor fragments, markers and individual SVG primitives. Fragment callers own the missing whole-document checks and canvas fitting. Prefer complete renderers for exports.
- Keep new layout checks, label collision policies and other computations internal by default. Adding an export requires a justified compatibility decision, package entry point, typed contract, updated inventory, documentation and tests. The workspace compares exports with the inventory, while the packed consumer checks the exact SVG runtime and declaration names against the workspace.

## Optional canyon presentation

`RenderOptions.style` accepts `"classic"` (default) or `"soft-terrain"`. This optional next-minor renderer setting leaves source/model/layout contracts unchanged. Advanced scenes add `style`, `terrain`, `pools`, optional legend notes and the `"curve"` technical-shape variant. Exhaustive shape consumers must add that case when upgrading. Existing fragment helpers remain classic. See the [style contract](soft-terrain.md) for symbolic geometry and failure behavior.

```ts
import { compileRoute } from "@subvertic/vrl-core";
import { renderTopoSvg, type RenderOptions } from "@subvertic/vrl-render-svg";

const result = compileRoute('route Canyon\nrappel R1 height=18m rope=40m anchor=bolts anchor_count=2\npool type=unknown\nexit');
if (!result.ok) throw new Error("Invalid route");
const options: RenderOptions = { style: "soft-terrain", theme: "light", idPrefix: "canyon-overview" };
const svg = renderTopoSvg(result.model, result.layout, options);
if (!svg.includes("declared rope: 40m") || !svg.includes("pool depth: not recorded")) throw new Error("Missing declared facts");
```

## Stability classes

[The revision 9 inventory](contracts/v9.json) classifies every current runtime export and supported component subpath. Tests compare that inventory and the declared value exports with the real package namespaces. Classification does not remove or rename existing exports.

| Surface | Stable facade | Advanced extension points |
| --- | --- | --- |
| Core | `compileRoute`, `parseVrl`, `validateRoute`, `normalizeRoute`, `computeVerticalLayout`, `exportRouteJson`, diagnostic construction/formatting/blocking checks | Versioned [evidence assessment](route-evidence.md), compiler composition/overrides, individual element/token helpers, traversal and geometry helpers, numerical guards |
| SVG | `renderTopoSvg`, `describeRoute`, `renderRouteText`, `resolveTheme`, `LIGHT_THEME`, `DARK_THEME`, `escapeXml` | `computeTopoScene`, [`renderRowPrintBlocks`](publication.md#printing-a-reviewed-row-edition), presentation calculations, localization/symbol tables, individual SVG fragments and prepared drawing overrides |
| Diagram | `createDiagramState`, `diagramWarningText` | [`createRoutePublication`](publication.md) |
| React | Both state and component factories | None |
| Svelte | State/markup factories and `VrlDiagram.svelte` | None |
| SvelteKit | State/load factories and `VrlDiagram.svelte` | None |

Use the facade for ordinary integrations. Advanced exports remain supported for the current package release, are typed, and have the preconditions described below; their finer details may change as the implementation evolves. Pin package versions when depending on them. Internal files under `src/` that are not package exports are not supported import paths. Type-only imports do not create JavaScript exports.

## Contract revisions and releases

The current inventory is revision **9**: AST revision 3 and normalized model revision 9, with traversal, layout, diagnostic, compiler and diagram contracts retaining revision 1. The [revision 1](contracts/v1.json), [revision 2](contracts/v2.json), [revision 3](contracts/v3.json), [revision 4](contracts/v4.json), [revision 5](contracts/v5.json), [revision 6](contracts/v6.json), [revision 7](contracts/v7.json) and [revision 8](contracts/v8.json) inventories and their compatibility fixtures remain available. No `schemaVersion` property is added to route JSON.

Package versions and data-contract revisions have different purposes:

- Patch releases may fix incorrect behavior or documentation without intentionally breaking valid facade usage or changing field meaning.
- Additive optional fields or exports may be introduced with a minor package release while retaining the applicable contract revision. Consumers should tolerate unknown object properties.
- Removing or renaming fields, changing units, requiredness, nullability, identity allocation, ownership, or failure categories requires a new affected contract revision and migration notes. Extending a closed union such as `ElementType` can break exhaustive consumers and receives the same review.
- Before 1.0, incompatible facade or advanced API changes require a minor package release; after 1.0, incompatible stable API changes require a major release. Advanced changes must be announced in a minor-or-major release with migration guidance, never silently shipped as a patch. Deprecate an export and document its replacement before removal.
- A declaration change that rejects previously valid documented usage is an API change. Correcting declarations to reject usage the runtime already rejects is a bug fix and should be explained in release notes.

Retain prior contract inventories and compatibility fixtures when introducing a new revision. Record the affected contracts, old/new behavior, migration, and package release in the PR and release notes. Exact SVG bytes, font-dependent appearance, readable diagnostic wording, and advanced scene coordinates are not persistent interchange contracts; semantic route facts, ownership, documented failures, and diagnostic codes are.

Applications that persist model JSON must store its contract revision themselves, for example:

```js
import { compileRoute } from "@subvertic/vrl-core";

const result = compileRoute('route Archive\nstart\nrappel pitch height=12m rope=24m\nexit');
if (!result.ok) throw new Error(result.diagnostics.map(item => item.message).join("\n"));
const envelope = { contract: "vrl/model", revision: 9, model: JSON.parse(result.json) };
console.log(envelope.model.elements[1].id); // pitch
```

This envelope is application-owned, not a new VRL import/export API. VRL has no general JSON deserializer/schema validator: `JSON.parse` and TypeScript annotations do not validate untrusted saved data. Retain source and recompile when adopting a new model revision; do not send a normalized model back through `normalizeRoute`. See the existing [extension-field migration](domain-model.md#failure-determinism-and-compatibility).

## Explicit unknown rope: model revision 2

A rappel may declare `rope=unknown` while retaining a positive measured height. Its normalized rope is the literal string `"unknown"`, with a located `VRL_ROPE_LENGTH_UNKNOWN` warning. Known measurements and revision-1 fixture JSON stay unchanged; new readers must handle the union and preserve unknowns through persistence and rendering. This shipped in 0.3.0. [Full semantics and migration](unknown-rope.md).

```ts
import { compileRoute, summarizeRouteMeasurements } from "@subvertic/vrl-core";
import type { RopeDeclaration } from "@subvertic/vrl-core";

const result = compileRoute('route Evidence\nrappel R1 height=12m rope=unknown');
if (!result.ok) throw new Error("Invalid source");
for (const element of result.model.elements) if (element.type === "rappel") {
  const rope: RopeDeclaration = element.attributes.rope;
  const meters: number | null = rope === "unknown" ? null : rope.meters;
  if (meters !== null) throw new Error("Invented rope length");
}
const summary = summarizeRouteMeasurements(result.model.elements);
if (summary.maximumDeclaredRopeMeters !== null || summary.declaredRopeCount !== 0) throw new Error("Lost uncertainty");
```

## Explicit unknown height: model revision 3

Rappel `height=unknown` preserves a null physical delta and succeeds schematically with `VRL_GEOMETRY_HEIGHT_UNKNOWN`. Complete entrance/exit elevation profiles fail with that code as an error. Positioned stages/redirections require known height and otherwise fail with `VRL_DETAIL_REQUIRES_KNOWN_HEIGHT`. Other height scopes remain numeric. Introduced in 0.3.0. See [full semantics and migration](unknown-height.md).

```ts
import { compileRoute } from "@subvertic/vrl-core";
import type { RappelHeightDeclaration } from "@subvertic/vrl-core";

const result = compileRoute('route Evidence\nrappel R1 height=unknown rope=20m');
if (!result.ok) throw new Error("Invalid source");
for (const element of result.model.elements) if (element.type === "rappel") {
  const height: RappelHeightDeclaration = element.attributes.height;
  const meters: number | null = height === "unknown" ? null : height.meters;
  if (meters !== null) throw new Error("Invented physical height");
}
if (result.model.traversal.segments[0]?.verticalDeltaMeters !== null) throw new Error("Invented descent");
```

## Pool depth: model revision 4

Optional pool `depth` becomes `PoolDepthDeclaration = Measurement | "unknown"`; zero is valid. Other scopes retain literal depth extensions. Saved older models retain extension meaning, but recompiling pool source promotes numeric depth and rejects arbitrary prose. Rename old prose to `depth_note` or `note`. Introduced in 0.3.0. See [full semantics and migration](pool-depth.md).

```ts
import { compileRoute } from "@subvertic/vrl-core";
import type { PoolDepthDeclaration } from "@subvertic/vrl-core";

const result = compileRoute('route Evidence\npool P1 depth=0m');
if (!result.ok) throw new Error("Invalid source");
for (const element of result.model.elements) if (element.type === "pool") {
  const depth: PoolDepthDeclaration | undefined = element.attributes.depth;
  const meters = depth === undefined || depth === "unknown" ? null : depth.meters;
  if (meters !== 0) throw new Error("Lost explicit zero depth");
}
if (result.model.traversal.segments.length !== 0) throw new Error("Invented movement");
```

## Explicit swimming: AST revision 2 and model revision 5

`ElementType` includes `"swim"` with optional metric distance. Update exhaustive switches and element maps; older readers must be upgraded before reading swimming documents. Existing models retain meaning and earlier inventories remain available. Walking-only summaries exclude swim distances. See [semantics, profile limitations and migration](swimming.md).

```ts
import { compileRoute } from "@subvertic/vrl-core";
import type { ElementType } from "@subvertic/vrl-core";
const swimming: ElementType = "swim";
const result = compileRoute('route Evidence\nswim SW1 distance=12m');
if (!result.ok) throw new Error("Invalid source");
const element = result.model.elements[0];
if (element?.type !== swimming || element.attributes.distance?.meters !== 12) throw new Error("Lost swimming fact");
if (result.model.summary.totalDistanceMeters !== 0) throw new Error("Swimming counted as walking");
```

## Typed records

Import types from the owning package root using `import type`. The declarations in each published `src/index.d.ts` are the detailed field/signature reference, including every advanced helper. The following records form the supported data vocabulary:

| Owner | Types | Meaning and preconditions |
| --- | --- | --- |
| Core | `RouteAst`, `RouteElementAst`, `ParsedRouteAst`, `SourceMap`, `SourceSpan`, `LexToken` | Raw decoded strings and recovery syntax, not semantic validity. Parser ASTs always contain `source` and `sourceMap`; programmatic ASTs may omit them. Names may be null in recovery. [Syntax provenance](diagnostics.md) uses one-based UTF-16 coordinates and exclusive span ends. |
| Core | `Measurement`, `Inclination`, `Redirection`, `RouteElement`, `RouteModel`, `RouteSummary` | Validated known fields, separate string extensions, meters/percent units, normalized identities. `RouteElement` narrows by type: a rappel requires a `RappelHeightDeclaration` (metric value or `"unknown"`) and a `RopeDeclaration` (metric value or `"unknown"`), a climb requires height. A pool may carry `PoolDepthDeclaration`, including zero or explicit unknown. `anchor_count` remains integer **text**. [Domain constraints](domain-model.md) still require runtime validation. |
| Core | `Traversal`, `TraversalPoint`, `TraversalSegment` | Physical progression and explicit technical ownership, with annotations outside that progression. A connection has no element owner/direction and zero vertical delta; a technical segment has an owner, direction, and signed rise (positive for climbing) or null if unmeasured. |
| Core | `RouteLayout`, `LayoutPoint`, `LayoutNode`, `LayoutSegment`, `LayoutOptions` | Positioned traversal plus one node per element. Implicit boundary points have null element/index/id. Technical pixel deltas are downward-positive, unlike domain elevation deltas. Elevation fields are optional. [Layout contracts](api-reference.md#technical-traversal-and-geometry-validation) describe geometry constraints. |
| Core | `Diagnostic`, `BuiltinDiagnostic`, `RelatedLocation` | Error/warning severity, kind, message and positive source point; optional code/span/related locations. Built-in diagnostics include suggestion text. Custom ports may omit it and use their own kind/code strings. Use codes, not messages, for programmatic matching. |
| Core | `CompileResult`, `CompileOptions`, `CompilerPorts`, `CompilerOverrides`, `RouteCompiler` | Discriminated success/failure, synchronous ports, finite numeric output, processing budgets. [Port contracts](compiler-ports.md) specify stage order, override defaults, errors, and ownership. |
| SVG | `RenderOptions`, `Theme`, `RenderLayout`, `TopoScene` | Validated paint/layout inputs and advanced prepared presentation records. Optional points support historical caller-built layouts. [Scene records](rendering-scene.md) are inspection data, not persisted domain facts. |
| Diagram | `DiagramOptions`, `DiagramState`, `WarningDisplayOptions` | Combined compiler/renderer settings; a failed state has null derived values and an empty SVG. [State contracts](diagram-state.md) define precedence, escaping and caching responsibilities; [warning display settings](warning-presentation.md) belong to adapters, not compiler/render options. |
| Adapters | `VrlDiagramProps`, `VrlMarkupOptions`, `VrlLoadOptions`, `ReactFactory` | Framework-owned props, wrapper settings, async loader providers and the component factory port. Svelte subpaths export their typed default component. |

`ElementView` and `RouteView` describe the broader inputs of low-level helpers, including historical manually supplied records. They are not evidence that a value passed domain validation. Individual token parsers return `{ ok: true, value }` or `{ ok: false, reason }`; a successfully converted token can still violate a field's semantic range. Parsed redirection side text, for example, is unrestricted until normalization.

```ts
import { compileRoute } from "@subvertic/vrl-core";
import type { RouteModel } from "@subvertic/vrl-core";
import { renderTopoSvg } from "@subvertic/vrl-render-svg";

const result = compileRoute('route Typed\nstart\nrappel pitch height=12m rope=24m\nexit');
if (result.ok) {
  const route: RouteModel = result.model;
  console.log(renderTopoSvg(route, result.layout, { theme: "dark" }));
} else {
  // model, layout, and json are all null here.
  console.log(result.diagnostics.map(item => item.code));
}
```

## Overrides and failures

Partial `createRouteCompiler` overrides must preserve the default AST/model/layout types because omitted stages still use built-in implementations. Custom shapes require a complete `CompilerPorts<A, M, L, O>` set: AST, model, layout, and layout-option types respectively. This prevents a custom normalizer from accidentally feeding unrelated records into the default layout/export pipeline. Both composition functions retain their legacy optional/default geometry port at runtime; use complete wiring for custom shapes.

```ts
import { createRouteCompiler, parseVrl } from "@subvertic/vrl-core";
import type { CompilerPorts, RouteAst } from "@subvertic/vrl-core";

const ports: CompilerPorts<RouteAst, { title: string }, { title: string }, { prefix: string }> = {
  parse: parseVrl,
  validate: ast => ast.name === null
    ? [{ kind: "custom", severity: "error", message: "Missing name", location: { line: 1, column: 1 } }]
    : [],
  normalize: ast => ({ title: ast.name ?? "" }),
  validateGeometry: () => [],
  layout: (model, options) => ({ title: (options?.prefix ?? "") + model.title }),
  exportJson: model => JSON.stringify(model)
};
const compile = createRouteCompiler(ports);
const result = compile("route Custom", { layout: { prefix: "Topo: " } });
if (result.ok) console.log(result.layout.title); // Topo: Custom
```

Custom port records must be synchronous plain objects. Types reject Promise-returning ports, but cannot prove object prototypes, dense arrays, finite numbers, positive integer budgets, valid paint syntax, or cross-field relationships. Runtime guards remain authoritative. Custom parser ASTs still need the processing-limit envelope (`metadata`, `elements`, and each element's raw `attributes`). A budget failure before parsing returns the ordinary empty recovery AST, not a custom parser's additional fields; the failure union reflects this.

| Situation | Observable behavior |
| --- | --- |
| Malformed/semantically invalid source, exceeded processing budget, blocking geometry diagnostic | `ok: false`, diagnostics retained, model/layout/JSON null; diagram SVG empty |
| Warnings without errors | Success, diagnostics retained and rendering continues |
| Wrong source/configuration type, unknown layout/limit/theme token, malformed port result | `TypeError` when that boundary is reached |
| Unsupported numeric magnitude/range, invalid direct normalization invariant, inconsistent direct layout | `RangeError` |
| Malformed input to `tokenize` or `stripComment` | `SyntaxError` with a diagnostics array |
| Exception thrown by a supplied port | The same exception propagates; it is not converted into a source diagnostic |

`validateRoute`/`validateElement` expect well-shaped raw syntax records and report semantic problems; they are not general guards for arbitrary JavaScript values. Direct normalization checks its raw structural inputs before domain invariants. Direct layout requires a normalized/compatible model and valid geometry; `computeElevationLayout` additionally requires both endpoint elevations. Direct renderer helpers require their documented prepared inputs and do not repeat every facade guard. Compiler stages short-circuit: source failure may occur before layout/renderer options are inspected.

`exportRouteJson(RouteModel)` returns a string. Its broader legacy overload accepts other JavaScript values with native JSON behavior: undefined/function/symbol roots may return undefined; cycles and BigInt throw; `toJSON` methods run. Its replacer rejects unsupported numeric values. The compiler exporter port must always return a string, though a custom exporter may choose a non-JSON format.

## Identity, mutation and provenance

Explicit element IDs are case-sensitive and unique across the route; preserve them for references that must survive editing. Generated IDs are repeatable for unchanged ordered input, but insertion, removal, reordering or explicit reservations can renumber them. Array indexes, layout positions and object identity are not persistent identifiers. Equal compilations have equal data, not shared object references.

Normalized models detach maps, values, lists and source points from the AST. Layout elements refer to the input model's elements; positioned segments share their endpoint records with layout points. Diagram state reuses its compilation's records. These compilation outputs are mutable; editing a model does not recompute a previously created layout or SVG. Recompute downstream stages after changing data. `normalizeElement(element, counters)` intentionally updates caller-owned counters and cannot enforce route-wide uniqueness. Shared theme/symbol/localization definitions are frozen as described below. Scene records remain read-only by convention, without runtime freezing.

AST source text and source maps are excluded from model JSON. An element's `sourceLocation` is retained when present, and omitted from JSON when undefined. Adding a comment or whitespace can therefore change serialized JSON without changing route facts or explicit IDs. Consumers hashing semantic content must deliberately project out provenance; do not treat byte equality as route identity. JSON export preserves native property insertion order and array order; it does not promise canonical key sorting across independently constructed equivalent records.

## Rendering definition ownership

Exported `LIGHT_THEME`/`DARK_THEME`, resolved symbol profiles, and localization records are shared and frozen, including nested `elements` and `values` dictionaries. Their declarations are read-only. Strict-mode mutation attempts throw `TypeError`; reflective writes return false. In non-strict code, assignments/deletions may fail silently but cannot change a shared definition. Dictionary lookups consider own keys only: inherited names fall back or remain literal text instead of exposing prototype objects.

Use per-call `themeTokens`, `theme`, `language`/`locale`, and registered `symbology` selections. `resolveTheme` deliberately returns an owned, mutable copy. There is currently no custom symbol/localization dictionary option; copying those dictionaries supports application-owned UI only. Shared definitions have no mutation-based customization hook.

```js
import { createDiagramState } from "@subvertic/vrl-diagram";
import { DARK_THEME, resolveTheme } from "@subvertic/vrl-render-svg";

const localTheme = resolveTheme("dark", { water: "#176f91" });
localTheme.terrain = "#c8be9c";
const diagram = createDiagramState('route Custom\nstart\nrappel pitch height=12m rope=24m\nexit', {
  theme: "dark", themeTokens: localTheme, language: "es", symbology: "spanish"
});
console.log(diagram.ok); // true
console.log(resolveTheme("dark").terrain === DARK_THEME.terrain); // true
```

Previously unsupported writes to shared definitions could affect subsequent consumers. They now fail; migrate any such writes to explicit options or owned copies. This enforces the earlier read-only convention without changing record fields, existing export names, valid SVG output, or revision 1 AST/model/layout/diagnostic serialization. Unknown prototype-property selectors now follow the documented unknown-name fallback. The stricter runtime and declaration behavior must be noted in the next package release.

## Warning presentation and wrapper migration

Successful React, Svelte, SvelteKit, and string-markup diagrams now display warning diagnostics alongside their SVG by default. `showWarnings: false` suppresses only the panel. The added optional `warningsClassName` and `warningsLabel` props control CSS and the accessible name. These UI props do not belong in compiler/renderer options or change the state/diagnostic contract.

`diagramWarningText` is an additive stable export for the same pure warning selection. Custom presentations can use it or consume diagnostic records directly:

```js
import { createDiagramState, diagramWarningText } from "@subvertic/vrl-diagram";
import { renderVrlSvelteMarkup } from "@subvertic/vrl-svelte";

const diagram = createDiagramState('route "Short rope"\nrappel height=10m rope=5m');
const text = diagramWarningText(diagram);
const html = renderVrlSvelteMarkup("", {}, { diagram, warningsLabel: "Route warnings" });
if (!diagram.ok || !text.includes("Rope length is shorter") || !html.includes('role="status"')) {
  throw new Error("Expected nonblocking warnings beside a successful diagram");
}
if (diagramWarningText(diagram, false) !== "" || diagram.diagnostics.length !== 1) {
  throw new Error("Hiding warnings must retain diagnostic data");
}
```

Warning-only output gains an outer wrapper around the existing image and new warning panel. Image props stay on the image container. Review CSS/root-element assumptions, or disable the panel when supplying your own warning UI. Custom implementations of the structural `ReactFactory` port must accept element children as well as text for the nested panel; React itself already supports both. Clean success, failure markup, and all revision 1 state/AST/model/layout/diagnostic records remain unchanged. The warning panel shipped under the earlier 0.2.0 package names and under the canonical VRL names in 0.3.0. It needs no persisted-data migration. See the [full policy and verification limits](warning-presentation.md).

## Verification and migration

The revision-1 baseline introduced declarations without changing persisted data shapes. Revision 2 widens rappel rope values, revision 3 widens rappel height values, revision 4 promotes pool depth into a scoped known field, revision 5 adds explicit swimming (AST revision 2), revision 6 promotes element phase membership, revision 7 promotes swim-owned explicit pool references, revision 8 adds explicit jumping (AST revision 3), and revision 9 adds [landing pool references](pool-references.md#landing-pools). Retain source and upgrade readers before storing unknown declarations. Existing entry points and state factory signatures remain available. TypeScript consumers should handle the `ok`, height and rope unions and optional fields, keep extension strings in `extensions`, and supply complete custom ports when changing pipeline shapes. JavaScript users may import the same types in JSDoc.

`make check` runs test-policy/inventory checks, positive/negative consumer type checks, behavioral tests with coverage thresholds, selected mutation probes, package dry runs, and an isolated consumer check using actual tarballs. See [behavioral verification and replay](testing.md) for invariant oracles and limits. Negative fixtures must keep producing errors (`@ts-expect-error` fails if an invalid call becomes accepted). Checks exercise real React/Svelte types, custom ports, null failure outputs, units, required fields, configuration mistakes, exception behavior, saved model compatibility, identity and provenance effects. Packed checks preserve locked dependency resolutions, replace workspace links with the tarballs under test, and run `npm ci --offline` with the configured npm cache. No registry metadata or registry access is needed after dependency installation.

Each behavioral test uses one assertion. Coverage remains a 100% target, supplemented by explicit expected facts, deliberate failures, export/declaration inventory checks, and saved revision-1 and revision-2 model fixtures. The revision-2 artifact pins its original producing commit and covers unknown rope with known-height stage/redirection details. Changes to these fixtures require a compatibility explanation, not automatic snapshot regeneration.

## Explicit route measurements

`summarizeRouteMeasurements(elements, metadata?)` is an additive advanced core export. `RouteMeasurementSummary` separates declared totals, observed height, rope and walk measurements, counts and null unknowns. The explicit helper adds nullable `maximumRecordedRappelHeightMeters`, `recordedRappelHeightCount` and `rappelHeightsComplete`. The legacy `RouteSummary` remains unchanged; revision-2 unknown ropes are excluded from numeric observations. The total-distance warning preserves successful compilation and both source quantities; it adds a diagnostic code without changing failure envelopes. See [summary meaning and provenance](route-summary.md) for migration from the ambiguous legacy names and the partial-total comparison policy.

```ts
import { compileRoute, summarizeRouteMeasurements } from "@subvertic/vrl-core";
import type { RouteMeasurementSummary } from "@subvertic/vrl-core";

const result = compileRoute('route Survey\nmetadata total_distance=20m\nwalk distance=25m\nwalk');
if (!result.ok) throw new Error("Expected a nonblocking summary conflict");
const observations: RouteMeasurementSummary = summarizeRouteMeasurements(result.model.elements, result.model.metadata);
if (observations.declaredTotalDistanceMeters !== 20 || observations.summedWalkDistanceMeters !== 25
    || observations.measuredWalkCount !== 1 || observations.walkCount !== 2
    || observations.maximumDeclaredRopeMeters !== null
    || result.diagnostics[0]?.code !== "VRL_TOTAL_DISTANCE_BELOW_WALK_SUM") {
  throw new Error("Declared and observed quantities must remain separate");
}
console.log(observations);
```

## SVG instance namespaces

`RenderOptions.idPrefix` and the final namespace argument on SVG fragment helpers are additive next-minor APIs. Existing defaults and model/layout/diagnostic revisions remain unchanged. `TopoScene.identifiers` exposes the resolved marker identity as inspection data. See [namespace validation, duplicate handling, and adapter ownership](svg-identifiers.md).

This example is typechecked and executed against all seven packed packages by `check:packed`:

```ts
import { createDiagramState } from "@subvertic/vrl-diagram";

const source = "route Repeated\nrappel height=10m rope=20m\nexit";
const overview = createDiagramState(source, { idPrefix: "overview", theme: "light" });
const detail = createDiagramState(source, { idPrefix: "detail", theme: "dark" });
if (!overview.ok || !detail.ok ||
    !overview.svg.includes('id="overview-arrow"') || !overview.svg.includes('url(#overview-arrow)') ||
    !detail.svg.includes('id="detail-arrow"') || !detail.svg.includes('url(#detail-arrow)') ||
    overview.json !== detail.json) {
  throw new Error("SVG instances must resolve distinct markers without changing route facts");
}
```

## First-party icon contracts

`@subvertic/vrl-icons` publishes deeply immutable registry definitions, exact geometry, explicit mappings, standalone SVGs and typed `/registry`, `/semantics` and `/svg` entry points. The SVG renderer's `symbols` option is additive; `annotations` and `minimal` require soft terrain. Advanced scene consumers gain an icon marker variant, optional annotation slots/legend entries and terrain contour points. Existing defaults, compiler records, persisted JSON and namespace policy remain unchanged. See [compatibility and limits](annotation-icons.md).

```ts
import { getIcon, renderIcon, renderIconGeometry, resolveAttributeIconId } from "@subvertic/vrl-icons";
import { createDiagramState } from "@subvertic/vrl-diagram";

const source = 'route Icons\nstart\nrappel R1 height=18m rope=40m anchor=bolts anchor_count=2\nexit';
const annotated = createDiagramState(source, { style: "soft-terrain", symbols: "annotations" });
const minimal = createDiagramState(source, { style: "soft-terrain", symbols: "minimal" });
if (!annotated.ok || !minimal.ok || annotated.json !== minimal.json
    || !annotated.svg.includes(renderIconGeometry("bolt")) || minimal.svg.includes("data-vrl-icon=")) {
  throw new Error("Pictograms must preserve route facts and have an equivalent minimal presentation");
}
if (resolveAttributeIconId("anchor", "bolts") !== "bolt" || !Object.isFrozen(getIcon("bolt"))) {
  throw new Error("Canonical anchor mapping and immutable definitions are required");
}
console.log(renderIcon("tree", { decorative: true, size: 24 }));
```

## Readable row presentation

`flow: "rows"` is an opt-in renderer policy, with exact supported widths, readable fixed fonts and intact technical sections. Domain records and interchange versions remain unchanged. Dynamic scene options return a `TopoScene | RowTopoScene` union; literal absent/continuous flow retains the existing type. See [row policy](row-layout.md).

```ts
import { compileRoute } from "@subvertic/vrl-core";
import { computeTopoScene, renderTopoSvg } from "@subvertic/vrl-render-svg";

const source = 'route Rows\nstart\nrappel R1 height=18m rope=40m anchor=bolts anchor_count=2\nwalk W1 distance=120m\nexit';
const result = compileRoute(source, { layout: { width: 320 } });
if (!result.ok) throw new Error("The row example must compile");
const scene = computeTopoScene(result.model, result.layout, { style: "soft-terrain", flow: "rows" });
if (scene.viewBox.width !== 320 || scene.rows.length !== 4
    || scene.rows[0]?.outgoing?.code !== scene.rows[1]?.incoming?.code) {
  throw new Error("Rows must preserve their exact width and paired continuation identity");
}
console.log(renderTopoSvg(result.model, result.layout, { style: "soft-terrain", flow: "rows", symbols: "annotations" }));
```

## Ordered descriptions and monochrome rows

The next-minor renderer facade adds `describeRoute` and `renderRouteText`, with typed `RouteDescription`/`RouteDescriptionEntry` records. `RenderOptions.monochrome` requires soft-terrain rows; nonempty theme overrides fail. SVG metadata carries the complete projection, with namespaced title/description IDs; framework wrappers no longer default to an image role. Model/DSL revisions are unchanged. See [accessibility, external-image embedding and print limits](accessible-output.md).

```ts
import { compileRoute } from "@subvertic/vrl-core";
import { describeRoute, renderRouteText, renderTopoSvg, type RouteDescription } from "@subvertic/vrl-render-svg";

const result = compileRoute('route Canyon\nwalk W1 distance=120m', { layout: { width: 320 } });
if (!result.ok) throw new Error("Invalid route");
const description: RouteDescription = describeRoute(result.model);
const html = renderRouteText(result.model, { idPrefix: "canyon" });
const svg = renderTopoSvg(result.model, result.layout, { flow: "rows", style: "soft-terrain", monochrome: true, idPrefix: "canyon" });
if (description.entries[0]?.facts[0] !== "Walking distance: 120m") throw new Error("Lost distance");
if (!html.includes('id="canyon-text"') || !svg.includes('aria-describedby="canyon-description"')) throw new Error("Lost description relationship");
```

## Explicit phase membership: model revision 6

Element `attributes.phase?: RoutePhase` accepts `"approach" | "canyon" | "return"`. Omission stays unspecified; labels do not propagate, impose a phase order or change traversal/summary scope. Source notes keep free-form text, while programmatic notes may carry typed membership. Existing stored extension values remain literal; recompiling old phase prose requires renaming it to `phase_note` or moving it to `note`. AST revision 2 and all other structures retain their revisions. See [the complete contract and migration](route-phases.md).

```ts
import { compileRoute, type RoutePhase } from "@subvertic/vrl-core";
import { describeRoute } from "@subvertic/vrl-render-svg";

const result = compileRoute('route Example\nwalk W1 distance=5m phase=approach\nwalk W2 distance=2m');
if (!result.ok) throw new Error("Invalid source");
const first = result.model.elements[0];
const second = result.model.elements[1];
if (first === undefined || second === undefined) throw new Error("Missing elements");
const phase: RoutePhase | undefined = first.attributes.phase;
if (phase !== "approach" || second.attributes.phase !== undefined) throw new Error("Invented membership");
if (!describeRoute(result.model, { language: "es" }).text.includes("Fase: aproximacion")) throw new Error("Lost phase");
```

## Explicit pool associations: model revision 7

Optional swim-only `attributes.pool_ref` is an exact string ID resolved against explicitly identified pools in the raw route. Omission does not infer association. Whole-route validation and normalization reject dangling or wrong-type targets; isolated element helpers validate syntax only. Saved `extensions.pool_ref` stays literal; recompiling previous arbitrary prose requires a `pool_note` or `note` migration. AST revision 2 and all other structural revisions remain unchanged; diagnostic codes are additive. See [ownership, failures and migration](pool-references.md).

```ts
import { compileRoute } from "@subvertic/vrl-core";
import { describeRoute } from "@subvertic/vrl-render-svg";

const result = compileRoute('route Example\npool P1 depth=2m\nswim SW1 pool_ref=P1');
if (!result.ok) throw new Error("Invalid association");
const swim = result.model.elements[1];
if (swim?.type !== "swim") throw new Error("Missing swim");
const reference: string | undefined = swim.attributes.pool_ref;
if (reference !== "P1") throw new Error("Lost reference identity");
if (!describeRoute(result.model, { language: "es" }).text.includes("Referencia de poza: P1")) throw new Error("Lost association");
```

## Jump vocabulary: AST revision 3 / model revision 8

`jump` expands the closed element union. Update exhaustive readers and maps before accepting it; existing valid source and saved revision-7 pool associations preserve their meaning. `JumpHeightDeclaration` requires a positive metric or exact unknown. Jump known fields are height, flow, phase and landing; other source fields are literal extensions. Existing traversal/layout/diagnostic structures retain revision 1. [Scope and migration](jumping.md).

```ts
import { compileRoute, type JumpHeightDeclaration } from "@subvertic/vrl-core";
const result = compileRoute('route Example\njump J1 height=unknown');
if (!result.ok) throw new Error("Expected schematic jump");
const jump = result.model.elements[0];
if (jump?.type !== "jump") throw new Error("Expected jump");
const height: JumpHeightDeclaration = jump.attributes.height;
if (height !== "unknown") throw new Error("Unknown must remain explicit");
if (result.model.traversal.segments[0]?.verticalDeltaMeters !== null) throw new Error("Missing height cannot become zero");
```

## Landing references in model revision 9

A jump or rappel with `landing=pool` may now carry `attributes.landing_pool_ref`, a literal pool ID. All other contracts keep their revisions. Saved v8 extensions remain literal. Audit legacy source keys and upgrade readers before recompiling. [Migration and executable example](pool-references.md#landing-pools).

### Opt-in publication review

`reviewRoutePublication` is an advanced core export in the [publication guide](publication.md). The decision is separate from persisted route JSON and does not change draft compilation.
