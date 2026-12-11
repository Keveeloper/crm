import { describe, expect, it } from 'vitest';
import { lineTotals, quoteTotals } from './quote-totals.js';

describe('totales de cotización', () => {
  it('calcula el IVA sobre el valor con descuento', () => {
    expect(
      lineTotals({
        quantity: 2,
        unitPrice: 1_000_000,
        discountRate: 10,
        taxRate: 19,
      }),
    ).toEqual({
      gross: 2_000_000,
      discount: 200_000,
      net: 1_800_000,
      tax: 342_000,
    });
  });

  it('suma líneas con distinto IVA', () => {
    expect(
      quoteTotals([
        { quantity: 1, unitPrice: 2_400_000, discountRate: 0, taxRate: 0 },
        { quantity: 1, unitPrice: 900_000, discountRate: 0, taxRate: 19 },
      ]),
    ).toEqual({
      subtotal: 3_300_000,
      discount: 0,
      tax: 171_000,
      total: 3_471_000,
    });
  });

  it('redondea a dos decimales y da cero sin líneas', () => {
    expect(
      quoteTotals([
        { quantity: 3, unitPrice: 0.1, discountRate: 0, taxRate: 19 },
      ]),
    ).toEqual({ subtotal: 0.3, discount: 0, tax: 0.06, total: 0.36 });
    expect(quoteTotals([]).total).toBe(0);
  });
});
