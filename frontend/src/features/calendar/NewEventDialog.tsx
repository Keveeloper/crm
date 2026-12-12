import { toast } from 'sonner'
import { RecordFormDialog } from '@/components/records/RecordFormDialog'
import { toTaskInput } from '@/features/tasks/config'
import { toLocalInput } from '@/lib/format'
import { useAuthStore } from '@/stores/auth.store'
import { EVENT_SECTIONS, calendarApi } from './config'

/** Agendar un evento. Al crearlo se queda en el calendario, para seguir agendando. */
export function NewEventDialog({ start, end, onClose }: { start?: Date; end?: Date; onClose: () => void }) {
  const me = useAuthStore((s) => s.user)!
  const create = calendarApi.useCreate()
  return (
    <RecordFormDialog
      open
      mode="create"
      onOpenChange={(open) => !open && onClose()}
      title="Nuevo evento"
      sections={EVENT_SECTIONS}
      initialValues={{
        assignedToId: me.id,
        dueAt: start ? toLocalInput(start.toISOString()) : '',
        endAt: end ? toLocalInput(end.toISOString()) : '',
      }}
      submitLabel="Agendar"
      onSubmit={async (values) => {
        await create.mutateAsync({ data: toTaskInput(values) })
        toast.success('Evento agendado')
      }}
    />
  )
}
