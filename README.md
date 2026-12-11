# Debugploy CRM

CRM simplificado al estilo Salesforce: candidatos → cuentas/contactos → oportunidades → cotizaciones,
con API para que el SaaS logístico cree registros automáticamente.

| Carpeta     | Stack                                                                 | Despliegue       |
| ----------- | --------------------------------------------------------------------- | ---------------- |
| `backend/`  | NestJS 12, TypeORM, PostgreSQL                                        | Railway          |
| `frontend/` | React 19 + Vite, Tailwind 4 + shadcn/ui, Zustand, TanStack Query, axios | Cloudflare Pages |

## Desarrollo local

Requisitos: Node 22+ y Docker Desktop.

```bash
# 1. Base de datos
docker compose up -d

# 2. Backend  → http://localhost:3000/api/v1  (docs: http://localhost:3000/api/docs)
cd backend
cp .env.example .env        # y cambia JWT_SECRET
npm install
npm run start:dev           # aplica las migraciones al arrancar

# 3. Frontend → http://localhost:5173
cd frontend
cp .env.example .env
npm install
npm run dev
```

La primera vez entra a `/register` para crear la organización (Debugploy) y su administrador.
En producción, después pon `ALLOW_SIGNUP=false`.

## Backend: cómo está organizado

Cada módulo tiene `*.module.ts`, `*.controller.ts`, `*.service.ts`, `dto/` y `*.entity.ts`. Nada más.

```
src/
  auth/           login, registro, /auth/me, cambio de contraseña (JWT)
  users/          usuarios, roles y permisos por módulo
  api-keys/       llaves de integración (cada una con su usuario de integración)
  organizations/  la empresa (multi-tenant)
  history/        historial de cambios por campo (lista relacionada "Historial")
  common/         AuditedEntity, permisos, paginación, helpers
  database/       configuración de TypeORM y migraciones
```

- **Multi-tenant:** todo registro tiene `organizationId` y los servicios siempre filtran por la organización del usuario.
- **Auditoría:** todo registro tiene `createdAt/createdBy` y `updatedAt/updatedBy`; los cambios campo a campo quedan en `field_history`.
- **Permisos:** ver / editar / eliminar por módulo. Cada endpoint declara `@RequirePermission('leads', 'edit')`, `@AdminOnly()`, `@Can.Anyone()` o `@Public()`.

### Migraciones

```bash
npm run migration:generate -- src/database/migrations/NombreDelCambio   # tras cambiar entidades
npm run migration:run                                                    # (también corren solas al arrancar)
```

## Integraciones (SaaS logístico)

1. En el CRM: menú del avatar → **API Keys** → *Nueva API Key*. Copia la llave (solo se muestra una vez).
2. Desde el SaaS: `Authorization: Bearer crm_<id>_<secreto>` en cada petición a `/api/v1/...`.
3. Todo lo que cree la integración queda a nombre de su usuario de integración en el historial.

## Despliegue

**Railway (backend + Postgres):** servicio con *Root Directory* `backend/` (usa el `Dockerfile`), más un Postgres.
Variables: `DATABASE_URL`, `DATABASE_SSL=true` (si aplica), `JWT_SECRET`, `CORS_ORIGIN=https://<tu-front>.pages.dev`, `ALLOW_SIGNUP=false`.

**Cloudflare Pages (frontend):** *Root directory* `frontend/`, build `npm run build`, salida `dist`.
Variable: `VITE_API_URL=https://<tu-backend>.up.railway.app`. El archivo `public/_redirects` ya maneja las rutas del SPA.

## Fases

1. ✅ Base: auth, usuarios y permisos, API Keys, multi-tenant, auditoría e historial.
2. Candidatos (API desde el SaaS + deduplicación), cuentas, contactos, actividades, documentos (URLs de Drive), conversión.
3. Productos, oportunidades (kanban, tipo Nueva venta / Renovación), cotizaciones con PDF.
4. Renovaciones automáticas desde el SaaS, webhooks.
5. Informes personalizados, casos, dashboards, servidor MCP.
