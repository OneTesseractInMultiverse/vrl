import {compileRoute, reviewRoutePublication, type PublicationReview} from "@subvertic/vrl-core";
const source = "route A\nwalk";
const review: PublicationReview = { approvedSource: source, audience: "private", purpose: "fragment", revision: "example" };
const accepted: boolean = reviewRoutePublication(compileRoute(source), review).accepted;
// @ts-expect-error An unclassified publication target is invalid.
reviewRoutePublication(compileRoute(source), {...review, purpose: "anywhere"});
import { createRoutePublication } from "@subvertic/vrl-diagram";
const exported = createRoutePublication(source, review, {diagram:{language:"es"}, preview:true});
const accessible: string | undefined = exported.artifact?.text;
// @ts-expect-error A withheld document cannot be assumed available.
const unchecked: string = exported.artifact.html;
