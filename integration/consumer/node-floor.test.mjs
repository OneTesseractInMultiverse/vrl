import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import { renderToString } from "react-dom/server";
import { compileRoute } from "@subvertic/vrl-core";
import { createDiagramState } from "@subvertic/vrl-diagram";
import { listIcons } from "@subvertic/vrl-icons";
import { renderTopoSvg } from "@subvertic/vrl-render-svg";
import { createVrlDiagramComponent } from "@subvertic/vrl-react";
import { renderVrlSvelteMarkup } from "@subvertic/vrl-svelte";

const route = "route Floor\nstart\nrappel pitch height=8m rope=20m\nexit";

test("packed compiler, icons and SVG renderer produce a diagram on the Node floor", /**
 * Verify a valid route passes through the installed domain and SVG packages with the public icon registry.
 * @responsibility coordinator
 * @returns {void} Completes after checking the compiler and renderer results.
 */ () => {
  const result = compileRoute(route);
  assert.deepEqual([result.ok, listIcons().length > 0, renderTopoSvg(result.model, result.layout).startsWith("<svg ")], [true, true, true]);
});

test("React server rendering accepts a packed diagram on the Node floor", /**
 * Render the installed React adapter and require the SVG to reach server HTML.
 * @responsibility coordinator
 * @returns {void} Completes after checking the rendered output.
 */ () => {
  const Diagram = createVrlDiagramComponent(React);
  assert.match(renderToString(React.createElement(Diagram, { diagram: createDiagramState(route) })), /<svg /);
});

test("Svelte markup preserves a blocking parse failure on the Node floor", /**
 * Render an invalid route through the installed Svelte adapter and require its diagnostics container.
 * @responsibility coordinator
 * @returns {void} Completes after checking the rendered failure.
 */ () => {
  assert.match(renderVrlSvelteMarkup("unsupported-element"), /^<pre class="vrl-diagram__diagnostics">[^<]+<\/pre>$/);
});
