# TIRDO Public Website and Digital Services Portal

## SYSTEM DESIGN DOCUMENT

| | |
|---|---|
| **Institution** | Tanzania Industrial Research and Development Organization (TIRDO) |
| **Document title** | System Design Document — TIRDO Public Website and Digital Services Portal |
| **Document number** | TIRDO/ICT/SDD/001 |
| **Version** | 1.0 |
| **Status** | Draft for institutional approval |
| **Effective date** | 11 December 2026 |
| **Document owner** | Head of ICT, TIRDO |
| **Classification** | GC2: TIRDO Restricted |
| **Template basis** | e-Government Authority sample *System Design Document*, document **eGA/EXT/SAM/010**, December 2025 |
| **Requirements baseline** | TIRDO/ICT/SRS/001, Version 1.0 |

## Approval

| Role | Name | Job title | Signature | Date |
|---|---|---|---|---|
| Prepared by | | Systems Analyst, ICT Department | | |
| Reviewed by | | Head of ICT | | |
| Reviewed by | | Head of the user department (Communications / Corporate Services) | | |
| Approved by | | Director General, TIRDO | | |

This design is valid for construction, operation, and change control only after the approval row is signed. It implements TIRDO/ICT/SRS/001. It does not add requirements.

# Acronyms

| Term | Meaning |
|---|---|
| BFF | Backend for frontend. Server routes that sit between the browser and internal services |
| CI/CD | Continuous integration and continuous deployment |
| CMS | Content management system (Strapi 5) |
| DFD | Data flow diagram |
| e-GA | e-Government Authority (Mamlaka ya Serikali Mtandao) |
| ERD | Entity-relationship diagram |
| IAM | Identity and access management |
| OIDC | OpenID Connect |
| PKCE | Proof Key for Code Exchange |
| RPO / RTO | Recovery point objective / recovery time objective |
| SDD | This System Design Document |
| SRS | System Requirements Specification, TIRDO/ICT/SRS/001 |
| SSO | Single sign-on |
| UAT | User acceptance testing |
| WAF | Web application firewall |

# 1. Introduction

## 1.1. Overview

TIRDO is a public institution established by Act of Parliament No. 5 of 1979. Its mandate is industrial research, technology development, laboratory and consultancy services, and training in support of sustainable industrial development. The public office is at Kimweri Avenue, Msasani, TIRDO Complex, P.O. Box 23235, Dar es Salaam.

The TIRDO Public Website and Digital Services Portal is the institution’s public information channel and the staff console for publishing and for identity administration. It presents institutional information, research outputs, services, news, events, vacancies, and tenders in English and Kiswahili. It accepts enquiries and stakeholder feedback, publishes the Customer Service Charter, and opens authorized e-services through one sign-on. Staff with a grant edit and publish content. ICT administrators manage users, roles, and connected applications. Credentials stay in the institutional identity provider.

## 1.2. Purpose

This document defines the design that satisfies TIRDO/ICT/SRS/001 and the e-GA standards cited in that SRS. It describes the technical solution, the components that carry each function, how data is stored and exchanged, and how the system is secured, deployed, and maintained.

The document may be revised until production cutover. After approval, a design change that alters behaviour also updates the SRS or a recorded change request, and the requirements traceability matrix.

## 1.3. Rationale

i. Guiding system development, so implementers build the architecture already chosen rather than a second design.
ii. Ensuring consistency and alignment with the SRS, e-GA application standards (eGA/EXT/APA/005), and the security duties of a public institution.
iii. Facilitating communication among management, editors, ICT, testers, and e-GA reviewers.
iv. Documenting design decisions, including why application logic stays in the web tier and the CMS for this phase, and why external systems are launched rather than re-implemented.

## 1.4. Scope

This SDD covers design objectives, constraints, context, logical and deployment architecture, component design, data design (ERD, data dictionary, and data flow), user-interface design, workflows, security and privacy, integration, performance and reliability, deployment, and maintenance.

It covers the public website, the content portal, e-Services launch, identity administration hosted in the portal, search, analytics, audit, backup, and the edge proxy.

It does not design the internal workflows of NIIMS, LIMS, CIAP, TeLTP, or e-Office. Those systems remain external. This design specifies only how the portal authenticates a person and launches a registered URL. It does not design a payment flow or a full stakeholder case-management system.

## 1.5. Intended audience

Management (decision makers), technical teams, business analysts, system developers, database administrators, system security officers, system testers, and system quality-assurance practitioners.

# 2. Referenced documents and definitions

The documents below are the design inputs. Terms not listed under Acronyms use the definitions in TIRDO/ICT/SRS/001 section 1.3.

## 2.1. Referenced documents

i. TIRDO/ICT/SRS/001, Software Requirements Specification, Version 1.0, 11 December 2026.
ii. Requirements traceability matrix maintained with the implementation.
iii. e-GA, Standards and Guidelines for Development, Acquisition, Operation and Maintenance of e-Government Applications, eGA/EXT/APA/005, Version 3.0, February 2026.
iv. e-GA, System Design Document sample, eGA/EXT/SAM/010, December 2025.
v. e-GA, Government Software Applications Quality Assurance Guidelines and Checklist, reviewed 24 May 2024.
vi. e-GA security architecture standards for government applications.
vii. W3C Web Content Accessibility Guidelines 2.1 Level AA.
viii. Act of Parliament No. 5 of 1979.
ix. Project runbooks for deployment, TLS, backup and recovery, IAM, audit, accessibility, and go-live, held with this design.
x. Architecture decision records: CMS selection, deferral of a separate application service, language handling, analytics proxy, and stakeholder feedback.

