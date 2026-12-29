# VRL Language Reference

VRL documents are text files. The implemented grammar supports a compact line-oriented style where every non-empty line starts with a statement keyword. Comments start with `#` outside quoted strings.

Each tagged VRL fence is checked as a complete document or explicitly wrapped fragment. The [success/failure examples](language-examples.md) and [documentation contract guide](documentation-contracts.md) explain expected outcomes and maintenance. Normative rules below describe the implemented compact language; future block syntax is identified separately.


## Explicit jumps

`jump [id] height=<positive metric|unknown>` owns one downward vertical event with distinct J identity. Height is required; unknown stays null physical motion with a schematic warning and fails for complete measured endpoint profiles. Optional flow, phase and landing remain independent observations. A pool landing can include `landing_pool_ref`. Other jump fields are literal extensions and cannot establish rigging, inclination, distance or pool association. [Full contract and executable examples](jumping.md).

## Quoted Text, Escapes, and Token Boundaries

Double quotes delimit text within one physical line. Quoted text preserves equals signs, hashes, Unicode, and all interior whitespace, including leading/trailing spaces and literal tabs. Only two escape sequences are supported: `\"` produces a literal double quote, and `\\` produces one literal backslash. Decoding happens once, from left to right. Spellings such as `\n`, `\t`, `\u0041`, and `\#` are errors; write Unicode and hashes directly, or double a backslash when the spelling itself is intended as text.

```vrl example=quoted-text kind=document
route "Cañón #1"
metadata description="Marker A=B; path A\\B"
start "A=B"
walk distance=1m note="Use the \"left\" bank # marked"
note "  Preserve these spaces  "
exit "Finish"
```

An attribute has an unquoted, nonempty key followed immediately by `=` and a bare or quoted value. Whitespace around `=` is not supported. The first equals sign outside quotes separates the key and value; further equals signs in a bare value are literal text. Thus `note="A=B"` is an attribute, while `start "A=B"` has a label and no attributes. Once an element's attributes begin, further tokens must be attributes.

Tokens must be separated by whitespace. A quoted value must end before another token begins: `"A"suffix`, `prefix"A"`, `"A""B"`, and `note="A"next=1` are errors. A quote can start a token or the value immediately after `=`; quoted attribute keys are not supported. An outside `#` begins a comment even without preceding whitespace. A hash inside quotes is ordinary text, and comment contents are not tokenized. Backslashes outside quotes are literal characters and do not escape comments or whitespace.

Use `""` for empty text, including an empty label, note, or text attribute. `key=` is a syntax error. Semantic rules still apply: `route ""` has a missing route name, an empty required measurement does not satisfy that field, and an empty or whitespace-only explicit element identifier is invalid.

For compatibility, route names, note text, and element labels/identifiers may contain whitespace-separated bare and quoted fragments. Each quoted fragment is decoded independently, and separators between fragments become one space. Prefer one quoted token when exact whitespace matters or a label contains `=`. Route and note free-text contexts retain assignment-shaped tokens literally. Statement keywords themselves must be unquoted.

LF and CRLF delimit physical lines. Quotes cannot continue across those boundaries. An unfinished string produces a syntax error at its opening quote; a dangling or unsupported escape points to the backslash; invalid adjacency points to the first unexpected character. Source lines and columns are one-based; columns count UTF-16 code units, with each tab counting as one unit. The parser skips a lexically invalid statement and continues with the next line for diagnostics. Compilation returns `ok: false` with no model, layout, or JSON when blocking diagnostics exist.

## Document Order and Duplicate Keys

After ignoring blank lines, comments, and cosmetic brace lines, a document has exactly one route declaration, zero or more metadata lines, and then zero or more elements:

```text
document := route metadata* element*
```

The route declaration must be first. Metadata must follow it and precede every element, including `note` and `hazard`. Several metadata lines are supported when they introduce different keys. Metadata cannot resume after the first element. A document containing only a named route is valid; the route name remains required.

Every attribute key is unique within its element statement. Metadata keys are unique across all metadata lines in the document. Keys are case-sensitive; extension keys `custom` and `Custom` are distinct. Repeating a key is a syntax error even when its values match, use different quoting, or denote the same measurement (`30m` and `30.0m`). There is no override syntax or implicit last-value policy. The same key on different elements, or in metadata and an element, is allowed. Assignment-shaped tokens in route names and free-form `note` text remain literal text rather than attributes.

