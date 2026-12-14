'use strict';

// Prefer the generated real-content seed (produced by cms/scripts/gen-seed.mjs
// from frontend/src/lib/content.ts); fall back to the bundled demo seed when it
// hasn't been generated yet.
let seedData;
try {
  seedData = require('./seed-data.generated.json');
} catch {
  seedData = require('./seed-data');
}
const { auditMiddleware, registerAuditRoutes, repairMismatchedV2 } = require('./audit');
const { frontendSyncMiddleware } = require('./sync-site');
const { portalRedirectLocation } = require('./tirdo-portal-redirect');
const { ensureKeycloakCmsSuperAdmin, registerCmsOidcSessionRoute } = require('./keycloak-cms-admin');

module.exports = {
  register({ strapi }) {
    strapi.server.use(async (ctx, next) => {
      const location = portalRedirectLocation(ctx.method, ctx.path, ctx.get('accept'));
      if (location) {
        ctx.redirect(location);
        return;
      }
      await next();
    });
    // Record every create/update/delete/publish on audited content types to
    // the tamper-evident audit log.
    strapi.documents.use(auditMiddleware(strapi));
    // Refresh the public website cache after CMS content changes.
    strapi.documents.use(frontendSyncMiddleware(strapi));
    registerPortalGrantRoute(strapi);
    registerCmsOidcSessionRoute(strapi);
    registerAuditRoutes(strapi);
  },

  async bootstrap({ strapi }) {
    // 1) Open up the public REST API for read access + contact submissions.
    await setPublicPermissions(strapi);
    await grantContentReviewAdminAccess(strapi);
    await grantEditorPublishAccess(strapi);
    await promoteDepartmentApprovers(strapi);
    try {
      await ensureKeycloakCmsSuperAdmin(strapi);
    } catch (e) {
      strapi.log.warn('[cms-sso] Keycloak Super Admin sync skipped: ' + e.message);
    }

    // 2) Ensure the Kiswahili locale exists (English is the default).
    await ensureLocale(strapi, 'sw', 'Kiswahili (sw)');

    // 2b) Pre-populate the Customer Service Charter single type (EN + SW) if empty.
    await seedCharter(strapi);

    // 2c) Ensure public website pages exist so staff can be assigned to edit them.
    await seedPages(strapi);

    // 2d) Ensure events exist so the portal and homepage have content to edit.
    await seedEvents(strapi);

    // 2e) Ensure partner organisations exist for the public partners page.
    await seedPartners(strapi);

    // 2f) Ensure e-Services system links exist so Super Admin can set live URLs.
    await seedEServices(strapi);

    // 3) Seed demo content on an empty database (idempotent).
    if (process.env.SEED_DATA === 'true') {
      await seed(strapi);
    }

    try {
      const repaired = await repairMismatchedV2(strapi);
      if (!repaired.intact) strapi.log.error('[audit] chain verify failed: ' + (repaired.reason || 'unknown'));
      else if (repaired.count) strapi.log.info('[audit] chain intact (' + repaired.count + ' events)');
    } catch (e) {
      strapi.log.warn('[audit] chain check skipped: ' + e.message);
    }

    // 3) Best-effort: push everything to OpenSearch so search works immediately.
    try {
      const { reindexAll } = require('./opensearch');
      await reindexAll(strapi);
    } catch (e) {
      strapi.log.warn('[opensearch] initial reindex skipped: ' + e.message);
    }
  },
};