# 3. System overview and context

## 3.1. System objectives

The objectives are those of the SRS. The design realizes them as follows.

| S.N | Objective | Capabilities |
|---|---|---|
| 1 | OBJ-01. One authoritative public source | Server-rendered public pages read published CMS content. A bundled fallback is used only when the CMS cannot be reached, so the site is never blank. |
| 2 | OBJ-02. Staff publish without a developer | The portal edits CMS collections. Publish and unpublish are separate grants. Search is updated from the published record. |
| 3 | OBJ-03. Measure service delivery | Feedback is stored privately. The public analytics page shows aggregates only. The charter is a CMS single type. |
| 4 | OBJ-04. One sign-on | Keycloak realm `tirdo`. The browser uses authorization code with PKCE. e-Service launch checks realm roles, then redirects. |
| 5 | OBJ-05. e-GA duties | Edge TLS and security headers, server-side authorization, append-only hash-chained audit, WCAG 2.1 AA, backups, and health checks. |

## 3.2. System context

The system boundary is the TIRDO website stack. People and external systems sit outside it.

```
                    +------------------+
 Public visitor --->|                  |---> SMTP (enquiry and feedback mail)
 Industry client -->|                  |
 TIRDO staff ------>|  TIRDO Website   |---> LIMS / NIIMS   (launch only)
 Editor / publisher |  and Portal      |---> CIAP            (launch only)
 IAM administrator ->|                  |---> TeLTP           (launch only)
 Auditor ---------->|                  |---> e-Office        (launch only)
                    +------------------+
                         |    |    |
                         v    v    v
                      Identity  Analytics   Institutional
                      provider  (Matomo)    DNS and TLS
```

| External entity | Input to the system | Output from the system |
|---|---|---|
| Public visitor | Page requests, search text, contact form, feedback form, language choice | HTML pages, files, validation messages, aggregate statistics |
| Signed-in user | OIDC callback, e-service choice, sign-out | Session cookie, authorized redirect, ended session |
| Editor | Content, media, brand fields | Draft or published record, audit event |
| Identity provider | Tokens, logout callback, admin API results | Authorization request, logout request, admin API calls from the server only |
| SMTP | Delivery status | Contact, feedback, and account messages |
| External e-service | None required by this system | HTTPS redirect to the registered URL |
| Analytics service | Report aggregates | First-party beacon forwarded by the site |

## 3.3. System functions

The major functions, and the SRS groups they satisfy, are:

i. Institutional publishing: home, about, governance, departments, services, research, technologies, publications, news, events, gallery, and documents (FR-HOME, FR-ABOUT, FR-DEPT, FR-SERV, FR-RES, FR-TECH, FR-PUB, FR-NEWS).
ii. Opportunities: vacancies and tenders with date-derived open and closed state (FR-CAR, FR-TEN).
iii. Find and reach TIRDO: search, contact, feedback, charter, analytics summary, sitemap, privacy, and disclaimer (FR-SEARCH, FR-CONTACT, FR-FEEDBACK, FR-CHARTER, FR-ANL, FR-I18N).
iv. e-Services: catalogue, sign-in, role-checked launch, single sign-out (FR-AUTH).
v. Content portal: edit, review, publish, unpublish, media, branding, and grants (FR-CMS).
vi. Identity administration: users, groups, roles, sessions, clients, identity providers, and MFA policy (FR-IAM).
vii. Audit: append-only chained log and verification (FR-AUD).

## 3.4. System design constraints

| ID | Constraint | Design consequence |
|---|---|---|
| CON-01 | Public site is server-rendered behind a reverse proxy | Next.js renders HTML. Nginx is the only public listener. |
| CON-02 | Content in the CMS and PostgreSQL; files in object storage | Strapi collections. MinIO holds uploads. |
| CON-03 | Identity is the `tirdo` realm. The browser never calls the admin API | Next.js server routes call Keycloak Admin with a service credential. |
| CON-04 | Public sign-in is authorization code with PKCE. Tokens stay out of page scripts | HTTP-only cookies on the web tier. |
| CON-05 | Search uses an index fed from published content, with a local fallback | OpenSearch, plus an in-process fallback if the index is down. |
| CON-06 | e-GA application standards and WCAG 2.1 AA | Security, audit, accessibility, and operations sections of this SDD. |
| CON-07 | Secrets are not in source control | Environment or a secret store. `.env` is excluded from the repository. |
| CON-08 | TIRDO blue `#2d4a84`, gold `#e8a33d`, emblem, and logo | Shared layout and brand record. |
| CON-09 | No separate NestJS service in this phase | Business routes live in Next.js and Strapi. A later service may absorb them without changing the public paths. |

## 3.5. System design drivers

