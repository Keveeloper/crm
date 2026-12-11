import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { z } from 'zod'
import { FormError, FormField } from '@/components/FormField'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { errorMessage } from '@/lib/api'
import { ROLE_DESCRIPTIONS, ROLE_LABELS } from '@/lib/format'
import { useCreateUser } from './api'

const ROLES = ['admin', 'sales', 'support', 'readonly'] as const

const schema = z.object({
  name: z.string().trim().min(2, 'Mínimo 2 caracteres'),
  email: z.email('Ingresa un correo válido'),
  password: z.string().min(8, 'Mínimo 8 caracteres'),
  role: z.enum(ROLES),
})
type FormValues = z.infer<typeof schema>

/** Crea un usuario con contraseña inicial (las invitaciones por correo llegan después). */
export function NewUserDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const navigate = useNavigate()
  const create = useCreateUser()
  const form = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: { role: 'sales' } })
  const { errors } = form.formState
  const role = useWatch({ control: form.control, name: 'role' })

  const onSubmit = form.handleSubmit((values) =>
    create.mutate(values, {
      onSuccess: (user) => {
        toast.success('Usuario creado')
        form.reset()
        onOpenChange(false)
        navigate(`/users/${user.id}`)
      },
    }),
  )

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>Nuevo usuario</DialogTitle>
          <DialogDescription>Comparte la contraseña inicial con la persona. Podrás ajustar sus permisos después.</DialogDescription>
        </DialogHeader>
        <form id="new-user" onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
          <FormField label="Nombre" htmlFor="nu-name" error={errors.name?.message}>
            <Input id="nu-name" {...form.register('name')} />
          </FormField>
          <FormField label="Correo electrónico" htmlFor="nu-email" error={errors.email?.message}>
            <Input id="nu-email" type="email" {...form.register('email')} />
          </FormField>
          <FormField label="Contraseña inicial" htmlFor="nu-password" error={errors.password?.message}>
            <Input id="nu-password" type="password" autoComplete="new-password" {...form.register('password')} />
          </FormField>
          <FormField label="Rol">
            <Controller
              control={form.control}
              name="role"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ROLES.map((r) => (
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
          <FormError message={create.isError ? errorMessage(create.error) : null} />
        </form>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button type="submit" form="new-user" disabled={create.isPending}>
            {create.isPending ? 'Creando…' : 'Crear usuario'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
