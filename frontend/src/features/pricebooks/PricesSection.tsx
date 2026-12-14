import { useState } from 'react'
import { Search } from 'lucide-react'
import { toast } from 'sonner'
import { Section } from '@/components/PageHeader'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { TableSkeleton } from '@/components/skeletons'
import { productsApi } from '@/features/products/config'
import { errorMessage } from '@/lib/api'
import { fmtMoney, fmtPercent } from '@/lib/format'
import { useCan } from '@/stores/auth.store'
import type { PriceBook } from '@/types/api'
import { useSavePrices } from './config'

const draftOf = (priceBook: PriceBook): Record<string, string> =>
  Object.fromEntries((priceBook.entries ?? []).map((e) => [e.productId, String(e.price)]))

/** Precio especial de cada producto. Vacío: se usa el precio base. */
export function PricesSection({ priceBook, canEdit }: { priceBook: PriceBook; canEdit: boolean }) {
  const canViewProducts = useCan('products', 'view')
  const [search, setSearch] = useState('')
  const products = productsApi.useList({ activeOnly: true, limit: 100, search: search || undefined })
  const save = useSavePrices(priceBook.id)
  const [prices, setPrices] = useState(() => draftOf(priceBook))

  const saved = draftOf(priceBook)
  const dirty = [...new Set([...Object.keys(prices), ...Object.keys(saved)])].some((id) => (prices[id] ?? '') !== (saved[id] ?? ''))
  // Con precio, aunque el producto esté inactivo o no quepa en la búsqueda.
  const listed = canViewProducts ? (products.data?.data ?? []) : []
  const others = (priceBook.entries ?? [])
    .map((e) => e.product)
    .filter((p) => !listed.some((l) => l.id === p.id) && p.name.toLowerCase().includes(search.toLowerCase()))
  const rows = [...listed, ...others]

  const submit = () =>
    save.mutate(
      Object.entries(prices)
        .filter(([, price]) => price !== '')
        .map(([productId, price]) => ({ productId, price: Number(price) })),
      {
        onSuccess: (data) => {
          setPrices(draftOf(data))
          toast.success('Precios guardados')
        },
        onError: (e) => toast.error(errorMessage(e)),
      },
    )

  return (
    <Section
      title="Precios"
      aside={
        canEdit && (
          <Button size="sm" disabled={!dirty || save.isPending} onClick={submit}>
            {save.isPending ? 'Guardando…' : 'Guardar precios'}
          </Button>
        )
      }
    >
      <div className="flex flex-col gap-3 px-5 pb-4">
        <p className="text-[13px] text-muted-foreground">
          Los productos sin precio especial se cotizan a su precio base. Todos los precios son sin IVA.
        </p>
        <div className="relative max-w-sm">
          <Search className="absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            aria-label="Buscar producto"
            placeholder="Buscar producto"
            className="pl-10"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>
      <Table>
        <TableHeader>
          <TableRow className="bg-[#FAFBFC]">
            <TableHead className="px-5">Producto</TableHead>
            <TableHead className="text-right">Precio base</TableHead>
            <TableHead className="w-44">Precio en esta lista</TableHead>
            <TableHead className="px-5 text-right">Diferencia</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {products.isPending && <TableSkeleton columns={[undefined, 'text-right', undefined, 'px-5 text-right']} rows={4} />}
          {rows.map((p) => {
            const price = prices[p.id] ?? ''
            const change = price !== '' && p.price > 0 ? Math.round((Number(price) / p.price - 1) * 1000) / 10 : null
            return (
              <TableRow key={p.id}>
                <TableCell className="px-5 font-semibold whitespace-normal">{p.name}</TableCell>
                <TableCell className="text-right">{fmtMoney(p.price)}</TableCell>
                <TableCell>
                  {canEdit ? (
                    <Input
                      type="number"
                      min={0}
                      step="any"
                      aria-label={`Precio de ${p.name}`}
                      placeholder="Precio base"
                      value={price}
                      onChange={(e) => setPrices((all) => ({ ...all, [p.id]: e.target.value }))}
                    />
                  ) : price !== '' ? (
                    fmtMoney(price)
                  ) : (
                    <span className="text-[#9CA3AF]">Precio base</span>
                  )}
                </TableCell>
                <TableCell className="px-5 text-right text-muted-foreground">
                  {change === null ? '—' : `${change > 0 ? '+' : ''}${fmtPercent(change)}`}
                </TableCell>
              </TableRow>
            )
          })}
          {!products.isPending && rows.length === 0 && (
            <TableRow>
              <TableCell colSpan={4} className="py-10 text-center text-muted-foreground">
                {search ? 'Ningún producto coincide.' : 'Crea primero tus productos.'}
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </Section>
  )
}