```vrl example=metadata-order kind=document
route "Canyon survey"
metadata country="Costa Rica"
metadata region="Bajos del Toro"
start "Entry"
rappel height=30m rope=60m
exit "Finish"
```

For a duplicate or late declaration, the syntax diagnostic identifies the offending keyword/key and includes the original declaration or ordering boundary in `relatedLocations`. Both locations use one-based lines and UTF-16 columns. For example, `rappel height=30m height=5m rope=10m` reports the second `height` and the first `height`; it cannot quietly depict a shorter descent or suppress the original short-rope warning.

Compilation fails with no model, layout, or JSON when these errors occur. The parser's partial AST is for recovery only: it retains the first accepted route/key value and continues collecting errors. See the [parser recovery contract](api-reference.md#document-grammar-and-conflict-diagnostics) before consuming a partial AST.

## Provisional Brace Handling

Braces are cosmetic tokens in this release. They do not open scopes, close a document, allow metadata to resume, or establish nested sections. Balancing and nesting are not validated. After lexical scanning and comment removal, the parser removes at most one final unquoted token whose entire value is `{`. A line consisting only of unquoted `}` is also ignored. All remaining tokens follow the ordinary statement rules.

| Spelling | Behavior |
| --- | --- |
| A line containing only `{` or only `}` | Ignored, even when unbalanced or before the route |
| `route "A" {` | Route named `A`; the final brace is ignored |
| `metadata country=CR {` | Ordinary metadata declaration |
| `note "}" {` | Note containing literal `}` |
| `route "{"` or `route "}"` | Quoted brace is the route name |
| `route A{` or `route A }` | Braces remain literal route-name text |
| `route A { {` | Only the last brace is removed; the name is `A {` |
| `route "A"{` | Lexical adjacency error |
| A line containing `{ {`, `} }`, or `"}"` | Unknown statement after cosmetic-token processing |

These rules do not support nested `section`/`access` blocks or attribute-only lines inside `metadata { ... }`. For example, `country=CR` must still appear on a `metadata` statement. Comments and quoted text keep their normal lexical meaning.

## Route

Every document starts with a route statement.

```vrl example=route-name kind=document
route "Quebrada Gata"
```

The route name is required. It becomes the title used by JSON export and renderers.

## Metadata

Metadata is represented as attributes on one or more `metadata` lines between the route declaration and the first element. Each line adds previously undeclared keys; duplicate keys are rejected.

```vrl example=metadata-header kind=fragment
metadata country="Costa Rica" region="Bajos del Toro" difficulty="V3 A4 III"
metadata descent_time="5-7h" season="December-May" entrance_elevation=1300m exit_elevation=1100m
```

The metadata example above is a header fragment following a route declaration. Its executable context adds `start`, `walk distance=10m` and `exit` after the header: the unmeasured connections can account for the declared 200 m descent, with an estimated-elevations warning. A route header alone with these unequal endpoints cannot establish a valid physical profile. Metadata values are normalized only when the field is measurement-bearing, such as `total_distance=1300m`, `total_descent=200m`, `entrance_elevation=1300m`, or `exit_elevation=1100m`.

## Elements

VRL supports these ordered elements: `start`, `exit`, `walk`, `swim`, `jump`, `rappel`, `downclimb`, `climb`, `pool`, `hazard`, and `note`. Source order is preserved in the normalized elements and layout nodes. Notes and hazards are annotations; the remaining elements define physical progression. The following fragment belongs after a route declaration.

```vrl example=element-catalog kind=fragment
metadata country="Costa Rica" region="Bajos del Toro" difficulty="V3 A4 III" entrance_elevation=1300m exit_elevation=1100m
start "Quebrada Pilas entrance"
walk distance=80m note="Short creek walk after the hanging bridge"
rappel "R1" height=28m rope=60m traverse=80m anchor=bolts anchor_count=2 station=left landing=pool flow=medium shape=ladder inclination=90%
pool type=shallow
downclimb "D1" height=3m exposure=medium anchor_count=1 station=right landing=pool shape=ladder inclination=60%
climb "C1" height=5m exposure=medium station=right landing=trail shape=ladder inclination=55%
hazard type=swift_water severity=high note="Dry-season weather window recommended"
exit "Old metal ladder"
note "Low-water route only"
```

Measurements must use meters in the first release. Values such as `35m`, `120m`, and `4.5m` are accepted and normalized to `{ value, unit, meters }`.

## Element Identifiers

