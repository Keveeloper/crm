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
  organizations/  la empresa (multi-tenant): datos, logo y condiciones de las cotizaciones
  history/        historial de cambios por campo (lista relacionada "Historial")
  leads/          candidatos: deduplicación, upsert por id externo, conversión
  accounts/       cuentas (empresas)
  contacts/       contactos de cada cuenta
  activities/     tareas, llamadas, reuniones y notas de cualquier registro
  tasks/          lista general de tareas (son las actividades de tipo `task`)
  calendar/       calendario: eventos (actividades de tipo `meeting`) y con quién se comparte
  calls/ notes/   listas generales de llamadas y notas (actividades de tipo `call` y `note`)
  documents/      enlaces de Drive + checklist de documentos obligatorios
  products/       catálogo: precio sin IVA, IVA y tipo de cobro
  pricebooks/     listas de precios: precios especiales por producto
  opportunities/  oportunidades: tablero por etapas, tipo Nueva venta / Renovación
  quotes/         cotizaciones: líneas, totales, estados y PDF
  quote-templates/ plantillas del PDF: logo, campos, columnas y firmas
  oauth/          autorizar asistentes de IA (Claude, ChatGPT…)
  mcp/            herramientas para los asistentes de IA
  cases/          casos de servicio al cliente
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

La guía para desarrolladores y todos los endpoints están en `/api/docs` (menú del avatar → **Documentación de la API**); el texto se edita en `backend/src/docs.ts`.

1. En el CRM: menú del avatar → **API Keys** → *Nueva API Key*. Copia la llave (solo se muestra una vez).
2. Desde el SaaS: `Authorization: Bearer crm_<id>_<secreto>` en cada petición a `/api/v1/...`.
3. Todo lo que cree la integración queda a nombre de su usuario de integración en el historial.

### Crear o actualizar un prospecto desde el SaaS

```http
PUT /api/v1/leads/by-external-id/{idDelProspectoEnElSaaS}
Authorization: Bearer crm_<id>_<secreto>
Content-Type: application/json

{ "name": "Carlos Ruiz", "company": "Transportes Valle", "email": "cruiz@tvalle.co", "taxId": "900123456", "city": "Cali" }
```

Responde `{ "created": true|false, "lead": {...} }`. Se puede repetir sin crear duplicados:

- Si ya existe un candidato con ese id externo, lo actualiza (si ya se convirtió, lo devuelve sin cambios).
- Si hay un candidato abierto con el mismo NIT o correo (creado a mano), le asigna el id externo en vez de duplicarlo.
- Si el NIT ya pertenece a una **cuenta**, responde **409** con `duplicates`: esa empresa ya es cliente.
- Si no existe, lo crea con origen `saas`.

### Conversión

`POST /api/v1/leads/{id}/convert` crea la cuenta y el contacto principal, y mueve los documentos y actividades a la cuenta.
Exige el RUT, la Cámara de Comercio y la cédula del representante legal **aprobados** (400 con `missingDocuments` si falta alguno; solo un administrador puede saltarse la revisión con `skipDocumentCheck`).
Si la empresa ya existe como cuenta (mismo NIT o nombre), responde 409; para agregar el contacto a esa cuenta, se envía `existingAccountId`.
Con `opportunityName` crea también la oportunidad y devuelve `opportunityId`.

### Registrar una renovación pagada

Cuando el SaaS cobra la mensualidad, crea la venta ya ganada. `amount` va **sin IVA** y `externalId` es el id del pago:

```http
POST /api/v1/opportunities
Authorization: Bearer crm_<id>_<secreto>
Content-Type: application/json

{ "name": "Renovación enero", "accountId": "<id de la cuenta>", "type": "renewal", "stage": "won", "amount": 2400000, "externalId": "pago-123" }
```

Si ese `externalId` ya existe responde **409**: el pago ya estaba registrado y no se duplica.

Solo las renovaciones (`type: "renewal"`) creadas con una API Key pueden quedar ganadas sin cotización. En los demás casos, pasar una oportunidad a `won` exige al menos una cotización **aceptada**; si no la tiene, responde **409**.

### Cotizaciones

