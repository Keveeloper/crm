import { useState } from 'react'
import { ArrowLeft, Check, FileDown, Send, Trash2, Undo2, X } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { PageHeader, Section, Tag } from '@/components/PageHeader'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { AuditInfo, RecordHistory } from '@/features/history/RecordHistory'
import { errorMessage } from '@/lib/api'
import { fmtDay, fmtMoney, fmtPercent } from '@/lib/format'
import { QUOTE_STATUS_LABELS, statusColor } from '@/lib/labels'
import { useCan } from '@/stores/auth.store'
import type { Quote, QuoteStatus } from '@/types/api'
import { quotesApi, useQuotePdf, useQuoteStatus } from './api'
import { QuoteEditor } from './QuoteEditor'
import { QuoteTotals } from './QuoteTotals'
import { lineNet } from './totals'

export function QuoteDetailPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const quote = quotesApi.useOne(id)
  const status = useQuoteStatus(id)
  const pdf = useQuotePdf()
  const remove = quotesApi.useRemove()
  const canEdit = useCan('quotes', 'edit')
  const canDelete = useCan('quotes', 'delete')
  const [dirty, setDirty] = useState(false)
  const [deleting, setDeleting] = useState(false)

  if (quote.isPending) return <p className="text-muted-foreground">Cargando…</p>
  if (quote.isError) return <p className="text-destructive">{errorMessage(quote.error)}</p>
  const q = quote.data
  const editable = canEdit && q.status === 'draft'
  // Enviar, aceptar o descargar usa lo guardado: primero hay que guardar.
  const blocked = dirty || !q.items?.length
  const setStatus = (next: QuoteStatus, message: string) => status.mutate(next, { onSuccess: () => toast.success(message) })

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
            <Button size="lg" variant="outline" disabled={blocked || pdf.isPending} onClick={() => pdf.mutate(q)}>
              <FileDown /> {pdf.isPending ? 'Generando…' : 'Descargar PDF'}
            </Button>
            {canEdit && q.status === 'draft' && (
              <Button size="lg" disabled={blocked || status.isPending} onClick={() => setStatus('sent', 'Marcada como enviada')}>
                <Send /> Marcar enviada
              </Button>
            )}
            {canEdit && q.status === 'sent' && (
              <>
                <Button size="lg" disabled={status.isPending} onClick={() => setStatus('accepted', 'Aceptada: la oportunidad tomó su valor')}>
                  <Check /> Aceptada
                </Button>
                <Button size="lg" variant="outline" disabled={status.isPending} onClick={() => setStatus('rejected', 'Marcada como rechazada')}>
                  <X /> Rechazada
                </Button>
              </>
            )}
            {canEdit && q.status !== 'draft' && (
              <Button size="lg" variant="ghost" disabled={status.isPending} onClick={() => setStatus('draft', 'De nuevo en borrador')}>
                <Undo2 /> Volver a borrador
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
      <div className="flex flex-wrap gap-2">
        <Tag color={statusColor(q.status)}>{QUOTE_STATUS_LABELS[q.status]}</Tag>
        {q.validUntil && <Tag color="gray">Válida hasta {fmtDay(q.validUntil)}</Tag>}
        {q.priceBook && <Tag color="gray">Precios: {q.priceBook.name}</Tag>}
        {q.opportunity?.contact && <Tag color="gray">Contacto: {q.opportunity.contact.name}</Tag>}
      </div>

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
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

      <ConfirmDialog
        open={deleting}
        onOpenChange={setDeleting}
        title="Eliminar cotización"
        description={`Se eliminará ${q.number}. Su número no se vuelve a usar. No se puede deshacer.`}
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
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-[#FAFBFC]">
                <TableHead className="px-5">Descripción</TableHead>
                <TableHead className="text-right">Cant.</TableHead>
                <TableHead className="text-right">Precio</TableHead>
                <TableHead className="text-right">Desc.</TableHead>
                <TableHead className="text-right">IVA</TableHead>
                <TableHead className="px-5 text-right">Valor</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {quote.items?.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="px-5 py-3 whitespace-normal">
                    <span className="font-semibold">{item.name}</span>
                    {item.description && <div className="text-[13px] whitespace-pre-wrap text-muted-foreground">{item.description}</div>}
                  </TableCell>
                  <TableCell className="text-right">{item.quantity}</TableCell>
                  <TableCell className="text-right">{fmtMoney(item.unitPrice)}</TableCell>
                  <TableCell className="text-right">{item.discountRate ? fmtPercent(item.discountRate) : '—'}</TableCell>
                  <TableCell className="text-right">{fmtPercent(item.taxRate)}</TableCell>
                  <TableCell className="px-5 text-right font-semibold">{fmtMoney(lineNet(item).net)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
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