Normalized element IDs are unique across **all element types in one route**, including start, exit, and annotations. Different routes have independent namespaces; these IDs are not globally unique or SVG document IDs. IDs use exact, case-sensitive comparison after the usual text decoding: `R1` and `r1` differ, as do Unicode strings with different code-unit spellings. Explicit IDs must contain at least one non-whitespace character. Valid text is preserved without trimming or Unicode normalization.

Text before the first attribute on `walk`, `swim`, `jump`, `rappel`, `downclimb`, `climb`, `pool`, or `hazard` declares its ID. For example, `rappel "survey-drop" height=5m rope=10m` uses `survey-drop`. Omit that text to request generation. Text on `start`/`exit` is a label, and `note` text is content; neither reserves an ID. An `id=...` attribute is ordinary extension data and does not set the element ID. Programmatic AST consumers can set explicit `element.id` on any element type under the same uniqueness rule.

All explicit IDs are reserved before any generated ID is allocated, even when the declaration occurs later or uses another type’s prefix. Repeated explicit IDs are semantic errors, including repetitions across types or differently quoted spellings that decode to the same text. Compilation returns no model, layout, or JSON; diagnostics highlight the offending explicit identifier and the first declaration. An explicit blank ID is an error, not a request for numbering.

Generated IDs use these prefixes:

<!-- vrl-table:id-prefixes -->
| Type | Prefix |
| --- | --- |
| `start` | `S` |
| `exit` | `E` |
| `walk` | `W` |
| `swim` | `SW` |
| `jump` | `J` |
| `rappel` | `R` |
| `downclimb` | `D` |
| `climb` | `C` |
| `pool` | `P` |
| `hazard` | `H` |
| `note` | `N` |
<!-- /vrl-table:id-prefixes -->

Each type’s counter starts at zero. In source order, every element advances its type’s counter once, including explicitly named elements. For an unnamed element, allocation keeps advancing until the prefix plus counter is unreserved. Explicit IDs are preserved and their numeric-looking suffixes are never parsed into counters. This retains previous numbering where no collision occurs; the result need not be consecutive.

```vrl example=identifier-reservation kind=document
route "Identifier survey"
rappel R2 height=5m rope=10m
rappel height=5m rope=10m
```

The IDs above are `R2`, `R3`. If the first rappel is unnamed and the second explicitly declares `R1`, the IDs are `R2`, `R1`. A later `walk R1` also reserves `R1` against earlier generated rappel IDs.

Repeated compilation of identical input produces identical IDs without random values or shared state. This is separate from persistence across edits: insertion, deletion, reordering, or new reservations can renumber generated IDs. Use explicit IDs for durable author-controlled references and preserve them when editing the same feature. VRL does not infer feature identity across documents or revisions. Previously accepted duplicate/blank IDs must be renamed or omitted, and consumers must rebuild cached models after this allocation change.

## Declared Totals and Observed Measurements

`metadata.total_distance` and `metadata.total_descent` remain declarations. Walk distances supply a partial sum, excluding other feature lengths. A total distance smaller than recorded walks produces `VRL_TOTAL_DISTANCE_BELOW_WALK_SUM`; neither quantity is replaced. Equality/larger totals do not establish completeness. Rappel `rope` fields remain declarations, not inferred equipment requirements. See [summary provenance, unknown states and executable examples](route-summary.md).

## Numeric Limits and Precision

Source measurements use ordinary decimal notation with at most six fractional digits, including trailing zeros, and an absolute magnitude no greater than `1000000000m`. Scientific notation, nonfinite values, larger magnitudes, and extra fractional digits are rejected rather than rounded. The smallest positive source measurement is `0.000001m`. These representation limits keep the six-digit fractional grid distinguishable within JavaScript's numeric precision.

<!-- vrl-table:numeric-ranges -->
| Numeric field | Accepted range |
| --- | --- |
| `entrance_elevation`, `exit_elevation` | From `-1000000000m` to `1000000000m`, including zero |
| `distance`, `height`, `rope`, `traverse`, `total_distance`, `total_descent`, `vertical_gain`, `descent` | Greater than zero, up to `1000000000m` |
| `depth` (pool only) | From `0m` to `1000000000m`, including zero |
| `inclination` | Greater than `0%` and at most `100%`, with up to 6 fractional digits; `%` may be omitted |
| `anchor_count` | Decimal integer from `1` to `9007199254740991`, without leading zeros |
| `stages`, `redirection`, `redirections` | Each contained measurement follows the same magnitude, precision, and positive-length rules |
<!-- /vrl-table:numeric-ranges -->

