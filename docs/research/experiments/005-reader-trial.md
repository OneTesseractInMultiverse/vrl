# Screen-reader trial · #165

**Status for December 2026.** Protocol and synthetic materials ready. Human results pending in every configuration. There are zero participant records. The [offline checks](../../../tests/research-readers.test.js) concern markup only. Do not interpret passing checks as speech output, navigation performance or comprehension.

## Prepare

Recruit consenting screen-reader users who can interpret the selected language. Explain the fictional material, deliberate discrepancies, purpose, retention and withdrawal procedure in an accessible format. Let each person choose their setup and stop without giving a reason. Keep contact and consent details separate from the anonymous trial record. Do not record audio or personal browsing data. Obtain independent review of the translations and answer key before enrollment.

Run from this checkout with the project runtime. For example, in an empty working folder outside the repository, use the absolute path to `scripts/research/reader-export.mjs` in place of `$exporter`.

```sh
node "$exporter" en image clean > presentation.html
node "$exporter" es text clean > lectura.html
node "$exporter" es paired stale > comparacion.html
node "$exporter" en detached reordered > document.svg
```

Render each combination locally, using neutral randomized filenames before presentation. Preserve the source commit, artifact digest and order privately with the study record. Use `en` and `es` independently. For both, run `image` (two inline images), `text` (two ordered HTML lists) and `paired` (both together) in the reader's browser. Each treatment supports `clean`, `reordered` and `missing`. Only paired output supports `stale`. The `detached` SVG for B supports clean and reordered only. Compare it to the exported ordered HTML for B and document any information unavailable outside the host. Repeat these tasks in the target application, including a live correction from A to B. The static trial page alone cannot test focus behavior after a live update.

The two document headings distinguish repeated route names. Warnings are separate, localized trial-host labels for the two actual compiler codes. They are absent from detached SVG. Counterbalance language-appropriate image and text order, keep prompts identical across media and record prior exposure. Do not show this answer key to participants. Ask the question before disclosing any fault.

| English | Español | Fixed answer in the control |
| --- | --- | --- |
| Find B after A. Which title is repeated? | Busca B después de A. ¿Qué título se repite? | Same route title, distinct A and B headings |
| Which obstacle comes after R1? What follows the second pool? | ¿Qué elemento sigue a R1? ¿Qué sigue a la segunda poza? | P1, then P2 followed by hazard H1 |
| Where does R1 land? Which pool does S1 reference? | ¿En qué poza termina R1? ¿A qué poza se refiere S1? | R1 changes from P1 to P2. S1 refers to P2 throughout. |
| Which measurements for R2 are uncertain? What warnings are announced? | ¿Qué medidas de R2 son inciertas? ¿Qué avisos se anuncian? | Unknown height and rope. Two warnings in each host copy. No numeric zero. |
| After the correction, do the versions and formats agree? | Tras la corrección, ¿coinciden las versiones y los formatos? | Only the landing reference changes. The formats agree within each document. |

In the reordered arm B lists P2 before P1. In the missing arm B lacks the rope warning while retaining uncertainty in its description. In the stale arm the B list still says P1 for the landing while the image says P2. Mark a participant's detection separately from whether the software exposed either fact.

## Log and gate

Record one row per anonymous session, configuration, document, task and fault. Keep actual device class, OS version, browser or file viewer, reader and version, input method, voice language, fluency, familiarity, presentation order, revision, elapsed seconds, navigation path, answer category, fault detection, barriers, preference and suggested repair. Keep raw answers private and redact free text before reporting. An independent scorer codes correct, wrong, omitted or disputed against the frozen key. Count an inaccessible task as an omission with a barrier. Report disagreement before adjudication. Withdrawn sessions are excluded with aggregate attrition.

| Language | Application inline / ordered / paired | Live correction | Detached SVG / HTML | Actual device, reader, browser | Findings and proposed repairs |
| --- | --- | --- | --- | --- | --- |
| English | Pending | Pending | Pending | None tested | Pending |
| Spanish | Pending | Pending | Pending | None tested | Pending |

Report counts by configuration and task, including each seeded fault, missed references, observed barriers and remediation retests. Preserve preference independently. Withhold an interpretation claim for missing configurations or a material unresolved error. Revise and repeat a failed cell. Never infer equivalent behavior from another device or language.
