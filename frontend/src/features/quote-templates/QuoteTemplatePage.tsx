import { useEffect, useState, type ReactNode } from 'react'
import { ArrowLeft, FileDown, Trash2 } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { FormField } from '@/components/FormField'
import { ImageField } from '@/components/ImageField'
import { PageHeader, Section, Tag } from '@/components/PageHeader'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { DetailSkeleton } from '@/components/skeletons'
import { AuditInfo } from '@/features/history/RecordHistory'
import { useOrganization } from '@/features/organization/api'
import { errorMessage } from '@/lib/api'
import { downloadBlob } from '@/lib/download'
import { optionsOf } from '@/lib/labels'
import type { QuoteDesign, QuoteTemplate } from '@/types/api'
import { fetchPreview, useQuoteTemplate, useRemoveQuoteTemplate, useSaveQuoteTemplate } from './api'
import { CLIENT_FIELD_LABELS, COMPANY_FIELD_LABELS, DEFAULT_DESIGN, ITEM_COLUMN_LABELS, QUOTE_FIELD_OPTIONS } from './config'
import { TemplatePreview } from './TemplatePreview'

export function QuoteTemplatePage() {
  const { id } = useParams()
  const template = useQuoteTemplate(id)
  if (id && template.isPending) return <DetailSkeleton />
  if (template.isError) return <p className="text-destructive">{errorMessage(template.error)}</p>
  return <TemplateEditor key={id ?? 'new'} template={template.data} />
}

