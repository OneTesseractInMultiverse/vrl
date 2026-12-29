# Experiment 008 · Offline paper and phone · #164

**Defer standalone A4 and Letter publication.** A long row diagram
can cross a page break inside a technical record. Keep the full companion
text with the image. Readers still need an actual paper and phone trial after
grouping the owners, repeating revision and warning context on each sheet,
and retesting the breaks.

## Case and controls

The [executable fixture](../../../integration/consumer/print.test.mjs) uses
`createRoutePublication` for the same seven sections in English and Spanish.
Only the authored hazard note and output vocabulary change by language. The
route includes two adjacent rappels, left then right stations, 1 + 2 + 47 m
stages, redirections at 1 and 2 m, a long siphon note and unknown R2 rope.
Norte has explicitly unknown depth. Sur has 2 m. The requested public,
complete synthetic review is bound to `route-A`. Snapshot `e1` was reviewed
on 17 November 2026, due on 27 December, evaluated on 28 December and flagged
as a failed refresh. These are fixed test inputs.

Each progression boundary has two independent printed references. A connects
sections 1–2, B 2–3, C 3–4, D 4–5, E 5–6 and F 6–7. The probe checks the
outgoing destination and return reference against those numbers. Before
pagination it checks both station ticks, every stage, both redirect values,
R2 uncertainty, the full hazard note, the two owner-specific depths, endpoint
notes, review revision, stale status, failed refresh and warning code. The
negative control shifts A out of bounds, misdirects C, detaches Sur from its
depth, hides the warning stamp and reverses a station tick. The companion and
description remain intact. Each fault must be reported.

## Method

The local trial used Chromium 153.0.8010.12 in headless Playwright 1.63.0 on macOS 27.0.1,
offline before loading any HTML, with device scale 1. Each language ran in
color and monochrome at a 320 × 700 CSS pixel viewport. Monochrome also
suppressed SVG background rectangles and the row wash. The 320-unit drawing
was 4,138 units high in English and 4,066 in Spanish. Each edition was printed
with Chromium's print media to portrait A4 and US Letter at scale 1, 12 mm
margins, background printing off and no browser headers or footers. This is
eight PDFs per run. The documents remained in memory. Poppler `pdftotext`
26.09.0 retained page breaks while extracting text. Page numbers below are
one-based.

### Initial observations

The synthetic phone's figure had 304 CSS pixels available and a 1,000-pixel
scrollable image. The rightmost warning text reached 535 pixels. Scrolling
was necessary even to read the status. The complete companion remained above
the image.

All eight initial PDFs had six pages. Color and monochrome text broke in
the same places. Page 1 contained the companion and page 2 the diagram stamp.
On English A4, R1 graphics and section heading appeared on page 2, R1 values
and the R2 heading and height on page 3, R2 rope uncertainty and right
station on page 4. The walk measurement was split from its compression label.
Spanish A4 kept the R2 rope on page 3 but separated the station. Letter split
the heading from R2 values between pages 3 and 4 in both languages. On English
Letter the exit heading landed on page 5 and its note on page 6. A raster
inspection of English monochrome A4 pages 2–4 confirmed the split around R1
and R2. These are observations of electronic output.

### After fitting the stamp and removing narrow figure margins

The repeated phone trial had a 320-pixel viewport for a 320-pixel drawing
with no horizontal scrolling. Both languages' stamps ended within 285 pixels
of the left edge. The test now requires the inner drawing and visible stamp
to fit without horizontal scrolling. Print overflow was made visible.
All eight PDFs still produced six pages, with matching breaks in color and
monochrome. The complete text companion occupied page 1 and the visual
revision, failed refresh and R2 warning were on page 2. Pages 3–6 had no
repeated warning panel.

| Paper and language | Observed breaks after the change |
| --- | --- |
| A4 English | Section 2 heading on page 2, R1 details on page 3. R2 values and unknown rope together on page 4. Walk title and measurement follow their heading across pages 4–5. Legend spans pages 5–6. |
| Letter English | R1 and R2 values follow their respective headings on new sheets. The exit continuation ends on page 5, with the section heading and exit on page 6. |
| A4 Spanish | Page 3 ends with R2, height and rope follow on page 4. Walk and flow cross pages 4–5. A station legend line is visibly sliced between pages 5 and 6. |
| Letter Spanish | Section 3 heading on page 3, R2 details on page 4. The exit label straddles pages 5–6 with the note on page 6. |

A stayed on page 2, B on page 3, C and D on page 4, E and F on page 5.
All twelve halves and their numerical destinations survived extraction.
Stage labels and the complete note appeared together on page 3. Norte and
its unknown depth were together on page 4, Sur and 2 m together on page 5.
The raster check of monochrome Spanish A4 and English Letter pages 5–6
used `pdftocairo` 26.09.0 and exposed the Spanish legend cut. Paper size and
locale change the breaks. Keeping both pool pairs intact in this case does
not establish safe pagination for other routes.

## Reproduction

Use the repository's supported Node version, installed workspace dependencies
and either the minimum or current packed consumer. The normal browser checks
need the same pinned Chromium as the other export tests. They require no PDF
reader or new package. The optional per-page receipt additionally requires
`pdftotext` on PATH, provided by `poppler-utils` on Ubuntu or `poppler` on
macOS. Standard CI does not assume that utility exists.

```sh
node scripts/prepare-consumers.mjs minimum
node .consumers/minimum/node_modules/playwright/cli.js install chromium
node --test .consumers/minimum/print.test.mjs
VRL_PRINT_RECEIPT=1 node --test .consumers/minimum/print.test.mjs
```

The receipt logs browser version, language, ink treatment, paper size, a
viewport tuple and each page's extracted text. The tuple measures available
figure width, scroll width, inner drawing width and height, and rightmost
stamp text in CSS pixels. The default test checks viewport facts and
multi-page PDF generation. The optional receipt separately checks words and
paired links in the PDF text layer. Inspect page boundaries independently.
Text extraction cannot prove ink visibility, absence of glyph clipping or
that readers can follow a split route.

## Remaining evidence

Repeat at actual size on physical A4 and Letter stock, including a grayscale
copy with background printing disabled. Record the printer, driver, margins,
cropping, font substitution, page order and every split or orphan. On a real
phone, open the same local file with connectivity off, follow A–F forward
and backward, find each station, hazard and pool, and identify the revision
and retained stale snapshot. Preserve failures separately from reader
interpretations. No printer, photocopier, physical handset or participant
was used in this trial.
