import { CheckCircle2, Circle } from 'lucide-react'
import { toast } from 'sonner'
import { useActivityMutations } from '@/features/activities/api'
import { errorMessage } from '@/lib/api'
import type { Activity } from '@/types/api'

/** Casilla para completar (o reabrir) una tarea sin entrar a ella. */
export function TaskCheck({ task, disabled }: { task: Activity; disabled?: boolean }) {
  const { update } = useActivityMutations()
  return (
    <button
      type="button"
      disabled={disabled || update.isPending}
      onClick={(e) => {
        // En la lista, el clic en la fila abre la tarea.
        e.stopPropagation()
        update.mutate({ id: task.id, completed: !task.completedAt }, { onError: (error) => toast.error(errorMessage(error)) })
      }}
      aria-label={task.completedAt ? 'Marcar como pendiente' : 'Marcar como completada'}
      className="mt-0.5 flex-none text-brand disabled:opacity-60"
    >
      {task.completedAt ? <CheckCircle2 className="size-5 text-success" /> : <Circle className="size-5" />}
    </button>
  )
}
