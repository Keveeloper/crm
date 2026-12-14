import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { AxiosError } from 'axios'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { FormError, FormField } from '@/components/FormField'
import { AccountPicker } from '@/components/records/pickers'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { api, errorMessage } from '@/lib/api'
import { ACCOUNT_TYPE_LABELS, DOCUMENT_TYPE_LABELS, optionsOf } from '@/lib/labels'
import { useAuthStore, useCan } from '@/stores/auth.store'
import type { AccountType, DocumentType, Lead } from '@/types/api'

interface ConvertResult {
  accountId: string
  contactId: string
  opportunityId: string | null
}

/**
 * Convertir candidato → cuenta + contacto (y los documentos y actividades pasan a la cuenta).
 * Si la empresa ya existe como cuenta, se puede elegir para no duplicarla.
 */
export function ConvertLeadDialog({
  lead,
  missingDocuments,
  onOpenChange,
}: {
  lead: Lead
  missingDocuments: DocumentType[]
  onOpenChange: (open: boolean) => void
}) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const isAdmin = useAuthStore((s) => s.user?.role === 'admin')
  const [mode, setMode] = useState<'new' | 'existing'>('new')
  const [accountType, setAccountType] = useState<AccountType>('customer')
  const [existing, setExisting] = useState<{ id: string | null; label?: string }>({ id: null })
  const [skipDocs, setSkipDocs] = useState(false)
  const canCreateOpportunity = useCan('opportunities', 'edit')
  const [withOpportunity, setWithOpportunity] = useState(canCreateOpportunity)
  const [opportunityName, setOpportunityName] = useState(`${lead.company ?? lead.name} — Nueva venta`.slice(0, 150))
  const [duplicates, setDuplicates] = useState<{ id: string; name: string }[]>([])

  const convert = useMutation({
    mutationFn: async () =>
      (
        await api.post<ConvertResult>(`/leads/${lead.id}/convert`, {
          ...(mode === 'existing' ? { existingAccountId: existing.id } : { accountType }),
          ...(withOpportunity ? { opportunityName: opportunityName.trim() } : {}),
          ...(skipDocs ? { skipDocumentCheck: true } : {}),
        })
      ).data,
    onSuccess: (result) => {
      queryClient.invalidateQueries()
      toast.success('Candidato convertido')
      navigate(result.opportunityId ? `/opportunities/${result.opportunityId}` : `/accounts/${result.accountId}`)
    },
    onError: (e) => {
      // 409: ya existe una cuenta con ese NIT o nombre → sugerir usarla.
      const data = e instanceof AxiosError ? (e.response?.data as { duplicates?: { id: string; name: string }[] }) : undefined
      if (data?.duplicates?.length) {
        setDuplicates(data.duplicates)
        setMode('existing')
        setExisting({ id: data.duplicates[0].id, label: data.duplicates[0].name })
      }
    },
  })

  const blockedByDocs = missingDocuments.length > 0 && !skipDocs

  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[560px]">
        <DialogHeader>
          <DialogTitle>Convertir candidato</DialogTitle>
          <DialogDescription>
            Se crea un contacto con los datos de <b>{lead.name}</b> y la empresa queda como cuenta. Los documentos y
            actividades pasan a la cuenta.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          {missingDocuments.length > 0 && (
            <div className="rounded-xl border border-[#F5D9B8] dark:border-warning/40 bg-warning-soft p-3 text-[13px]">
              <b className="text-warning">Faltan documentos aprobados:</b>{' '}
              {missingDocuments.map((t) => DOCUMENT_TYPE_LABELS[t]).join(', ')}.
              {isAdmin && (
                <label className="mt-2 flex items-center gap-2">
                  <input type="checkbox" className="size-4 accent-brand" checked={skipDocs} onChange={(e) => setSkipDocs(e.target.checked)} />
                  Convertir de todas formas (solo administradores)
                </label>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {(['new', 'existing'] as const).map((m) => (
              <label
                key={m}
                className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 ${mode === m ? 'border-brand bg-brand-soft' : 'border-border'}`}
              >
                <input type="radio" className="mt-1 accent-brand" checked={mode === m} onChange={() => setMode(m)} />
                <span>
                  <b className="block text-sm">{m === 'new' ? 'Crear cuenta nueva' : 'Usar cuenta existente'}</b>
                  <span className="text-xs text-muted-foreground">
                    {m === 'new' ? (lead.company ?? lead.name) : 'Agregar el contacto a una cuenta que ya existe'}
                  </span>
                </span>
              </label>
            ))}
          </div>

          {mode === 'new' ? (
            <FormField label="Tipo de cuenta">
              <Select value={accountType} onValueChange={(v) => setAccountType(v as AccountType)}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {optionsOf(ACCOUNT_TYPE_LABELS).map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>
          ) : (
            <FormField label="Cuenta">
              <AccountPicker value={existing.id} valueLabel={existing.label} onChange={(id, label) => setExisting({ id, label })} />
              {duplicates.length > 0 && (
                <p className="mt-1 text-xs text-muted-foreground">Ya existe una cuenta con el mismo NIT o nombre; se seleccionó.</p>
              )}
            </FormField>
          )}

          {canCreateOpportunity && (
            <div className="flex flex-col gap-2 rounded-xl border border-border p-3">
              <label className="flex items-center gap-2 text-sm font-semibold">
                <input type="checkbox" className="size-4 accent-brand" checked={withOpportunity} onChange={(e) => setWithOpportunity(e.target.checked)} />
                Crear también una oportunidad
              </label>
              {withOpportunity && (
                <Input aria-label="Nombre de la oportunidad" maxLength={150} value={opportunityName} onChange={(e) => setOpportunityName(e.target.value)} />
              )}
            </div>
          )}

          <FormError message={convert.isError ? errorMessage(convert.error) : null} />
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button
            disabled={convert.isPending || (withOpportunity && opportunityName.trim().length < 2) || blockedByDocs || (mode === 'existing' && !existing.id)}
            onClick={() => convert.mutate()}
          >
            {convert.isPending ? 'Convirtiendo…' : 'Convertir'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
