import { useState } from 'react'
import { ArrowLeft, Pencil, Star, Trash2 } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { PageHeader, Section } from '@/components/PageHeader'
import { RecordDetails } from '@/components/records/RecordDetails'
import { formValuesOf } from '@/components/records/fields'
import { RecordFormDialog } from '@/components/records/RecordFormDialog'
import { Button } from '@/components/ui/button'
import { DetailSkeleton } from '@/components/skeletons'
import { ActivitiesPanel } from '@/features/activities/ActivitiesPanel'
import { RelatedCases } from '@/features/cases/RelatedCases'
import { AuditInfo, RecordHistory } from '@/features/history/RecordHistory'
import { errorMessage } from '@/lib/api'
import { useCan } from '@/stores/auth.store'
import { CONTACT_SECTIONS, contactsApi } from './config'

export function ContactDetailPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const contact = contactsApi.useOne(id)
  const update = contactsApi.useUpdate(id)
  const remove = contactsApi.useRemove()
  const canEdit = useCan('contacts', 'edit')
  const canDelete = useCan('contacts', 'delete')
  const [editing, setEditing] = useState(false)
  const [deleting, setDeleting] = useState(false)

  if (contact.isPending) return <DetailSkeleton />
  if (contact.isError) return <p className="text-destructive">{errorMessage(contact.error)}</p>
  const c = contact.data

  return (
    <>
      <Link to="/contacts" className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-brand hover:underline">
        <ArrowLeft className="size-4" /> Contactos
      </Link>
      <PageHeader
        kicker={c.account ? `Contacto · ${c.account.name}` : 'Contacto'}
        title={c.name}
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
      {c.isPrimary && (
        <div className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-warning">
          <Star className="size-4 fill-current" /> Contacto principal de la cuenta
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-5">
          <RecordDetails sections={CONTACT_SECTIONS} record={c as unknown as Record<string, unknown>} />
          <Section title="Información del sistema">
            <AuditInfo record={c} />
          </Section>
          <RelatedCases account={c.account} contactId={c.id} />
        </div>
        <div className="flex flex-col gap-5">
          <ActivitiesPanel relatedType="contacts" relatedId={c.id} canEdit={canEdit} />
          <RecordHistory entityType="contacts" recordId={c.id} />
        </div>
      </div>

      {editing && (
        <RecordFormDialog
          open
          onOpenChange={setEditing}
          title="Editar contacto"
          sections={CONTACT_SECTIONS}
          initialValues={formValuesOf(CONTACT_SECTIONS, c as unknown as Record<string, unknown>)}
          initialLabels={{ accountId: c.account?.name }}
          onSubmit={async (values) => {
            await update.mutateAsync(values)
            toast.success('Cambios guardados')
          }}
        />
      )}
      <ConfirmDialog
        open={deleting}
        onOpenChange={setDeleting}
        title="Eliminar contacto"
        description={`Se eliminará "${c.name}" y sus actividades. No se puede deshacer.`}
        pending={remove.isPending}
        onConfirm={() =>
          remove.mutate(c.id, {
            onSuccess: () => {
              toast.success('Contacto eliminado')
              navigate(c.account ? `/accounts/${c.account.id}` : '/contacts')
            },
            onError: (e) => toast.error(errorMessage(e)),
          })
        }
      />
    </>
  )
}
