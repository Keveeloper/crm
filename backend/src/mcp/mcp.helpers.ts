import type { ToolOptions } from '@nestjs/mcp';
import * as z from 'zod';

/** Sin esto, Claude pide confirmación en cada consulta. */
export const READ_ONLY: ToolOptions['annotations'] = {
  readOnlyHint: true,
  openWorldHint: false,
};

export const CREATES: ToolOptions['annotations'] = {
  readOnlyHint: false,
  destructiveHint: false,
  openWorldHint: false,
};
/** Reemplaza datos: las aplicaciones suelen pedir confirmación. */
export const EDITS: ToolOptions['annotations'] = {
  ...CREATES,
  destructiveHint: true,
  idempotentHint: true,
};

export const LIMIT = 25;

export const page = z
  .number()
  .int()
  .min(1)
  .default(1)
  .describe(`Página de resultados (${LIMIT} por página)`);
export const search = (fields: string) =>
  z.string().optional().describe(`Texto a buscar en: ${fields}`);
export const mine = z
  .boolean()
  .default(false)
  .describe('true: solo los del usuario conectado');
export const date = z.iso.date();
export const byId = z.object({
  id: z.uuid().describe('El id que devuelve la herramienta de búsqueda'),
});

export const owner = (isMine: boolean) => (isMine ? 'me' : undefined);

/** Campos internos que a la IA no le sirven. */
const HIDDEN = new Set(['organizationId', 'createdById', 'updatedById']);

/** Respuesta en JSON, sin campos vacíos ni internos, para no gastar contexto. */
export const toText = (value: unknown) =>
  JSON.stringify(value, (key, item: unknown) =>
    item === null || HIDDEN.has(key) ? undefined : item,
  );