- `POST /api/v1/quotes` con `opportunityId` e `items` (`productId`, o `name` y `unitPrice`). El número (`COT-0001`) es consecutivo por empresa.
- Solo se edita en borrador. `PATCH /quotes/{id}/status` la pasa a `sent`, `accepted`, `rejected` o de nuevo `draft` (para rechazarla, primero debe estar enviada).
- Una oportunidad puede tener varias cotizaciones, pero una sola **sincronizada**: `PUT /quotes/:id/sync`. La oportunidad toma sus productos (`items`) y su valor sin IVA, y los sigue si la cotización cambia. Sincronizar otra la reemplaza.
- Con una sincronizada, el valor de la oportunidad no se cambia a mano (**409**). `DELETE /quotes/:id/sync` la suelta; la oportunidad conserva los productos y el valor que tenía.
- Solo puede haber una aceptada por oportunidad. Al aceptarla queda sincronizada, y mientras siga aceptada no se puede soltar ni cambiar por otra.
- `GET /quotes/{id}/pdf?templateId=…` genera el PDF con esa plantilla; sin `templateId`, con la predeterminada. Si la empresa no tiene plantillas, usa un diseño básico.
- Cada línea tiene `billingPeriod` (`one_time`, `monthly`, `yearly`; por defecto el del producto) y `condition`, el texto que reemplaza al cobro en el PDF.

### Plantillas de cotización

Las arma un administrador (menú del avatar → **Plantillas de cotización**). Cada una define el título, el color, el logo (vacío: el de **Mi empresa**), los datos de la empresa, del cliente y de la cotización que se muestran, las columnas de productos, la firma del representante legal y el espacio para la del cliente.

- `GET /quote-templates` (permiso de ver cotizaciones) devuelve solo los nombres, para elegir. El diseño y la firma solo los ve un administrador.
- `POST /quote-templates/preview` devuelve un PDF de ejemplo con el diseño enviado, sin guardarlo.
- Siempre hay una predeterminada: la primera que se crea, hasta que se marque otra.
- El PDF se genera al descargarlo: si cambia la plantilla, también cambian las descargas de cotizaciones ya enviadas.
- El tipo de documento (`taxIdType`: NIT, C.C., RUC…) se elige en la empresa y en cada cuenta.

### Listas de precios

- Una lista guarda precios especiales por producto; los productos que no están en ella se cotizan a su precio base.
- Se asigna a la cuenta (`priceBookId`) y sus cotizaciones nuevas la toman. En `POST /quotes` se puede enviar otro `priceBookId`, o `null` para usar los precios base. Un `unitPrice` en la línea siempre manda.
- `PUT /api/v1/pricebooks/{id}/entries` reemplaza todos los precios de la lista. Cambiar o borrar una lista no altera lo ya cotizado.

### Crear un caso desde el SaaS

La API Key necesita el permiso **Casos** (las nuevas ya lo traen; a las creadas antes hay que dárselo). `externalId` es el id del ticket:

```http
POST /api/v1/cases
Authorization: Bearer crm_<id>_<secreto>
Content-Type: application/json

{ "subject": "No genera el manifiesto", "accountId": "<id de la cuenta>", "type": "problem", "priority": "high", "origin": "saas", "externalId": "ticket-45" }
```

- Valores: `type` `question|problem|request|billing`, `priority` `low|medium|high|urgent`, `status` `new|in_progress|waiting|closed`.
- Queda sin responsable hasta que alguien lo tome. Si ese `externalId` ya existe responde **409**.
- `PATCH /cases/{id}` con `status: "closed"` y `resolution` lo cierra; cambiar el estado lo reabre.

### Tareas

- `GET /api/v1/tasks` lista las tareas de todos los registros. Filtros: `status`, `openOnly`, `overdue`, `priority`, `assignedToId` (un id, `me` o `none`) y `search`.
- `POST /api/v1/tasks` solo exige `subject`. Para ligarla a un registro se envían juntos `relatedType` (`leads|accounts|contacts|opportunities|cases`) y `relatedId`.
- Valores: `status` `pending|in_progress|completed`, `priority` `low|medium|high`.
- Son las mismas tareas del panel "Actividad" de cada registro: lo que cambia en un lado se ve en el otro.
- Cada quien ve las tareas generales, las de los registros que puede ver y las que tiene asignadas. Para editarlas necesita, además del permiso **Tareas**, poder editar el registro relacionado o tenerla asignada.
- Las API Keys nuevas ya traen el permiso **Tareas**; a las creadas antes hay que dárselo.

### Llamadas y notas

