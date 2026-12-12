import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ImageUp } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { FormError, FormField } from '@/components/FormField'
import { PageHeader, Section } from '@/components/PageHeader'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { api, errorMessage } from '@/lib/api'
import type { Organization } from '@/types/api'
import { useOrganization } from './api'
import { resizeLogo } from './logo'

const FIELDS = [
  { key: 'name', label: 'Nombre o razón social *' },
  { key: 'taxId', label: 'NIT' },
  { key: 'address', label: 'Dirección' },
  { key: 'city', label: 'Ciudad' },
  { key: 'phone', label: 'Teléfono' },
  { key: 'email', label: 'Correo', type: 'email' },
  { key: 'website', label: 'Sitio web' },
] as const

type Values = Record<(typeof FIELDS)[number]['key'] | 'quoteTerms', string>

/** Datos de la empresa: salen en el encabezado de las cotizaciones. Solo administradores. */
export function CompanyPage() {
  const organization = useOrganization()
  return (
    <>
      <PageHeader kicker="Administración" title="Mi empresa" />
      <p className="max-w-3xl text-muted-foreground">Estos datos y el logo salen en el PDF de las cotizaciones.</p>
      {organization.isError && <p className="text-destructive">{errorMessage(organization.error)}</p>}
      {organization.data && <CompanyForm key={organization.data.updatedAt} organization={organization.data} />}
    </>
  )
}

function CompanyForm({ organization }: { organization: Organization }) {
  const queryClient = useQueryClient()
  const [logo, setLogo] = useState(organization.logo ?? null)
  const form = useForm<Values>({
    defaultValues: {
      ...(Object.fromEntries(FIELDS.map((f) => [f.key, organization[f.key] ?? ''])) as Values),
      quoteTerms: organization.quoteTerms ?? '',
    },
  })
  const save = useMutation({
    mutationFn: async (values: Values) =>
      (
        await api.patch<Organization>('/organization', {
          ...Object.fromEntries(Object.entries(values).map(([k, v]) => [k, v.trim() || null])),
          name: values.name.trim(),
          logo,
        })
      ).data,
    onSuccess: (data) => {
      queryClient.setQueryData(['organization'], data)
      queryClient.invalidateQueries({ queryKey: ['me'] })
      toast.success('Datos guardados')
    },
  })

  const pickLogo = async (file: File | undefined) => {
    if (!file) return
    try {
      setLogo(await resizeLogo(file))
    } catch {
      toast.error('No se pudo leer la imagen. Usa un archivo PNG o JPG.')
    }
  }

  return (
    <form noValidate onSubmit={form.handleSubmit((values) => save.mutate(values))} className="flex max-w-4xl flex-col gap-5">
      <Section title="Logo">
        <div className="flex flex-wrap items-center gap-4 px-5 pb-5">
          <div className="grid h-24 w-64 place-items-center rounded-xl border border-dashed border-border bg-[#FAFBFC] p-3">
            {logo ? (
              <img src={logo} alt="Logo de la empresa" className="max-h-full max-w-full object-contain" />
            ) : (
              <span className="text-[13px] text-muted-foreground">Sin logo</span>
            )}
          </div>
          <div className="flex flex-col items-start gap-2">
            <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full border border-border bg-white px-4 text-sm font-semibold focus-within:ring-3 focus-within:ring-ring/20 hover:bg-muted">
              <ImageUp className="size-4" /> {logo ? 'Cambiar logo' : 'Subir logo'}
              <input
                type="file"
                accept="image/png,image/jpeg"
                className="sr-only"
                onChange={(e) => {
                  void pickLogo(e.target.files?.[0])
                  e.target.value = ''
                }}
              />
            </label>
            {logo && (
              <Button type="button" variant="ghost" size="sm" className="text-destructive" onClick={() => setLogo(null)}>
                Quitar logo
              </Button>
            )}
            {logo === (organization.logo ?? null) ? (
              <span className="text-xs text-muted-foreground">PNG o JPG. Se ajusta el tamaño automáticamente.</span>
            ) : (
              <span className="text-xs font-semibold text-warning">Cambio sin guardar: pulsa Guardar al final de la página.</span>
            )}
          </div>
        </div>
      </Section>

      <Section title="Datos de la empresa">
        <div className="grid grid-cols-1 gap-4 px-5 pb-5 sm:grid-cols-2">
          {FIELDS.map((f) => (
            <FormField key={f.key} label={f.label} htmlFor={`org-${f.key}`} error={form.formState.errors[f.key]?.message}>
              <Input
                id={`org-${f.key}`}
                type={'type' in f ? f.type : 'text'}
                {...form.register(f.key, { required: f.key === 'name' && 'Campo obligatorio' })}
              />
            </FormField>
          ))}
        </div>
      </Section>

      <Section title="Condiciones de las cotizaciones">
        <div className="px-5 pb-5">
          <FormField label="Se agregan a cada cotización nueva; ahí las puedes cambiar" htmlFor="org-terms">
            <textarea
              id="org-terms"
              rows={5}
              maxLength={5000}
              placeholder="Forma de pago, tiempos de entrega, qué incluye y qué no…"
              className="w-full rounded-[10px] border border-input bg-white px-3.5 py-2.5 text-sm outline-none focus:border-ring focus:ring-3 focus:ring-ring/20"
              {...form.register('quoteTerms')}
            />
          </FormField>
        </div>
      </Section>

      <FormError message={save.isError ? errorMessage(save.error) : null} />
      <div className="flex justify-end">
        <Button type="submit" size="lg" disabled={save.isPending}>
          {save.isPending ? 'Guardando…' : 'Guardar'}
        </Button>
      </div>
    </form>
  )
}