| Driver | Description | Source | Impact on design | Trade-off |
|---|---|---|---|---|
| Performance | Public pages should be fast on the institutional network. Peak load is read-heavy, not a payment spike. | NFR-PERF | Server rendering, image laziness, edge cache for media, gzip. | A single host is enough for the stated 100 concurrent readers. A campaign needs a capacity test before extra nodes are added. |
| Security and privacy | Enquiry, feedback, and account data are personal. Admin actions must be provable. | NFR-SEC, NFR-PRI, FR-AUD | TLS, security headers, rate limits, server-side grants, hash-chained audit, MFA for privileged accounts, first-party analytics. | MFA adds a step at sign-in. Report-only content-security policy becomes enforcing only after a clean review. |
| Usability and language | Public users need no training. English and Kiswahili are both required. | FR-I18N, IR-UI | One layout, a language switch stored for the browser, field-level fallback to English. | Editors must supply Kiswahili. The software does not translate. |
| Accessibility | Public pages meet WCAG 2.1 AA. | NFR-ACC | Labels, contrast, keyboard focus, reduced motion, automated checks in the test suite. | Some visual effects are omitted. |
| Operational fit | ICT must back up, restore, and patch one stack. | NFR-BKP, NFR-DR, CON-09 | Containers on one Docker network. Search is rebuilt from content and is not in the backup set. | A separate microservice layer is deferred. Logic is split between the web tier and the CMS. |
| Integration by launch | Laboratory, consultancy, training, and e-office already exist. | FR-AUTH, ASM-04 | Catalogue plus authorized redirect. No embedded business transactions. | A system without a URL cannot be opened. The catalogue must not show a dead link. |

# 4. Design considerations

The design prefers components TIRDO already operates, keeps personal data inside the institution’s network, and makes content changes a publishing action rather than a software release.

## 4.1. Assumptions and dependencies

### 4.1.1. Assumptions

i. TIRDO owns or is licensed to publish the content placed in the CMS (SRS ASM-01).
ii. Production DNS for tirdo.or.tz points at this stack, and the public URL matches the OIDC redirect URIs (ASM-02).
iii. An SMTP service accepts mail from the application (ASM-03).
iv. External systems that require SSO are registered as clients in the `tirdo` realm and have a production URL (ASM-04).
v. Editors will load approved Kiswahili text. Missing fields fall back to English (ASM-05).
vi. Keycloak availability is required for sign-in and the portal. Public reading continues if identity is down and pages are already rendered from content or fallback (ASM-06).
vii. Institutional ICT security and acceptable-use policies will be cited by document number when approved (ASM-07).
viii. Independent penetration testing and a restore drill are completed before go-live (ASM-08, NFR-SEC-12, NFR-DR-03).

### 4.1.2. Dependencies

| Dependency | Role | If it is unavailable |
|---|---|---|
| PostgreSQL 16 | CMS content and Keycloak databases, separate logical databases | Portal and sign-in stop. Public pages use fallback content where the web tier still runs. |
| Keycloak 26 | Users, passwords, sessions, roles, MFA | Sign-in, e-service launch, and the portal stop. Public reading continues. |
| Strapi 5 | Content API, media metadata, audit collection, mail lifecycles | Public site falls back. Editing stops. |
| MinIO | Uploaded files | New uploads fail. Pages that need a missing file show the rest of the content. |
| OpenSearch 2 | Full-text index | Search uses the local fallback over published content. |
| MariaDB and Matomo | Visit analytics | Public pages still render. The analytics panel degrades. |
| SMTP | Notifications | Records are still stored. Mail waits until SMTP works. |
| Nginx | Public entry, TLS, headers, rate limits | The site is not reachable. |
| External e-services | Business systems after launch | The catalogue remains. That tile is not marked Open. |
| GitHub Actions | Build, test, and security scan | Releases wait. Production is unchanged until a pipeline is restored. |
| Institutional policies and e-GA standards | Authority for security and acceptance | The controls in this SDD still apply. |

# 5. System architecture design

The architecture is a set of containers on a private Docker network. Only the reverse proxy is exposed to the public internet.

## 5.1. High level architecture

```
 Browser
    |
    | HTTPS :443   HTTP :80 redirects to HTTPS in production
    v
 +--------+     security headers, rate limits, optional WAF, gzip
 | Nginx  |------------------------------------------------+
 +--------+                                                |
    |           |                |            |            |
    v           v                v            v            v
 Next.js    Strapi CMS      Keycloak      Matomo      (optional)
 web + BFF  content API     realm tirdo   analytics    WAF proxy
    |           |                |            |
    |           +--> PostgreSQL (content DB and identity DB)
    |           +--> MinIO (media objects)
    +--> OpenSearch (index of published content)
    +--> SMTP
```

Request path for a public page: Nginx forwards to Next.js. Next.js reads published content from Strapi over the internal network. Strapi reads PostgreSQL and returns media URLs that point at object storage. The HTML is returned to the browser. Drafts are not requested for public pages.

Request path for a change: the portal calls a Next.js route. The route checks the caller’s grant, then writes to Strapi. Strapi appends an audit record and updates the search index.

## 5.2. Logical architecture

Modules and their responsibilities, independent of host names:

