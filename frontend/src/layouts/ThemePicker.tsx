import { Monitor, Moon, Sun } from 'lucide-react'
import { DropdownMenu } from 'radix-ui'
import { useThemeStore, type Theme } from '@/stores/theme.store'

const OPTIONS = [
  { value: 'light', label: 'Claro', icon: Sun },
  { value: 'dark', label: 'Oscuro', icon: Moon },
  { value: 'system', label: 'Sistema', icon: Monitor },
] as const

/** Claro, oscuro o el del sistema, dentro del menú de la cuenta. */
export function ThemePicker() {
  const theme = useThemeStore((s) => s.theme)
  const setTheme = useThemeStore((s) => s.setTheme)
  return (
    <DropdownMenu.RadioGroup
      aria-label="Tema"
      value={theme}
      onValueChange={(value) => setTheme(value as Theme)}
      className="m-3 grid grid-cols-3 gap-1 rounded-[10px] bg-secondary p-1"
    >
      {OPTIONS.map(({ value, label, icon: Icon }) => (
        <DropdownMenu.RadioItem
          key={value}
          value={value}
          // El menú sigue abierto, para ver el cambio y poder devolverse.
          onSelect={(e) => e.preventDefault()}
          className="flex cursor-default flex-col items-center gap-1 rounded-[7px] py-1.5 text-xs font-medium text-muted-foreground outline-hidden select-none focus-visible:ring-2 focus-visible:ring-ring data-[state=checked]:bg-field data-[state=checked]:font-semibold data-[state=checked]:text-foreground data-[state=checked]:shadow-sm"
        >
          <Icon className="size-4" /> {label}
        </DropdownMenu.RadioItem>
      ))}
    </DropdownMenu.RadioGroup>
  )
}
