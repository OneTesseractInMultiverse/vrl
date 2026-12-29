import { publicationFields } from "./publication-fields.js";
const PHASES = ["approach", "canyon", "return"];
const MOVEMENTS = new Set(["walk", "rappel", "jump", "swim", "downclimb", "climb"]);
const UNCERTAINTY = new Set(["VRL_ROPE_LENGTH_UNKNOWN", "VRL_GEOMETRY_HEIGHT_UNKNOWN", "VRL_GEOMETRY_ELEVATIONS_ESTIMATED"]);

/**
 * Report incomplete boundaries for full itineraries and prevent a title or annotation list from passing as a route.
 * @responsibility computation
 * @param {object} result - Successful compilation with parser-owned declaration spans.
 * @param {string} purpose - A complete itinerary or an explicitly reviewed fragment.
 * @returns {object[]} Missing facts located at the route declaration.
 */
function scopeIssues(result, purpose) {
  const types = new Set();
  let motion = false;
  for (const element of result.model.elements) {
    types.add(element.type);
    if (MOVEMENTS.has(element.type)) motion = true;
  }
  const issues = [];
  const span = result.ast.sourceMap.route.keywordSpan;
  if (purpose === "complete") {
    for (const name of ["start", "exit"]) {
      if (!types.has(name)) issues.push({code: "VRL_PUBLICATION_" + name.toUpperCase(), span, suggestion: "Declare " + name + " or review as a fragment."});
    }
  }
  if (!motion) issues.push({code:"VRL_PUBLICATION_EMPTY", span, suggestion:"Supply at least one movement."});
  return issues;
}

/**
 * Compare explicitly supplied phases without assigning a phase to any untagged element.
 * @responsibility computation
 * @param {object} result - Successful result with source-ordered elements and declarations.
 * @returns {object[]} Backward transitions located on the offending value.
 */
function phaseIssues(result) {
  const issues = [];
  let highest = -1;
  for (const [index, element] of result.model.elements.entries()) {
    const rank = PHASES.indexOf(element.attributes.phase);
    if (rank === -1) continue;
    if (rank < highest) {
      const span = result.ast.sourceMap.elements[index].attributeSpans.phase.valueSpan;
      issues.push({code:"VRL_PUBLICATION_PHASE_ORDER", owner:element.id, span, suggestion:"Check the phase against the earlier itinerary."});
    }
    highest = Math.max(highest, rank);
  }
  return issues;
}

/**
 * Preserve compiler errors and unresolved contradictions. Reported unknown measurements remain visible warnings.
 * @responsibility computation
 * @param {object} result - Compiler output including diagnostics even on failure.
 * @returns {object[]} Material diagnostics in original order.
 */
function blockingIssues(result) {
  const issues = [];
  const owners = new Map();
  if (result.ok) {
    for (const element of result.model.elements) owners.set(element.sourceLocation.line, element.id);
  }
  for (const diagnostic of result.diagnostics) {
    if (diagnostic.severity === "warning" && UNCERTAINTY.has(diagnostic.code)) continue;
    issues.push({...diagnostic, owner: owners.get(diagnostic.location.line)});
  }
  return issues;
}

/**
 * Validate the external decision before comparing it to a route.
 * @responsibility computation
 * @param {object} review - Author-supplied purpose, audience and opaque revision.
 * @returns {void} Accepts a nonblank revision and recognized scope.
 * @throws {TypeError} The review scope is missing or unrecognized.
 */
function requireScope(review) {
  if (typeof review.revision !== "string" || !review.revision.trim() ||
      !["private","operator","public"].includes(review.audience) || !["fragment","complete"].includes(review.purpose)) {
    throw new TypeError("Supply a publication revision, audience and purpose.");
  }
}

/**
 * Assess one already compiled document against an explicit review without altering drafts or fetching external facts.
 * @responsibility coordinator
 * @param {object} result - Unmodified output of the built-in compiler, including exact source.
 * @param {object} review - Explicit scope and exact source previously reviewed for this edition.
 * @returns {object} Revision-bound decision, original diagnostics and actionable blockers.
 * @throws {TypeError} Review scope is invalid.
 */
export function reviewRoutePublication(result, review) {
  requireScope(review);
  const {revision, purpose, audience} = review;
  const issues = blockingIssues(result);
  if (result.ok) {
    if (review.approvedSource !== result.ast.source) {
      issues.push({code:"VRL_PUBLICATION_REVISION", span:result.ast.sourceMap.route.keywordSpan, suggestion:"Review this exact revision before exporting."});
    }
    for (const group of [scopeIssues(result, purpose), phaseIssues(result), publicationFields(result)]) {
      for (const issue of group) issues.push(issue);
    }
  }
  return {revision, purpose, audience, accepted:result.ok && issues.length === 0, diagnostics:result.diagnostics, issues};
}
