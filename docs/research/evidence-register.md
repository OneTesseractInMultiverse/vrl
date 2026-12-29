# Canyon sources and review decisions

Revision 1 · 29 December 2026 · [Issue 161](https://github.com/OneTesseractInMultiverse/vrl/issues/161)

This is a documentary register for evaluating the [evidence companion](../route-evidence.md). It describes the inputs to the 28 December 2026 review. It does not supply live orders, grant access or verify field conditions. The compiler never loads the register.

## Shared fields for this revision

Every entry below carries the following values unless superseded by a new, independently recorded check.

- **Last documentary check** was 28 December 2026. This is the review date, distinct from publication, effect and observation.
- **Responsible reviewer** is the VRL release maintainer. Before a location-specific publication, the publisher must also record the individual who verified the original language, competent authority, current applicability and permission to reuse any material. No local sign-off has been recorded here.
- **Reuse** is limited in this register to citations, original factual summaries and synthetic test cases. No redistribution rights are presumed for source documents, maps, route coordinates, photographs, templates or attachments. Keep restricted material out of the public repository.
- **Review trigger** is the earliest of the event in the table, a correction report, the next affected release or a proposed location-specific export. A mutable URL without a verified revision remains insufficient evidence for that export.
- **Effect** refers to the source's applicable period when established. A publication date alone supplies no effective date. “Unknown” requires verification. “N/A” indicates a documentary example without an asserted legal effect. Activity names retain their local scope.

## Primary register

| ID | Issuer and revision locator | Jurisdiction, activity and language | Authority type | Effect | Additional trigger |
| --- | --- | --- | --- | --- | --- |
| TECH-1 | [UIAA and Petzl Foundation, 2 September 2026](https://www.theuiaa.org/uiaa-and-petzl-foundation-release-new-canyoning-handbook/) | International · canyoning · EN | Technical guidance | N/A | Handbook revision or alternative movement proposal |
| TECH-2 | [FFME, classification extract](https://www.ffme.fr/wp-content/uploads/2020/04/Syst%C3%A8me-de-cotations-en-canyonisme.pdf) | France · canyonisme · FR | Grading reference | Unknown | Change to grading edition or baseline assumptions |
| TECH-3 | [FFME, October 2026 prevention bulletin, pp. 6 and 19](https://www.ffme.fr/wp-content/uploads/2026/10/261030_LETTRE-PREVENTION-SECURITE_OCT-2026.pdf#page=19) | France · canyonisme · FR | Prevention guidance | N/A | Water observation, slide or hazard representation changes |
| TECH-4 | [NZ Canyoning Association, bolting guidance v2, p. 15](https://nzcanyoningassociation.org/wp-content/uploads/2022/12/NZCA-Bolting-Code-of-Practice-v2.0-NOV-22.pdf#page=15) | New Zealand · canyoning · EN | Association guidance | N/A | Equipment guidance revision |
| TECH-5 | [National Park Service, flash floods](https://www.nps.gov/zion/planyourvisit/flash-flood.htm) | USA, Zion · canyon travel · EN | Park guidance | N/A | Forecast source or geographic scope changes |
| RULE-1 | [National Park Service, wilderness regulations](https://www.nps.gov/zion/planyourvisit/wilderness-regulations.htm) | USA, Zion · canyoneering · EN | Park rules | Unknown | Permit or named-route exception change |
| RULE-2 | [Costa Rica, Decree 39703-S-TUR, articles 1, 8 and 9](https://sinalevi.go.cr/ResultadosNormativa/Informacion?param1=81647&param2=133297&param3=1) | Costa Rica · barranquismo providers · ES | Operator regulation | Verify current consolidation | Statutory amendment or operator-scope change |
| RULE-3 | [WorkSafe, April 2024 policy on regulation 8A](https://www.worksafe.govt.nz/dmsdocument/65472-how-we-apply-adventure-activity-regulation-8a/latest/) | New Zealand · adventure operators · EN | Regulator interpretation | Unknown | Policy or underlying regulation changes |
| RULE-4 | [Yangmingshan, five-year application pilot](https://www.ymsnp.gov.tw/ch/titlelist/single-window/4748) | Taiwan · 溯溪 (river tracing) · ZH | Scheduled permit windows | Announced start 1 January 2027 | Local season, quota or suspension changes |
| NOTICE-1 | [Parks Canada, black swift bulletin FDD743E3](https://parks.canada.ca/pn-np/ab/jasper/bulletins/FDD743E3-A8E1-4D7F-9DF7-557E8E11BF81?v=a) | Canada, Jasper · specified canyon sections · EN | Temporary restriction | 15 May–30 September 2026, expired case | New order or URL reused in a later season |
| NOTICE-2 | [Parks Canada, December 2026 park update](https://parks.canada.ca/pn-np/ab/jasper/visit/ouvert-fermee-open-closed) | Canada, Jasper · park access · EN | Recovery notice | End unknown | New restoration or access update |
| NOTICE-3 | [Junta de Andalucía, Garganta Verde visitor notice](https://www.juntadeandalucia.es/medioambiente/portal/web/ventanadelvisitante/detalle-buscador-mapa/-/asset_publisher/Jlbxh2qB3NwR/content/la-garganta-verde/255035) | Spain, Andalusia · barranquismo and trail access · ES | Local notice | Unknown | Independent entry or exit change |
| NOTICE-4 | [CapeNature, Hottentots Holland](https://www.capenature.co.za/reserves/hottentots-holland-nature-reserve) | South Africa, Western Cape · kloofing · EN | Suspension guidance | Unknown | Check current reserve conditions |
| POLICY-1 | [NSW National Parks, adventure sports](https://www.nationalparks.nsw.gov.au/conservation-and-heritage/care-for-parks/adventure-sports) | Australia, New South Wales · canyoning · EN | Conservation guidance | N/A | Proposed disclosure of sensitive locations |
| PRODUCT-1 | [OpenCanyon, offline application notes](https://www.opencanyon.org/en/community/app) | International · canyon documentation · EN | Product example | N/A | Change to offline update behavior |
| PROPOSAL-1 | [FFME, commission announcement, 3 December 2026](https://www.ffme.fr/nouvelle-convention-de-la-commission-de-canyon-interfederale/) | France · canyonisme · FR | Announced standards work | No enacted change inferred | Check for final adopted text and effective edition |

## Review and correction procedure

1. Report an error using the published correction contact. For this register use a [repository issue](https://github.com/OneTesseractInMultiverse/vrl/issues/new) citing only the public register ID, revision, disputed claim and authority. Use a private publisher channel for sensitive locations or documents.
2. The responsible reviewer records the old ID and decision, the new check date, the actual issuer and activity, revision locator, local effective interval, retrieval status, original language, scope, exceptions, rights and responsible person. Preserve a permitted copy or stable reference. If a source is missing, mark the claim unchecked and request confirmation. Never infer a change in access from silence.
3. Preserve the previous assessment. Assign a new source revision and evidence revision. Link the disputed or withdrawn claim explicitly. Reassess independent notices at the same target, the correction contact and any documents referencing earlier revisions.
4. Add an independent example capturing the changed observation and an opposite or missing case. Run `node --test tests/evidence.test.js` and the affected presentation and contract checks. Document whether a migration is needed. Update the capability matrix and release notes for adopted behavior changes.
5. Record **adopt**, **revise** or **defer** with exact evidence, limitations, responsible reviewer, reason and next trigger. An advisory or a proposal stays in its own class until a separately verified replacement establishes its effect. Keep older route editions retrievable according to their original disclosure policy.

## Controlled review exercise

The checks use synthetic source revisions. None purports to be a site status determination.

| Trigger | Earlier decision | Reviewed counterexample and result | Disposition |
| --- | --- | --- | --- |
| Same URL, changed bulletin | Preserve NOTICE-1 as a dated record | Two revisions of one URL retain separate citations. A later correction changes only its own order. NOTICE-2 still requires independent evaluation. | **Adopt** distinct revision IDs and interval checks. Recheck the next bulletin. |
| Withdrawal | Preserve the prior source until an effective correction | A future withdrawal has no immediate effect. An effective withdrawal leaves the other notice untouched. Missing correction sources fail. | **Adopt** scoped corrections. Require a new check when the issuer republishes. |
| Announced classification work | Keep TECH-2 tied to its cited reference | PROPOSAL-1 has no verified replacement text in this exercise. It cannot trigger conversion of an old grade. | **Defer** any new grade interpretation until final text and compatibility review. |
| Unavailable source | Keep the previous snapshot and citation | A failed refresh displays a warning. An explicit unknown check date stays unchecked. A past review deadline remains stale even while a notice window is active. | **Revise** the verification record only after direct confirmation. Preserve the previous decision and block unsupported current claims. |

The independent regression observations are in [the evidence tests](../../tests/evidence.test.js). The exercise does not establish source completeness, live access, legal compliance or reader comprehension. No network job modifies a route or promotes a source automatically.
