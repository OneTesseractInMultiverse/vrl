import { FIELD_NAMES, applicableFieldSpecification, fieldSpecification } from "./field-specifications.js";

/**
 * Recognize a single insertion, deletion, substitution or adjacent swap in a bounded key.
 * @responsibility computation
 * @param {string} key - Unrecognized extension spelling in lowercase.
 * @param {string} name - One registered field spelling.
 * @returns {boolean} True for an exact case-folded match or a single edit.
 */
function nearField(key, name) {
  if (Math.abs(key.length - name.length) > 1) return false;
  let i = 0;
  while (i < key.length && key[i] === name[i]) i++;
  if (key.length < name.length) return key.slice(i) === name.slice(i + 1);
  if (key.length > name.length) return key.slice(i + 1) === name.slice(i);
  return key.slice(i + 1) === name.slice(i + 1) ||
    (key[i] === name[i + 1] && key[i + 1] === name[i] && key.slice(i + 2) === name.slice(i + 2));
}

/**
 * Find an unsupported owner or a unique likely spelling without interpreting intentional extensions.
 * @responsibility computation
 * @param {string} key - Original attribute key, already parsed.
 * @param {string} scope - Metadata or element kind.
 * @returns {object|null} Editorial advice or null for accepted and ambiguous keys.
 */
function keyAdvice(key, scope) {
  if (key.startsWith("x_") || (scope === "hazard" && key === "type")) return null;
  if (applicableFieldSpecification(key, scope)) return null;
  if (fieldSpecification(key)) return {code:"VRL_PUBLICATION_FIELD_OWNER", field:key, suggestion:"Check the field owner or use an x_ extension."};
  const lower = key.toLowerCase();
  let field = null;
  for (const name of FIELD_NAMES) {
    if (!applicableFieldSpecification(name, scope) || !nearField(lower, name)) continue;
    if (field !== null) return null;
    field = name;
  }
  return field === null ? null : {code:"VRL_PUBLICATION_FIELD_TYPO", field, suggestion:"Check spelling against " + field + " or use an x_ extension."};
}

/**
 * Project advice onto exact key spans, never parsing note text as an attribute.
 * @responsibility computation
 * @param {object} declaration - Source declaration including its original attribute spans.
 * @param {string} scope - Kind used by field policy.
 * @param {string|null} owner - Normalized element identifier or null for metadata.
 * @returns {object[]} Findings in original key order.
 */
function reviewKeys(declaration, scope, owner) {
  const issues = [];
  const { redirection, redirections } = declaration.attributeSpans;
  if (redirection && redirections) {
    const single = redirection.keySpan;
    const plural = redirections.keySpan;
    const [relatedSpan, span] = single.start.column < plural.start.column ? [single, plural] : [plural, single];
    issues.push({code:"VRL_PUBLICATION_REDIRECTION_ALIASES", owner, span, relatedSpan,
      suggestion:"Confirm the intended order and keep only one redirection list."});
  }
  for (const [key, spans] of Object.entries(declaration.attributeSpans)) {
    const advice = keyAdvice(key, scope);
    if (advice) issues.push({...advice, key, owner, span:spans.keySpan});
  }
  return issues;
}

/**
 * Visit each declaration once, preserving the distinct origins of multiple metadata lines.
 * @responsibility coordinator
 * @param {object} result - Successful compiler output with a parser source map.
 * @returns {object[]} Publication findings without edits to normalized or raw records.
 */
export function publicationFields(result) {
  const map = result.ast.sourceMap;
  const issues = [];
  for (const line of map.metadata) {
    for (const issue of reviewKeys(line, "metadata", null)) issues.push(issue);
  }
  for (const [i, element] of result.model.elements.entries()) {
    for (const issue of reviewKeys(map.elements[i], element.type, element.id)) issues.push(issue);
  }
  return issues;
}
