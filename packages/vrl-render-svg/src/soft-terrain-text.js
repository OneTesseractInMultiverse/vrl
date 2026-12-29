const EN = Object.freeze({
  depth: "pool depth", poolType: "pool type",
  rope: "declared rope", countUnknown: "anchor count unknown", depthOmitted: "pool depth: not recorded", heightUnknown: "height unknown",
  schematic: "Terrain and technical curves are schematic; pool outlines do not measure depth or require swimming.",
  legend: Object.freeze(["Contour and technical curves: schematic; arrows: traversal direction.", "Pool outline: symbolic size; waves: water cue, not flow or depth."])
});
const ES = Object.freeze({
  depth: "profundidad de poza", poolType: "tipo de poza",
  rope: "cuerda declarada", countUnknown: "numero de anclajes desconocido", depthOmitted: "profundidad de poza: sin registrar", heightUnknown: "altura desconocida",
  schematic: "El terreno y las curvas tecnicas son esquematicos; las pozas no indican profundidad ni obligan a nadar.",
  legend: Object.freeze(["Contorno y curvas: esquema; flechas: sentido de progresion.", "Poza: tamano simbolico; ondas: agua, no caudal ni profundidad."])
});

/**
 * Return immutable Spanish or English soft-style explanations and explicit unknown-value wording.
 * @responsibility computation
 * @param {string} language - Requested diagram language; supported dictionaries resolve through the localization policy.
 * @returns {unknown} The selected result, including the documented absent-value fallback.
 */
export function softTerrainText(language) { return language === "es" ? ES : EN; }
