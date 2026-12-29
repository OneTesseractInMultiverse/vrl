import { publicationInventory } from "./publication-facts.js";
import { describeInventory } from "./route-description.js";

const VISIBLE = new Map([
  ["route", ["country", "region", "difficulty"]],
  ["start", ["note"]], ["exit", ["note"]], ["hazard", ["type", "severity", "note"]], ["note", ["text"]],
  ["rappel", ["height", "rope", "anchor", "anchor_count", "landing", "inclination", "stages", "redirection", "redirections"]],
  ["jump", ["height", "landing", "note"]],
  ["climb", ["height", "landing", "exposure", "inclination"]], ["downclimb", ["height", "landing", "exposure", "inclination"]],
  ["pool", ["depth", "type", "note"]], ["walk", ["distance"]], ["swim", ["distance", "pool_ref", "note"]]
]);

/**
 * Decide conservatively which facts can travel as visible content without the ordered text.
 * @responsibility computation
 * @param {Object} fact - Owner-bound normalized value, including certainty and provenance.
 * @param {boolean} rows - Whether the output includes section and signed-delta records.
 * @param {boolean} soft - Whether soft terrain includes movement notes and extended details.
 * @returns {boolean} True only for a documented visual guarantee for this format.
 */
function visibleFact(fact, rows, soft) {
  const { ownerType, field, origin } = fact;
  if (origin === "identity") return rows || !["walk", "note"].includes(ownerType) && !fact.value;
  if (origin === "traversal") return rows && field !== "boundary";
  if (origin === "omission") return ownerType === "pool" && field === "depth";
  if (origin === "extension" && !["type", "note", "text"].includes(field)) return false;
  if (field === "anchor" && !soft) return false;
  if (field === "phase" || field === "station" || field === "flow") return true;
  if (field === "note" && soft && ["walk", "climb", "downclimb", "rappel"].includes(ownerType)) return true;
  return VISIBLE.get(ownerType).includes(field);
}

/**
 * Bind validated visual owners to the same typed fields as text, retaining caller-owned geometry.
 * @responsibility computation
 * @param {Object} layout - Compatible layout, with immutable node and segment records.
 * @param {Object[]} elements - Source-ordered inventoried owner views.
 * @returns {Object} Presentation-only view with matched visual and technical declaration sources.
 */
function visualLayout(layout, elements) {
  const nodes = [], segments = [];
  for (const node of layout.nodes) nodes[node.elementIndex] = { ...node, element: elements[node.elementIndex] };
  for (const segment of layout.segments) segments.push(segment.element === null ? segment : { ...segment, element: elements[segment.elementIndex] });
  return { ...layout, nodes, segments };
}

/**
 * Coordinate semantic inventory, localized text, format capability reporting and geometry binding.
 * @responsibility coordinator
 * @param {Object} route - Route from the same revision as the validated layout.
 * @param {Object} layout - Positioned nodes and segments checked against the route.
 * @param {Object} traversal - Canonical traversal used for owner and annotation associations.
 * @param {string} language - Resolved display language.
 * @param {Object} options - Validated display flow and terrain style.
 * @returns {Object} Matched projections, localized description and the visible supplement required by this format.
 */
export function preparePublication(route, layout, traversal, language, options) {
  const inventory = publicationInventory(route, traversal);
  const description = describeInventory(inventory, language);
  const needsSupplement = [];
  for (const fact of inventory.facts) {
    if (!visibleFact(fact, options.flow === "rows", options.style === "soft-terrain")) needsSupplement.push(fact);
  }
  return { route: inventory.route, layout: visualLayout(layout, inventory.route.elements), description,
    publication: { facts: inventory.facts, needsSupplement, supplement: description.text } };
}
