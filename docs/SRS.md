# Software Requirements Specification

## TIRDO Public Website and Digital Services Portal

| | |
|---|---|
| **Institution** | Tanzania Industrial Research and Development Organization (TIRDO) |
| **Document title** | Software Requirements Specification — TIRDO Public Website and Digital Services Portal |
| **Document number** | TIRDO/ICT/SRS/001 |
| **Version** | 1.0 |
| **Status** | Draft for institutional approval |
| **Effective date** | 11 December 2026 |
| **Document owner** | Head of ICT, TIRDO |
| **Classification** | Official — internal |
| **Template basis** | e-Government Authority sample *Nyaraka ya Uainishaji wa Mahitaji ya Mfumo (SRS)*, document **eGA/EXT/SAM/011**, Version 1.1 — November 2025 |
| **Governing standard** | *Standards and Guidelines for Development, Acquisition, Operation and Maintenance of e-Government Applications*, **eGA/EXT/APA/005**, Version 3.0 — February 2026 |

This specification describes the system as designed and built. It is the requirements baseline for acceptance, operation, maintenance, and later change control. Implementation evidence is kept in [RTM.md](RTM.md).

---

## Document approval

| Role | Name | Signature | Date |
|---|---|---|---|
| Prepared by | Systems Analyst, ICT Department | | |
| Reviewed by | Head of ICT | | |
| Reviewed by | Head of the user department (Communications / Corporate Services) | | |
| Approved by | Director General, TIRDO | | |

A requirement in this document is baselined only after the approval row above is signed. Changes after approval follow the version-control table and e-GA change control for government applications.

## Version control

| Version | Date | Author | Description |
|---|---|---|---|
| 0.1 | 11 December 2026 | Systems Analyst, ICT | Working draft from the implemented website, portal, and e-GA standards |
| 1.0 | 11 December 2026 | Systems Analyst, ICT | Issued for review and approval |

## Distribution

| Copy | Holder |
|---|---|
| 1 | Director General |
| 2 | Head of ICT (document owner) |
| 3 | Communications / public relations |
| 4 | Internal audit (audit-trail and access-control sections) |
| 5 | e-GA project file, where the system is registered as a government application |

---

## 1. Introduction

### 1.1 Purpose

This Software Requirements Specification (SRS) states what the TIRDO website and digital services portal shall do, for whom, and under which constraints. It is written so that:

- management can confirm that the system serves TIRDO’s public mandate;
- designers and developers can build and change the system without inventing requirements;
- testers can derive acceptance tests;
- operators can run, back up, and recover the system;
- auditors and e-GA reviewers can see that business, security, privacy, interface, operations, and qualification requirements are documented.

**Intended audience:** Director General and heads of department; ICT (analysis, development, operations); content editors; internal audit; quality assurance; and e-GA reviewers.

### 1.2 Scope

**Product name:** TIRDO Public Website and Digital Services Portal (hereafter “the system”).

**Product identity**

| Item | Value |
|---|---|
| Organization | Tanzania Industrial Research and Development Organization |
| Legal basis | Established by Act of Parliament No. 5 of 1979 |
| Public address | Kimweri Avenue, Msasani, TIRDO Complex, P.O. Box 23235, Dar es Salaam |
| Public telephone | +255 22 2666034 / +255 22 2668822 |
| Public email | info@tirdo.or.tz |
| Production URL | https://tirdo.or.tz |
| Tagline | TIRDO for sustainable industrial development |

**The system shall:**

1. Publish TIRDO’s institutional information, research, services, technologies, news, events, documents, vacancies, and tenders in English and Kiswahili.
2. Let the public search the site, contact TIRDO, and submit stakeholder feedback and service ratings.
3. Publish the Customer Service Charter and aggregate service-feedback measures.
4. Provide a single sign-on entry (e-Services) to authorized internal and client systems, including the content portal.
5. Let authorized staff create, review, publish, and unpublish content, manage media and branding, and administer identity and access.
6. Keep a tamper-evident audit trail of administrative actions.
7. Meet the security, accessibility, privacy, performance, backup, and availability duties of a Tanzanian public institution.

**The system shall not:**

- Replace NIIMS, LIMS, CIAP, TeLTP, or e-Office. It authenticates the user and launches those systems when they are registered. Business processing inside those systems stays in those systems.
- Store public passwords or one-time-password secrets. Keycloak is the credential store.
- Provide a full stakeholder-relationship case system (assignment, SLA clocks, stakeholder database). Feedback capture, staff response, and public aggregates are in scope. A separate case system may consume this data later.
- Process payments.

**Objectives**

| ID | Objective |
|---|---|
| OBJ-01 | Give industry, researchers, and the public one authoritative source for TIRDO information. |
| OBJ-02 | Reduce dependence on a static site by letting staff publish without a developer. |
| OBJ-03 | Measure service delivery through the charter and feedback, without exposing personal submissions. |
| OBJ-04 | Give staff and clients one sign-on for TIRDO digital services. |
| OBJ-05 | Satisfy e-GA expectations for requirements, security, accessibility, audit, and operations. |

### 1.3 Definitions, acronyms, and abbreviations

