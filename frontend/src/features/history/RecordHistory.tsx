import { useQuery } from '@tanstack/react-query'
import { Section } from '@/components/PageHeader'
import { api } from '@/lib/api'
import { fmtDateTime } from '@/lib/format'
import type { AppModuleKey, HistoryEntry, Paginated } from '@/types/api'

/**
 * Lista relacionada "Historial" (como en Salesforce). Reutilizable en cualquier registro:
 * <RecordHistory entityType="leads" recordId={lead.id} fieldLabels={{ status: 'Estado' }} />
 */
export function RecordHistory({
  entityType,
  recordId,
  fieldLabels = {},
  formatValue = (_field, value) => value,
}: {
  entityType: AppModuleKey
  recordId: string
  fieldLabels?: Record<string, string>
  formatValue?: (field: string, value: string | null) => string | null
}) {
  const history = useQuery({
    queryKey: ['history', entityType, recordId],
    queryFn: async () =>
      (await api.get<Paginated<HistoryEntry>>(`/history/${entityType}/${recordId}`, { params: { limit: 50 } })).data,
  })

  const show = (field: string, value: string | null) => formatValue(field, value) ?? '—'

  return (
    <Section title="Historial" aside={<span className="text-[13px] text-muted-foreground">{history.data?.total ?? 0} cambios</span>}>
      {history.isPending && <p className="px-5 pb-5 text-muted-foreground">Cargando…</p>}
      {history.data?.data.length === 0 && <p className="px-5 pb-5 text-muted-foreground">Sin cambios registrados.</p>}
      <ul>
        {history.data?.data.map((h) => (
          <li key={h.id} className="flex flex-wrap justify-between gap-x-4 gap-y-1 border-t border-[#F0F1F4] px-5 py-3">
            <span className="min-w-0">
              {h.field === 'created' ? (
                <b>Registro creado</b>
              ) : (
                <>
                  <b>{fieldLabels[h.field] ?? h.field}</b>
                  <span className="text-muted-foreground">: </span>
                  <span className="text-muted-foreground line-through decoration-[#9CA3AF]">{show(h.field, h.oldValue)}</span>
                  <span className="text-muted-foreground"> → </span>
                  <span>{show(h.field, h.newValue)}</span>
                </>
              )}
            </span>
            <span className="text-[13px] text-muted-foreground">
              {h.changedBy?.name ?? 'Sistema'} · {fmtDateTime(h.changedAt)}
            </span>
          </li>
        ))}
      </ul>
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
    <div className="grid gap-3 px-5 pb-5 text-[13px] sm:grid-cols-2">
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
