import { create } from 'zustand'

export type Theme = 'light' | 'dark' | 'system'

/** index.html lee la misma clave antes de pintar, para que la página no parpadee en claro. */
const KEY = 'crm-theme'
const systemDark = window.matchMedia('(prefers-color-scheme: dark)')

const saved = (): Theme => {
  const value = localStorage.getItem(KEY)
  return value === 'light' || value === 'dark' ? value : 'system'
}
const isDark = (theme: Theme) => theme === 'dark' || (theme === 'system' && systemDark.matches)

interface ThemeState {
  /** Lo que eligió el usuario. */
  theme: Theme
  /** Lo que se ve. */
  dark: boolean
  setTheme: (theme: Theme) => void
}

/** Tema de este navegador: claro, oscuro o el del sistema. */
export const useThemeStore = create<ThemeState>()((set) => ({
  theme: saved(),
  dark: isDark(saved()),
  setTheme: (theme) => {
    localStorage.setItem(KEY, theme)
    set({ theme, dark: isDark(theme) })
  },
}))

const apply = (dark: boolean) => (document.documentElement.dataset.colorScheme = dark ? 'dark' : 'light')
apply(useThemeStore.getState().dark)
useThemeStore.subscribe((s) => apply(s.dark))
systemDark.addEventListener('change', () => useThemeStore.setState((s) => ({ dark: isDark(s.theme) })))
