/** Tipos de documento de una empresa o persona, tal como se imprimen en la cotización. */
export const TAX_ID_TYPES = [
  'NIT',
  'C.C.',
  'C.E.',
  'Pasaporte',
  'RUT',
  'RUC',
  'RFC',
  'CUIT',
  'RIF',
  'CNPJ',
  'Tax ID',
] as const;
export type TaxIdType = (typeof TAX_ID_TYPES)[number];