function registerPortalGrantRoute(strapi) {
  strapi.server.routes([
    {
      method: 'GET',
      path: '/portal-internal/grants',
      handler: async (ctx) => {
        const user = await adminUserFromAuth(strapi, ctx);
        if (!user) {
          ctx.status = 401;
          ctx.body = { error: 'Unauthorized' };
          return;
        }
        const roles = (user.roles || []).map((r) => r.name).filter(Boolean);
        const isSuperAdmin = roles.some((n) => String(n).toLowerCase() === 'super admin');
        const email = String(user.email || '').trim().toLowerCase();
        try {
          const rows = await strapi.db.query('api::portal-grant.portal-grant').findMany({ limit: 200 });
          const results = (rows || []).filter((row) => {
            if (row.active === false) return false;
            if (isSuperAdmin) return true;
            return String(row.staffEmail || '').trim().toLowerCase() === email;
          });
          ctx.body = { results, grantReady: true, isSuperAdmin, email: user.email, roles };
        } catch (e) {
          ctx.body = { results: [], grantReady: false, isSuperAdmin, email: user.email, roles };
        }
      },
      config: { auth: false },
    },
    {
      method: 'GET',
      path: '/portal-internal/reviews',
      handler: async (ctx) => {
        const user = await adminUserFromAuth(strapi, ctx);
        if (!user) {
          ctx.status = 401;
          ctx.body = { error: 'Unauthorized' };
          return;
        }
        const allowed = await portalApprover(strapi, user);
        if (!allowed) {
          ctx.body = { results: [] };
          return;
        }
        try {
          const rows = await strapi.db.query('api::content-review.content-review').findMany({
            where: { kind: 'publish', state: { $in: ['pending', 'approved'] } },
            orderBy: { updatedAt: 'desc' },
            limit: 200,
          });
          ctx.body = { results: rows || [] };
        } catch (e) {
          ctx.status = 502;
          ctx.body = { error: 'Could not load approval requests.' };
        }
      },
      config: { auth: false },
    },
    {
      method: 'POST',
      path: '/portal-internal/review-fields',
      handler: async (ctx) => {
        const user = await adminUserFromAuth(strapi, ctx);
        if (!user) {
          ctx.status = 401;
          ctx.body = { error: 'Unauthorized' };
          return;
        }
        const body = ctx.request.body || {};
        const documentId = String(body.documentId || '');
        const entryId = String(body.entryId || '');
        const departmentSlug = String(body.departmentSlug || '').trim().toLowerCase();
        const requestedBy = String(body.requestedBy || '').trim().toLowerCase();
        const title = String(body.title || '').trim();
        if (!documentId || !entryId) {
          ctx.status = 400;
          ctx.body = { error: 'Missing review.' };
          return;
        }
        const row = await strapi.db.query('api::content-review.content-review').findOne({ where: { documentId } });
        if (!row || String(row.entryId || '') !== entryId) {
          ctx.status = 404;
          ctx.body = { error: 'Review not found.' };
          return;
        }
        const email = String(user.email || '').trim().toLowerCase();
        const roles = (user.roles || []).map((role) => String(role.name || '').toLowerCase());
        if (!roles.includes('super admin') && requestedBy && requestedBy !== email) {
          ctx.status = 403;
          ctx.body = { error: 'You cannot update this review.' };
          return;
        }
        let resolvedTitle = title;
        if (!resolvedTitle || resolvedTitle.toLowerCase() === 'untitled') {
          const contentUid = Object.keys(strapi.contentTypes).find((key) => {
            const ct = strapi.contentTypes[key];
            return ct && (ct.collectionName === row.collectionSlug || (ct.info && ct.info.pluralName === row.collectionSlug));
          });
          if (contentUid) {
            const entry = await readPortalDocument(strapi, contentUid, entryId);
            const entryTitle = entry && (entry.title || entry.name || entry.subject);
            if (entryTitle) resolvedTitle = String(entryTitle).trim();
          }
        }
        const updated = await strapi.db.query('api::content-review.content-review').update({
          where: { id: row.id },
          data: {
            title: resolvedTitle || row.title || '',
            requestedBy: requestedBy || row.requestedBy || email,
            departmentSlug: departmentSlug || row.departmentSlug || '',
          },
        });
        ctx.body = { data: updated };
      },
      config: { auth: false },
    },
    {
      method: 'POST',
      path: '/portal-internal/entry-fields',
      handler: async (ctx) => {
        const user = await adminUserFromAuth(strapi, ctx);
        if (!user) {
          ctx.status = 401;
          ctx.body = { error: 'Unauthorized' };
          return;
        }
        const body = ctx.request.body || {};
        const uid = String(body.uid || '');
        const documentId = String(body.documentId || '');
        const departmentSlug = String(body.departmentSlug || '').trim().toLowerCase();
        if (!strapi.contentTypes[uid] || !documentId || !/^[a-z0-9-]+$/.test(departmentSlug)) {
          ctx.status = 400;
          ctx.body = { error: 'Missing content fields.' };
          return;
        }
        const roles = (user.roles || []).map((role) => String(role.name || '').toLowerCase());
        const existing = await readPortalDocument(strapi, uid, documentId);
        const creatorId = existing && existing.createdBy && existing.createdBy.id;
        if (!roles.includes('super admin') && creatorId && Number(creatorId) !== Number(user.id)) {
          ctx.status = 403;
          ctx.body = { error: 'You cannot update this content.' };
          return;
        }
        try {
          const data = await strapi.documents(uid).update({
            documentId,
            locale: existing && existing.locale ? existing.locale : undefined,
            data: { departmentSlug },
          });
          await ensureDraftSlug(strapi, uid, documentId);
          ctx.body = { data };
        } catch (e) {
          ctx.status = 502;
          ctx.body = { error: 'Could not save the owning department.' };
        }
      },
      config: { auth: false },
    },
    {
      method: 'GET',
      path: '/portal-internal/entry',
      handler: async (ctx) => {
        const user = await adminUserFromAuth(strapi, ctx);
        if (!user) {
          ctx.status = 401;
          ctx.body = { error: 'Unauthorized' };
          return;
        }
        const uid = String(ctx.query.uid || '');
        const documentId = String(ctx.query.documentId || '');
        const collectionSlug = String(ctx.query.collectionSlug || '');
        if (!strapi.contentTypes[uid] || !documentId || !/^[a-z0-9-]+$/.test(collectionSlug)) {
          ctx.status = 404;
          ctx.body = { error: 'Unknown content.' };
          return;
        }
        const review = await pendingReviewFor(strapi, collectionSlug, documentId);
        if (!review || !(await canActOnReview(strapi, user, review))) {
          ctx.status = 403;
          ctx.body = { error: 'You cannot open this request.' };
          return;
        }
        const data = await readPortalDocument(strapi, uid, documentId);
        if (!data) {
          ctx.status = 404;
          ctx.body = { error: 'This content could not be loaded.' };
          return;
        }
        ctx.body = { data };
      },
      config: { auth: false },
    },
    {
      method: 'POST',
      path: '/portal-internal/publish',
      handler: async (ctx) => {
        const user = await adminUserFromAuth(strapi, ctx);
        if (!user) {
          ctx.status = 401;
          ctx.body = { error: 'Unauthorized' };
          return;
        }
        const body = ctx.request.body || {};
        const uid = String(body.uid || '');
        const documentId = String(body.documentId || '');
        const collectionSlug = String(body.collectionSlug || '');
        if (!strapi.contentTypes[uid] || !documentId || !/^[a-z0-9-]+$/.test(collectionSlug)) {
          ctx.status = 404;
          ctx.body = { error: 'Unknown content.' };
          return;
        }
        const review = await pendingReviewFor(strapi, collectionSlug, documentId);
        if (!review || !(await canActOnReview(strapi, user, review))) {
          ctx.status = 403;
          ctx.body = { error: 'You cannot approve this request.' };
          return;
        }
        try {
          const draft = await ensureDraftSlug(strapi, uid, documentId);
          const published = await strapi.documents(uid).publish({
            documentId,
            locale: draft && draft.locale ? draft.locale : undefined,
          });
          const entries = published && published.entries;
          if (Array.isArray(entries) && entries.length === 0) {
            ctx.status = 502;
            ctx.body = { error: 'Could not publish this entry.' };
            return;
          }
          ctx.body = { data: published || { documentId } };
        } catch (e) {
          strapi.log.error('[portal] publish failed: ' + (e && e.message ? e.message : e));
          ctx.status = 502;
          ctx.body = { error: 'Could not publish this entry.' };
        }
      },
      config: { auth: false },
    },
  ]);
}

