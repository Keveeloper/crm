import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { FormField } from '@/components/FormField'
import { Section } from '@/components/PageHeader'
import { PriceBookPicker } from '@/components/records/pickers'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { priceBooksApi } from '@/features/pricebooks/config'
import { productsApi } from '@/features/products/config'
import { api, errorMessage } from '@/lib/api'
import { fmtMoney } from '@/lib/format'
import { BILLING_PERIOD_LABELS, optionsOf } from '@/lib/labels'
import { useCan } from '@/stores/auth.store'
import type { BillingPeriod, PriceBook, Product, Quote, QuoteItem } from '@/types/api'
import { quotesApi } from './api'
import { QuoteTotals } from './QuoteTotals'
import { lineNet, totalsOf } from './totals'

const FREE = '__free__'

/** En el formulario los números son texto, para poder borrarlos mientras se escribe. */
interface DraftLine {
  key: string
  productId: string | null
  name: string
  description: string | null
  quantity: string
  unitPrice: string
  billingPeriod: BillingPeriod
  condition: string
  discountRate: string
  taxRate: string
}

const toDraft = (item: QuoteItem): DraftLine => ({
  key: item.id,
  productId: item.productId,
  name: item.name,
  description: item.description,
  quantity: String(item.quantity),
  unitPrice: String(item.unitPrice),
  billingPeriod: item.billingPeriod,
  condition: item.condition ?? '',
  discountRate: String(item.discountRate),
  taxRate: String(item.taxRate),
})

const toNumbers = (line: DraftLine) => ({
  quantity: Number(line.quantity) || 0,
  unitPrice: Number(line.unitPrice) || 0,
  discountRate: Number(line.discountRate) || 0,
  taxRate: Number(line.taxRate) || 0,
})

/** Precio del producto en la lista; si no está, el base. */
const priceOf = (product: Product, priceBook: PriceBook | null | undefined) =>
  priceBook?.entries?.find((e) => e.productId === product.id)?.price ?? product.price

/** Clave local de una línea sin guardar. No usa crypto.randomUUID: solo existe con HTTPS o en localhost. */
let lineCount = 0
const newLineKey = () => `new-${++lineCount}`