| Term | Meaning |
|---|---|
| CIAP | Consultancy / industrial advisory system linked from the consultancy section |
| CMS | Content management system (Strapi), used by staff through the content portal |
| e-GA | e-Government Authority (Mamlaka ya Serikali Mtandao) |
| e-Service | An online system listed in the TIRDO catalogue and opened after sign-in |
| IAM | Identity and access management |
| LIMS / NIIMS | Laboratory / industrial information systems launched from the site |
| MFA | Multi-factor authentication |
| NFR | Non-functional requirement |
| OIDC | OpenID Connect |
| PKCE | Proof Key for Code Exchange |
| Portal | Staff content-management and IAM console at `/portal` |
| RPO / RTO | Recovery point objective / recovery time objective |
| RTM | Requirements traceability matrix ([RTM.md](RTM.md)) |
| SRS | This document |
| SSO | Single sign-on |
| TeLTP | Training system linked from the training section |
| TIRDO | Tanzania Industrial Research and Development Organization |
| WCAG | Web Content Accessibility Guidelines |

**Requirement keywords**

| Keyword | Meaning |
|---|---|
| **shall** | Mandatory. The system is not accepted if this is missing. |
| **should** | Desired. May be scheduled after the first production baseline if recorded in section 2.7. |
| **may** | Optional. Included only when it does not weaken a “shall”. |

Each requirement has a unique identifier (`FR-…`, `NFR-…`, `IR-…`, `DR-…`, `QR-…`) so it can be traced to design, test, and the RTM.

### 1.4 References

| ID | Document |
|---|---|
| REF-01 | e-GA, *Nyaraka ya Uainishaji wa Mahitaji ya Mfumo (SRS)*, eGA/EXT/SAM/011, Version 1.1, November 2025 |
| REF-02 | e-GA, *Standards and Guidelines for Development, Acquisition, Operation and Maintenance of e-Government Applications*, eGA/EXT/APA/005, Version 3.0, February 2026 |
| REF-03 | e-GA, *Government Software Applications Quality Assurance Guidelines and Checklist*, reviewed 24 May 2024 |
| REF-04 | e-GA, *e-Government Security Architecture — Standards and Guidelines* (application security, audit, and access control) |
| REF-05 | ISO/IEC 27001:2022 and ISO 9001:2015, as adopted by e-GA |
| REF-06 | W3C, Web Content Accessibility Guidelines (WCAG) 2.1 Level AA |
| REF-07 | Act of Parliament No. 5 of 1979 (establishment of TIRDO) |
| REF-08 | TIRDO ICT security policy and acceptable-use policy (institutional; to be cited by document number when approved) |
| REF-09 | Personal data protection obligations applicable to public institutions in the United Republic of Tanzania |
| REF-10 | Project records: [RTM.md](RTM.md), [SECURITY.md](SECURITY.md), [IAM.md](IAM.md), [BACKUP-DR.md](BACKUP-DR.md), [ACCESSIBILITY.md](ACCESSIBILITY.md), [UAT-CHECKLIST.md](UAT-CHECKLIST.md), [GO-LIVE.md](GO-LIVE.md) |

### 1.5 Overview

| Section | Contents |
|---|---|
| 2 | Context: users, environment, constraints, assumptions, and work deferred to a later release |
| 3 | Specific requirements: functions, interfaces, data, quality, security, privacy, operations, qualification |
| 4 | Traceability from objectives to requirements |
| Appendix A | Use-case catalogue |
| Appendix B | Outstanding issues for sign-off |

### 1.6 Document conventions

- Requirements are externally observable: a user, operator, or connected system can see the input and the result.
- This SRS does not mandate a brand of software except where TIRDO has already adopted it as a constraint (section 2.5).
- Screen layout may change. Behaviour described with “shall” may not.
- “Staff” means a person with a TIRDO realm account. “Public user” means anyone without that account.

---

## 2. Overall description

### 2.1 Product perspective

The system is TIRDO’s public front door and the staff console for content and identity. It is a web application. It is not an enterprise resource-planning system and it does not own laboratory, consultancy, or training transactions.

```
Public and staff browsers
        │
        ▼
   HTTPS edge (Nginx: TLS, headers, rate limits, optional WAF)
        │
        ├── Public website and BFF APIs (Next.js)
        │         │
        │         ├── Content API (Strapi) ── PostgreSQL
        │         │         └── media ── object storage (MinIO)
        │         ├── Search index (OpenSearch), rebuilt from content
        │         ├── Identity (Keycloak, realm tirdo)
        │         └── Analytics (Matomo, via first-party proxy)
        │
        └── Launch of registered systems (LIMS, CIAP, TeLTP, e-Office, others)
```

**Context diagram (actors and external systems)**

| Actor / system | Relationship |
|---|---|
| Public visitor | Reads the site, searches, contacts TIRDO, sends feedback, may request e-service access |
| Industry client | Same as public, plus sign-in to client systems they are allowed to open |
| TIRDO staff | Sign in once; open authorized systems and, if granted, the content portal |
| Content editor | Creates and submits content |
| Content reviewer / publisher | Reviews, publishes, and unpublishes content |
| Users and access administrator | Manages portal grants and, where authorized, IAM |
| Super administrator | Full portal and IAM administration |
| Keycloak | Stores users, credentials, sessions, roles, and MFA |
| SMTP service | Delivers contact, feedback, and password messages |
| LIMS, CIAP, TeLTP, e-Office, other e-services | External applications launched after authorization |
| Matomo | Receives privacy-conscious visit analytics |

If the content service is unavailable, the public site shall still render from the last published fallback content rather than show a blank page.

### 2.2 Product functions

| Area | What the user can do |
|---|---|
| Institutional presence | Home, about, mission and vision, structure, board, administration, partners, COMSATS, success stories |
| Organization | Departments and divisions, including research, engineering, ICT, finance, and human resources |
| Services | Research, energy auditing, feasibility studies, consultancy, laboratory, training |
| Research outputs | Projects, products, T-Hub, technology catalogue, Industrial Information Centre, publications |
| Media | News, events, gallery, documents |
| Opportunities | Vacancies and tenders, with open and closed states |
| Find and reach TIRDO | Global search, contact, feedback, charter, analytics summary, sitemap |
| Languages | English and Kiswahili for chrome and for content fields |
| e-Services | Catalogue, sign-in, role-based launch, single sign-out |
| Staff portal | Content editing, media, branding, users and grants, IAM, audit review |
| Governance | Audit trail, security headers, backups, accessibility, privacy and disclaimer pages |