| Module | Responsibility | Talks to |
|---|---|---|
| Public presentation | Pages, navigation, language, forms | Content reader, search, contact, feedback |
| Content reader | Published records and English fallback | CMS API. Local fallback bundle if the API fails |
| Portal UI | Editing, media, brand, users, IAM screens, audit review | Portal BFF only |
| Auth BFF | Login, callback, session cookie, logout, back-channel logout | Keycloak |
| e-Services launcher | Catalogue and role check, then redirect | CMS e-service records, Keycloak roles |
| Portal BFF | Content CRUD, publish, grants, branding, audit read, IAM admin | CMS, Keycloak Admin API |
| CMS | Collections, draft and publish, mail on create, audit append, index hook | PostgreSQL, MinIO, OpenSearch, SMTP |
| Search | Query, suggest, reindex | OpenSearch, or local documents |
| Analytics proxy | First-party beacon and public aggregates | Matomo, feedback summary |
| Edge | TLS, headers, limits, routing | All public modules |

The browser is allowed to call only Nginx. It is not given database passwords, the Keycloak admin credential, or CMS service tokens.

## 5.3. Deployment architecture

| Node | Software placed there | Network |
|---|---|---|
| Public edge | Nginx on ports 80 and 443 | Internet |
| Application | Next.js, not published on a host port | Internal Docker network |
| Content | Strapi. Host port 1337 only on a trusted network if ICT needs the console | Internal, optional admin |
| Data | PostgreSQL 16 | Internal only |
| Identity | Keycloak 26. Host port 8080 only on a trusted network | Internal, optional admin |
| Objects | MinIO. Console not on the public internet | Internal |
| Search | OpenSearch and optional Dashboards | Internal. Dashboards on a trusted network |
| Analytics | Matomo and MariaDB | Internal. Matomo UI on a trusted network |
| Mail | Institutional SMTP in production. A capture sink is allowed only in development | Outbound from the CMS and the web tier |

Production hosting is a Linux server with about 8 GB RAM for the full stack. Administrative ports stay behind the institutional firewall (IR-COM-03).

```
 Internet --> firewall --> Nginx :443 --> internal network
                              |
                              +-- frontend, cms, keycloak, postgres,
                                  minio, opensearch, matomo, mariadb
 Trusted admin net --> cms :1337, keycloak :8080, minio console,
                       matomo, search dashboards
```

# 6. Detailed system design

Each subsystem below states its structure, the data it moves, how it fails, and which SRS requirements it covers.

## 6.1. Component design

### 6.1.1. Public website

| Item | Design |
|---|---|
| Structure | Next.js App Router pages. Shared header, footer, and brand come from one site configuration plus the CMS brand record. |
| Behaviour | A page loads published content on the server. If Strapi is still starting or is down, the page renders the bundled fallback for that section. |
| Covered requirements | FR-HOME, FR-ABOUT, FR-DEPT, FR-SERV, FR-LAB, FR-CON, FR-TRN, FR-RES, FR-TECH, FR-PUB, FR-NEWS, FR-I18N, IR-UI |
| Errors | A missing translation uses the English field. A missing related record omits that block. The page does not show a stack trace. |

Navigation is data in the site configuration: Home, About, Our Work, Departments, Services, Research and Innovation, Media Centre, Analytics, and Contact, plus the e-Services entry. Department columns cover industrial research, engineering development, ICT and technology, finance, and human resources and administration.

### 6.1.2. Search

| Item | Design |
|---|---|
| Structure | `GET /api/search` queries the index. `GET /api/search/suggest` returns suggestions. `POST /api/search/reindex` rebuilds the index and requires the administrative token. |
| Behaviour | Strapi lifecycle hooks push a published record into OpenSearch on create and update. Highlights are escaped before they are placed in HTML. |
| Covered requirements | FR-SEARCH, NFR-SEC-05, DR-04 |
| Errors | If OpenSearch is down, the route assembles results from published content in process. Reindex without the token is rejected. |

### 6.1.3. Contact, feedback, and charter

| Item | Design |
|---|---|
| Structure | Public forms post to `/api/contact` and `/api/feedback`. The CMS stores the record and sends mail. Feedback summary is a separate aggregate read with no personal fields. The charter is a CMS single type read by `/service-charter`. |
| Behaviour | The server validates name, email, and message. A honeypot field and the edge rate limit reject automation. Rating is an integer from 1 to 5. Type is compliment, complaint, suggestion, or enquiry. |
| Covered requirements | FR-CONTACT, FR-FEEDBACK, FR-CHARTER, BR-03, DR-03, DR-07 |
| Errors | Invalid input returns a field message. Mail failure does not discard a stored record. An empty charter record shows the approved fallback text. |

### 6.1.4. Identity and e-Services

| Item | Design |
|---|---|
| Structure | `/api/auth/login` starts the OIDC code flow with PKCE. `/api/auth/callback` sets HTTP-only cookies. `/api/auth/logout` clears them and starts provider logout. `/api/auth/backchannel-logout` ends the local session when Keycloak notifies the site. |
| Launch | `/api/e-services/launch/{slug}` loads the catalogue row, checks the user’s realm roles, and redirects only if allowed. Content management uses `/api/portal/from-sso` so the same session opens the portal. |
| Clients | Public client `tirdo-web` (PKCE). Confidential client `tirdo-cms` for the CMS. Further clients are registered for NIIMS, LIMS, CIAP, and TELT when those systems are integrated. Registering a client is not by itself a completed integration. |
| Roles | Realm roles include `tirdo-admin`, `content-editor`, `staff`, `public`, `niims`, `lims`, `ciap`, and `telt`. Portal collection grants are stored in the CMS and checked again on every write. |
| Covered requirements | FR-AUTH, FR-IAM, BR-04, BR-05, BR-08, CON-03, CON-04 |
| Errors | A forgotten-password response does not reveal whether the address exists. A user without the role sees no launch. Tokens and OTP seeds are never written to the CMS database or to the page. |

