import { phaseText } from "./phase-text.js";
import { softTerrainText } from "./soft-terrain-text.js";
import { anchorSummary } from "./anchor-presentation.js";
import { formatElementDetail, formatMeasurement } from "./element-formatters.js";
import { diagramText, localizeDetailValue } from "./locale.js";
import { elementAttribute } from "./route-data.js";

/**
 * Project typed element facts into localized text and badge records followed by its explicitly supplied phase.
 * Soft style represents unknown measurements and quantities; no membership is inherited or inferred.
 * @responsibility computation
 * @param {Object} element - Owning route element with its type, identity and declared attributes.
 * @param {Object} node - Positioned route point with x/y and its owning normalized element when required; defaults to null.
 * @param {string} language - Requested diagram language; supported dictionaries resolve through the localization policy; defaults to "en".
 * @param {string} style - Renderer style, classic or soft-terrain; does not alter route facts; defaults to "classic".
 * @param {boolean} standalone - Include the fallback type when no separate hazard title is present. Defaults to false.
 * @returns {Object[]} Owned ordered detail records; absent phase adds no label and caller data stays unchanged.
 */

export function detailRecordsForElement(element, node = null, language = "en", style = "classic", standalone = false) {
  const records = elementSpecificDetails(element, node, language, style);
  if (["start", "exit", "hazard", "note"].includes(element.type) && element.attributes.flow !== undefined) {
    records.push(levelDetail("flow", element.attributes.flow, diagramText(language).flow, language));
  }
  if (standalone && element.type === "hazard" && elementAttribute(element, "note") == null) {
    const kind = elementAttribute(element, "type");
    if (kind) records.push(plainDetail(localizeDetailValue(kind, language)));
  }
  if (element.attributes.landing_pool_ref !== undefined) {
    records.push(plainDetail(diagramText(language).landingPool + ": " + element.attributes.landing_pool_ref));
  }
  if (element.attributes.phase !== undefined) records.push(plainDetail(phaseText(element.attributes.phase, language)));
  return records;
}

/**
 * Project type-specific details without introducing membership, geometry or facts from other elements.
 * @responsibility computation
 * @param {Object} element - Normalized element owning the details; never mutated.
 * @param {Object|null} node - Optional positioned node with supplied elevation, or null.
 * @param {string} language - Resolved display language.
 * @param {string} style - Classic or soft-terrain presentation selection.
 * @returns {Object[]} New ordered details; missing optional facts are omitted.
 */
function elementSpecificDetails(element, node, language, style) {
  const text = diagramText(language);
  const attributes = element.attributes;
  if ((element.type === "start" || element.type === "exit") && typeof node?.elevationMeters === "number") {
    return compactDetails([plainDetail(`${node.elevationMeters}m`), plainDetail(elementAttribute(element, "note") ?? "")]);
  }
  if (element.type === "rappel") {
    return compactDetails([
      plainDetail(ropeText(attributes.rope, language, style)), plainDetail(anchorText(element, language, style)),
      landingDetail(attributes.landing, language),
      levelDetail("flow", attributes.flow, text.flow, language), inclinationDetail(attributes.inclination), styleNote(element, style)
    ]);
  }
  if (element.type === "downclimb" || element.type === "climb") {
    return compactDetails([
      plainDetail(formatMeasurement(attributes.height)), levelDetail("exposure", attributes.exposure, text.exposure, language),
      landingDetail(attributes.landing, language), levelDetail("flow", attributes.flow, text.flow, language),
      inclinationDetail(attributes.inclination), styleNote(element, style)
    ]);
  }
  if (element.type === "jump") {
    return compactDetails([landingDetail(attributes.landing, language),
      levelDetail("flow", attributes.flow, text.flow, language), plainDetail(elementAttribute(element, "note") ?? "")]);
  }
  if (element.type === "swim") {
    return compactDetails([plainDetail(formatElementDetail(element, language)),
      levelDetail("flow", attributes.flow, text.flow, language), plainDetail(elementAttribute(element, "note") ?? ""),
      attributes.pool_ref === undefined ? null : plainDetail(`${text.poolReference}: ${attributes.pool_ref}`)]);
  }
  if (element.type === "pool" && attributes.depth !== undefined) {
    return compactDetails([plainDetail(formatElementDetail(element, language)), levelDetail("flow", attributes.flow, text.flow, language)]);
  }
  if (element.type === "pool") {
    const words = softTerrainText(language);
    const type = attributes.type === undefined ? null : plainDetail(`${words.poolType}: ${localizeDetailValue(attributes.type, language)}`);
    return compactDetails([plainDetail(words.depthOmitted), type, levelDetail("flow", attributes.flow, text.flow, language),
      plainDetail(elementAttribute(element, "note") ?? "")]);
  }
  if (element.type === "walk") {
    return compactDetails([plainDetail(formatElementDetail(element, language)),
      levelDetail("flow", attributes.flow, text.flow, language), styleNote(element, style)]);
  }
  if (element.type === "hazard") {
    return compactDetails([
      levelDetail("hazardSeverity", attributes.severity, text.severity, language),
      plainDetail(elementAttribute(element, "note") ?? "")
    ]);
  }
  return compactDetails([plainDetail(formatElementDetail(element, language))]);
}