### 2.3 User classes and characteristics

| Class | Frequency | Technical skill | Privileges |
|---|---|---|---|
| Public visitor | High | General web user, including mobile and assistive technology | Read public pages; submit contact and feedback |
| Industry client | Medium | General web user | Public rights, plus e-services matching their roles |
| Staff member | Daily | Office user | Sign-in; systems allowed by realm roles |
| Content editor | Several times a week | Trained on the portal manual | Create and edit assigned content; cannot publish if review is required |
| Reviewer / publisher | Several times a week | Trained | Approve, publish, unpublish |
| Portal user administrator | Occasional | Trained | Create portal users and assign content grants |
| IAM administrator | Occasional | ICT | Users, groups, roles, sessions, clients, IdPs, MFA policy |
| Super administrator | Rare | ICT | All portal and IAM functions |
| Operator | As scheduled | ICT operations | Deploy, back up, restore, monitor; no routine content editing |
| Auditor | Periodic | Reads reports | Verify the audit chain; no content editing by default |

The public site shall be usable without training. Staff functions shall be covered by [ADMIN-MANUAL.md](ADMIN-MANUAL.md) and [USER-MANUAL.md](USER-MANUAL.md).

### 2.4 Operating environment

| Item | Requirement |
|---|---|
| Clients | Current versions of Chrome, Edge, Firefox, and Safari on desktop and on a phone-width viewport |
| Network | Public site on 80/443 only. Admin consoles (CMS, Keycloak, MinIO, Matomo, search dashboards) reachable only from trusted networks |
| Server | Linux host, container runtime, about 8 GB RAM for the full stack |
| Data location | Content, identity, media, and analytics databases hosted for TIRDO. Production data shall not depend on a developer workstation |
| Time | Timestamps in a defined institutional zone and stored so audit order is unambiguous |
| Language of the software | User-visible public text in English and Kiswahili. Operator logs may be English |

### 2.5 Design and implementation constraints

These constraints are imposed by TIRDO’s adopted architecture and by government rules. They are not suggestions for a future redesign.

| ID | Constraint |
|---|---|
| CON-01 | The public site shall be a server-rendered web application behind a reverse proxy. |
| CON-02 | Structured content shall be managed in the CMS and stored in PostgreSQL. Uploaded files shall be stored in object storage. |
| CON-03 | Authentication shall use the `tirdo` Keycloak realm. The browser shall not call the Keycloak Admin API. |
| CON-04 | Public sign-in shall use OpenID Connect authorization code with PKCE. Session tokens shall be held in HTTP-only cookies, not in page scripts. |
| CON-05 | Search shall use the OpenSearch index fed from published content, with a local fallback if the index is down. |
| CON-06 | The system shall follow e-GA application standards (REF-02) and WCAG 2.1 AA (REF-06). |
| CON-07 | Secrets shall live in the environment or a secret store, never in source control. |
| CON-08 | Brand colours are TIRDO blue `#2d4a84` and gold `#e8a33d`, with the national emblem and TIRDO logo. |
| CON-09 | A separate NestJS application service is out of scope (see architecture decision 0002). Business APIs live in the web application and the CMS. |

### 2.6 Assumptions and dependencies

| ID | Assumption or dependency | If it changes |
|---|---|---|
| ASM-01 | TIRDO owns the content that is published and has the right to publish it. | Unpublished or infringing items must be removed by editors. |
| ASM-02 | Production DNS for tirdo.or.tz points at this system. | The public URL and OIDC redirect URIs must be updated together. |
| ASM-03 | An SMTP service accepts mail from the system. | Contact, feedback, and password mail will not arrive until SMTP works. |
| ASM-04 | LIMS, CIAP, TeLTP, and e-Office expose their own URLs and, where SSO is required, clients in the `tirdo` realm. | Until a URL is configured, the catalogue shall not present a dead link; it shall send the user to e-Services or show a request-access state. |
| ASM-05 | Editors will load approved Kiswahili text. The software supports both languages; translation is an editorial task. | Pages fall back to English for any missing Kiswahili field. |
| ASM-06 | Keycloak remains available for sign-in. | Public reading continues. Sign-in and the portal do not. |
| ASM-07 | Institutional policies in REF-08 exist or will be approved. | Security requirements in this SRS still apply. |
| ASM-08 | Independent VAPT is commissioned before production go-live. | Go-live should wait (section 3.9). |

### 2.7 Apportioning of requirements

The following are specified but are not fully operational until the named condition is met. They remain requirements; they are not dropped.

| Item | Condition to close |
|---|---|
| Production TLS with an institutional certificate and HTTP-to-HTTPS redirect | Hosting and certificate are in place ([TLS.md](TLS.md)) |
| Enforced content-security policy (today report-only) | Violation review, then enforce |
| Web application firewall in blocking mode | Detection review, then blocking ([WAF.md](WAF.md)) |
| MFA required for privileged accounts | Enrolment on the production realm ([MFA.md](MFA.md)) |
| Full Kiswahili body content | Editors publish translations ([I18N.md](I18N.md)) |
| Independent penetration test | Contracted VAPT and remediation |
| Tested production restore | Drill recorded against [BACKUP-DR.md](BACKUP-DR.md) |
| Malware scanning of uploads | Scanner selected and wired before public serving |
| Stakeholder case management (assignment, SLA workflow) | Separate system; this site only supplies feedback records |
| Locale-prefixed URLs | Phase II of internationalization; cookie-based language is the current requirement |

