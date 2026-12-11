import { useState } from 'react'
import { Plus } from 'lucide-react'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { PageHeader, Tag } from '@/components/PageHeader'
import { RecordFormDialog } from '@/components/records/RecordFormDialog'
import { FilterChips, RecordList, type Column } from '@/components/records/RecordList'
import { Button } from '@/components/ui/button'
import { fmtDate } from '@/lib/format'
import { LEAD_SOURCE_LABELS, LEAD_STATUS_LABELS, statusColor } from '@/lib/labels'
import { useCan } from '@/stores/auth.store'
import type { Lead, LeadStatus } from '@/types/api'
import { LEAD_SECTIONS, leadsApi } from './config'

const COLUMNS: Column<Lead>[] = [
  { label: 'Nombre', render: (l) => l.name },
  { label: 'Empresa', render: (l) => l.company },
  { label: 'Correo', render: (l) => l.email, className: 'hidden md:table-cell' },
  { label: 'Estado', render: (l) => <Tag color={statusColor(l.status)}>{LEAD_STATUS_LABELS[l.status]}</Tag> },
  { label: 'Origen', render: (l) => LEAD_SOURCE_LABELS[l.source], className: 'hidden lg:table-cell' },
  { label: 'Propietario', render: (l) => l.owner?.name, className: 'hidden md:table-cell' },
  { label: 'Creado', render: (l) => fmtDate(l.createdAt), className: 'hidden lg:table-cell' },
]

const STATUS_FILTERS: { value: LeadStatus | ''; label: string }[] = [
  { value: '', label: 'Abiertos' },
  { value: 'new', label: 'Nuevos' },
  { value: 'contacted', label: 'Contactados' },
  { value: 'following_up', label: 'En seguimiento' },
  { value: 'unqualified', label: 'No calificados' },
  { value: 'converted', label: 'Convertidos' },
]

export function LeadsPage() {
  const navigate = useNavigate()
  const canEdit = useCan('leads', 'edit')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState<LeadStatus | ''>('')
  const [mine, setMine] = useState(false)
  const [creating, setCreating] = useState(false)
  const leads = leadsApi.useList({ page, search: search || undefined, status: status || undefined, ownerId: mine ? 'me' : undefined })
  const create = leadsApi.useCreate()

  return (
    <>
      <PageHeader
        kicker="Ventas"
        title="Candidatos"
        actions={
          canEdit && (
            <Button size="lg" onClick={() => setCreating(true)}>
              <Plus /> Nuevo candidato
            </Button>
          )
        }
      />
      <RecordList
        data={leads.data}
        isLoading={leads.isPending}
        columns={COLUMNS}
        basePath="/leads"
        search={search}
        onSearch={setSearch}
        page={page}
        onPage={setPage}
        searchPlaceholder="Buscar por nombre, empresa, correo o NIT"
        emptyText="No hay candidatos con estos filtros."
        filters={
          <>
            <FilterChips
              value={status}
              onChange={(v) => {
                setStatus(v)
                setPage(1)
              }}
              options={STATUS_FILTERS}
            />
            <FilterChips
              value={mine ? 'me' : ''}
              onChange={(v) => {
                setMine(v === 'me')
                setPage(1)
              }}
              options={[
                { value: '', label: 'Todos' },
                { value: 'me', label: 'Míos' },
              ]}
            />
          </>
        }
      />
      {creating && (
        <RecordFormDialog
          open
          onOpenChange={setCreating}
          title="Nuevo candidato"
          sections={LEAD_SECTIONS}
          submitLabel="Crear candidato"
          duplicateLinks={{ leads: '/leads', accounts: '/accounts' }}
          onSubmit={async (values, { allowDuplicates }) => {
            const lead = await create.mutateAsync({ data: values, allowDuplicates })
            toast.success('Candidato creado')
            navigate(`/leads/${lead.id}`)
          }}
        />
      )}
    </>
  )
}
