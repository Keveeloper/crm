import { useState } from 'react'
import { ArrowLeft, Pencil, Plus, Star, Trash2 } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { PageHeader, Section, Tag } from '@/components/PageHeader'
import { RecordDetails } from '@/components/records/RecordDetails'
import { formValuesOf } from '@/components/records/fields'
import { RecordFormDialog } from '@/components/records/RecordFormDialog'
import { Button } from '@/components/ui/button'
import { DetailSkeleton, ListSkeleton } from '@/components/skeletons'
import { ActivitiesPanel } from '@/features/activities/ActivitiesPanel'
import { RelatedCases } from '@/features/cases/RelatedCases'
import { CONTACT_SECTIONS, contactsApi } from '@/features/contacts/config'
import { DocumentsPanel } from '@/features/documents/DocumentsPanel'
import { AccountOpportunities } from '@/features/opportunities/AccountOpportunities'
import { AuditInfo, RecordHistory } from '@/features/history/RecordHistory'
import { errorMessage } from '@/lib/api'
import { ACCOUNT_TYPE_LABELS, statusColor } from '@/lib/labels'
import { useCan } from '@/stores/auth.store'
import { ACCOUNT_SECTIONS, accountsApi } from './config'

export function AccountDetailPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const account = accountsApi.useOne(id)
  const update = accountsApi.useUpdate(id)
  const remove = accountsApi.useRemove()
  const contacts = contactsApi.useList({ accountId: id, limit: 100 })
  const createContact = contactsApi.useCreate()
  const canEdit = useCan('accounts', 'edit')
  const canDelete = useCan('accounts', 'delete')
  const canViewContacts = useCan('contacts', 'view')
  const canEditContacts = useCan('contacts', 'edit')
  const [editing, setEditing] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [addingContact, setAddingContact] = useState(false)

  if (account.isPending) return <DetailSkeleton />
  if (account.isError) return <p className="text-destructive">{errorMessage(account.error)}</p>
  const a = account.data

  return (
    <>
      <Link to="/accounts" className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-brand hover:underline">
        <ArrowLeft className="size-4" /> Cuentas
      </Link>
      <PageHeader
        kicker={a.taxId ? `Cuenta · ${a.taxIdType} ${a.taxId}` : 'Cuenta'}
        title={a.name}
        actions={
          <>
            {canEdit && (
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
      <div className="flex flex-wrap gap-2">
        <Tag color={statusColor(a.type)}>{ACCOUNT_TYPE_LABELS[a.type]}</Tag>
        <Tag color="gray">Propietario: {a.owner?.name ?? 'Sin asignar'}</Tag>
        {a.externalId && <Tag color="gray">Id SaaS: {a.externalId}</Tag>}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-5">
          <RecordDetails sections={ACCOUNT_SECTIONS} record={a as unknown as Record<string, unknown>} />
          <Section title="Información del sistema">
            <AuditInfo record={a} />
          </Section>
          {canViewContacts && (
            <Section
              title="Contactos"
              aside={
                canEditContacts && (
                  <Button size="sm" variant="outline" onClick={() => setAddingContact(true)}>
                    <Plus /> Nuevo
                  </Button>
                )
              }
            >
              {contacts.isLoading && <ListSkeleton />}
              {contacts.data?.data.length === 0 && <p className="px-5 pb-5 text-muted-foreground">Sin contactos.</p>}
              <ul>
                {contacts.data?.data.map((c) => (
                  <li key={c.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-[#F0F1F4] px-5 py-3">
                    <Link to={`/contacts/${c.id}`} className="font-semibold text-brand hover:underline">
                      {c.name}
                    </Link>
                    {c.isPrimary && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-warning">
                        <Star className="size-3.5 fill-current" /> Principal
                      </span>
                    )}
                    <span className="text-[13px] text-muted-foreground">
                      {[c.title, c.email, c.phone].filter(Boolean).join(' · ')}
                    </span>
                  </li>
                ))}
              </ul>
            </Section>
          )}
          <AccountOpportunities account={a} />
          <RelatedCases account={a} />
        </div>
        <div className="flex flex-col gap-5">
          <DocumentsPanel parentType="accounts" parentId={a.id} canEdit={canEdit} driveFolderUrl={a.driveFolderUrl} />
          <ActivitiesPanel relatedType="accounts" relatedId={a.id} canEdit={canEdit} />
          <RecordHistory entityType="accounts" recordId={a.id} />
        </div>
      </div>

      {editing && (
        <RecordFormDialog
          open
          onOpenChange={setEditing}
          title="Editar cuenta"
          sections={ACCOUNT_SECTIONS}
          initialValues={formValuesOf(ACCOUNT_SECTIONS, a as unknown as Record<string, unknown>)}
          initialLabels={{ priceBookId: a.priceBook?.name }}
          onSubmit={async (values) => {
            await update.mutateAsync(values)
            toast.success('Cambios guardados')
          }}
        />
      )}
      {addingContact && (
        <RecordFormDialog
          open
          mode="create"
          onOpenChange={setAddingContact}
          title="Nuevo contacto"
          sections={CONTACT_SECTIONS}
          initialValues={{ accountId: a.id, isPrimary: contacts.data?.total === 0 }}
          initialLabels={{ accountId: a.name }}
          submitLabel="Crear contacto"
          onSubmit={async (values) => {
            await createContact.mutateAsync({ data: values })
            toast.success('Contacto creado')
          }}
        />
      )}
      <ConfirmDialog
        open={deleting}
        onOpenChange={setDeleting}
        title="Eliminar cuenta"
        description={`Se eliminará "${a.name}" con sus actividades y documentos. Si tiene contactos, oportunidades o casos, primero hay que eliminarlos o moverlos. No se puede deshacer.`}
        pending={remove.isPending}
        onConfirm={() =>
          remove.mutate(a.id, {
            onSuccess: () => {
              toast.success('Cuenta eliminada')
              navigate('/accounts')
            },
            onError: (e) => {
              setDeleting(false)
              toast.error(errorMessage(e))
            },
          })
        }
      />
    </>
  )
}
