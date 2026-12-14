import { useState } from 'react'
import { ArrowLeft, Pencil, Plus, RefreshCw, Trash2 } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { PageHeader, Section, Tag } from '@/components/PageHeader'
import { RecordDetails } from '@/components/records/RecordDetails'
import { formValuesOf } from '@/components/records/fields'
import { RecordFormDialog } from '@/components/records/RecordFormDialog'
import { StatusPath } from '@/components/records/StatusPath'
import { Button } from '@/components/ui/button'
import { DetailSkeleton, ListSkeleton } from '@/components/skeletons'
import { ActivitiesPanel } from '@/features/activities/ActivitiesPanel'
import { AuditInfo, RecordHistory } from '@/features/history/RecordHistory'
import { quotesApi, useNewQuote, useQuoteSync } from '@/features/quotes/api'
import { isSynced } from '@/features/quotes/config'
import { LineItemsTable } from '@/features/quotes/LineItemsTable'
import { QuoteTotals } from '@/features/quotes/QuoteTotals'
import { SyncedTag } from '@/features/quotes/SyncedTag'
import { totalsOf } from '@/features/quotes/totals'
import { errorMessage } from '@/lib/api'
import { fmtDateTime, fmtDay, fmtMoney } from '@/lib/format'
import { OPPORTUNITY_TYPE_LABELS, QUOTE_STATUS_LABELS, STAGE_LABELS, statusColor } from '@/lib/labels'
import { useCan } from '@/stores/auth.store'
import type { Opportunity, OpportunityStage } from '@/types/api'
import {
  OPPORTUNITY_SECTIONS,
  STAGE_PATH,
  SYNCED_OPPORTUNITY_SECTIONS,
  opportunitiesApi,
  toastStageError,
} from './config'
import { LostDialog } from './LostDialog'
import { ReopenDialog } from './ReopenDialog'

export function OpportunityDetailPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const opportunity = opportunitiesApi.useOne(id)
  const update = opportunitiesApi.useUpdate(id)
  const remove = opportunitiesApi.useRemove()
  const canEdit = useCan('opportunities', 'edit')
  const canDelete = useCan('opportunities', 'delete')
  const canViewQuotes = useCan('quotes', 'view')
  const [editing, setEditing] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [losing, setLosing] = useState(false)
  const [reopening, setReopening] = useState<OpportunityStage | null>(null)

  if (opportunity.isPending) return <DetailSkeleton />
  if (opportunity.isError) return <p className="text-destructive">{errorMessage(opportunity.error)}</p>
  const o = opportunity.data
  const formSections = o.syncedQuoteId ? SYNCED_OPPORTUNITY_SECTIONS : OPPORTUNITY_SECTIONS

  const setStage = (stage: OpportunityStage, lostReason?: string | null) =>
    update.mutate(
      { stage, ...(stage === 'lost' ? { lostReason } : {}) },
      {
        onSuccess: () => {
          if (stage === 'won') toast.success('¡Oportunidad ganada! 🎉')
        },
        onError: (e) => toastStageError(e, stage),
      },
    )
  const moveTo = (stage: OpportunityStage) => (stage === 'lost' ? setLosing(true) : setStage(stage))
  // Una ganada puede estar facturada: antes de moverla se confirma.
  const requestStage = (stage: OpportunityStage) => (o.stage === 'won' ? setReopening(stage) : moveTo(stage))

  return (
    <>
      <Link to="/opportunities" className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-brand hover:underline">
        <ArrowLeft className="size-4" /> Oportunidades
      </Link>
      <PageHeader
        kicker={o.account ? `Oportunidad · ${o.account.name}` : 'Oportunidad'}
        title={o.name}
        actions={
          <>
            {canEdit && (
              <Button size="lg" variant="outline" onClick={() => setEditing(true)}>
                <Pencil /> Editar
              </Button>
            )}
            {canDelete && (
              <Button size="lg" variant="ghost" className="text-destructive" onClick={() => setDeleting(true)}>
                <Trash2 /> Eliminar
              </Button>
            )}
          </>
        }
      />
      <div className="flex flex-wrap items-center gap-2">
        <Tag color={statusColor(o.stage)}>{STAGE_LABELS[o.stage]}</Tag>
        <Tag color="gray">{OPPORTUNITY_TYPE_LABELS[o.type]}</Tag>
        <Tag color="gray">Valor: {fmtMoney(o.amount)}</Tag>
        <Tag color="gray">Propietario: {o.owner?.name ?? 'Sin asignar'}</Tag>
        {o.closedAt && <Tag color="gray">Cerrada el {fmtDateTime(o.closedAt)}</Tag>}
        {o.externalId && <Tag color="gray">Id externo: {o.externalId}</Tag>}
      </div>

      {o.stage === 'lost' ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card px-5 py-3">
          <span>
            Oportunidad <b>perdida</b>
            {o.lostReason && <>: {o.lostReason}</>}
          </span>
          {canEdit && (
            <Button variant="outline" size="sm" disabled={update.isPending} onClick={() => setStage('negotiate')}>
              Reabrir
            </Button>
          )}
        </div>
      ) : (
        <StatusPath
          steps={STAGE_PATH}
          current={o.stage}
          labels={STAGE_LABELS}
          onSelect={requestStage}
          disabled={!canEdit || update.isPending}
          action={
            canEdit && (
              <Button variant="ghost" size="sm" onClick={() => requestStage('lost')}>
                Marcar perdida
              </Button>
            )
          }
        />
      )}

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-5">
          <RecordDetails sections={OPPORTUNITY_SECTIONS} record={o as unknown as Record<string, unknown>} />
          <Section title="Información del sistema">
            <AuditInfo record={o} />
          </Section>
        </div>
        <div className="flex flex-col gap-5">
          {canViewQuotes && <OpportunityQuotes opportunityId={o.id} />}
          <OpportunityProducts opportunity={o} />
          <ActivitiesPanel relatedType="opportunities" relatedId={o.id} canEdit={canEdit} />
          <RecordHistory entityType="opportunities" recordId={o.id} />
        </div>
      </div>

      {editing && (
        <RecordFormDialog
          open
          onOpenChange={setEditing}
          title="Editar oportunidad"
          sections={formSections}
          initialValues={formValuesOf(formSections, o as unknown as Record<string, unknown>)}
          initialLabels={{ accountId: o.account?.name }}
          onSubmit={async (values) => {
            await update.mutateAsync(values)
            toast.success('Cambios guardados')
          }}
        />
      )}
      {reopening && (
        <ReopenDialog
          opportunity={o}
          stage={reopening}
          onClose={() => setReopening(null)}
          onConfirm={() => {
            moveTo(reopening)
            setReopening(null)
          }}
        />
      )}
      {losing && (
        <LostDialog
          name={o.name}
          onClose={() => setLosing(false)}
          onConfirm={(reason) => {
            setStage('lost', reason)
            setLosing(false)
          }}
        />
      )}
      <ConfirmDialog
        open={deleting}
        onOpenChange={setDeleting}
        title="Eliminar oportunidad"
        description={`Se eliminará "${o.name}" con sus actividades. Si tiene cotizaciones, primero hay que eliminarlas. No se puede deshacer.`}
        pending={remove.isPending}
        onConfirm={() =>
          remove.mutate(o.id, {
            onSuccess: () => {
              toast.success('Oportunidad eliminada')
              navigate('/opportunities')
            },
            onError: (e) => {
              setDeleting(false)
              toast.error(errorMessage(e))
            },
          })
        }
      />
    </>
  )
}

