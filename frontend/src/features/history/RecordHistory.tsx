import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { Section } from '@/components/PageHeader'
import { ListSkeleton } from '@/components/skeletons'
import { api } from '@/lib/api'
import { fmtDateTime } from '@/lib/format'
import type { AppModuleKey, HistoryEntry, Paginated } from '@/types/api'
import { HistoryRows } from './HistoryRows'

const LATEST = 5

/**
 * Lista relacionada "Historial": los últimos cambios y un enlace al historial completo.
 * Las etiquetas de cada tipo de registro están en registry.ts.
 */
export function RecordHistory({ entityType, recordId }: { entityType: AppModuleKey; recordId: string }) {
  const history = useQuery({
    queryKey: ['history', entityType, recordId],
    queryFn: async () =>
      (await api.get<Paginated<HistoryEntry>>(`/history/${entityType}/${recordId}`, { params: { limit: LATEST } })).data,
  })
  const total = history.data?.total ?? 0

  return (
    <Section
      title="Historial"
      aside={
        history.data && (
          <span className="text-[13px] text-muted-foreground">
            {total} {total === 1 ? 'cambio' : 'cambios'}
          </span>
        )
      }
    >
      {history.isPending && <ListSkeleton />}
      {history.data?.data.length === 0 && <p className="px-5 pb-5 text-muted-foreground">Sin cambios registrados.</p>}
      <HistoryRows entityType={entityType} entries={history.data?.data ?? []} />
      {total > LATEST && (
        <Link
          to={`/${entityType}/${recordId}/history`}
          className="block border-t border-[#F0F1F4] px-5 py-3 text-center text-[13px] font-semibold text-brand hover:underline"
        >
          Ver todos ({total})
        </Link>
      )}
    </Section>
  )
}

/** "Creado por X el …" / "Modificado por Y el …", como el pie de los registros de Salesforce. */
export function AuditInfo({
  record,
}: {
  record: { createdAt: string; updatedAt: string; createdBy?: { name: string } | null; updatedBy?: { name: string } | null }
}) {
  return (
    <div className="grid grid-cols-1 gap-3 px-5 pb-5 text-[13px] sm:grid-cols-2">
      <div>
        <div className="font-semibold text-[#374151]">Creado por</div>
        <div className="text-muted-foreground">
          {record.createdBy?.name ?? 'Sistema'} · {fmtDateTime(record.createdAt)}
        </div>
      </div>
      <div>
        <div className="font-semibold text-[#374151]">Última modificación</div>
        <div className="text-muted-foreground">
          {record.updatedBy?.name ?? 'Sistema'} · {fmtDateTime(record.updatedAt)}
        </div>
      </div>
    </div>
  )
}
