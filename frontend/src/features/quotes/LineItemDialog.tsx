import { useState } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { FormError, FormField } from '@/components/FormField'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { errorMessage } from '@/lib/api'
import { fmtMoney } from '@/lib/format'
import { BILLING_PERIOD_LABELS, optionsOf } from '@/lib/labels'
import type { BillingPeriod, LineItem, Product } from '@/types/api'
import { LINES_CHANGED } from './config'
import { lineNet } from './totals'

const FREE = '__free__'

/** Lo que se guarda de una línea; su id lo pone el backend. */
export type LineInput = Omit<LineItem, 'id'>

/** En el formulario los números son texto, para poder borrarlos mientras se escribe. */
type Values = Record<'productId' | 'name' | 'description' | 'condition' | 'quantity' | 'unitPrice' | 'discountRate' | 'taxRate', string> & {
  billingPeriod: BillingPeriod
}

const valuesOf = (item: LineItem | null): Values => ({
  productId: item ? (item.productId ?? FREE) : '',
  name: item?.name ?? '',
  description: item?.description ?? '',
  condition: item?.condition ?? '',
  quantity: String(item?.quantity ?? 1),
  unitPrice: String(item?.unitPrice ?? ''),
  discountRate: String(item?.discountRate ?? 0),
  taxRate: String(item?.taxRate ?? 19),
  billingPeriod: item?.billingPeriod ?? 'one_time',
})

const toLine = (v: Values): LineInput => ({
  productId: v.productId && v.productId !== FREE ? v.productId : null,
  name: v.name.trim(),
  description: v.description.trim() || null,
  condition: v.condition.trim() || null,
  quantity: Number(v.quantity) || 0,
  unitPrice: Number(v.unitPrice) || 0,
  discountRate: Number(v.discountRate) || 0,
  taxRate: Number(v.taxRate) || 0,
  billingPeriod: v.billingPeriod,
})

const twoDecimals = (value: string) => /^\d*\.?\d{0,2}$/.test(value) || 'Máximo 2 decimales'
const percent = { validate: twoDecimals, min: { value: 0, message: 'Entre 0 y 100' }, max: { value: 100, message: 'Entre 0 y 100' } }

/** Agregar o editar un producto de la cotización. */
export function LineItemDialog({
  item,
  products,
  priceOf,
  onSave,
  onClose,
}: {
  /** Sin línea: agrega una nueva. */
  item: LineItem | null
  /** Sin productos (cargando o sin permiso) solo se puede escribir una línea libre. */
  products: Product[] | undefined
  priceOf: (product: Product) => number
  onSave: (line: LineInput) => Promise<void>
  onClose: () => void
}) {
  const form = useForm<Values>({ defaultValues: valuesOf(item) })
  const [error, setError] = useState<string | null>(null)
  const { errors, isSubmitting } = form.formState
  const values = useWatch({ control: form.control }) as Values
  // Un producto inactivo o borrado no está en la lista, pero la línea lo conserva.
  const unlisted = item?.productId && !products?.some((p) => p.id === item.productId)

  const pickProduct = (id: string) => {
    form.setValue('productId', id)
    const product = products?.find((p) => p.id === id)
    if (!product) return
    form.setValue('name', product.name)
    form.setValue('description', product.description ?? '')
    form.setValue('unitPrice', String(priceOf(product)))
    form.setValue('billingPeriod', product.billingPeriod)
    form.setValue('taxRate', String(product.taxRate))
    form.clearErrors()
  }

  const submit = form.handleSubmit(async (v) => {
    setError(null)
    try {
      await onSave(toLine(v))
      onClose()
    } catch (e) {
      setError(errorMessage(e, LINES_CHANGED))
    }
  })

  return (
    <Dialog open onOpenChange={(open) => !open && !isSubmitting && onClose()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-[640px]">
        <form noValidate onSubmit={submit} className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle>{item ? 'Editar producto' : 'Agregar producto'}</DialogTitle>
            <DialogDescription>Elige uno del catálogo o escribe una línea libre. Los cambios aplican solo a esta cotización.</DialogDescription>
          </DialogHeader>
          <FormField label="Producto" htmlFor="line-product">
            <Select value={values.productId} onValueChange={pickProduct}>
              <SelectTrigger id="line-product" className="w-full">
                <SelectValue placeholder="Elige un producto" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={FREE}>Línea libre</SelectItem>
                {unlisted && <SelectItem value={item.productId!}>{item.name}</SelectItem>}
                {products?.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>
          <FormField label="Nombre en la cotización" htmlFor="line-name" error={errors.name?.message}>
            <Input
              id="line-name"
              maxLength={150}
              {...form.register('name', { validate: (v) => !!v.trim() || 'Campo obligatorio' })}
            />
          </FormField>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-[1fr_1.6fr_1fr_1fr]">
            <FormField label="Cantidad" htmlFor="line-quantity" error={errors.quantity?.message}>
              <Input
                id="line-quantity"
                type="number"
                min={0}
                step="any"
                {...form.register('quantity', { validate: { positive: (v) => Number(v) > 0 || 'Mayor que 0', twoDecimals } })}
              />
            </FormField>
            <FormField label="Precio sin IVA" htmlFor="line-price" error={errors.unitPrice?.message}>
              <Input
                id="line-price"
                type="number"
                min={0}
                step="any"
                {...form.register('unitPrice', {
                  required: 'Campo obligatorio',
                  min: { value: 0, message: 'No puede ser negativo' },
                  validate: twoDecimals,
                })}
              />
            </FormField>
            <FormField label="Descuento %" htmlFor="line-discount" error={errors.discountRate?.message}>
              <Input id="line-discount" type="number" min={0} max={100} step="any" {...form.register('discountRate', percent)} />
            </FormField>
            <FormField label="IVA %" htmlFor="line-tax" error={errors.taxRate?.message}>
              <Input id="line-tax" type="number" min={0} max={100} step="any" {...form.register('taxRate', percent)} />
            </FormField>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
            <FormField label="Cobro" htmlFor="line-billing">
              <Controller
                control={form.control}
                name="billingPeriod"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="line-billing" className="w-full">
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
                )}
              />
            </FormField>
            <FormField label="Condición en el PDF" htmlFor="line-condition">
              <Input
                id="line-condition"
                maxLength={100}
                placeholder={BILLING_PERIOD_LABELS[values.billingPeriod]}
                {...form.register('condition')}
              />
            </FormField>
          </div>
          <FormField label="Descripción (opcional)" htmlFor="line-description">
            <textarea
              id="line-description"
              rows={3}
              maxLength={1000}
              className="w-full rounded-[10px] border border-input bg-field px-3.5 py-2.5 text-sm outline-none focus:border-ring focus:ring-3 focus:ring-ring/20"
              {...form.register('description')}
            />
          </FormField>
          <FormError message={error} />
          <DialogFooter className="items-center">
            <span className="mr-auto text-muted-foreground max-sm:order-last max-sm:mb-1 max-sm:ml-auto">
              Valor sin IVA: <b className="text-foreground">{fmtMoney(lineNet(toLine(values)).net)}</b>
            </span>
            <Button type="button" variant="ghost" className="max-sm:w-full" disabled={isSubmitting} onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" className="max-sm:w-full" disabled={isSubmitting}>
              {isSubmitting ? 'Guardando…' : item ? 'Guardar' : 'Agregar'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
