import { requireNumericData, requireSupportedNumber } from "./numeric-policy.js";

/**
 * Compute observed normalized measurements separately from declared totals and unknown values.
 * Results are independently owned; inputs and legacy model summaries remain unchanged.
 * Rope maxima are declarations, not equipment requirements, and walk sums remain partial distances.
 * @responsibility computation
 * @param {readonly Object[]} elements - Compatible normalized elements; numeric rappel heights, ropes and walk distances contribute only to their respective aggregates. Explicit unknown ropes remain in rappelCount only.
 * @param {Object} [metadata] - Normalized metric metadata, defaulting to {}; absent measurements remain unknown.
 * @returns {Object} Nullable declared/observed meter values and observation counts; endpoint change is entrance minus exit.
 * @throws {TypeError} A measurement is malformed; only a rappel height or rope permits the explicit unknown string.
 * @throws {RangeError} A recorded height is nonpositive or a measurement or aggregate is nonfinite or exceeds the supported numeric magnitude.
 */
export function summarizeRouteMeasurements(elements, metadata = {}) {
  const rappels = elements.filter(/**
   * Select rappel owners for height and rope observations and rappel counts.
   * @responsibility computation
   * @param {Object} element - Compatible normalized route element.
   * @returns {boolean} Whether the element is a rappel.
   */ element => element.type === "rappel");
  const walks = elements.filter(/**
   * Select walk owners for distance observations and walk counts.
   * @responsibility computation
   * @param {Object} element - Compatible normalized route element.
   * @returns {boolean} Whether the element is a walk.
   */ element => element.type === "walk");
  const heights = recordedMeasurements(rappels, "height");
  const ropes = recordedMeasurements(rappels, "rope");
  const distances = recordedMeasurements(walks, "distance");
  const entrance = optionalMeters(metadata.entrance_elevation);
  const exit = optionalMeters(metadata.exit_elevation);
  return requireNumericData({
    maximumRecordedRappelHeightMeters: maximumObservation(heights),
    recordedRappelHeightCount: heights.length,
    rappelHeightsComplete: heights.length > 0 && heights.length === rappels.length,
    maximumDeclaredRopeMeters: maximumObservation(ropes),
    declaredRopeCount: ropes.length,
    rappelCount: rappels.length,
    summedWalkDistanceMeters: distances.length === 0 ? null : distances.reduce(/**
     * Add a recorded walk distance with ordinary normalized-number arithmetic.
     * @responsibility computation
     * @param {number} sum - Recorded walk sum so far in meters, initially zero.
     * @param {number} meters - Next validated normalized walk distance.
     * @returns {number} Partial sum retaining normal floating-point behavior; the enclosing summary checks overflow.
     */ (sum, meters) => sum + meters, 0),
    measuredWalkCount: distances.length,
    walkCount: walks.length,
    declaredTotalDistanceMeters: optionalMeters(metadata.total_distance),
    declaredTotalDescentMeters: optionalMeters(metadata.total_descent),
    endpointElevationChangeMeters: entrance === null || exit === null ? null : entrance - exit
  }, "Route measurement summary");
}

/**
 * Preserve absence when no numeric observations were supplied and avoid spreading large arrays.
 * @responsibility computation
 * @param {readonly number[]} observations - Validated measurements for a single quantity in meters.
 * @returns {number|null} Largest observed quantity or null when every value was unknown.
 */
function maximumObservation(observations) {
  let largest = null;
  for (const meters of observations) {
    if (largest === null || meters > largest) largest = meters;
  }
  return largest;
}

/**
 * Project present meter measurements from an already selected collection of element owners.
 * @responsibility computation
 * @param {readonly Object[]} elements - Compatible normalized elements with attribute records.
 * @param {string} field - Measurement attribute to inspect, such as rope or distance.
 * @returns {number[]} New ordered array of supported meter values; absent observations and explicit unknown rappel measurements are omitted.
 * @throws {TypeError} A present attribute is not a normalized record.
 * @throws {RangeError} A present record contains an unsupported meter value.
 */
function recordedMeasurements(elements, field) {
  return elements.map(/**
   * Read the selected measurement on one owner without modifying its attributes.
   * @responsibility computation
   * @param {Object} element - Compatible normalized element with attributes.
   * @returns {number|null} Supported meters or null for absence or explicit uncertainty; malformed values in other fields still throw.
   */ element => {
    const meters = field !== "distance" && element.attributes[field] === "unknown" ? null : optionalMeters(element.attributes[field]);
    if (field === "height" && meters !== null && meters <= 0) throw new RangeError("A recorded rappel height must be positive.");
    return meters;
  }).filter(/**
   * Retain known observations while excluding only the missing-value sentinel.
   * @responsibility computation
   * @param {number|null} meters - Projected measurement or null for absence.
   * @returns {boolean} True for every recorded numeric observation, including zero.
   */ meters => meters !== null);
}

/**
 * Extract a supported normalized meter value while distinguishing absence from malformed data.
 * @responsibility computation
 * @param {unknown} value - Undefined for absence or a normalized record containing a numeric meters field.
 * @returns {number|null} The original supported meter value, or null only when the input is undefined.
 * @throws {TypeError} A supplied value is null or is not an object.
 * @throws {RangeError} The meters field is nonnumeric, nonfinite or outside the supported magnitude.
 */
function optionalMeters(value) {
  if (value === undefined) return null;
  if (value === null || typeof value !== "object") throw new TypeError("Summary measurements must be normalized metric records.");
  return requireSupportedNumber(value.meters, "Summary measurement");
}