async function portalApprover(strapi, user) {
  const roles = (user.roles || []).map((role) => String(role.name || '').toLowerCase());
  if (roles.includes('super admin')) return true;
  const email = String(user.email || '').trim().toLowerCase();
  const grants = await loadActiveGrants(strapi);
  return grants.some((grant) => {
    if (String(grant.staffEmail || '').trim().toLowerCase() !== email) return false;
    return grant.duty === 'hod' || grant.duty === 'section-head' || grant.duty === 'director-general';
  });
}

async function loadActiveGrants(strapi) {
  try {
    const rows = await strapi.db.query('api::portal-grant.portal-grant').findMany({ limit: 200 });
    return (rows || []).filter((row) => row.active !== false);
  } catch {
    return [];
  }
}

async function pendingReviewFor(strapi, collectionSlug, documentId) {
  const rows = await strapi.db.query('api::content-review.content-review').findMany({
    where: {
      collectionSlug,
      entryId: documentId,
      kind: 'publish',
      state: { $in: ['pending', 'approved'] },
    },
    limit: 5,
  });
  return (rows || [])[0] || null;
}

async function canActOnReview(strapi, user, review) {
  const email = String(user.email || '').trim().toLowerCase();
  const requestedBy = String(review.requestedBy || '').trim().toLowerCase();
  if (email && requestedBy && email === requestedBy) return false;
  const roles = (user.roles || []).map((role) => String(role.name || '').toLowerCase());
  const path = review.approvalPath === 'dg' || review.state === 'approved' ? 'dg' : 'hod';
  if (roles.includes('super admin') && path === 'dg') return true;
  const grants = (await loadActiveGrants(strapi)).filter(
    (grant) => String(grant.staffEmail || '').trim().toLowerCase() === email
  );
  const department = String(review.departmentSlug || '').trim().toLowerCase();
  if (path === 'dg') return grants.some((grant) => grant.duty === 'director-general');
  return grants.some((grant) => {
    const parent = String(grant.departmentSlug || '').trim().toLowerCase();
    const section = String(grant.sectionSlug || grant.departmentSlug || '').trim().toLowerCase();
    if (grant.duty === 'hod') return Boolean(department) && parent === department;
    if (grant.duty === 'section-head') return Boolean(department) && (section === department || section === '*');
    return false;
  });
}

