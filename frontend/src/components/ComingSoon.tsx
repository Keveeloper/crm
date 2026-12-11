import { Construction } from 'lucide-react'
import { PageHeader } from './PageHeader'

/** Página temporal para los módulos que llegan en las siguientes fases. */
export function ComingSoon({ title }: { title: string }) {
  return (
    <>
      <PageHeader kicker="Módulo" title={title} />
      <div className="grid place-items-center gap-3 rounded-2xl border border-dashed border-[#D0D5DD] bg-white px-6 py-16 text-center">
        <span className="grid size-12 place-items-center rounded-full bg-brand-soft text-brand">
          <Construction className="size-5" />
        </span>
        <h2 className="text-lg font-bold">Próximamente</h2>
        <p className="max-w-md text-muted-foreground">Este módulo se construye en las siguientes fases del proyecto.</p>
      </div>
    </>
  )
}
