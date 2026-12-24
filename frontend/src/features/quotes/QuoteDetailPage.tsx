import { useState } from 'react'
import { ArrowLeft, Lock, RefreshCw, RefreshCwOff, Send, Trash2 } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { PageHeader, Section, Tag } from '@/components/PageHeader'
import { StatusPath } from '@/components/records/StatusPath'
import { Button } from '@/components/ui/button'
import { DetailSkeleton } from '@/components/skeletons'
import { AuditInfo, RecordHistory } from '@/features/history/RecordHistory'
import { errorMessage } from '@/lib/api'
import { fmtDay } from '@/lib/format'
import { QUOTE_STATUS_LABELS, statusColor } from '@/lib/labels'
import { useCan } from '@/stores/auth.store'
import type { Quote, QuoteStatus } from '@/types/api'
import { quotesApi, useQuoteStatus, useQuoteSync } from './api'
import { QUOTE_PATH, isLocked, isSynced } from './config'
import { LockedDialog } from './LockedDialog'
import { LineItemsTable } from './LineItemsTable'
import { QuoteEditor } from './QuoteEditor'
import { QuotePdfButton } from './QuotePdfButton'
import { SendQuoteDialog } from './SendQuoteDialog'
import { SyncedTag } from './SyncedTag'
import { QuoteTotals } from './QuoteTotals'

