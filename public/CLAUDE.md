# Project Instructions

## Tech Stack
React 19 + Vite 8, Tailwind CSS 3, React Router DOM 7, Lucide, Recharts, html5-qrcode.
Persistence: `localStorage` via `src/context/AppContext.jsx` (keys `cc_*`).
AuthZ mock: `src/security/` (identity, authorize, folios, migrate).
Spec: `PROJECT_SPEC.md`. ADR: `docs/adr/0001-folio-isolation-idor.md`.

## Brand
**Soport Center**

## Security (mock)
- Roles: `admin` | `agent` · tenant `tenant_soport`
- Stamp `tenantId` / `ownerId` / `folio` / UUID on create
- Lists from context are ownership-filtered; public SessionView uses `allLinks`
- Config: `can('manage_config')` + `AdminRoute`
- LocalStorage role is **not** production trust

## Code Style
- Pages PascalCase in `src/pages/`
- SaaS Dark tokens only; no gradients; `rounded-lg`; Inter
- Data mutations: `await apiDelay()` then update
- UI: Loader → Datos → Empty

## Testing
- `npm test` (Vitest) — security unit tests
- `npm run lint` (oxlint)

## Build & Run
- Dev: `npm run dev`
- Build: `npm run build`
- Preview: `npm run preview`

## Project Structure
```
src/main.jsx
src/App.jsx              → PrivateRoute + AdminRoute
src/context/AppContext.jsx
src/security/            → authorize, identity, folios, migrate
src/components/          → Layout, AccesosActivos, Modal, loaders
src/pages/               → route screens + SessionView
src/utils/reportHelpers.js
```

## Demo logins
- Admin: userpanel6.8@gmail.com / demo123
- Agent: agente.demo@soportcenter.com / demo123