function portalSlug(value) {
  const slug = String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 70);
  return slug || 'item';
}

async function ensureDraftSlug(strapi, uid, documentId) {
  const contentType = strapi.contentTypes[uid];
  const uidField = Object.entries((contentType && contentType.attributes) || {}).find(([, attr]) => attr && attr.type === 'uid');
  if (!uidField) return readPortalDocument(strapi, uid, documentId);
  const [fieldName, attr] = uidField;
  const existing = await readPortalDocument(strapi, uid, documentId);
  if (!existing || existing[fieldName]) return existing;
  const base = portalSlug(existing[attr.targetField] || existing.title || documentId);
  const candidates = [base, base + '-' + String(documentId).slice(0, 6)];
  for (const slug of candidates) {
    try {
      await strapi.documents(uid).update({
        documentId,
        locale: existing.locale || undefined,
        data: { [fieldName]: slug },
      });
      return { ...existing, [fieldName]: slug };
    } catch (e) {
      strapi.log.warn('[portal] could not set slug ' + slug + ': ' + (e && e.message ? e.message : e));
    }
  }
  return existing;
}

async function readPortalDocument(strapi, uid, documentId) {
  const documents = strapi.documents(uid);
  const draft = await documents.findOne({ documentId, status: 'draft' }).catch(() => null);
  if (draft) return draft;
  return documents.findOne({ documentId, status: 'published' }).catch(() => null);
}

async function adminUserFromAuth(strapi, ctx) {
  const header = String(ctx.request.header.authorization || '');
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token) return null;
  try {
    const tokenService = strapi.service('admin::token') || strapi.admin?.services?.token;
    const decoded = tokenService?.decodeJwtToken
      ? await tokenService.decodeJwtToken(token)
      : tokenService?.decode
        ? await tokenService.decode(token)
        : null;
    const id = decoded?.id || decoded?.userId || decoded?.payload?.id;
    if (!id) return null;
    return strapi.db.query('admin::user').findOne({ where: { id }, populate: ['roles'] });
  } catch {
    return null;
  }
}

async function ensureLocale(strapi, code, name) {
  try {
    const locales = strapi.plugin('i18n').service('locales');
    const existing = await locales.findByCode(code);
    if (!existing) {
      await locales.create({ code, name });
      strapi.log.info(`[i18n] created locale ${code}`);
    }
  } catch (e) {
    strapi.log.warn(`[i18n] could not ensure locale ${code}: ${e.message}`);
  }
}

