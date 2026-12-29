# Working examples

Examples target this checkout, including unreleased options. Start with the fictional soft-terrain canyon; do not treat example descriptions as verified field documentation. See the [documentation index](../docs/README.md) for capability and release scope.

| Source | Purpose | Expected diagnostics |
| --- | --- | --- |
| [soft-terrain-canyon.vrl](soft-terrain-canyon.vrl) | Shared quick-start and comparison fixture: two rappels, explicit ropes/anchors, unknown-depth pool, walk, slippery landing and exit | None |
| [soft-terrain-annotated.vrl](soft-terrain-annotated.vrl) | Adjacent descent/ascent, seven anchors, rope stages, redirection, notes, missing downclimb height and dry pool | `VRL_GEOMETRY_HEIGHT_REQUIRED`, a nonblocking warning; unknown height remains unknown |
| [quebrada-gata.vrl](quebrada-gata.vrl) | Legacy illustrative profile with elevation metadata, inclinations, stations and hazards. Its descriptions are unverified example data | `VRL_GEOMETRY_ELEVATIONS_ESTIMATED`, a nonblocking warning; connections absorb the undeclared part of the endpoint elevation change |

The legacy fixture declares a 200 m endpoint difference while its technical elements account for only part of that change. Successful compilation does not make the intermediate elevations measured. The maximum declared rope is not an equipment recommendation, and the sum of explicit walk distances is not a complete route distance.


Explicit [jump entries](../docs/jumping.md) now retain measured or unknown vertical height, scoped observations, signed descent and bilingual output. Existing prose and pool features never infer jumps; compatibility and executable examples are documented.

## Publication limits

Use these synthetic files to test software. Preserve unknowns, corrections and warnings when comparing formats. Never republish a fixture as route information. The [publication assessment](../docs/research/experiments/007-publication-decision.md) distinguishes a reviewed working document from a field guide and records which trials are pending.

## Run and review

After `npm ci` with the repository development runtime:

```sh
make run
npm run example -- /tmp/vrl-classic.svg
make render-assets
npm run check:docs
make check
```

`make run` prints the legacy classic SVG to stdout and diagnostics to stderr. The second command writes the SVG to a chosen file. `make render-assets` regenerates all checked-in previews: the legacy classic image and the four optional-style comparisons. It does not accept their changes automatically; inspect the resulting diff and images.

The [legacy render profile](quebrada-gata.render.json) and [gallery profiles](style-gallery.json) keep source paths, layout options and renderer options reproducible. You can regenerate only the gallery with `node scripts/render-style-gallery.mjs`. The [gallery guide](../docs/soft-terrain.md#reproducible-comparison) links every exported SVG.

## Use the same data through each package

The root quick start, core package quick start, [React](../docs/react.md) and [Svelte](../docs/svelte.md) page examples use the same fictional canyon source. They show the exact declared values; style, language and theme are presentation settings. [SvelteKit](../docs/sveltekit.md) loads that file through an application-owned endpoint. Copy it to your application's served route-source directory and handle failed HTTP responses before compiling.

For multiple inline diagrams, allocate a stable, distinct `idPrefix` per occurrence. Recompute cached diagram state after changing source or render options; supplying `diagram` bypasses those inputs. Framework adapters show nonblocking warnings by default. Direct compiler/SVG integrations must present `result.diagnostics` themselves.

Standalone source files and quick-start copies have behavioral regression checks, including their expected warnings and declared facts. Generated SVG checks compare current output with reviewed artifacts after removing blank-line indentation. These checks complement visual review and do not validate real routes.

## Selective annotation icons

`symbols: "annotations"` with `style: "soft-terrain"` adds selected start, finish, bolt, tree and slippery pictograms beside explicit labels. `symbols: "minimal"` preserves identical placement and facts without pictograms; `symbols: "icons"` retains primary node pictograms. Omission preserves classic symbols. See the [mapping, compatibility, failures and gallery](../docs/annotation-icons.md).

## Readable rows

Render the existing fictional canyon and annotated technical fixture with `flow: "rows"`, `style: "soft-terrain"` and `layout: { width: 320 }`. `npm run rows:build` produces the [320/736-unit comparisons](../docs/row-layout.md#reproducible-comparisons-and-evidence); `rows:check` verifies them.

The [accessibility comparison gallery](../docs/assets/accessibility/index.html) pairs the fictional canyon with color, monochrome and visible HTML alternatives. Run `npm run accessibility:build` to regenerate it and `npm run accessibility:check` to verify it. See [browser print reproduction and limits](../docs/accessible-output.md#evidence-and-print-review).

Additional synthetic stress sources live under [tests/fixtures/visual](../tests/fixtures/visual) with independently reviewed expectations. The [visual specification](../docs/visual-specification.md) explains their scope and warnings.

## Canyon scope examples

The [capability matrix](../docs/canyon-capabilities.md) explains the synthetic [dry technical](canyon-dry.vrl), [aquatic notes](canyon-aquatic-notes.vrl) and [approach/return](canyon-approach-return.vrl) cases. All compile without warnings. Aquatic movements, phase membership and escape relationships remain descriptive text; these examples do not add unsupported domain semantics. Their source hashes, ordered IDs and facts are executable documentation contracts.

[canyon-unknown-rope.vrl](canyon-unknown-rope.vrl) is a synthetic measured drop with `rope=unknown`. It succeeds with `VRL_ROPE_LENGTH_UNKNOWN`; JSON and visible/accessible output preserve uncertainty. This does not add unknown-height support.

[`canyon-unknown-height.vrl`](canyon-unknown-height.vrl) is a synthetic unmeasured rappel with an independent rope declaration; it warns and renders schematically without a physical delta.

[`canyon-pool-depth.vrl`](canyon-pool-depth.vrl) retains synthetic 2.5 m, zero and unknown pool depths without warnings or technical motion. Category, flow and note remain independent; see [meaning and migration](../docs/pool-depth.md).

[`canyon-swim.vrl`](canyon-swim.vrl) records a pool, measured and unmeasured swims, a rappel and a walk. It has no warnings; walking totals remain 6 m and the sole technical delta is −4 m. See [swimming semantics](../docs/swimming.md).

`canyon-phases.vrl` is a synthetic example of explicit approach/canyon/return membership with an unassigned note and walk. It compiles without warnings; walking remains 155 m across all supplied walks, swimming remains 12 m on its own element, and technical descent is 8 m. See [the phase guide and narrow bilingual views](../docs/route-phases.md).

`canyon-pool-references.vrl` is a synthetic example of forward/backward links to explicitly named pools, an unassociated swim and independent depth/distance/phase facts. It compiles without warnings; walking sums to 5 m and no technical descent is introduced. See [the contract and bilingual narrow gallery](../docs/pool-references.md).
