import { useState } from 'react'
import { Columns3, List, Plus, Search } from 'lucide-react'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { PageHeader, Tag } from '@/components/PageHeader'
import { RecordFormDialog } from '@/components/records/RecordFormDialog'
import { FilterChips, RecordList, type Column } from '@/components/records/RecordList'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { fmtDay, fmtMoney } from '@/lib/format'
import { OPPORTUNITY_TYPE_LABELS, STAGE_LABELS, optionsOf, statusColor } from '@/lib/labels'
import { useCan } from '@/stores/auth.store'
import type { Opportunity, OpportunityStage, OpportunityType } from '@/types/api'
import { NEW_OPPORTUNITY_SECTIONS, opportunitiesApi } from './config'
import { OpportunityBoard } from './OpportunityBoard'

const COLUMNS: Column<Opportunity>[] = [
  { label: 'Nombre', render: (o) => o.name },
  { label: 'Cuenta', render: (o) => o.account?.name },
  { label: 'Etapa', render: (o) => <Tag color={statusColor(o.stage)}>{STAGE_LABELS[o.stage]}</Tag> },
  { label: 'Valor', render: (o) => fmtMoney(o.amount), className: 'text-right' },
  { label: 'Tipo', render: (o) => OPPORTUNITY_TYPE_LABELS[o.type], className: 'hidden md:table-cell' },
  { label: 'Cierre', render: (o) => o.closeDate && fmtDay(o.closeDate), className: 'hidden md:table-cell' },
  { label: 'Propietario', render: (o) => o.owner?.name, className: 'hidden lg:table-cell' },
]

export function OpportunitiesPage() {
  const navigate = useNavigate()
  const canEdit = useCan('opportunities', 'edit')
  const [view, setView] = useState<'board' | 'list'>('board')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [type, setType] = useState<OpportunityType | ''>('')
  const [stage, setStage] = useState<OpportunityStage | ''>('')
  const [mine, setMine] = useState(false)
  const [creating, setCreating] = useState(false)
  const create = opportunitiesApi.useCreate()
  const params = { search: search || undefined, type: type || undefined, ownerId: mine ? 'me' : undefined }

  const filters = (
    <>
      <FilterChips
        value={type}
        onChange={(v) => {
          setType(v)
          setPage(1)
        }}
        options={[{ value: '', label: 'Todas' }, ...optionsOf(OPPORTUNITY_TYPE_LABELS)]}
      />
      <FilterChips
        value={mine ? 'me' : ''}
        onChange={(v) => {
          setMine(v === 'me')
          setPage(1)
        }}
        options={[
          { value: '', label: 'Del equipo' },
          { value: 'me', label: 'Mías' },
        ]}
      />
    </>
  )

  return (
    <>
      <PageHeader
        kicker="Ventas"
        title="Oportunidades"
        actions={
          <>
            <Button size="lg" variant="outline" onClick={() => setView(view === 'board' ? 'list' : 'board')}>
              {view === 'board' ? <List /> : <Columns3 />}
              {view === 'board' ? 'Ver lista' : 'Ver tablero'}
            </Button>
            {canEdit && (
              <Button size="lg" onClick={() => setCreating(true)}>
                <Plus /> Nueva oportunidad
              </Button>
            )}
          </>
        }
      />
      {view === 'board' ? (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative w-full max-w-sm">
              <Search className="absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Buscar por nombre o cuenta"
                className="pl-10"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value)
                  setPage(1)
                }}
              />
            </div>
            {filters}
          </div>
          <OpportunityBoard params={params} canEdit={canEdit} />
        </>
      ) : (
        <OpportunityList
          params={{ ...params, page, stage: stage || undefined }}
          search={search}
          onSearch={setSearch}
          page={page}
          onPage={setPage}
          filters={
            <>
              <FilterChips
                value={stage}
                onChange={(v) => {
                  setStage(v)
                  setPage(1)
                }}
                options={[{ value: '', label: 'Todas las etapas' }, ...optionsOf(STAGE_LABELS)]}
              />
              {filters}
            </>
          }
        />
      )}
      {creating && (
        <RecordFormDialog
          open
          mode="create"
          onOpenChange={setCreating}
          title="Nueva oportunidad"
          sections={NEW_OPPORTUNITY_SECTIONS}
          initialValues={{ type: 'new_business' }}
          submitLabel="Crear oportunidad"
          onSubmit={async (values) => {
            const opportunity = await create.mutateAsync({ data: values })
            toast.success('Oportunidad creada')
            navigate(`/opportunities/${opportunity.id}`)
          }}
        />
      )}
    </>
  )
}

function OpportunityList({
  params,
  ...list
}: {
  params: Parameters<typeof opportunitiesApi.useList>[0]
  search: string
  onSearch: (value: string) => void
  page: number
  onPage: (page: number) => void
  filters: React.ReactNode
}) {
  const opportunities = opportunitiesApi.useList(params)
  return (
    <RecordList
      data={opportunities.data}
      isLoading={opportunities.isPending}
      columns={COLUMNS}
      basePath="/opportunities"
      searchPlaceholder="Buscar por nombre o cuenta"
      emptyText="No hay oportunidades con estos filtros."
      {...list}
    />
  )
}
