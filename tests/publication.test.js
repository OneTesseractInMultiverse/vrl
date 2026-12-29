import assert from "node:assert/strict";
import test from "node:test";
import { compileRoute, reviewRoutePublication } from "@subvertic/vrl-core";

const sample = "route Test\nstart\nwalk distance=5m\nexit";

/**
 * Bind the synthetic reviewer decision to the exact source for an isolated test.
 * @responsibility computation
 * @param {string} source - Explicitly approved test fixture.
 * @param {object} changes - Deliberate changes to the decision under test.
 * @returns {object} Review inputs with no inferred acknowledgement.
 */
function approval(source, changes = {}) {
  return { revision: "edition-1", audience: "public", purpose: "complete", approvedSource: source, ...changes };
}

for (const [body, changes, expected] of [
  ["", {}, ["VRL_PUBLICATION_START", "VRL_PUBLICATION_EXIT", "VRL_PUBLICATION_EMPTY"]],
  ["start\nexit", {}, ["VRL_PUBLICATION_EMPTY"]],
  ["walk", {purpose:"fragment"}, []],
  ["start\nwalk phase=return\nwalk phase=approach\nexit", {}, ["VRL_PUBLICATION_PHASE_ORDER"]],
  ["start\nwalk phase=return\nwalk\nwalk phase=canyon\nexit", {purpose:"fragment"}, ["VRL_PUBLICATION_PHASE_ORDER"]],
  ["start\nwalk phase=approach\nwalk phase=canyon\nexit phase=return", {}, []],
  ["start\nswim\nexit", {approvedSource:sample}, ["VRL_PUBLICATION_REVISION"]],
  ["start\nrappel R1 height=unknown rope=unknown\nexit", {}, []],
  ["start\nrappel R1 height=10m rope=20m stages=10m+15m\nexit", {}, ["VRL_STAGE_TOTAL_MISMATCH"]],
  ["start\nrappel R1 height=10m rope=3m\nexit", {}, ["VRL_ROPE_SHORTER_THAN_HEIGHT"]],
  ["start\nwalk distance=-1m\nexit", {}, ["VRL_FIELD_MEASUREMENT_RANGE"]]
]) {
  test(`publication assessment ${JSON.stringify(body)}`, /**
   * Compare diagnostic codes in deterministic order, including failed compilation.
   * @responsibility coordinator
   * @returns {void} Fails on a missing or extra blocking issue.
   */ () => {
    const source = "route Test\n" + body;
    const decision = reviewRoutePublication(compileRoute(source), approval(source, changes));
    const codes = [];
    for (const issue of decision.issues) codes.push(issue.code);
    assert.deepEqual([decision.accepted, codes], [expected.length === 0, expected]);
  });
}
for (const change of [{revision:"   "}, {revision:null}, {audience:"unknown"}, {purpose:"partial"}]) {
  test("reject invalid review context " + JSON.stringify(change), /**
   * Exercise invalid explicit review inputs.
   * @responsibility coordinator
   * @returns {void} Fails if a malformed policy passes as an approval.
   */ () => {
    assert.throws(reviewRoutePublication.bind(null, compileRoute(sample), approval(sample, change)), TypeError);
  });
}
test("phase review identifies the later declaration on the exact owner", /**
 * Verify the public code carries evidence for correction by the route author.
 * @responsibility coordinator
 * @returns {void} Fails on a shifted owner or missing attribute span.
 */ () => {
  const source = "route Test\nwalk phase=return\nwalk W3 phase=canyon";
  const [issue] = reviewRoutePublication(compileRoute(source), approval(source, {purpose:"fragment"})).issues;
  assert.deepEqual([issue.owner, issue.span.start], ["W3", {line:3,column:15}]);
});
test("review is deterministic on a frozen source and preserves a successful draft", /**
 * Reuse one result to catch mutation and accidental dependence on execution time.
 * @responsibility coordinator
 * @returns {void} Fails if assessment rewrites draft data.
 */ () => {
  const result = compileRoute(sample);
  const before = structuredClone(result);
  const decision = reviewRoutePublication(result, approval(sample));
  assert.deepEqual([result, reviewRoutePublication(result, approval(sample))], [before, decision]);
});

