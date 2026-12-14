import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

/** Guía para integrar otro sistema; debajo, Swagger lista todos los endpoints. */
const guide = (url: string) => `
Permite que otro sistema lea y escriba en el CRM.

## 1. Conectarse

Un administrador crea la llave en el CRM: menú del avatar → **API Keys** → *Nueva API Key*. Se muestra una sola vez.
Envíala en cada petición, siempre desde tu servidor y nunca desde el navegador:

\`\`\`bash
curl "${url}/api/v1/accounts?search=transportes" \\
  -H "Authorization: Bearer crm_<id>_<secreto>"
\`\`\`

- Para probar en esta página, pulsa **Authorize** y pega la llave, sin la palabra Bearer. Ojo: se trabaja sobre los datos reales.
- La llave puede ver, crear y editar, pero no eliminar. Un administrador cambia sus permisos en **Usuarios y permisos**.
- Lo que haga la integración queda a su nombre en el historial.

## 2. Reglas generales

- Los cuerpos van en JSON. Un campo que no existe responde **400**.
- Los listados reciben \`page\`, \`limit\` (máximo 100) y \`search\`, y responden \`{ data, total, page, limit }\`.
- Los valores van en número, sin IVA y sin separadores. Las fechas con hora, en ISO 8601 (\`2026-12-20T15:00:00Z\`).
- \`externalId\` es el id del registro en tu sistema: evita duplicados si repites una petición.

| Código | Significa |
|---|---|
| 400 | Datos no válidos: \`message\` dice cuáles |
| 401 | Falta la llave, es incorrecta o fue revocada |
| 403 | La llave no tiene permiso para eso |
| 404 | El registro no existe |
| 409 | Ya existe o su estado no lo permite |

## 3. Crear o actualizar un candidato

Cuando alguien se registra en tu sistema. \`cliente-123\` es su id allá:

\`\`\`bash
curl -X PUT "${url}/api/v1/leads/by-external-id/cliente-123" \\
  -H "Authorization: Bearer crm_<id>_<secreto>" \\
  -H "Content-Type: application/json" \\
  -d '{ "name": "Carlos Ruiz", "company": "Transportes Valle", "email": "cruiz@tvalle.co", "taxId": "900123456", "city": "Cali" }'
\`\`\`

Responde \`{ "created": true, "lead": { … } }\` y se puede repetir sin duplicar:

- Si ya existe, lo actualiza. Si ya se convirtió en cuenta, lo devuelve sin cambios.
- Si hay un candidato abierto con el mismo documento o correo, le asigna tu id externo.
- Si el documento ya es de una cuenta, responde **409** con \`duplicates\`: esa empresa ya es cliente.

## 4. Registrar una renovación pagada

Cuando cobras una mensualidad. Toda venta se gana con una cotización aceptada, también las renovaciones, así que son cuatro pasos.
Busca antes el id de la cuenta con \`GET /api/v1/accounts?search=<documento>\` y el del producto con \`GET /api/v1/products?search=<nombre>\`.

**Paso 1. Crea la oportunidad**, todavía abierta. \`externalId\` es el id del pago. Guarda el \`id\` que responde:

\`\`\`bash
curl -X POST "${url}/api/v1/opportunities" \\
  -H "Authorization: Bearer crm_<id>_<secreto>" \\
  -H "Content-Type: application/json" \\
  -d '{ "name": "Renovación enero", "accountId": "<id de la cuenta>", "type": "renewal", "externalId": "pago-123" }'
\`\`\`

**Paso 2. Crea la cotización** con lo que cobraste. \`unitPrice\` va sin IVA y \`taxRate\` es el porcentaje de IVA. Guarda su \`id\`:

\`\`\`bash
curl -X POST "${url}/api/v1/quotes" \\
  -H "Authorization: Bearer crm_<id>_<secreto>" \\
  -H "Content-Type: application/json" \\
  -d '{ "opportunityId": "<id de la oportunidad>", "items": [{ "productId": "<id del producto>", "quantity": 1, "unitPrice": 2400000, "taxRate": 19 }] }'
\`\`\`

**Paso 3. Acepta la cotización.** La oportunidad toma sus productos y su valor sin IVA:

\`\`\`bash
curl -X PATCH "${url}/api/v1/quotes/<id de la cotización>/status" \\
  -H "Authorization: Bearer crm_<id>_<secreto>" \\
  -H "Content-Type: application/json" \\
  -d '{ "status": "accepted" }'
\`\`\`

**Paso 4. Gana la oportunidad:**

\`\`\`bash
curl -X PATCH "${url}/api/v1/opportunities/<id de la oportunidad>" \\
  -H "Authorization: Bearer crm_<id>_<secreto>" \\
  -H "Content-Type: application/json" \\
  -d '{ "stage": "won" }'
\`\`\`

- Si no envías \`unitPrice\` ni \`taxRate\`, se usan el precio de la lista de la cuenta (o el precio base) y el IVA del producto. Si lo que vendes no está en el catálogo, envía \`name\` en lugar de \`productId\`; en ese caso \`unitPrice\` es obligatorio y, sin \`taxRate\`, el IVA queda en 0.
- Un **409** en el paso 1 significa que ese pago ya se registró o quedó a medias. Búscalo con \`GET /api/v1/opportunities?externalId=pago-123\`: si su \`stage\` es \`won\`, ya terminó. Si no, mira su cotización con \`GET /api/v1/quotes?opportunityId=<id>\` y sigue desde el paso que falte. Los pasos 3 y 4 se pueden repetir sin problema; el 2 no, porque crea otra cotización.
- Un **409** en el paso 4 significa que la oportunidad no tiene una cotización aceptada.
- Después de ganada, su cotización queda bloqueada.

## 5. Crear un caso de soporte

\`externalId\` es el id del ticket:

\`\`\`bash
curl -X POST "${url}/api/v1/cases" \\
  -H "Authorization: Bearer crm_<id>_<secreto>" \\
  -H "Content-Type: application/json" \\
  -d '{ "subject": "No genera el manifiesto", "accountId": "<id de la cuenta>", "type": "problem", "priority": "high", "origin": "saas", "externalId": "ticket-45" }'
\`\`\`

- \`type\`: \`question\`, \`problem\`, \`request\` o \`billing\`. \`priority\`: \`low\`, \`medium\`, \`high\` o \`urgent\`.
- Queda sin responsable hasta que alguien lo tome. Un **409** significa que ese ticket ya existe.
`;

/** Documentación de la API en /api/docs (y el JSON en /api/docs-json). */
export function setupDocs(app: INestApplication) {
  const url =
    process.env.PUBLIC_URL || `http://localhost:${process.env.PORT ?? 3000}`;
  const config = new DocumentBuilder()
    .setTitle('API del CRM')
    .setDescription(guide(url.replace(/\/$/, '')))
    .setVersion('1.0')
    .addBearerAuth({
      type: 'http',
      scheme: 'bearer',
      description: 'La API Key completa: crm_<id>_<secreto>',
    })
    .build();
  SwaggerModule.setup(
    'api/docs',
    app,
    () => SwaggerModule.createDocument(app, config),
    {
      customSiteTitle: 'API del CRM',
      // Módulos cerrados: primero se lee la guía y se ve la lista completa.
      swaggerOptions: { docExpansion: 'none', tagsSorter: 'alpha' },
    },
  );
}
