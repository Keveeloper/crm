import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { FormField } from '@/components/FormField'
import { Section } from '@/components/PageHeader'
import { PriceBookPicker } from '@/components/records/pickers'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { priceBooksApi } from '@/features/pricebooks/config'
import { productsApi } from '@/features/products/config'
import { api, errorMessage } from '@/lib/api'
import { useCan } from '@/stores/auth.store'
import type { LineItem, PriceBook, Product, Quote } from '@/types/api'
import { quotesApi } from './api'
import { LINES_CHANGED } from './config'
import { LineItemDialog, type LineInput } from './LineItemDialog'
import { LineItemsTable } from './LineItemsTable'
import { QuoteTotals } from './QuoteTotals'

/** Precio del producto en la lista; si no está, el base. */
const priceOf = (product: Product, priceBook: PriceBook | null | undefined) =>
  priceBook?.entries?.find((e) => e.productId === product.id)?.price ?? product.price

const toInput = ({ productId, name, description, quantity, unitPrice, billingPeriod, condition, discountRate, taxRate }: LineItem): LineInput => ({
  productId,
  name,
  description,
  quantity,
  unitPrice,
  billingPeriod,
  condition,
  discountRate,
  taxRate,
})

/** Edición de una cotización en borrador. */
export function QuoteEditor({ quote, onDirty }: { quote: Quote; onDirty: (dirty: boolean) => void }) {
  return (
    <>
      <QuoteProducts quote={quote} />
      <QuoteTerms quote={quote} onDirty={onDirty} />
    </>
  )
}

/** Productos en tabla. Agregar, editar, quitar o cambiar la lista de precios se guarda de inmediato. */
function QuoteProducts({ quote }: { quote: Quote }) {
  const queryClient = useQueryClient()
  const update = quotesApi.useUpdate(quote.id)
  const canViewProducts = useCan('products', 'view')
  const canViewPriceBooks = useCan('pricebooks', 'view')
  const products = productsApi.useList({ activeOnly: true, limit: 100 })
  const priceBook = priceBooksApi.useOne(canViewPriceBooks ? (quote.priceBookId ?? undefined) : undefined)
  const pricesReady = !quote.priceBookId || !canViewPriceBooks || !!priceBook.data
  /** La línea que se edita, o 'new' para agregar. */
  const [editing, setEditing] = useState<LineItem | 'new' | null>(null)
  const [removing, setRemoving] = useState<LineItem | null>(null)
  const items = quote.items ?? []

  /** La API recibe la lista completa. La respuesta queda en caché para que el siguiente cambio parta de ella. */
  const save = async (lines: LineInput[], changes: { priceBookId?: string | null } = {}) => {
    const saved = await update.mutateAsync({ ...changes, items: lines })
    queryClient.setQueryData(['quotes', quote.id], saved)
  }
  /** Cambia una línea, o la quita si no hay `line`. */
  const replace = (item: LineItem, line?: LineInput) => {
    if (!items.some((i) => i.id === item.id)) throw new Error(LINES_CHANGED)
    return save(items.flatMap((i) => (i.id !== item.id ? toInput(i) : (line ?? []))))
  }

  const saveLine = async (line: LineInput) => {
    if (editing === 'new') await save([...items.map(toInput), line])
    else if (editing) await replace(editing, line)
    toast.success(editing === 'new' ? 'Producto agregado' : 'Producto actualizado')
  }

  const remove = async () => {
    try {
      await replace(removing!)
      toast.success('Producto quitado')
      setRemoving(null)
    } catch (e) {
      toast.error(errorMessage(e, LINES_CHANGED))
    }
  }

  /** Cambia la lista y pone sus precios en las líneas que tienen producto. */
  const changePriceBook = async (id: string | null) => {
    try {
      const next = id
        ? await queryClient.fetchQuery({
            queryKey: ['pricebooks', id],
            queryFn: async () => (await api.get<PriceBook>(`/pricebooks/${id}`)).data,
          })
        : null
      const lines = items.map((item) => {
        const product = products.data?.data.find((p) => p.id === item.productId)
        return { ...toInput(item), ...(product && { unitPrice: priceOf(product, next) }) }
      })
      await save(lines, { priceBookId: id })
      toast.success('Lista de precios cambiada', {
        description: items.some((i) => i.productId) ? 'Se actualizaron los precios de los productos.' : undefined,
      })
    } catch (e) {
      toast.error(errorMessage(e))
    }
  }

  return (
    <Section
      title="Productos"
      aside={
        <Button size="sm" variant="outline" disabled={update.isPending} onClick={() => setEditing('new')}>
          <Plus /> Agregar producto
        </Button>
      }
    >
      {canViewPriceBooks ? (
        <div className="max-w-80 px-5 pb-4">
          <FormField label="Lista de precios" htmlFor="price-book">
            <PriceBookPicker
              id="price-book"
              value={quote.priceBookId}
              valueLabel={quote.priceBook?.name}
              onChange={changePriceBook}
              disabled={products.isPending || update.isPending}
            />
          </FormField>
        </div>
      ) : (
        quote.priceBook && (
          <p className="px-5 pb-4 text-[13px] text-warning">
            Esta cotización usa la lista “{quote.priceBook.name}”, que no puedes ver: revisa los precios de los productos que agregues.
          </p>
        )
      )}
      {items.length === 0 ? (
        <p className="px-5 pb-5 text-muted-foreground">Agrega el primer producto o servicio.</p>
      ) : (
        <>
          <LineItemsTable items={items} onEdit={setEditing} onRemove={setRemoving} disabled={update.isPending} />
          <QuoteTotals totals={quote} />
        </>
      )}

      {editing && (
        <LineItemDialog
          item={editing === 'new' ? null : editing}
          products={canViewProducts && pricesReady ? products.data?.data : undefined}
          priceOf={(product) => priceOf(product, quote.priceBookId ? priceBook.data : null)}
          onSave={saveLine}
          onClose={() => setEditing(null)}
        />
      )}
      <ConfirmDialog
        open={!!removing}
        onOpenChange={(open) => !open && setRemoving(null)}
        title="Quitar producto"
        description={`Se quitará “${removing?.name}” de ${quote.number}.`}
        confirmLabel="Quitar"
        pending={update.isPending}
        onConfirm={remove}
      />
    </Section>
  )
}

