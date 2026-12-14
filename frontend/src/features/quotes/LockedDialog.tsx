import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import type { Quote } from '@/types/api'

/** Aviso al intentar cambiar la cotización con la que se ganó la oportunidad. */
export function LockedDialog({ quote, onClose }: { quote: Quote; onClose: () => void }) {
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Esta cotización no se puede devolver</DialogTitle>
          <DialogDescription>
            Su oportunidad &quot;{quote.opportunity?.name}&quot; está cerrada ganada. Si la venta ya está facturada, primero hay
            que hacer la nota crédito de la factura. Después, regresa la oportunidad a una etapa abierta y podrás cambiar {quote.number}.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="ghost" asChild>
            <Link to={`/opportunities/${quote.opportunityId}`}>Ver oportunidad</Link>
          </Button>
          <Button onClick={onClose}>Entendido</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
