export interface Line {
  quantity: number
  unitPrice: number
  discountRate: number
  taxRate: number
}

const round = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100

/** Misma fórmula que el backend (quotes/quote-totals.ts): aquí solo es la vista previa; el que manda es el backend. */
export function lineNet(line: Line) {
  const gross = round(line.quantity * line.unitPrice)
  const discount = round((gross * line.discountRate) / 100)
  return { gross, discount, net: round(gross - discount) }
}

export function totalsOf(lines: Line[]) {
  let subtotal = 0
  let discount = 0
  let tax = 0
  for (const line of lines) {
    const t = lineNet(line)
    subtotal += t.gross
    discount += t.discount
    tax += round((t.net * line.taxRate) / 100)
  }
  return { subtotal: round(subtotal), discount: round(discount), tax: round(tax), total: round(subtotal - discount + tax) }
}
