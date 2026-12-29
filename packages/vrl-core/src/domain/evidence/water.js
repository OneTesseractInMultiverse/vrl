import { choice, freshness, instant, period, text } from "./fields.js";

/**
 * Preserve the observation point, method and units independently of the pool's static declaration.
 * @responsibility computation
 * @param {Object} detail - Dated water facts at one specified point.
 * @param {string|null} observedAt - Source observation instant or explicit unknown.
 * @param {number} now - Evaluation time in milliseconds.
 * @returns {Object} Review facts with no invented depth or category.
 * @throws {RangeError} Missing observation or invalid depth.
 */
export function waterObservation(detail, observedAt, now) {
  const result = {
    kind: "water", location: text(detail.location, "location"), method: text(detail.method, "method"),
    reviewBy: detail.reviewBy, status: freshness(observedAt, detail.reviewBy, now)
  };
  if (Object.hasOwn(detail, "depthMeters")) {
    const depth = detail.depthMeters;
    if (depth !== "unknown" && (!Number.isFinite(depth) || depth < 0)) throw new RangeError("Invalid observed depth in meters.");
    result.depthMeters = depth;
  }
  if (Object.hasOwn(detail, "flow")) {
    result.flow = choice(detail.flow, ["dry", "low", "medium", "high", "unknown"], "flow");
  }
  if (!Object.hasOwn(result, "depthMeters") && !result.flow) throw new RangeError("Missing water observation.");
  return result;
}

/**
 * Retain forecast issuance, geographical wording and validity separately from direct observations.
 * @responsibility computation
 * @param {Object} detail - Forecast fields as supplied by the adapter.
 * @param {string|null} observedAt - Must be null since the forecast is a prediction.
 * @param {number} now - Evaluation time in milliseconds.
 * @returns {Object} Dated forecast facts with temporal status.
 * @throws {RangeError} Observation supplied or issuance falls after the period.
 */
export function waterForecast(detail, observedAt, now) {
  const { issuedAt, from, until } = detail;
  const status = period(from, until, now);
  const issued = instant(issuedAt, "issuedAt");
  if (observedAt !== null || issued >= instant(until, "until")) throw new RangeError("Invalid forecast chronology.");
  return {
    kind: "forecast", location: text(detail.location, "location"), issuedAt, from, until,
    status: now < issued ? "future" : status
  };
}
