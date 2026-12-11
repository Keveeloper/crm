import { useState } from 'react'
import { FormField } from '@/components/FormField'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'

/** Marcar una oportunidad como perdida, con el motivo (opcional). */
export function LostDialog({
  name,
  onClose,
  onConfirm,
}: {
  name: string
  onClose: () => void
  onConfirm: (reason: string | null) => void
}) {
  const [reason, setReason] = useState('')
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Marcar como perdida</DialogTitle>
          <DialogDescription>{name}</DialogDescription>
        </DialogHeader>
        <form
          id="lost-form"
          onSubmit={(e) => {
            e.preventDefault()
            onConfirm(reason.trim() || null)
          }}
        >
          <FormField label="¿Por qué se perdió?" htmlFor="lost-reason">
            <Input
              id="lost-reason"
              maxLength={300}
              placeholder="Precio, eligió a otro proveedor, sin presupuesto…"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </FormField>
        </form>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" form="lost-form" className="bg-destructive hover:bg-destructive/90">
            Marcar como perdida
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