for (const [entry, code, correction, column] of [
  ["pool North depht=3m", "VRL_PUBLICATION_FIELD_TYPO", "depth", 12],
  ["rappel R height=3m rope=8m anchor_cout=2", "VRL_PUBLICATION_FIELD_TYPO", "anchor_count", 28],
  ["jump J height=3m pool_ref=Missing", "VRL_PUBLICATION_FIELD_OWNER", "pool_ref", 18],
  ["metadata total_distanc=5m", "VRL_PUBLICATION_FIELD_TYPO", "total_distance", 10],
  ["walk station=right", "VRL_PUBLICATION_FIELD_OWNER", "station", 6],
  ["pool Depth=3m", "VRL_PUBLICATION_FIELD_TYPO", "depth", 6],
  ["pool depthh=3m", "VRL_PUBLICATION_FIELD_TYPO", "depth", 6],
  ["walk distanxe=3m", "VRL_PUBLICATION_FIELD_TYPO", "distance", 6]
]) {
  test("flag the original publication key in " + entry, /**
   * Match the likely field and exact start of its key without altering a valid draft.
   * @responsibility coordinator
   * @returns {void} Fails if the editor cannot find the offending source token.
   */ () => {
    const source = "route Example\n" + entry + "\nwalk";
    const result = compileRoute(source);
    const issue = reviewRoutePublication(result, approval(source, {purpose:"fragment"})).issues[0];
    assert.deepEqual([result.ok, issue.code, issue.field, issue.span.start], [true, code, correction, {line:2, column}]);
  });
}
test("deliberate extensions survive review exactly, including literal note content and hazard types", /**
 * Protect common prose, case-sensitive keys and a typed pool association.
 * @responsibility coordinator
 * @returns {void} Fails if publication changes a draft or invents a field.
 */ () => {
  const source = "route Example\nstart\npool North x_depth=3m Custom=q custom=b\nswim pool_ref=North\nhazard type=siphon\nnote depht=4m\nexit";
  const result = compileRoute(source);
  const decision = reviewRoutePublication(result, approval(source));
  assert.deepEqual([decision.issues, JSON.parse(result.json).elements[1].extensions], [[], {x_depth:"3m", Custom:"q", custom:"b"}]);
});
test("ambiguous near matches do not select a spelling on the author's behalf", /**
 * The key redirection_ is one edit away from each accepted alias.
 * @responsibility coordinator
 * @returns {void} Fails if an ambiguous extension is treated as an unambiguous typo.
 */ () => {
  const source = "route Test\nstart\nrappel height=10m rope=20m redirection_=survey\nexit";
  assert.deepEqual(reviewRoutePublication(compileRoute(source), approval(source)).issues, []);
});

for (const [first, second, latter] of [["redirection","redirections","2m:left"],["redirections","redirection","7m:right"]]) {
  test("locate the second alias after " + first, /**
   * Verify both source ranges and ensure the original author declarations survive intact.
   * @responsibility coordinator
   * @returns {void} Fails when a spelling is preferred silently.
   */ () => {
    const prefix = "rappel A height=10m rope=20m ";
    const line = prefix + first + "=2m:left " + second + "=" + latter;
    const source = "route Demo\n" + line;
    const result = compileRoute(source);
    const [issue] = reviewRoutePublication(result, approval(source, {purpose:"fragment"})).issues;
    assert.deepEqual([issue.code, issue.owner, issue.span.start.column, issue.relatedSpan.start.column, result.ast.elements[0].attributes[second]],
      ["VRL_PUBLICATION_REDIRECTION_ALIASES", "A", line.lastIndexOf(second) + 1, prefix.length + 1, latter]);
  });
}
for (const key of ["redirection","redirections"]) {
  test("one valid list is sufficient for " + key, /**
   * Check the corrected, single-list document retains order and authored sides.
   * @responsibility coordinator
   * @returns {void} Fails on lost declarations or an unnecessary blocker.
   */ () => {
    const source = "route Demo\nrappel A height=10m rope=20m " + key + "=2m:left,7m:right";
    const result = compileRoute(source);
    const [a,b] = result.model.elements[0].attributes[key];
    assert.deepEqual([reviewRoutePublication(result, approval(source, {purpose:"fragment"})).accepted, a.distance.meters, a.side, b.distance.meters, b.side], [true,2,"left",7,"right"]);
  });
}

