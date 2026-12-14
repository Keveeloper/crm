import { useState } from 'react'
import { Plus } from 'lucide-react'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { PageHeader } from '@/components/PageHeader'
import { RecordFormDialog } from '@/components/records/RecordFormDialog'
import { FilterChips, RecordList, type Column } from '@/components/records/RecordList'
import { Button } from '@/components/ui/button'
import { toTaskInput } from '@/features/tasks/config'
import { toLocalInput } from '@/lib/format'
import { RELATED_TYPE_LABELS, optionsOf } from '@/lib/labels'
import { useAuthStore, useCan } from '@/stores/auth.store'
import type { Activity, RelatedType } from '@/types/api'
import { CALLS, NOTES, authorOf, happenedAt } from './config'

const related = (a: Activity) =>
  a.relatedType && (
    <>
      <span className="text-muted-foreground">{RELATED_TYPE_LABELS[a.relatedType]} · </span>
      {a.relatedName}
    </>
  )

/** En móvil, el registro, la persona y la fecha van debajo del asunto para no tener que deslizar la tabla. */
const columnsFor = (config: typeof CALLS): Column<Activity>[] => [
  {
    label: config.sections[0].fields[0].label,
    render: (a) => (
      <span className="block min-w-44 whitespace-normal">
        <span className="block">{a.subject}</span>
        {a.description && <span className="line-clamp-1 max-w-md text-[13px] font-normal text-muted-foreground">{a.description}</span>}
        <span className="flex flex-col text-xs font-normal md:hidden">
          {related(a) && <span>{related(a)}</span>}
          <span className="text-muted-foreground">
            {authorOf(a)} · {happenedAt(a)}
          </span>
        </span>
      </span>
    ),
  },
  { label: 'Relacionado con', render: related, className: 'hidden md:table-cell max-w-xs truncate' },
  { label: config === CALLS ? 'Hecha por' : 'Escrita por', render: authorOf, className: 'hidden md:table-cell' },
  { label: 'Fecha', render: happenedAt, className: 'hidden md:table-cell' },
]

/** Lista de todas las llamadas o notas. Las mismas se ven en el panel "Actividad" de cada registro. */
export function LogsPage({ config }: { config: typeof CALLS }) {
  const navigate = useNavigate()
  const me = useAuthStore((s) => s.user)!
  const canEdit = useCan(config.module, 'edit')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [relatedType, setRelatedType] = useState<RelatedType | ''>('')
  const [mine, setMine] = useState<'mine' | ''>('')
  /** Cuándo se abrió el formulario: es la fecha que propone para la llamada. */
  const [creating, setCreating] = useState<string | null>(null)
  const logs = config.api.useList({
    page,
    search: search || undefined,
    relatedType: relatedType || undefined,
    mine: mine === 'mine' || undefined,
  })
  const create = config.api.useCreate()
  const name = config.singular.toLowerCase()

  return (
    <>
      <PageHeader
        kicker="Actividades"
        title={config.plural}
        actions={
          canEdit && (
            <Button size="lg" onClick={() => setCreating(toLocalInput(new Date().toISOString()))}>
              <Plus /> Nueva {name}
            </Button>
          )
        }
      />
      <RecordList
        data={logs.data}
        isLoading={logs.isPending}
        columns={columnsFor(config)}
        basePath={`/${config.module}`}
        search={search}
        onSearch={setSearch}
        page={page}
        onPage={setPage}
        searchPlaceholder="Buscar por texto o por cliente"
        emptyText={`No hay ${config.plural.toLowerCase()} con estos filtros.`}
        filters={
          <>
            <FilterChips
              value={relatedType}
              onChange={(v) => {
                setRelatedType(v)
                setPage(1)
              }}
              options={[{ value: '', label: 'Todas' }, ...optionsOf(RELATED_TYPE_LABELS)]}
            />
            <FilterChips
              value={mine}
              onChange={(v) => {
                setMine(v)
                setPage(1)
              }}
              options={[
                { value: '', label: 'Del equipo' },
                { value: 'mine', label: 'Mías' },
              ]}
            />
          </>
        }
      />
      {creating && (
        <RecordFormDialog
          open
          mode="create"
          onOpenChange={() => setCreating(null)}
          title={`Nueva ${name}`}
          sections={config.sections}
          initialValues={config === NOTES ? {} : { assignedToId: me.id, dueAt: creating }}
          submitLabel={`Guardar ${name}`}
          onSubmit={async (values) => {
            const log = await create.mutateAsync({ data: toTaskInput(values) })
            toast.success(`${config.singular} guardada`)
            navigate(`/${config.module}/${log.id}`)
          }}
        />
      )}
    </>
  )
}