### 6.1.5. Content portal

| Item | Design |
|---|---|
| Structure | Portal pages call `/api/portal/content/...` for list, create, update, publish, unpublish, and restore. Media upload is `/api/portal/media`. Brand is `/api/portal/branding`. |
| Behaviour | Every write checks the grant on the server and requires a same-origin Origin or Referer. SVG upload is rejected. Publish and unpublish are separate from edit. Where the desk requires review, a content-review record supports submit, approve, and reject. |
| Covered requirements | FR-CMS, NFR-SEC-06, NFR-SEC-07 |
| Errors | A missing grant returns a refusal. A direct CMS console remains available to ICT on a trusted network and is not the path given to ordinary editors. |

### 6.1.6. Audit

| Item | Design |
|---|---|
| Structure | CMS append-only `audit-log` collection. Each record stores the previous hash and its own hash. Portal routes `/api/portal/audit`, `stats`, `export`, and `verify` read or check the chain. Editors cannot update or delete rows through the portal. |
| Covered requirements | FR-AUD, DR-08 |
| Errors | Verification reports a break. It does not repair history. The event catalogue is the list of types the system records. |

### 6.1.7. Analytics

The browser sends the visit beacon to the TIRDO site. Nginx or the application forwards it to Matomo. The public analytics page shows visit measures and the feedback aggregates. Analytics is not the audit trail (FR-ANL).

## 6.2. Data design

Three stores are authoritative. The search index is derived.

| Store | Holds | Authority |
|---|---|---|
| PostgreSQL, CMS database | Published and draft content, contact, feedback, grants, reviews, audit | Yes, for content and audit |
| PostgreSQL, Keycloak database | Users, credentials, sessions, roles, OTP materials | Yes, for identity. The CMS does not copy passwords |
| MinIO | File bytes | Yes, for media bytes. The CMS holds the metadata and the object key |
| OpenSearch | Search documents | No. Rebuild with reindex |
| MariaDB | Matomo visits | Yes, for analytics only |

Personal data in contact and feedback is collected for the stated purpose, shown only to staff who must answer it, and retained for the period in the institutional schedule (DR-03). Public pages never render those records.

### 6.2.1. Data design artifacts

#### i. Entity-relationship diagram

```
 SiteBrand 1 ---- described by ---- Public site

 Department 1 ----< Project
 Department 1 ----< Service
 Department 1 ----< Technology

 Article, Event, Publication, Vacancy, Tender, Partner, Leader,
 Page, EService, Gallery/Document   (each is an independent collection)

 ServiceCharter   (single record)

 ContactMessage   (created by the public, read by staff)
 Feedback         (created by the public, updated by staff: response, handled)

 PortalGrant  >---- Person (Keycloak user id, not a copy of the password)
 ContentReview >---- a content record

 AuditLog   append-only chain across the actions above
```

Vacancy and Tender do not store a free-text “open” flag. Open or closed is calculated from the closing date (DR-06, BR-02).

#### ii. Data dictionary

Editorial collections share this pattern unless noted: `title`, `slug`, localized body fields, `draftAndPublish`, and relations or media as required by that page. Localized fields fall back to English when Kiswahili is empty (FR-I18N-02).

| Entity | Field | Type | Rule |
|---|---|---|---|
| Article, Event, Page, Department, Service, Project, Publication, Technology, Partner, Leader, EService | slug | string, unique | Public URL key |
| Vacancy, Tender | closingDate | date | Past date means closed |
| EService | category, acronym, url, showOnPublic, required roles | string / boolean | `showOnPublic` controls the catalogue. Empty URL cannot be Open |
| SiteBrand | logo, emblem, hero, tagline, welcome | media / text | Public header and home |
| ServiceCharter | standards and items | components, localized | Single type. Empty record uses fallback text |
| ContactMessage | name, email, message | string, email, text | Required. Not public |
| Feedback | name, email | string, email | Required. Not public |
| Feedback | organization, serviceArea, subject | string | Optional |
| Feedback | rating | integer 1–5 | Optional |
| Feedback | feedbackType | enum | Compliment, Complaint, Suggestion, Enquiry |
| Feedback | message | text | Required |
| Feedback | handled, response | boolean, text | Staff only |
| PortalGrant | user, collections, actions | relation / set | Checked on every portal write |
| ContentReview | target, state, comment | relation / enum / text | Submit, approve, reject |
| AuditLog | actor, action, target, time, prevHash, hash | string / datetime | Insert only |

Identity attributes (username, password hash, OTP seed, session) exist only in Keycloak. New IAM users use email as the username (FR-AUTH-10).

#### iii. Data flow

```
 Editor --portal--> BFF --grant check--> CMS --write--> PostgreSQL
                                      \--file--> MinIO
                                      \--event--> AuditLog
                                      \--published record--> OpenSearch

 Visitor --page--> Next.js --read published--> CMS
 Visitor --search--> Next.js --query--> OpenSearch
                         \ if down, read published content locally

 Visitor --feedback--> Next.js --validate--> CMS --store--> PostgreSQL
                                              \--mail--> SMTP
 Public analytics <-- aggregate counts only -- CMS
```

#### iv. Database schema

