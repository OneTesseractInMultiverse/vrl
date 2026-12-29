# Framework and runtime compatibility

VRL 0.5.0 keeps the 0.4.0 minimums. It requires Svelte `>=5.57.1` for both Svelte adapters. `@subvertic/vrl-sveltekit` also requires SvelteKit `>=3.1.1` and Node `>=22.17.0`. Applications upgrading from VRL 0.3.0 should update these peers together. The other six packages retain Node `>=20.0.0`, and the React adapter retains React `>=18.0.0`. Development tooling requires Node `>=25.0.0`. See the [SvelteKit 3 migration guide](https://svelte.dev/docs/kit/migrating-to-sveltekit-3).

The minimum profile tests the supported Node and framework floors. The build tools are pinned independently so that security updates can move Vite ahead of the current framework profile. The following fixed combinations run in CI and before publication. The minimum job first installs the six Node 20 packages, then switches to the minimum SvelteKit runtime for the full application. Node 20 is end of life. Use a maintained Node release for deployment. See the [Node release schedule](https://nodejs.org/en/about/previous-releases).

| Profile | Node | React / React DOM | Svelte | SvelteKit | Vite / Svelte plugin | Node adapter |
| --- | --- | --- | --- | --- | --- | --- |
| Six-package runtime floor | 20.0.0 | 18.0.0 | 5.57.1 | — | — | — |
| Minimum full application | 22.17.0 | 18.0.0 | 5.57.1 | 3.1.1 | 8.4.4 / 7.3.1 | 6.0.6 |
| Current application, LTS runtime | 24.21.0 | 19.3.0 | 5.59.2 | 3.4.1 | 8.4.0 / 7.3.2 | 6.0.6 |
| Current application, current runtime | 26.10.0 | 19.3.0 | 5.59.2 | 3.4.1 | 8.4.0 / 7.3.2 | 6.0.6 |
| Workspace quality gate | 25.0.0, 26.10.0 | 19.3.1 | 5.60.2 | Helpers and component | — | — |

Each profile pins its direct dependencies and commits a lockfile. The full applications use TypeScript 6.0.3, esbuild 0.28.2 and Playwright 1.63.0. Update the manifest and lock together, and verify the exact combinations above when changing a dependency.

## Evidence at each boundary

`make check` retains workspace imports, public TypeScript examples, framework server rendering, behavior tests, selected mutation probes, and the 100% line/branch/function thresholds for configured `packages/**/*.js` files. Its packed consumer checks exported declarations and runtime roots independently of workspace symlinks. The root `.npmrc` and that type fixture retain their existing peer-relaxed development install; they are not evidence of framework peer compatibility.

The separate consumer CI jobs use [`integration/consumer`](../integration/consumer) with the [`minimum`](../integration/profiles/minimum/package.json) or [`current`](../integration/profiles/current/package.json) profile. Full application preparation packs all seven first-party workspaces, installs them as tarballs under ignored `.consumers/<profile>`, and enables `strict-peer-deps`, disables `legacy-peer-deps`, and enables `engine-strict`. Registry packages remain locked; preparation only refreshes the first-party tarball integrity and manifest metadata for the current checkout. No first-party workspace links enter these applications.

The [Node 20 profile](../integration/profiles/node20/package.json) installs six packed packages with strict engines and peers. It exercises compilation, the icon registry, SVG generation, React server rendering and Svelte diagnostic markup.

Each full application builds a real SvelteKit application with the Node adapter and a React browser bundle. Vite compiles both `.svelte` component exports for server and client. React uses `renderToString` on the server and `hydrateRoot` in the browser. A local production server supplies the built application; Chromium observes the DOM with JavaScript both disabled and enabled.

The checks establish:

- Valid, warning, invalid and escaped-title output through React, the direct Svelte component, and the SvelteKit wrapper; blocking failures retain diagnostics and suppress SVG.
- Explicit unknown rappel rope remains a successful warning state through SSR and hydration. Hydrated classic and narrow monochrome rows expose the independently specified unknown-rope fact in the browser accessibility tree for all three frameworks.
- Hydration retains the server diagram container and equivalent SVG markup, reports no browser errors or hydration warnings, and updates source through warning, failure and recovery states.
- Optional soft terrain retains its contour, directed owners, exact technical labels and diagram container/markup through SSR/hydration; changing back to classic restores rungs and changing back preserves facts.
- Narrow rows at 320 and 736 units retain exact width, readable fonts, full text/icon/path bounds, ordered source ownership, paired continuations and the explicit 120m walking break across SSR and hydration.
- Actual Chromium accessibility trees expose one named image with the complete independently specified route description in SSR/hydrated color/monochrome and icon/minimal variants. A hidden-image control and background-suppressed print checks verify failure sensitivity and retained cues.
- Language/theme changes, warning visibility, supplied-state precedence and escaped diagnostic text work after hydration.
- Same-route diagrams with different themes retain unique marker IDs and local references across SSR/hydration; a namespace update leaves its neighbor unchanged. A deliberate duplicate-prefix control demonstrates document-wide ID resolution. See [SVG namespaces](svg-identifiers.md).
- A real asynchronous SvelteKit server load with a custom data key survives serialization and client navigation without a full document reload.
- All seven package roots resolve inside the installed consumer. Private exports and a missing public component entry fail with the expected resolution/build errors.
- Offline strict installations of actual React 17.0.2 and Svelte 5.55.7 packages fail with peer-resolution errors against the corresponding packed adapters. These are unsupported examples, not an exhaustive rejection matrix.

The browser checks use the neutral state factory as the expected adapter-output contract; independent domain and rendering oracles remain in the workspace suites. Each test has one direct assertion. The same convention checker inspects the consumer `.test.mjs` files, while their execution stays in the separate applications.

These jobs are behavioral compatibility evidence, not visual regression or browser accessibility certification. They cover Chromium on Linux in CI, production builds, and the combinations above. They do not cover Firefox/WebKit, development-mode hot reload, every deployment adapter, or every intermediate framework release. `.svelte` execution and browser code are verified by these scenarios, not included in the package JavaScript coverage percentage.

## Reproduce locally

The minimum and current Chromium suites check the actual PDF page breaks.
Install Poppler's `pdftotext` on PATH (`poppler-utils` on Ubuntu or
`poppler` on macOS). This is a test prerequisite only. See the
[print trial](research/experiments/008-paper-and-phone.md#reproduction)
for the isolated command and optional page text receipt.

Use the Node version for the selected profile. Preparation and browser installation may access package registries and browser downloads. Neither step needs secrets. On Linux, add `--with-deps` to the browser install command to install required system libraries.

```sh
# On Node 20.0.0
node scripts/prepare-consumers.mjs node20
npm --prefix .consumers/node20 test

# On Node 22.17.0
node scripts/prepare-consumers.mjs minimum
node .consumers/minimum/node_modules/playwright/cli.js install chromium
node scripts/check-consumers.mjs minimum

# On Node 24.21.0 or 26.10.0
node scripts/prepare-consumers.mjs current
node .consumers/current/node_modules/playwright/cli.js install chromium
node scripts/check-consumers.mjs current
```

The equivalent root shortcuts are `npm run prepare:consumers -- minimum` and `npm run check:consumers -- minimum`. Checking requires a prepared profile and installed browser; missing prerequisites fail instead of skipping tests. It builds and tests with npm offline mode. Negative peer checks recover the exact unsupported-version tarballs from the cache populated during setup and explicitly disable registry access. Browser contexts reject requests outside the owned loopback server and block service workers. Tests use fresh contexts, dynamically allocated ports, fixed source cases and no external services, accounts or machine-specific browser state.

To run a selected regression after building:

```sh
cd .consumers/current
node --test --test-name-pattern='source changes' browser.test.mjs
```

Edit shared fixtures in `integration/consumer`, then prepare again to copy them and repack changes. Preparation recreates the selected generated directory from scratch; do not edit generated applications. To intentionally update framework/tool versions, edit its profile manifest and run:

```sh
node scripts/prepare-consumers.mjs current --refresh-lock
```

Review the resulting committed lock, update this matrix if needed, and run the complete workspace and consumer CI jobs before merging. Normal preparation never rewrites the checked-in locks. First-party integrity values in those locks are templates replaced from freshly packed contents; third-party resolutions and integrity remain unchanged.

The fixtures follow the framework entry points documented for [React hydration](https://react.dev/reference/react-dom/client/hydrateRoot), [Svelte compilation](https://svelte.dev/docs/svelte/svelte-compiler), [SvelteKit's Node adapter](https://svelte.dev/docs/kit/adapter-node), and [Playwright request routing](https://playwright.dev/docs/network).

Selective-icon consumer scenarios verify the five pilot identities, retained text after wrapping, decorative semantics and absence of icon/text or sampled structural-stroke collisions at 320 and 736 layout units. SSR, hydration and icon-to-minimal updates run on each framework; displayed CSS width can still shrink a wide fitted profile. See the [annotation layout limits](annotation-icons.md).

Standalone SVG export checks serve all thirteen visual cases from the real consumer application. External-image checks decode the image, compare structural drawing bands against inline raster output and inspect the full adjacent HTML description in Chromium. Deliberate clipping, hidden text, broken references, duplicate IDs and damaged XML must be detected. See [export evidence and tolerances](visual-regression.md).

Unknown-height consumer scenarios verify successful warning states through SSR/hydration and independently specified null-motion descriptions in the hydrated classic/narrow monochrome accessibility tree. Both unknown rope and unknown height remain explicit source cases.
