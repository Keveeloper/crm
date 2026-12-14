import { Check } from 'lucide-react'
import { MODULE_LABELS } from '@/lib/format'
import { cn } from '@/lib/utils'
import { ACTIONS, APP_MODULES, type Action, type AppModuleKey, type Permissions } from '@/types/api'


const ACTION_LABELS: Record<Action, string> = { view: 'Ver', edit: 'Editar', delete: 'Eliminar' }

/** Tabla de permisos ver / editar / eliminar por módulo. */
export function PermissionsMatrix({
  permissions,
  allGranted,
  disabled,
  onToggle,
}: {
  permissions: Permissions
  allGranted?: boolean
  disabled?: boolean
  onToggle: (module: AppModuleKey, action: Action) => void
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-subtle text-left text-[13px] text-muted-foreground">
            <th className="px-5 py-2.5 font-medium">Módulo</th>
            {ACTIONS.map((a) => (
              <th key={a} className="w-24 py-2.5 text-center font-medium">
                {ACTION_LABELS[a]}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {APP_MODULES.map((m) => (
            <tr key={m} className="border-t border-line">
              <td className="px-5 py-2.5 font-medium">{MODULE_LABELS[m]}</td>
              {ACTIONS.map((a) => {
                const on = allGranted || permissions[m]?.[a] === true
                return (
                  <td key={a} className="py-2.5 text-center">
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={on}
                      aria-label={`${ACTION_LABELS[a]} ${MODULE_LABELS[m]}`}
                      disabled={disabled}
                      onClick={() => onToggle(m, a)}
                      className={cn(
                        'inline-grid size-5 place-items-center rounded-md border transition-colors disabled:cursor-not-allowed disabled:opacity-60',
                        on ? 'border-brand bg-brand text-brand-foreground' : 'border-input bg-field',
                      )}
                    >
                      {on && <Check className="size-3.5" strokeWidth={3} />}
                    </button>
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
