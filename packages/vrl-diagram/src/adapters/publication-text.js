const MESSAGES = {
  VRL_ROPE_LENGTH_UNKNOWN: ["Rope length unknown", "Longitud de cuerda desconocida"],
  VRL_GEOMETRY_HEIGHT_UNKNOWN: ["Height unknown", "Altura desconocida"],
  VRL_GEOMETRY_HEIGHT_REQUIRED: ["Height missing", "Falta la altura"],
  VRL_GEOMETRY_ELEVATIONS_ESTIMATED: ["Estimated elevations", "Cotas estimadas"],
  VRL_ROPE_SHORTER_THAN_HEIGHT: ["Declared rope shorter than height", "Cuerda declarada más corta que la altura"],
  VRL_STAGE_TOTAL_MISMATCH: ["Stages do not add up to height", "La suma de los tramos no coincide con la altura"],
  VRL_TOTAL_DISTANCE_BELOW_WALK_SUM: ["Walks exceed total distance", "Las caminatas superan la distancia total"]
};

/**
 * Locate compiler warnings by declaration line and include review-only blockers in private proofs.
 * @responsibility computation
 * @param {object} decision - Ordered warnings and unresolved publication issues.
 * @param {object[]} elements - Normalized declarations retaining compiler locations.
 * @param {string} language - Resolved diagram language.
 * @param {object} evidence - Approved supplement with review horizon or empty text.
 * @returns {string[]} Localized stamp and warning lines for every output channel.
 */
export function publicationNotices(decision, elements, language, evidence) {
  const es = language === "es";
  const state = decision.accepted ? (es ? "Revisión de ruta" : "Route review") :
    (es ? "VISTA PREVIA SIN RESOLVER" : "UNRESOLVED PREVIEW");
  const lines = [state + " · " + decision.revision + " · " + decision.audience + " · " + decision.purpose,
    es ? "Consulte el texto adjunto." : "Read with the accompanying text."];
  if (evidence.evidenceRevision !== undefined) {
    const states = {unchecked:"sin revisar", future:"revisión futura", stale:"revisión vencida", "within-review-period":"dentro del plazo de revisión"};
    const status = es ? states[evidence.reviewStatus] : evidence.reviewStatus;
    lines.push((es ? "Evidencia " : "Evidence ") + evidence.evidenceRevision + " · " + status + " · " + evidence.exportedAt);
    if (evidence.refreshFailed) lines.push(es ? "Falló la actualización" : "Refresh failed");
  }
  const owners = new Map();
  for (const element of elements) owners.set(element.sourceLocation.line, element.id);
  for (const diagnostic of decision.diagnostics) {
    const line = diagnostic.location.line;
    const owner = owners.get(line) ?? (es ? "ruta" : "route");
    const message = MESSAGES[diagnostic.code][es ? 1 : 0];
    lines.push(owner + (es ? " · línea " : " · line ") + line + " · " + message + " [" + diagnostic.code + "]");
  }
  for (const issue of decision.issues) {
    if (issue.code.startsWith("VRL_PUBLICATION_")) lines.push((issue.owner ?? "VRL") + " · " + issue.code);
  }
  return lines;
}