---

## 3. Specific requirements

### 3.1 Functional requirements

#### 3.1.1 Public information (FR-HOME, FR-ABOUT, FR-DEPT)

| ID | Statement | Priority |
|---|---|---|
| FR-HOME-01 | The system shall present a home page with the institutional identity, a hero area, quick access to major services, and current news. | Shall |
| FR-HOME-02 | The system shall show the national emblem, the TIRDO logo, and the tagline supplied by the site brand record. | Shall |
| FR-HOME-03 | The system shall provide primary navigation for Home, About, Our Work, Departments, Services, Research and Innovation, Media Centre, Analytics, and Contact, including the documented child links. | Shall |
| FR-HOME-04 | The system shall provide a footer with contact details, quick links, related institutions, and e-service links. | Shall |
| FR-ABOUT-01 | The system shall publish mission and vision, organization structure, board of directors, administration, success stories, the COMSATS centre, and partners. | Shall |
| FR-ABOUT-02 | Leadership profiles shall show name, role, and photograph where one has been published. | Shall |
| FR-DEPT-01 | The system shall list departments and their divisions and shall open a department page for each published department. | Shall |
| FR-DEPT-02 | Department pages shall describe the unit and its sections, including industrial research, engineering development, ICT and technology, finance, and human resources and administration. | Shall |

#### 3.1.2 Services and research outputs (FR-SERV, FR-LAB, FR-CON, FR-TRN, FR-RES, FR-TECH, FR-PUB)

| ID | Statement | Priority |
|---|---|---|
| FR-SERV-01 | The system shall publish a services catalogue covering research, energy auditing, feasibility studies, consultancy and advisory, laboratory services, and training. | Shall |
| FR-SERV-02 | Each service page shall describe the service and shall offer a way to request it or to open the related e-service. | Shall |
| FR-LAB-01 | The laboratory section shall describe laboratory services and shall link to LIMS when a production URL is configured, otherwise to e-Services. | Shall |
| FR-CON-01 | The consultancy section shall describe advisory services and shall link to CIAP under the same rule as FR-LAB-01. | Shall |
| FR-TRN-01 | The training section shall describe training and shall link to TeLTP under the same rule as FR-LAB-01. | Shall |
| FR-RES-01 | The system shall list research projects and shall allow the reader to filter them by research area. | Shall |
| FR-RES-02 | The system shall present T-Hub, research products, and the Industrial Information Centre as distinct public pages. | Shall |
| FR-TECH-01 | The system shall publish a technology catalogue and a detail page for each technology. | Shall |
| FR-PUB-01 | The system shall list publications with bibliographic metadata and a detail page. | Shall |
| FR-PUB-02 | Where a file is attached, the reader shall be able to open or download it. | Shall |

#### 3.1.3 Media, vacancies, and tenders (FR-NEWS, FR-CAR, FR-TEN)

| ID | Statement | Priority |
|---|---|---|
| FR-NEWS-01 | The system shall list news articles and a detail page for each published article. | Shall |
| FR-NEWS-02 | The system shall list events and a detail page for each published event. | Shall |
| FR-NEWS-03 | The system shall publish a gallery and a documents library. | Shall |
| FR-CAR-01 | The system shall list vacancies with a category and a closing state. | Shall |
| FR-CAR-02 | A vacancy whose closing date has passed shall be shown as closed and shall not be advertised as open. | Shall |
| FR-TEN-01 | The system shall list tenders with the same open and closed rule as vacancies. | Shall |
| FR-TEN-02 | Tender and vacancy notices shall be editable by authorized staff without a code change. | Shall |

#### 3.1.4 Search, contact, feedback, and charter (FR-SEARCH, FR-CONTACT, FR-FEEDBACK, FR-CHARTER)

| ID | Statement | Priority |
|---|---|---|
| FR-SEARCH-01 | The system shall provide one search across published public content. | Shall |
| FR-SEARCH-02 | Search shall return matching titles and excerpts and shall link to the public page. | Shall |
| FR-SEARCH-03 | Search should offer suggestions and facets (type of content). | Should |
| FR-SEARCH-04 | Highlighted excerpts shall be rendered as text, not as executable markup. | Shall |
| FR-CONTACT-01 | The system shall provide a contact page with the physical address, telephone, email, and an enquiry form. | Shall |
| FR-CONTACT-02 | The enquiry form shall require a name, a valid email address, and a message, and shall reject empty or malformed submissions. | Shall |
| FR-CONTACT-03 | The system shall store the enquiry for staff and shall email the configured recipient. | Shall |
| FR-CONTACT-04 | The form shall include a hidden anti-automation field and shall rate-limit submissions. | Shall |
| FR-FEEDBACK-01 | A stakeholder shall be able to submit feedback with name, email, optional organization, service area, type (compliment, complaint, suggestion, or enquiry), a rating from 1 to 5, subject, and message. | Shall |
| FR-FEEDBACK-02 | Individual feedback shall be visible only to authorized staff. The public analytics page shall show aggregates only (count, average rating, totals by type) and shall not show names, emails, or message text. | Shall |
| FR-FEEDBACK-03 | Staff shall be able to record a response and mark the item handled. | Shall |
| FR-FEEDBACK-04 | Service and section pages shall offer a route to rate the service. | Shall |
| FR-CHARTER-01 | The system shall publish the Customer Service Charter, including service standards, turnaround commitments, and client rights and responsibilities. | Shall |
| FR-CHARTER-02 | Authorized staff shall be able to edit the charter in the CMS without a code change. If the CMS record is empty, the system shall show the approved fallback text. | Shall |

