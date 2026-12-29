import { compileRoute } from "@subvertic/vrl-core";
import { renderRouteText, renderTopoSvg } from "@subvertic/vrl-render-svg";
import { trialResult } from "./readers.mjs";

const treatments = {
  classic:{style:"classic",symbols:"classic"},
  "soft-minimal":{style:"soft-terrain",symbols:"minimal"},
  "soft-icons":{style:"soft-terrain",symbols:"icons"},
  "rows-minimal":{style:"soft-terrain",symbols:"minimal",flow:"rows"},
  "rows-icons":{style:"soft-terrain",symbols:"icons",flow:"rows"},
  text:null
};
const modes = Object.keys(treatments);
export const tasks = Object.freeze(["station","drop","rope","pool","hazard","estimate","alternate","access","unknown","order"]);
const critical = new Set(["invented-equipment","unknown-as-zero","invented-permission","invented-side"]);

/**
 * Rotate every treatment by one position per enrollment, independently of responses.
 * @responsibility computation
 * @param {number} slot - Zero-based enrollment sequence within one language and case.
 * @returns {string[]} Presentation order for a complete participant.
 * @throws {RangeError} Negative or non-integer position.
 */
export function treatmentOrder(slot) {
  if (!Number.isSafeInteger(slot) || slot < 0) throw new RangeError("Invalid rotation");
  const offset = slot % modes.length;
  return modes.slice(offset).concat(modes.slice(0,offset));
}

/**
 * Produce an offline stimulus using the same width, logical record and default theme.
 * @responsibility coordinator
 * @param {string} mode - Registered treatment, including a separate ordered-text control.
 * @param {string} language - Selected language for this session.
 * @param {string} variant - Control, omission or reversal.
 * @returns {string} Standalone SVG or visible HTML for this synthetic case.
 * @throws {RangeError} Unregistered stimulus.
 */
export function practitionerStimulus(mode,language,variant = "current") {
  if (!Object.hasOwn(treatments,mode) || !["current","omitted","reversed"].includes(variant)) throw new RangeError("Invalid stimulus");
  const result = trialResult(language,variant);
  if (mode === "text") return renderRouteText(result.model,{language});
  return renderTopoSvg(result.model,result.layout,{...treatments[mode],language});
}

/**
 * Compare the synthetic authoring or revision attempt to the frozen normalized facts.
 * @responsibility coordinator
 * @param {string} source - Submitted synthetic transcription, without participant identity.
 * @param {string} language - Trial language.
 * @param {boolean} revised - Whether the sole bolt-count correction is requested.
 * @returns {string} Failure class or match. Formatting and source offsets do not count.
 */
export function checkTranscription(source,language,revised) {
  const attempt = compileRoute(source);
  if (!attempt.ok) return "invalid";
  const expected = trialResult(language,revised ? "revised" : "current");
  return comparable(attempt.model) === comparable(expected.model) ? "match" : "changed facts";
}

/**
 * Strip only source locations from normalized authored fields, sorting keys across equivalent spellings.
 * @responsibility computation
 * @param {Object} model - Compiled trial model.
 * @returns {string} Deterministic serialization of the header and ordered element facts.
 */
function comparable(model) {
  const elements = [];
  for (const {type,id,label,attributes,extensions} of model.elements) {
    elements.push([type,id,label,Object.entries(attributes).sort(),Object.entries(extensions).sort()]);
  }
  return JSON.stringify([model.name,model.metadata,model.extensions,elements]);
}

/**
 * Validate a single-mode participant record and preserve scorable, anonymous task outcomes.
 * @responsibility computation
 * @param {Object} person - One consented participant with a coordinator-issued anonymous code.
 * @param {string} mode - The only treatment being scored in this cell.
 * @param {Set} seen - Participant codes already included in the cell.
 * @returns {Object[]} Recorded task classifications and times, with no contact data.
 * @throws {RangeError} Duplicates, unverifiable eligibility or incomplete scoring.
 */
function responses(person,mode,seen) {
  if (typeof person.code !== "string" || !/^P\d{3}$/.test(person.code) || seen.has(person.code)) throw new RangeError("Participant identity");
  if (person.consent !== true || person.practitioner !== true || person.scoredIndependently !== true ||
      !["new","familiar"].includes(person.familiarity)) throw new RangeError("Unverified eligibility");
  if (person.mode !== mode || treatmentOrder(person.slot).indexOf(mode) !== person.position) throw new RangeError("Unexpected treatment");
  if (!Array.isArray(person.answers) || person.answers.length !== tasks.length) throw new RangeError("Incomplete answers");
  const rows = [];
  for (const [index,answer] of person.answers.entries()) {
    if (answer.task !== tasks[index] || !Number.isFinite(answer.seconds) || answer.seconds < 0 ||
      !(critical.has(answer.outcome) || ["correct","wrong","omitted","disputed"].includes(answer.outcome))) throw new RangeError("Invalid score");
    rows.push({code:person.code,task:answer.task,seconds:answer.seconds,outcome:answer.outcome});
  }
  return rows;
}

/**
 * Score one independently keyed case, language and mode without aggregating across treatments.
 * @responsibility computation
 * @param {string} mode - Single preregistered treatment.
 * @param {Object[]} records - Anonymous responses for exactly one frozen cell.
 * @returns {Object} Accuracy gate and per-participant task records, never a publication decision.
 * @throws {RangeError} A record falls outside the frozen cell or scoring rubric.
 */
export function scoreTreatment(mode,records) {
  if (!Object.hasOwn(treatments,mode)) throw new RangeError("Unknown treatment");
  const seen = new Set();
  const slots = new Set();
  const rows = [];
  const counts = {correct:0,wrong:0,omitted:0,disputed:0,critical:0};
  for (const person of records) {
    const answers = responses(person,mode,seen);
    if (slots.has(person.slot)) throw new RangeError("Repeated slot");
    seen.add(person.code);
    slots.add(person.slot);
    for (const row of answers) {
      rows.push(row);
      counts[critical.has(row.outcome) ? "critical" : row.outcome]++;
    }
  }
  const accuracy = rows.length ? counts.correct / rows.length : null;
  const status = counts.critical ? "failed" :
    seen.size < 5 || counts.disputed ? "pending" :
    counts.correct * 10 >= rows.length * 9 ? "threshold met" : "failed";
  return {mode,status,accuracy,counts,rows};
}
