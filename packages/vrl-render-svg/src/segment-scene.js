import { curvedTechnicalPath, curvedTechnicalPoint, validateSoftSegment } from "./soft-terrain-geometry.js";
import { scenePath } from "./scene-path.js";
import { diagramText } from "./locale.js";
import {
  dropLadderGeometry, routeSegmentPath, technicalLinePoint, technicalBottomY, technicalLabelDirection,
  rappelStagesForElement, redirectionsForElement, redirectionRatio, redirectionLabel, formatMeters,
  segmentLabel, segmentLabelPosition, stationTickLine, needsSegmentArrow
} from "./presentation.js";

/**
 * Prepare a new scene entry per positioned segment, preserving traversal order and ownership.
 * @responsibility coordinator
 * @param {Object} layout - Compiler layout with canonical segments and endpoints in SVG drawing units.
 * @param {string} language - Language for redirection labels and accessibility text.
 * @param {string} style - Classic by default. Soft terrain also checks the direction of technical movement.
 * @returns {Array} Connection paths and technical records, empty for a layout with no segments.
 * @throws {TypeError} Canonical segments are missing or a technical path coordinate is nonnumeric.
 * @throws {RangeError} A technical path coordinate is nonfinite or soft terrain contradicts traversal.
 */
export function prepareRouteSegments(layout, language, style = "classic") {
  if (!Array.isArray(layout.segments)) {
    throw new TypeError("Route rendering requires layout.segments; recompute the layout with computeVerticalLayout.");
  }
  return layout.segments.map(/**
   * Use the same language and style for every segment. A failed segment aborts the entire scene.
   * @responsibility coordinator
   * @param {Object} segment - One positioned traversal step, with a null owner for a connection.
   * @returns {Object} Connection or technical scene entry for this step.
   */ (segment) => prepareRouteSegment(segment, language, style));
}

/**
 * Keep connections separate from measured events. Classic jumps always take a direct path.
 * Validate soft terrain direction before preparing technical paths, regardless of the declared shape.
 * @responsibility coordinator
 * @param {Object} segment - Positioned traversal step with endpoints in drawing units and optional technical owner.
 * @param {string} language - Diagram language for redirection labels.
 * @param {string} style - Classic for straight lines or soft-terrain for curves.
 * @returns {Object} A connection retaining both endpoints, or a technical scene with the owning element ID.
 * @throws {RangeError} Soft terrain lacks a consistent nonzero vertical delta or a path coordinate is nonfinite.
 * @throws {TypeError} A technical path coordinate is nonnumeric.
 */
function prepareRouteSegment(segment, language, style) {
  if (segment.element === null) return { kind: "connection", path: routeSegmentPath(segment.start, segment.end, segment.start.element), start: segment.start, end: segment.end };
  if (style === "soft-terrain") validateSoftSegment(segment);
  return prepareTechnicalSegment(segment.start, segment.end, segment.element, language, segment,
    style === "soft-terrain" ? "curve" : segment.element.type === "jump" ? "direct" : (segment.element.attributes.shape ?? "ladder") === "ladder" ? "ladder" : "direct");
}

/**
 * Prepare the technical path and place all stage and redirection marks with the same interpolator.
 * @responsibility coordinator
 * @param {Object} previous - Start of the lead in SVG drawing units.
 * @param {Object} node - End of the exit in SVG drawing units.
 * @param {Object} element - Validated technical owner with declared metric measurements.
 * @param {string} language - Diagram language for visible and accessible redirection labels.
 * @param {Object|null} layout - Positioned segment with a signed drawing delta, legacy scale or null for endpoint geometry.
 * @param {string} shape - Ladder, direct line or curve, chosen by the caller.
 * @returns {Object} Owner ID, geometry, paths and ordered marks. Only ladders include rung placements.
 * @throws {TypeError} A path coordinate is nonnumeric.
 * @throws {RangeError} A path coordinate is nonfinite.
 */
export function prepareTechnicalSegment(previous, node, element, language, layout, shape) {
  const geometry = dropLadderGeometry(previous, node, element, layout);
  const pointAt = shape === "curve" ? curvedTechnicalPoint : technicalLinePoint;
  return { kind: "technical", ownerId: element.id, shape, geometry, paths: technicalPaths(geometry, shape),
    rungs: shape === "ladder" ? rungPlacements(geometry) : [],
    stages: stagePlacements(geometry, element, pointAt), redirections: redirectionPlacements(geometry, element, language, pointAt) };
}

/**
 * Join the lead and exit to the endpoints of the technical movement. Only the slope may curve.
 * @responsibility computation
 * @param {Object} geometry - Positioned lead, drop, bottom and exit coordinates in SVG drawing units.
 * @param {string} shape - The curve style selects a cubic slope. Direct and ladder slopes are straight.
 * @returns {Object} Three path data strings ready for SVG attribute encoding.
 * @throws {TypeError} A path coordinate is nonnumeric.
 * @throws {RangeError} A path coordinate is nonfinite.
 */
