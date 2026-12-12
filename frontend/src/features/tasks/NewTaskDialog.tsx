import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { RecordFormDialog } from '@/components/records/RecordFormDialog'
import { useAuthStore } from '@/stores/auth.store'
import { TASK_SECTIONS, tasksApi, toTaskInput } from './config'

export function NewTaskDialog({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate()
  const me = useAuthStore((s) => s.user)!
  const create = tasksApi.useCreate()
  return (
    <RecordFormDialog
      open
      mode="create"
      onOpenChange={(open) => !open && onClose()}
      title="Nueva tarea"
      sections={TASK_SECTIONS}
      initialValues={{ priority: 'medium', assignedToId: me.id }}
      submitLabel="Crear tarea"
      onSubmit={async (values) => {
        // Sin asignar se envía explícito: si se omite, queda a nombre de quien la crea.
        const task = await create.mutateAsync({ data: { assignedToId: null, ...toTaskInput(values) } })
        toast.success('Tarea creada')
        navigate(`/tasks/${task.id}`)
      }}
    />
  )
}
