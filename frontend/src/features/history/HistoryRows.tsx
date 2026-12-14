import { useUserOptions } from '@/lib/crud'
import { fmtDateTime } from '@/lib/format'
import type { HistoryEntry } from '@/types/api'
import { historyConfig } from './registry'

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/

/** Filas del historial: qué cambió, quién y cuándo. */
export function HistoryRows({ entityType, entries }: { entityType: string; entries: HistoryEntry[] }) {
  const config = historyConfig(entityType)
  const users = useUserOptions()
  const show = (field: string, value: string | null) => {
    // Referencias a otros registros: el nombre si es un usuario, nunca el id.
    if (value && field !== 'externalId' && UUID.test(value)) {
      return users.data?.find((u) => u.id === value)?.name ?? 'Otro registro'
    }
    return (config ? config.format(field, value) : value) ?? '—'
  }

  return (
    <ul>
      {entries.map((h) => (
        <li key={h.id} className="flex flex-wrap justify-between gap-x-4 gap-y-1 border-t border-[#F0F1F4] px-5 py-3">
          <span className="min-w-0 break-words">
            {h.field === 'created' ? (
              <b>Registro creado</b>
            ) : (
              <>
                <b>{config?.fields[h.field] ?? h.field}</b>
                <span className="text-muted-foreground">: </span>
                <span className="text-muted-foreground line-through decoration-[#9CA3AF]">{show(h.field, h.oldValue)}</span>
                <span className="text-muted-foreground"> → </span>
                <span>{show(h.field, h.newValue)}</span>
              </>
            )}
          </span>
          <span className="text-[13px] text-muted-foreground">
            {h.changedBy?.name ?? 'Sistema'}
            {h.via && ` desde ${h.via}`} · {fmtDateTime(h.changedAt)}
          </span>
        </li>
      ))}
    </ul>
  )
}
