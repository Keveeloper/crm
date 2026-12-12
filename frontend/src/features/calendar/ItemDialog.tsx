import type { ReactNode } from 'react'
import { CalendarClock, Link2, MapPin, Text, User, type LucideIcon } from 'lucide-react'
import { Link } from 'react-router'
import { Tag } from '@/components/PageHeader'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { RELATED_TYPE_LABELS, TASK_STATUS_LABELS, statusColor } from '@/lib/labels'
import { useAuthStore } from '@/stores/auth.store'
import type { CalendarItem } from '@/types/api'
import { fmtEventTime } from './config'

/** Vista rápida de un evento o tarea del calendario. */
export function ItemDialog({ item, onClose }: { item: CalendarItem; onClose: () => void }) {
  const me = useAuthStore((s) => s.user)!
  const isTask = item.type === 'task'
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="pr-8 break-words">{item.subject}</DialogTitle>
          <DialogDescription className="flex items-center gap-2">
            {isTask ? 'Tarea' : 'Evento'}
            {isTask && <Tag color={statusColor(item.status)}>{TASK_STATUS_LABELS[item.status]}</Tag>}
          </DialogDescription>
        </DialogHeader>
        <ul className="flex flex-col gap-3">
          <Row icon={CalendarClock}>{isTask ? `Vence: ${fmtEventTime(item)}` : fmtEventTime(item)}</Row>
          <Row icon={User}>{item.assignedToId === me.id ? 'Mi calendario' : `Calendario de ${item.assignedTo?.name}`}</Row>
          {item.location && (
            <Row icon={MapPin}>
              {/^https?:\/\//.test(item.location) ? (
                <a href={item.location} target="_blank" rel="noreferrer" className="break-all text-brand hover:underline">
                  {item.location}
                </a>
              ) : (
                item.location
              )}
            </Row>
          )}
          {item.relatedType && (
            <Row icon={Link2}>
              {RELATED_TYPE_LABELS[item.relatedType]} ·{' '}
              <Link to={`/${item.relatedType}/${item.relatedId}`} className="font-semibold text-brand hover:underline">
                {item.relatedName ?? 'Ver registro'}
              </Link>
            </Row>
          )}
          {item.description && (
            <Row icon={Text}>
              <span className="whitespace-pre-wrap">{item.description}</span>
            </Row>
          )}
        </ul>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            Cerrar
          </Button>
          {item.canOpen && (
            <Button asChild>
              <Link to={`/${isTask ? 'tasks' : 'calendar'}/${item.id}`}>{item.canEdit ? 'Abrir y editar' : 'Abrir'}</Link>
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function Row({ icon: Icon, children }: { icon: LucideIcon; children: ReactNode }) {
  return (
    <li className="flex gap-3">
      <Icon className="mt-0.5 size-4 flex-none text-muted-foreground" />
      <span className="min-w-0 break-words">{children}</span>
    </li>
  )
}
