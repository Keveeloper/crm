import { BadRequestException, NotFoundException } from '@nestjs/common';
import { In, type EntityManager } from 'typeorm';
import { Account } from '../../accounts/account.entity.js';
import { SupportCase } from '../../cases/case.entity.js';
import { Contact } from '../../contacts/contact.entity.js';
import { Lead } from '../../leads/lead.entity.js';
import { Opportunity } from '../../opportunities/opportunity.entity.js';
import { User } from '../../users/user.entity.js';

/**
 * Registros a los que se pueden ligar actividades y documentos.
 * La clave es la misma del módulo de permisos.
 */
export const RELATED_TYPES = [
  'leads',
  'accounts',
  'contacts',
  'opportunities',
  'cases',
] as const;
export type RelatedType = (typeof RELATED_TYPES)[number];

const ENTITY_BY_TYPE = {
  leads: Lead,
  accounts: Account,
  contacts: Contact,
  opportunities: Opportunity,
  cases: SupportCase,
};

/** Condición SQL: el registro relacionado de la actividad `a` se llama parecido a `:s`. */
export const RELATED_NAME_MATCHES = Object.entries({
  leads: 'r.name ILIKE :s OR r.company ILIKE :s',
  accounts: 'r.name ILIKE :s',
  contacts: 'r.name ILIKE :s',
  opportunities: 'r.name ILIKE :s',
  cases: 'r.number ILIKE :s OR r.subject ILIKE :s',
} satisfies Record<RelatedType, string>)
  .map(
    ([table, match]) =>
      `EXISTS (SELECT 1 FROM ${table} r WHERE r.id = a.relatedId AND (${match}))`,
  )
  .join(' OR ');

/** 404 si el registro no existe en la organización. */
export async function assertRelatedExists(
  manager: EntityManager,
  type: RelatedType,
  id: string,
  organizationId: string,
) {
  const exists = await manager.existsBy(ENTITY_BY_TYPE[type], {
    id,
    organizationId,
  });
  if (!exists) throw new NotFoundException('El registro relacionado no existe');
}

/** Nombres de los registros relacionados, para mostrar "Tarea de: Transportes Valle". */
export async function findRelatedNames(
  manager: EntityManager,
  items: { relatedType: RelatedType | null; relatedId: string | null }[],
): Promise<Map<string, string>> {
  const names = new Map<string, string>();
  for (const type of RELATED_TYPES) {
    const ids = [
      ...new Set(
        items.flatMap((i) =>
          i.relatedType === type && i.relatedId ? [i.relatedId] : [],
        ),
      ),
    ];
    if (!ids.length) continue;
    if (type === 'cases') {
      const cases = await manager.find(SupportCase, {
        select: { id: true, number: true, subject: true },
        where: { id: In(ids) },
      });
      for (const c of cases) names.set(c.id, `${c.number} · ${c.subject}`);
      continue;
    }
    const rows = await manager.find(ENTITY_BY_TYPE[type], {
      select: { id: true, name: true },
      where: { id: In(ids) },
    });
    for (const row of rows) names.set(row.id, row.name);
  }
  return names;
}

/** 400 si el contacto no es de la cuenta. */
export async function assertContactOfAccount(
  manager: EntityManager,
  contactId: string | null | undefined,
  accountId: string | null | undefined,
  organizationId: string,
) {
  if (!contactId) return;
  const exists =
    !!accountId &&
    (await manager.existsBy(Contact, {
      id: contactId,
      accountId,
      organizationId,
    }));
  if (!exists)
    throw new BadRequestException('El contacto no pertenece a la cuenta');
}

/** 400 si el usuario (ej. el propietario elegido) no es un usuario activo de la organización. */
export async function assertActiveUser(
  manager: EntityManager,
  userId: string | null | undefined,
  organizationId: string,
) {
  if (!userId) return;
  const exists = await manager.existsBy(User, {
    id: userId,
    organizationId,
    isActive: true,
  });
  if (!exists)
    throw new BadRequestException(
      'El usuario asignado no existe o está inactivo',
    );
}
