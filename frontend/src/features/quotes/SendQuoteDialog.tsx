import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { Check, FileDown, Send } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { FormError, FormField } from '@/components/FormField'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { useQuoteTemplates } from '@/features/quote-templates/api'
import { errorMessage } from '@/lib/api'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/stores/auth.store'
import type { Quote } from '@/types/api'
import { useQuotePdf, useSendQuote } from './api'

const MAX_RECIPIENTS = 5

/** "a@x.com, b@y.com" → lista sin vacíos. */
const splitEmails = (value: string) =>
  value
    .split(/[,;\s]+/)
    .map((v) => v.trim())
    .filter(Boolean)

const schema = z.object({
  to: z
    .string()
    .trim()
    .min(1, 'Escribe al menos un correo')
    .refine((v) => splitEmails(v).every((e) => z.email().safeParse(e).success), 'Revisa los correos: alguno no es válido')
    .refine((v) => splitEmails(v).length <= MAX_RECIPIENTS, `Máximo ${MAX_RECIPIENTS} correos`),
  subject: z.string().trim().min(1, 'Escribe el asunto').max(150, 'Máximo 150 caracteres'),
  message: z.string().trim().min(1, 'Escribe un mensaje').max(5000, 'Máximo 5.000 caracteres'),
  copyMe: z.boolean(),
})
type FormValues = z.infer<typeof schema>

function defaults(quote: Quote, organization?: string): FormValues {
  const contact = quote.opportunity?.contact
  const firstName = contact?.name.trim().split(/\s+/)[0]
  return {
    to: contact?.email || quote.opportunity?.account?.email || '',
    subject: `Cotización ${quote.number}${organization ? ` · ${organization}` : ''}`,
    message: [
      firstName ? `Hola ${firstName},` : 'Hola,',
      `Te comparto la cotización ${quote.number}. En el PDF adjunto encuentras el detalle de los productos, los valores y las condiciones.`,
      'Quedo pendiente de tus comentarios.',
    ].join('\n\n'),
    copyMe: true,
  }
}

/** Enviar la cotización al cliente: se elige la plantilla del PDF y se ajusta el mensaje. */
export function SendQuoteDialog({ quote, open, onOpenChange }: { quote: Quote; open: boolean; onOpenChange: (open: boolean) => void }) {
  const organization = useAuthStore((s) => s.organization?.name)
  const templates = useQuoteTemplates()
  const send = useSendQuote(quote.id)
  const pdf = useQuotePdf()
  const options = templates.data ?? []
  const [picked, setPicked] = useState<string>()
  const templateId = picked ?? options.find((t) => t.isDefault)?.id ?? options[0]?.id
  const form = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: defaults(quote, organization) })
  const { errors } = form.formState

  const onSubmit = form.handleSubmit(({ to, ...rest }) => {
    const recipients = [...new Set(splitEmails(to).map((e) => e.toLowerCase()))]
    send.mutate(
      { ...rest, to: recipients, templateId },
      {
        onSuccess: () => {
          toast.success('Cotización enviada', { description: `Le llegó a ${recipients.join(', ')} con el PDF adjunto.` })
          onOpenChange(false)
        },
      },
    )
  })

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-[560px]">
        <DialogHeader>
          <DialogTitle>Enviar al cliente</DialogTitle>
          <DialogDescription>
            Le llega un correo con el PDF de {quote.number} adjunto. Si responde, la respuesta te llega a ti.{quote.status === 'draft' && ' Al enviarla, pasa a Enviada.'}
          </DialogDescription>
        </DialogHeader>
        <form id="send-quote" onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
          {options.length > 0 && (
            <FormField
              label="Plantilla del PDF"
              action={
                <button
                  type="button"
                  disabled={pdf.isPending}
                  onClick={() => pdf.mutate({ quote, templateId })}
                  className="inline-flex items-center gap-1 text-[13px] font-semibold text-brand hover:underline disabled:opacity-50"
                >
                  <FileDown className="size-3.5" /> {pdf.isPending ? 'Generando…' : 'Ver PDF'}
                </button>
              }
            >
              <div role="radiogroup" className="flex flex-col gap-2">
                {options.map((t) => {
                  const active = t.id === templateId
                  return (
                    <button
                      key={t.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => setPicked(t.id)}
                      className={cn(
                        'flex min-h-11 items-center gap-3 rounded-[10px] border px-3.5 py-2 text-left transition-colors',
                        active ? 'border-brand bg-brand/5' : 'border-input hover:bg-muted/50',
                      )}
                    >
                      <span
                        className={cn(
                          'grid size-4.5 flex-none place-items-center rounded-full border',
                          active ? 'border-brand bg-brand text-white' : 'border-input',
                        )}
                      >
                        {active && <Check className="size-3" strokeWidth={3} />}
                      </span>
                      <span className="min-w-0 truncate font-semibold">{t.name}</span>
                      {t.isDefault && <span className="ml-auto flex-none text-xs text-muted-foreground">Predeterminada</span>}
                    </button>
                  )
                })}
              </div>
            </FormField>
          )}
          <FormField label="Para" htmlFor="sq-to" error={errors.to?.message}>
            <Input id="sq-to" type="text" inputMode="email" autoComplete="off" placeholder="cliente@empresa.com" {...form.register('to')} />
            {!errors.to && <p className="text-xs text-muted-foreground">Para varios, sepáralos con comas (máximo {MAX_RECIPIENTS}).</p>}
          </FormField>
          <FormField label="Asunto" htmlFor="sq-subject" error={errors.subject?.message}>
            <Input id="sq-subject" {...form.register('subject')} />
          </FormField>
          <FormField label="Mensaje" htmlFor="sq-message" error={errors.message?.message}>
            <textarea
              id="sq-message"
              rows={7}
              {...form.register('message')}
              className="w-full rounded-[10px] border border-input bg-field px-3.5 py-2.5 text-sm outline-none focus:border-ring focus:ring-3 focus:ring-ring/20"
            />
            <p className="text-xs text-muted-foreground">Debajo van el resumen de la cotización y tu firma.</p>
          </FormField>
          <label className="flex items-center gap-2.5 text-sm">
            <input type="checkbox" className="size-4 accent-brand" {...form.register('copyMe')} />
            Enviarme una copia
          </label>
          <FormError message={send.isError ? errorMessage(send.error) : null} />
        </form>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button type="submit" form="send-quote" disabled={send.isPending}>
            <Send /> {send.isPending ? 'Enviando…' : 'Enviar'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