/** Edición de una cotización en borrador: líneas, vigencia y notas. */
export function QuoteEditor({ quote, onDirty }: { quote: Quote; onDirty: (dirty: boolean) => void }) {
  const update = quotesApi.useUpdate(quote.id)
  const canViewProducts = useCan('products', 'view')
  const products = productsApi.useList({ activeOnly: true, limit: 100 })
  const canViewPriceBooks = useCan('pricebooks', 'view')
  const queryClient = useQueryClient()
  const [priceBookId, setPriceBookId] = useState(quote.priceBookId)
  const priceBook = priceBooksApi.useOne(canViewPriceBooks ? (priceBookId ?? undefined) : undefined)
  const pricesReady = !priceBookId || !canViewPriceBooks || !!priceBook.data
  const [lines, setLines] = useState(() => (quote.items ?? []).map(toDraft))
  const [validUntil, setValidUntil] = useState(quote.validUntil ?? '')
  const [notes, setNotes] = useState(quote.notes ?? '')
  const [dirty, setDirty] = useState(false)

  const touch = () => {
    if (dirty) return
    setDirty(true)
    onDirty(true)
  }
  const change = (key: string, changes: Partial<DraftLine>) => {
    setLines((all) => all.map((l) => (l.key === key ? { ...l, ...changes } : l)))
    touch()
  }
  const addLine = () => {
    setLines((all) => [
      ...all,
      { key: newLineKey(), productId: null, name: '', description: null, quantity: '1', unitPrice: '', billingPeriod: 'one_time', condition: '', discountRate: '0', taxRate: '19' },
    ])
    touch()
  }
  const pickProduct = (key: string, productId: string) => {
    const product = products.data?.data.find((p) => p.id === productId)
    if (!product) return change(key, { productId: null })
    change(key, {
      productId: product.id,
      name: product.name,
      description: product.description,
      unitPrice: String(priceOf(product, priceBookId ? priceBook.data : null)),
      billingPeriod: product.billingPeriod,
      taxRate: String(product.taxRate),
    })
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
      setPriceBookId(id)
      setLines((all) =>
        all.map((line) => {
          const product = products.data?.data.find((p) => p.id === line.productId)
          return product ? { ...line, unitPrice: String(priceOf(product, next)) } : line
        }),
      )
      touch()
      if (lines.some((l) => l.productId)) toast.info('Se actualizaron los precios de las líneas')
    } catch (e) {
      toast.error(errorMessage(e))
    }
  }

  const numbers = lines.map(toNumbers)
  const invalid = lines.some((l, i) => !l.name.trim() || l.unitPrice === '' || numbers[i].quantity <= 0)

  const save = () =>
    update.mutate(
      {
        priceBookId,
        validUntil: validUntil || null,
        notes: notes.trim() || null,
        items: lines.map((l, i) => ({
          productId: l.productId,
          name: l.name.trim(),
          description: l.description || null,
          billingPeriod: l.billingPeriod,
          condition: l.condition.trim() || null,
          ...numbers[i],
        })),
      },
      {
        onSuccess: () => {
          setDirty(false)
          onDirty(false)
          toast.success('Cotización guardada')
        },
        onError: (e) => toast.error(errorMessage(e)),
      },
    )

  return (
    <>
      <Section
        title="Productos"
        aside={
          <Button size="sm" variant="outline" onClick={addLine}>
            <Plus /> Agregar línea
          </Button>
        }
      >
        {canViewPriceBooks ? (
          <div className="max-w-80 px-5 pb-4">
            <FormField label="Lista de precios" htmlFor="price-book">
              <PriceBookPicker
                id="price-book"
                value={priceBookId}
                valueLabel={quote.priceBook?.name}
                onChange={changePriceBook}
                disabled={products.isPending}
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
        {lines.length === 0 && <p className="px-5 pb-5 text-muted-foreground">Agrega el primer producto o servicio.</p>}
        <ul>
          {lines.map((line, i) => {
            const number = (key: 'quantity' | 'unitPrice' | 'discountRate' | 'taxRate', label: string, max?: number) => (
              <FormField label={label} htmlFor={`${key}-${line.key}`}>
                <Input
                  id={`${key}-${line.key}`}
                  type="number"
                  min={0}
                  max={max}
                  step="any"
                  value={line[key]}
                  onChange={(e) => change(line.key, { [key]: e.target.value })}
                />
              </FormField>
            )
            // Un producto inactivo o borrado no está en la lista: se muestra como línea libre.
            const known = products.data?.data.some((p) => p.id === line.productId)
            return (
              <li key={line.key} className="flex flex-col gap-3 border-t border-[#F0F1F4] px-5 py-4">
                <div className="grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_auto]">
                  <FormField label="Producto" htmlFor={`product-${line.key}`}>
                    <Select value={known ? line.productId! : FREE} disabled={!canViewProducts || !pricesReady} onValueChange={(v) => pickProduct(line.key, v)}>
                      <SelectTrigger id={`product-${line.key}`} className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={FREE}>Línea libre</SelectItem>
                        {products.data?.data.map((p) => (
                          <SelectItem key={p.id} value={p.id}>
                            {p.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FormField>
                  <FormField label="Nombre en la cotización" htmlFor={`name-${line.key}`}>
                    <Input id={`name-${line.key}`} maxLength={150} value={line.name} onChange={(e) => change(line.key, { name: e.target.value })} />
                  </FormField>
                  <Button
                    variant="ghost"
                    className="self-end text-destructive"
                    aria-label={`Quitar ${line.name || 'línea'}`}
                    onClick={() => {
                      setLines((all) => all.filter((l) => l.key !== line.key))
                      touch()
                    }}
                  >
                    <Trash2 />
                  </Button>
                </div>
                <div className="grid grid-cols-2 gap-3 md:grid-cols-[1fr_1.6fr_1fr_1fr_1.4fr]">
                  {number('quantity', 'Cantidad')}
                  {number('unitPrice', 'Precio sin IVA')}
                  {number('discountRate', 'Descuento %', 100)}
                  {number('taxRate', 'IVA %', 100)}
                  <div className="self-end pb-2.5 text-right font-semibold">{fmtMoney(lineNet(numbers[i]).net)}</div>
                </div>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
                  <FormField label="Cobro" htmlFor={`billing-${line.key}`}>
                    <Select value={line.billingPeriod} onValueChange={(v) => change(line.key, { billingPeriod: v as BillingPeriod })}>
                      <SelectTrigger id={`billing-${line.key}`} className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {optionsOf(BILLING_PERIOD_LABELS).map((o) => (
                          <SelectItem key={o.value} value={o.value}>
                            {o.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FormField>
                  <FormField label="Condición en el PDF" htmlFor={`condition-${line.key}`}>
                    <Input
                      id={`condition-${line.key}`}
                      maxLength={100}
                      placeholder={BILLING_PERIOD_LABELS[line.billingPeriod]}
                      value={line.condition}
                      onChange={(e) => change(line.key, { condition: e.target.value })}
                    />
                  </FormField>
                </div>
                <textarea
                  aria-label="Descripción de la línea"
                  rows={2}
                  maxLength={1000}
                  placeholder="Descripción (opcional)"
                  value={line.description ?? ''}
                  onChange={(e) => change(line.key, { description: e.target.value })}
                  className="w-full rounded-[10px] border border-input bg-white px-3.5 py-2 text-[13px] outline-none focus:border-ring focus:ring-3 focus:ring-ring/20"
                />
              </li>
            )
          })}
        </ul>
        <QuoteTotals totals={totalsOf(numbers)} />
      </Section>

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
                  touch()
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
                touch()
              }}
              className="w-full rounded-[10px] border border-input bg-white px-3.5 py-2.5 text-sm outline-none focus:border-ring focus:ring-3 focus:ring-ring/20"
            />
          </FormField>
        </div>
      </Section>

      <div className="sticky bottom-4 z-10 flex flex-wrap items-center justify-end gap-3 rounded-2xl border border-border bg-white px-5 py-3 shadow-lg">
        <span className="mr-auto text-[13px] text-muted-foreground">
          {invalid ? 'Cada línea necesita nombre, cantidad y precio.' : dirty ? 'Tienes cambios sin guardar.' : 'Todo guardado.'}
        </span>
        <Button disabled={!dirty || invalid || update.isPending} onClick={save}>
          {update.isPending ? 'Guardando…' : 'Guardar cotización'}
        </Button>
      </div>
    </>
  )
}
