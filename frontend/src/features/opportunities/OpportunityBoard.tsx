import { useState } from 'react'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CalendarClock } from 'lucide-react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { Tag } from '@/components/PageHeader'
import { Skeleton } from '@/components/ui/skeleton'
import { api, errorMessage } from '@/lib/api'
import type { ListParams } from '@/lib/crud'
import { fmtDay, fmtMoney } from '@/lib/format'
import { OPPORTUNITY_TYPE_LABELS, STAGE_LABELS } from '@/lib/labels'
import { cn } from '@/lib/utils'
import type { BoardColumn, Opportunity, OpportunityStage } from '@/types/api'
import { toastStageError } from './config'
import { LostDialog } from './LostDialog'
import { ReopenDialog } from './ReopenDialog'

const COLUMN_COLORS: Record<OpportunityStage, string> = {
  qualify: 'bg-brand',
  present: 'bg-[#0E9384]',
  propose: 'bg-[#7A3EE8]',
  negotiate: 'bg-[#E0620B]',
  won: 'bg-success',
  lost: 'bg-destructive',
}

/** Pasa la tarjeta a otra columna y recalcula cantidad y valor. */
function moveCard(columns: BoardColumn[], card: Opportunity, stage: OpportunityStage): BoardColumn[] {
  return columns.map((c) => {
    if (c.stage === card.stage)
      return { ...c, count: c.count - 1, amount: c.amount - card.amount, items: c.items.filter((i) => i.id !== card.id) }
    if (c.stage === stage)
      return { ...c, count: c.count + 1, amount: c.amount + card.amount, items: [{ ...card, stage }, ...c.items] }
    return c
  })
}

