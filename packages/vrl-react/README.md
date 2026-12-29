# @subvertic/vrl-react

See the [tested framework/runtime combinations](https://github.com/OneTesseractInMultiverse/vrl/blob/main/docs/framework-compatibility.md) for packed-application SSR, hydration, updates and compatibility limits.

Bundled declarations cover every public export. See the [API stability, typed contracts, and revision policy](https://github.com/OneTesseractInMultiverse/vrl/blob/main/docs/public-contracts.md). Existing runtime entry points and serialized diagram state are unchanged; successful components now show warnings by default.

React adapter for Vertical Route Language.

This package exposes a dependency-injected React component factory and a framework-neutral diagram state helper. It keeps React as a peer dependency and delegates parsing, validation, layout, and SVG rendering to the core and renderer packages.

State creation delegates to the first-party `@subvertic/vrl-diagram` package. Existing factory signatures and `{ ok, ast, diagnostics, diagnosticsText, model, layout, json, svg }` results are unchanged. Warning-only results still render SVG; blocking diagnostics skip rendering. The shared package has no framework peers. See the [state contract](https://github.com/OneTesseractInMultiverse/vrl/blob/main/docs/diagram-state.md).

This source README may include unreleased behavior. Check the [changelog](https://github.com/OneTesseractInMultiverse/vrl/blob/main/CHANGELOG.md) against your installed version.


Explicit `jump` entries require a positive metric or `unknown` height. See the [jump guide](https://github.com/OneTesseractInMultiverse/vrl/blob/main/docs/jumping.md) for scope, failure and reader migration.

VRL 0.5.0 keeps AST revision 3 and uses model revision 9. Jumps and rappels with `landing=pool` can name an explicit pool using `landing_pool_ref`. Check [existing extensions](https://github.com/OneTesseractInMultiverse/vrl/blob/main/docs/pool-references.md#landing-pools) before recompiling. Swims still use `pool_ref`.

## Install

```sh
npm install @subvertic/vrl-react @subvertic/vrl-core @subvertic/vrl-render-svg react
```

## Usage

```jsx
import React from "react";
import { createVrlDiagramComponent, createVrlReactDiagramState } from "@subvertic/vrl-react";

const VrlDiagram = createVrlDiagramComponent(React);

export function RouteDiagram({ source, idPrefix }) {
  return (
    <VrlDiagram
      source={source}
      options={{ style: "soft-terrain", idPrefix, language: "es", symbology: "spanish", layout: { pixelsPerMeter: 6 } }}
    />
  );
}

export function RoutePreview({ source, idPrefix }) {
  const diagram = createVrlReactDiagramState(source, {
    style: "soft-terrain",
    idPrefix,
    symbology: "spanish",
    language: "es",
    layout: { pixelsPerMeter: 6 }
  });
  return <VrlDiagram diagram={diagram} className="route-preview" />;
}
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
  role: string,
  containerProps: object,
  diagnosticsProps: object
}
```

Pass `source` and `options` for simple rendering. Pass `diagram` when the parent component owns memoization, caching, or server-provided compiler state.

Caller-supplied `diagram.svg` is trusted markup: the component inserts it with `dangerouslySetInnerHTML`, bypassing compilation and renderer validation. Use a trusted state factory result or sanitize arbitrary external SVG in the application before passing it here. `containerProps` and `diagnosticsProps` are also application-owned props.

Invalid layout or renderer configuration throws `TypeError` or `RangeError`; these exceptions are separate from source diagnostics. See the [configuration and paint contracts](https://github.com/OneTesseractInMultiverse/vrl/blob/main/docs/api-reference.md#configuration-validation).

Compiler layout options live under `options.layout`, including `width`, `spineX`, `horizontalScale`, `marginY`, `marginBottom`, `pixelsPerMeter`, and `minNodeGap`. Renderer options such as `style`, `idPrefix`, `language`, `locale`, `symbology`, `legend`, `theme`, and `themeTokens` live at the top level. The diagram legend is enabled by default; set `legend: false` when the page provides its own explanation.

```jsx
const VrlDiagram = createVrlDiagramComponent(React, {
  options: { symbology: "federation" },
  className: "route-diagram"
});

<VrlDiagram
  source={source}
  containerProps={{ "data-route": "quebrada-gata" }}
  diagnosticsProps={{ "aria-live": "polite" }}
/>;
```

`createVrlReactDiagramState(source, options)` returns `{ ok, ast, diagnostics, diagnosticsText, model, layout, json, svg }`. Invalid sources return `ok: false`, formatted `diagnosticsText`, and an empty SVG string.

## Successful-state warnings

Successful diagrams show a warning panel by default. `showWarnings` defaults to `true`; set it to `false` when the application supplies its own warning presentation. `warningsClassName` defaults to `"vrl-diagram__warnings"` and `warningsLabel` to `"Route warnings"`. These are display props, not compiler/renderer options. Diagnostics remain in state, and errors still suppress SVG. The warning panel is a sibling of the image, adding an outer wrapper only when warnings are visible. See the [warning presentation policy](https://github.com/OneTesseractInMultiverse/vrl/blob/main/docs/warning-presentation.md) for accessibility, localization, and CSS migration details.

## License

MIT. Copyright (c) 2026 Pedro Guzmán.

For multiple inline diagrams, set a stable, document-unique `options.idPrefix` per occurrence. Supplied diagram states preserve their existing IDs. See the [namespace contract](https://github.com/OneTesseractInMultiverse/vrl/blob/main/docs/svg-identifiers.md).

Pass `options={{ style: "soft-terrain", symbols: "annotations" }}` through the component or state helper for selective pictograms. Use `symbols: "minimal"` for the equivalent text layout. See the [annotation contract](https://github.com/OneTesseractInMultiverse/vrl/blob/main/docs/annotation-icons.md) for supported modes and failures.

For narrow displays, pass `options={{ style: "soft-terrain", flow: "rows", layout: { width: 320 } }}`. Rows keep fixed readable text and complete technical sections; supply the actual supported width explicitly when resizing. See [row layout](https://github.com/OneTesseractInMultiverse/vrl/blob/main/docs/row-layout.md).

The wrapper has no image role by default; the inner SVG owns its accessible name and complete ordered description. Leave the wrapper role absent to preserve these semantics. See [accessible descriptions and monochrome rows](https://github.com/OneTesseractInMultiverse/vrl/blob/main/docs/accessible-output.md).

Optional element `phase=approach|canyon|return` preserves explicit membership through model revision 6 and bilingual visible/accessible text. Missing membership never inherits; existing geometry and route-wide summaries remain unchanged. Free-form source notes keep their literal grammar. See [the contract and migration](https://github.com/OneTesseractInMultiverse/vrl/blob/main/docs/route-phases.md).

Optional swim-only `pool_ref` names an explicitly identified pool. Model revision 7 validates whole-route targets and preserves exact reference text in visible/accessible output, without changing physical traversal or totals. Isolated element helpers cannot resolve targets; old extension prose needs source migration. See [semantics and examples](https://github.com/OneTesseractInMultiverse/vrl/blob/main/docs/pool-references.md).
