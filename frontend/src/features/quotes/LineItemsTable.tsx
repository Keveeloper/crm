import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { fmtMoney, fmtPercent } from '@/lib/format'
import type { LineItem } from '@/types/api'
import { lineNet } from './totals'

/** Productos de una cotización o de una oportunidad, solo lectura. */
export function LineItemsTable({ items }: { items: LineItem[] }) {
  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow className="bg-[#FAFBFC]">
            <TableHead className="px-5">Descripción</TableHead>
            <TableHead className="text-right">Cant.</TableHead>
            <TableHead className="text-right">Precio</TableHead>
            <TableHead className="hidden text-right sm:table-cell">Desc.</TableHead>
            <TableHead className="hidden text-right sm:table-cell">IVA</TableHead>
            <TableHead className="px-5 text-right">Valor</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((item) => (
            <TableRow key={item.id}>
              <TableCell className="px-5 py-3 whitespace-normal">
                <span className="font-semibold">{item.name}</span>
                {item.description && <div className="text-[13px] whitespace-pre-wrap text-muted-foreground">{item.description}</div>}
                {/* En el celular no caben sus columnas. */}
                <div className="text-[13px] text-muted-foreground sm:hidden">
                  {item.discountRate > 0 && `Desc. ${fmtPercent(item.discountRate)} · `}IVA {fmtPercent(item.taxRate)}
                </div>
              </TableCell>
              <TableCell className="text-right">{item.quantity}</TableCell>
              <TableCell className="text-right">{fmtMoney(item.unitPrice)}</TableCell>
              <TableCell className="hidden text-right sm:table-cell">{item.discountRate ? fmtPercent(item.discountRate) : '—'}</TableCell>
              <TableCell className="hidden text-right sm:table-cell">{fmtPercent(item.taxRate)}</TableCell>
              <TableCell className="px-5 text-right font-semibold">{fmtMoney(lineNet(item).net)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