function technicalPaths(geometry, shape) {
  return {
    lead: scenePath`M ${geometry.startX} ${geometry.startY} L ${geometry.dropX} ${geometry.startY}`,
    slope: shape === "curve" ? curvedTechnicalPath(geometry) : scenePath`M ${geometry.dropX} ${geometry.startY} L ${geometry.bottomX} ${geometry.bottomY}`,
    exit: scenePath`M ${geometry.bottomX} ${geometry.bottomY} L ${geometry.endX} ${geometry.endY}`
  };
}

/**
 * Choose one to five illustrative ladder rungs by vertical span, independent of the number of stages.
 * @responsibility computation
 * @param {Object} geometry - Straight technical slope in drawing units, using the exit Y if bottom Y is absent.
 * @returns {Array} Interior strokes in traversal order. A zero-length slope collapses its stroke to a point.
 */
export function rungPlacements(geometry) {
  const bottomY = technicalBottomY(geometry);
  const dropHeight = Math.abs(bottomY - geometry.startY);
  const count = dropHeight < 18 ? 1 : Math.max(2, Math.min(5, Math.floor(dropHeight / 22)));
  const slopeX = (geometry.bottomX ?? geometry.dropX) - geometry.dropX;
  const slopeY = bottomY - geometry.startY;
  const length = Math.hypot(slopeX, slopeY) || 1;
  const normalX = -slopeY / length;
  const normalY = slopeX / length;
  return Array.from({ length: count }, /**
   * Offset both endpoints from the interior sample along the normal to the technical slope.
   * @responsibility computation
   * @param {undefined} _ - Unused value supplied by the array constructor.
   * @param {number} index - Zero-based rung index from the start of the slope.
   * @returns {Object} Stroke endpoints rounded to whole drawing units.
   */ (_, index) => {
    const progress = (index + 1) / (count + 1);
    const x = geometry.dropX + slopeX * progress;
    const y = geometry.startY + slopeY * progress;
    return { x1: Math.round(x + normalX * 7), y1: Math.round(y + normalY * 7),
      x2: Math.round(x - normalX * 7), y2: Math.round(y - normalY * 7) };
  });
}

/**
 * Lay out stage labels by their share of the declared total, drawing boundaries only between stages.
 * @responsibility computation
 * @param {Object} geometry - Positioned technical movement in SVG drawing units.
 * @param {Object} element - Validated owner with optional positive stage lengths in meters.
 * @param {Function} pointAt - Geometry and progress fraction to drawing coordinates, straight by default.
 * @returns {Array} Ordered placements with an interior boundary or null at the final stage. Empty without stages.
 */
export function stagePlacements(geometry, element, pointAt = technicalLinePoint) {
  const stages = rappelStagesForElement(element);
  const total = stages.reduce(/**
   * Accumulate the denominator for stage positions from the declarations alone.
   * @responsibility computation
   * @param {number} sum - Total of preceding stage lengths in meters, initially zero.
   * @param {Object} stage - Next validated measurement in route order.
   * @returns {number} Running total in meters including this stage.
   */ (sum, stage) => sum + stage.meters, 0);
  const direction = technicalLabelDirection(geometry);
  let cumulative = 0;
  return stages.map(/**
   * Sample the label midpoint before advancing the local distance cursor to the end of this stage.
   * @responsibility computation
   * @param {Object} stage - One positive metric length in the owner's stage list.
   * @param {number} index - Zero-based declaration index, used to suppress the final boundary.
   * @returns {Object} Label and next boundary in drawing units. Both boundary fields are null on the last stage.
   */ (stage, index) => {
    const point = pointAt(geometry, (cumulative + stage.meters / 2) / total);
    cumulative += stage.meters;
    const boundaryRatio = index === stages.length - 1 ? null : cumulative / total;
    return { x: point.x + direction * 16, y: point.y - 2, text: formatMeters(stage), fontSize: 9,
      anchor: direction === -1 ? "end" : "start", boundaryRatio,
      boundary: boundaryRatio === null ? null : stageBoundaryPlacement(geometry, boundaryRatio, pointAt) };
  });
}

/**
 * Center a horizontal stroke on an internal stage boundary.
 * @responsibility computation
 * @param {Object} geometry - Technical slope in SVG drawing units.
 * @param {number} ratio - Declared cumulative stage distance divided by total stage distance.
 * @param {Function} pointAt - Path sampler, defaulting to straight interpolation clamped away from the endpoints.
 * @returns {Object} Stroke endpoints eight drawing units to either side of the sampled point.
 */
export function stageBoundaryPlacement(geometry, ratio, pointAt = technicalLinePoint) {
  const point = pointAt(geometry, ratio);
  return { x1: point.x - 8, y1: point.y, x2: point.x + 8, y2: point.y };
}

/**
 * Lay out declared redirections opposite stage labels. The label text preserves the reported side.
 * @responsibility computation
 * @param {Object} geometry - Positioned technical movement in SVG drawing units.
 * @param {Object} element - Owner with an optional list of distance and side declarations.
 * @param {string} language - Diagram language for both visible text and the accessible description.
 * @param {Function} pointAt - Geometry and progress fraction to drawing coordinates, straight by default.
 * @returns {Array} One diamond and label per declaration in source order. Empty without redirections.
 * @throws {TypeError} A diamond path coordinate is nonnumeric.
 * @throws {RangeError} A diamond path coordinate is nonfinite.
 */
