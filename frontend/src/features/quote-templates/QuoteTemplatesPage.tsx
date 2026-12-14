import { FileText, Plus } from 'lucide-react'
import { Link } from 'react-router'
import { PageHeader, Section, Tag } from '@/components/PageHeader'
import { Button } from '@/components/ui/button'
import { ListSkeleton } from '@/components/skeletons'
import { errorMessage } from '@/lib/api'
import { fmtDateTime } from '@/lib/format'
import { useQuoteTemplates } from './api'

export function QuoteTemplatesPage() {
  const templates = useQuoteTemplates()
  return (
    <>
      <PageHeader
        kicker="Administración"
        title="Plantillas de cotización"
        actions={
          <Button asChild size="lg">
            <Link to="/quote-templates/new">
              <Plus /> Nueva plantilla
            </Link>
          </Button>
        }
      />
      <p className="max-w-3xl text-muted-foreground">
        Cada plantilla es un diseño del PDF. Al descargar una cotización se elige cuál usar; por ejemplo, una por cada marca o línea de negocio.
      </p>
      <Section title="Plantillas" className="max-w-4xl">
        {templates.isPending && <ListSkeleton />}
        {templates.isError && <p className="px-5 pb-5 text-destructive">{errorMessage(templates.error)}</p>}
        {templates.data?.length === 0 && (
          <p className="px-5 pb-5 text-muted-foreground">
            Todavía no hay plantillas: las cotizaciones se descargan con un diseño básico y los datos de tu empresa.
          </p>
        )}
        <ul>
          {templates.data?.map((t) => (
            <li key={t.id} className="border-t border-[#F0F1F4]">
              <Link to={`/quote-templates/${t.id}`} className="flex flex-wrap items-center gap-3 px-5 py-3.5 hover:bg-muted">
                <FileText className="size-4 flex-none text-brand" />
                <span className="min-w-0 font-semibold break-words">{t.name}</span>
                {t.isDefault && <Tag color="green">Predeterminada</Tag>}
                <span className="ml-auto text-[13px] text-muted-foreground">Modificada el {fmtDateTime(t.updatedAt)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Section>
    </>
  )
}
