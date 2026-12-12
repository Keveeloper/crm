import type { ReactNode } from 'react'
import { Logo } from '@/components/Logo'

const YEAR = new Date().getFullYear()

/** Pantalla dividida de la demo: panel azul a la izquierda y formulario a la derecha. */
export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid grid-cols-1 min-h-screen lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="hidden flex-col justify-between gap-8 bg-brand px-[clamp(32px,5vw,72px)] py-12 text-white lg:flex">
        <Logo size={34} />
        <div>
          <h1 className="mb-4 max-w-[480px] text-[clamp(32px,3.4vw,44px)] leading-[1.1] font-extrabold tracking-[-0.03em]">
            Tu pipeline de ventas, en orden.
          </h1>
          <p className="max-w-[420px] text-base text-white/85">
            Candidatos, cuentas, oportunidades y cotizaciones en un solo lugar.
          </p>
        </div>
        <div className="text-[13px] text-white/70">© {YEAR} Debugploy</div>
      </div>
      <div className="grid place-items-center p-[clamp(20px,5vw,48px)]">
        <div className="flex w-full max-w-[420px] flex-col gap-6">
          <Logo className="lg:hidden" />
          {children}
        </div>
      </div>
    </div>
  )
}

export function AuthCard({
  title,
  subtitle,
  children,
  onSubmit,
}: {
  title: string
  subtitle: string
  children: ReactNode
  onSubmit: React.FormEventHandler<HTMLFormElement>
}) {
  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="flex flex-col gap-4 rounded-2xl border border-border bg-white p-7 shadow-[0_1px_2px_rgba(16,24,40,.04)]"
    >
      <div>
        <h2 className="text-[26px] font-bold tracking-[-0.02em]">{title}</h2>
        <p className="mt-1.5 text-[13px] text-muted-foreground">{subtitle}</p>
      </div>
      {children}
    </form>
  )
}
