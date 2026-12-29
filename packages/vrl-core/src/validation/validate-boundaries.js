import { declarationReference } from "../domain/source-references.js";
import { codedDiagnostic } from "../domain/diagnostics.js";
import { isAnnotation } from "../domain/traversal.js";

/**
 * Check each optional boundary against physical progression while retaining original source locations.
 * @responsibility coordinator
 * @param {Array} elements - Normalized elements in declaration order, including annotations.
 * @param {Array} sources - Parser records aligned with the original elements, empty by default.
 * @param {number} maximum - Positive diagnostic budget shared by start and exit.
 * @returns {Array} Start errors before exit errors, limited to the budget. Empty for absent or valid boundaries.
 */

export function validateBoundaries(elements, sources = [], maximum) {
  const sourceByElement = new Map(sources.map(/**
   * Keep each parser location tied to the original object before filtering annotations.
   * @responsibility computation
   * @param {Object} source - Parser record for one declaration.
   * @param {number} index - Index shared by the unfiltered element and source lists.
   * @returns {Array} Element identity and corresponding parser record for the source lookup.
   */ (source, index) => [elements[index], source]));
  const progression = elements.filter(/**
   * Allow notes and hazards outside the physical route without moving either boundary.
   * @responsibility computation
   * @param {Object} element - Normalized route declaration in source order.
   * @returns {boolean} True for a progression element, false for a note or hazard.
   */ (element) => !isAnnotation(element));
  return ["start", "exit"].flatMap(/**
   * Check one end of the physical route against the original declaration locations.
   * @responsibility coordinator
   * @param {string} type - Start or exit, checked independently in that order.
   * @returns {Array} Duplicate or placement errors for this end, empty when valid or omitted.
   */ (type) => validateBoundary(progression, type, sourceByElement, maximum)).slice(0, maximum);
}

/**
 * Give duplicate errors precedence over misplaced-boundary errors for the same end of the route.
 * @responsibility computation
 * @param {Array} progression - Physical elements in source order, preserving object identity.
 * @param {string} type - Start must be first and exit must be last when declared.
 * @param {Map} sources - Parser records keyed by the original element objects.
 * @param {number} maximum - Maximum duplicate diagnostics for this end.
 * @returns {Array} Errors for additional declarations or a single misplaced boundary. Omission is valid.
 */
function validateBoundary(progression, type, sources, maximum) {
  const declarations = progression.filter(/**
   * Collect all occurrences of the requested boundary before considering placement.
   * @responsibility computation
   * @param {Object} element - One physical element from the ordered progression.
   * @returns {boolean} True only for a declaration of the end currently under review.
   */ (element) => element.type === type);
  if (declarations.length > 1) {
    return declarations.slice(1, maximum + 1).map(/**
     * Report a repeated boundary at the later declaration and point back to the first occurrence.
     * @responsibility computation
     * @param {Object} element - Extra declaration beyond the first boundary of this type.
     * @returns {Object} Blocking duplicate diagnostic with a related location for the first declaration.
     */ (element) => boundaryDiagnostic("VRL_BOUNDARY_DUPLICATE", element, sources,
      `A route may declare only one ${type}.`, `Remove the extra ${type} declaration.`, [{ message: "First boundary declaration", ...declarationReference(sources.get(declarations[0]), declarations[0].sourceLocation) }]));
  }
  const boundary = declarations[0];
  const expected = type === "start" ? progression[0] : progression.at(-1);
  if (boundary === undefined || boundary === expected) return [];
  return [boundaryDiagnostic("VRL_BOUNDARY_ORDER", boundary, sources,
    `The ${type} must be the ${type === "start" ? "first" : "last"} progression element.`,
    "Move route progression inside the boundaries; notes and hazards may appear outside them.")];
}

/**
 * Attach a blocking geometry error to a boundary using its parser span or element location as fallback.
 * @responsibility computation
 * @param {string} code - Stable duplicate or ordering diagnostic code.
 * @param {Object} element - Misplaced or repeated boundary declaration.
 * @param {Map} sources - Parser records keyed by original element identity.
 * @param {string} message - Explanation of the violated boundary rule.
 * @param {string} suggestion - Suggested edit for the author.
 * @param {Array} related - Earlier conflicting declarations, empty by default for an ordering error.
 * @returns {Object} Geometry error retaining the primary and any related locations.
 */
function boundaryDiagnostic(code, element, sources, message, suggestion, related = []) {
  return codedDiagnostic(code, "geometry", "error", message, declarationReference(sources.get(element), element.sourceLocation), suggestion, related);
}
