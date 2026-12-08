import { getAdminUser, TENANT_ID } from './identity.js'

export const SECURITY_SCHEMA_VERSION = 1

function sealResource(item, admin) {
  if (!item || typeof item !== 'object') return item
  return {
    ...item,
    tenantId: item.tenantId || TENANT_ID,
    ownerId: item.ownerId || admin.id,
    visibility: item.visibility || 'private',
    folio: item.folio || undefined,
  }
}

export function migrateCollections(raw, admin = getAdminUser()) {
  const sealList = (list) => (Array.isArray(list) ? list.map((item) => sealResource(item, admin)) : [])

  return {
    clients: sealList(raw.clients),
    links: sealList(raw.links),
    sessions: sealList(raw.sessions),
    history: sealList(raw.history),
    sessionPayloads:
      raw.sessionPayloads && typeof raw.sessionPayloads === 'object' ? { ...raw.sessionPayloads } : {},
  }
}

export function needsSecurityMigration(settings) {
  const version = Number(settings?.securitySchemaVersion ?? 0)
  return version < SECURITY_SCHEMA_VERSION
}

export function withSecuritySchema(settings = {}) {
  return {
    ...settings,
    securitySchemaVersion: SECURITY_SCHEMA_VERSION,
  }
}

export function normalizeSessionUser(rawUser, admin = getAdminUser()) {
  if (!rawUser || typeof rawUser !== 'object') return null
  const role =
    rawUser.role === 'admin' || rawUser.role === 'Administrador'
      ? 'admin'
      : rawUser.role === 'agent' || rawUser.role === 'Agente'
        ? 'agent'
        : rawUser.email === admin.email
          ? 'admin'
          : 'agent'

  return {
    id: rawUser.id || (role === 'admin' ? admin.id : 'user_legacy_agent'),
    email: rawUser.email || admin.email,
    name: rawUser.name || admin.name,
    role,
    tenantId: rawUser.tenantId || TENANT_ID,
  }
}
