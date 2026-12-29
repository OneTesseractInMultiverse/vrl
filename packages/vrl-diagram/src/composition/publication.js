import { compileRoute, prepareEvidenceEdition, reviewRoutePublication } from "@subvertic/vrl-core";
import { describeRoute, renderRowPrintBlocks, renderTopoSvg } from "@subvertic/vrl-render-svg";
import { createPublicationWithPorts } from "../application/create-publication.js";
import { publicationDocument } from "../adapters/publication-markup.js";

const PORTS = Object.freeze({
  compile:compileRoute, review:reviewRoutePublication, prepare:prepareEvidenceEdition,
  describe:describeRoute, render:renderTopoSvg, printRows:renderRowPrintBlocks, document:publicationDocument
});

/**
 * Produce review-bound text and HTML with the built-in compiler and renderer.
 * @responsibility coordinator
 * @param {string} source - Document being exported.
 * @param {object} review - Revision, audience, purpose and previously approved exact source.
 * @param {object} options - Optional diagram settings, evidence and private preview flag.
 * @returns {object} Publication decision and permitted outputs only.
 */
export function createRoutePublication(source, review, options = {}) {
  return createPublicationWithPorts(source, review, options, PORTS);
}
