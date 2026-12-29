import test from "node:test";
import assert from "node:assert/strict";
import { readerStimulus } from "../scripts/research/readers.mjs";

for (const [language,term] of [["en","Landing pool"],["es","Poza de llegada"]]) {
  for (const format of ["image","text","paired"]) {
    test(language + " " + format + " repeats names without duplicating a DOM ID", /**
     * Inspect all references for disjoint document ownership.
     * @responsibility coordinator
     * @returns {void} Completes if both pages have unique IDs and correct revision references.
     */ () => {
      const html = readerStimulus(language,format);
      const ids = [];
      for (const match of html.matchAll(/ id="([^"]+)"/g)) ids.push(match[1]);
      const [a,b] = html.split("</article>");
      assert.deepEqual([new Set(ids).size,a.includes(term + ": P1"),b.includes(term + ": P2")],[ids.length,true,true]);
    });
    test(language + " " + format + " warning omission is local to the correction", /**
     * Check the first copy remains intact and only the second loses the rope warning.
     * @responsibility coordinator
     * @returns {void} Completes on the exact ordered warning IDs.
     */ () => {
      const html = readerStimulus(language,format,"missing");
      assert.deepEqual(html.match(/VRL_[A-Z_]+/g),["VRL_ROPE_LENGTH_UNKNOWN","VRL_GEOMETRY_HEIGHT_UNKNOWN","VRL_GEOMETRY_HEIGHT_UNKNOWN"]);
    });
  }
  test(language + " stale alternative contradicts the current SVG only", /**
   * Inspect the order of landing targets in the paired document.
   * @responsibility coordinator
   * @returns {void} Completes if the known staleness is reproduced exactly.
   */ () => {
    const html = readerStimulus(language,"paired","stale");
    const pools = [];
    for (const channel of html.matchAll(/<desc\b[^>]*>([^<]+)<\/desc>|<section\b[\s\S]*?<\/section>/g)) {
      pools.push(new RegExp(term + ": (P[12])").exec(channel[0])[1]);
    }
    assert.deepEqual(pools,["P1","P1","P2","P1"]);
  });
  test(language + " detached export preserves references when the pools trade places", /**
   * Confirm only ordering changes, leaving a reference to the same pool ID.
   * @responsibility coordinator
   * @returns {void} Completes when the detached description includes the intentional swap.
   */ () => {
    const svg = readerStimulus(language,"detached","reordered");
    assert.match(svg,new RegExp(term + ": P2[^<]*2\\. [^<]*?P2[^<]*3\\. [^<]*?P1"));
  });
}
for (const [language,format,fault] of [["en","detached","missing"],["es","text","stale"],["en","image","other"]]) {
  test("unobservable reader treatment " + format + "/" + fault + " fails", /**
   * Require the selected format to support the seeded change.
   * @responsibility coordinator
   * @returns {void} Completes at the explicit treatment rejection.
   */ () => {
    assert.throws(readerStimulus.bind(null,language,format,fault),{name:"RangeError",message:"Unsupported treatment"});
  });
}
