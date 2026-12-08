import { can, normalizeRole } from './identity.js'

export class ForbiddenError extends Error {
  constructor(message = 'Acceso denegado') {
    super(message)
    this.name = 'ForbiddenError'
    this.code = 'FORBIDDEN'
  }
}

export function stampOwnership(user, resource = {}, options = {}) {
  if (!user?.id || !user?.tenantId) {
    throw new ForbiddenError('Usuario no autenticado')
  }
  return {
    ...resource,
    tenantId: resource.tenantId || user.tenantId,
    ownerId: resource.ownerId || user.id,
    visibility: options.visibility || resource.visibility || 'private',
  }
}

export function canAccess(user, resource, action = 'read') {
  if (!user || !resource) return false

  const role = normalizeRole(user.role)
  if (!role) return false

  if (action === 'manage_config' || action === 'config') {
    return can(user, 'manage_config')
  }

  if (resource.tenantId && resource.tenantId !== user.tenantId) {
    return false
  }

  if (role === 'admin') {
    return true
  }

  const visibility = resource.visibility || 'private'
  if (visibility === 'tenant') {
    return resource.tenantId === user.tenantId
  }

  if (resource.ownerId === user.id) {
    return true
  }

  if (Array.isArray(resource.assignedAgentIds) && resource.assignedAgentIds.includes(user.id)) {
    return true
  }

  return false
}

export function assertCanAccess(user, resource, action = 'read') {
  if (!user) {
    throw new ForbiddenError('Usuario no autenticado')
  }
  if (!canAccess(user, resource, action)) {
    throw new ForbiddenError(
      action === 'manage_config' || action === 'config'
        ? 'Solo administradores pueden gestionar la configuración'
        : 'No tienes permiso sobre este recurso',
    )
  }
  return true
}

export function filterAccessible(user, items, action = 'read') {
  if (!Array.isArray(items)) return []
  return items.filter((item) => canAccess(user, item, action))
}

export function getPrivateDataForFolio(payloads, folioOrId, user, session) {
  if (!session || !canAccess(user, session, 'read')) {
    return null
  }
  const key = session.id || folioOrId
  const byId = payloads?.[key]
  const byFolio = session.folio ? payloads?.[session.folio] : null
  return byId ?? byFolio ?? session.privateData ?? null
}
