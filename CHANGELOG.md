# Changelog

This project follows Semantic Versioning once public releases begin.

## 0.5.0 - 2026-12-29

Upgrade the seven `@subvertic/vrl-*` packages together. This release keeps the Node and framework requirements of 0.4.0. The AST stays at revision 3 and the normalized model advances to revision 9.

**Migration from 0.4.0.** Check any `landing_pool_ref` extensions on jumps and rappels before recompiling. Keep the key only for an explicit pool ID with `landing=pool`. Rename unrelated text to `landing_note` and keep `pool_ref` for swims. Upgrade saved-model readers and regenerate the model and layout together from the same source.

**Publication limits.** The [review and print workflow](docs/publication.md) supports document preparation. Physical print and independent reader trials remain open. See the [publication decision](docs/research/experiments/007-publication-decision.md) before distributing an edition.

- Keep complete [row sections and warnings](docs/publication.md#printing-a-reviewed-row-edition) together when printing reviewed HTML on A4 or Letter. Oversized editions print as labeled text.
- Preserve station sides, hazard types, endpoint notes, crowded stages, redirections, pool details and declared flow. Mark estimated row elevations and reject mixed model and layout revisions.
- Distinguish partial height totals. [Model revision 9](docs/pool-references.md#landing-pools) lets jumps and rappels identify the pool at their landing. The swim field remains separate.
- Add [publication review and saved editions](docs/publication.md) and a separate [evidence companion](docs/route-evidence.md). Review decisions bind to the source. Exports retain warnings and suppress editions when disclosure is denied.
- Update the minimum development fixture to Vite 8.4.4. Upgrade workspace development tools while retaining separate minimum and current consumer tests.
- Document [research decisions](docs/research/experiments/007-publication-decision.md) and limits. Experiments on alternative routes and techniques leave the grammar unchanged.

## 0.4.0 - 2026-12-29

All seven packages were [published with provenance](https://github.com/OneTesseractInMultiverse/vrl/actions/runs/52576525689) from the source tagged on December 2. This release uses model revision 8.

- **Breaking for Svelte applications.** Both adapters require Svelte 5.57.1 or later. The SvelteKit adapter also requires SvelteKit 3.1.1 and Node 22.17.0 or later. Applications using TypeScript can obtain component props with `ComponentProps<typeof VrlDiagram>`.
- Update the workspace and packed application dependencies to patched versions. A separate strict-install profile exercises the six packages that support Node 20. See the [compatibility matrix](docs/framework-compatibility.md).

## 0.3.0 - 2026-12-01

This minor release brings the seven canonical `@subvertic/vrl-*` packages to version 0.3.0. Applications using the short package names from 0.2.0 must update their imports and dependency names together.

- Verify release tags from protected main before checking out package sources. Publishing uses a manual dispatch and a branch-restricted npm environment. Local publication uses npm’s interactive authentication.
- Bound diagnostic feedback and aggregate technical drawing output. Continuous soft-terrain and annotation label placement queries a vertical index; existing fixtures retain their layout.

- Add `summarizeRouteMeasurements` with explicit declared rope maximum, recorded-walk sum, observation counts, declared totals and nullable unknowns. Deprecate ambiguous legacy rope/distance names while preserving all revision 1 model-summary fields and JSON.
- Warn when a declared total distance is below recorded walk distances, using exact source-decimal comparison. Preserve both quantities; invalid fields suppress the comparison, and missing/equal/larger totals do not trigger false warnings.
- Document aggregate provenance, partial information, net elevation versus total descent, and the compatibility policy. Add correctness/failure, packed typing, saved JSON and executable documentation checks without runtime dependencies.

- Add explicit jumps with measured/unknown vertical height, scoped observations, downward ownership and bilingual schematic output without ladder rungs.
- Publish AST revision 3 / model revision 8 migration, executable jump examples and narrow visual/accessible regression evidence.

- Add optional swim-only `pool_ref` associations to explicit pool IDs, including forward/backward references and located failures for missing, wrong-type or blank targets. Preserve geometry, annotations and route-wide summaries.
- Introduce model revision 7 with legacy-extension migration, exact bilingual reference labels, executable examples, visual/browser checks and a wrong-target mutation witness.

- Add optional explicit approach/canyon/return membership for route elements, with localized text in every view and no inherited phases, geometry changes or phase totals. Source notes remain literal; invalid category values fail. Correct the Spanish walk title to `Caminata` so return and unspecified walks are not labeled as approach.
- Introduce model revision 6 for the promoted phase field with legacy-extension migration, executable examples, visual/browser checks and a semantic mutation witness.

- Add explicit `swim` itinerary elements with optional metric distance, separate from pool features and walking totals. Preserve unknown distance, flow, notes, bilingual text and compressed/icon/monochrome output.
- Introduce AST revision 2 / model revision 5 for the expanded element union; retain prior fixtures and document exhaustive-reader migration. Reuse the existing swim icon, update legends and add two aquatic gallery views.

- Add optional pool-only `depth` as nonnegative metric or explicit unknown, with bilingual visible/text facts and no movement, category, geometry or summary inference.
- Introduce model revision 4 and `PoolDepthDeclaration`; retain historical extension-depth rendering and document source migration from arbitrary depth prose.

- Add explicit unknown rappel height with null physical motion, schematic warnings and strict failure for complete elevation profiles or positioned stage/redirection details. Preserve localized uncertainty in visual/text output.
- Introduce normalized-model revision 3 and `RappelHeightDeclaration`; readers must narrow before numeric access. Retain earlier revision fixtures.

- Add explicit `rope=unknown` for rappels with known height, a located warning and complete bilingual visual/text preservation. Numeric observation summaries exclude unknown ropes; known documents retain their previous behavior.
- Introduce normalized-model contract revision 2 and `RopeDeclaration` typing (`Measurement | "unknown"`); consumers must narrow before numeric access. Readers of earlier revisions can use the migration guide for this union extension.

- Publish the canyon capability matrix and executable dry, aquatic-observation and approach/return cases. Keep unmodeled movements, phase boundaries and escape relationships explicit; cave expansion remains deferred.

- Record the first documentary-fidelity experiment with per-fact conversion losses and executable failure probes; preserve unresolved measurements and distinguish evidence carriage from technical route semantics.

- Publish the canyon research charter, bounded experiment register and evidence-to-delivery decision process; keep pending practitioner studies separate from implementation results.

- Establish the first source-backed canyon document inventory, reserved holdout and predeclared fidelity/reader evaluation protocol. Source uncertainty and pending practitioner review remain explicit.

- Exercise standalone SVGs, external images and adjacent HTML descriptions in packed consumers, with independent bounds, row-text collision, local-reference, structural raster and malformed-output controls. Fix external descriptions collapsing to a section label by using a visible heading instead of `aria-label` on the referenced section.

- Publish the canyon visual specification and a reproducible thirteen-view element/state gallery with pinned synthetic facts, explicit warnings and independent semantic checks. Keep optional styles and baseline acceptance distinct from pending practitioner research.

- Add complete ordered English/Spanish route descriptions and visible native HTML alternatives through `describeRoute` and `renderRouteText`. Preserve supplied facts, canonical movement/annotation ownership and explicit unknowns across visual modes.
- Add controlled light/dark monochrome soft-terrain rows, dashed contours and full station words; non-lateral stations no longer acquire false left-side marks. Document contrast, intrinsic readability and print limits.
- Give SVG sole default ownership of image semantics through namespaced title/description references and language attributes; framework wrappers no longer default to `role="img"`. Regenerate precomputed states to adopt the new metadata.
- Verify independent bilingual facts, five semantic fault probes, actual browser accessibility trees and suppressed-background print cues. Add reproducible galleries and a browser PDF exporter; representative assistive-technology/practitioner review remains pending.

- Add opt-in soft-terrain `flow: "rows"` with readable fixed-size text, intact technical sections, matched continuations and explicit walking-distance breaks. Preserve canonical facts, enforce width/resource constraints, and provide documented 320/736-unit exports.

- Add the first-party `@subvertic/vrl-icons` package with original immutable geometry, typed public APIs, standalone SVG assets and deterministic generation checks. Release order and packed consumers include all seven workspaces.
- Keep standalone and renderer icons transparent: remove the node-icon backing square and text halo, preserve original strokes and abbreviations, and demonstrate host-controlled light, dark and checkerboard backgrounds.
- Add explicit `symbols: "icons"` node pictograms and soft-terrain `annotations`/`minimal` modes. Selected pilot icons sit beside factual labels with reserved stroke bounds, protected geometry clearance and equivalent text/coordinates when hidden. Default exports remain unchanged.
- Document pilot mapping, unknown-value fallbacks, full counts, declared rope meaning, decorative accessibility, next-minor scene additions, and the reproducible light/dark gallery. Narrow continuations and complete accessible descriptions are documented in their dedicated guides.


- Document function responsibilities, parameters, outputs and failure/ownership contracts across packages, declarations, callbacks, tooling and tests; enforce coordinator/computation tags and complete signatures in the documentation quality gate.

- Refresh the documentation/example catalogs, align quick starts with the fictional canyon fixture, clarify current aggregate meanings and committed-version publication, and document style/namespace options across adapters. Verify standalone example facts, warnings, quick-start copies and regenerated SVG artifacts in the documentation gate.

- Add optional `style: "soft-terrain"` canyon diagrams with neutral terrain, directed technical curves, restrained symbolic pools, explicit uncertainty and declared rope/anchor labels. Preserve classic defaults, canonical ownership, measurements, stages, redirections and notes.
- Extend advanced scene inspection with style/terrain/pool records and the `curve` technical-shape variant; exhaustive shape consumers must handle that case. No model/DSL revision or runtime dependency change.
- Add a reproducible fictional visual gallery, independent fact and failure tests, four semantic mutation probes, and packed SSR/hydration/style-update checks. Document schematic limits and pending practitioner evaluation.

- Add caller-controlled `idPrefix` namespaces for SVG marker definitions/references and advanced fragment helpers. Validate bounded ASCII prefixes, preserve deterministic standalone defaults, and keep namespace ownership in the embedding application.
- Document stable per-instance namespaces across framework SSR/hydration, duplicate-prefix behavior and precomputed states. Add correctness/failure, type, and packed browser regressions for neighboring same-route diagrams with different themes and namespace updates. No runtime dependency or route-model change.

## 0.2.1 - Unpublished preparation for 0.3.0

- Restore the `vrl-` project prefix in all six npm package names under the `@subvertic` organization. Update internal dependencies, imports, examples, public contracts, packed consumer fixtures, and release tooling together.
- Preserve existing correctly named package history. Consumers of the incorrectly named 0.2.0 packages must switch dependencies and imports to `@subvertic/vrl-core`, `@subvertic/vrl-render-svg`, `@subvertic/vrl-diagram`, `@subvertic/vrl-react`, `@subvertic/vrl-svelte`, and `@subvertic/vrl-sveltekit` at 0.3.0. The package rename itself preserves the runtime APIs.

## 0.2.0 - 2026-09-26

- Published with incorrect package names lacking the `vrl-` prefix; the correction is prepared in 0.2.1.

- Configure npm publication through verified release tags, complete workspace and framework-consumer gates, isolated OIDC publishing, and manual validation/resume operations. Correct package repository metadata for provenance.
- Separate release planning/preparation from publication. Add rollback for caught preparation failures and integrity-checked recovery from partial publication, with explicit correctness/failure tests and bootstrap guidance.

- Extract all tagged VRL fences in repository documentation and verify complete documents, explicit fragments and deliberate failures against reviewed model, diagnostic and physical-geometry expectations. Source fingerprints and inventory checks reject stale or missing examples.
- Make normative budget, numeric-range, enum-context and ID-prefix tables executable checks against domain policies. Document failure examples, trust/compatibility boundaries and the explicit progression needed by the measured metadata fragment.
- Add focused documentation checks and contributor/release guidance while preserving runtime APIs, package dependencies and the configured coverage target.

- Add locked, isolated framework consumers of all six packed packages. Verify React 18/19 and Svelte 4/5 with SvelteKit production builds, SSR, browser hydration, updates, asynchronous loads and precise failure output.
- Exercise the declared Node 20.0.0 package floor and current LTS/current runtimes with strict peers and engines. Reject unsupported framework peers and invalid package entries; retain the separate workspace quality gate and JavaScript coverage target.
- Document the exact compatibility matrix, setup versus offline execution, verification limits and fixture maintenance. Keep browser/build tooling outside published runtime packages.

- Separate raw syntax factories, strict normalization, token conversion, field assessments, relationship policies, type/identity allocation, and route summaries. Domain normalization depends only on domain computations; syntax factories remain at the application boundary.
- Normalize only valid applicable known fields into `metadata`/`attributes`; preserve other strings in separate route/element `extensions` maps. This is a model/JSON path change for descriptive data, with documented migration and renderer compatibility for older supplied models.
- Reject malformed raw normalization inputs and invalid/missing known fields instead of retaining invalid tokens. Share invariant policies with source validation, preserve warning-only cases and physical traversal, and detach normalized values/source points from input records.
- Add single-assert domain-contract tests for deliberate failures, input immutability, extension classification, annotation/technical conservation, and renderer compatibility. No runtime dependencies or public exports added.

- Separate default compiler wiring into composition and JSON serialization into an output adapter. Keep the application as a coordinator over application-owned synchronous contracts and domain policies, preserving public entry points and the optional geometry default.
- Check compiler wiring and adapter result envelopes, reject asynchronous/malformed results with port-specific errors, and preserve source diagnostics, failure ordering, numeric guards, and unchanged adapter exceptions.
- Add alternate-adapter substitution/failure tests and a focused inward-import boundary check. Document compiler contracts and compatibility; no runtime dependencies or public exports added.

- Retain declaration, identity, and attribute key/value spans in an AST source map, including repeated metadata lines. Semantic errors/warnings now highlight original values; missing fields and duplicate declarations retain precise primary and related ranges.
- Add stable codes to every built-in diagnostic and optional end-exclusive spans without changing readable messages/suggestions. Extend diagnostic construction with optional code/range metadata and document the complete catalog and compatibility rules.
- Pass syntax provenance separately to element and geometry validation. Preserve legacy point-location fallbacks and unchanged normalized model/layout/JSON shapes; no dependencies added.
- Add single-assert regressions for metadata on line four, Unicode/CRLF/indentation, quoted escapes, duplicate recovery, independent errors, adapters, stable codes, legacy callers, immutability, and successful input.

- Bound compiler and standalone parser workloads with configurable UTF-8 source/line bytes, physical lines, elements, and stage/redirection list entries. Check source before parser calls and AST budgets before semantic validation; stop incremental parsing at element/list overflow.
- Report exceeded budgets as structured `limit` errors with null compiled outputs. Keep invalid configuration and unrelated programming exceptions distinct, and preserve caller options through immutable per-call limits.
- Replace variadic diagnostic collection with iterative appends, eliminating stack overflows for large error/warning batches. Preserve the existing iterative layout extrema computations and verify weighted/elevation layouts and minimum-gap adjustment with 150,000 elements/points.
- Document budget defaults, exact boundaries, UTF-8 counting, recovery ASTs, the optional parser-port argument, and low-level helper responsibilities. Add single-assert correctness/failure regressions without dependencies.

- Share a domain-owned field specification across classification, validation, and normalization, with explicit applicability, required fields, parsers, units, ranges, list grammar, and enum vocabularies. Preserve extension attributes and existing normalized field types.
- Validate climb exposure and reject empty applicable enums. Reject empty stage/redirection entries instead of silently discarding them. Document contextual vocabularies and the existing inclination range greater than 0% through 100%.
- Compare stage totals and height exactly on the six-decimal source grid, eliminating false warnings for `0.1m+0.2m` versus `0.3m` while retaining warnings for a one-millionth mismatch. Keep floating-point model, geometry, and JSON behavior unchanged.
- Separate field diagnostics and cross-field relationships from route validation orchestration. Add correctness, boundary, extension-preservation, and compilation-failure tests with one assertion per test and no new dependencies.

- Preserve full declared anchor counts in rappel details, anchor accessibility labels, and the top-level SVG description. Keep the existing mark-count helper limited to drawing decisions.
- Draw at most four anchor circles with explicit `+N` overflow, using shared placement records for rendering and canvas fitting. Separate quantity reading, display limits, placement, and formatting without changing core quantities or adding dependencies.
- Document missing/invalid count behavior, localization, helper compatibility, and the overflow convention; add single-assert value, boundary, fitting, accessibility, and failure regressions.

- Preserve stage lengths, stage boundaries, and redirection anchors for direct and slab technical lines through shared segment rendering. Keep localized text and accessible redirection labels for every supported shape, and include stage/redirection summaries with their feature IDs in the top-level SVG description.
- Include annotation extents in scene fitting independently of line shape. Preserve measured-slope placement, endpoint clearance, and the existing ladder appearance; append an optional language argument to the direct-segment helper without changing its existing argument order.
- Document shape-independent annotation behavior and add single-assert value, position, ownership, canvas-fitting, localization, and failure regressions without new dependencies.

- Reserve all explicit element IDs before generation and allocate unique IDs across every element type in a route. Preserve existing numbering where it does not collide, with deterministic skipping of forward and cross-type reservations.
- Reject duplicate, blank, and non-string explicit IDs through a shared domain policy. Source failures include both declaration locations for duplicates and stop all derived output; direct normalization rejects invalid identifiers with `RangeError`.
- Document route-wide identity scope, per-type sequencing, standalone helper limitations, cache migration, and the distinction between deterministic generation and persistence across edits. Add single-assert allocation and failure regressions without new dependencies.

- Enforce one route declaration before metadata and elements. Keep repeated metadata lines with distinct keys, and reject metadata after any element, including notes/hazards.
- Reject repeated attribute keys even when their values match. Preserve first values only in the recovery AST, with optional diagnostic `relatedLocations` for the original declaration or ordering boundary; readable diagnostics include both coordinates.
- Separate document-order transitions and attribute parsing from parser orchestration. Document precise cosmetic brace handling, duplicate scopes, failure propagation, and recovery compatibility. Add single-assert correctness/failure regressions without runtime dependencies.

- Format raw summary titles before XML escaping so names such as `R&D <Canyon>` remain valid in standalone SVG. Prepared summary lines now contain display text; accessible titles/descriptions and the normalized model preserve original case.
- Share XML 1.0 character validation between text and attributes. Reject invalid controls and unpaired surrogates with `TypeError`, validate original detail text independently of wrapping, and preserve carriage returns through character references. Document rendering failures independently of core source diagnostics.
- Add independent XML parsing and recovered-text regressions for special titles, Unicode boundaries, literal entity strings, malformed characters, and framework adapter propagation. No dependencies added.

- Fit complete SVG content, including labels, technical decorations, annotations, terrain, the summary, and the legend. Grow the viewport deterministically instead of clipping long routes to the requested width.
- Add `computeTopoScene` for prepared presentation records and final bounds. Keep physical coordinates unchanged, move the summary above route content and the legend below all labels, and document provisional core dimensions and potentially negative viewport origins.
- Separate presentation computation, bounds fitting, and SVG serialization without adding runtime dependencies. Reject unsupported derived canvas dimensions and add independent primitive-containment, determinism, immutability, and failure regressions.

- Bound source measurements to an absolute magnitude of 1000000000m and six fractional digits; reject nonfinite conversions, unsafe anchor counts, and invalid numeric fields in metadata and all element types. Preserve valid zero/negative elevations and canonicalize negative zero.
- Guard computed model/layout quantities and custom compiler port outputs; JSON export rejects unsupported numbers instead of silently writing null. Document numeric limits and binary floating-point precision.
- Rename the example's descriptive metadata `rope="1x60m"` to `rope_inventory="1x60m"`, keeping `rope` consistently numeric.
- Separate note/hazard annotations from physical traversal and attach them to reached boundaries. Preserve source-order nodes, annotation visibility, technical ownership, and elevation profiles when annotations move.
- Bind endpoint elevations to explicit start/exit markers or implicit outer boundaries. Reject duplicate or misplaced markers, and prevent annotations from absorbing residual elevation or hiding contradictory technical profiles.
- Add `traversal.annotations` and annotation-node `anchorPointIndex`; cached models from before this change must be re-normalized. Document attachment rules and the distinction between physical points and visual annotation rows.

- Add a dependency-free lexer with typed tokens, original source spans, explicit quoted forms, and assignment separators outside quotes. Preserve labels such as `start "A=B"` and decode supported escapes exactly once.
- Report unfinished strings/escapes, unsupported escapes, and invalid token adjacency as blocking syntax diagnostics. Document lexical rules and compatibility behavior; raw token/comment helpers now throw structured `SyntaxError` on malformed input.
- Validate finite numeric layout configuration and supported renderer themes/paint before rendering; XML-encode all dynamic SVG attributes.
- Reject numeric strings, invalid ranges, unknown layout/theme-token keys, and unsupported paint syntax. Invalid horizontal scales and theme names no longer silently select defaults; configuration errors throw `TypeError` or `RangeError`.
- Document the trusted-markup contract for caller-supplied `diagram.svg`. Add independent XML structure, valid configuration, and deliberate failure regressions, using a test-only XML parser without adding runtime dependencies.
- Preserve every adjacent rappel, downclimb, and climb through canonical technical traversal segments, including leading climbs and trailing descents.
- Diagnose inconsistent and underdetermined elevation geometry; never distribute residual elevation over declared technical motion.
- Add normalized traversal and positioned segment contracts. Custom node-only renderer layouts must be recomputed; ambiguous single-owner helper calls now fail explicitly.
- Add independent direction, elevation, annotation, boundary, determinism, and failure regressions for all nine ordered technical-element pairs.

Initial vertical slice:

- Core parser, validation, normalization, layout, and JSON export.
- SVG renderer with federation-oriented symbology profiles and a tropical snake hazard extension.
- React and Svelte adapters.
- Self-contained test suite with 100 percent coverage thresholds.
- Open source project scaffolding for MIT-licensed npm publication.
