import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowLeft } from 'lucide-react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { Link, useParams } from 'react-router'
import { toast } from 'sonner'
import { z } from 'zod'
import { FormField } from '@/components/FormField'
import { PageHeader, Section, Tag } from '@/components/PageHeader'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { AuditInfo, RecordHistory } from '@/features/history/RecordHistory'
import { errorMessage } from '@/lib/api'
import { MODULE_LABELS, ROLE_DESCRIPTIONS, ROLE_LABELS } from '@/lib/format'
import { useAuthStore, useCan } from '@/stores/auth.store'
import type { Action, AppModuleKey, Permissions, Role, User } from '@/types/api'
import { useUpdateUser, useUser } from './api'
import { PermissionsMatrix } from './PermissionsMatrix'

const EDITABLE_ROLES = ['admin', 'sales', 'support', 'readonly', 'custom'] as const

const FIELD_LABELS: Record<string, string> = {
  name: 'Nombre',
  email: 'Correo',
  role: 'Rol',
  permissions: 'Permisos',
  isActive: 'Activo',
}

function formatHistoryValue(field: string, value: string | null) {
  if (value === null) return null
  if (field === 'role') return ROLE_LABELS[value as Role] ?? value
  if (field === 'isActive') return value === 'true' ? 'Sí' : 'No'
  if (field === 'permissions') {
    // Resumen legible: en qué módulos puede editar y eliminar.
    const perms = JSON.parse(value) as Permissions
    const list = (action: Action) =>
      Object.entries(perms)
        .filter(([, p]) => p?.[action])
        .map(([m]) => MODULE_LABELS[m as AppModuleKey])
        .join(', ') || 'ninguno'
    return `Edita: ${list('edit')} · Elimina: ${list('delete')}`
  }
  return value
}

export function UserDetailPage() {
  const { id } = useParams<{ id: string }>()
  const user = useUser(id!)

  if (user.isPending) return <p className="text-muted-foreground">Cargando…</p>
  if (user.isError) return <p className="text-destructive">{errorMessage(user.error, 'No se encontró el usuario')}</p>
  return <UserDetail key={user.data.updatedAt} user={user.data} />
}

function UserDetail({ user }: { user: User }) {
  const me = useAuthStore((s) => s.user)!
  const canEdit = useCan('users', 'edit')
  const update = useUpdateUser(user.id)
  const isIntegration = user.type === 'integration'

  const save = (input: Parameters<typeof update.mutate>[0], message = 'Cambios guardados') =>
    update.mutate(input, {
      onSuccess: () => toast.success(message),
      onError: (error) => toast.error(errorMessage(error)),
    })

  const togglePermission = (module: AppModuleKey, action: Action) => {
    const permissions: Permissions = structuredClone(user.permissions ?? {})
    const current = permissions[module] ?? { view: false, edit: false, delete: false }
    const next = { ...current, [action]: !current[action] }
    // Editar o eliminar implica ver; quitar ver quita todo.
    if (action !== 'view' && next[action]) next.view = true
    if (action === 'view' && !next.view) Object.assign(next, { edit: false, delete: false })
    permissions[module] = next
    save({ permissions }, `Permisos de ${MODULE_LABELS[module]} actualizados`)
  }

  return (
    <>
      <Link to="/users" className="inline-flex items-center gap-1.5 self-start text-[13px] font-semibold text-brand hover:underline">
        <ArrowLeft className="size-4" /> Usuarios
      </Link>
      <PageHeader
        kicker={isIntegration ? 'Usuario de integración' : 'Usuario'}
        title={user.name}
        actions={
          <div className="flex items-center gap-2">
            {user.isActive ? <Tag color="green">Activo</Tag> : <Tag color="gray">Inactivo</Tag>}
            {canEdit && user.id !== me.id && !isIntegration && (
              <Button
                variant="outline"
                disabled={update.isPending}
                onClick={() => save({ isActive: !user.isActive }, user.isActive ? 'Usuario desactivado' : 'Usuario activado')}
              >
                {user.isActive ? 'Desactivar' : 'Activar'}
              </Button>
            )}
          </div>
        }
      />

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <div className="flex flex-col gap-5">
          <UserForm user={user} disabled={!canEdit || isIntegration} onSave={(v) => save(v)} pending={update.isPending} />
          <Section title="Información del sistema">
            <AuditInfo record={user} />
          </Section>
        </div>
        <Section
          title="Permisos por módulo"
          aside={
            <span className="text-right text-[13px] text-muted-foreground">
              {user.role === 'admin'
                ? 'El administrador tiene acceso total.'
                : 'Cambiar un permiso convierte el rol en Personalizado.'}
            </span>
          }
        >
          <PermissionsMatrix
            permissions={user.permissions}
            allGranted={user.role === 'admin'}
            disabled={!canEdit || user.role === 'admin' || update.isPending}
            onToggle={togglePermission}
          />
        </Section>
      </div>

      <RecordHistory entityType="users" recordId={user.id} fieldLabels={FIELD_LABELS} formatValue={formatHistoryValue} />
    </>
  )
}

const schema = z.object({
  name: z.string().trim().min(2, 'Mínimo 2 caracteres'),
  email: z.email('Ingresa un correo válido'),
  role: z.enum(EDITABLE_ROLES),
})
type FormValues = z.infer<typeof schema>

function UserForm({
  user,
  disabled,
  pending,
  onSave,
}: {
  user: User
  disabled: boolean
  pending: boolean
  onSave: (values: Partial<FormValues>) => void
}) {
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: user.name, email: user.email, role: user.role === 'integration' ? 'custom' : user.role },
  })
  const { errors, isDirty, dirtyFields } = form.formState
  const role = useWatch({ control: form.control, name: 'role' })

  // Solo se envían los campos que cambiaron (así el historial queda limpio).
  const onSubmit = form.handleSubmit((values) => {
    const changes: Partial<FormValues> = {}
    for (const key of Object.keys(dirtyFields) as (keyof FormValues)[]) {
      Object.assign(changes, { [key]: values[key] })
    }
    onSave(changes)
  })

  return (
    <Section title="Datos y rol">
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4 px-5 pb-5">
        <FormField label="Nombre" htmlFor="u-name" error={errors.name?.message}>
          <Input id="u-name" disabled={disabled} {...form.register('name')} />
        </FormField>
        {user.type === 'standard' && (
          <>
            <FormField label="Correo electrónico" htmlFor="u-email" error={errors.email?.message}>
              <Input id="u-email" type="email" disabled={disabled} {...form.register('email')} />
            </FormField>
            <FormField label="Rol">
              <Controller
                control={form.control}
                name="role"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange} disabled={disabled}>
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {EDITABLE_ROLES.map((r) => (
                        <SelectItem key={r} value={r}>
                          {ROLE_LABELS[r]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              <p className="text-xs text-muted-foreground">{ROLE_DESCRIPTIONS[role]}</p>
            </FormField>
          </>
        )}
        {!disabled && (
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" disabled={!isDirty} onClick={() => form.reset()}>
              Descartar
            </Button>
            <Button type="submit" disabled={!isDirty || pending}>
              Guardar
            </Button>
          </div>
        )}
      </form>
    </Section>
  )
}