import { createRoutePublication } from "@subvertic/vrl-diagram";
import { createPublicationWithPorts } from "../packages/vrl-diagram/src/application/create-publication.js";
import { DOMParser } from "@xmldom/xmldom";

const conflict = "route Example\nstart\nrappel R1 height=10m rope=20m stages=10m+15m\nexit";
const uncertain = "route Example\nstart\nrappel R1 height=unknown rope=unknown\nexit";
const estimated = "route Ridge\nmetadata entrance_elevation=100m exit_elevation=80m\nstart\nwalk distance=15m\nrappel height=10m rope=20m\nswim distance=12m\nexit";
const proof = {preview:true, diagram:{language:"es", style:"soft-terrain", flow:"rows"}};
const draft = createRoutePublication(conflict, approval(conflict,{audience:"private"}), proof);
const html = draft.artifact.html;
const detached = new DOMParser().parseFromString(html.slice(html.indexOf("<svg"),html.indexOf("</figure>")), "image/svg+xml");
const evidence = {
  snapshot:{version:1, routeRevision:"edition-1", evidenceRevision:"e1", sources:[], records:[]},
  context:{routeRevision:"edition-1", at:"2026-12-28T00:00:00Z", audience:"public", activity:"canyoning",
    publisher:"Demo <test>", contact:"Guide", reviewedAt:null, reviewBy:"2026-12-27T00:00:00Z"},
  policy:{approvedSource:sample, routeRevision:"edition-1", evidenceRevision:"e1", visibility:"public"}
};

for (const [name, actual, pattern] of [
  ["detached visible preview",detached.getElementsByTagName("g")[0].textContent,/VISTA PREVIA SIN RESOLVER.*R1 · línea 3 · La suma de los tramos/],
  ["accessible image description",detached.getElementsByTagName("desc")[0].textContent,/R1 · línea 3 .*VRL_STAGE_TOTAL_MISMATCH/],
  ["plain text preview",draft.artifact.text,/SIN RESOLVER[\s\S]*VRL_STAGE_TOTAL_MISMATCH/],
  ["estimated profile", createRoutePublication(estimated,approval(estimated)).artifact.text,/route .*Estimated elevations/],
  ["Spanish estimate",createRoutePublication(estimated,approval(estimated),proof).artifact.text,/ruta .*Cotas estimadas/],
  ["reviewed unknowns",createRoutePublication(uncertain,approval(uncertain)).artifact.text,/R1 .*Rope length unknown.*\nR1 .*Height unknown/],
  ["reviewed clean route",createRoutePublication(sample,approval(sample)).artifact.text,/Route review · edition-1 · public · complete/],
  ["changed source in private preview",createRoutePublication(sample,approval(conflict,{audience:"private"}),{preview:true}).artifact.text,/UNRESOLVED PREVIEW[\s\S]*VRL_PUBLICATION_REVISION/],
  ["owner on field issue",createRoutePublication("route Test\nwalk W1 distanxe=1m",approval(sample,{audience:"private"}),proof).artifact.text,/W1 · VRL_PUBLICATION_FIELD/],
  ["escaped supplement",createRoutePublication(sample,approval(sample),{evidence}).artifact.html,/Demo &lt;test&gt;/],
  ["escaped stamp",createRoutePublication(sample,approval(sample,{revision:"<script>"})).artifact.html,/&lt;script&gt;/]
]) {
  test("reviewed export retains " + name, /**
   * Locate the required fact in one independently consumed channel.
   * @responsibility coordinator
   * @returns {void} Fails when a visible stamp, warning or owner disappears.
   */ () => {
    assert.match(actual,pattern);
  });
}
for (const [name, source, options] of [
  ["invalid document","invalid",{}], ["public preview",conflict,proof], ["changed source",sample,{}]
]) {
  test("no document adapter runs for " + name, /**
   * Omit all rendering ports so an attempted call fails before the assertion.
   * @responsibility coordinator
   * @returns {void} Fails on any emitted artifact or rendering attempt.
   */ () => {
    const result = createPublicationWithPorts(source,approval(conflict),options,{compile:compileRoute,review:reviewRoutePublication});
    assert.equal(result.artifact,null);
  });
}
for (const source of [sample,"invalid"]) {
  test("withheld source reveals no diagnostics or artifact " + source, /**
   * Exercise disclosure before returning any diagnostic detail to the reader.
   * @responsibility coordinator
   * @returns {void} Fails if a restricted identifier or source can be recovered.
   */ () => {
    const hidden = {...evidence,policy:{...evidence.policy,channels:{identifiers:"withheld"}}};
    assert.deepEqual(createRoutePublication(source,approval(source),{evidence:hidden}),{decision:null,artifact:null});
  });
}
for (const change of [{audience:"private"},{routeRevision:"r2"}]) {
  test("reject evidence substitutions " + JSON.stringify(change), /**
   * Keep evidence attached to the independent edition approval.
   * @responsibility coordinator
   * @returns {void} Fails on mismatched scope accepted silently.
   */ () => {
    const altered = {...evidence,context:{...evidence.context,...change}};
    assert.throws(createRoutePublication.bind(null,sample,approval(sample),{evidence:altered}),RangeError);
  });
}
for (const [language, expected] of [["en", /Evidence e1 · unchecked.*Refresh failed/], ["es", /Evidencia e1 · sin revisar.*Falló la actualización/]]) {
  test("detached image preserves failed refresh in " + language, /**
   * Keep evidence status independent from route approval even after image extraction.
   * @responsibility coordinator
   * @returns {void} Fails if the visible warning is present only in the surrounding document.
   */ () => {
    const input = {...evidence,context:{...evidence.context,refreshFailed:true}};
    const output = createRoutePublication(sample,approval(sample),{diagram:{language},evidence:input});
    const document = output.artifact.html;
    const svg = document.slice(document.indexOf("<svg"),document.indexOf("</figure>"));
    const parsed = new DOMParser().parseFromString(svg,"image/svg+xml");
    assert.match(parsed.getElementsByTagName("g")[0].textContent, expected);
  });
}
test("a narrow export wraps wide revision characters without splitting or dropping them", /**
 * Protect narrow and international editions from a fixed desktop-width stamp.
 * @responsibility coordinator
 * @returns {void} Fails on an enlarged viewport or any character lost during wrapping.
 */ () => {
  const revision = "山🧗".repeat(26);
  const diagram = {flow:"rows", style:"soft-terrain", layout:{width:320}};
  const output = createRoutePublication(sample,approval(sample,{revision}),{diagram}).artifact.html;
  const image = output.slice(output.indexOf("<svg"),output.indexOf("</figure>"));
  const root = new DOMParser().parseFromString(image,"image/svg+xml").documentElement;
  const stamp = root.getElementsByTagName("g")[0];
  assert.deepEqual([root.getAttribute("width"), stamp.textContent.includes(revision), stamp.childNodes.length > 4],["320",true,true]);
});

