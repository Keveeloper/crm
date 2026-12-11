import { useState } from 'react'
import { ArrowLeft, ArrowRightLeft, Pencil, Trash2 } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { PageHeader, Section, Tag } from '@/components/PageHeader'
import { RecordDetails } from '@/components/records/RecordDetails'
import { formValuesOf } from '@/components/records/fields'
import { RecordFormDialog } from '@/components/records/RecordFormDialog'
import { StatusPath } from '@/components/records/StatusPath'
import { Button } from '@/components/ui/button'
import { ActivitiesPanel } from '@/features/activities/ActivitiesPanel'
import { DocumentsPanel } from '@/features/documents/DocumentsPanel'
import { useDocuments } from '@/features/documents/api'
import { AuditInfo, RecordHistory } from '@/features/history/RecordHistory'
import { errorMessage } from '@/lib/api'
import { fmtDateTime } from '@/lib/format'
import { LEAD_SOURCE_LABELS, LEAD_STATUS_LABELS, statusColor } from '@/lib/labels'
import { useCan } from '@/stores/auth.store'
import type { DocumentType, LeadStatus } from '@/types/api'
import { LEAD_FIELD_LABELS, LEAD_PATH, LEAD_SECTIONS, formatLeadHistory, leadsApi } from './config'
import { ConvertLeadDialog } from './ConvertLeadDialog'

export function LeadDetailPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const lead = leadsApi.useOne(id)
  const update = leadsApi.useUpdate(id)
  const remove = leadsApi.useRemove()
  const docs = useDocuments('leads', id)
  const canEdit = useCan('leads', 'edit')
  const canDelete = useCan('leads', 'delete')
  const canEditAccounts = useCan('accounts', 'edit')
  const canEditContacts = useCan('contacts', 'edit')
  const canConvert = canEdit && canEditAccounts && canEditContacts
  const [editing, setEditing] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [converting, setConverting] = useState(false)

  if (lead.isPending) return <p className="text-muted-foreground">Cargando…</p>
  if (lead.isError) return <p className="text-destructive">{errorMessage(lead.error)}</p>

  const l = lead.data
  const converted = l.status === 'converted'
  const editable = canEdit && !converted
  const missingDocuments = (docs.data?.checklist ?? [])
    .filter((c) => c.status !== 'approved')
    .map((c) => c.type as DocumentType)

  const setStatus = (status: LeadStatus) => {
    if (status === 'converted') return setConverting(true)
    update.mutate({ status }, { onError: (e) => toast.error(errorMessage(e)) })
  }

  return (
    <>
      <Link to="/leads" className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-brand hover:underline">
        <ArrowLeft className="size-4" /> Candidatos
      </Link>
      <PageHeader
        kicker={l.company ? `Candidato · ${l.company}` : 'Candidato'}
        title={l.name}
        actions={
          <>
            {canConvert && !converted && (
              <Button size="lg" onClick={() => setConverting(true)}>
                <ArrowRightLeft /> Convertir
              </Button>
            )}
            {editable && (
              <Button size="lg" variant="outline" onClick={() => setEditing(true)}>
                <Pencil /> Editar
              </Button>
            )}
            {canDelete && (
              <Button size="lg" variant="ghost" className="text-destructive" onClick={() => setDeleting(true)}>
                <Trash2 /> Eliminar
              </Button>
            )}
          </>
        }
      />

      <div className="flex flex-wrap gap-2 text-[13px]">
        <Tag color={statusColor(l.status)}>{LEAD_STATUS_LABELS[l.status]}</Tag>
        <Tag color="gray">Origen: {LEAD_SOURCE_LABELS[l.source]}</Tag>
        <Tag color="gray">Propietario: {l.owner?.name ?? 'Sin asignar'}</Tag>
        {l.externalId && <Tag color="gray">Id SaaS: {l.externalId}</Tag>}
      </div>

      {l.status === 'unqualified' ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-white px-5 py-3">
          <span>
            Marcado como <b>No calificado</b>.
          </span>
          {editable && (
            <Button variant="outline" size="sm" onClick={() => setStatus('following_up')}>
              Reabrir
            </Button>
          )}
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <div className="min-w-0 flex-1">
            <StatusPath steps={LEAD_PATH} current={l.status} labels={LEAD_STATUS_LABELS} onSelect={setStatus} disabled={!editable || update.isPending} />
          </div>
          {editable && (
            <Button variant="ghost" size="sm" onClick={() => setStatus('unqualified')}>
              Marcar no calificado
            </Button>
          )}
        </div>
      )}

      {converted && (
        <div className="rounded-2xl border border-[#BFE5CD] bg-success-soft px-5 py-3 text-[14px]">
          Convertido el {fmtDateTime(l.convertedAt)}
          {l.convertedAccount && (
            <>
              {' '}
              en la cuenta{' '}
              <Link to={`/accounts/${l.convertedAccount.id}`} className="font-semibold text-brand hover:underline">
                {l.convertedAccount.name}
              </Link>
            </>
          )}
          {l.convertedContact && (
            <>
              {' '}
              y el contacto{' '}
              <Link to={`/contacts/${l.convertedContact.id}`} className="font-semibold text-brand hover:underline">
                {l.convertedContact.name}
              </Link>
            </>
          )}
          . Es de solo lectura.
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-5">
          <RecordDetails sections={LEAD_SECTIONS} record={l as unknown as Record<string, unknown>} />
          <Section title="Información del sistema">
            <AuditInfo record={l} />
          </Section>
        </div>
        <div className="flex flex-col gap-5">
          {!converted && <DocumentsPanel parentType="leads" parentId={l.id} canEdit={editable} driveFolderUrl={l.driveFolderUrl} />}
          {!converted && <ActivitiesPanel relatedType="leads" relatedId={l.id} canEdit={editable} />}
          <RecordHistory entityType="leads" recordId={l.id} fieldLabels={LEAD_FIELD_LABELS} formatValue={formatLeadHistory} />
        </div>
      </div>

      {editing && (
        <RecordFormDialog
          open
          onOpenChange={setEditing}
          title="Editar candidato"
          sections={LEAD_SECTIONS}
          initialValues={formValuesOf(LEAD_SECTIONS, l as unknown as Record<string, unknown>)}
          onSubmit={async (values) => {
            await update.mutateAsync(values)
            toast.success('Cambios guardados')
          }}
        />
      )}
      {converting && <ConvertLeadDialog lead={l} missingDocuments={missingDocuments} onOpenChange={setConverting} />}
      <ConfirmDialog
        open={deleting}
        onOpenChange={setDeleting}
        title="Eliminar candidato"
        description={`Se eliminará "${l.name}" junto con sus actividades y documentos. No se puede deshacer.`}
        pending={remove.isPending}
        onConfirm={() =>
          remove.mutate(l.id, {
            onSuccess: () => {
              toast.success('Candidato eliminado')
              navigate('/leads')
            },
            onError: (e) => toast.error(errorMessage(e)),
          })
        }
      />
    </>
  )
}