export function QuoteDetailPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const quote = quotesApi.useOne(id)
  const status = useQuoteStatus(id)
  const sync = useQuoteSync()
  const remove = quotesApi.useRemove()
  const canEdit = useCan('quotes', 'edit')
  const canDelete = useCan('quotes', 'delete')
  const [dirty, setDirty] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [lockedNotice, setLockedNotice] = useState(false)
  const [sending, setSending] = useState(false)

  if (quote.isPending) return <DetailSkeleton />
  if (quote.isError) return <p className="text-destructive">{errorMessage(quote.error)}</p>
  const q = quote.data
  const synced = isSynced(q)
  const locked = isLocked(q)
  const won = q.opportunity?.stage === 'won'
  const editable = canEdit && q.status === 'draft' && !locked
  // Enviar, aceptar o descargar usa lo guardado: primero hay que guardar.
  const blocked = dirty || !q.items?.length
  const setStatus = (next: QuoteStatus) => {
    if (locked && q.status === 'accepted') return setLockedNotice(true)
    if (blocked && next !== 'draft') {
      toast.info(dirty ? 'Guarda la vigencia y condiciones antes de cambiar el estado' : 'Agrega al menos un producto')
      return
    }
    status.mutate(next, {
      onSuccess: () => {
        if (next === 'accepted') toast.success('Aceptada: la oportunidad tomó sus productos y su valor')
        if (next === 'draft') toast.info('De nuevo en borrador: ya puedes editarla')
      },
    })
  }

  return (
    <>
      <Link
        to={`/opportunities/${q.opportunityId}`}
        className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-brand hover:underline"
      >
        <ArrowLeft className="size-4" /> {q.opportunity?.name ?? 'Oportunidad'}
      </Link>
      <PageHeader
        kicker={q.opportunity?.account ? `Cotización · ${q.opportunity.account.name}` : 'Cotización'}
        title={q.number}
        actions={
          <>
            {canEdit && !synced && !won && (
              <Button size="lg" variant="outline" disabled={blocked || sync.isPending} onClick={() => sync.mutate({ quote: q, on: true })}>
                <RefreshCw /> Sincronizar
              </Button>
            )}
            {/* La aceptada es la que se vende: no se puede soltar. */}
            {canEdit && synced && !won && q.status !== 'accepted' && (
              <Button size="lg" variant="outline" disabled={sync.isPending} onClick={() => sync.mutate({ quote: q, on: false })}>
                <RefreshCwOff /> Dejar de sincronizar
              </Button>
            )}
            {canEdit && (
              <Button size="lg" disabled={blocked} onClick={() => setSending(true)}>
                <Send /> Enviar al cliente
              </Button>
            )}
            <QuotePdfButton quote={q} disabled={blocked} />
            {canDelete && !locked && (
              <Button size="lg" variant="ghost" className="text-destructive" onClick={() => setDeleting(true)}>
                <Trash2 /> Eliminar
              </Button>
            )}
          </>
        }
      />
      <div className="flex flex-wrap gap-2">
        <Tag color={statusColor(q.status)}>{QUOTE_STATUS_LABELS[q.status]}</Tag>
        {synced && <SyncedTag />}
        {q.validUntil && <Tag color="gray">Válida hasta {fmtDay(q.validUntil)}</Tag>}
        {q.priceBook && <Tag color="gray">Precios: {q.priceBook.name}</Tag>}
        {q.opportunity?.contact && <Tag color="gray">Contacto: {q.opportunity.contact.name}</Tag>}
      </div>

      {q.status === 'rejected' ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card px-5 py-3">
          <span>
            Cotización <b>rechazada</b>.
          </span>
          {canEdit && (
            <Button variant="outline" size="sm" disabled={status.isPending} onClick={() => setStatus('sent')}>
              Reabrir
            </Button>
          )}
        </div>
      ) : (
        <StatusPath
          steps={QUOTE_PATH}
          current={q.status}
          labels={QUOTE_STATUS_LABELS}
          onSelect={setStatus}
          disabled={!canEdit || status.isPending}
          action={
            canEdit &&
            q.status === 'sent' && (
              <Button variant="ghost" size="sm" disabled={status.isPending} onClick={() => setStatus('rejected')}>
                Marcar rechazada
              </Button>
            )
          }
        />
      )}

      {locked && (
        <p className="flex items-start gap-2.5 rounded-2xl border border-border bg-card px-5 py-3 text-[13px] text-muted-foreground">
          <Lock className="mt-0.5 size-4 flex-none" />
          <span>
            Con esta cotización se ganó la{' '}
            <Link to={`/opportunities/${q.opportunityId}`} className="font-semibold text-brand hover:underline">
              oportunidad
            </Link>
            , por eso está bloqueada.
          </span>
        </p>
      )}

      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-5">
          {editable ? <QuoteEditor key={q.id} quote={q} onDirty={setDirty} /> : <QuoteView quote={q} />}
        </div>
        <div className="flex flex-col gap-5">
          <Section title="Información del sistema">
            <AuditInfo record={q} />
          </Section>
          <RecordHistory entityType="quotes" recordId={q.id} />
        </div>
      </div>

      {sending && <SendQuoteDialog quote={q} open onOpenChange={setSending} />}
      {lockedNotice && <LockedDialog quote={q} onClose={() => setLockedNotice(false)} />}
      <ConfirmDialog
        open={deleting}
        onOpenChange={setDeleting}
        title="Eliminar cotización"
        description={`Se eliminará ${q.number}. Su número no se vuelve a usar.${synced ? ' La oportunidad conserva los productos y el valor que tiene.' : ''} No se puede deshacer.`}
        pending={remove.isPending}
        onConfirm={() =>
          remove.mutate(q.id, {
            onSuccess: () => {
              toast.success('Cotización eliminada')
              navigate(`/opportunities/${q.opportunityId}`)
            },
            onError: (e) => toast.error(errorMessage(e)),
          })
        }
      />
    </>
  )
}

/** Cotización enviada, aceptada o rechazada: solo lectura. */
function QuoteView({ quote }: { quote: Quote }) {
  return (
    <>
      <Section title="Productos">
        <LineItemsTable items={quote.items ?? []} />
        <QuoteTotals totals={quote} />
      </Section>
      {quote.notes && (
        <Section title="Notas y condiciones">
          <p className="px-5 pb-5 whitespace-pre-wrap">{quote.notes}</p>
        </Section>
      )}
    </>
  )
}