#### 3.1.5 Language, legal pages, and findability (FR-I18N)

| ID | Statement | Priority |
|---|---|---|
| FR-I18N-01 | The visitor shall be able to switch the interface between English and Kiswahili, and the choice shall persist for the browser. | Shall |
| FR-I18N-02 | Content fields shall be stored per language. A missing Kiswahili field shall fall back to English. | Shall |
| FR-I18N-03 | The system shall publish a privacy notice and a disclaimer. | Shall |
| FR-I18N-04 | The system shall publish a human-readable sitemap and machine-readable `sitemap.xml` and `robots.txt`. | Shall |
| FR-I18N-05 | Each public page shall have a unique title and a canonical URL. | Shall |

#### 3.1.6 Identity and e-Services (FR-AUTH)

| ID | Statement | Priority |
|---|---|---|
| FR-AUTH-01 | A user shall sign in through the institutional identity provider. The public client shall use authorization code with PKCE. | Shall |
| FR-AUTH-02 | After sign-in, the system shall establish a server-side session and shall not expose access tokens to page scripts. | Shall |
| FR-AUTH-03 | The user shall be able to sign out. Sign-out shall end the local session and shall start provider logout so that connected applications that honour back-channel logout also end. | Shall |
| FR-AUTH-04 | The e-Services page shall list systems marked for public display, grouped by category, with a state of Open or a non-dead alternative (request access or return to the hub). | Shall |
| FR-AUTH-05 | Opening a system shall check the user’s roles and shall redirect only if the user is allowed. | Shall |
| FR-AUTH-06 | Content management, when launched from e-Services, shall reuse the existing identity session and shall not ask for a second password. | Shall |
| FR-AUTH-07 | A user shall be able to open their profile and change their password through the identity provider’s rules. | Shall |
| FR-AUTH-08 | A forgotten-password request shall not reveal whether the email address exists. | Shall |
| FR-AUTH-09 | The system shall not store passwords or OTP seeds. | Shall |
| FR-AUTH-10 | Users may sign in with email. Newly created IAM users shall use email as the username. | Shall |

#### 3.1.7 Content portal (FR-CMS)

| ID | Statement | Priority |
|---|---|---|
| FR-CMS-01 | Authorized staff shall manage articles, events, pages, departments, services, projects, publications, technologies, vacancies, tenders, partners, leaders, e-service links, the charter, and site brand from the portal. | Shall |
| FR-CMS-02 | Content shall support draft and published states except types that are operational records (feedback, contact messages, audit). | Shall |
| FR-CMS-03 | Publishing and unpublishing shall be limited to roles that hold that grant. | Shall |
| FR-CMS-04 | A content review record shall support submit, approve, and reject before publication where the desk requires review. | Shall |
| FR-CMS-05 | Editors shall upload images and documents. SVG upload shall be rejected. | Shall |
| FR-CMS-06 | Branding (logo, emblem, hero, tagline, welcome text) shall be editable by a user who holds the brand grant, and the public site shall use the published brand. | Shall |
| FR-CMS-07 | Portal write requests shall be accepted only from the same site origin. | Shall |
| FR-CMS-08 | The direct CMS administration console shall remain available to ICT on a trusted network and shall not be the path offered to ordinary editors. | Shall |

#### 3.1.8 Identity administration (FR-IAM)

| ID | Statement | Priority |
|---|---|---|
| FR-IAM-01 | Super administrators and users-and-access administrators shall manage users, groups, roles, sessions, identity providers, client applications, session policies, and MFA policy from the portal. | Shall |
| FR-IAM-02 | Client secrets shall be shown once, at creation or rotation, and shall not be displayed again. | Shall |
| FR-IAM-03 | Administrators shall be able to require MFA enrolment and to remove a factor or revoke sessions. They shall not be able to read OTP secrets. | Shall |
| FR-IAM-04 | Registering a client shall not by itself mean the external system is integrated. A production URL and a tested login are still required. | Shall |
| FR-IAM-05 | Portal user administration shall create accounts and assign content grants (which collections a person may edit). | Shall |

#### 3.1.9 Audit (FR-AUD)

| ID | Statement | Priority |
|---|---|---|
| FR-AUD-01 | The system shall append an audit record for content publication changes, portal administration, IAM administration, and sign-in outcomes that the catalogue defines. | Shall |
| FR-AUD-02 | Audit records shall be append-only. Editors shall not update or delete them through the portal. | Shall |
| FR-AUD-03 | Each record shall be chained so that tampering is detectable, and an authorized operator shall be able to verify the chain. | Shall |
| FR-AUD-04 | Authorized auditors shall be able to read and filter the audit trail. | Shall |
| FR-AUD-05 | The catalogue of event types shall be maintained in [security/AUDIT_EVENT_CATALOG.md](security/AUDIT_EVENT_CATALOG.md). | Shall |

#### 3.1.10 Analytics (FR-ANL)

| ID | Statement | Priority |
|---|---|---|
| FR-ANL-01 | The system shall collect visit analytics through a first-party path so that the browser talks to the TIRDO site, which forwards to Matomo. | Shall |
| FR-ANL-02 | The public analytics page shall show institutional visit measures and the aggregate feedback panel from FR-FEEDBACK-02. | Shall |
| FR-ANL-03 | Analytics shall not be a substitute for the audit trail. | Shall |

### 3.2 External interface requirements

