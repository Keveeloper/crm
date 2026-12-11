import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { RecordFormDialog } from '@/components/records/RecordFormDialog'
import { useAuthStore } from '@/stores/auth.store'
import { NEW_CASE, NEW_CASE_SECTIONS, casesApi } from './config'

/** Crear un caso; desde una cuenta o contacto, ya vienen elegidos. */
export function NewCaseDialog({
  onClose,
  account,
  contactId,
}: {
  onClose: () => void
  account?: { id: string; name: string }
  contactId?: string
}) {
  const navigate = useNavigate()
  const me = useAuthStore((s) => s.user)!
  const create = casesApi.useCreate()
  return (
    <RecordFormDialog
      open
      mode="create"
      onOpenChange={(open) => !open && onClose()}
      title="Nuevo caso"
      sections={NEW_CASE_SECTIONS}
      initialValues={{ ...NEW_CASE, ownerId: me.id, accountId: account?.id ?? '', contactId: contactId ?? '' }}
      initialLabels={{ accountId: account?.name }}
      submitLabel="Crear caso"
      onSubmit={async (values) => {
        // Sin responsable se envía explícito: si se omite, queda a nombre de quien lo crea.
        const created = await create.mutateAsync({ data: { ownerId: null, ...values } })
        toast.success(`Caso ${created.number} creado`)
        navigate(`/cases/${created.id}`)
      }}
    />
  )
}
