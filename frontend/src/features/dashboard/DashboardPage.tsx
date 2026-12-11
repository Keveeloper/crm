import { useState } from 'react'
import { PageHeader, Section } from '@/components/PageHeader'
import { fmtDate } from '@/lib/format'
import { useAuthStore } from '@/stores/auth.store'

/** Inicio. Los KPIs reales llegan con los módulos de la fase 2 y 3. */
export function DashboardPage() {
  const user = useAuthStore((s) => s.user)!
  const organization = useAuthStore((s) => s.organization)
  const [today] = useState(() => new Date().toISOString())

  const kpis = [
    { label: 'Candidatos activos', value: '—', sub: 'Disponible en la fase 2' },
    { label: 'Oportunidades abiertas', value: '—', sub: 'Disponible en la fase 3' },
    { label: 'Pipeline', value: '—', sub: 'Disponible en la fase 3' },
    { label: 'Ganado este mes', value: '—', sub: 'Disponible en la fase 3' },
  ]

  return (
    <>
      <PageHeader
        kicker="Inicio"
        title={`Hola, ${user.name.split(' ')[0]}`}
        actions={<span className="text-[13px] text-muted-foreground">{organization?.name} · {fmtDate(today)}</span>}
      />
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,220px),1fr))] gap-4">
        {kpis.map((k) => (
          <div
            key={k.label}
            className="flex flex-col gap-2 rounded-2xl border border-border bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,.04)]"
          >
            <span className="text-[13px] font-medium text-muted-foreground">{k.label}</span>
            <span className="text-[clamp(22px,2.4vw,28px)] leading-tight font-bold tracking-[-0.02em]">{k.value}</span>
            <span className="text-xs text-muted-foreground">{k.sub}</span>
          </div>
        ))}
      </div>
      <Section title="Primeros pasos">
        <ol className="flex list-decimal flex-col gap-2 px-10 pb-5 text-[#374151]">
          <li>Invita a tu equipo desde <b>Usuarios y permisos</b> (menú de tu avatar).</li>
          <li>Crea una <b>API Key</b> para que el SaaS logístico envíe candidatos y renovaciones al CRM.</li>
          <li>Revisa la documentación de la API en <code className="rounded bg-muted px-1">/api/docs</code> del backend.</li>
        </ol>
      </Section>
    </>
  )
}
