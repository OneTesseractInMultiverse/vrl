// Research only. These pure computations consume declared records, never route instructions.

/**
 * Establish exact identity before joining authored references.
 * @responsibility computation
 * @param {Object[]} records - Named records sharing one identity namespace.
 * @returns {Map} Unique exact IDs mapped to the original read-only records.
 * @throws {RangeError} An ID is missing, blank or repeated.
 */
export function indexRecords(records) {
  const result = new Map();
  for (const record of records) {
    if (typeof record.id !== "string" || !record.id.trim() || result.has(record.id)) throw new RangeError("Invalid or duplicate ID");
    result.set(record.id, record);
  }
  return result;
}

/**
 * Resolve the ordered references candidate in authored order, independent of inventory ordering.
 * @responsibility computation
 * @param {Object} obstacle - Physical feature containing an ordered array of movement IDs.
 * @param {Object[]} movements - Complete movement inventory for this candidate.
 * @returns {Object[]} Referenced movements with their source identities.
 * @throws {RangeError} An identity is ambiguous or an option is missing.
 */
export function orderedOptions(obstacle, movements) {
  const byId = indexRecords(movements);
  const result = [];
  for (const id of obstacle.options) {
    if (!byId.has(id)) throw new RangeError("Dangling option");
    result.push(byId.get(id));
  }
  return result;
}

/**
 * Project the bounded branch candidate, whose adjacent edges carry their own feature ID.
 * @responsibility computation
 * @param {Object} obstacle - Feature shared by the outgoing movements.
 * @param {Object[]} edges - Edges in author order, potentially including other obstacles.
 * @returns {Object[]} Edges owned by this obstacle, before selection or summing.
 */
export function branchOptions(obstacle, edges) {
  const result = [];
  for (const edge of edges) if (edge.owner === obstacle.id) result.push(edge);
  return result;
}

/**
 * Resolve one physical descent without guessing a choice or summing mutually exclusive heights.
 * @responsibility computation
 * @param {Object} obstacle - Stable feature ID, named departure and landing point.
 * @param {Object[]} options - Ordered alternative edges with a known nonnegative drop in meters or null.
 * @param {string[]} selected - Zero or one author-selected movement IDs.
 * @returns {Object} Named options and either one chosen movement with its drop or explicit uncertainty.
 * @throws {RangeError} The group is malformed, unavailable or ambiguous.
 */
export function descentChoice(obstacle, options, selected) {
  indexRecords([obstacle]);
  indexRecords([{ id: obstacle.from }, { id: obstacle.to }]);
  const records = indexRecords(options);
  if (records.size < 2 || selected.length > 1) throw new RangeError("Ambiguous choice");
  const labels = [];
  for (const option of options) {
    if (option.from !== obstacle.from || option.to !== obstacle.to) throw new RangeError("Different endpoints");
    if (option.drop !== null && (!Number.isFinite(option.drop) || option.drop < 0)) throw new RangeError("Invalid drop");
    labels.push(option.id + " " + option.kind + (option.unavailable ? " (unavailable)" : ""));
  }
  const choice = records.get(selected[0]);
  if (selected.length && (!choice || choice.unavailable)) throw new RangeError("Invalid selection");
  return { obstacle: obstacle.id, alternatives: labels, movement: choice?.id ?? null, drop: choice?.drop ?? null };
}

/**
 * Resolve an ordered path through an explicitly selected forward bypass or the original spine.
 * @responsibility computation
 * @param {Object[]} spine - Connected, ordered movements with named endpoints and distinct IDs.
 * @param {Object} bypass - Optional single replacement movement naming its departure and rejoin point.
 * @param {string|null} selection - Main by default, the bypass ID when taken, or null when unresolved.
 * @returns {Object} Description of the branch endpoints and chosen movements, or a pending choice.
 * @throws {RangeError} The spine is disconnected, an ID repeats or an endpoint is unreachable.
 */
export function rejoiningPath(spine, bypass, selection = "main") {
  indexRecords([...spine, bypass]);
  if (bypass.id === "main") throw new RangeError("Reserved choice");
  const points = [{ id: spine[0]?.from }];
  for (const segment of spine) {
    if (segment.from !== points.at(-1).id) throw new RangeError("Disconnected path");
    points.push({ id: segment.to });
  }
  const names = [...indexRecords(points).keys()];
  const start = names.indexOf(bypass.from), end = names.indexOf(bypass.to);
  if (start < 0 || end < 0 || start >= end) throw new RangeError("Invalid rejoin");
  const link = "Bypass " + bypass.id + " from " + bypass.from + ", rejoin " + bypass.to;
  if (selection === null) return { link, movements: null };
  if (selection === "main") return { link, movements: [...spine] };
  if (selection !== bypass.id) throw new RangeError("Unknown path");
  return { link, movements: [...spine.slice(0, start), bypass, ...spine.slice(end)] };
}

