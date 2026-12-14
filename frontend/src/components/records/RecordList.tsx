import type { ReactNode } from 'react'
import { Search } from 'lucide-react'
import { useNavigate } from 'react-router'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { TableSkeleton } from '@/components/skeletons'
import type { Paginated } from '@/types/api'

export interface Column<T> {
  label: string
  render: (row: T) => ReactNode
  className?: string
}

/** Tabla de registros con búsqueda, filtros y paginación (vista de lista de Salesforce). */
export function RecordList<T extends { id: string }>({
  data,
  isLoading,
  columns,
  basePath,
  search,
  onSearch,
  page,
  onPage,
  filters,
  searchPlaceholder = 'Buscar',
  emptyText = 'No hay registros.',
}: {
  data: Paginated<T> | undefined
  isLoading: boolean
  columns: Column<T>[]
  basePath: string
  search: string
  onSearch: (value: string) => void
  page: number
  onPage: (page: number) => void
  filters?: ReactNode
  searchPlaceholder?: string
  emptyText?: string
}) {
  const navigate = useNavigate()
  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.limit)) : 1

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-white shadow-[0_1px_2px_rgba(16,24,40,.04)]">
      <div className="flex flex-wrap items-center gap-3 border-b border-[#F0F1F4] p-4">
        <div className="relative w-full max-w-sm">
          <Search className="absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder={searchPlaceholder}
            className="pl-10"
            value={search}
            onChange={(e) => {
              onSearch(e.target.value)
              onPage(1)
            }}
          />
        </div>
        {filters}
        {isLoading ? <Skeleton className="ml-auto h-4 w-20" /> : <span className="ml-auto text-[13px] text-muted-foreground">{data?.total ?? 0} registros</span>}
      </div>
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="bg-[#FAFBFC]">
              {columns.map((c, i) => (
                <TableHead key={c.label} className={i === 0 ? 'px-5' : c.className}>
                  {c.label}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading && <TableSkeleton columns={columns.map((c) => c.className)} />}
            {data?.data.map((row) => (
              <TableRow key={row.id} className="cursor-pointer" onClick={() => navigate(`${basePath}/${row.id}`)}>
                {columns.map((c, i) => (
                  <TableCell key={c.label} className={i === 0 ? 'px-5 py-3 font-semibold' : c.className}>
                    {c.render(row) ?? <span className="text-[#9CA3AF]">—</span>}
                  </TableCell>
                ))}
              </TableRow>
            ))}
            {!isLoading && data?.data.length === 0 && (
              <TableRow>
                <TableCell colSpan={columns.length} className="py-12 text-center text-muted-foreground">
                  {emptyText}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      {totalPages > 1 && (
        <div className="flex items-center justify-end gap-2 border-t border-[#F0F1F4] p-3">
          <Button variant="ghost" size="sm" disabled={page <= 1} onClick={() => onPage(page - 1)}>
            Anterior
          </Button>
          <span className="text-[13px] text-muted-foreground">
            {page} / {totalPages}
          </span>
          <Button variant="ghost" size="sm" disabled={page >= totalPages} onClick={() => onPage(page + 1)}>
            Siguiente
          </Button>
        </div>
      )}
    </div>
  )
}

/** Botones tipo "chip" para filtrar (ej. por estado). */
export function FilterChips<V extends string>({
  value,
  onChange,
  options,
}: {
  value: V | ''
  onChange: (value: V | '') => void
  options: { value: V | ''; label: string }[]
}) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((o) => (
        <button
          key={o.value || 'all'}
          type="button"
          onClick={() => onChange(o.value)}
          className={`h-8 rounded-full border px-3 text-[13px] font-medium transition-colors ${
            value === o.value ? 'border-brand bg-brand-soft text-brand-dark' : 'border-border bg-white text-[#374151] hover:bg-muted'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}
