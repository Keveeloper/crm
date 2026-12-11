import { fmtMoney } from '@/lib/format'

export function QuoteTotals({
  totals,
}: {
  totals: { subtotal: number; discount: number; tax: number; total: number }
}) {
  return (
    <dl className="ml-auto grid w-full max-w-xs grid-cols-2 gap-y-1.5 border-t border-[#F0F1F4] px-5 py-4 sm:border-0">
      <dt className="text-muted-foreground">Subtotal</dt>
      <dd className="text-right">{fmtMoney(totals.subtotal)}</dd>
      {totals.discount > 0 && (
        <>
          <dt className="text-muted-foreground">Descuento</dt>
          <dd className="text-right">- {fmtMoney(totals.discount)}</dd>
        </>
      )}
      <dt className="text-muted-foreground">IVA</dt>
      <dd className="text-right">{fmtMoney(totals.tax)}</dd>
      <dt className="text-base font-bold">Total</dt>
      <dd className="text-right text-base font-bold text-brand">{fmtMoney(totals.total)}</dd>
    </dl>
  )
}
