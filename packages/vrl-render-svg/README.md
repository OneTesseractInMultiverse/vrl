# @subvertic/vrl-render-svg

In version 0.5.0, the advanced `renderRowPrintBlocks` helper projects a validated row layout into ordered SVG blocks. For paged HTML with review and warning context use [the diagram publication API](https://github.com/OneTesseractInMultiverse/vrl/blob/main/docs/publication.md#printing-a-reviewed-row-edition).

Bundled declarations cover every public export. See the [API stability, typed contracts, and revision policy](https://github.com/OneTesseractInMultiverse/vrl/blob/main/docs/public-contracts.md). Runtime entry points remain available.

Model revision 2 permits explicit `rope=unknown` on rappels with known height. Classic and soft-terrain output retain localized declared-rope/unknown wording in visible details and accessible alternatives, including narrow monochrome rows. Numeric drawing geometry continues to use height, never an invented rope length. See [semantics and migration](https://github.com/OneTesseractInMultiverse/vrl/blob/main/docs/unknown-rope.md); this behavior is intended for the next minor release.

Shared themes, symbol profiles, and localization dictionaries (including nested labels/values) are frozen and typed read-only. Strict-mode writes throw `TypeError`. Customize each render through `themeTokens`, `theme`, `language`/`locale`, and the registered `symbology` profiles. `resolveTheme` returns an owned mutable copy without changing defaults; custom symbol/localization dictionaries are not renderer options. Unknown selectors, including prototype-property names, use the documented fallback. See [mutation behavior and migration](https://github.com/OneTesseractInMultiverse/vrl/blob/main/docs/api-reference.md#shared-rendering-definitions-and-customization).

Technical routes are rendered from the core layout's explicit `segments`, including separate endpoints for adjacent descents and climbs and for first/last technical elements. The core owns direction, physical deltas, and annotation ownership; SVG consumes positioned endpoints and pixel deltas. This package depends on the first-party `@subvertic/vrl-core` package and has no third-party runtime dependencies.

Recompute older node-only layouts with `computeVerticalLayout` before rendering. For custom renderers, iterate `layout.segments` and pass each positioned segment to the technical geometry helpers. The legacy single-owner helper rejects ambiguous descent/climb pairs rather than choosing one event. See `docs/api-reference.md` for the traversal contract and compatibility details.

SVG renderer adapter for Vertical Route Language.

This package renders normalized VRL route models and layout data as accessible SVG topo diagrams. Descriptive values now come from route/element `extensions` maps; known measurements and enums stay in `metadata`/`attributes`. Older supplied models with descriptions in the original bags remain readable. See the [model migration](https://github.com/OneTesseractInMultiverse/vrl/blob/main/docs/domain-model.md). It also provides federation-oriented symbology profiles and the VRL tropical snake hazard extension.

This source README may include unreleased behavior. Check the [changelog](https://github.com/OneTesseractInMultiverse/vrl/blob/main/CHANGELOG.md) against your installed version.


Explicit `jump` entries require a positive metric or `unknown` height. See the [jump guide](https://github.com/OneTesseractInMultiverse/vrl/blob/main/docs/jumping.md) for scope, failure and reader migration.

VRL 0.5.0 keeps AST revision 3 and uses model revision 9. Jumps and rappels with `landing=pool` can name an explicit pool using `landing_pool_ref`. Check [existing extensions](https://github.com/OneTesseractInMultiverse/vrl/blob/main/docs/pool-references.md#landing-pools) before recompiling. Swims still use `pool_ref`.

## Install

```sh
npm install @subvertic/vrl-core @subvertic/vrl-render-svg
```

## Usage

```js
import { compileRoute } from "@subvertic/vrl-core";
import { renderTopoSvg } from "@subvertic/vrl-render-svg";

const result = compileRoute(source, { layout: { pixelsPerMeter: 6 } });

if (result.ok) {
  const svg = renderTopoSvg(result.model, result.layout, {
    language: "es",
    symbology: "spanish",
    theme: "light"
  });
}
```

## Options

```js
renderTopoSvg(model, layout, {
  language: "es",           // en or es
  symbology: "federation", // federation, french, or spanish
  style: "soft-terrain",   // optional; classic remains the default
  legend: true,            // default; set false when the container provides its own legend
  theme: "light",          // light or dark
  themeTokens: {
    background: "#eef6f8",
    routeLine: "#111111",
    water: "#1479a6"
  }
});
```

`language` controls diagram labels, the built-in legend, and common detail values. `symbology` controls canyon topo abbreviations and the symbol key shown in the legend. Generic progression nodes use the compact symbol marker only, avoiding redundant visible labels such as `Pool P1` or `Poza P1`. When the layout includes elevation metadata, the renderer scales the technical part of each rappel, downclimb, or climb from `height * inclination * pixelsPerMeter`; connector lines absorb any extra spacing needed to keep symbols readable. The renderer labels ambiguous values such as `flow: medium` and `exposure: medium`; flow, exposure, hazard severity, and inclination values render as category-colored badges. Values such as `dry`, `low`, `medium`, and `high` share the color of their field category. The renderer uses federation-oriented text abbreviations rather than copied artwork. When `language` is not set, `symbology: "spanish"` selects Spanish text by default.

## Structured Presentation

The complete renderer computes a scene once, then serializes prepared geometry and labels. Flow, exposure, hazard severity, and inclination badges come from normalized fields; translating their labels cannot change their category. Notes such as `flow: high` or `80%` remain literal text, including literal ` / ` separators inside a descriptive field.

`computeTopoScene(...).nodes[].drawing.detailRecords` exposes typed text/badge rows; `drawing.details` contains the placed text and badge rectangles shared by fitting and serialization. The scene also carries technical annotations, paths, station ticks, symbol geometry, and placed summary/legend entries. Existing scene fields and package exports remain available. Treat records as read-only inspection snapshots and recompute after input changes.

`formatTopoDetail` remains a display-string helper. The historical `renderDetailLine` string API and explicit `renderNode` detail overrides retain formatted-label recognition for compatibility; default node and complete rendering use structured records. See the [scene contract](https://github.com/OneTesseractInMultiverse/vrl/blob/main/docs/rendering-scene.md) for examples, record shapes, boundary failures, and migration guidance.

## Technical Annotations

In classic rendering, stage lengths, stage boundary marks, and redirection anchors render for all three supported shapes: `ladder`, `direct`, and `slab`. Direct/slab lines omit rungs but preserve the same annotation values, positions, language, and accessible redirection names. Canvas fitting includes these labels for every shape. The top-level accessible SVG description includes the declared stage/redirection values with the owning feature ID in the selected language. Annotations follow the measured technical slope, excluding extra connector spacing; existing schematic endpoint clearance and stage-total warnings are preserved.

`renderDirectTechnicalSegment(previous, node, theme, element, layout, language)` adds an optional final language argument, defaulting to English, without moving the existing layout argument. The ladder helper retains its existing argument order. Both use shared annotation rendering. Source validation remains in core; custom helper callers must supply valid normalized attributes and geometry. See the [annotation contract](https://github.com/OneTesseractInMultiverse/vrl/blob/main/docs/api-reference.md#technical-annotations-across-line-shapes).

## Anchor Counts

Rappel details, anchor accessibility labels, and the top-level SVG description preserve the full declared `anchor_count`. The visual shorthand draws at most four circles, then shows `+N` for the remainder: `anchor_count=5` displays `5 anchors` (or `5 anclajes`) with four marks and `+1`. Counts are never inferred from anchor type. Missing counts produce no count display in classic rendering and explicit unknown-count text in soft terrain; invalid source counts, including zero, are rejected by core validation.

The existing `anchorMarkCount` export reports only the capped drawing count. `renderAnchorMarks` retains its argument order and supports left/right placement; complete diagrams use the left side and include overflow text in canvas fitting. The cap does not alter the model or JSON, and the maximum supported count still draws only four circles. See the [quantity and display contract](https://github.com/OneTesseractInMultiverse/vrl/blob/main/docs/api-reference.md#anchor-quantities-and-display-limits).

## Canvas Fitting

The final SVG grows to contain the complete route, symbols, labels, technical details, summary, and optional legend. Core layout width/height are minimum framing dimensions. The final `viewBox` can have a negative origin; physical coordinates and elevations are preserved. The summary appears above route content, and the legend follows its lowest label. Long unbroken text expands the canvas, while details wrap using the requested width. Soft-terrain labels may rewrap as they move right to clear symbols; fitted width never feeds back into wrapping.

`computeTopoScene(model, layout, options)` returns the prepared presentation and final `viewBox: { x, y, width, height }` without producing SVG. Use this viewport or the rendered SVG dimensions when framing output. Treat scene records as read-only snapshots and recompute them after input changes. The legacy `topoLegendHeight` helper remains available but does not predict the full diagram height.

Fitting uses conservative text envelopes without browser APIs or font dependencies. It reserves 1.25 em per UTF-16 unit plus vertical/stroke clearance. Custom CSS that changes font metrics or transforms requires independent fitting. Impossible derived dimensions throw `RangeError` rather than emitting invalid bounds. This policy grows the canvas; it does not paginate routes or eliminate symbol overlap caused by deliberately small node spacing. See the [complete bounds contract](https://github.com/OneTesseractInMultiverse/vrl/blob/main/docs/api-reference.md#complete-diagram-bounds).

## Configuration and Markup Contract

Renderer options must be a plain object. `theme` accepts only `light` or `dark`, and `legend` must be a boolean when supplied. Theme overrides must use known token names and supported paint strings: CSS named colors, `transparent`, `currentColor`, `none`, hex colors, or comma-separated `rgb`, `rgba`, `hsl`, and `hsla` within the documented numeric ranges. Resource references (`url(...)`, even local fragments), CSS variables, expressions, and other color syntaxes are rejected. Omit a token to inherit it; explicit `undefined` or `null` token values are invalid.

The renderer checks finite numeric canvas dimensions and positioned coordinates and encodes every dynamic SVG attribute. Invalid configuration throws `TypeError` or `RangeError`. Low-level helpers encode attributes and validate paint, while callers remain responsible for valid geometry. This package does not sanitize arbitrary SVG.

React and Svelte accept caller-provided `diagram.svg` as trusted markup and bypass rendering when it is supplied. The embedding application owns that trust decision. See the [API reference](https://github.com/OneTesseractInMultiverse/vrl/blob/main/docs/api-reference.md#renderer-configuration-and-svg-attributes) for the full paint grammar, numeric limits, and precomputed-state contract.

## Text and XML

The summary heading is uppercased before XML encoding, so names such as `R&D <Canyon>` produce valid standalone SVG. The accessible title and description preserve original case. `computeTopoScene(...).infoBox.lines` contains the display text, including the uppercase heading, before escaping.

`escapeXml` converts its input to a string and rejects XML 1.0-invalid characters with `TypeError`: forbidden C0 controls, unpaired surrogates, U+FFFE, and U+FFFF. Tabs, line feeds, carriage returns, and valid Unicode pairs remain supported. Carriage returns are encoded as character references to preserve them across XML parsing. Text and attributes use the same character policy, and original detail text is checked independently of wrapping. No invalid characters are silently replaced or stripped. Pass raw text, including literal entity-looking strings such as `&amp;`, rather than pre-escaped markup.

These restrictions belong to rendering; core model/JSON consumers remain independent of XML. Framework state factories propagate rendering exceptions. See the [text contract](https://github.com/OneTesseractInMultiverse/vrl/blob/main/docs/api-reference.md#xml-text-and-route-titles) for character ranges and failure behavior.

## Useful Exports

```js
import {
  renderTopoSvg,
  computeTopoScene,
  resolveTheme,
  symbolCode,
  resolveSymbolProfile,
  formatTopoLabel,
  formatTopoDetail
} from "@subvertic/vrl-render-svg";
```

## License

MIT. Copyright (c) 2026 Pedro Guzmán.

For multiple inline diagrams, set a stable, document-unique `options.idPrefix` per occurrence. Supplied diagram states preserve their existing IDs. See the [namespace contract](https://github.com/OneTesseractInMultiverse/vrl/blob/main/docs/svg-identifiers.md).

## Optional soft terrain

`style: "soft-terrain"` adds a neutral contour/wash, directed technical curves without rungs, symbolic pool outlines/waves, explicit unknowns and declared rope/anchor labels. Missing anchor counts are stated as unknown in this style. Existing shapes, measurements and ownership remain in the model; stages, redirections and notes remain visible. Language, symbology, themes and marker namespaces retain their existing contracts. Invalid style values throw `TypeError`; contradictory supplied technical direction/delta throws `RangeError`.

Use the complete renderer for this style; standalone fragment helpers retain their historical behavior. The advanced scene adds `style`, `terrain`, `pools` and the `curve` technical-shape variant. This is a next-minor addition; exhaustive shape consumers must handle `curve`. See the [style contract and reproducible gallery](https://github.com/OneTesseractInMultiverse/vrl/blob/main/docs/soft-terrain.md) for symbolic geometry, uncertainty, compatibility and evaluation limits.

## Selective annotation icons

`symbols: "annotations"` with `style: "soft-terrain"` adds selected start, finish, bolt, tree and slippery pictograms beside explicit labels. `symbols: "minimal"` preserves identical placement and facts without pictograms; `symbols: "icons"` retains primary node pictograms. Omission preserves classic symbols. See the [mapping, compatibility, failures and gallery](https://github.com/OneTesseractInMultiverse/vrl/blob/main/docs/annotation-icons.md).

For a readable narrow export, use `flow: "rows"` with `style: "soft-terrain"` and a canonical layout width from 320 to 2048. Text stays at 14/16 units, technical sections remain intact and matched continuations retain reading order. [Row layout documentation](https://github.com/OneTesseractInMultiverse/vrl/blob/main/docs/row-layout.md) covers types, exact-width bounds and failure/resource limits.

## Complete route alternatives and monochrome

`describeRoute(model, options?)` returns structured ordered facts and complete plain text independent of visual mode. `renderRouteText(model, options?)` creates an escaped visible HTML alternative for inline or external images. SVG uses namespaced title/description references and owns the image role. Opt into `monochrome: true` with `flow: "rows", style: "soft-terrain"`; use light mode for white-paper print and omit nonempty theme overrides. See [contracts, examples, contrast criteria, failure behavior and pending manual review](https://github.com/OneTesseractInMultiverse/vrl/blob/main/docs/accessible-output.md).

Model revision 3 also supports explicit unknown rappel height. Classic/soft-terrain titles, rows and complete text alternatives retain localized uncertainty; schematic pixel spacing never supplies a measured descent. See [unknown height](https://github.com/OneTesseractInMultiverse/vrl/blob/main/docs/unknown-height.md).

Model revision 4 renders typed pool depth as a localized metric/zero/unknown label in classic, soft-terrain and monochrome rows, retaining category, flow and note. Complete descriptions include exactly one depth fact. Historical extension depth stays literal and symbolic silhouettes remain unscaled. See [pool depth](https://github.com/OneTesseractInMultiverse/vrl/blob/main/docs/pool-depth.md).

Explicit swimming receives localized swimming-distance/unknown wording, flow and notes, SW legend notation and directed row compression. Icon mode reuses the transparent swim pictogram; complete descriptions distinguish movement from pool depth. See [swimming output](https://github.com/OneTesseractInMultiverse/vrl/blob/main/docs/swimming.md).

Optional element `phase=approach|canyon|return` preserves explicit membership through model revision 6 and bilingual visible/accessible text. Missing membership never inherits; existing geometry and route-wide summaries remain unchanged. Free-form source notes keep their literal grammar. See [the contract and migration](https://github.com/OneTesseractInMultiverse/vrl/blob/main/docs/route-phases.md).

Optional swim-only `pool_ref` names an explicitly identified pool. Model revision 7 validates whole-route targets and preserves exact reference text in visible/accessible output, without changing physical traversal or totals. Isolated element helpers cannot resolve targets; old extension prose needs source migration. See [semantics and examples](https://github.com/OneTesseractInMultiverse/vrl/blob/main/docs/pool-references.md).
