# TIRDO Public Website and Digital Services Portal

## SOURCE CODE DOCUMENTATION

| | |
|---|---|
| **Institution** | Tanzania Industrial Research and Development Organization (TIRDO) |
| **Document title** | Source Code Documentation — TIRDO Public Website and Digital Services Portal |
| **Document number** | TIRDO/ICT/SCD/001 |
| **Version** | 1.0 |
| **Status** | Draft for institutional approval |
| **Effective date** | 11 December 2026 |
| **Document owner** | Head of ICT, TIRDO |
| **Classification** | GC2: TIRDO Restricted |
| **Governing standard** | e-GA, *Standards and Guidelines for Development, Acquisition, Operation and Maintenance of e-Government Applications*, **eGA/EXT/APA/005**, Version 3.0, February 2026, section 2.2.2.4 (source code management, documentation, storage, and access) |
| **Requirements baseline** | TIRDO/ICT/SRS/001 |
| **Design baseline** | TIRDO/ICT/SDD/001 |

## Approval

| Role | Name | Job title | Signature | Date |
|---|---|---|---|---|
| Prepared by | | Systems Analyst, ICT Department | | |
| Reviewed by | | Head of ICT | | |
| Approved by | | Director General, TIRDO | | |

This document tells a maintainer where the code lives, how it is named, how it is built, which third-party software it uses, and how a bad release is rolled back. Behaviour and architecture remain in the SRS and the SDD. When code changes, this document is updated in the same change.

# 1. Introduction

## 1.1. Purpose

The source is the authoritative implementation of the TIRDO public website, content portal, and e-Services sign-on. This document records the repository layout, coding rules, module map, dependencies, security rules in the code, the test entry points, and the change and rollback procedure.

It is written for developers, the Head of ICT, database and security officers, and the team that will maintain the system after handover. Management uses it to confirm that the Government, through TIRDO, can read, modify, build, and retain the code.

## 1.2. Ownership and form

Under eGA/EXT/APA/005, source delivered for a public institution is owned by the Government through that institution and is kept in a form that can be reviewed and modified. This repository is that form.

i. Application code is TypeScript, JavaScript, JSON, CSS, shell, and PowerShell. It is not delivered only as a compiled binary.
ii. Container images are built from the Dockerfiles in this repository, except the third-party images named in section 8.
iii. There is no `LICENSE` file at the repository root. Ownership of TIRDO-written code is institutional. Third-party packages keep the licences named by their publishers.
iv. Secrets are not source. They belong in the environment file, which is not committed.

## 1.3. Related documents

| Document | Use it for |
|---|---|
| TIRDO/ICT/SRS/001 | What the system shall do |
| TIRDO/ICT/SDD/001 | How the components are designed |
| `README.md` | Short build and run overview |
| `docs/DEPLOYMENT.md` | Host, ports, and first start |
| `docs/API.md` | HTTP interface notes |
| `docs/TESTING.md` | How to run tests |
| `docs/RTM.md` | Which code satisfies which requirement |

# 2. Repository access and version control

| Rule | Practice |
|---|---|
| Store | One Git repository for the website, CMS customisation, proxy, identity realm, and scripts. Host it on infrastructure approved for Government source. |
| Secrets | Never commit `.env`, private keys, database passwords, client secrets, or backup archives. `.env.example` holds names only. |
| Branches | `main` is the release line. Work is done on a short-lived branch and merged after review. Do not commit straight to `main` for a production change. |
| Separation | A production host runs a reviewed tag or commit from `main`. A developer workstation is not the production copy. |
| History | Git is the change log. Do not squash away the reason for a fix that will be audited. |
| Access | Write access is limited to ICT developers named by the Head of ICT. Other staff receive read access only when they need it. Remove access when a person leaves the role. |

A commit message states the purpose in one sentence, in the imperative, and names the area (`portal`, `cms`, `search`, `auth`, `nginx`). Example: `Reject SVG uploads in the portal media route.`

# 3. Repository structure

```
tirdo-web/
  docker-compose.yml     All services and the private network
  .env.example           Names of required settings, no secret values
  README.md              Build overview
  frontend/              Public site, portal UI, and server routes
  cms/                   Strapi 5 content types, audit, search sync
  nginx/                 Public reverse proxy
  keycloak/              Realm import (tirdo)
  scripts/               Setup, backup, restore, TLS, MFA
  docs/                  SRS, SDD, this document, runbooks
  .github/workflows/     Continuous integration
```