/** Las columnas con su nombre y tarjetas vacías. */
function BoardSkeleton() {
  return (
    <div role="status" aria-label="Cargando" className="grid auto-cols-[minmax(250px,1fr)] grid-flow-col gap-3 overflow-x-auto pb-2">
      {(Object.keys(STAGE_LABELS) as OpportunityStage[]).map((stage, i) => (
        <div key={stage} className="flex min-h-[320px] flex-col gap-2.5 rounded-2xl border border-border bg-well p-2.5">
          <div className="flex flex-col gap-1.5 px-1.5 pt-1">
            <div className="flex items-center gap-2">
              <span className={cn('size-2.5 rounded-full', COLUMN_COLORS[stage])} />
              <h2 className="font-bold">{STAGE_LABELS[stage]}</h2>
            </div>
            <Skeleton className="h-4 w-24 bg-[#D0D5DD] dark:bg-skeleton" />
          </div>
          {Array.from({ length: 3 - (i % 3) }, (_, card) => (
            <div key={card} className="flex flex-col gap-2.5 rounded-xl border border-border bg-card p-3">
              <Skeleton className="h-4 w-4/5" />
              <Skeleton className="h-3.5 w-1/2" />
              <Skeleton className="h-4 w-1/3" />
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}

/** Tablero kanban: arrastra una tarjeta a otra columna para cambiar su etapa. */
export function OpportunityBoard({ params, canEdit }: { params: ListParams; canEdit: boolean }) {
  const queryClient = useQueryClient()
  const queryKey = ['opportunities', 'board', params]
  const board = useQuery({
    queryKey,
    queryFn: async () => (await api.get<BoardColumn[]>('/opportunities/board', { params })).data,
    placeholderData: keepPreviousData,
  })
  const [dragging, setDragging] = useState<Opportunity | null>(null)
  const [over, setOver] = useState<OpportunityStage | null>(null)
  const [losing, setLosing] = useState<Opportunity | null>(null)
  const [reopening, setReopening] = useState<{ card: Opportunity; stage: OpportunityStage } | null>(null)

  const move = useMutation({
    mutationFn: async ({ card, stage, lostReason }: { card: Opportunity; stage: OpportunityStage; lostReason?: string | null }) =>
      api.patch(`/opportunities/${card.id}`, { stage, ...(stage === 'lost' ? { lostReason } : {}) }),
    // Se mueve de inmediato; si la API falla, vuelve a su columna.
    onMutate: async ({ card, stage }) => {
      await queryClient.cancelQueries({ queryKey })
      const previous = queryClient.getQueryData<BoardColumn[]>(queryKey)
      if (previous) queryClient.setQueryData(queryKey, moveCard(previous, card, stage))
      return { previous }
    },
    onError: (e, { stage }, context) => {
      queryClient.setQueryData(queryKey, context?.previous)
      toastStageError(e, stage)
    },
    onSuccess: (_data, { stage }) => {
      if (stage === 'won') toast.success('¡Oportunidad ganada! 🎉')
    },
    onSettled: (_data, _error, { card }) => {
      queryClient.invalidateQueries({ queryKey: ['opportunities'] })
      queryClient.invalidateQueries({ queryKey: ['quotes'] })
      queryClient.invalidateQueries({ queryKey: ['history', 'opportunities', card.id] })
    },
  })

  const moveTo = (card: Opportunity, stage: OpportunityStage) =>
    stage === 'lost' ? setLosing(card) : move.mutate({ card, stage })

  const drop = (stage: OpportunityStage) => {
    const card = dragging
    setDragging(null)
    setOver(null)
    if (!card || card.stage === stage) return
    // Una ganada puede estar facturada: antes de moverla se confirma.
    if (card.stage === 'won') setReopening({ card, stage })
    else moveTo(card, stage)
  }

  if (board.isError) return <p className="text-destructive">{errorMessage(board.error)}</p>
  if (board.isPending) return <BoardSkeleton />

  return (
    <>
      <div className="grid auto-cols-[minmax(250px,1fr)] grid-flow-col gap-3 overflow-x-auto pb-2">
        {board.data?.map((column) => (
          <section
            key={column.stage}
            aria-label={STAGE_LABELS[column.stage]}
            onDragOver={(e) => {
              if (!dragging) return
              e.preventDefault()
              setOver(column.stage)
            }}
            onDragLeave={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(null)
            }}
            onDrop={(e) => {
              e.preventDefault()
              drop(column.stage)
            }}
            className={cn(
              'flex min-h-[320px] flex-col gap-2.5 rounded-2xl border border-border bg-well p-2.5 transition-colors',
              over === column.stage && dragging?.stage !== column.stage && 'border-brand bg-brand-soft',
            )}
          >
            <header className="px-1.5 pt-1">
              <div className="flex items-center gap-2">
                <span className={cn('size-2.5 rounded-full', COLUMN_COLORS[column.stage])} />
                <h2 className="font-bold">{STAGE_LABELS[column.stage]}</h2>
                <span className="ml-auto text-[13px] text-muted-foreground">{column.count}</span>
              </div>
              <div className="text-[13px] font-semibold text-strong">{fmtMoney(column.amount)}</div>
              {(column.stage === 'won' || column.stage === 'lost') && (
                <div className="text-xs text-muted-foreground">Últimos 30 días</div>
              )}
            </header>
            {column.items.map((card) => (
              <Link
                key={card.id}
                to={`/opportunities/${card.id}`}
                draggable={canEdit}
                onDragStart={(e) => {
                  e.dataTransfer.effectAllowed = 'move'
                  setDragging(card)
                }}
                onDragEnd={() => {
                  setDragging(null)
                  setOver(null)
                }}
                className={cn(
                  'flex flex-col gap-1.5 rounded-xl border border-border bg-card p-3 shadow-[0_1px_2px_rgba(16,24,40,.06)] hover:border-brand',
                  canEdit && 'cursor-grab active:cursor-grabbing',
                  dragging?.id === card.id && 'opacity-40',
                )}
              >
                <span className="font-semibold break-words">{card.name}</span>
                <span className="text-[13px] text-muted-foreground">{card.account?.name}</span>
                <span className="font-bold">{fmtMoney(card.amount)}</span>
                <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                  {card.type === 'renewal' && <Tag color="orange">{OPPORTUNITY_TYPE_LABELS.renewal}</Tag>}
                  {card.closeDate && (
                    <span className="inline-flex items-center gap-1">
                      <CalendarClock className="size-3.5" /> {fmtDay(card.closeDate)}
                    </span>
                  )}
                  <span className="ml-auto">{card.owner?.name}</span>
                </span>
              </Link>
            ))}
            {column.count > column.items.length && (
              <p className="px-1.5 text-xs text-muted-foreground">
                Se muestran {column.items.length} de {column.count}. Usa la vista de lista para ver todas.
              </p>
            )}
          </section>
        ))}
      </div>
      {reopening && (
        <ReopenDialog
          opportunity={reopening.card}
          stage={reopening.stage}
          onClose={() => setReopening(null)}
          onConfirm={() => {
            moveTo(reopening.card, reopening.stage)
            setReopening(null)
          }}
        />
      )}
      {losing && (
        <LostDialog
          name={losing.name}
          onClose={() => setLosing(null)}
          onConfirm={(lostReason) => {
            move.mutate({ card: losing, stage: 'lost', lostReason })
            setLosing(null)
          }}
        />
      )}
    </>
  )
}
