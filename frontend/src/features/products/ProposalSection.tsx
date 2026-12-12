import { useState } from 'react'
import { Pencil } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { FormError, FormField } from '@/components/FormField'
import { Section } from '@/components/PageHeader'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { errorMessage } from '@/lib/api'
import type { Product, Proposal, ProposalBlock } from '@/types/api'
import { productsApi } from './config'

interface Field {
  key: keyof Proposal
  label: string
  /** text: una línea · area: párrafo · list: uno por línea · blocks: "Título: descripción" por línea. */
  kind: 'text' | 'area' | 'list' | 'blocks'
  max: number
  /** Máximo de elementos en las listas. */
  items?: number
  placeholder?: string
}

const GROUPS: { title: string; fields: Field[] }[] = [
  {
    title: 'Portada',
    fields: [
      { key: 'kicker', label: 'Texto sobre el título', kind: 'text', max: 60, placeholder: 'Propuesta para transporte de carga' },
      { key: 'title', label: 'Título *', kind: 'text', max: 80, placeholder: 'Optimice sus despachos con el plan' },
      { key: 'highlight', label: 'Final del título, en verde', kind: 'text', max: 40, placeholder: 'Básico' },
      { key: 'priceNote', label: 'Nota bajo el precio', kind: 'text', max: 40, placeholder: 'Sin cobro por usuario' },
      { key: 'intro', label: 'Introducción', kind: 'area', max: 300 },
      { key: 'tags', label: 'Etiquetas (una por línea)', kind: 'list', max: 60, items: 4 },
    ],
  },
  {
    title: 'Qué incluye',
    fields: [
      {
        key: 'modules',
        label: 'Módulos (uno por línea, "Título: descripción")',
        kind: 'blocks',
        max: 250,
        items: 12,
        placeholder: 'Remesas: Creación y gestión de remesas terrestres de carga.\nCumplidos: Registro y seguimiento del cierre.',
      },
      { key: 'benefits', label: 'Lo que gana el cliente (uno por línea)', kind: 'list', max: 200, items: 12 },
      { key: 'extras', label: 'No incluido en el plan (uno por línea)', kind: 'list', max: 60, items: 20 },
      { key: 'extrasNote', label: 'Nota de lo no incluido', kind: 'area', max: 300 },
    ],
  },
  {
    title: 'Cierre',
    fields: [
      { key: 'totalNote', label: 'Condición del total', kind: 'text', max: 100, placeholder: 'Mes a mes, sin permanencia' },
      { key: 'ctaTitle', label: 'Título del recuadro de contacto', kind: 'text', max: 60, placeholder: '¿Listos para empezar?' },
      { key: 'ctaText', label: 'Texto del recuadro de contacto', kind: 'text', max: 150 },
      { key: 'steps', label: 'Cómo empezar (máx. 4 pasos, "Título: descripción")', kind: 'blocks', max: 250, items: 4 },
      { key: 'disclaimer', label: 'Letra pequeña', kind: 'area', max: 1000 },
    ],
  },
]
const FIELDS = GROUPS.flatMap((g) => g.fields)
const BLOCK_TITLE_MAX = 60

const linesOf = (text: string) =>
  text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)

const blockOf = (line: string): ProposalBlock => {
  const at = line.indexOf(':')
  return at < 0 ? { title: line } : { title: line.slice(0, at).trim(), text: line.slice(at + 1).trim() || null }
}

function toText({ key, kind }: Field, proposal: Proposal | null | undefined) {
  const value = proposal?.[key]
  if (!value) return ''
  if (kind === 'list') return (value as string[]).join('\n')
  if (kind === 'blocks') return (value as ProposalBlock[]).map((b) => (b.text ? `${b.title}: ${b.text}` : b.title)).join('\n')
  return value as string
}

function fromText({ kind }: Field, text: string) {
  if (kind === 'list') return linesOf(text)
  if (kind === 'blocks') return linesOf(text).map(blockOf)
  return text.trim() || null
}

/** Mensaje si el texto no cabe en los límites del PDF. */
function validate({ key, kind, max, items = 0 }: Field, text: string) {
  if (key === 'title' && !text.trim()) return 'Campo obligatorio'
  if (kind === 'text' || kind === 'area') return text.trim().length <= max || `Máximo ${max} caracteres`
  const lines = linesOf(text)
  if (lines.length > items) return `Máximo ${items} líneas`
  for (const [i, line] of lines.entries()) {
    const block = kind === 'blocks' ? blockOf(line) : null
    if (block && !block.title) return `Línea ${i + 1}: falta el título`
    if (block && block.title.length > BLOCK_TITLE_MAX) return `Línea ${i + 1}: el título pasa de ${BLOCK_TITLE_MAX} caracteres (¿falta ":"?)`
    if ((block ? (block.text ?? '') : line).length > max) return `Línea ${i + 1}: máximo ${max} caracteres`
  }
  return true
}