| Path | Kind of code | Purpose |
|---|---|---|
| `frontend/src/app` | Next.js routes | Public pages, portal pages, and `/api` handlers |
| `frontend/src/components/site` | React components | Header, footer, lists, forms, e-Services |
| `frontend/src/components/tirdo-auth` | React components | Portal shell, login, IAM screens |
| `frontend/src/components/ui` | React components | Shared buttons and small controls |
| `frontend/src/lib` | TypeScript modules | Content, search, identity, audit, security |
| `frontend/messages` | JSON | English and Kiswahili interface strings |
| `frontend/public/media` | Static files | Emblem, logo, and bundled images |
| `frontend/e2e` | Playwright | Browser and accessibility tests |
| `cms/src/api` | Strapi content-types | One folder per collection |
| `cms/src` | JavaScript | Bootstrap, audit chain, OpenSearch, seeds |
| `cms/config` | JavaScript | Server, database, plugins, middlewares |
| `nginx/conf.d` | Nginx | Headers, rate limits, routing |
| `keycloak/realm-export.json` | JSON | Realm, clients, and roles imported on an empty database |
| `scripts` | Shell and PowerShell | Operations, not request handling |

# 4. Build and run

## 4.1. Tools

| Tool | Use |
|---|---|
| Docker Engine and Compose v2 | Run the full stack |
| Node.js 18 up to 22, for the CMS engine range | Local frontend or CMS work outside Docker |
| PowerShell 5.1 or later on Windows | `scripts/setup.ps1` and `scripts/dev.ps1` |
| Git | Version control |

About 8 GB of RAM is required for the full stack. OpenSearch and Keycloak are the heavy services.

## 4.2. First start

From the repository root on Windows:

```
./scripts/setup.ps1
```

The script checks Docker, copies `.env.example` to `.env`, fills random secrets, and starts the stack. The equivalent manual commands are `Copy-Item .env.example .env` and `docker compose up -d --build`.

Day-to-day commands are in `scripts/dev.ps1`: `ps`, `logs`, `restart`, `seed`, `reindex`, `down`, and `nuke`. `nuke` deletes volumes. It is a development reset, not a production command.

## 4.3. What comes up

| Service | Code or image | Local entry |
|---|---|---|
| Public site | `frontend` image built from `frontend/Dockerfile` | http://localhost through Nginx |
| CMS | `cms` image built from `cms/Dockerfile` | http://localhost:1337/admin on a trusted bind |
| Identity | `quay.io/keycloak/keycloak:26.0` plus `keycloak/realm-export.json` | http://localhost:8080/auth |
| Content database and identity database | `postgres:16-alpine` | Internal only |
| Object storage | `pgsty/silo` (S3-compatible, MinIO command) | Console on the admin bind |
| Search | `opensearchproject/opensearch:2.17.1` | Dashboards on the admin bind |
| Analytics | `matomo:5-apache` and `mariadb:11` | Matomo on the admin bind |
| Edge | `nginx:1.27-alpine` plus `nginx/` | Ports 80 and 443 |
| Development mail | `axllent/mailpit` | Not for production |

Only Nginx is meant to be reachable from the public internet. Other published ports use the admin bind in `docker-compose.yml`.

## 4.4. Production build

Set `NODE_ENV=production`, set `PUBLIC_URL` to `https://tirdo.or.tz`, turn off demo seeding, and follow `docs/GO-LIVE.md`. A content edit does not need an image rebuild. A change to `NEXT_PUBLIC_*` or to a Strapi content-type does.

## 4.5. Rollback of a release

i. Identify the last known-good Git commit or image tag.
ii. Check out that commit on the server and run `docker compose up -d --build` for the services that changed.
iii. If the fault is data rather than code, stop and restore from `scripts/restore.sh` using a backup from `scripts/backup.sh`. The search index is rebuilt. It is not restored from backup.
iv. Do not roll forward by editing the live database to hide a bad deploy.
v. Record the rollback in the change note: commit reverted, time, and who approved it.

# 5. Coding standards and naming