async function grantContentReviewAdminAccess(strapi) {
  const subject = 'api::content-review.content-review';
  const actions = [
    'plugin::content-manager.explorer.create',
    'plugin::content-manager.explorer.read',
    'plugin::content-manager.explorer.update',
    'plugin::content-manager.explorer.delete',
  ];
  try {
    const roles = await strapi.db.query('admin::role').findMany();
    for (const role of roles || []) {
      for (const action of actions) {
        const existing = await strapi.db.query('admin::permission').findOne({
          where: { action, subject, role: role.id },
        });
        if (existing) continue;
        await strapi.db.query('admin::permission').create({
          data: {
            action,
            subject,
            properties: {},
            conditions: [],
            role: role.id,
          },
        });
      }
    }
    strapi.log.info('[bootstrap] content-review admin access ensured');
  } catch (e) {
    strapi.log.warn('[bootstrap] content-review admin access skipped: ' + e.message);
  }
}

async function grantEditorPublishAccess(strapi) {
  const editor =
    (await strapi.db.query('admin::role').findOne({ where: { code: 'strapi-editor' } })) ||
    (await strapi.db.query('admin::role').findOne({ where: { name: 'Editor' } }));
  if (!editor) return;
  const subjects = Object.values(strapi.contentTypes)
    .filter((ct) => ct.uid && String(ct.uid).startsWith('api::') && ct.options && ct.options.draftAndPublish)
    .map((ct) => ct.uid);
  let added = 0;
  try {
    for (const subject of subjects) {
      const action = 'plugin::content-manager.explorer.publish';
      const existing = await strapi.db.query('admin::permission').findOne({
        where: { action, subject, role: editor.id },
      });
      if (existing) continue;
      await strapi.db.query('admin::permission').create({
        data: {
          action,
          subject,
          properties: {},
          conditions: [],
          role: editor.id,
        },
      });
      added += 1;
    }
    strapi.log.info(`[bootstrap] editor publish permissions ensured (${added} added)`);
  } catch (e) {
    strapi.log.warn('[bootstrap] editor publish permissions skipped: ' + e.message);
  }
}

async function promoteDepartmentApprovers(strapi) {
  const editor =
    (await strapi.db.query('admin::role').findOne({ where: { code: 'strapi-editor' } })) ||
    (await strapi.db.query('admin::role').findOne({ where: { name: 'Editor' } }));
  if (!editor) return;
  let grants = [];
  try {
    grants = await strapi.db.query('api::portal-grant.portal-grant').findMany({ where: { active: true } });
  } catch (e) {
    strapi.log.warn('[bootstrap] approver role sync skipped: ' + e.message);
    return;
  }
  for (const grant of grants || []) {
    const duty = String(grant.duty || '');
    if (duty !== 'hod' && duty !== 'section-head' && duty !== 'director-general') continue;
    const email = String(grant.staffEmail || '').trim().toLowerCase();
    if (!email) continue;
    const user = await strapi.db.query('admin::user').findOne({
      where: { email: { $eqi: email } },
      populate: ['roles'],
    });
    if (!user) continue;
    const roles = Array.isArray(user.roles) ? user.roles : [];
    if (roles.some((role) => role.code === 'strapi-super-admin' || role.name === 'Super Admin' || role.id === editor.id)) continue;
    await strapi.db.connection('admin_users_roles_lnk').where({ user_id: user.id }).delete();
    await strapi.db.connection('admin_users_roles_lnk').insert({
      user_id: user.id,
      role_id: editor.id,
      role_ord: 1,
      user_ord: 1,
    });
    strapi.log.info('[bootstrap] department approver set to Editor: ' + email);
  }
}

async function setPublicPermissions(strapi) {
  const publicRole = await strapi
    .query('plugin::users-permissions.role')
    .findOne({ where: { type: 'public' } });
  if (!publicRole) return;

  const readTypes = ['article', 'project', 'publication', 'department', 'service', 'page', 'vacancy', 'tender', 'technology', 'leader', 'site-brand', 'event', 'partner', 'e-service'];
  const perms = {};
  for (const t of readTypes) {
    perms[`api::${t}.${t}`] = { controllers: { [t]: { find: { enabled: true }, findOne: { enabled: true } } } };
  }
  perms['api::contact-message.contact-message'] = {
    controllers: { 'contact-message': { create: { enabled: true } } },
  };
  perms['api::feedback.feedback'] = {
    controllers: { feedback: { create: { enabled: true } } },
  };
  perms['api::service-charter.service-charter'] = {
    controllers: { 'service-charter': { find: { enabled: true } } },
  };

  // Grant each action to the public role if not already present.
  for (const [uid, cfg] of Object.entries(perms)) {
    const actions = cfg.controllers[uid.split('.').pop()];
    for (const action of Object.keys(actions)) {
      const actionId = `${uid}.${action}`;
      const existing = await strapi
        .query('plugin::users-permissions.permission')
        .findOne({ where: { action: actionId, role: publicRole.id } });
      if (!existing) {
        await strapi.query('plugin::users-permissions.permission').create({
          data: { action: actionId, role: publicRole.id },
        });
      }
    }
  }
  strapi.log.info('[bootstrap] public API permissions ensured');
}