/** Vigencia y notas: se escriben y se guardan con su botón. */
function QuoteTerms({ quote, onDirty }: { quote: Quote; onDirty: (dirty: boolean) => void }) {
  const update = quotesApi.useUpdate(quote.id)
  const [validUntil, setValidUntil] = useState(quote.validUntil ?? '')
  const [notes, setNotes] = useState(quote.notes ?? '')
  const [dirty, setDirty] = useState(false)
  const mark = (value: boolean) => {
    setDirty(value)
    onDirty(value)
  }

  const save = () =>
    update.mutate(
      { validUntil: validUntil || null, notes: notes.trim() || null },
      {
        onSuccess: () => {
          mark(false)
          toast.success('Vigencia y condiciones guardadas')
        },
        onError: (e) => toast.error(errorMessage(e)),
      },
    )

  return (
    <Section title="Vigencia y condiciones">
      <div className="flex flex-col gap-4 px-5 pb-5">
        <div className="max-w-56">
          <FormField label="Válida hasta" htmlFor="valid-until">
            <Input
              id="valid-until"
              type="date"
              value={validUntil}
              onChange={(e) => {
                setValidUntil(e.target.value)
                mark(true)
              }}
            />
          </FormField>
        </div>
        <FormField label="Notas y condiciones (salen en el PDF)" htmlFor="quote-notes">
          <textarea
            id="quote-notes"
            rows={5}
            maxLength={5000}
            value={notes}
            onChange={(e) => {
              setNotes(e.target.value)
              mark(true)
            }}
            className="w-full rounded-[10px] border border-input bg-field px-3.5 py-2.5 text-sm outline-none focus:border-ring focus:ring-3 focus:ring-ring/20"
          />
        </FormField>
        <div className="flex flex-wrap items-center justify-end gap-3">
          {dirty && <span className="text-[13px] text-muted-foreground">Tienes cambios sin guardar.</span>}
          <Button disabled={!dirty || update.isPending} onClick={save}>
            {update.isPending ? 'Guardando…' : 'Guardar condiciones'}
          </Button>
        </div>
      </div>
    </Section>
  )
}