/**
 * Total only selected movements, retaining a null quantity if an observation is missing.
 * @responsibility computation
 * @param {Object} path - Result of rejoiningPath with distance and signed elevation change in meters.
 * @returns {Object} Selected IDs, independent nullable totals and owner-specific warning strings.
 * @throws {RangeError} A measured distance is negative or a total is nonfinite.
 */
export function pathTotals(path) {
  if (!path.movements) return { ids: null, distance: null, delta: null, warnings: ["Unresolved path"] };
  const totals = { ids: [], distance: 0, delta: 0, warnings: [] };
  for (const step of path.movements) {
    totals.ids.push(step.id);
    if (step.distance < 0) throw new RangeError("Negative path length");
    for (const field of ["distance", "delta"]) {
      if (step[field] == null) {
        totals[field] = null;
        totals.warnings.push(step.id + " missing " + field);
      } else {
        if (!Number.isFinite(step[field])) throw new RangeError("Invalid observation");
        if (totals[field] !== null) {
          totals[field] += step[field];
          if (!Number.isFinite(totals[field])) throw new RangeError("Nonfinite sum");
        }
      }
    }
  }
  return totals;
}

/**
 * Associate one evidenced escape with a route junction, keeping unresolved reports literal.
 * @responsibility computation
 * @param {Object} report - Source reference, status, explicit origin and optional asserted terminal destination.
 * @param {Object[]} points - Independently identified junctions and external destinations, excluding display markers.
 * @returns {Object} Documentary escape with origin phase and independent notice reference, never inferred availability.
 * @throws {RangeError} A record lacks evidence, uses an ambiguous or wrong-kind endpoint or asserts a cycle.
 */
export function escapeRecord(report, points) {
  const byId = indexRecords(points);
  const start = byId.get(report.from);
  if (start?.kind !== "junction") throw new RangeError("Unknown junction");
  if (!report.source?.trim()) throw new RangeError("Missing source");
  if (report.status === "reported") {
    if (report.to != null || !report.text?.trim()) throw new RangeError("Expected a literal report");
    return { ...report, phase: start.phase, to:null, notice:null };
  }
  if (report.status !== "documented") throw new RangeError("Unknown evidence state");
  const target = byId.get(report.to);
  if (target?.kind !== "terminal") throw new RangeError("Expected a terminal destination");
  return { ...report, phase: start.phase, notice:target.notice ?? null };
}

/**
 * Project escape records in authored order, separating a cited destination from an unresolved account.
 * @responsibility computation
 * @param {Object[]} records - Valid documentary escapes with exact endpoint and source IDs.
 * @param {string} language - English or Spanish presentation.
 * @returns {string[]} Lines retaining a status, source, and distinct destination notice when supplied.
 */
export function escapeText(records, language) {
  const words = language === "es"
    ? { terminal:"Escape a", account:"Informe sin verificar", notice:"Aviso" }
    : { terminal:"Escape to", account:"Unverified report", notice:"Notice" };
  const lines = [];
  for (const record of records) {
    const destination = record.to === null ? words.account + ": " + record.text : words.terminal + " " + record.to;
    const notice = record.notice === null ? "" : " · " + words.notice + " " + record.notice;
    lines.push(record.from + " · " + destination + " [" + record.source + "]" + notice);
  }
  return lines;
}

/**
 * Normalize a research metric without borrowing length, height or depth from another axis.
 * @responsibility computation
 * @param {Object|null} observation - An explicit unknown or a value and unit supplied by the author.
 * @param {boolean} signed - Whether negative and zero values are meaningful for this axis.
 * @returns {number|null} Finite meter value or null when explicitly unknown.
 * @throws {RangeError} The observation lacks units or violates the axis constraints.
 */
function metric(observation, signed = false) {
  if (observation === null) return null;
  if (observation?.unit !== "m" || !Number.isFinite(observation.value) || (!signed && observation.value <= 0)) {
    throw new RangeError("Invalid metric");
  }
  return observation.value;
}

/**
 * Preserve the source label, independently declared slide length, height and named arrival.
 * @responsibility computation
 * @param {Object} input - Synthetic slide with a distinct ID, endpoints and two explicit observations.
 * @param {Object[]} features - Independently declared locations including the arrival pool.
 * @returns {Object} A single candidate movement usable in a descent choice, without a depth or suitability inference.
 * @throws {RangeError} A metric or endpoint is invalid or the target is not a pool.
 */
export function slideMovement(input, features) {
  const points = indexRecords(features);
  if (!points.has(input.from) || input.from === input.to || points.get(input.to)?.kind !== "pool") {
    throw new RangeError("Invalid slide endpoints");
  }
  const length = metric(input.length);
  const drop = metric(input.height);
  if (length !== null && drop !== null && drop > length) throw new RangeError("Drop exceeds path");
  return { id: input.id, kind: "slide", label: input.label, from: input.from, to: input.to, length, drop };
}

/**
 * Normalize independent traverses along named points without reinterpreting existing attribute lengths.
 * @responsibility computation
 * @param {Object[]} records - Distinct authored traverses, each with path length and signed elevation change.
 * @param {Object[]} points - Explicitly identified endpoints, including stations where applicable.
 * @returns {Object[]} Ordered movement records retaining unknowns, declared direction and exposure.
 * @throws {RangeError} An ID, endpoint, ordered pair or measurement violates the bounded candidate.
 */