const paperSettings = {style:"soft-terrain", flow:"rows", layout:{width:320}};
const paperRoute = "route Guide\nstart\nrappel R1 height=10m rope=unknown station=left\npool Deep depth=3m\nexit";
const paperEdition = createRoutePublication(paperRoute, approval(paperRoute), {diagram:paperSettings});
test("paper edition provides separately printable sections in source order", /**
 * Observe the public HTML independently from the interactive drawing.
 * @responsibility coordinator
 * @returns {void} Fails when the publisher still offers only one indivisible sheet.
 */ () => {
  const paper = paperEdition.artifact.html.split("</figure>")[1];
  const owners = [];
  for (const match of paper.matchAll(/class="vrl-row" data-section="(\d+)"/g)) owners.push(match[1]);
  assert.deepEqual(owners, ["1","2","3","4"]);
});

import { renderRowPrintBlocks } from "@subvertic/vrl-render-svg";

const compiledPaper = compileRoute(paperRoute, paperSettings);
test("print fragments keep unique arrow references even with a maximum-length namespace", /**
 * Check actual local SVG references and ownership without relying on other sheets for definitions.
 * @responsibility coordinator
 * @returns {void} Fails on a missing local marker, duplicate marker, or lost route section.
 */ () => {
  const prefix = "X".repeat(64);
  const blocks = renderRowPrintBlocks(compiledPaper.model, compiledPaper.layout, {...paperSettings, idPrefix:prefix});
  const ids = new Set();
  let uses = 0;
  for (const svg of blocks) {
    const xml = new DOMParser().parseFromString(svg,"image/svg+xml");
    for (const marker of xml.getElementsByTagName("marker")) ids.add(marker.getAttribute("id"));
    for (const path of xml.getElementsByTagName("path")) {
      const ref = path.getAttribute("marker-end");
      if (ref && xml.getElementById(ref.slice(5,-1))) uses++;
    }
  }
  assert.deepEqual([blocks.length, ids.size, uses > 0], [6,4,true]);
});