Strapi owns the CMS schema and migrates it when a content type changes. Keycloak owns the identity schema. Application code does not issue cross-database joins. A person is linked by the Keycloak user identifier stored on the portal grant.

Year-one planning sizes, to be reviewed after six production months (DR-09): content and identity databases under 20 GB, media under 100 GB, analytics under 20 GB, excluding backups.

#### v. Data security classification

| Class | Examples | Handling |
|---|---|---|
| Public | Published pages, charter, aggregate ratings, open tenders | May be indexed and cached |
| Internal | Drafts, unpublished brand, portal grants | Staff with a grant. Not on the public site |
| Personal | Contact and feedback name, email, message. Account email | Need-to-know. Not in public HTML. Included in backups, which are access-controlled |
| Secret | Passwords, OTP seeds, client secrets, `.env`, backup copies | Identity provider or secret store. Client secret shown once. Never in the repository or in audit text |

## 6.3. User interface (UI) design

The interface follows these principles.

i. Consistency. One header, footer, blue and gold palette, and the same form pattern on contact and feedback.
ii. Responsiveness. Public pages are laid out for a desktop width and a phone width without horizontal scrolling of the main column (IR-UI-01).
iii. Simplicity. Public tasks need no manual. Portal tasks are grouped by grant so a person sees only the areas they may use (IR-UI-06).
iv. Flexibility. Anonymous readers, clients, editors, and IAM administrators share the shell and receive different actions.
v. Efficiency. e-Services reuse one session. Publish is a direct action for a person who holds that grant.
vi. Accessibility. Labels, contrast, visible focus, and reduced-motion (IR-UI-02, IR-UI-03, NFR-ACC).
vii. Bilingual presentation. A switch on every public page stores the language for that browser (FR-I18N-01, IR-UI-04).

### 6.3.1. Key UI design elements

i. Screen layout. Public pages use a banner, a content column, and the institutional footer. The home page adds a hero and quick-access cards. The portal uses a staff navigation of content, media, users, identity, and audit.
ii. Navigation. The primary menu is the structure in the SRS scope. e-Services is a distinct header action. Search and language are on every public page.
iii. UI elements. Links, buttons, cards, data lists, filters on projects and catalogues, and forms with named fields.
iv. Style. Blue `#2d4a84`, gold `#e8a33d`, national emblem, TIRDO logo. Brand images and tagline can be replaced from the portal without a release (FR-CMS-06).
v. Input and output. Contact and feedback submit to the server and confirm or show field errors. Search returns titles, excerpts, and links. Downloads open the stored file.
vi. Errors. Field messages sit next to the control and do not rely on colour alone (IR-UI-05). Refusals do not reveal whether an email is registered. Server faults do not print credentials or stack traces to the visitor.
vii. Accessibility. Automated checks cover the public routes in the test suite. Acceptance includes a keyboard pass of home, search, contact, and one content page (NFR-ACC-02).

## 6.4. Workflow diagrams

### Publish a news article (UC-09)

```
 Editor          Portal BFF           CMS              Search        Audit
   | create draft --->| grant? --------->| store draft      |             |
   | submit review -->| ----------------->| review = submitted             |
 Publisher        | approve/publish -->| published=true --->| index       | append
   |                |                    |                  |             |
 Visitor          Public page <-------- read published only               |
```

A person who can edit but cannot publish never receives a published result from the BFF, even if the button is hidden.

### Sign in and open a system (UC-07, UC-08)

```
 User            Web BFF            Keycloak           Catalogue
  |-- login ----->|                  |                  |
  |               |-- code+PKCE ---->|                  |
  |<-- login page --------------------|                  |
  |-- callback --->| exchange code -->| tokens          |
  |<-- httpOnly session cookie ------|                  |
  |-- open LIMS -->| role lims? ------+--> url present? |
  |<-- redirect to LIMS only if both checks pass        |
  |-- sign out --->| local cookie cleared               |
  |               |-- provider logout + back-channel -->| other apps end
```

### Submit feedback (UC-04)

```
 Stakeholder -> form -> validate and honeypot -> store private row -> email staff
                                      |
                                      +-> public page reads counts and average only
```

### Use-case catalogue

The SRS Appendix A use cases UC-01 to UC-14 are the behavioural model for this design. UC-12 (revoke sessions) is an IAM administration call to Keycloak. UC-13 (verify the audit chain) reads the hash links and does not rewrite them. UC-14 (restore) is an operator procedure, not a portal screen.

# 7. Security and privacy design

Confidentiality, integrity, and availability are applied at the edge, in the application, in the data stores, and in operations.

```
 Internet
    |
 [1] Firewall: only 80/443 public. Admin ports on a trusted network
 [2] Nginx: TLS, HSTS once HTTPS is live, nosniff, frame control,
     referrer policy, permissions policy, rate limits, hidden server version,
     denial of dotfiles, optional WAF
 [3] Application: PKCE, httpOnly cookies, same-origin portal writes,
     server-side grants, escaped search highlights, no password storage
 [4] Data: separate identity database, classified personal data,
     append-only audit hash chain, secrets outside the repository
 [5] Operations: access-controlled backups, MFA for privileged accounts,
     vulnerability scan in CI, independent VAPT before go-live
```

### Access control matrix