## 5.1. Languages and format

| Area | Rule |
|---|---|
| Frontend | TypeScript, React function components, Next.js App Router. Two-space indent. Double quotes match the existing files. |
| Paths | `@/` is `frontend/src`. Import from `@/lib` and `@/components`, not with long relative climbs, when the alias already exists. |
| CMS | JavaScript as Strapi 5 expects. A content-type lives in `cms/src/api/<singular>/`. |
| Names | React components are `PascalCase.tsx`. Modules in `src/lib` are `kebab-case.ts`. Route folders are URL segments. CMS API folders are singular (`article`, `e-service`). |
| Tests | Unit tests sit beside the module as `*.test.ts` or, in the CMS, `*.test.js`. Browser tests sit in `frontend/e2e`. |
| Environment | Read configuration from the environment at the server boundary. Do not hard-code a production host, password, or token. |
| Comments | Comment why a guard exists. Do not comment what the next line already says. |

## 5.2. File header

eGA/EXT/APA/005 asks each file to carry its purpose, creation date, and revision history. New files, and files touched for a behaviour change, start with a short header:

```
/**
 * Portal media upload. Rejects SVG.
 * Created: 2026-12-11. Revisions: Git history for this path.
 */
```

Git history is the revision record. Do not paste a growing changelog into every file. Many existing files do not yet have this header. Add it when the file is next edited. Do not rewrite the tree only to insert headers.

## 5.3. Requirement identifiers

A behaviour change names the SRS identifier in the commit or in the test name when one exists (`FR-SEARCH`, `NFR-SEC`, `FR-AUD`). The traceability matrix in `docs/RTM.md` is updated in the same change.

# 6. Frontend source map

The frontend is the public site and the backend-for-frontend. Server code in route handlers may hold secrets. Code imported by a client component may not.

## 6.1. Application shell

| File | Purpose |
|---|---|
| `frontend/src/app/layout.tsx` | Root layout, language, and shared providers |
| `frontend/src/app/globals.css` | TIRDO colour tokens |
| `frontend/src/middleware.ts` | Portal session gate and same-origin check on portal writes |
| `frontend/src/lib/site.ts` | Name, address, navigation, footer, and external portal links |
| `frontend/src/lib/content.ts` | Types and bundled fallback content used when the CMS is down |
| `frontend/src/lib/strapi.ts` | Server-side CMS reads and locale fallback |
| `frontend/messages/en.json`, `sw.json` | Interface strings. Page body text comes from the CMS, not from these files |
| `frontend/tailwind.config.ts` | Tailwind theme |

Public routes under `frontend/src/app` follow the URL: `page.tsx` is the list or landing page, `[slug]/page.tsx` is the detail page. Examples: `about`, `departments`, `services`, `projects`, `publications`, `technology`, `news`, `events`, `careers`, `tenders`, `contact`, `feedback`, `service-charter`, `e-services`, `search`, `analytics`, `laboratory`, `consultancy`, `training`.

## 6.2. Library modules

| Module | Responsibility |
|---|---|
| `oidc.ts`, `oidc-session-cookie.ts`, `oidc-session-revoke.ts` | Authorization code, PKCE, HTTP-only session cookie, logout |
| `keycloak.ts`, `iam.ts`, `iam-keycloak.ts` | Server-side Keycloak admin calls. No browser admin calls |
| `portal.ts`, `portal-users.ts`, `portal-keycloak.ts` | Portal session, grants, and user administration |
| `e-service-access.ts` | Whether a signed-in user may open a catalogue row |
| `search.ts` | Build search documents, query, and the local fallback |
| `audit.ts`, `audit-ingest.ts` | Audit events written from the web tier |
| `security.ts`, `security-http.ts` | Origin checks and shared security helpers |
| `seo.ts` | Titles, canonicals, sitemap data |
| `feedback.ts` | Feedback payload checks |
| `customer-error.ts` | Messages safe to show to a visitor |
| `matomo-api.ts` | Server-side read of analytics |
| `public-url.ts` | The configured public origin |
| `session-policy.ts` | Session lifetime rules |
| `visit-store.ts`, `visit-file.ts` | Visit counter support |

## 6.3. HTTP handlers

Handlers live in `frontend/src/app/api/**/route.ts`.