- `GET /api/v1/calls` y `GET /api/v1/notes` las listan todas, de la más reciente a la más antigua. Filtros: `relatedType`, `mine` y `search` (asunto, texto y nombre del registro relacionado).
- `POST` solo exige `subject`. El registro relacionado es opcional y va como en las tareas. En una llamada, `dueAt` es cuándo fue y `assignedToId`, quién la hizo.
- Son las mismas del panel "Actividad" y siguen las mismas reglas de acceso que las tareas. Cada módulo tiene su permiso; a las API Keys creadas antes hay que dárselo.

### Calendario

- `GET /api/v1/calendar?from=…&to=…` (máximo 100 días) devuelve los eventos y las tareas con fecha del usuario y de quienes le comparten su calendario.
- `POST /api/v1/calendar` exige `subject` y `dueAt` (inicio). Sin `endAt` dura una hora. Acepta `location`, `description`, `relatedType` con `relatedId` y `assignedToId`, el dueño del calendario (obligatorio si se usa una API Key).
- Son las mismas reuniones del panel "Actividad" de cada registro. Al mover solo el inicio, el evento conserva su duración.
- `PUT /api/v1/calendar/shares` con `userIds` define quiénes ven mi calendario (reemplaza la lista). Es de solo lectura y en un solo sentido: para verse entre los dos, cada uno comparte el suyo.
- Quien ve un calendario compartido no ve el registro relacionado si no tiene permiso sobre él.
- Las API Keys nuevas ya traen el permiso **Calendario**; a las creadas antes hay que dárselo.

### Asistentes de IA (servidor MCP)

El backend publica un servidor MCP en `/mcp` para usar el CRM desde Claude, ChatGPT u otro asistente compatible. Cubre todos los objetos del CRM. Cada persona elige al conectarlo si solo consulta o también crea y edita; nunca puede eliminar.

- Cada persona lo conecta desde el menú del avatar → **Conectar asistentes de IA**, con su propio usuario: el asistente ve lo mismo que ella. En Claude Code: `claude mcp add --transport http crm https://<tu-backend>/mcp` y luego `/mcp`.
- `src/mcp/` tiene las herramientas. Cada una llama al servicio del módulo y declara su permiso con `@RequirePermission`, igual que los controladores.
- Las de crear y editar (`*-write.tools.ts`) llevan además el permiso `crm:write` y no aparecen si la persona autorizó solo consultar.
- Agentes y automatizaciones sin pantalla para iniciar sesión: la misma dirección con una API Key (`Authorization: Bearer crm_…`). Tienen los permisos de la llave y lo que hacen queda a nombre de su integración.
- Lo que cambia un asistente queda a nombre de la persona, con la marca "desde Claude" (el nombre de la aplicación) en el historial (`field_history.via`) y en la actividad (`activities.created_via`).
- `src/oauth/` autoriza las aplicaciones (OAuth 2.1 con PKCE). Solo acepta volver a Claude, a los conectores de ChatGPT o al propio computador (`redirect-uri.ts`). Sus tokens solo sirven en `/mcp`, duran una hora y se renuevan solos; sin uso vencen a los 60 días.
- Variables: `PUBLIC_URL` (dirección pública del backend) y `APP_URL` (la del front).

## Despliegue

**Railway (backend + Postgres):** servicio con *Root Directory* `backend/` (usa el `Dockerfile`), más un Postgres.
Variables: `DATABASE_URL` (por la red privada, sin SSL), `JWT_SECRET`, `PUBLIC_URL`, `APP_URL`, `CORS_ORIGIN=https://<tu-front>.pages.dev`, `ALLOW_SIGNUP=false`.

**Cloudflare Pages (frontend):** *Root directory* `frontend/`, build `npm run build`, salida `dist`.
Variable: `VITE_API_URL=https://<tu-backend>.up.railway.app`. El archivo `public/_redirects` ya maneja las rutas del SPA.

## Fases

1. ✅ Base: auth, usuarios y permisos, API Keys, multi-tenant, auditoría e historial.
2. ✅ Candidatos (API desde el SaaS + deduplicación), cuentas, contactos, actividades, tareas, calendario, documentos (URLs de Drive), conversión.
3. ✅ Productos, oportunidades (kanban, tipo Nueva venta / Renovación), cotizaciones con PDF, listas de precios.
4. Renovaciones automáticas desde el SaaS, webhooks.
5. ✅ Casos (servicio al cliente). Pendiente: informes personalizados, dashboards.
6. ✅ Servidor MCP para asistentes de IA: consultar, crear y editar todos los objetos.
