import { compileRoute } from "@subvertic/vrl-core";
import { renderRouteText, renderTopoSvg } from "@subvertic/vrl-render-svg";

const labels = {
  en: {
    title:"Fictional case", previous:"Document A", current:"Document B",
    warnings:"Warnings", rope:"Unknown rope length", height:"Unknown height",
    note:"Walk estimate 5m. Alternate path reported, no selection. Access unknown"
  },
  es: {
    title:"Caso ficticio", previous:"Documento A", current:"Documento B",
    warnings:"Avisos", rope:"Longitud de cuerda desconocida", height:"Altura desconocida",
    note:"Marcha estimada de 5m. Se menciona otra ruta sin elegirla. Acceso desconocido"
  }
};

/**
 * Construct the same fictional case in two languages, with at most one controlled change.
 * @responsibility computation
 * @param {string} language - Matched English or Spanish task set.
 * @param {string} variant - Current record, earlier reference or a deliberate error.
 * @returns {string} Complete synthetic VRL input with no participant data.
 * @throws {RangeError} Unregistered treatment or language.
 */
export function trialSource(language, variant = "current") {
  if (!Object.hasOwn(labels,language)) throw new RangeError("Unknown language");
  if (!["current","previous","reordered","reversed","omitted","revised"].includes(variant)) throw new RangeError("Unknown variant");
  const copy = labels[language];
  const landing = variant === "previous" ? "P1" : "P2";
  const side = variant === "reversed" ? "right" : "left";
  const count = variant === "revised" ? 3 : 2;
  const items = [
    'route "' + copy.title + '"',
    "rappel R1 height=10m rope=20m station=" + side + " anchor=bolts anchor_count=" + count + " landing=pool landing_pool_ref=" + landing,
    "pool P1 depth=unknown",
    "pool P2 depth=unknown",
    "hazard H1 type=slippery",
    "swim S1 pool_ref=P2",
    "rappel R2 height=unknown rope=unknown",
    'note "' + copy.note + '"'
  ];
  if (variant === "reordered") [items[2],items[3]] = [items[3],items[2]];
  if (variant === "omitted") items.splice(4,1);
  return items.join("\n");
}

/**
 * Compile the fixed internal task case with its intended presentation width.
 * @responsibility coordinator
 * @param {string} language - Matching task language.
 * @param {string} variant - Version or controlled fault selector.
 * @returns {Object} Successful result for export, including the unfiltered diagnostics.
 * @throws {Error} Any unexpected compilation error prevents trial output.
 */
export function trialResult(language,variant) {
  const result = compileRoute(trialSource(language,variant), {layout:{width:736}});
  if (!result.ok) throw new Error("Trial compilation failed");
  return result;
}

/**
 * Label warning ownership outside the image, selectively omitting one warning for the fault arm.
 * @responsibility computation
 * @param {Object[]} diagnostics - Original diagnostics of the trial compilation.
 * @param {Object} copy - Matched localized wording for this fixed fixture.
 * @param {boolean} omit - Remove the rope warning only in the controlled arm.
 * @returns {string} HTML list using only fixed, known diagnostic codes and labels.
 * @throws {RangeError} Unexpected diagnostics require a new trial key.
 */
function warningList(diagnostics,copy,omit) {
  let items = "";
  for (const {code} of diagnostics) {
    if (!["VRL_ROPE_LENGTH_UNKNOWN","VRL_GEOMETRY_HEIGHT_UNKNOWN"].includes(code)) throw new RangeError("Unexpected diagnostic");
    const rope = code === "VRL_ROPE_LENGTH_UNKNOWN";
    if (rope && omit) continue;
    items += "<li>R2 " + (rope ? copy.rope : copy.height) + " (" + code + ")</li>";
  }
  return "<h3>" + copy.warnings + "</h3><ul>" + items + "</ul>";
}

/**
 * Present two occurrences with identical route titles under independent document headings.
 * @responsibility coordinator
 * @param {string} language - Trial language key.
 * @param {string} format - Application image, ordered text or paired presentation.
 * @param {string} fault - One validated control or fault condition.
 * @returns {string} Offline HTML using generated markup for both document versions.
 */
function trialPage(language,format,fault) {
  const copy = labels[language];
  let body = "";
  for (const version of ["previous","current"]) {
    const current = version === "current";
    const options = {language,idPrefix:version};
    const result = trialResult(language,current && fault === "reordered" ? "reordered" : version);
    body += "<article><h1>" + copy[version] + "</h1>";
    if (format !== "text") body += renderTopoSvg(result.model,result.layout,options);
    if (format !== "image") {
      const text = current && fault === "stale" ? trialResult(language,"previous") : result;
      body += renderRouteText(text.model,options);
    }
    body += warningList(result.diagnostics,copy,current && fault === "missing") + "</article>";
  }
  return '<!doctype html><html lang="' + language + '"><meta charset="utf-8"><title>' + copy.title + "</title><main>" + body + "</main></html>";
}

/**
 * Generate the reader stimulus in memory. A detached SVG has no host warning channel.
 * @responsibility coordinator
 * @param {string} language - English or Spanish.
 * @param {string} format - image, text, paired or detached.
 * @param {string} fault - clean, reordered, missing or stale, as applicable.
 * @returns {string} HTML document or standalone SVG.
 * @throws {RangeError} Unknown or unobservable combination.
 */
export function readerStimulus(language,format,fault = "clean") {
  if (!Object.hasOwn(labels,language)) throw new RangeError("Unknown language");
  if (!["image","text","paired","detached"].includes(format) ||
    !["clean","reordered","missing","stale"].includes(fault) ||
    (fault === "stale" && format !== "paired") || (fault === "missing" && format === "detached")) {
    throw new RangeError("Unsupported treatment");
  }
  if (format !== "detached") return trialPage(language,format,fault);
  const result = trialResult(language,fault === "clean" ? "current" : fault);
  return renderTopoSvg(result.model,result.layout,{language,idPrefix:"current"});
}