| Prefix | Role |
|---|---|
| `/api/auth/login`, `callback`, `logout`, `session`, `backchannel-logout` | Public OIDC session |
| `/api/e-services`, `/api/e-services/launch/[slug]`, `workspace` | Catalogue and authorized redirect |
| `/api/portal/login`, `logout`, `from-sso`, `me`, `forgot-password` | Portal session |
| `/api/portal/content/...` | Draft, update, publish, unpublish, restore |
| `/api/portal/media`, `branding`, `users` | Uploads, brand, portal users |
| `/api/portal/iam` and `/api/portal/iam/[...path]` | Identity administration |
| `/api/portal/audit`, `stats`, `verify`, `export` | Read and verify the audit chain |
| `/api/search`, `suggest`, `reindex` | Search. Reindex requires the admin token |
| `/api/contact`, `/api/feedback` | Public forms. Validation and honeypot |
| `/api/analytics`, `/api/branding`, `/api/public-config` | Public reads |
| `/api/health`, `/api/healthz` | Liveness |
| `/api/revalidate` | Cache refresh. Requires the admin token |

## 6.4. Portal screens

`frontend/src/app/portal` is the staff console: content by collection, gallery, branding, users, profile, settings, audit, and `portal/iam` for users, groups, roles, sessions, applications, identity providers, MFA, policies, and Keycloak events. `components/tirdo-auth/portal-shell.tsx` and `iam-shell.tsx` frame those screens. The middleware redirects an unsigned visitor to `/portal/login`.

# 7. CMS source map

Strapi generates the usual `routes`, `controllers`, and `services` files. The files that carry TIRDO behaviour are the schemas, lifecycles, and the modules below.

| Path | Purpose |
|---|---|
| `cms/src/api/*/content-types/*/schema.json` | Fields for articles, events, pages, departments, services, projects, publications, technologies, vacancies, tenders, partners, leaders, e-services, feedback, contact messages, charter, brand, grants, reviews, and audit |
| `cms/src/api/*/content-types/*/lifecycles.js` | On publish or create: search indexing, mail, or audit |
| `cms/src/audit.js`, `audit-lib.js`, `audit.test.js` | Append-only hash chain and its test |
| `cms/src/opensearch.js` | Index client |
| `cms/src/index.js` | Bootstrap: permissions, seed, and wiring |
| `cms/src/seed-data.js` and `cms/scripts` | Demo and real-content seed. `SEED_DATA` must be off in production after real content is loaded |
| `cms/src/middlewares/tirdo-portal-redirect.js` | Sends people from the old CMS path to the TIRDO portal |
| `cms/config` | Database (PostgreSQL), upload provider (S3), email, server, and middleware order |
| `cms/src/admin` | Strapi admin branding only. Ordinary editors use the Next.js portal |

A new public collection needs a schema, a lifecycle if it must be searchable, a reader in `frontend/src/lib/strapi.ts`, a page under `frontend/src/app`, and a row in the traceability matrix.

# 8. Third-party software

Versions below are those declared in `frontend/package.json`, `cms/package.json`, and `docker-compose.yml` at the date of this document. Licences are the publishers' licences. Confirm the exact text in each package or image before a compliance review. TIRDO code does not re-license them.

## 8.1. Application packages

| Package | Declared version | Role |
|---|---|---|
| `next` | 14.2.35 | Web framework and server routes |
| `react`, `react-dom` | ^18.3.1 | Interface |
| `next-intl` | ^3.26.5 | English and Kiswahili chrome |
| `typescript` | ^5.6.3 | Frontend types |
| `tailwindcss` | ^3.4.14 | Styling |
| `lucide-react` | ^0.454.0 | Icons |
| `keycloak-js` | ^26.0.5 | Browser helper where a Keycloak adapter is used. Token handling for the public session is still the server BFF |
| `@strapi/strapi` and matching plugins | 5.5.0 | CMS, users-permissions, S3 upload, nodemailer email |
| `pg` | ^8.12.0 | PostgreSQL driver for Strapi |
| `@opensearch-project/opensearch` | ^2.11.0 | Search client |
| `vitest` | ^2.1.9 | Frontend unit tests |
| `@playwright/test` | 1.48 | Browser tests |
| `@axe-core/playwright` | ^4.13.0 | Accessibility checks |
| `eslint`, `eslint-config-next` | ^8.57.1 / 14.2.35 | Lint |

