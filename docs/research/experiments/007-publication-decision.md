# Standalone publication decision · #167

**29 December 2026 · Deferred for standalone field use.** Support software-assisted drafting within the [linear canyon contract](../../canyon-capabilities.md). Restrict dated document review to a controlled editorial workflow. No output mode or language has completed the evidence required for independent field use. This is an interim software scope decision. It grants no access, endorses no technique or equipment and supplies no safety certification.

## Versions and evidence examined

- On 29 December the npm registry reported version 0.4.0 and source `0c51267cf062b35c26a5ac867f0dc8d0db933a7e` for [core](https://registry.npmjs.org/@subvertic/vrl-core/0.4.0), [icons](https://registry.npmjs.org/@subvertic/vrl-icons/0.4.0), [render-svg](https://registry.npmjs.org/@subvertic/vrl-render-svg/0.4.0), [diagram](https://registry.npmjs.org/@subvertic/vrl-diagram/0.4.0), [React](https://registry.npmjs.org/@subvertic/vrl-react/0.4.0), [Svelte](https://registry.npmjs.org/@subvertic/vrl-svelte/0.4.0) and [SvelteKit](https://registry.npmjs.org/@subvertic/vrl-sveltekit/0.4.0). All seven referenced SLSA provenance v1 metadata. This identifies a release predating the following corrective work. Do not assume a development feature is installed.
- At integrated source `5a22762db7cb86eadaa1bf03044533d4a08bc2d9` with Node 25.9.0, the evidence, publication, publication-facts and accessible-output suites passed 563 tests. The research and canyon-candidate suites passed 154 tests. These counts are reproducibility checks. They include no human observations.
- At that revision, review controls include partial measurements (#140), explicit landing ownership (#144), matching layout and source (#132), exposure limits (#160) and export warnings (#137). The earlier package cannot receive credit for them. Require a fresh check of outstanding defects and released, packed consumers at the exact revision under evaluation.
- [Davis](003-davis-unknowns.md) still loses line boundaries, lacks confirmed associations and cannot supply a verified physical itinerary. [Additional fragments](004-acquisition.md) await independent review and holdout scoring. [Candidate alternatives](002-canyon-records.md) remain outside the supported syntax. A missing material fact blocks adoption even if its absence is documented.
- [Accessible output](../../accessible-output.md) and long-sheet automated print checks do not establish human reading accuracy or physical A4 and Letter readability. Require [print and phone observations](https://github.com/OneTesseractInMultiverse/vrl/issues/164), including clipping and continuation failures. [Screen-reader](005-reader-trial.md) and [practitioner](006-practitioners.md) evidence is pending for both English and Spanish.

Repeat the scoped software checks on the identified source with its declared development dependencies.

```sh
node --test tests/evidence.test.js tests/publication.test.js tests/publication-facts.test.js tests/accessible-output.test.js
node --test tests/research-*.test.js tests/canyon-candidates.test.js
```

## What readers can rely on

| Use | Decision | Limit |
| --- | --- | --- |
| Author or developer drafting an ordered schematic | Supported | Review the source, validated declarations, errors and unknowns. No independent survey or complete itinerary inference. |
| Editor reviewing a dated, deliberately scoped linear edition | Restricted to the evaluated development controls | Keep immutable source, scope, audience, time-qualified evidence, explicit limitations, every warning and full ordered text together. Re-review all corrections. |
| Standalone text, detached SVG, classic, soft or row diagrams, mobile and printed copies | Deferred independently for each delivery and language | Actual readers, holdouts, disclosure review and delivery tests remain mandatory. Never silently discard context to fit a page. |
| Technical guidance, permission, current suitability, sensitive disclosure or navigation | Outside the claim | A stored report, compiler decision or successful export is insufficient authority. |
| Caves, structures and climbing itineraries | Deferred | No transfer of the canyon evaluation. |

If a route, evidence source, indirect reference or delivery channel is withheld, suppress the edition before generating any artifacts. Retain the private original. Do not remove a hazard, publish its identifier, bypass a denied review with the low-level renderer or produce a misleading redacted copy. Reassess a separately authored public edition, including links, filenames and attachments.

## Reopening the decision

For each exact revision, mode, audience, language and reader configuration require released package evidence, resolved relevant defects, affirmative disclosure review, independent real-case and holdout keys, human accessibility and practitioner results, and matching delivery tests. Require zero silent losses, contradictions, invented facts, material misreadings and missed seeded faults. Apply the [per-mode thresholds](006-practitioners.md) before any preference or timing comparison. A failure, unavailable study or unsupported material feature blocks that use. If only one mode qualifies, restrict any future positive decision to that mode and all of its required companions. Reassess on a revision, scope or environment change.

The [screening helper](../../../scripts/research/readiness.mjs) checks for missing receipts, mismatched scopes and nonzero or absent failure counts. `node --test tests/research-decision.test.js` uses artificial records. A reviewer must authenticate the evidence and issue the actual decision. The helper grants nothing.

Return limitations to [#31](https://github.com/OneTesseractInMultiverse/vrl/issues/31) for canyon coverage, [#32](https://github.com/OneTesseractInMultiverse/vrl/issues/32) for research governance and [#34](https://github.com/OneTesseractInMultiverse/vrl/issues/34) for comparative trials. Keep #167 open until the missing evidence has been reviewed.
