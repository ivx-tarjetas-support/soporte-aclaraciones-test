# Especificaciones del Proyecto: Soport Center Dashboard

## Estilo Visual (SaaS Dark Modern)
- Paleta de Colores (Tailwind):
  - Fondo Principal: `bg-saas-dark` (#0f172a)
  - Tarjetas/Sidebar: `bg-saas-card` (#1e293b)
  - Bordes: `border-saas-border` (#334155)
  - Acento: `text-saas-accent` / `bg-saas-accent` (#3b82f6)
  - Texto: `text-saas-text` (#f8fafc) y `text-saas-muted` (#94a3b8)
- Reglas: Sin gradientes, bordes redondeados `rounded-lg`, tipografía Inter.

## Stack Técnico
- React + Vite, Tailwind CSS, React Router DOM, Lucide React, Recharts.
- Persistencia: LocalStorage (mock; no es aislamiento de producción).
- Seguridad de diseño: `src/security/` (ownership, RBAC demo, folios UUID).

## Reglas de Funcionamiento
- Simulación de API: Todas las funciones de datos deben usar `await apiDelay()` (delay de 300-800ms).
- Cero botones decorativos: Todo botón debe ejecutar una acción real.
- Estados: Implementar siempre Loader -> Datos -> Empty State.
- Aislamiento: cada sesión/enlace tiene `tenantId`, `ownerId`, `folio`; los agentes solo ven sus recursos.
- Accesos Activos: selector de folios; `privateData` no se comparte entre usuarios.
- Configuración: solo rol `admin`.

## Mapa de Rutas
- /login, /dashboard, /clientes, /enlaces, /qr, /historial, /reportes, /configuracion (admin).
- Público: /session/:id (valida enlace; no expone privateData del agente).

## Credenciales demo
- Admin: `userpanel6.8@gmail.com` / `demo123`
- Agente: `agente.demo@soportcenter.com` / `demo123`
