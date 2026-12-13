import { quoteTotals } from '../quotes/quote-totals.js';
import type { Quote } from '../quotes/quote.entity.js';

const DAY = 86_400_000;

/** Cotización inventada para la vista previa de una plantilla. */
export function sampleQuote(preparedBy: string): Quote {
  const items = [
    {
      name: 'Producto o servicio de ejemplo',
      description: 'Descripción de lo que incluye.',
      quantity: 2,
      unitPrice: 650_000,
      billingPeriod: 'monthly',
      condition: null,
      discountRate: 10,
      taxRate: 19,
    },
    {
      name: 'Otro producto',
      description: null,
      quantity: 1,
      unitPrice: 300_000,
      billingPeriod: 'one_time',
      condition: null,
      discountRate: 0,
      taxRate: 19,
    },
  ];
  return {
    number: 'COT-0001',
    createdAt: new Date(),
    validUntil: new Date(Date.now() + 30 * DAY).toISOString().slice(0, 10),
    notes: 'Aquí salen las notas y condiciones de la cotización.',
    createdBy: { name: preparedBy },
    opportunity: {
      name: 'Nombre de la oportunidad',
      account: {
        name: 'Cliente de ejemplo S.A.S',
        taxIdType: 'NIT',
        taxId: '900123456-7',
        address: 'Calle 10 # 20 - 30',
        city: 'Bogotá',
        phone: '300 123 4567',
      },
      contact: { name: 'Laura Pérez', email: 'cliente@ejemplo.com' },
    },
    items,
    ...quoteTotals(items),
  } as unknown as Quote;
}
