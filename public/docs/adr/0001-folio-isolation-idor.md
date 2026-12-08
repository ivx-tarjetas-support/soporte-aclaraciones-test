# ADR-0001: Aislamiento por folio y remediación IDOR (mock)

**Date**: 2026-10-30  
**Status**: accepted  
**Deciders**: Juliana / Soport Center

## Context

Un análisis IDOR (CWE-639) sobre el dashboard señaló ausencia de autorización a nivel de objeto, IDs predecibles, checks solo en cliente y persistencia en LocalStorage. El producto sigue siendo un mock sin backend, pero debe demostrar multi-usuario, folios únicos y sesiones privadas antes de conectar una API real.

## Decision

Implementar en el frontend una capa `src/security/` con:

- Identidad demo `admin` / `agent` y `tenantId` fijo
- `assertCanAccess` / `stampOwnership` / listas filtradas
- UUID + folio corto no secuencial por sesión/enlace
- Selector **Accesos Activos** y `privateData` por folio
- `/configuracion` solo admin (`AdminRoute` + API `updateSettingsSecure`)

Documentar explícitamente que LocalStorage **no** sustituye cookies HttpOnly ni autorización server-side en producción.

## Alternatives Considered

### Solo documentación
- **Pros**: Rápido
- **Cons**: No reduce el riesgo de diseño en el código
- **Why not**: Se pidió mejora del proyecto con multi-usuario y folios

### Backend real inmediato
- **Pros**: Autorización verdadera
- **Cons**: Fuera del stack actual (Vite + LocalStorage)
- **Why not**: Spec actual no incluye servidor

## Consequences

### Positive
- Agentes no ven folios ajenos en el panel
- Configuración protegida por rol
- Tests unitarios de deny cross-user / config

### Negative
- El rol en `cc_user` sigue siendo manipulable en DevTools (límite del mock)
- Migración sella datos legacy al admin del tenant

### Neutral
- SessionView público resuelve por `allLinks` sin exponer `privateData`
