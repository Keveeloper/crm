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

Cuando cobras una mensualidad. Busca antes el id de la cuenta con \`GET /api/v1/accounts?search=<documento>\`. \`externalId\` es el id del pago:

\`\`\`bash
curl -X POST "${url}/api/v1/opportunities" \\
  -H "Authorization: Bearer crm_<id>_<secreto>" \\
  -H "Content-Type: application/json" \\
  -d '{ "name": "Renovación enero", "accountId": "<id de la cuenta>", "type": "renewal", "stage": "won", "amount": 2400000, "externalId": "pago-123" }'
\`\`\`

Un **409** significa que ese pago ya estaba registrado. Solo las renovaciones se pueden crear ganadas; las demás ventas necesitan una cotización aceptada.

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