/** Crear o editar una plantilla, con la vista previa al lado. */
function TemplateEditor({ template }: { template?: QuoteTemplate }) {
  const navigate = useNavigate()
  const organization = useOrganization()
  const save = useSaveQuoteTemplate(template?.id)
  const remove = useRemoveQuoteTemplate()
  const [name, setName] = useState(template?.name ?? '')
  const [isDefault, setIsDefault] = useState(template?.isDefault ?? false)
  const [design, setDesign] = useState<QuoteDesign>(() => (template ? designOf(template) : DEFAULT_DESIGN))
  const [deleting, setDeleting] = useState(false)
  const [downloading, setDownloading] = useState(false)
  const change = (changes: Partial<QuoteDesign>) => setDesign((d) => ({ ...d, ...changes }))
  const invalid = name.trim().length < 2 || !design.title.trim()

  const submit = () =>
    save.mutate(
      {
        ...design,
        title: design.title.trim(),
        signerName: design.signerName?.trim() || null,
        signerRole: design.signerRole?.trim() || null,
        name: name.trim(),
        ...(isDefault && { isDefault }),
      },
      {
        onSuccess: (saved) => {
          toast.success(template ? 'Plantilla guardada' : 'Plantilla creada: ya la puedes elegir en las cotizaciones')
          if (!template) navigate(`/quote-templates/${saved.id}`, { replace: true })
        },
        onError: (e) => toast.error(errorMessage(e)),
      },
    )

  const downloadExample = async () => {
    setDownloading(true)
    try {
      downloadBlob(await fetchPreview(design), 'ejemplo.pdf')
    } catch {
      toast.error('No se pudo generar el ejemplo')
    } finally {
      setDownloading(false)
    }
  }

  return (
    <>
      <Link to="/quote-templates" className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-brand hover:underline">
        <ArrowLeft className="size-4" /> Plantillas de cotización
      </Link>
      <PageHeader
        kicker="Plantilla de cotización"
        title={template?.name ?? 'Nueva plantilla'}
        actions={
          <>
            <Button size="lg" variant="outline" disabled={!design.title.trim() || downloading} onClick={downloadExample}>
              <FileDown /> {downloading ? 'Generando…' : 'Descargar ejemplo'}
            </Button>
            {template && (
              <Button size="lg" variant="ghost" className="text-destructive" onClick={() => setDeleting(true)}>
                <Trash2 /> Eliminar
              </Button>
            )}
          </>
        }
      />
      {template?.isDefault && (
        <div>
          <Tag color="green">Predeterminada</Tag>
        </div>
      )}

      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-5">
          <Section title="General">
            <div className="grid grid-cols-1 gap-4 px-5 pb-5 sm:grid-cols-2">
              <FormField label="Nombre de la plantilla *" htmlFor="tpl-name">
                <Input id="tpl-name" maxLength={100} placeholder="Longistik, Consultoría…" value={name} onChange={(e) => setName(e.target.value)} />
              </FormField>
              <FormField label="Título del documento *" htmlFor="tpl-title">
                <Input id="tpl-title" maxLength={60} value={design.title} onChange={(e) => change({ title: e.target.value })} />
              </FormField>
              <FormField label="Color" htmlFor="tpl-color">
                <span className="flex items-center gap-3">
                  <input
                    id="tpl-color"
                    type="color"
                    className="h-11 w-16 cursor-pointer rounded-[10px] border border-input bg-white p-1"
                    value={design.color}
                    onChange={(e) => change({ color: e.target.value })}
                  />
                  <span className="text-[13px] text-muted-foreground">{design.color.toUpperCase()}</span>
                </span>
              </FormField>
              <div className="flex items-end">
                <Check checked={isDefault} disabled={template?.isDefault} onChange={setIsDefault}>
                  Usarla como predeterminada
                </Check>
              </div>
            </div>
          </Section>

          <Section title="Encabezado">
            <div className="flex flex-col gap-5 px-5 pb-5">
              <ImageField
                noun="logo"
                value={design.logo}
                onChange={(logo) => change({ logo })}
                fallback={
                  organization.data?.logo ? (
                    <img src={organization.data.logo} alt="Logo de la empresa" className="max-h-[70px] max-w-full object-contain opacity-60" />
                  ) : (
                    'Sin logo: sale el nombre de la empresa'
                  )
                }
                hint={organization.data?.logo && !design.logo ? 'Se usa el logo de Mi empresa. Puedes subir otro.' : 'PNG o JPG.'}
              />
              <Choices
                title="Datos de tu empresa"
                labels={COMPANY_FIELD_LABELS}
                value={design.companyFields}
                onChange={(companyFields) => change({ companyFields })}
                note={
                  <>
                    Se toman de{' '}
                    <Link to="/company" className="font-semibold text-brand hover:underline">
                      Mi empresa
                    </Link>
                    . Lo que esté vacío no se imprime.
                  </>
                }
              />
              <Choices
                title="Datos de la cotización"
                labels={QUOTE_FIELD_OPTIONS}
                value={design.quoteFields}
                onChange={(quoteFields) => change({ quoteFields })}
                note="El número siempre sale."
              />
              <Choices
                title="Datos del cliente"
                labels={CLIENT_FIELD_LABELS}
                value={design.clientFields}
                onChange={(clientFields) => change({ clientFields })}
                note="Su nombre siempre sale."
              />
            </div>
          </Section>

          <Section title="Productos y totales">
            <div className="flex flex-col gap-5 px-5 pb-5">
              <Choices
                title="Columnas"
                labels={ITEM_COLUMN_LABELS}
                value={design.itemColumns}
                onChange={(itemColumns) => change({ itemColumns })}
                note="El nombre, el valor y los totales siempre salen."
              />
              <Check checked={design.showNotes} onChange={(showNotes) => change({ showNotes })}>
                Imprimir las notas y condiciones de la cotización
              </Check>
            </div>
          </Section>

          <Section title="Firmas">
            <div className="flex flex-col gap-5 px-5 pb-5">
              <ImageField
                noun="firma"
                value={design.signature}
                onChange={(signature) => change({ signature })}
                fallback="Firma del representante legal"
                hint="PNG o JPG; mejor con fondo blanco o transparente."
              />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormField label="Nombre del representante" htmlFor="tpl-signer">
                  <Input id="tpl-signer" maxLength={100} value={design.signerName ?? ''} onChange={(e) => change({ signerName: e.target.value || null })} />
                </FormField>
                <FormField label="Cargo" htmlFor="tpl-role">
                  <Input
                    id="tpl-role"
                    maxLength={100}
                    placeholder="Representante legal"
                    value={design.signerRole ?? ''}
                    onChange={(e) => change({ signerRole: e.target.value || null })}
                  />
                </FormField>
              </div>
              <Check checked={design.clientSignature} onChange={(clientSignature) => change({ clientSignature })}>
                Dejar el espacio para la firma del cliente
              </Check>
            </div>
          </Section>

          {template && (
            <Section title="Información del sistema">
              <AuditInfo record={template} />
            </Section>
          )}

          <div className="sticky bottom-4 z-10 flex flex-wrap items-center justify-end gap-3 rounded-2xl border border-border bg-white px-5 py-3 shadow-lg">
            <span className="mr-auto text-[13px] text-muted-foreground">{invalid && 'Faltan el nombre o el título.'}</span>
            <Button disabled={invalid || save.isPending} onClick={submit}>
              {save.isPending ? 'Guardando…' : template ? 'Guardar plantilla' : 'Crear plantilla'}
            </Button>
          </div>
        </div>
        <TemplatePreview design={useDebounced(design, 500)} />
      </div>

      {template && (
        <ConfirmDialog
          open={deleting}
          onOpenChange={setDeleting}
          title="Eliminar plantilla"
          description={`Se eliminará "${template.name}". Las cotizaciones no cambian, pero ya no se podrán descargar con este diseño. No se puede deshacer.`}
          pending={remove.isPending}
          onConfirm={() =>
            remove.mutate(template.id, {
              onSuccess: () => {
                toast.success('Plantilla eliminada')
                navigate('/quote-templates')
              },
              onError: (e) => toast.error(errorMessage(e)),
            })
          }
        />
      )}
    </>
  )
}