Except pool-only `depth` and the restricted jump scope, recognized numeric declarations follow these rules in metadata and on older elements. Jumps recognize only `height`, `flow`, `phase`, `landing` and `landing_pool_ref`; all other fields are literal extensions. Pool `depth` accepts nonnegative metrics or exact `unknown`; elsewhere it stays literal extension text. Rappel `rope` and `height` also accept the exact `unknown` sentinel, as described below. Both redirection aliases are checked if both are supplied. Existing stage/height and redirection-position checks still apply. Empty numeric fields are invalid; omit an optional field when unknown. Negative zero in a parsed measurement or percentage is normalized to positive zero, so JSON preserves its numeric meaning.

Unrecognized metadata remains text. Use `rope_inventory="1x60m"` for an inventory description; `rope=60m` is a metric measurement. The example route now uses `rope_inventory` to preserve its original description without overloading a numeric field.

Source range and precision failures are structured validation diagnostics and block compilation before normalization and layout. Computed summaries, technical distances, and layout values must remain finite, with absolute magnitude no greater than `Number.MAX_SAFE_INTEGER`. Layout settings can be individually valid yet produce coordinates outside this limit; those combinations throw `RangeError`. JSON export rejects unsupported numbers rather than silently converting them to `null`.

Normalized values and calculations use standard binary floating-point arithmetic, not exact decimal arithmetic. For example, `0.1m + 0.2m` may produce `0.30000000000000004m`; JSON retains that same value. Derived quantities may have more than six fractional digits, and pixel coordinates retain the layout's existing rounding rules. The six-digit limit applies to source spellings, not to calculated results.

## Known Fields and Extensions

Core has one domain-owned field specification for applicability, required fields, token parsers, units, ranges, list cardinality, and enum vocabularies. All numeric names in the table above except pool-only `depth` are reserved numeric fields in metadata and on every element. Optional pool depth retains zero, explicit unknown or absence independently of category and movement; see [depth semantics and revision-4 migration](pool-depth.md). `height` is required on rappels and climbs; `rope` is required on rappels. Rappel `rope` and `height` additionally accept the exact `unknown` sentinel; every numeric declaration still follows the metric rules. See [unknown rope semantics](unknown-rope.md) and [unknown height/model revision 3](unknown-height.md). Unknown height permits schematic output, but blocks complete elevation profiles and positioned stages/redirections. Other fields are optional unless a later geometry check needs them, such as downclimb height for a measured endpoint profile.

Categorical fields apply in the following contexts:

<!-- vrl-table:field-vocabularies -->
| Field | Validated on | Accepted values |
| --- | --- | --- |
| `anchor` | Rappel | `bolts`, `natural`, `tree`, `thread`, `removable`, `fixed`, `unknown`, `mixed` |
| `shape` | Rappel, downclimb, climb | `ladder`, `direct`, `slab` |
| `station` | Rappel, downclimb, climb | `left`, `right`, `center`, `floor`, `tree`, `natural`, `unknown` |
| `landing` | Rappel, downclimb, climb, jump | `pool`, `ledge`, `dry`, `chaos`, `gallery`, `trail`, `unknown` |
| `exposure` | Downclimb, climb | `low`, `medium`, `high` |
| `phase` | Every element | `approach`, `canyon`, `return` |
| `flow` | Every element | `dry`, `low`, `medium`, `high` |
| `type` | Pool | `deep`, `shallow`, `swimmer`, `dry`, `unknown` |
| `severity` | Hazard | `low`, `medium`, `high`, `critical` |
<!-- /vrl-table:field-vocabularies -->

Source `note` statements remain free text; only programmatic note AST attributes can declare phase membership. These enums are case-sensitive. A present empty value is invalid in its defined context; omit optional fields when unknown. Outside the listed contexts, these names remain extension text: for example, `hazard type=swift_water` does not use the pool vocabulary, and metadata `flow` remains descriptive text. Unknown names such as `survey_team` are preserved without a vocabulary check. Known-field validation does not promise that every accepted attribute has a visual representation.

Source `note` statements consume free-form text, so `note exposure=banana` is literal note content. Programmatic note attributes supplied through a parser port follow the same numeric and element-field rules as other elements.