| Action | Public | Client / staff | Editor | Publisher | User admin | IAM admin | Auditor |
|---|---|---|---|---|---|---|---|
| Read published pages | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| Submit contact or feedback | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| Open an e-service | No | If role matches | If role matches | If role matches | If role matches | If role matches | No, unless granted |
| Edit a collection | No | No | If grant | If grant | No | No | No |
| Publish / unpublish | No | No | No | If grant | No | No | No |
| Manage portal users and grants | No | No | No | No | Yes | Yes | No |
| Manage realm users, clients, MFA, sessions | No | No | No | No | No | Yes | No |
| Read individual feedback | No | No | No | No | Staff who handle enquiries | Yes | As granted |
| Read and verify audit | No | No | No | No | No | Yes | Yes |
| Read passwords or OTP seeds | No | No | No | No | No | No | No |

Hiding a menu is not the control. The server repeats the check (NFR-SEC-06).

### Threats and the design response

| Threat | Response |
|---|---|
| Stolen session cookie | HTTPS, Secure and HTTP-only cookies, server-side session, logout and back-channel logout |
| Forged portal request from another site | Same-origin Origin or Referer required on writes |
| Credential theft from the application database | Passwords and OTP seeds are not stored there |
| Client-secret leakage | Shown once at create or rotation |
| Index or file poisoning via HTML in search hits | Highlights rendered as text |
| SVG script upload | SVG rejected |
| Bulk enquiry spam | Honeypot plus a strict rate limit on `/api/contact` |
| Public exposure of admin consoles | Ports not published on the internet |
| Tampering with history | Hash chain and a verifier. No update or delete through the portal |
| Dependency vulnerability | CI audit and image scan. High and critical findings triaged before release |
| Backup theft | Backup directory and off-site copy treated as confidential, because they contain personal data and `.env` |

Privacy by design: the privacy notice states what is collected and why (NFR-PRI-01). Public pages do not embed enquiry or feedback text (NFR-PRI-02). Analytics is first-party under TIRDO’s control (NFR-PRI-03). Staff see personal data only for a role that must answer or administer the person (NFR-PRI-04).

Controls that remain operational tasks, not missing designs, are recorded in the SRS section 2.7: production certificate, enforcing content-security policy, WAF in blocking mode, MFA enrolment, upload malware scanning, and the penetration test.

# 8. System integration design

Integrations are server-to-server, except the browser’s OIDC redirect and the final e-service redirect.

| Interface | Protocol | Direction | Contract | Failure |
|---|---|---|---|---|
| CMS content API | HTTP, JSON, internal network | Web tier to Strapi | Published reads for the public. Token-backed writes from the portal BFF | Public fallback. Portal write fails with an error and no partial public page |
| Keycloak OIDC | HTTPS, authorization code + PKCE | Browser redirected. Tokens exchanged on the server | Client `tirdo-web`, realm `tirdo` | Sign-in unavailable. Public site stays up |
| Keycloak Admin | HTTPS, server only | Portal BFF to Admin API | Users, groups, roles, sessions, clients, MFA. Service account. Browser never calls it | IAM screens fail. Content editing can continue if the CMS session is already held |
| Keycloak logout | HTTPS, RP-initiated and back-channel | Both ways | Ends local and participating application sessions | Local cookie is still cleared |
| OpenSearch | HTTP, internal | CMS writes. Web tier queries | Index name from configuration. Reindex requires `x-reindex-token` | Query falls back. Reindex without the token is rejected |
| MinIO | S3 API, internal | CMS | Bucket from configuration. Public URLs do not require the console | Upload fails. Existing pages remain |
| SMTP | SMTP | CMS and account mail | From, reply-to, and contact recipient from configuration | Record kept. Mail retried by operations |
| Matomo | HTTP, first-party proxy | Browser to site, site to Matomo | Beacon rate-limited | Pages render. Analytics gap is visible to operators |
| LIMS, CIAP, TeLTP, e-Office | HTTPS redirect | Browser, after the launch check | URL and required role on the e-service row | Tile is not Open. No request is sent to an empty host |
| Cache revalidation | HTTP | CMS or operator to `/api/revalidate` | Administrative token | Ignored if the token is absent |

There is no GePG, payment, or government-gateway integration in this phase. The SRS excludes payments.

Message format for contact and feedback is JSON from the browser to the BFF, then a CMS document. The BFF rejects a body that fails validation before the CMS is called.

External launch sequence:

```
 Portal or e-Services page
   -> GET /api/e-services/launch/{slug}
   -> session present?
   -> role on the catalogue row present?
   -> url configured?
   -> 302 to that url
   else -> refusal or request-access state, no outbound call
```

# 9. Performance and reliability design

| Concern | Design | SRS target |
|---|---|---|
| Page time | HTML is rendered on the server. Off-screen images are not required for first paint. Text responses are gzip-compressed at the edge | Home and a typical article should be under 3 seconds on the institutional network, excluding the visitor’s access link (NFR-PERF-01) |
| Search | Index query, not a full scan, when OpenSearch is up | Should return within 2 seconds for a typical query (NFR-PERF-02) |
| Media | Published files should be cached as immutable at the edge | NFR-PERF-04 |
| Capacity | One application node sized for at least 100 concurrent public readers | A higher figure needs a test before an event (NFR-PERF-05) |
| Availability | Health endpoints for the web tier and dependencies. Public target 99.5% of scheduled hours in a month, excluding announced maintenance | NFR-AVL-01, NFR-AVL-02 |
| Degradation | CMS down: fallback content. Search down: local results. Analytics down: pages still render. Identity down: reading continues, sign-in does not | Section 4.1.2 |
| Continuity | Nightly backup of both PostgreSQL databases, MariaDB, media, and configuration, with a checksum manifest. Search is rebuilt, not restored | RPO 24 hours. RTO 8 working hours for a single-host failure (NFR-DR-02) |
| Regression | Lighthouse budgets in the repository check performance changes | NFR-PERF-06 |

