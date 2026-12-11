export interface QuoteLine {
  quantity: number;
  unitPrice: number;
  /** % */
  discountRate: number;
  /** % */
  taxRate: number;
}

const round = (value: number) =>
  Math.round((value + Number.EPSILON) * 100) / 100;

/** Valores de una línea: bruto, descuento, neto (sin IVA) e IVA. */
export function lineTotals(line: QuoteLine) {
  const gross = round(line.quantity * line.unitPrice);
  const discount = round((gross * line.discountRate) / 100);
  const net = round(gross - discount);
  const tax = round((net * line.taxRate) / 100);
  return { gross, discount, net, tax };
}

/** Totales de la cotización. El IVA se calcula sobre el valor ya con descuento. */
export function quoteTotals(lines: QuoteLine[]) {
  let subtotal = 0;
  let discount = 0;
  let tax = 0;
  for (const line of lines) {
    const t = lineTotals(line);
    subtotal += t.gross;
    discount += t.discount;
    tax += t.tax;
  }
  return {
    subtotal: round(subtotal),
    discount: round(discount),
    tax: round(tax),
    total: round(subtotal - discount + tax),
  };
}