Successful compilation normalizes metric values to `{ value, unit: "m", meters }`, inclination to `{ value, unit: "%", percent }`, stages to arrays of measurements, and redirections to arrays of `{ distance, side }`. Enums, anchor counts, and extension attributes retain their declared text. Invalid known values block compilation before normalization; permissive token-only helpers do not establish semantic validity. Direct route/element normalization also rejects invalid known fields.

### Stage and redirection lists

`stages` requires at least two positive metric lengths separated by `+`. Both `redirection` and `redirections` accept one or more positive metric distances separated by commas, each with an optional `:side`. A missing side becomes `unknown`; an explicitly empty side is invalid. A center redirection is labeled `4m center` in English or `4m centro` in Spanish for a 4 m distance. An unknown or omitted side displays `4m unknown` or `4m desconocido`. Redirection sides accept `left`, `right`, `center`, or `unknown`, with surrounding side whitespace trimmed and letters lowercased. Both aliases are validated independently when present together; the renderer continues to prefer `redirections` for display, so use one alias per feature.

Leading, trailing, consecutive, and whitespace-only empty list entries are errors. For example, `10m++20m`, `10m+20m+`, and `,5m:left,,` are rejected instead of being repaired. Whitespace around complete entries is allowed; quote a list containing spaces, such as `stages="10m + 20m"`.

Stage totals are compared with height **exactly on the source's six-decimal grid**, with no tolerance. The comparison uses temporary integer millionths of a meter, including an exact sum when the total exceeds the safe integer range in those units. Thus `0.1m+0.2m` matches `0.3m`; `0.1m+0.200001m` differs by one millionth and produces a warning. Trailing zeros and stage order do not change the result. This check does not rewrite source values or alter the floating-point model, geometry, or JSON contract described above.

```vrl example=decimal-stages kind=document
route "Decimal survey"
rappel height=0.3m rope=1m stages=0.1m+0.2m inclination=0.5%
climb height=2m exposure=medium
```

Compatibility: invalid climb exposure, empty applicable enums, and malformed list separators that previously slipped through now block compilation. Correct decimal totals no longer produce false mismatch warnings. The inclination range remains greater than zero through 100%, including `0.5%`; the earlier 1% lower bound in the expressive-field description was incorrect.

## Elevation Profile

When both `entrance_elevation` and `exit_elevation` are present on metadata, VRL computes the route profile against that total elevation change. Rappels and downclimbs contribute `height * inclination%` as vertical descent; climbs contribute the same value upward. Jumps contribute their declared vertical height directly downward, without inclination scaling; unknown jump heights block a complete measured profile. Any remaining signed elevation change is distributed across non-technical connections between progression elements. Annotations never create such connections or receive a share of that residual. Entrance metadata binds to the explicit `start`, and exit metadata binds to the explicit `exit`; if a marker is omitted, its outer physical traversal boundary is used. The default layout also enforces readable visual spacing between progression points; pass `layout.minNodeGap=0` when strict elevation scale is more important than symbol separation. The renderer keeps the measured technical line itself proportional to `height * inclination% * pixelsPerMeter` (jumps use `height * pixelsPerMeter`); readable spacing beyond that technical length is drawn as a connector after the drop or climb.

## Technical Event Boundaries

A rappel, downclimb or jump starts at its element node and proceeds to its lower boundary. A climb ends at its element node, with its upward traversal immediately before that node. When a descent is followed directly by a climb, an intermediate boundary separates them; neither event takes precedence. A leading climb receives an implicit entry boundary, and a trailing rappel/downclimb/jump receives an implicit final boundary. These are traversal boundaries, not additional DSL statements or named route elements.

```vrl example=descent-ascent kind=document
route "Descent and ascent"
metadata entrance_elevation=100m exit_elevation=75m
start "Entry"
rappel "R1" height=30m rope=60m
climb "C1" height=5m
exit "Finish"
```

This route has a 30 m descent to an intermediate elevation of 70 m, followed by a 5 m ascent to 75 m. Both slopes are rendered, including when readable spacing is enabled. Their net change is a 25 m descent. `inclination` applies independently to each technical feature. Stages, redirections, anchor details, and other annotations remain attached to the feature that declares them.

If technical measurements cannot match the endpoint elevations and no non-technical connection can account for the difference, compilation fails with a geometry diagnostic. When connections can absorb a residual, compilation warns that intermediate elevations are schematic estimates. A downclimb without `height` is allowed schematically with a warning; a measured endpoint profile requires that missing height. Neither case silently changes a declared climb into a descent.

### Route boundaries and annotations

