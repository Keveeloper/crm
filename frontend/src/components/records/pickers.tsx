import { useState } from 'react'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useAccountOptions, useContactOptions, usePriceBookOptions, useRecordOptions, useUserOptions } from '@/lib/crud'
import { RELATED_TYPE_LABELS, optionsOf } from '@/lib/labels'
import { cn } from '@/lib/utils'
import { useAuthStore, useCan } from '@/stores/auth.store'
import type { RelatedType } from '@/types/api'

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
  const accounts = useAccountOptions(search)
  return (
    <SearchSelect
      placeholder="Buscar cuenta por nombre o documento"
      value={value}
      valueLabel={valueLabel}
      search={search}
      onSearch={setSearch}
      options={accounts.data?.map((a) => ({ id: a.id, name: a.name, hint: a.taxId && `${a.taxIdType} ${a.taxId}` }))}
      onChange={onChange}
    />
  )
}

/** "Relacionado con": primero el tipo de registro y luego el registro. El valor es `tipo:id` (`tipo:` mientras falta elegirlo). */
export function RelatedPicker({
  id,
  value,
  valueLabel,
  onChange,
}: {
  id?: string
  value: string
  valueLabel?: string | null
  onChange: (value: string, label?: string) => void
}) {
  const user = useAuthStore((s) => s.user)
  const [type, recordId] = value ? (value.split(':') as [RelatedType, string]) : [null, null]
  const [initialType] = useState(type)
  const [search, setSearch] = useState('')
  const records = useRecordOptions(type, search)
  // Solo los que puede editar; el actual se muestra siempre.
  const types = optionsOf(RELATED_TYPE_LABELS).filter(
    (o) => o.value === initialType || user?.role === 'admin' || (user?.permissions[o.value]?.view && user.permissions[o.value]?.edit),
  )

  return (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-[180px_minmax(0,1fr)]">
      <Select
        value={type ?? NONE}
        onValueChange={(v) => {
          setSearch('')
          onChange(v === NONE ? '' : `${v}:`)
        }}
      >
        <SelectTrigger id={id} className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={NONE}>Ninguno</SelectItem>
          {types.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {type && (
        <SearchSelect
          placeholder={`Buscar ${RELATED_TYPE_LABELS[type].toLowerCase()}`}
          value={recordId}
          valueLabel={valueLabel}
          search={search}
          onSearch={setSearch}
          options={records.data}
          onChange={(recordId, label) => onChange(`${type}:${recordId}`, label)}
        />
      )}
    </div>
  )
}

/** Campo de texto que busca y muestra los resultados debajo. */
function SearchSelect({
  placeholder,
  value,
  valueLabel,
  search,
  onSearch,
  options,
  onChange,
}: {
  placeholder: string
  value: string | null | undefined
  valueLabel?: string | null
  search: string
  onSearch: (value: string) => void
  options: { id: string; name: string; hint?: string | null }[] | undefined
  onChange: (value: string, label: string) => void
}) {
  const [open, setOpen] = useState(false)
  return (
    <div className="relative">
      <Input
        aria-label={placeholder}
        placeholder={placeholder}
        value={open ? search : (valueLabel ?? '')}
        onFocus={() => {
          onSearch('')
          setOpen(true)
        }}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onChange={(e) => onSearch(e.target.value)}
      />
      {open && (
        <ul className="absolute z-50 mt-1 max-h-60 w-full overflow-auto rounded-[10px] border border-border bg-white py-1 shadow-lg">
          {options?.length === 0 && <li className="px-3.5 py-2 text-muted-foreground">Sin resultados</li>}
          {options?.map((o) => (
            <li key={o.id}>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  onChange(o.id, o.name)
                  setOpen(false)
                }}
                className={cn(
                  'flex w-full justify-between gap-3 px-3.5 py-2 text-left hover:bg-muted',
                  o.id === value && 'font-semibold text-brand',
                )}
              >
                <span>{o.name}</span>
                {o.hint && <span className="text-[13px] text-muted-foreground">{o.hint}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