// Pre-populate the Customer Service Charter single type with EN + SW content on
// first boot, so management opens a filled-in form instead of a blank one.
// Idempotent: skips if the single type already has content.
async function seedCharter(strapi) {
  const uid = 'api::service-charter.service-charter';
  try {
    const charter = require('./charter-seed');
    const existing = await strapi.documents(uid).findMany({ locale: 'en' });
    if (Array.isArray(existing) && existing.length > 0) return;
    const created = await strapi.documents(uid).create({ data: charter.en, status: 'published' });
    if (created && created.documentId) {
      await strapi.documents(uid).update({ documentId: created.documentId, locale: 'sw', data: charter.sw, status: 'published' });
    }
    strapi.log.info('[seed] Customer Service Charter populated (en + sw)');
  } catch (e) {
    strapi.log.warn('[seed] charter seed skipped: ' + e.message);
  }
}

async function seedPages(strapi) {
  const uid = 'api::page.page';
  try {
    const pages = require('./page-seed');
    const existing = await strapi.documents(uid).findMany({ locale: 'en', limit: 200 });
    const have = new Set((existing || []).map((p) => p.slug).filter(Boolean));
    let created = 0;
    for (const page of pages) {
      if (have.has(page.slug)) continue;
      await strapi.documents(uid).create({ data: page, status: 'published' });
      created += 1;
    }
    if (created) strapi.log.info(`[seed] created ${created} website pages`);
  } catch (e) {
    strapi.log.warn('[seed] pages seed skipped: ' + e.message);
  }
}

async function seedEvents(strapi) {
  const uid = 'api::event.event';
  try {
    const events = require('./event-seed');
    const existing = await strapi.documents(uid).findMany({ locale: 'en', limit: 200 });
    const have = new Set((existing || []).map((p) => p.slug).filter(Boolean));
    let created = 0;
    for (const event of events) {
      if (have.has(event.slug)) continue;
      await strapi.documents(uid).create({ data: event, status: 'published' });
      created += 1;
    }
    if (created) strapi.log.info(`[seed] created ${created} events`);
  } catch (e) {
    strapi.log.warn('[seed] events seed skipped: ' + e.message);
  }
}

async function seedEServices(strapi) {
  const uid = 'api::e-service.e-service';
  try {
    const items = require('./e-service-seed');
    const existing = await strapi.documents(uid).findMany({ locale: 'en', limit: 200 });
    const have = new Set((existing || []).map((p) => p.slug).filter(Boolean));
    let created = 0;
    for (const item of items) {
      if (have.has(item.slug)) continue;
      await strapi.documents(uid).create({ data: item, status: 'published' });
      created += 1;
    }
    if (created) strapi.log.info(`[seed] created ${created} e-service links`);
  } catch (e) {
    strapi.log.warn('[seed] e-service links skipped: ' + e.message);
  }
}

async function seedPartners(strapi) {
  const uid = 'api::partner.partner';
  try {
    const partners = require('./partner-seed');
    const existing = await strapi.documents(uid).findMany({ locale: 'en', limit: 200 });
    const have = new Set((existing || []).map((p) => p.slug).filter(Boolean));
    let created = 0;
    for (const partner of partners) {
      if (have.has(partner.slug)) continue;
      await strapi.documents(uid).create({ data: partner, status: 'published' });
      created += 1;
    }
    if (created) strapi.log.info(`[seed] created ${created} partners`);
  } catch (e) {
    strapi.log.warn('[seed] partners seed skipped: ' + e.message);
  }
}

async function seed(strapi) {
  for (const [uid, entries] of Object.entries(seedData)) {
    const count = await strapi.documents(uid).count();
    if (count > 0) continue;
    for (const data of entries) {
      await strapi.documents(uid).create({ data, status: 'published' });
    }
    strapi.log.info(`[seed] created ${entries.length} ${uid}`);
  }
}