/** Productos que se venden: los de la cotización sincronizada. */
function OpportunityProducts({ opportunity }: { opportunity: Opportunity }) {
  const { items = [], syncedQuote } = opportunity
  return (
    <Section
      title="Productos"
      aside={
        syncedQuote && (
          <Link to={`/quotes/${syncedQuote.id}`} className="text-[13px] font-semibold text-brand hover:underline">
            De {syncedQuote.number}
          </Link>
        )
      }
    >
      {items.length === 0 ? (
        <p className="px-5 pb-5 text-muted-foreground">
          {syncedQuote ? 'La cotización sincronizada no tiene productos.' : 'Sincroniza una cotización para traer aquí sus productos y su valor.'}
        </p>
      ) : (
        <>
          <LineItemsTable items={items} />
          <QuoteTotals totals={totalsOf(items)} />
        </>
      )}
    </Section>
  )
}

/** Lista relacionada "Cotizaciones". */
function OpportunityQuotes({ opportunityId }: { opportunityId: string }) {
  const quotes = quotesApi.useList({ opportunityId, limit: 100 })
  const canEdit = useCan('quotes', 'edit')
  const newQuote = useNewQuote()
  const sync = useQuoteSync()
  const hasAccepted = quotes.data?.data.some((q) => q.status === 'accepted')

  return (
    <Section
      title="Cotizaciones"
      aside={
        canEdit && (
          <Button size="sm" variant="outline" disabled={newQuote.isPending} onClick={() => newQuote.mutate(opportunityId)}>
            <Plus /> Nueva
          </Button>
        )
      }
    >
      {quotes.isLoading && <ListSkeleton />}
      {quotes.data?.data.length === 0 && <p className="px-5 pb-5 text-muted-foreground">Sin cotizaciones.</p>}
      <ul>
        {quotes.data?.data.map((q) => (
          <li key={q.id} className="flex flex-wrap items-center gap-3 border-t border-line px-5 py-3">
            <Link to={`/quotes/${q.id}`} className="font-semibold text-brand hover:underline">
              {q.number}
            </Link>
            <Tag color={statusColor(q.status)}>{QUOTE_STATUS_LABELS[q.status]}</Tag>
            {isSynced(q) && <SyncedTag />}
            {q.validUntil && <span className="text-[13px] text-muted-foreground">Válida hasta {fmtDay(q.validUntil)}</span>}
            <span className="ml-auto font-semibold">{fmtMoney(q.total)}</span>
            {/* Con una aceptada ya se sabe qué se vende. Sin subtotal, no tiene productos. */}
            {canEdit && !isSynced(q) && !hasAccepted && q.opportunity?.stage !== 'won' && q.subtotal > 0 && (
              <Button size="sm" variant="outline" disabled={sync.isPending} onClick={() => sync.mutate({ quote: q, on: true })}>
                <RefreshCw /> Sincronizar
              </Button>
            )}
          </li>
        ))}
      </ul>
    </Section>
  )
}
