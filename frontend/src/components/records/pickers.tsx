import { useState } from 'react'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useAccountOptions, useContactOptions, usePriceBookOptions, useUserOptions } from '@/lib/crud'
import { cn } from '@/lib/utils'
import { useCan } from '@/stores/auth.store'

const NONE = '__none__'

/** Selector de usuario (propietario / responsable). */
export function UserPicker({
  id,
  value,
  onChange,
  allowEmpty = true,
  emptyLabel = 'Sin asignar',
}: {
  id?: string
  value: string | null | undefined
  onChange: (value: string | null) => void
  allowEmpty?: boolean
  emptyLabel?: string
}) {
  const users = useUserOptions()
  return (
    <Select value={value ?? NONE} onValueChange={(v) => onChange(v === NONE ? null : v)}>
      <SelectTrigger id={id} className="w-full">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {allowEmpty && <SelectItem value={NONE}>{emptyLabel}</SelectItem>}
        {users.data?.map((u) => (
          <SelectItem key={u.id} value={u.id}>
            {u.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

/** Selector de lista de precios. La elegida sale aunque ya esté inactiva. */
export function PriceBookPicker({
  id,
  value,
  valueLabel,
  onChange,
  disabled,
}: {
  id?: string
  value: string | null | undefined
  valueLabel?: string | null
  onChange: (value: string | null) => void
  disabled?: boolean
}) {
  const canView = useCan('pricebooks', 'view')
  const priceBooks = usePriceBookOptions(canView)
  const options = priceBooks.data ?? []
  return (
    <Select value={value || NONE} onValueChange={(v) => onChange(v === NONE ? null : v)} disabled={disabled || !canView}>
      <SelectTrigger id={id} className="w-full">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={NONE}>Precios base</SelectItem>
        {value && !options.some((p) => p.id === value) && <SelectItem value={value}>{valueLabel ?? 'Lista actual'}</SelectItem>}
        {options.map((p) => (
          <SelectItem key={p.id} value={p.id}>
            {p.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

/** Selector de contacto de una cuenta. */
export function ContactPicker({
  id,
  accountId,
  value,
  onChange,
}: {
  id?: string
  accountId: string | null | undefined
  value: string | null | undefined
  onChange: (value: string) => void
}) {
  const contacts = useContactOptions(accountId)
  return (
    <Select value={value || NONE} onValueChange={(v) => onChange(v === NONE ? '' : v)} disabled={!accountId}>
      <SelectTrigger id={id} className="w-full">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={NONE}>{accountId ? 'Sin contacto' : 'Elige primero la cuenta'}</SelectItem>
        {contacts.data?.map((c) => (
          <SelectItem key={c.id} value={c.id}>
            {c.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

/** Buscador de cuentas: escribe y elige de la lista. */
export function AccountPicker({
  value,
  valueLabel,
  onChange,
}: {
  value: string | null | undefined
  valueLabel?: string | null
  onChange: (value: string | null, label?: string) => void
}) {
  const [search, setSearch] = useState('')
  const [open, setOpen] = useState(false)
  const accounts = useAccountOptions(search)

  return (
    <div className="relative">
      <Input
        placeholder="Buscar cuenta por nombre o NIT"
        value={open ? search : (valueLabel ?? '')}
        onFocus={() => {
          setSearch('')
          setOpen(true)
        }}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onChange={(e) => setSearch(e.target.value)}
      />
      {open && (
        <ul className="absolute z-50 mt-1 max-h-60 w-full overflow-auto rounded-[10px] border border-border bg-white py-1 shadow-lg">
          {accounts.data?.length === 0 && <li className="px-3.5 py-2 text-muted-foreground">Sin resultados</li>}
          {accounts.data?.map((a) => (
            <li key={a.id}>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  onChange(a.id, a.name)
                  setOpen(false)
                }}
                className={cn(
                  'flex w-full justify-between gap-3 px-3.5 py-2 text-left hover:bg-muted',
                  a.id === value && 'font-semibold text-brand',
                )}
              >
                <span>{a.name}</span>
                {a.taxId && <span className="text-[13px] text-muted-foreground">NIT {a.taxId}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
