import { useState } from 'react'
import { Plus } from 'lucide-react'
import { PageHeader, Tag } from '@/components/PageHeader'
import { FilterChips, RecordList, type Column } from '@/components/records/RecordList'
import { Button } from '@/components/ui/button'
import { fmtDateTime } from '@/lib/format'
import { CASE_PRIORITY_LABELS, CASE_STATUS_LABELS, optionsOf, statusColor } from '@/lib/labels'
import { useCan } from '@/stores/auth.store'
import type { CaseStatus, SupportCase } from '@/types/api'
import { PRIORITY_COLORS, casesApi } from './config'
import { NewCaseDialog } from './NewCaseDialog'

const COLUMNS: Column<SupportCase>[] = [
  { label: 'Número', render: (c) => c.number },
  { label: 'Asunto', render: (c) => c.subject, className: 'max-w-md truncate' },
  { label: 'Cuenta', render: (c) => c.account?.name, className: 'hidden md:table-cell' },
  { label: 'Prioridad', render: (c) => <Tag color={PRIORITY_COLORS[c.priority]}>{CASE_PRIORITY_LABELS[c.priority]}</Tag> },
  { label: 'Estado', render: (c) => <Tag color={statusColor(c.status)}>{CASE_STATUS_LABELS[c.status]}</Tag> },
  { label: 'Responsable', render: (c) => c.owner?.name ?? 'Sin asignar', className: 'hidden lg:table-cell' },
  { label: 'Creado', render: (c) => fmtDateTime(c.createdAt), className: 'hidden lg:table-cell' },
]

export function CasesPage() {
  const canEdit = useCan('cases', 'edit')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState<CaseStatus | 'open' | ''>('open')
  const [owner, setOwner] = useState<'me' | 'none' | ''>('')
  const [creating, setCreating] = useState(false)
  const cases = casesApi.useList({
    page,
    search: search || undefined,
    status: status === 'open' ? undefined : status || undefined,
    openOnly: status === 'open' || undefined,
    ownerId: owner || undefined,
  })

  return (
    <>
      <PageHeader
        kicker="Servicio al cliente"
        title="Casos"
        actions={
          canEdit && (
            <Button size="lg" onClick={() => setCreating(true)}>
              <Plus /> Nuevo caso
            </Button>
          )
        }
      />
      <RecordList
        data={cases.data}
        isLoading={cases.isPending}
        columns={COLUMNS}
        basePath="/cases"
        search={search}
        onSearch={setSearch}
        page={page}
        onPage={setPage}
        searchPlaceholder="Buscar por número, asunto o cuenta"
        emptyText="No hay casos con estos filtros."
        filters={
          <>
            <FilterChips
              value={status}
              onChange={(v) => {
                setStatus(v)
                setPage(1)
              }}
              options={[{ value: 'open', label: 'Abiertos' }, ...optionsOf(CASE_STATUS_LABELS), { value: '', label: 'Todos' }]}
            />
            <FilterChips
              value={owner}
              onChange={(v) => {
                setOwner(v)
                setPage(1)
              }}
              options={[
                { value: '', label: 'Del equipo' },
                { value: 'me', label: 'Míos' },
                { value: 'none', label: 'Sin asignar' },
              ]}
            />
          </>
        }
      />
      {creating && <NewCaseDialog onClose={() => setCreating(false)} />}
    </>
  )
}
