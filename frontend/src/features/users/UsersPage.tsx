import { useState } from 'react'
import { Plus, Search } from 'lucide-react'
import { useNavigate } from 'react-router'
import { PageHeader, Tag } from '@/components/PageHeader'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { TableSkeleton } from '@/components/skeletons'
import { ROLE_LABELS, fmtDateTime, initials } from '@/lib/format'
import { useCan } from '@/stores/auth.store'
import { passwordStatus, useUsers } from './api'
import { NewUserDialog } from './NewUserDialog'

export function UsersPage() {
  const navigate = useNavigate()
  const canEdit = useCan('users', 'edit')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [newOpen, setNewOpen] = useState(false)
  const users = useUsers({ page, search: search || undefined })
  const totalPages = users.data ? Math.max(1, Math.ceil(users.data.total / users.data.limit)) : 1

  return (
    <>
      <PageHeader
        kicker="Administración"
        title="Usuarios y permisos"
        actions={
          canEdit && (
            <Button onClick={() => setNewOpen(true)}>
              <Plus /> Nuevo usuario
            </Button>
          )
        }
      />

      <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-[0_1px_2px_rgba(16,24,40,.04)]">
        <div className="flex items-center gap-3 border-b border-line p-4">
          <div className="relative w-full max-w-sm">
            <Search className="absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Buscar por nombre o correo"
              className="pl-10"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
            />
          </div>
          {users.isPending ? <Skeleton className="ml-auto h-4 w-20" /> : <span className="ml-auto text-[13px] text-muted-foreground">{users.data?.total ?? 0} usuarios</span>}
        </div>
        <Table>
          <TableHeader>
            <TableRow className="bg-subtle">
              <TableHead className="px-5">Nombre</TableHead>
              <TableHead>Rol</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead>Último acceso</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.isPending && <TableSkeleton columns={Array<undefined>(4).fill(undefined)} />}
            {users.data?.data.map((u) => (
              <TableRow key={u.id} className="cursor-pointer" onClick={() => navigate(`/users/${u.id}`)}>
                <TableCell className="px-5 py-3">
                  <div className="flex items-center gap-3">
                    <span className="grid size-9 flex-none place-items-center rounded-full bg-brand-soft text-[13px] font-bold text-brand-dark">
                      {initials(u.name)}
                    </span>
                    <span className="flex min-w-0 flex-col">
                      <span className="font-semibold">{u.name}</span>
                      <span className="text-[13px] text-muted-foreground">{u.email}</span>
                    </span>
                  </div>
                </TableCell>
                <TableCell>
                  <Tag>{ROLE_LABELS[u.role]}</Tag>
                </TableCell>
                <TableCell>
                  {!u.isActive ? (
                    <Tag color="gray">Inactivo</Tag>
                  ) : passwordStatus(u) === 'invite' ? (
                    <Tag color="orange">Invitación pendiente</Tag>
                  ) : passwordStatus(u) === 'reset' ? (
                    <Tag color="orange">Contraseña pendiente</Tag>
                  ) : (
                    <Tag color="green">Activo</Tag>
                  )}
                </TableCell>
                <TableCell className="text-muted-foreground">{fmtDateTime(u.lastLoginAt)}</TableCell>
              </TableRow>
            ))}
            {users.data?.data.length === 0 && (
              <TableRow>
                <TableCell colSpan={4} className="py-10 text-center text-muted-foreground">
                  No hay usuarios que coincidan.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
        {totalPages > 1 && (
          <div className="flex items-center justify-end gap-2 border-t border-line p-3">
            <Button variant="ghost" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
              Anterior
            </Button>
            <span className="text-[13px] text-muted-foreground">
              {page} / {totalPages}
            </span>
            <Button variant="ghost" size="sm" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>
              Siguiente
            </Button>
          </div>
        )}
      </div>

      <NewUserDialog open={newOpen} onOpenChange={setNewOpen} />
    </>
  )
}
