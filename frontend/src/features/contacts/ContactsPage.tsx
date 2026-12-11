import { useState } from 'react'
import { Plus, Star } from 'lucide-react'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { PageHeader } from '@/components/PageHeader'
import { RecordFormDialog } from '@/components/records/RecordFormDialog'
import { RecordList, type Column } from '@/components/records/RecordList'
import { Button } from '@/components/ui/button'
import { useCan } from '@/stores/auth.store'
import type { Contact } from '@/types/api'
import { CONTACT_SECTIONS, contactsApi } from './config'

const COLUMNS: Column<Contact>[] = [
  {
    label: 'Nombre',
    render: (c) => (
      <span className="inline-flex items-center gap-1.5">
        {c.name}
        {c.isPrimary && <Star className="size-3.5 fill-current text-warning" aria-label="Principal" />}
      </span>
    ),
  },
  { label: 'Cuenta', render: (c) => c.account?.name },
  { label: 'Cargo', render: (c) => c.title, className: 'hidden md:table-cell' },
  { label: 'Correo', render: (c) => c.email, className: 'hidden md:table-cell' },
  { label: 'Teléfono', render: (c) => c.phone, className: 'hidden lg:table-cell' },
]

export function ContactsPage() {
  const navigate = useNavigate()
  const canEdit = useCan('contacts', 'edit')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [creating, setCreating] = useState(false)
  const contacts = contactsApi.useList({ page, search: search || undefined })
  const create = contactsApi.useCreate()

  return (
    <>
      <PageHeader
        kicker="Ventas"
        title="Contactos"
        actions={
          canEdit && (
            <Button size="lg" onClick={() => setCreating(true)}>
              <Plus /> Nuevo contacto
            </Button>
          )
        }
      />
      <RecordList
        data={contacts.data}
        isLoading={contacts.isPending}
        columns={COLUMNS}
        basePath="/contacts"
        search={search}
        onSearch={setSearch}
        page={page}
        onPage={setPage}
        searchPlaceholder="Buscar por nombre, correo o cuenta"
        emptyText="No hay contactos."
      />
      {creating && (
        <RecordFormDialog
          open
          onOpenChange={setCreating}
          title="Nuevo contacto"
          sections={CONTACT_SECTIONS}
          submitLabel="Crear contacto"
          onSubmit={async (values) => {
            const contact = await create.mutateAsync({ data: values })
            toast.success('Contacto creado')
            navigate(`/contacts/${contact.id}`)
          }}
        />
      )}
    </>
  )
}
