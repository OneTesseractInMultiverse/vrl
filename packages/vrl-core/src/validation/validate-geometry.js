import { declarationReference, fieldReference, metadataSource } from "../domain/source-references.js";
import { codedDiagnostic, diagnosticExcerpt } from "../domain/diagnostics.js";
import { hasElevationResidual, routeElevationProfile, routeTraversal } from "../domain/traversal.js";
import { invalidNumberPath } from "../domain/numeric-policy.js";
import { validateBoundaries } from "./validate-boundaries.js";

/**
 * Stop at invalid numbers or boundary errors before examining technical heights.
 * Only compare endpoint elevations when every technical height is known.
 * @responsibility coordinator
 * @param {Object} route - Normalized elements, optional endpoint elevations in meters and optional precomputed traversal.
 * @param {Object|undefined} sourceMap - Parser ranges keyed by original element position, absent for programmatic input.
 * @param {number} maximum - Positive diagnostic budget, unbounded by default.
 * @returns {Array} Ordered geometry diagnostics. Unknown heights block a complete elevation profile but allow schematic output.
 * @throws {RangeError} A derived elevation value exceeds the supported numeric range.
 */
export function validateGeometry(route, sourceMap, maximum = Infinity) {
  const invalid = invalidNumberPath(route, "Route");
  if (invalid !== null) {
    return [codedDiagnostic("VRL_GEOMETRY_NUMERIC_RANGE", "geometry", "error", `${diagnosticExcerpt(invalid)} is outside the supported numeric range.`, declarationReference(sourceMap?.route), "Use finite numeric values with absolute magnitude no greater than Number.MAX_SAFE_INTEGER.")];
  }
  const boundaryDiagnostics = validateBoundaries(route.elements, sourceMap?.elements, maximum);
  if (boundaryDiagnostics.length > 0) return boundaryDiagnostics;
  const traversal = routeTraversal(route);
  const profile = routeElevationProfile(route);
  const missing = traversal.segments.filter(/**
   * Find technical movements with no measured vertical change. A connection never requires a height.
   * @responsibility computation
   * @param {Object} segment - Traversal step with a signed change in meters or null for unmeasured motion.
   * @returns {boolean} True for missing or explicitly unknown technical heights, distinct from a numeric zero.
   */ (segment) => segment.kind === "technical" && segment.verticalDeltaMeters === null);
  const diagnostics = missing.slice(0, maximum).map(/**
   * Locate each unmeasured movement at its original declaration, even when traversal skipped annotations.
   * @responsibility computation
   * @param {Object} segment - Technical step retaining the source element index.
   * @returns {Object} Warning for schematic output or blocking error when both endpoint elevations were supplied.
   */ (segment) => unmeasuredHeightDiagnostic(route.elements[segment.elementIndex], sourceMap?.elements?.[segment.elementIndex], profile));
  if (profile === null || missing.length > 0 || !hasElevationResidual(route)) return diagnostics;
  const hasConnections = traversal.segments.some(/**
   * Determine whether a schematic connection can absorb residual elevation without altering a technical height.
   * @responsibility computation
   * @param {Object} segment - Traversal step considered after all technical heights are known.
   * @returns {boolean} True for a connection that permits an estimate. A technical movement must retain its signed change.
   */ (segment) => segment.kind === "connection");
  return [...diagnostics, codedDiagnostic(
    hasConnections ? "VRL_GEOMETRY_ELEVATIONS_ESTIMATED" : "VRL_GEOMETRY_ELEVATIONS_INCONSISTENT", "geometry", hasConnections ? "warning" : "error",
    hasConnections ? "Intermediate elevations are underdetermined; remaining elevation is distributed schematically across connections."
      : "Declared technical motion is inconsistent with entrance and exit elevations.",
    fieldReference(metadataSource(sourceMap), "exit_elevation", sourceMap?.route?.span?.start),
    hasConnections ? "Treat intermediate elevations as estimates; technical heights and directions are preserved."
      : "Correct the elevations or technical measurements; technical segments cannot absorb residual elevation."
  )];
}

/**
 * Distinguish an explicit unknown height from an omitted field and locate the diagnostic accordingly.
 * @responsibility computation
 * @param {Object} element - Normalized owner of an unmeasured technical step.
 * @param {Object|undefined} source - Parser ranges for the declaration and its fields when available.
 * @param {Object|null} profile - Measured endpoint pair in meters or null if either endpoint is missing.
 * @returns {Object} Diagnostic at the unknown value or owning declaration. Only a complete profile raises an error.
 */
function unmeasuredHeightDiagnostic(element, source, profile) {
  const explicit = element.attributes.height === "unknown";
  return codedDiagnostic(
    explicit ? "VRL_GEOMETRY_HEIGHT_UNKNOWN" : "VRL_GEOMETRY_HEIGHT_REQUIRED", "geometry", profile === null ? "warning" : "error",
    explicit ? "Technical elevation is undetermined because height is explicitly unknown." : "Technical elevation is undetermined because height is missing.",
    explicit ? fieldReference(source, "height", element.sourceLocation) : declarationReference(source, element.sourceLocation),
    explicit ? "Retain unknown for schematic output; a complete elevation profile requires a measured height, never an inferred value."
      : "Supply a height; without an elevation profile this feature is drawn schematically."
  );
}
