# @subvertic/vrl-svelte

Version 0.5.0 requires Svelte 5.57.1 or later and Node 20.0.0 or later.

See the [tested framework/runtime combinations](https://github.com/OneTesseractInMultiverse/vrl/blob/main/docs/framework-compatibility.md) for packed-application SSR, hydration, updates and compatibility limits.

Bundled declarations cover every public export. See the [API stability, typed contracts, and revision policy](https://github.com/OneTesseractInMultiverse/vrl/blob/main/docs/public-contracts.md). Existing runtime entry points and serialized diagram state are unchanged; successful components now show warnings by default.

Svelte adapter for Vertical Route Language.

This package exposes an SSR-friendly markup helper, a diagram state helper, and a Svelte component for rendering VRL diagrams through the core and SVG renderer packages.

State creation delegates to the first-party `@subvertic/vrl-diagram` package. Existing factory signatures and `{ ok, ast, diagnostics, diagnosticsText, model, layout, json, svg }` results are unchanged. Warning-only results still render SVG; blocking diagnostics skip rendering. The shared package has no framework peers. See the [state contract](https://github.com/OneTesseractInMultiverse/vrl/blob/main/docs/diagram-state.md).

This source README may include unreleased behavior. Check the [changelog](https://github.com/OneTesseractInMultiverse/vrl/blob/main/CHANGELOG.md) against your installed version.


Explicit `jump` entries require a positive metric or `unknown` height. See the [jump guide](https://github.com/OneTesseractInMultiverse/vrl/blob/main/docs/jumping.md) for scope, failure and reader migration.

VRL 0.5.0 keeps AST revision 3 and uses model revision 9. Jumps and rappels with `landing=pool` can name an explicit pool using `landing_pool_ref`. Check [existing extensions](https://github.com/OneTesseractInMultiverse/vrl/blob/main/docs/pool-references.md#landing-pools) before recompiling. Swims still use `pool_ref`.

## Install

```sh
npm install @subvertic/vrl-svelte @subvertic/vrl-core @subvertic/vrl-render-svg svelte
```

## Usage

```svelte
<script>
  import VrlDiagram from "@subvertic/vrl-svelte/VrlDiagram.svelte";

  export let source = "";
  export let idPrefix;
</script>

<VrlDiagram
  {source}
  options={{ style: "soft-terrain", idPrefix, language: "es", symbology: "federation", layout: { pixelsPerMeter: 6 } }}
/>
```

```js
import { createVrlSvelteDiagramState, renderVrlSvelteMarkup } from "@subvertic/vrl-svelte";

const diagram = createVrlSvelteDiagramState(source, {
  symbology: "spanish",
  language: "es",
  layout: { pixelsPerMeter: 6 }
});
const html = renderVrlSvelteMarkup("", {}, { diagram });
```

The optional `style: "soft-terrain"` is forwarded to the renderer; classic remains the default. Give each inline occurrence a distinct stable `idPrefix`, including precomputed previews. See the [style guide](https://github.com/OneTesseractInMultiverse/vrl/blob/main/docs/soft-terrain.md).

## Component Props

```js
{
  source: string,
  options: object,
  diagram: object | null,
  className: string,
  diagnosticsClassName: string,
  showWarnings: boolean,
  warningsClassName: string,
  warningsLabel: string,
  role: string
}
```

Pass `source` for simple use. Pass `diagram` from `createVrlSvelteDiagramState` when a parent component or server route owns compilation.

Caller-supplied `diagram.svg` is trusted markup: the component uses `@html` and the SSR helper inserts it directly, bypassing compilation and renderer validation. Use a trusted state factory result or sanitize arbitrary external SVG in the application before passing it here. Escaping the wrapper does not sanitize embedded SVG.

Invalid layout or renderer configuration throws `TypeError` or `RangeError`; these exceptions are separate from source diagnostics. See the [configuration and paint contracts](https://github.com/OneTesseractInMultiverse/vrl/blob/main/docs/api-reference.md#configuration-validation).

Compiler layout options live under `options.layout`, including `width`, `spineX`, `horizontalScale`, `marginY`, `marginBottom`, `pixelsPerMeter`, and `minNodeGap`. Renderer options such as `style`, `idPrefix`, `language`, `locale`, `symbology`, `legend`, `theme`, and `themeTokens` live at the top level. The diagram legend is enabled by default; set `legend: false` when the page provides its own explanation.

## SSR Helper

```js
import { renderVrlSvelteMarkup } from "@subvertic/vrl-svelte";

const html = renderVrlSvelteMarkup(
  source,
  { language: "es", symbology: "spanish" },
  { className: "route-diagram" }
);
```

Invalid source renders escaped diagnostics in a `<pre>` block. Valid source renders the SVG inside an escaped wrapper `<div>`.

## Successful-state warnings

Successful diagrams show a warning panel by default. `showWarnings` defaults to `true`; set it to `false` when the application supplies its own warning presentation. `warningsClassName` defaults to `"vrl-diagram__warnings"` and `warningsLabel` to `"Route warnings"`. These are display props, not compiler/renderer options. Diagnostics remain in state, and errors still suppress SVG. The warning panel is a sibling of the image, adding an outer wrapper only when warnings are visible. See the [warning presentation policy](https://github.com/OneTesseractInMultiverse/vrl/blob/main/docs/warning-presentation.md) for accessibility, localization, and CSS migration details.

## License

MIT. Copyright (c) 2026 Pedro Guzmán.

For multiple inline diagrams, set a stable, document-unique `options.idPrefix` per occurrence. Supplied diagram states preserve their existing IDs. See the [namespace contract](https://github.com/OneTesseractInMultiverse/vrl/blob/main/docs/svg-identifiers.md).

Pass `options={{ style: "soft-terrain", symbols: "annotations" }}` through the component or state helper for selective pictograms. Use `symbols: "minimal"` for the equivalent text layout. See the [annotation contract](https://github.com/OneTesseractInMultiverse/vrl/blob/main/docs/annotation-icons.md) for supported modes and failures.

For narrow displays, set `options` to `{ style: "soft-terrain", flow: "rows", layout: { width: 320 } }`. The same deterministic policy works in SSR and hydration. See [row layout and width constraints](https://github.com/OneTesseractInMultiverse/vrl/blob/main/docs/row-layout.md).

The wrapper has no image role by default; the inner SVG owns its accessible name and complete ordered description. Leave the wrapper role absent to preserve these semantics. See [accessible descriptions and monochrome rows](https://github.com/OneTesseractInMultiverse/vrl/blob/main/docs/accessible-output.md).

Optional element `phase=approach|canyon|return` preserves explicit membership through model revision 6 and bilingual visible/accessible text. Missing membership never inherits; existing geometry and route-wide summaries remain unchanged. Free-form source notes keep their literal grammar. See [the contract and migration](https://github.com/OneTesseractInMultiverse/vrl/blob/main/docs/route-phases.md).

Optional swim-only `pool_ref` names an explicitly identified pool. Model revision 7 validates whole-route targets and preserves exact reference text in visible/accessible output, without changing physical traversal or totals. Isolated element helpers cannot resolve targets; old extension prose needs source migration. See [semantics and examples](https://github.com/OneTesseractInMultiverse/vrl/blob/main/docs/pool-references.md).
