import { assessRouteEvidence, compileRoute } from "@subvertic/vrl-core";
import type { EvidenceAssessment, EvidenceSnapshot } from "@subvertic/vrl-core";
const snapshot: EvidenceSnapshot = { version: 1, routeRevision: "r1", evidenceRevision: "e1", sources: [], records: [] };
const result = compileRoute("route A");
const review: EvidenceAssessment = assessRouteEvidence(result, snapshot, { routeRevision: "r1", at: "2026-09-02T12:00:00Z", audience: "private", activity: "canyoning" });
// @ts-expect-error Consumers must make a new revision instead of mutating evidence.
review.records.push({});
// @ts-expect-error Evaluation requires an explicit timestamp.
assessRouteEvidence(result, snapshot, { routeRevision: "r1", activity: "canyoning", audience: "private" });

import { prepareEvidenceEdition } from "@subvertic/vrl-core";
const edition = prepareEvidenceEdition(result, snapshot, {
  routeRevision: "r1", at: "2026-12-28T06:00:00Z", activity: "canyoning",
  audience: "private", contact: "Office", publisher: "Example club", reviewedAt: null, reviewBy: "2026-12-29T00:00:00Z"
}, { visibility: "restricted", approvedSource: "route A", routeRevision: "r1", evidenceRevision: "e1" });
// @ts-expect-error A withheld edition must be handled before release.
edition.text;
const printable: string | undefined = edition?.text;
const missingDocument: string | undefined = edition?.operator?.missing[0];