Lockfiles `frontend/package-lock.json` and `cms/package-lock.json` pin the tree that CI installs. Do not delete them. Add a package only when the application cannot meet the requirement without it, and record the reason in the change note.

## 8.2. Runtime images

| Image | Role |
|---|---|
| `postgres:16-alpine` | Content database and Keycloak database |
| `quay.io/keycloak/keycloak:26.0` | Identity provider |
| `pgsty/silo:latest` and `pgsty/mc:latest` | S3-compatible object storage and bucket setup. The tag `latest` should be pinned before production so a rebuild cannot change the storage engine without a review |
| `opensearchproject/opensearch:2.17.1` and dashboards `2.17.1` | Search index and its console |
| `matomo:5-apache`, `mariadb:11` | Analytics |
| `nginx:1.27-alpine` | Edge |
| `axllent/mailpit:latest` | Captured mail in development only |

Node base images are those named in `frontend/Dockerfile` and `cms/Dockerfile`.

# 9. Security in the source

| Practice | Where it is enforced |
|---|---|
| No secrets in Git | `.env` is ignored. Examples contain empty or placeholder values |
| Browser does not call the Keycloak admin API | `frontend/src/lib/iam-keycloak.ts` and portal IAM routes run on the server |
| Session tokens are HTTP-only cookies | `oidc-session-cookie.ts` |
| Portal writes require the same origin | `middleware.ts` and `security-http.ts` |
| Grants are checked on the server for every portal write | Portal content and user routes, not only the menu |
| SVG upload is rejected | Portal media route |
| Search highlights are escaped | `search.ts` and the search page |
| Reindex and revalidate require a token | Those routes read `SEARCH_ADMIN_TOKEN` |
| Audit rows are appended | `cms/src/audit.js`. The portal does not offer update or delete |
| Forgot-password does not reveal whether the email exists | Portal forgot-password route |
| Edge headers and rate limits | `nginx/conf.d`. Application code does not replace them |
| Dependency and secret scan | `.github/workflows/ci.yml` runs `npm audit` and a Trivy filesystem scan |

Known limits that are operational, not hidden in code: content-security policy is report-only until enforced, MFA must be turned on in the realm, upload malware scanning is not in the application, and `latest` image tags must be pinned. These are listed in the SRS section on deferred controls and in `docs/SECURITY.md`.

# 10. Tests in the source

| Command | From | What it runs |
|---|---|---|
| `npm test` | `frontend` | Vitest. Includes portal, content, search, audit, OIDC cookie, e-service access, IAM, security, SEO, and customer-error tests |
| `npm run test:e2e` | `frontend` | Playwright routes and axe accessibility |
| `npm run lint` and `npx tsc --noEmit` | `frontend` | Style and types |
| `npm test` | `cms` | `src/audit.test.js` and `src/tirdo-portal-redirect.test.js` |
| CI workflow | `.github/workflows/ci.yml` | Lint, types, unit, e2e, Lighthouse, npm audit, Trivy, and image build |

A bug fix adds or adjusts the test that would have failed. A requirement is not marked done in the traceability matrix without a test or a signed manual check.

# 11. Change control

i. A change starts from an SRS identifier, a defect, or an approved design change. If behaviour changes, update the SRS or the SDD first, or in the same review.
ii. The branch contains the code, the test, and any doc paragraph that would otherwise be false.
iii. CI must pass before merge to `main`.
iv. The commit message states the purpose. The pull request or change note lists the SRS identifiers and the rollback commit.
v. Production deploy follows section 4.5 if the release must be undone.
vi. This document's module tables are updated when a new top-level folder, library module, API prefix, content-type, or third-party package is added. A one-line fix inside an existing module does not need a new paragraph.

# 12. Document control

| Version | Name | Document no. | Comment | Date |
|---|---|---|---|---|
| 1.0 | Systems Analyst, ICT Department, TIRDO | TIRDO/ICT/SCD/001 | Source map prepared from the repository and from eGA/EXT/APA/005 section 2.2.2.4 | 11 December 2026 |

*End of document TIRDO/ICT/SCD/001, Version 1.0.*
