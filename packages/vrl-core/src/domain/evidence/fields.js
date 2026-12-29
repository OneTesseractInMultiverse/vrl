/**
 * Accept bounded nonblank documentary strings without trimming stable identifiers or changing spelling.
 * @responsibility computation
 * @param {unknown} value - Value from the input document.
 * @param {string} field - Logical field name for a configuration error.
 * @returns {string} Original single-line text.
 * @throws {TypeError} Empty, multiline, oversized or non-text fields cannot enter an edition.
 */
export function text(value, field) {
  if (typeof value !== "string" || value.length > 4096 || !value.trim() || /[\u0000-\u001f\u007f\u2028\u2029]/u.test(value)) {
    throw new TypeError(`Invalid evidence field: ` + field);
  }
  return value;
}

/**
 * Accept an exact documented alternative from a closed vocabulary.
 * @responsibility computation
 * @param {string} value - Claimed discriminant.
 * @param {string[]} options - Supported names.
 * @param {string} field - Logical field name for failure reporting.
 * @returns {string} Validated value.
 * @throws {TypeError} The discriminant has no documented meaning.
 */
export function choice(value, options, field) {
  if (!options.includes(value)) throw new TypeError("Invalid evidence choice: " + field);
  return value;
}

/**
 * Parse an explicit instant with its own UTC offset. Check the calendar separately since Date.parse can normalize invalid days.
 * @responsibility computation
 * @param {string} value - ISO 8601 instant with seconds and optional milliseconds.
 * @param {string} field - Logical field name for failure reporting.
 * @returns {number} Epoch milliseconds independent of the host timezone.
 * @throws {TypeError} Missing zone, out-of-range time or impossible calendar date.
 */
export function instant(value, field) {
  const pattern = /^\d{4}-\d\d-\d\dT(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d{3})?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/;
  if (!pattern.test(text(value, field))) throw new TypeError("Expected timestamp with offset: " + field);
  const day = value.slice(0, 10);
  const time = Date.parse(value);
  if (!Number.isFinite(time) || new Date(day).toISOString().slice(0, 10) !== day) {
    throw new TypeError("Invalid calendar date: " + field);
  }
  return time;
}

/**
 * Limit companion collection sizes independently of parser limits.
 * @responsibility computation
 * @param {unknown} values - Proposed source or record collection.
 * @returns {Array} Original array for immediate read-only traversal.
 * @throws {RangeError} Collection is missing, not an array or too large.
 */
export function collection(values) {
  if (!Array.isArray(values) || values.length > 1024) throw new RangeError("Expected at most 1024 evidence items.");
  return values;
}

/**
 * Enforce uniqueness separately within the source and record namespaces.
 * @responsibility computation
 * @param {Set|Map} used - Earlier identifiers from this namespace.
 * @param {string} id - Supplied identifier.
 * @returns {string} Unmodified valid identifier.
 * @throws {RangeError} A duplicate cannot identify an unambiguous target.
 */
export function uniqueId(used, id) {
  if (used.has(id)) throw new RangeError("Duplicate evidence identifier: " + id);
  return text(id, "id");
}