/** Solo lo que define el diseño, sin los datos del registro. */
const designOf = (template: QuoteTemplate) =>
  Object.fromEntries((Object.keys(DEFAULT_DESIGN) as (keyof QuoteDesign)[]).map((key) => [key, template[key]])) as unknown as QuoteDesign

/** El último valor, cuando deja de cambiar por `ms` milisegundos. */
function useDebounced<T>(value: T, ms: number) {
  const [settled, setSettled] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), ms)
    return () => clearTimeout(timer)
  }, [value, ms])
  return settled
}

function Check({
  checked,
  disabled,
  onChange,
  children,
}: {
  checked: boolean
  disabled?: boolean
  onChange: (checked: boolean) => void
  children: ReactNode
}) {
  return (
    <label className="flex min-h-10 cursor-pointer items-center gap-2.5 text-sm">
      <input
        type="checkbox"
        className="size-4 flex-none accent-[#1F5C99]"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
      />
      {children}
    </label>
  )
}

/** Grupo de casillas. Guarda los elegidos en el orden de `labels`. */
function Choices<K extends string>({
  title,
  labels,
  value,
  onChange,
  note,
}: {
  title: string
  labels: Record<K, string>
  value: K[]
  onChange: (value: K[]) => void
  note: ReactNode
}) {
  const options = optionsOf(labels)
  return (
    <fieldset>
      <legend className="text-[13px] font-semibold text-[#374151]">{title}</legend>
      <p className="mt-0.5 text-xs text-muted-foreground">{note}</p>
      <div className="mt-1.5 grid grid-cols-1 gap-x-4 min-[400px]:grid-cols-2">
        {options.map((o) => (
          <Check
            key={o.value}
            checked={value.includes(o.value)}
            onChange={(on) => onChange(options.map((x) => x.value).filter((x) => (x === o.value ? on : value.includes(x))))}
          >
            {o.label}
          </Check>
        ))}
      </div>
    </fieldset>
  )
}
