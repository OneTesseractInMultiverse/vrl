/**
 * Bind the optional supplement to the same audience and route before allowing any output.
 * @responsibility coordinator
 * @param {object} result - Original compiler result retaining the reviewed source.
 * @param {object} decision - Review scope for this edition.
 * @param {object} input - Evidence snapshot, context and independent disclosure policy.
 * @param {Function} prepare - Domain port for the complete evidence edition.
 * @returns {object|null} Text supplement, or null to suppress the entire edition.
 * @throws {RangeError} Mismatched review scope cannot be downgraded to an edition without evidence.
 */
function reviewedEvidence(result, decision, input, prepare) {
  const { snapshot, context, policy } = input;
  if (context.routeRevision !== decision.revision || context.audience !== decision.audience) {
    throw new RangeError("The evidence audience and route revision must match the publication review.");
  }
  if (!result.ok) return null;
  return prepare(result, snapshot, context, policy);
}

/**
 * Compile once, gate disclosure and prevent rendering of any blocked public or operator edition.
 * @responsibility coordinator
 * @param {string} source - Complete document under review.
 * @param {object} review - Decision inputs bound to the exact approved source.
 * @param {object} options - Optional private preview, evidence and diagram settings.
 * @param {object} ports - Compiler, review, evidence, description, renderer and document adapters.
 * @returns {object} Decision and artifact, both suppressed when disclosure is denied.
 */
export function createPublicationWithPorts(source, review, options, ports) {
  const {preview = false, evidence, diagram = {}} = options;
  const result = ports.compile(source, diagram);
  const decision = ports.review(result, review);
  const supplement = evidence === undefined ? {text:""} : reviewedEvidence(result, decision, evidence, ports.prepare);
  if (supplement === null) return {decision:null, artifact:null};
  if (!result.ok || !decision.accepted && !(preview === true && decision.audience === "private")) {
    return {decision, artifact:null};
  }
  const description = ports.describe(result.model, diagram);
  const svg = ports.render(result.model, result.layout, diagram);
  const blocks = diagram.flow === "rows" ? ports.printRows(result.model, result.layout, diagram) : undefined;
  return {decision, artifact:ports.document(decision, result.model.elements, description, svg, supplement, blocks)};
}
