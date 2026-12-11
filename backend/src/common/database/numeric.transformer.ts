/** Postgres devuelve `numeric` como texto; en la app se usa como número. */
export const numericTransformer = {
  to: (value?: number | null) => value,
  from: (value: string | null) => (value === null ? null : Number(value)),
};