/**
 * Wrap literal detail text as a typed text record without interpreting user punctuation.
 * @responsibility computation
 * @param {unknown} text - Unescaped text owned by the caller; encoding occurs at the serialization boundary.
 * @returns {Object} A record containing kind, text.
 */
export function plainDetail(text) {
  return { kind: "text", text };
}

/**
 * Project a typed detail record into its readable text representation.
 * @responsibility computation
 * @param {unknown} record - Typed detail record or parsed source entry consumed by this transformation.
 * @returns {unknown} The selected result, including the documented absent-value fallback.
 */
export function detailRecordText(record) {
  return record.kind === "text" ? record.text : `${record.prefix}${record.label}`;
}

/**
 * Remove absent or empty detail records while preserving meaningful records in source order.
 * @responsibility computation
 * @param {Array} records - Typed detail records in display order.
 * @returns {Array} The result returned by records.filter.
 */
function compactDetails(records) {
  return records.filter(/**
   * Evaluate the selection condition record !== null && detailRecordText(record) !== "".
   * @responsibility computation
   * @param {unknown} record - Typed detail record or parsed source entry consumed by this transformation.
   * @returns {unknown} The result of the documented comparison or calculation.
   */ (record) => record !== null && detailRecordText(record) !== "");
}

/**
 * Create a localized categorical badge record for a recognized level, or omit unsupported values.
 * @responsibility computation
 * @param {string} category - Badge category selecting supported vocabulary and theme tokens.
 * @param {unknown} value - Candidate value; accepted shape, missing-value behavior and rejection rules are described above.
 * @param {unknown} prefix - Text prefix or namespace retained before the formatted value.
 * @param {string} language - Requested diagram language; supported dictionaries resolve through the localization policy.
 * @returns {unknown} The selected result, including the documented absent-value fallback.
 */
function levelDetail(category, value, prefix, language) {
  return value === undefined || value === "" ? null : {
    kind: "badge", category, value, className: value, prefix: `${prefix}: `, label: localizeDetailValue(value, language)
  };
}

/**
 * Create a percentage badge from a supplied typed inclination without inferring missing data.
 * @responsibility computation
 * @param {unknown} inclination - Typed percentage inclination, when explicitly supplied.
 * @returns {unknown} The selected result, including the documented absent-value fallback.
 */
function inclinationDetail(inclination) {
  return typeof inclination !== "object" || inclination === null ? null : {
    kind: "badge", category: "inclination", value: inclination.percent, className: "inclination", prefix: "", label: `${inclination.percent}%`
  };
}

/**
 * Format a supplied landing description with localized vocabulary.
 * @responsibility computation
 * @param {unknown} value - Candidate value; accepted shape, missing-value behavior and rejection rules are described above.
 * @param {string} language - Requested diagram language; supported dictionaries resolve through the localization policy.
 * @returns {unknown} The selected result, including the documented absent-value fallback.
 */
function landingDetail(value, language) {
  return value === undefined || value === "" ? null : plainDetail(`${diagramText(language).landing}: ${localizeDetailValue(value, language)}`);
}

/**
 * Format supplied rope length, using explicit declared-rope wording for soft terrain.
 * @responsibility computation
 * @param {unknown} rope - Typed rope measurement or explicit unknown sentinel; no equipment requirement is inferred.
 * @param {string} language - Requested diagram language; supported dictionaries resolve through the localization policy.
 * @param {string} style - Renderer style, classic or soft-terrain; does not alter route facts.
 * @returns {unknown} The selected result, including the documented absent-value fallback.
 */
function ropeText(rope, language, style) {
  if (rope === "unknown") return `${softTerrainText(language).rope}: ${localizeDetailValue("unknown", language)}`;
  const value = formatMeasurement(rope);
  return style === "soft-terrain" ? `${softTerrainText(language).rope}: ${value}` : value;
}

/**
 * Format anchor type and complete quantity, explicitly naming an unknown count in soft style.
 * @responsibility computation
 * @param {Object} element - Owning route element with its type, identity and declared attributes.
 * @param {string} language - Requested diagram language; supported dictionaries resolve through the localization policy.
 * @param {string} style - Renderer style, classic or soft-terrain; does not alter route facts.
 * @returns {unknown} The selected result, including the documented absent-value fallback.
 */
function anchorText(element, language, style) {
  const count = anchorSummary(element, language);
  return style === "soft-terrain"
    ? `${localizeDetailValue(element.attributes.anchor ?? "unknown", language)} / ${count || softTerrainText(language).countUnknown}` : count;
}

/**
 * Select the element's additional authored note for the rendering style that displays it.
 * @responsibility computation
 * @param {Object} element - Owning route element with its type, identity and declared attributes.
 * @param {string} style - Renderer style, classic or soft-terrain; does not alter route facts.
 * @returns {unknown} The selected result, including the documented absent-value fallback.
 */
function styleNote(element, style) {
  return style === "soft-terrain" ? plainDetail(elementAttribute(element, "note") ?? "") : null;
}
