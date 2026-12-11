import { ValidateIf } from 'class-validator';

/**
 * Campo opcional que NO acepta `null` (a diferencia de `@IsOptional()`).
 * Úsalo en DTOs de actualización para columnas obligatorias.
 */
export const OptionalNotNull = () =>
  ValidateIf((_obj, value) => value !== undefined);
