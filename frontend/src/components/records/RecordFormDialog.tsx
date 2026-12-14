import { useState } from 'react'
import { AxiosError } from 'axios'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { Link } from 'react-router'
import { FormError, FormField } from '@/components/FormField'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { errorMessage } from '@/lib/api'
import { toIso } from '@/lib/format'
import { cn } from '@/lib/utils'
import { AccountPicker, ContactPicker, PriceBookPicker, RelatedPicker, UserPicker } from './pickers'
import type { FieldDef, FieldSection } from './fields'

type Values = Record<string, unknown>

interface Duplicate {
  id: string
  name?: string
  company?: string | null
  taxId?: string | null
  email?: string | null
}

/**
 * Formulario de crear / editar un registro a partir de su definición de campos.
 * - Los campos vacíos se envían como `null` (para borrarlos al editar).
 * - Al editar solo se envían los campos que cambiaron.
 * - Si la API responde 409 con posibles duplicados, los muestra y permite crear de todas formas.
 */
export function RecordFormDialog({
  open,
  onOpenChange,
  title,
  sections,
  initialValues = {},
  initialLabels = {},
  submitLabel = 'Guardar',
  onSubmit,
  duplicateLinks,
  mode,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  sections: FieldSection[]
  initialValues?: Values
  /** Texto a mostrar para campos de referencia (ej. nombre de la cuenta). */
  initialLabels?: Record<string, string | null | undefined>
  submitLabel?: string
  onSubmit: (values: Values, options: { allowDuplicates: boolean }) => Promise<unknown>
  /** Rutas para los duplicados: { leads: '/leads', accounts: '/accounts' }. */
  duplicateLinks?: Record<string, string>
  /** Por defecto: editar si hay valores iniciales. */
  mode?: 'create' | 'edit'
}) {
  const form = useForm<Values>({ defaultValues: initialValues })
  const { errors, dirtyFields, isSubmitting } = form.formState
  const accountId = useWatch({ control: form.control, name: 'accountId' }) as string | undefined
  const hasContact = sections.some((s) => s.fields.some((f) => f.type === 'contact'))
  const [error, setError] = useState<string | null>(null)
  const [duplicates, setDuplicates] = useState<Record<string, Duplicate[]> | null>(null)
  const [labels, setLabels] = useState(initialLabels)
  const isEdit = (mode ?? (Object.keys(initialValues).length > 0 ? 'edit' : 'create')) === 'edit'

  const submit = (allowDuplicates: boolean) =>
    form.handleSubmit(async (values) => {
      setError(null)
      // Al crear se omiten los vacíos (aplican los valores por defecto); al editar, vacío = borrar.
      const keys = isEdit
        ? Object.keys(dirtyFields)
        : Object.keys(values).filter((k) => values[k] !== '' && values[k] !== null && values[k] !== undefined)
      const numeric = new Set(
        sections.flatMap((s) => s.fields).filter((f) => f.type === 'number' || f.type === 'money').map((f) => f.key),
      )
      const dateTimes = new Set(sections.flatMap((s) => s.fields).filter((f) => f.type === 'datetime').map((f) => f.key))
      const toPayload = (k: string) => {
        if (values[k] === '') return null
        if (numeric.has(k)) return Number(values[k])
        return dateTimes.has(k) ? toIso(values[k] as string) : values[k]
      }
      const payload = Object.fromEntries(
        keys.filter((k) => !(numeric.has(k) && values[k] === '')).map((k) => [k, toPayload(k)]),
      )
      if (isEdit && keys.length === 0) return onOpenChange(false)
      try {
        await onSubmit(payload, { allowDuplicates })
        setDuplicates(null)
        onOpenChange(false)
      } catch (e) {
        const data = e instanceof AxiosError ? (e.response?.data as { duplicates?: unknown }) : undefined
        if (e instanceof AxiosError && e.response?.status === 409 && data?.duplicates) {
          const d = data.duplicates
          setDuplicates(Array.isArray(d) ? { accounts: d as Duplicate[] } : (d as Record<string, Duplicate[]>))
        }
        setError(errorMessage(e))
      }
    })()

  const renderField = (field: FieldDef) => {
    const id = `f-${field.key}`
    const rules = { required: field.required ? 'Campo obligatorio' : false }
    switch (field.type) {
      case 'textarea':
        return (
          <textarea
            id={id}
            rows={3}
            className="w-full rounded-[10px] border border-input bg-field px-3.5 py-2.5 text-sm outline-none focus:border-ring focus:ring-3 focus:ring-ring/20"
            {...form.register(field.key, rules)}
          />
        )
      case 'checkbox':
        return (
          <label className="flex h-11 items-center gap-2.5">
            <input type="checkbox" className="size-4 accent-brand" {...form.register(field.key)} />
            <span className="text-sm">{field.placeholder ?? 'Sí'}</span>
          </label>
        )
      case 'select':
        return (
          <Controller
            control={form.control}
            name={field.key}
            rules={rules}
            render={({ field: f }) => (
              <Select value={(f.value as string) ?? ''} onValueChange={f.onChange}>
                <SelectTrigger id={id} className="w-full">
                  <SelectValue placeholder="Selecciona…" />
                </SelectTrigger>
                <SelectContent>
                  {field.options?.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        )
      case 'user':
        return (
          <Controller
            control={form.control}
            name={field.key}
            rules={rules}
            render={({ field: f }) => (
              <UserPicker id={id} value={f.value as string | null} onChange={f.onChange} allowEmpty={!field.required} />
            )}
          />
        )
      case 'account':
        return (
          <Controller
            control={form.control}
            name={field.key}
            rules={rules}
            render={({ field: f }) => (
              <AccountPicker
                value={f.value as string | null}
                valueLabel={labels[field.key]}
                onChange={(value, label) => {
                  f.onChange(value)
                  // El contacto es de la cuenta anterior: hay que elegirlo de nuevo.
                  if (hasContact) form.setValue('contactId', '', { shouldDirty: true })
                  setLabels((l) => ({ ...l, [field.key]: label }))
                }}
              />
            )}
          />
        )
      case 'contact':
        return (
          <Controller
            control={form.control}
            name={field.key}
            render={({ field: f }) => (
              <ContactPicker id={id} accountId={accountId} value={f.value as string | null} onChange={f.onChange} />
            )}
          />
        )
      case 'related':
        return (
          <Controller
            control={form.control}
            name={field.key}
            rules={{ validate: (v) => !(v as string)?.endsWith(':') || 'Elige el registro de la lista' }}
            render={({ field: f }) => (
              <RelatedPicker
                id={id}
                value={(f.value as string) ?? ''}
                valueLabel={labels[field.key]}
                onChange={(value, label) => {
                  f.onChange(value)
                  setLabels((l) => ({ ...l, [field.key]: label }))
                }}
              />
            )}
          />
        )
      case 'datetime':
        return <Input id={id} type="datetime-local" {...form.register(field.key, rules)} />
      case 'pricebook':
        return (
          <Controller
            control={form.control}
            name={field.key}
            render={({ field: f }) => (
              <PriceBookPicker
                id={id}
                value={f.value as string | null}
                valueLabel={initialLabels[field.key]}
                onChange={(v) => f.onChange(v ?? '')}
              />
            )}
          />
        )
      case 'number':
      case 'money':
        return (
          <Input
            id={id}
            type="number"
            step={field.type === 'money' ? '0.01' : 'any'}
            min={field.min ?? 0}
            max={field.max}
            placeholder={field.placeholder}
            {...form.register(field.key, {
              ...rules,
              min: { value: field.min ?? 0, message: `Mínimo ${field.min ?? 0}` },
              max: field.max === undefined ? undefined : { value: field.max, message: `Máximo ${field.max}` },
            })}
          />
        )
      default:
        return (
          <Input
            id={id}
            type={field.type ?? 'text'}
            placeholder={field.placeholder}
            {...form.register(field.key, rules)}
          />
        )
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[680px]">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription className="sr-only">Formulario</DialogDescription>
        </DialogHeader>
        <form
          id="record-form"
          noValidate
          onSubmit={(e) => {
            e.preventDefault()
            submit(false)
          }}
          className="flex flex-col gap-5"
        >
          {sections.map((section) => (
            <fieldset key={section.title} className="flex flex-col gap-3">
              <legend className="mb-1 text-[13px] font-bold tracking-wide text-muted-foreground uppercase">
                {section.title}
              </legend>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {section.fields.map((field) => (
                  <div key={field.key} className={cn((field.wide || field.type === 'textarea') && 'sm:col-span-2')}>
                    <FormField
                      label={field.label + (field.required ? ' *' : '')}
                      htmlFor={`f-${field.key}`}
                      error={errors[field.key]?.message as string | undefined}
                    >
                      {renderField(field)}
                    </FormField>
                  </div>
                ))}
              </div>
            </fieldset>
          ))}

          {duplicates && (
            <div className="rounded-xl border border-[#F5D9B8] dark:border-warning/40 bg-warning-soft p-3 text-[13px]">
              <b className="text-warning">Posibles duplicados</b>
              <ul className="mt-1.5 flex flex-col gap-1">
                {Object.entries(duplicates).flatMap(([type, items]) =>
                  items.map((d) => (
                    <li key={d.id}>
                      {duplicateLinks?.[type] ? (
                        <Link to={`${duplicateLinks[type]}/${d.id}`} target="_blank" className="font-semibold text-brand hover:underline">
                          {d.company ?? d.name}
                        </Link>
                      ) : (
                        <b>{d.company ?? d.name}</b>
                      )}
                      <span className="text-muted-foreground">
                        {' '}
                        · {type === 'accounts' ? 'Cuenta' : 'Candidato'}
                        {d.taxId && ` · ${d.taxId}`}
                        {d.email && ` · ${d.email}`}
                      </span>
                    </li>
                  )),
                )}
              </ul>
            </div>
          )}
          {!duplicates && <FormError message={error} />}
        </form>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          {duplicates && (
            <Button variant="outline" disabled={isSubmitting} onClick={() => submit(true)}>
              Crear de todas formas
            </Button>
          )}
          <Button type="submit" form="record-form" disabled={isSubmitting}>
            {isSubmitting ? 'Guardando…' : submitLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