A second node and a load balancer are not part of the current production shape. They are the scale path if a capacity test shows the single host is insufficient. Session cookies would then need a shared session approach before a second web node is added. That change requires an SDD revision.

# 10. Deployment design

Environments:

| Environment | Purpose | Data |
|---|---|---|
| Development | Engineer workstation. Docker Desktop. Mail may be captured locally | Synthetic or copied non-production content |
| Test / CI | GitHub Actions: lint, type check, unit tests, end-to-end tests, accessibility scan, dependency and image scan | Ephemeral |
| Staging | Same container definition as production, on a TIRDO network | Masked or approved sample data. Identity and portal tests run here before a release that touches them (NFR-TEST-04) |
| Production | Linux host, public URL https://tirdo.or.tz | Live content and live identity |

Deployment workflow:

```
 Change --> CI (lint, types, unit, e2e, security scan)
              |
              +-- fail: no release
              |
           staging deploy from the same compose definition
              |
           smoke, identity, contact, feedback, portal grants
              |
           production: pull, rebuild the changed service, health check
              |
           TLS already terminated at Nginx
           content editors are not asked to redeploy for a content change
```

Hardware for production: one Linux server, container engine, about 8 GB RAM, disk for databases, media, and 14 days of local backups, plus an off-site copy. Public firewall openings are 80 and 443 only.

Installation is reproducible from the container definition, the environment template, and the deployment runbook (QR-01). First start serves public pages without hand-editing the database (QR-02). Go-live order is provision, content, TLS, security controls, smoke test, monitoring, restore drill, UAT, then cutover (QR-05).

Secrets are environment values: database passwords, Strapi keys, Keycloak admin, MinIO credentials, SMTP, Matomo token, reindex token, and the public URL. They rotate without a code change (NFR-SEC-11).

# 11. Maintenance and support

| Activity | Design |
|---|---|
| Monitoring | `/api/health` and `/api/healthz`. Container health checks. Uptime monitoring should alert ICT (NFR-AVL-03). |
| Logs | Container logs for Nginx, web, CMS, and Keycloak. Audit log for business actions. Analytics for visits. These three are not substitutes for each other. |
| Backup | Scheduled script. PostgreSQL dump of all databases, MariaDB dump, media archive, configuration archive, SHA-256 manifest. Local retention at least 14 days. Off-site copy. Restore drill before go-live and yearly (NFR-BKP, NFR-DR-03). |
| Patch | Platform patches should be monthly. A confirmed critical exposure should be patched within 7 days (NFR-OPS-02). |
| Content support | Editors use the admin manual. At least two editors and one publisher are trained before go-live. |
| Identity support | IAM procedures in the IAM guides. Lost MFA or a revoked session is an IAM-admin action. Secrets are not read back. |
| Incident path | User or monitor raises the fault to ICT. ICT classifies it as content, identity, or platform. Content defects are fixed in the CMS. Platform defects follow the deployment workflow. A suspected personal-data exposure is escalated to the Head of ICT the same day and is not handled as a routine content edit. |

```
 Alert or complaint
    -> ICT service desk
         -> content?     editor or publisher corrects and republishes
         -> identity?    IAM admin, then audit review
         -> platform?    operator, change via CI, restore if data is lost
         -> privacy?     Head of ICT the same day
```

Support contact for the public remains the institutional address in the SRS: info@tirdo.or.tz and the published telephone numbers. Those channels create contact records. They are not an administrator login.

# 12. Implementation, enforcement and review

The design in this SDD shall be implemented by the ICT development team and enforced by the Head of ICT, with oversight from the Director General on acceptance. Compliance is against this document, TIRDO/ICT/SRS/001, and eGA/EXT/APA/005.

A requirement is accepted only when the traceability matrix cites a test or a signed manual check (QR-04). User-department and ICT execute the UAT checklist together (QR-03). Residual risks accepted at go-live are written down, owned, and dated (QR-06).

This SDD is reviewed when any of the following changes: a public behaviour in the SRS, the identity flow, the data classification, an external system’s launch contract, the deployment topology, or the backup scope. The review updates the version table in section 13 and the traceability matrix in the same change.

# 13. Document control

| Version | Name | Document no. | Comment | Date |
|---|---|---|---|---|
| 1.0 | Systems Analyst, ICT Department, TIRDO | TIRDO/ICT/SDD/001 | Design baseline prepared from TIRDO/ICT/SRS/001 and the implemented architecture, using e-GA sample eGA/EXT/SAM/010 | 11 December 2026 |

| Template control | | | | |
|---|---|---|---|---|
| Version | Name | Document no. | Comment | Date |
| 1.0 | e-GA | eGA/EXT/SAM/010 | System Design Document sample | December 2025 |

*End of document TIRDO/ICT/SDD/001, Version 1.0.*
