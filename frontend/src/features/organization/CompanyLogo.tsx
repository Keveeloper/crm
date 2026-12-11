import { Logo } from '@/components/Logo'
import { useOrganization } from './api'

/** Logo de la empresa en el encabezado; si no ha cargado uno, el del CRM. */
export function CompanyLogo() {
  const { data, isPending } = useOrganization()
  if (data?.logo) {
    return (
      // Fondo blanco: los logos suelen tener letras oscuras que no se leen sobre el azul.
      <span className="flex h-10 items-center rounded-[10px] bg-white px-2.5">
        <img src={data.logo} alt={data.name} className="max-h-7 max-w-[130px] object-contain" />
      </span>
    )
  }
  return <Logo className={isPending ? 'invisible' : undefined} />
}