#### 3.2.1 User interface (IR-UI)

| ID | Statement | Priority |
|---|---|---|
| IR-UI-01 | Public pages shall be readable on a desktop width and on a phone width without horizontal scrolling of the main content. | Shall |
| IR-UI-02 | Interactive controls shall have visible labels. Colour shall not be the only means of conveying state. | Shall |
| IR-UI-03 | Focus shall be visible, and the site shall respect the user’s reduced-motion preference. | Shall |
| IR-UI-04 | Language, navigation, and search shall be reachable from every public page. | Shall |
| IR-UI-05 | Errors on forms shall be written next to the field in plain language and shall not rely on colour alone. | Shall |
| IR-UI-06 | The portal shall group content, media, users, IAM, and audit so that a person sees only the areas their grants allow. | Shall |

#### 3.2.2 Software interfaces (IR-SW)

| ID | Interface | Requirement |
|---|---|---|
| IR-SW-01 | CMS content API | The public site shall read published content over the server-side API. Drafts shall not appear on the public site. |
| IR-SW-02 | Identity provider | Login, logout, token, and back-channel logout as in FR-AUTH. Admin operations only from the server. |
| IR-SW-03 | Search | Published content shall be indexed on create and update. Reindex shall require an administrative token. |
| IR-SW-04 | Object storage | Media URLs served to the public shall not require the storage console. |
| IR-SW-05 | Mail | Contact and feedback notifications and account mail shall be sent through the configured SMTP service. |
| IR-SW-06 | Analytics | The beacon shall be rate-limited and proxied. |
| IR-SW-07 | External e-services | Launch shall be an authorized redirect to the registered URL. The system shall not scrape or impersonate those applications. |

#### 3.2.3 Hardware and communications interfaces (IR-HW, IR-COM)

| ID | Statement | Priority |
|---|---|---|
| IR-HW-01 | No special client hardware shall be required beyond a device that runs a supported browser. | Shall |
| IR-COM-01 | All public traffic shall enter through the reverse proxy on ports 80 and 443. | Shall |
| IR-COM-02 | Port 80 shall redirect to HTTPS once the production certificate is installed. | Shall |
| IR-COM-03 | Administrative ports shall not be published on the open internet. | Shall |
| IR-COM-04 | The system should sit behind the institutional firewall. | Should |

### 3.3 Data requirements (DR)

| ID | Statement | Priority |
|---|---|---|
| DR-01 | The CMS shall hold the collections listed in FR-CMS-01 plus contact messages, feedback, portal grants, content reviews, and audit logs. | Shall |
| DR-02 | Identity data (credentials, sessions, roles, OTP materials) shall be stored only in the identity provider’s database. | Shall |
| DR-03 | Personal data in contact and feedback records shall be collected for the stated purpose, kept only as long as the institutional retention schedule requires, and shall not be shown on public pages. | Shall |
| DR-04 | Published content shall be the source for search. The search index may be deleted and rebuilt. | Shall |
| DR-05 | Media metadata shall point at object storage. Loss of the database without the media store, or the reverse, is not a complete restore. | Shall |
| DR-06 | A vacancy or tender shall store a closing date. Open state is derived from that date and shall not be a free-text claim that can contradict the date. | Shall |
| DR-07 | Feedback rating shall be an integer from 1 to 5. Feedback type shall be one of compliment, complaint, suggestion, or enquiry. | Shall |
| DR-08 | Audit storage shall grow with use. Operators shall monitor volume. Retention and integrity rules are in [security/AUDIT_RETENTION_AND_INTEGRITY.md](security/AUDIT_RETENTION_AND_INTEGRITY.md). | Shall |
| DR-09 | Estimated initial store: content and identity databases under 20 GB in year one, media under 100 GB, analytics under 20 GB, excluding backups. These figures shall be reviewed after six production months. | Shall |

### 3.4 Performance and capacity (NFR-PERF)

| ID | Statement | Priority |
|---|---|---|
| NFR-PERF-01 | A cached public page should reach the browser in under 3 seconds on the institutional network for the home page and a typical article, excluding the visitor’s access network. | Should |
| NFR-PERF-02 | Search results should return within 2 seconds for a typical query against the production index. | Should |
| NFR-PERF-03 | Public pages shall be rendered on the server and images shall be loaded so that off-screen media does not block first view. | Shall |
| NFR-PERF-04 | Published media should be cached as immutable at the edge. | Should |
| NFR-PERF-05 | The system shall support at least 100 concurrent public readers without error under the hosting size in section 2.4. A higher target requires a capacity test before a campaign or event. | Shall |
| NFR-PERF-06 | Lighthouse budgets in the repository shall be the regression check for performance work. | Should |

### 3.5 Safety (NFR-SAF)

The system does not control industrial plant, laboratory instruments, or clinical devices.

| ID | Statement | Priority |
|---|---|---|
| NFR-SAF-01 | The system shall not be used as a control interface for laboratory equipment or pilot plants. | Shall |
| NFR-SAF-02 | Published technical information shall be identifiable as information. It shall not be presented as an instruction that overrides a laboratory or plant procedure. | Shall |
| NFR-SAF-03 | Failure of the website shall not stop laboratory, finance, or e-office systems except where those systems depend on this identity provider. Identity-provider recovery is part of the disaster-recovery runbook. | Shall |

### 3.6 Security, privacy, and information protection (NFR-SEC, NFR-TLS, NFR-MFA, NFR-WAF)