A route may contain at most one `start` and one `exit`. A declared start must be the first progression element; a declared exit must be the last. Repeated markers, progression before start, and progression after exit produce blocking geometry diagnostics at the offending declaration, even without elevation metadata. Neither marker is required: implicit boundaries continue to support standalone technical features.

`note` and `hazard` statements can appear before start, between features, or after exit. Each attaches to the boundary reached after the preceding progression element: the lower end of a rappel/downclimb/jump, the upper end of a climb, or the point of another element. Leading annotations attach to the first physical boundary. A note between a rappel and a climb therefore attaches to their shared lower boundary. Feature attributes such as `note=`, anchor details, and redirections still belong to the feature that declares them.

Annotations are drawn beside their attachment point and retain its physical elevation. Adding, removing, or moving annotations does not change progression coordinates, technical ownership, residual allocation, or endpoint elevations. Multiple annotations at one boundary receive separate visual rows without adding route segments. Their symbol positions are presentation coordinates, not extra measured positions. An annotation-only document has no physical traversal, and its annotations have no measured elevation; it cannot explain a nonzero endpoint elevation change.

```vrl example=annotated-exit kind=document
route "Annotated exit"
metadata entrance_elevation=100m exit_elevation=0m
note "Seasonal conditions"
start "Entry"
walk distance=10m
exit "Finish"
note "Trail continues left"
hazard type=swift_water severity=high
```

Here `Entry` remains at 100 m and `Finish` at 0 m. The last two annotations attach to the exit at 0 m. Moving the leading note after the walk changes only its attachment, not the physical profile. The unmeasured walk/exit connections trigger a warning that intermediate elevations are estimates. Technical-only contradictions remain errors even when surrounded by annotations. Final boundary elevation is pinned to the supplied value after consistency validation; intermediate arithmetic retains floating-point precision.

## Expressive Descent Attributes

The parser accepts arbitrary `key=value` attributes, but the first validated rendering fields are:

```text
height        metric descent height or unknown on rappel; required for rappel
rope          metric rope length or unknown on rappel; required for rappel
traverse      metric horizontal or approach distance shown on the segment
anchor        bolts, natural, tree, thread, removable, fixed, unknown, or mixed
anchor_count  positive safe integer; full count in text, up to four marks plus overflow
station       left, right, center, floor, tree, natural, or unknown
landing       pool, ledge, dry, chaos, gallery, trail, or unknown
flow          dry, low, medium, or high
shape         ladder, direct, or slab
inclination   percentage greater than 0% through 100%, accepted as 75 or 75%
redirection   one mid-rappel redirection anchor, such as 12m:left
redirections  comma-separated mid-rappel redirection anchors, such as 12m:left,27m:right
stages        plus-separated rappel stage lengths, such as 20m+15m
```

