import {
  QueryFailedError,
  type ObjectLiteral,
  type SelectQueryBuilder,
} from 'typeorm';

/** Agrega al query el id y nombre de quien creó y modificó el registro. */
export function withAuditUsers<T extends ObjectLiteral>(
  qb: SelectQueryBuilder<T>,
  alias: string,
): SelectQueryBuilder<T> {
  return qb
    .leftJoin(`${alias}.createdBy`, 'createdBy')
    .addSelect(['createdBy.id', 'createdBy.name'])
    .leftJoin(`${alias}.updatedBy`, 'updatedBy')
    .addSelect(['updatedBy.id', 'updatedBy.name']);
}

/** true si el error es una violación de índice único de PostgreSQL. */
export function isUniqueViolation(error: unknown): boolean {
  return (
    error instanceof QueryFailedError &&
    (error.driverError as { code?: string } | undefined)?.code === '23505'
  );
}

/** true si el error es por un registro referenciado por otro (llave foránea o RESTRICT). */
export function isForeignKeyViolation(error: unknown): boolean {
  const code =
    error instanceof QueryFailedError
      ? (error.driverError as { code?: string } | undefined)?.code
      : undefined;
  return code === '23503' || code === '23001';
}

/** Agrega al query el id y nombre del propietario (`owner`). */
export function withOwner<T extends ObjectLiteral>(
  qb: SelectQueryBuilder<T>,
  alias: string,
): SelectQueryBuilder<T> {
  return qb
    .leftJoin(`${alias}.owner`, 'owner')
    .addSelect(['owner.id', 'owner.name']);
}
