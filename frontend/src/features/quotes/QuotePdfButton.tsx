import { ChevronDown, FileDown } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useQuoteTemplates } from '@/features/quote-templates/api'
import type { Quote } from '@/types/api'
import { useQuotePdf } from './api'

/** Descargar el PDF. Con varias plantillas, primero se elige con cuál. */
export function QuotePdfButton({ quote, disabled }: { quote: Quote; disabled: boolean }) {
  const templates = useQuoteTemplates()
  const pdf = useQuotePdf()
  const label = pdf.isPending ? 'Generando…' : 'Descargar PDF'
  const options = templates.data ?? []

  if (options.length < 2)
    return (
      <Button size="lg" variant="outline" disabled={disabled || pdf.isPending} onClick={() => pdf.mutate({ quote })}>
        <FileDown /> {label}
      </Button>
    )
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button size="lg" variant="outline" disabled={disabled || pdf.isPending}>
          <FileDown /> {label} <ChevronDown />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-72 max-w-[calc(100vw-32px)] p-1.5">
        <DropdownMenuLabel className="text-[13px] text-muted-foreground">¿Con cuál plantilla?</DropdownMenuLabel>
        {options.map((t) => (
          <DropdownMenuItem key={t.id} className="min-h-10 px-2" onClick={() => pdf.mutate({ quote, templateId: t.id })}>
            <span className="min-w-0 truncate font-semibold">{t.name}</span>
            {t.isDefault && <span className="ml-auto text-xs text-muted-foreground">Predeterminada</span>}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