export function redirectionPlacements(geometry, element, language, pointAt = technicalLinePoint) {
  const direction = -technicalLabelDirection(geometry);
  return redirectionsForElement(element).map(/**
   * Project the declared height fraction onto the chosen path, keeping an unknown side in the label.
   * @responsibility computation
   * @param {Object} redirection - Metric distance and reported side from the owning technical event.
   * @returns {Object} Anchor location, diamond path, visible label placement and accessible description.
   */ (redirection) => {
    const point = pointAt(geometry, redirectionRatio(redirection, element));
    const text = redirectionLabel(redirection, language);
    return { point, x: point.x + direction * 12, y: point.y + 3, text, fontSize: 8,
      anchor: direction === -1 ? "end" : "start", label: `${diagramText(language).redirectionAnchor} ${text}`,
      path: scenePath`M ${point.x} ${point.y - 6} L ${point.x + 6} ${point.y} L ${point.x} ${point.y + 6} L ${point.x - 6} ${point.y} Z` };
  });
}

/**
 * Build symbolic classic water curves by pool type alone, without deriving depth or flow.
 * @responsibility computation
 * @param {Object} layout - Ordered nodes with positions in SVG drawing units.
 * @returns {string[]} Path data in route order, empty for a route without pools.
 * @throws {TypeError} A path coordinate is nonnumeric.
 * @throws {RangeError} A path coordinate is nonfinite.
 */
export function prepareWaterSegments(layout) {
  return layout.nodes.filter(/**
   * Select every pool for the classic symbol regardless of the pool's reported condition.
   * @responsibility computation
   * @param {Object} node - Positioned node with its normalized route element.
   * @returns {boolean} True only for a pool declaration.
   */ (node) => node.element.type === "pool").map(/**
    * Draw a fixed-size cubic water symbol around the pool position.
    * @responsibility computation
    * @param {Object} node - Selected pool center in SVG drawing units.
    * @returns {string} An open path ready for SVG attribute encoding.
    */ (node) =>
    scenePath`M ${node.x - 28} ${node.y + 4} C ${node.x - 10} ${node.y + 12}, ${node.x + 12} ${node.y + 12}, ${node.x + 34} ${node.y + 2}`);
}

/**
 * Attach traverse measurements to the preceding connection, skipping the first node and unlabeled spans.
 * @responsibility computation
 * @param {Object} layout - Positioned route nodes in drawing order with normalized attributes.
 * @returns {Array} Visible labels above their connection midpoints in drawing units, possibly empty.
 */
export function prepareSegmentLabels(layout) {
  return layout.nodes.slice(1).map(/**
   * Pair each destination's traverse declaration with the span ending there.
   * @responsibility computation
   * @param {Object} node - Destination with its normalized attributes and drawing coordinates.
   * @param {number} index - Destination index after removing the first node, hence the original predecessor index.
   * @returns {Object} Midpoint label position and measurement text, empty when the traverse is undeclared.
   */ (node, index) => ({
    ...segmentLabelPosition(layout.nodes[index], node), text: segmentLabel(layout.nodes[index], node)
  })).filter(/**
   * Suppress blank labels so an unreported traverse reserves no text space.
   * @responsibility computation
   * @param {Object} item - Candidate label with formatted traverse text.
   * @returns {boolean} True when there is visible measurement text to paint.
   */ (item) => item.text !== "");
}

/**
 * Interpret only explicit left and right station positions as lateral directions.
 * @responsibility computation
 * @param {string|undefined} station - Station declaration, omitted when unreported.
 * @returns {number} Left is -1 and right is +1. Center, floor, tree, natural, unknown and omission give zero.
 */
export function stationDirection(station) {
  return station === "left" ? -1 : station === "right" ? 1 : 0;
}

/**
 * Filter technical movements before requesting station strokes. Other nodes cannot contribute ticks.
 * @responsibility coordinator
 * @param {Object} layout - Route nodes in drawing units with normalized element attributes.
 * @returns {Array} Stroke pairs in route order, empty when no eligible station declares a side.
 */
export function prepareStationTicks(layout) {
  const ticks = [];
  for (const node of layout.nodes) {
    if (!needsSegmentArrow(node.element)) continue;
    const lines = stationTickPlacement(node);
    if (lines.length) ticks.push(lines);
  }
  return ticks;
}

/**
 * Use the caller-selected node without checking movement type. A support category cannot establish a side.
 * @responsibility computation
 * @param {Object} node - Station position in SVG drawing units and normalized station declaration.
 * @returns {Array} Two strokes toward the declared left or right, otherwise an empty list.
 */
export function stationTickPlacement(node) {
  const direction = stationDirection(node.element.attributes.station);
  if (!direction) return [];
  return [stationTickLine(node, direction, 8), stationTickLine(node, direction, 12)];
}