The SVG canvas expands to contain the full presentation, including labels, technical details, annotations, the route summary, and the legend. Requested layout width/height are minimum framing dimensions. The summary has its own row above the route, and the legend follows the lowest label. Classic detail rows wrap once using the requested width; soft-terrain rows may rewrap while moving right to clear symbols. In both styles, unbroken text grows the canvas. Fitting can produce a negative `viewBox` origin and does not change physical measurements or route coordinates. It does not paginate long routes. See the [complete bounds API](api-reference.md#complete-diagram-bounds) for deterministic text estimates, dimension failures, and custom embedding rules.

The route name remains original text in the model and accessible SVG title/description; the visible summary heading is uppercase. Formatting happens before XML encoding, so ampersands, brackets, quotes, and Unicode remain text. XML-invalid characters in rendered values cause a `TypeError` at the rendering boundary, not a core source diagnostic; original detail text is validated even when wrapping has prepared display rows. See the [XML text contract](api-reference.md#xml-text-and-route-titles) for exact character ranges and examples.

The SVG renderer labels ambiguous diagram detail fields, so `flow=medium` appears as `flow: medium` and `exposure=medium` appears as `exposure: medium`. Flow, exposure, hazard severity, and inclination values render as category-colored badges. Values such as `dry`, `low`, `medium`, `high`, and `critical` share the color of their field category instead of using separate intensity colors. The default diagram legend explains the active topo abbreviation profile and uses the same category colors to explain supported flow, exposure, severity, and inclination values in the selected diagram language.

In the default classic renderer, `shape=ladder` is the default visual behavior for rappels, downclimbs, and climbs. It renders stepped shelves, a sloped or vertical technical line with an arrow, and small rungs so the diagram reads like a classic canyon profile. `inclination=100%` is vertical; lower values slant the ladder in the direction of travel and shorten the vertical contribution relative to the element height. Climbs use the same field but render upward.

In classic rendering, `shape=direct` and `shape=slab` share the same technical line geometry as the ladder style, without rungs. All three shapes retain stage lengths, stage boundary marks, and redirection anchors, including their distances, sides, and localized accessible names. These details belong to the technical feature; changing its shape does not remove them or change their placement. Canvas fitting includes these labels for every shape. The top-level SVG description also includes a localized summary of stage lengths and redirections with their owning feature ID, making those facts available when assistive technology treats the diagram as one image.

Use `redirection` or `redirections` when a single rappel has intermediate redirection anchors along the same rope line. The distance is measured from the rappel head and must be greater than `0m` and shorter than the rappel `height`; the side must be `left`, `right`, `center`, or `unknown`. Use `stages` when that single rappel should show multiple rope-length sections, for example before and after a redirection. Use two separate `rappel` elements when the canyon has two actual rappel stations. Stage lengths are shown as SVG text and their boundaries are positioned in proportion to the declared stage total. A stage total that differs from `height` retains the existing warning and displays the declared lengths unchanged. Redirection positions use distance divided by height, along the measured technical slope rather than any extra connector introduced for readable spacing. For endpoint clearance, the existing schematic placement clamps stage/anchor positions to the interior 5–95% of that slope; the displayed measurement remains exact.

```vrl example=technical-details kind=document
route "Technical survey"
rappel height=30m rope=60m stages=10m+20m redirection=5m:left shape=direct
```

This renders stage labels `10m`, `20m`, and a `5m L` redirection in English. Replacing `direct` with `ladder` or `slab` preserves those details. Invalid shapes, malformed stage/redirection values, nonpositive lengths, and redirections at or beyond the feature height produce blocking validation diagnostics before rendering. Low-level renderers expect validated normalized data.

The optional renderer setting `style: "soft-terrain"` presents all three source shapes as directed curves without rungs. Declared measurements, stages, redirections and source shape hints remain in the model. It is not a new DSL attribute or evidence of physical ladder/overhang geometry. See the [style contract](soft-terrain.md).

## Anchor Counts

`anchor_count` records the declared number of anchors, independently of how many marks fit beside the station. It accepts decimal integers from `1` to `9007199254740991`, without leading zeros. Zero, negatives, fractions, exponent notation, and larger values are validation errors that block compilation. Omit the field when the count is unknown; the renderer does not infer a count from `anchor=bolts`, `anchor=tree`, or another anchor type.

Rappel detail text and anchor accessibility labels report the full count, with localized singular/plural wording. The top-level SVG description also names each element and its declared count, including counts on annotations. The visual shorthand draws at most four circles and adds `+N` for the remaining anchors. This is a VRL display convention, not a statement about station arrangement or a federation symbol.

| Declaration | Individual marks | Overflow label | English count text |
| --- | --- | --- | --- |
| Omitted | 0 | None | None in classic; `anchor count unknown` in soft terrain |
| `anchor_count=1` | 1 | None | `1 anchor` |
| `anchor_count=4` | 4 | None | `4 anchors` |
| `anchor_count=5` | 4 | `+1` | `5 anchors` |
| `anchor_count=9` | 4 | `+5` | `9 anchors` |

```vrl example=anchor-overflow kind=document
route "Anchor survey"
rappel height=30m rope=60m anchor_count=5
```

Classic rendering produces `60m / 5 anchors` in English or `60m / 5 anclajes` in Spanish, alongside four marks and `+1`. Even the maximum supported count uses only four circles, with `+9007199254740987` for the remainder. Overflow text participates in canvas fitting; it may expand the viewport without changing route coordinates. Model and JSON quantities remain unchanged.

## Normalized Data

The AST preserves decoded string attributes. Normalization converts applicable known fields and places descriptive/unknown values in separate `extensions` maps at route and element level. Out-of-scope enum names remain extension text. Invalid known fields cannot be accepted as extensions. Note content is `element.extensions.text`; descriptive hazard kind is `element.extensions.type`. This changes model/JSON access paths, not DSL spelling or technical traversal. See the [domain contracts and migration](domain-model.md).

## Diagnostics

Diagnostics are structured objects with `kind`, `severity`, `message`, `location`, and `suggestion`. Built-in diagnostics also expose stable `code` strings and an optional end-exclusive `span`; conflicts may include related spans. Field errors highlight the original value, including quotes, and metadata retains its actual line across repeated declarations. Positions use one-based UTF-16 columns. See the [source-map contract and code catalog](diagnostics.md) for editor integration and legacy fallbacks. Syntax diagnostics come from parsing. Validation diagnostics come from semantic route checks. Rope length shorter than rappel height is currently a warning so teams can encode routes that require interpretation while still surfacing the issue.

## Processing Budgets

The parser and compiler reject documents beyond configured budgets with an error diagnostic whose `kind` is `limit`. Defaults are 1 MiB of UTF-8 source, 20,000 physical lines, 16 KiB per line, 10,000 elements (including annotations), 1,024 entries per stage/redirection attribute, and 100 diagnostics. Exact limits are accepted. Blank lines, comments, and a trailing empty line count; LF/CRLF delimiters count toward source bytes but not line bytes.

<!-- vrl-table:processing-limits -->
| Option | Default |
| --- | --- |
| maxSourceBytes | 1048576 |
| maxLines | 20000 |
| maxLineBytes | 16384 |
| maxElements | 10000 |
| maxListEntries | 1024 |
| maxDiagnostics | 100 |
<!-- /vrl-table:processing-limits -->

These exact defaults and the field, range and ID tables above are checked against their domain owners. Source precision is six fractional digits; tests also verify the accepted minimum and maximum and deliberate failures immediately beyond the bounds.

Pass `{ limits: { maxSourceBytes, maxLines, maxLineBytes, maxElements, maxListEntries, maxDiagnostics } }` as the second argument to `compileRoute` or `parseVrl` to override selected defaults with positive safe integers. List budgets include empty positions in malformed lists, while arbitrary extension text and source note text remain text. Parsing stops when an element/list budget is exceeded; any returned prefix AST is for diagnostics only. Compilation produces no model, layout, or JSON on a limit failure. See the [processing API](api-reference.md#document-processing-limits) for UTF-8 counting, diagnostic locations, configuration errors, and custom parser responsibilities.

## Compatibility and Trust Boundaries

Changes to lexical acceptance, diagnostic codes/locations, normalized attribute paths, identity allocation, physical traversal or serialized data require contract review and migration notes. Identical input with the same options remains deterministic; generated element IDs are not persistence across edits. See [public API stability and versioned contracts](public-contracts.md) for stable facades, advanced extension points and revision rules.

Accepted source is data, not HTML. Rendering escapes valid XML text and rejects XML-invalid characters; precomputed `diagram.svg` is caller-trusted markup and bypasses that validation. Compiler success is not route or equipment safety certification. Configuration/programming errors throw; source diagnostics use the failure envelope described above. See the [API trust boundary](api-reference.md#precomputed-diagram-trust-boundary) and [diagram-state contract](diagram-state.md).

## Future Block Syntax

The target language also includes richer block syntax for routes, sections, access, rescue notes, and organization-specific custom attributes. The first parser tolerates only the cosmetic tokens specified in [provisional brace handling](#provisional-brace-handling); nested section semantics are a future milestone.

## Explicit swimming

`swim` adds an ordered nontechnical progression entry with optional positive metric `distance`. Omission remains absent/unknown; `distance=unknown` and zero are invalid. Its SW identity, flow and literal notes follow existing rules. Pool depth/type, swimming choice and walking totals remain independent. See [the complete contract and executable example](swimming.md).

## Explicit phase membership

Optional `phase=approach|canyon|return` describes only its owning element. Omission stays unspecified, without inheritance, transition rules or phase totals. Metadata keeps phase as extension text; source `note` bodies remain literal. All supported views and full text retain localized phase labels. See [semantics, examples and model revision 6 migration](route-phases.md).

## Explicit pool associations

Optional swim-only `pool_ref` must exactly name a uniquely explicit pool ID in the same document. Forward/backward references are valid; omitted or automatically generated target IDs do not qualify. Missing/wrong-type targets and blank references block compilation. Other scopes retain literal extensions; source notes remain free text. No swimming, physical motion, navigation edge or measurement is inferred. See [complete semantics, diagnostics and model revision 7 migration](pool-references.md).

Model revision 9 adds [landing pool references](pool-references.md#landing-pools). With `landing=pool`, a jump or rappel may supply `landing_pool_ref` naming an explicit pool. The swim-only `pool_ref` and independent movement measurements retain their existing meaning.
