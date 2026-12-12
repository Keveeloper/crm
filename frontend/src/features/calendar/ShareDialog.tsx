import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { errorMessage } from '@/lib/api'
import { useUserOptions } from '@/lib/crud'
import { useAuthStore } from '@/stores/auth.store'
import type { CalendarShares } from '@/types/api'
import { useShareCalendar } from './api'

/** Elegir quiénes pueden ver mi calendario. */
export function ShareDialog({ shares, onClose }: { shares: CalendarShares; onClose: () => void }) {
  const me = useAuthStore((s) => s.user)!
  const users = useUserOptions()
  const share = useShareCalendar()
  const [selected, setSelected] = useState(() => shares.sharedWith.map((u) => u.id))
  const others = users.data?.filter((u) => u.id !== me.id)

  const toggle = (id: string) => setSelected((all) => (all.includes(id) ? all.filter((x) => x !== id) : [...all, id]))
  const save = () =>
    share.mutate(selected, {
      onSuccess: () => {
        toast.success(selected.length ? 'Calendario compartido' : 'Tu calendario ya no está compartido')
        onClose()
      },
      onError: (e) => toast.error(errorMessage(e)),
    })

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Compartir mi calendario</DialogTitle>
          <DialogDescription>
            Las personas que elijas podrán ver tus eventos y tus tareas con fecha, con todo su detalle. No los podrán modificar.
          </DialogDescription>
        </DialogHeader>
        <ul className="-mx-1 max-h-72 overflow-y-auto">
          {others?.length === 0 && <li className="px-1 py-2 text-muted-foreground">Todavía no hay otros usuarios en tu empresa.</li>}
          {others?.map((u) => (
            <li key={u.id}>
              <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-2 hover:bg-muted">
                <input type="checkbox" className="size-4 accent-[#1F5C99]" checked={selected.includes(u.id)} onChange={() => toggle(u.id)} />
                {u.name}
              </label>
            </li>
          ))}
        </ul>
        {shares.sharedWithMe.length > 0 && (
          <p className="text-[13px] text-muted-foreground">
            Te comparten el suyo: <b>{shares.sharedWithMe.map((u) => u.name).join(', ')}</b>.
          </p>
        )}
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button disabled={share.isPending || !others} onClick={save}>
            {share.isPending ? 'Guardando…' : 'Guardar'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
