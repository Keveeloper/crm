import { Pencil, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { fmtMoney, fmtPercent } from '@/lib/format'
import { BILLING_PERIOD_LABELS } from '@/lib/labels'
import { cn } from '@/lib/utils'
import type { LineItem } from '@/types/api'
import { lineNet } from './totals'

/** Productos de una cotización o de una oportunidad. Con `onEdit` y `onRemove` cada fila se puede editar y quitar. */
export function LineItemsTable({
  items,
  onEdit,
  onRemove,
  disabled,
}: {
  items: LineItem[]
  onEdit?: (item: LineItem) => void
  onRemove?: (item: LineItem) => void
  disabled?: boolean
}) {
  return (
    <Table>
      <TableHeader>
        <TableRow className="bg-[#FAFBFC]">
          <TableHead className="px-5">Producto</TableHead>
          <TableHead className="hidden text-right sm:table-cell">Cant.</TableHead>
          <TableHead className="hidden text-right sm:table-cell">Precio</TableHead>
          <TableHead className="hidden text-right sm:table-cell">Desc.</TableHead>
          <TableHead className="hidden text-right sm:table-cell">IVA</TableHead>
          <TableHead className={onEdit ? 'text-right' : 'px-5 text-right'}>Valor</TableHead>
          {onEdit && (
            <TableHead className="w-0">
              <span className="sr-only">Acciones</span>
            </TableHead>
          )}
        </TableRow>
      </TableHeader>
      <TableBody>
        {items.map((item) => (
          <TableRow key={item.id}>
            <TableCell className="px-5 py-3 whitespace-normal">
              {onEdit ? (
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onEdit(item)}
                  className="text-left font-semibold break-words text-brand hover:underline"
                >
                  {item.name}
                </button>
              ) : (
                <span className="font-semibold">{item.name}</span>
              )}
              {item.description && (
                // Al editar, completa en el modal; en solo lectura no hay otro lugar donde verla.
                <div className={cn('text-[13px] whitespace-pre-wrap text-muted-foreground', onEdit && 'line-clamp-2')}>{item.description}</div>
              )}
              <div className="text-[13px] text-muted-foreground">{item.condition || BILLING_PERIOD_LABELS[item.billingPeriod]}</div>
              {/* En el celular no caben sus columnas. */}
              <div className="text-[13px] text-muted-foreground sm:hidden">
                {item.quantity} × {fmtMoney(item.unitPrice)}
                {item.discountRate > 0 && ` · Desc. ${fmtPercent(item.discountRate)}`} · IVA {fmtPercent(item.taxRate)}
              </div>
            </TableCell>
            <TableCell className="hidden text-right sm:table-cell">{item.quantity}</TableCell>
            <TableCell className="hidden text-right sm:table-cell">{fmtMoney(item.unitPrice)}</TableCell>
            <TableCell className="hidden text-right sm:table-cell">{item.discountRate ? fmtPercent(item.discountRate) : '—'}</TableCell>
            <TableCell className="hidden text-right sm:table-cell">{fmtPercent(item.taxRate)}</TableCell>
            <TableCell className={onEdit ? 'text-right font-semibold' : 'px-5 text-right font-semibold'}>
              {fmtMoney(lineNet(item).net)}
            </TableCell>
            {onEdit && (
              <TableCell className="pr-3 text-right">
                <Button variant="ghost" size="icon-sm" aria-label={`Editar ${item.name}`} disabled={disabled} onClick={() => onEdit(item)}>
                  <Pencil />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="text-destructive"
                  aria-label={`Quitar ${item.name}`}
                  disabled={disabled}
                  onClick={() => onRemove?.(item)}
                >
                  <Trash2 />
                </Button>
              </TableCell>
            )}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