/** Contenido comercial del producto que arma la primera página de la cotización. */
export function ProposalSection({ product, canEdit }: { product: Product; canEdit: boolean }) {
  const [editing, setEditing] = useState(false)
  const p = product.proposal
  return (
    <Section
      title="Propuesta para el PDF"
      aside={
        canEdit && (
          <Button size="sm" variant="outline" onClick={() => setEditing(true)}>
            <Pencil /> {p ? 'Editar' : 'Crear'}
          </Button>
        )
      }
    >
      <div className="px-5 pb-5">
        {p ? (
          <>
            <p className="font-semibold">
              {p.title} {p.highlight && <span className="text-success">{p.highlight}</span>}
            </p>
            {p.intro && <p className="mt-1 text-muted-foreground">{p.intro}</p>}
            <p className="mt-2 text-[13px] text-muted-foreground">
              {p.modules?.length ?? 0} módulos · {p.benefits?.length ?? 0} beneficios · {p.extras?.length ?? 0} no incluidos ·{' '}
              {p.steps?.length ?? 0} pasos
            </p>
          </>
        ) : (
          <p className="text-muted-foreground">
            Sin propuesta: las cotizaciones de este producto salen solo con los precios y las condiciones.
          </p>
        )}
      </div>
      {editing && <ProposalDialog product={product} onClose={() => setEditing(false)} />}
    </Section>
  )
}

function ProposalDialog({ product, onClose }: { product: Product; onClose: () => void }) {
  const update = productsApi.useUpdate(product.id)
  const form = useForm<Record<string, string>>({
    defaultValues: Object.fromEntries(FIELDS.map((f) => [f.key, toText(f, product.proposal)])),
  })
  const { errors } = form.formState

  const save = (proposal: unknown, message: string) =>
    update.mutate(
      { proposal },
      {
        onSuccess: () => {
          toast.success(message)
          onClose()
        },
      },
    )

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[760px]">
        <DialogHeader>
          <DialogTitle>Propuesta para el PDF</DialogTitle>
          <DialogDescription>
            Sale en las cotizaciones de {product.name}. Las que ya se enviaron conservan el contenido que tenían.
          </DialogDescription>
        </DialogHeader>
        <form
          id="proposal-form"
          noValidate
          onSubmit={form.handleSubmit((values) =>
            save(Object.fromEntries(FIELDS.map((f) => [f.key, fromText(f, values[f.key])])), 'Propuesta guardada'),
          )}
          className="flex flex-col gap-5"
        >
          {GROUPS.map((group) => (
            <fieldset key={group.title}>
              <legend className="mb-2 text-[13px] font-bold tracking-wide text-muted-foreground uppercase">{group.title}</legend>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {group.fields.map((field) => (
                  <div key={field.key} className={field.kind === 'text' ? '' : 'sm:col-span-2'}>
                    <FormField label={field.label} htmlFor={`p-${field.key}`} error={errors[field.key]?.message}>
                      {field.kind === 'text' ? (
                        <Input
                          id={`p-${field.key}`}
                          placeholder={field.placeholder}
                          {...form.register(field.key, { validate: (v) => validate(field, v) })}
                        />
                      ) : (
                        <textarea
                          id={`p-${field.key}`}
                          rows={field.kind === 'area' ? 3 : 5}
                          placeholder={field.placeholder}
                          className="w-full rounded-[10px] border border-input bg-white px-3.5 py-2.5 text-sm outline-none focus:border-ring focus:ring-3 focus:ring-ring/20"
                          {...form.register(field.key, { validate: (v) => validate(field, v) })}
                        />
                      )}
                    </FormField>
                  </div>
                ))}
              </div>
            </fieldset>
          ))}
          <FormError message={update.isError ? errorMessage(update.error) : null} />
        </form>
        <DialogFooter>
          {product.proposal && (
            <Button
              variant="ghost"
              className="mr-auto text-destructive"
              disabled={update.isPending}
              onClick={() => save(null, 'Propuesta quitada')}
            >
              Quitar propuesta
            </Button>
          )}
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" form="proposal-form" disabled={update.isPending}>
            {update.isPending ? 'Guardando…' : 'Guardar'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