test("paper projection reflows independently from screen width and honors legend omission", /**
 * Preserve the original 320-unit layout and reproduce identical paper blocks without a legend.
 * @responsibility coordinator
 * @returns {void} Fails on an extra legend or mutation of the caller's layout.
 */ () => {
  const options = {...paperSettings, legend:false};
  const wide = compileRoute(paperRoute,{layout:{width:1024}});
  const first = renderRowPrintBlocks(compiledPaper.model, compiledPaper.layout, options);
  const second = renderRowPrintBlocks(wide.model, wide.layout, options);
  assert.deepEqual([compiledPaper.layout.width, first.length, first], [320,5,second]);
});

test("paper projection cannot treat a continuous diagram as portrait sections", /**
 * Reject an implicit mode change at the advanced SVG boundary.
 * @responsibility coordinator
 * @returns {void} Fails on accepting non-row options.
 */ () => {
  assert.throws(renderRowPrintBlocks.bind(null,compiledPaper.model,compiledPaper.layout,{}),TypeError);
});

test("print publication rejects geometry from a previous source revision", /**
 * Match the authorized facts before attempting print reflow.
 * @responsibility coordinator
 * @returns {void} Fails if changing an owner can reuse the prior physical geometry.
 */ () => {
  const next = compileRoute(paperRoute.replace("Deep","South"), paperSettings);
  assert.throws(renderRowPrintBlocks.bind(null,next.model,compiledPaper.layout,paperSettings),RangeError);
});

test("oversized technical note switches the entire printout to the complete labeled companion", /**
 * Keep declarations on either side of an unprintable owner and reveal no partial schematic.
 * @responsibility coordinator
 * @returns {void} Fails if print silently omits facts, slices a drawing or substitutes a blank page.
 */ () => {
  const note = "rock ".repeat(390) + "end-marker";
  const source = 'route Long\nstart\nrappel R1 height=5m rope=unknown note="' + note + '"\nexit note="finish"';
  const doc = createRoutePublication(source,approval(source),{diagram:paperSettings}).artifact.html;
  const [screen, paper] = doc.split("</figure>");
  assert.deepEqual([screen.includes("vrl-row"), paper.includes("<svg"), paper.includes("Text only."),
    paper.includes("VRL_ROPE_LENGTH_UNKNOWN"), paper.includes(note), paper.includes("finish")],
    [true,false,true,true,true,true]);
});

test("a long notice panel keeps every warning in a text-only copy", /**
 * Prevent a repeated warning panel from consuming the printable height.
 * @responsibility coordinator
 * @returns {void} Fails if any warning or owner is lost from the bounded alternative.
 */ () => {
  const source = "route Long\nstart\n" + "rappel height=2m rope=unknown\n".repeat(9) + "exit";
  const output = createRoutePublication(source,approval(source),{diagram:{...paperSettings,language:"es"}});
  const paper = output.artifact.html.split("</figure>")[1];
  assert.deepEqual([paper.includes("Solo texto."), paper.includes("<svg"), paper.split("VRL_ROPE_LENGTH_UNKNOWN").length-1],
    [true,false,9]);
});

test("an oversized review identifier remains escaped in the body when the stamp cannot repeat it", /**
 * Stop the reduced fallback banner itself from overflowing on a hostile revision string.
 * @responsibility coordinator
 * @returns {void} Fails if the original stamp is lost or markup can enter the print template.
 */ () => {
  const revision = "I".repeat(700) + "<untrusted>";
  const result = createRoutePublication(sample, approval(sample,{revision}),{diagram:paperSettings});
  const [header,body] = result.artifact.html.split("</figure>")[1].split("</thead>");
  assert.deepEqual([header.includes("Text only."),header.includes("IIII"),body.includes("IIII&lt;untrusted&gt;"),body.includes("<untrusted>")],
    [true,false,true,false]);
});
