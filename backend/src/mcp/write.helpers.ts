import { HttpException } from '@nestjs/common';
import * as z from 'zod';
import { RELATED_TYPES } from '../common/database/related-record.js';
import { WRITE_SCOPE } from '../oauth/scopes.js';
import { CREATES, EDITS, toText } from './mcp.helpers.js';

/** Solo aparecen si el usuario autorizó crear y editar. */
export const CREATE = { annotations: CREATES, scopes: [WRITE_SCOPE] };
export const EDIT = { annotations: EDITS, scopes: [WRITE_SCOPE] };

export const KEEP = 'Envía solo lo que cambia; null borra el dato.';

/** Los servicios reciben los datos ya validados: aquí van los mismos límites de los DTO. */
export const name = (min: number, max: number) =>
  z.string().trim().min(min).max(max);
export const text = (max: number) => z.string().trim().max(max).nullish();
export const email = z.email().max(180).nullish();
export const link = z.url({ protocol: /^https?$/ }).max(500);
export const money = (max: number) =>
  z.number().min(0).max(max).multipleOf(0.01);
export const percent = z.number().min(0).max(100).multipleOf(0.01);
export const ownerId = z
  .uuid()
  .nullish()
  .describe('Propietario (ver buscar_usuarios)');
export const recordId = (what: string) => z.uuid().describe(`Id de ${what}`);

/** El registro es opcional, pero el tipo y el id van juntos. */
export const related = {
  relatedType: z
    .enum(RELATED_TYPES)
    .nullish()
    .describe(
      'leads: candidato, accounts: cuenta, contacts: contacto, opportunities: oportunidad, cases: caso',
    ),
  relatedId: z.uuid().nullish().describe('Id del registro relacionado'),
};

export const allowDuplicates = z
  .boolean()
  .default(false)
  .describe(
    'true solo si el usuario, después de ver los parecidos, pide crearlo igual',
  );

/**
 * La respuesta normal de un error solo lleva el mensaje. Aquí también van sus detalles:
 * los registros parecidos o los documentos que faltan.
 */
export async function withDetails(action: () => Promise<unknown>) {
  try {
    return toText(await action());
  } catch (error) {
    const response = error instanceof HttpException && error.getResponse();
    if (!response || typeof response !== 'object') throw error;
    return {
      isError: true,
      content: [{ type: 'text' as const, text: toText(response) }],
    };
  }
}
