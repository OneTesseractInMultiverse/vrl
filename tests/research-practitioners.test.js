import test from "node:test";
import assert from "node:assert/strict";
import { trialSource } from "../scripts/research/readers.mjs";
import { checkTranscription, practitionerStimulus, scoreTreatment, tasks, treatmentOrder } from "../scripts/research/practitioners.mjs";

// Deliberately manufactured scorer inputs. No reader or practitioner observation is recorded here.
/**
 * Construct a deterministic five-row panel for a single test treatment.
 * @responsibility computation
 * @param {string} mode - Registered treatment.
 * @returns {Object[]} Artificial records matching the scorer schema.
 */
function artificial(mode) {
  const panel = [];
  for (let slot = 0; slot < 5; slot++) {
    const answers = [];
    for (const task of tasks) answers.push({task,seconds:1,outcome:"correct"});
    panel.push({code:"P00"+slot,slot,consent:true,practitioner:true,scoredIndependently:true,
      familiarity:"new",mode,position:treatmentOrder(slot).indexOf(mode),answers});
  }
  return panel;
}

test("the six presentations rotate independently across a complete cycle", /**
 * Compare the first position of all six rotations against the study plan.
 * @responsibility coordinator
 * @returns {void} Completes on the exact counterbalanced order.
 */ () => {
  const first = [];
  for (let slot = 0; slot < 6; slot++) first.push(treatmentOrder(slot)[0]);
  assert.deepEqual(first,["classic","soft-minimal","soft-icons","rows-minimal","rows-icons","text"]);
});
for (const mode of treatmentOrder(0)) {
  test(mode + " exposes the same critical facts and two detectable faults", /**
   * Exercise production exports including the ordered list and the two icon treatments.
   * @responsibility coordinator
   * @returns {void} Completes if only the intended facts differ.
   */ () => {
    const control = practitionerStimulus(mode,"en");
    const omitted = practitionerStimulus(mode,"en","omitted");
    const reversed = practitionerStimulus(mode,"en","reversed");
    assert.deepEqual([control.includes("Station: left"),control.includes("Hazard H1"),control.includes("Landing pool: P2"),
      omitted.includes("Hazard H1"),reversed.includes("Station: right")],[true,true,true,false,true]);
  });
}
for (const [description,source,revised,expected] of [
  ["transcription",trialSource("en"),false,"match"],
  ["revision",trialSource("en","revised"),true,"match"],
  ["no change",trialSource("en"),true,"changed facts"],
  ["collateral omission",trialSource("en","revised").replace("H1","H3"),true,"changed facts"],
  ["invalid zero",trialSource("en").replace("10m","0m"),false,"invalid"]
]) {
  test("compare submitted " + description, /**
   * Reject an unrequested change or invalid material while allowing the count edit.
   * @responsibility coordinator
   * @returns {void} Completes on the prescribed authoring outcome.
   */ () => {
    assert.equal(checkTranscription(source,"en",revised),expected);
  });
}
for (const [outcome,count,status] of [
  ["wrong",5,"threshold met"],["wrong",6,"failed"],["omitted",6,"failed"],["disputed",1,"pending"],
  ["unknown-as-zero",1,"failed"],["invented-equipment",1,"failed"],["invented-side",1,"failed"],["invented-permission",1,"failed"]
]) {
  test("one treatment alone determines the result for " + count + " " + outcome, /**
   * Detect critical mistakes even when nearly every answer is correct.
   * @responsibility coordinator
   * @returns {void} Completes on the independent outcome.
   */ () => {
    const records = artificial("rows-icons");
    for (let index = 0; index < count; index++) records[0].answers[index].outcome = outcome;
    assert.equal(scoreTreatment("rows-icons",records).status,status);
  });
}
test("four perfect records cannot satisfy the minimum sample", /**
 * Distinguish no data or small samples from success.
 * @responsibility coordinator
 * @returns {void} Completes if the treatment remains pending.
 */ () => {
  assert.equal(scoreTreatment("text",artificial("text").slice(1)).status,"pending");
});
for (const [patch,message] of [
  [{code:"P001"},"Participant identity"], [{consent:false},"Unverified eligibility"],
  [{scoredIndependently:false},"Unverified eligibility"], [{mode:"soft-icons"},"Unexpected treatment"],
  [{answers:[]},"Incomplete answers"], [{slot:1,position:5},"Repeated slot"]
]) {
  test("panel screening rejects " + JSON.stringify(patch), /**
   * Prevent fabricated sample growth, mixed treatments and incomplete logging.
   * @responsibility coordinator
   * @returns {void} Completes on the exact rejection.
   */ () => {
    const panel = artificial("classic");
    Object.assign(panel[0],patch);
    assert.throws(scoreTreatment.bind(null,"classic",panel),{name:"RangeError",message});
  });
}
