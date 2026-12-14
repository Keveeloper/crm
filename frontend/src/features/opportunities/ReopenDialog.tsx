import { ConfirmDialog } from '@/components/ConfirmDialog'
import { fmtMoney } from '@/lib/format'
import { STAGE_LABELS } from '@/lib/labels'
import type { Opportunity, OpportunityStage } from '@/types/api'

/** Sacar de "Ganada" una venta que puede estar facturada: se confirma siempre. */
export function ReopenDialog({
  opportunity,
  stage,
  onClose,
  onConfirm,
}: {
  opportunity: Opportunity
  stage: OpportunityStage
  onClose: () => void
  onConfirm: () => void
}) {
  return (
    <ConfirmDialog
      open
      onOpenChange={(open) => !open && onClose()}
      title="¿Seguro que deseas devolver una oportunidad cerrada ganada?"
      description={`"${opportunity.name}" se ganó por ${fmtMoney(opportunity.amount)} y pasará a ${STAGE_LABELS[stage]}. Si ya está facturada, primero hay que hacer la nota crédito de la factura. La venta dejará de contar como ganada en los informes.`}
      confirmLabel={`Sí, pasar a ${STAGE_LABELS[stage]}`}
      onConfirm={onConfirm}
    />
  )
}
