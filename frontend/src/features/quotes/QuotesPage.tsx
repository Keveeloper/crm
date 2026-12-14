import { useState } from 'react'
import { Plus } from 'lucide-react'
import { PageHeader, Tag } from '@/components/PageHeader'
import { FilterChips, RecordList, type Column } from '@/components/records/RecordList'
import { ListSkeleton } from '@/components/skeletons'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { opportunitiesApi } from '@/features/opportunities/config'
import { fmtDate, fmtDay, fmtMoney } from '@/lib/format'
import { QUOTE_STATUS_LABELS, optionsOf, statusColor } from '@/lib/labels'
import { useCan } from '@/stores/auth.store'
import type { Quote, QuoteStatus } from '@/types/api'
import { quotesApi, useNewQuote } from './api'
import { isSynced } from './config'
import { SyncedTag } from './SyncedTag'

const COLUMNS: Column<Quote>[] = [
  { label: 'Número', render: (q) => q.number },
  { label: 'Cuenta', render: (q) => q.opportunity?.account?.name },
  { label: 'Oportunidad', render: (q) => q.opportunity?.name, className: 'hidden md:table-cell' },
  {
    label: 'Estado',
    render: (q) => (
      <span className="flex flex-wrap gap-1.5">
        <Tag color={statusColor(q.status)}>{QUOTE_STATUS_LABELS[q.status]}</Tag>
        {isSynced(q) && <SyncedTag />}
      </span>
    ),
  },
  { label: 'Total', render: (q) => fmtMoney(q.total), className: 'text-right' },
  { label: 'Válida hasta', render: (q) => q.validUntil && fmtDay(q.validUntil), className: 'hidden md:table-cell' },
  { label: 'Creada', render: (q) => fmtDate(q.createdAt), className: 'hidden lg:table-cell' },
]

export function QuotesPage() {
  const canEdit = useCan('quotes', 'edit')
  const canViewOpportunities = useCan('opportunities', 'view')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState<QuoteStatus | ''>('')
  const [creating, setCreating] = useState(false)
  const quotes = quotesApi.useList({ page, search: search || undefined, status: status || undefined })

  return (
    <>
      <PageHeader
        kicker="Ventas"
        title="Cotizaciones"
        actions={
          canEdit &&
          canViewOpportunities && (
            <Button size="lg" onClick={() => setCreating(true)}>
              <Plus /> Nueva cotización
            </Button>
          )
        }
      />
      <RecordList
        data={quotes.data}
        isLoading={quotes.isPending}
        columns={COLUMNS}
        basePath="/quotes"
        search={search}
        onSearch={setSearch}
        page={page}
        onPage={setPage}
        searchPlaceholder="Buscar por número, cuenta u oportunidad"
        emptyText="No hay cotizaciones."
        filters={
          <FilterChips
            value={status}
            onChange={(v) => {
              setStatus(v)
              setPage(1)
            }}
            options={[{ value: '', label: 'Todas' }, ...optionsOf(QUOTE_STATUS_LABELS)]}
          />
        }
      />
      {creating && <NewQuoteDialog onClose={() => setCreating(false)} />}
    </>
  )
}

/** Toda cotización es de una oportunidad: primero se elige cuál. */
function NewQuoteDialog({ onClose }: { onClose: () => void }) {
  const [search, setSearch] = useState('')
  const opportunities = opportunitiesApi.useList({ search: search || undefined, limit: 20 })
  const newQuote = useNewQuote()

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[560px]">
        <DialogHeader>
          <DialogTitle>Nueva cotización</DialogTitle>
          <DialogDescription>Elige la oportunidad que vas a cotizar.</DialogDescription>
        </DialogHeader>
        <Input autoFocus placeholder="Buscar por oportunidad o cuenta" value={search} onChange={(e) => setSearch(e.target.value)} />
        <ul className="max-h-72 overflow-auto rounded-[10px] border border-border">
          {opportunities.isPending && (
            <li>
              <ListSkeleton rows={4} />
            </li>
          )}
          {opportunities.data?.data.length === 0 && (
            <li className="px-3.5 py-3 text-muted-foreground">No hay oportunidades. Crea una primero.</li>
          )}
          {opportunities.data?.data.map((o) => (
            <li key={o.id} className="border-b border-[#F0F1F4] last:border-0">
              <button
                type="button"
                disabled={newQuote.isPending}
                onClick={() => newQuote.mutate(o.id)}
                className="flex w-full flex-col px-3.5 py-2.5 text-left hover:bg-muted disabled:opacity-60"
              >
                <span className="font-semibold">{o.name}</span>
                <span className="text-[13px] text-muted-foreground">{o.account?.name}</span>
              </button>
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  )
}