| ID | Statement | Priority |
|---|---|---|
| NFR-SEC-01 | The edge shall send `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, and, once HTTPS is live, `Strict-Transport-Security`. | Shall |
| NFR-SEC-02 | The edge shall hide the proxy version and shall refuse requests for dotfiles and environment files. | Shall |
| NFR-SEC-03 | The edge shall rate-limit API calls, contact submissions, and the analytics beacon, and shall cap connections per address. | Shall |
| NFR-SEC-04 | A content-security policy shall be present. It should be enforced after the report-only period in section 2.7. | Shall / Should |
| NFR-TLS-01 | Production shall be served only over TLS with a publicly trusted certificate. Cookies that carry a session shall be Secure, HTTP-only, and SameSite as appropriate to the flow. | Shall |
| NFR-SEC-05 | Reindex and cache-revalidation endpoints shall require a secret token. | Shall |
| NFR-SEC-06 | Portal actions that change data shall check the caller’s grant on the server for every request. Hiding a menu is not sufficient. | Shall |
| NFR-SEC-07 | Administrative accounts shall use MFA before production go-live. MFA for all staff should follow. | Shall / Should |
| NFR-SEC-08 | Failed and successful authentication events that the catalogue lists shall be auditable. | Shall |
| NFR-SEC-09 | Dependency and image vulnerability scans shall run in continuous integration. High and critical findings shall be triaged before release. | Shall |
| NFR-WAF-01 | A web application firewall based on a maintained rule set should protect the public proxy. Detection mode may precede blocking. | Should |
| NFR-SEC-10 | Uploaded files should be scanned for malware before they are served. | Should |
| NFR-SEC-11 | Secrets shall be rotatable without a code change. Backups that contain secrets shall be access-controlled. | Shall |
| NFR-SEC-12 | An independent vulnerability assessment and penetration test shall be completed and material findings remediated before go-live. | Shall |
| NFR-PRI-01 | The privacy notice shall state what is collected (enquiries, feedback, account data, analytics), why, and how to ask a question. | Shall |
| NFR-PRI-02 | Public pages shall not embed enquiry text, feedback text, or email addresses submitted by users. | Shall |
| NFR-PRI-03 | Analytics shall be operated as a first-party service under TIRDO’s control. | Shall |
| NFR-PRI-04 | Staff shall see personal data only when their role requires it to answer the person or to administer an account. | Shall |

### 3.7 Software quality attributes

| ID | Attribute | Statement |
|---|---|---|
| NFR-ACC-01 | Accessibility | Public pages shall conform to WCAG 2.1 Level AA. Automated checks shall report no violations on the pages in the accessibility suite. |
| NFR-ACC-02 | Accessibility | A manual keyboard pass of the home page, search, contact, and one content page shall be part of acceptance. |
| NFR-SEO-01 | Findability | Indexable public pages shall be listed in the sitemap and shall not be blocked by robots rules except drafts and the portal. |
| NFR-AVL-01 | Availability | The public site should be available 99.5% of scheduled hours in a month, excluding announced maintenance. |
| NFR-AVL-02 | Availability | Health endpoints shall report the web application and its critical dependencies. |
| NFR-AVL-03 | Availability | Operators should run uptime monitoring and alerting. |
| NFR-I18N-01 | Language quality | A missing translation shall not break the page (see FR-I18N-02). |
| NFR-MAI-01 | Maintainability | Content changes that do not change the information architecture shall not require a software release. |
| NFR-MAI-02 | Maintainability | A change to behaviour shall update this SRS or a recorded change request, and the RTM row that traces it. |

### 3.8 Operations, backup, and maintenance (NFR-BKP, NFR-DR)

| ID | Statement | Priority |
|---|---|---|
| NFR-BKP-01 | A scheduled backup shall include both databases (content and identity), the analytics database, the media store, and the configuration needed to rebuild the stack. | Shall |
| NFR-BKP-02 | Each backup shall have a checksum manifest. | Shall |
| NFR-BKP-03 | Local backups should be retained for at least 14 days, and a copy should be sent off the production host. | Should |
| NFR-BKP-04 | Backup copies shall be protected as confidential because they contain personal data and secrets. | Shall |
| NFR-DR-01 | The search index shall be recoverable by reindex from content and need not be in the backup set. | Shall |
| NFR-DR-02 | Recovery point objective for content and identity shall be 24 hours. Recovery time objective shall be 8 working hours after the decision to restore, for a single-host failure. | Shall |
| NFR-DR-03 | A restore drill shall be run before go-live and at least once a year, and the result shall be recorded. | Shall |
| NFR-OPS-01 | Deployment, TLS, monitoring, and the go-live order shall follow the runbooks named in section 1.4. | Shall |
| NFR-OPS-02 | Security patches for the platform should be applied at least monthly, and critical patches within 7 days of a confirmed exposure. | Should |
| NFR-OPS-03 | Editors shall be given the admin manual. Public users shall be given the user manual. Both shall be updated when behaviour that a reader can see has changed. | Shall |

### 3.9 Installation, acceptance, and qualification (QR)

| ID | Statement | Priority |
|---|---|---|
| QR-01 | Installation shall be reproducible from the container definition, environment template, and [DEPLOYMENT.md](DEPLOYMENT.md). | Shall |
| QR-02 | First start shall not require hand-editing of the database to serve public pages. | Shall |
| QR-03 | Acceptance shall use [UAT-CHECKLIST.md](UAT-CHECKLIST.md), executed by the user department and ICT together. | Shall |
| QR-04 | A requirement is accepted only when its RTM verification column cites a test or a signed manual check. | Shall |
| QR-05 | Go-live shall follow [GO-LIVE.md](GO-LIVE.md): provision, content, TLS, security controls, smoke test, monitoring, restore drill, UAT, then cutover. | Shall |
| QR-06 | Residual risks accepted at go-live shall be written down, owned, and dated. Silent exceptions are not acceptance. | Shall |

### 3.10 Testing requirements (NFR-TEST)

| ID | Statement | Priority |
|---|---|---|
| NFR-TEST-01 | Unit tests shall cover business rules that are easy to get wrong, including vacancy and tender closure, locale fallback, and search document assembly. | Shall |
| NFR-TEST-02 | End-to-end tests shall cover the public routes named in the RTM, including an accessibility scan. | Shall |
| NFR-TEST-03 | The audit-chain verifier shall have an automated test. | Shall |
| NFR-TEST-04 | Identity, contact, feedback, and portal authorization shall be tested on a staging copy before each production release that touches them. | Shall |
| NFR-TEST-05 | Continuous integration shall run lint, type check, unit tests, end-to-end tests, and the security scan on each proposed change. | Shall |

### 3.11 Business rules (BR)

| ID | Rule |
|---|---|
| BR-01 | Only published content is public. |
| BR-02 | A closed vacancy or tender stays visible as history and is not labelled open. |
| BR-03 | Feedback aggregates are public. Feedback records are not. |
| BR-04 | An e-service tile never points at an empty or unknown host. |
| BR-05 | A user’s grants, not their job title, decide what they can change. |
| BR-06 | English is the fallback language when Kiswahili text is absent. |
| BR-07 | The charter on the site is the charter staff last published, or the approved fallback if they have not published one. |
| BR-08 | Signing out of TIRDO Web is a sign-out of the institutional session, not only of one tab. |

### 3.12 User documentation and training

| ID | Statement | Priority |
|---|---|---|
| QR-DOC-01 | [USER-MANUAL.md](USER-MANUAL.md) shall describe public tasks: browse, search, language, contact, feedback, careers, tenders, and e-services sign-in. | Shall |
| QR-DOC-02 | [ADMIN-MANUAL.md](ADMIN-MANUAL.md) shall describe editing, review, publishing, media, branding, and user grants. | Shall |
| QR-DOC-03 | ICT shall train at least two editors and one publisher before go-live, and shall record attendance. | Shall |
| QR-DOC-04 | IAM procedures shall follow [IAM.md](IAM.md) and [IAM-INTEGRATION.md](IAM-INTEGRATION.md). | Shall |

---

## 4. Traceability

| Objective | Requirements |
|---|---|
| OBJ-01 Authoritative public information | FR-HOME, FR-ABOUT, FR-DEPT, FR-SERV, FR-RES, FR-PUB, FR-NEWS, FR-TECH, FR-I18N, FR-SEARCH |
| OBJ-02 Staff can publish | FR-CMS, BR-01, NFR-MAI-01, QR-DOC-02 |
| OBJ-03 Measure service delivery | FR-FEEDBACK, FR-CHARTER, FR-ANL, BR-03 |
| OBJ-04 One sign-on | FR-AUTH, FR-IAM, BR-04, BR-08 |
| OBJ-05 e-GA duties | NFR-SEC, NFR-TLS, NFR-ACC, NFR-BKP, NFR-DR, FR-AUD, QR-01–QR-06, REF-02 |

The living map from each requirement group to code and tests is [RTM.md](RTM.md). When a requirement in this SRS changes, the author shall update the RTM in the same change.

---

## Appendix A — Use-case catalogue

| ID | Use case | Actor | Outcome |
|---|---|---|---|
| UC-01 | Read a department or service | Public visitor | Published page in the selected language |
| UC-02 | Search | Public visitor | Result list linking to published items |
| UC-03 | Send an enquiry | Public visitor | Stored message and email to the recipient, or a validation error |
| UC-04 | Rate a service | Stakeholder | Stored private feedback; aggregates update |
| UC-05 | Read the charter | Public visitor | Current standards and a path to feedback |
| UC-06 | Apply information for a job or tender | Public visitor | Open notices distinguishable from closed ones |
| UC-07 | Sign in and open a system | Client or staff | Authorized redirect, or a refusal |
| UC-08 | Sign out | Signed-in user | Local session and identity session ended |
| UC-09 | Publish a news article | Editor, then publisher | Draft, review, published page, search index updated, audit record written |
| UC-10 | Correct the homepage brand | Brand editor | Public header and hero use the new brand |
| UC-11 | Add a portal user | User administrator | Person can edit only the granted collections |
| UC-12 | Revoke sessions | IAM administrator | User must sign in again |
| UC-13 | Verify the audit chain | Auditor | Chain reported intact or a break identified |
| UC-14 | Restore the service | Operator | Content, identity, and media recovered inside the RPO/RTO |

## Appendix B — Issues to close before approval

| ID | Issue | Owner | Needed for |
|---|---|---|---|
| ISS-01 | Names and signatures on the approval block | Head of ICT | Baseline |
| ISS-02 | Document numbers of the TIRDO ICT security policy and acceptable-use policy | Head of ICT | REF-08 |
| ISS-03 | Confirm retention periods for contact messages, feedback, audit, and analytics | Records / legal and ICT | DR-03, DR-08 |
| ISS-04 | Confirm production hosting site and certificate owner | Head of ICT | NFR-TLS-01 |
| ISS-05 | Confirm which e-services are in the first production catalogue and their URLs | Service owners | FR-AUTH-04, ASM-04 |
| ISS-06 | Commission VAPT and the restore drill | Head of ICT | NFR-SEC-12, NFR-DR-03 |
| ISS-07 | Name the two editors and one publisher for training | User department | QR-DOC-03 |

---

*End of document TIRDO/ICT/SRS/001, Version 1.0.*