export function traverseMovements(records, points) {
  indexRecords(records);
  const targets = indexRecords(points);
  const used = new Set();
  const result = [];
  for (const record of records) {
    const { id, from, to } = record;
    if (!targets.has(from) || !targets.has(to) || from === to) throw new RangeError("Invalid traverse endpoints");
    const pair = JSON.stringify([from, to]);
    if (used.has(pair)) throw new RangeError("Duplicate movement");
    used.add(pair);
    const distance = metric(record.length);
    const delta = metric(record.change, true);
    if (distance !== null && delta !== null && Math.abs(delta) > distance) throw new RangeError("Change exceeds path");
    result.push({ id, kind:"traverse", from, to, distance, delta, direction:record.direction ?? null, exposure:record.exposure ?? null });
  }
  return result;
}

/**
 * Attach authored hand-line notes or evidence to access edges and their actual arrival stations.
 * @responsibility computation
 * @param {Object[]} annotations - Source records distinguishing prose, reports and dated observations.
 * @param {Object[]} movements - Independent access movements identified by the traverse candidate.
 * @param {Object[]} points - Explicit trail and station identifiers.
 * @returns {Object[]} Authored access facts with unknown observation date where none was reported.
 * @throws {RangeError} An association is repeated, incomplete, misplaced or incorrectly dated.
 */
export function handLineFacts(annotations, movements, points) {
  const locations = indexRecords(points);
  const paths = indexRecords(movements);
  const seen = new Set();
  const facts = [];
  for (const annotation of annotations) {
    const { edge, station, kind, text, source, observedOn } = annotation;
    if (locations.get(station)?.kind !== "station" || paths.get(edge)?.to !== station) {
      throw new RangeError("Invalid attachment");
    }
    if (!["note", "reported", "observed"].includes(kind) || !text?.trim() || !source?.trim()) {
      throw new RangeError("Incomplete access record");
    }
    if (kind === "observed") {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(observedOn) || !Number.isFinite(Date.parse(observedOn))
        || new Date(observedOn).toISOString().slice(0, 10) !== observedOn) throw new RangeError("Invalid observation date");
    } else if (observedOn != null) throw new RangeError("Unexpected observation date");
    const key = JSON.stringify([edge, station, kind, source, observedOn, text]);
    if (seen.has(key)) throw new RangeError("Repeated report");
    seen.add(key);
    facts.push({ edge, station, kind, text, source, observedOn: observedOn ?? null });
  }
  return facts;
}

/**
 * Validate research station records separately from presentation coordinates and hardware reports.
 * @responsibility computation
 * @param {Object[]} stations - Identified stations with independent support, position, viewpoint and literal wording.
 * @param {Object[]} owners - Named movements, each bound to a physical obstacle ID.
 * @returns {Object[]} Fresh documentary records retaining unknown presentation-independent facts.
 * @throws {RangeError} A station, owner or declared attribute is ambiguous or out of scope.
 */
export function stationRecords(stations, owners) {
  indexRecords(stations);
  const movements = indexRecords(owners);
  const records = [];
  for (const station of stations) {
    const { id, obstacle, support, position, viewpoint, literal } = station;
    if (!literal?.trim() || !obstacle?.trim() || !station.movements?.length) throw new RangeError("Incomplete station");
    if (!["natural","tree","fixed",null].includes(support) || !["left","right","floor","center",null].includes(position)
      || !["downstream","upstream",null].includes(viewpoint)) throw new RangeError("Unknown station category");
    const ids = new Set();
    for (const owner of station.movements) {
      if (ids.has(owner) || movements.get(owner)?.owner !== obstacle) throw new RangeError("Invalid station owner");
      ids.add(owner);
    }
    records.push({ id, obstacle, movements:[...ids], support, position, viewpoint, literal });
  }
  return records;
}

const stationLabels = {
  en: { natural:"natural", tree:"tree", fixed:"fixed", left:"left", right:"right", floor:"floor", center:"center",
    upstream:"looking upstream", downstream:"looking downstream", unknown:"unknown" },
  es: { natural:"natural", tree:"árbol", fixed:"fijo", left:"izquierda", right:"derecha", floor:"suelo", center:"centro",
    upstream:"mirando aguas arriba", downstream:"mirando aguas abajo", unknown:"desconocido" }
};

/**
 * Translate only declared categories, leaving source wording, IDs and viewpoint untouched.
 * @responsibility computation
 * @param {Object} station - A validated documentary station.
 * @param {string} language - English or Spanish label selection.
 * @returns {string} Station ID, support, position, viewpoint and original source label.
 */
export function stationLabel(station, language) {
  const labels = stationLabels[language];
  return [station.id, labels[station.support] ?? labels.unknown, labels[station.position] ?? labels.unknown,
    labels[station.viewpoint] ?? labels.unknown, station.literal].join(" · ");
}
