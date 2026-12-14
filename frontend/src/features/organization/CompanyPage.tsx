import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Controller, useForm } from 'react-hook-form'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { FormError, FormField } from '@/components/FormField'
import { ImageField } from '@/components/ImageField'
import { PageHeader, Section } from '@/components/PageHeader'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { FieldsSkeleton } from '@/components/skeletons'
import { api, errorMessage } from '@/lib/api'
import { TAX_ID_TYPE_LABELS, optionsOf } from '@/lib/labels'
import type { Organization } from '@/types/api'
import { useOrganization } from './api'

const FIELDS = [
  { key: 'name', label: 'Nombre o razón social *' },
  { key: 'taxId', label: 'Número de documento' },
  { key: 'address', label: 'Dirección' },
  { key: 'city', label: 'Ciudad' },
  { key: 'phone', label: 'Teléfono' },
  { key: 'email', label: 'Correo', type: 'email' },
  { key: 'website', label: 'Sitio web' },
] as const

type Values = Record<(typeof FIELDS)[number]['key'] | 'taxIdType' | 'quoteTerms', string>

/** Datos de la empresa: salen en el PDF de las cotizaciones, según la plantilla. Solo administradores. */
export function CompanyPage() {
  const organization = useOrganization()
  return (
    <>
      <PageHeader kicker="Administración" title="Mi empresa" />
      <p className="max-w-3xl text-muted-foreground">
        Estos datos y el logo salen en el PDF de las cotizaciones. En las{' '}
        <Link to="/quote-templates" className="font-semibold text-brand hover:underline">
          plantillas
        </Link>{' '}
        eliges cuáles mostrar.
      </p>
      {organization.isError && <p className="text-destructive">{errorMessage(organization.error)}</p>}
      {organization.isPending && (
        <Section title="Datos de la empresa" className="max-w-4xl">
          <FieldsSkeleton />
        </Section>
      )}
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
      taxIdType: organization.taxIdType,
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

  return (
    <form noValidate onSubmit={form.handleSubmit((values) => save.mutate(values))} className="flex max-w-4xl flex-col gap-5">
      <Section title="Logo">
        <div className="px-5 pb-5">
          <ImageField
            noun="logo"
            value={logo}
            onChange={setLogo}
            fallback="Sin logo"
            hint={
              logo === (organization.logo ?? null) ? (
                'PNG o JPG. Se ajusta el tamaño automáticamente.'
              ) : (
                <b className="text-warning">Cambio sin guardar: pulsa Guardar al final de la página.</b>
              )
            }
          />
        </div>
      </Section>

      <Section title="Datos de la empresa">
        <div className="grid grid-cols-1 gap-4 px-5 pb-5 sm:grid-cols-2">
          <FormField label="Tipo de documento" htmlFor="org-taxIdType">
            <Controller
              control={form.control}
              name="taxIdType"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id="org-taxIdType" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {optionsOf(TAX_ID_TYPE_LABELS).map((o) => (
                      <SelectItem key={o.value} value={o.value}>
                        {o.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </FormField>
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
              className="w-full rounded-[10px] border border-input bg-field px-3.5 py-2.5 text-sm outline-none focus:border-ring focus:ring-3 focus:ring-ring/20"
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
