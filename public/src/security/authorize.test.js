import { describe, expect, it } from 'vitest'
import {
  assertCanAccess,
  canAccess,
  filterAccessible,
  ForbiddenError,
  getPrivateDataForFolio,
  stampOwnership,
} from './authorize.js'
import { can, DEMO_USERS, toSessionUser } from './identity.js'
import { createSessionIds } from './folios.js'

const admin = toSessionUser(DEMO_USERS[0])
const agent = toSessionUser(DEMO_USERS[1])
const otherTenantAgent = {
  ...agent,
  id: 'user_other',
  tenantId: 'tenant_other',
}

describe('authorize', () => {
  it('denies cross-user private resource for agent', () => {
    const resource = stampOwnership(admin, { id: 'c1', folio: '111111' })
    expect(canAccess(agent, resource, 'read')).toBe(false)
    expect(() => assertCanAccess(agent, resource, 'read')).toThrow(ForbiddenError)
  })

  it('allows owner agent to read own resource', () => {
    const resource = stampOwnership(agent, { id: 'c2', folio: '222222' })
    expect(canAccess(agent, resource, 'read')).toBe(true)
    expect(canAccess(admin, resource, 'read')).toBe(true)
  })

  it('denies cross-tenant access even for admin of other tenant', () => {
    const resource = stampOwnership(admin, { id: 'c3' })
    expect(canAccess(otherTenantAgent, resource, 'read')).toBe(false)
  })

  it('blocks agent from manage_config', () => {
    expect(can(agent, 'manage_config')).toBe(false)
    expect(() => assertCanAccess(agent, {}, 'manage_config')).toThrow(ForbiddenError)
    expect(can(admin, 'manage_config')).toBe(true)
  })

  it('does not leak privateData across folios', () => {
    const sessionA = stampOwnership(agent, { ...createSessionIds(), status: 'active' })
    const sessionB = stampOwnership(agent, { ...createSessionIds(), status: 'active' })
    const payloads = {
      [sessionA.id]: { celular: '5511111111', paso: 'En Login' },
      [sessionB.id]: { celular: '5522222222', paso: 'OTP' },
    }

    const outsider = { ...agent, id: 'user_agent_outsider' }
    expect(getPrivateDataForFolio(payloads, sessionA.id, agent, sessionA)?.celular).toBe('5511111111')
    expect(getPrivateDataForFolio(payloads, sessionB.id, agent, sessionB)?.celular).toBe('5522222222')
    expect(getPrivateDataForFolio(payloads, sessionA.id, outsider, sessionA)).toBeNull()
  })

  it('filters lists to accessible items only', () => {
    const items = [
      stampOwnership(agent, { id: '1' }),
      stampOwnership(admin, { id: '2' }),
    ]
    const mine = filterAccessible(agent, items)
    expect(mine).toHaveLength(1)
    expect(mine[0].id).toBe('1')
  })
})

describe('folios', () => {
  it('creates uuid id and short folio', () => {
    const ids = createSessionIds()
    expect(ids.id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    )
    expect(ids.folio).toMatch(/^\d{6,8}$/)
  })
})
