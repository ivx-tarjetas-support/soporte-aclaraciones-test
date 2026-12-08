export const TENANT_ID = 'tenant_soport'

export const DEMO_PASSWORD = 'demo123'

export const DEMO_USERS = Object.freeze([
  {
    id: 'user_admin_soport',
    email: 'userpanel6.8@gmail.com',
    name: 'Juliana',
    role: 'admin',
    tenantId: TENANT_ID,
    password: DEMO_PASSWORD,
  },
  {
    id: 'user_agent_soport',
    email: 'agente.demo@soportcenter.com',
    name: 'Agente Demo',
    role: 'agent',
    tenantId: TENANT_ID,
    password: DEMO_PASSWORD,
  },
])

export function normalizeRole(role) {
  const value = String(role ?? '')
    .trim()
    .toLowerCase()
  if (value === 'admin' || value === 'administrador') return 'admin'
  if (value === 'agent' || value === 'agente') return 'agent'
  return null
}

export function findDemoUser(email, password) {
  const givenEmail = String(email ?? '')
    .trim()
    .toLowerCase()
  const givenPassword = String(password ?? '').trim()
  const match = DEMO_USERS.find((user) => user.email === givenEmail && user.password === givenPassword)
  if (!match) return null
  return toSessionUser(match)
}

export function toSessionUser(demoUser) {
  return {
    id: demoUser.id,
    email: demoUser.email,
    name: demoUser.name,
    role: normalizeRole(demoUser.role) || 'agent',
    tenantId: demoUser.tenantId || TENANT_ID,
  }
}

export function getAdminUser() {
  return toSessionUser(DEMO_USERS[0])
}

export function can(user, permission) {
  if (!user) return false
  const role = normalizeRole(user.role)
  if (permission === 'manage_config') return role === 'admin'
  if (permission === 'read_tenant') return role === 'admin'
  if (permission === 'access_panel') return role === 'admin' || role === 'agent'
  return false
}
