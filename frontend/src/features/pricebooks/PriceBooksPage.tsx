import { useState } from 'react'
import { Plus } from 'lucide-react'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { PageHeader, Tag } from '@/components/PageHeader'
import { RecordFormDialog } from '@/components/records/RecordFormDialog'
import { RecordList, type Column } from '@/components/records/RecordList'
import { Button } from '@/components/ui/button'
import { fmtDate } from '@/lib/format'
import { useCan } from '@/stores/auth.store'
import type { PriceBook } from '@/types/api'
import { PRICE_BOOK_SECTIONS, priceBooksApi } from './config'

const COLUMNS: Column<PriceBook>[] = [
  { label: 'Nombre', render: (p) => p.name },
  { label: 'Productos con precio especial', render: (p) => p.productCount ?? 0 },
  { label: 'Descripción', render: (p) => p.description, className: 'hidden max-w-md truncate md:table-cell' },
  { label: 'Estado', render: (p) => <Tag color={p.isActive ? 'green' : 'gray'}>{p.isActive ? 'Activa' : 'Inactiva'}</Tag> },
  { label: 'Creada', render: (p) => fmtDate(p.createdAt), className: 'hidden lg:table-cell' },
]

export function PriceBooksPage() {
  const navigate = useNavigate()
  const canEdit = useCan('pricebooks', 'edit')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [creating, setCreating] = useState(false)
  const priceBooks = priceBooksApi.useList({ page, search: search || undefined })
  const create = priceBooksApi.useCreate()

  return (
    <>
      <PageHeader
        kicker="Ventas"
        title="Listas de precios"
        actions={
          canEdit && (
            <Button size="lg" onClick={() => setCreating(true)}>
              <Plus /> Nueva lista
            </Button>
          )
        }
      />
      <RecordList
        data={priceBooks.data}
        isLoading={priceBooks.isPending}
        columns={COLUMNS}
        basePath="/pricebooks"
        search={search}
        onSearch={setSearch}
        page={page}
        onPage={setPage}
        searchPlaceholder="Buscar por nombre"
        emptyText="No hay listas de precios: las cotizaciones usan el precio base de cada producto."
      />
      {creating && (
        <RecordFormDialog
          open
          mode="create"
          onOpenChange={setCreating}
          title="Nueva lista de precios"
          sections={PRICE_BOOK_SECTIONS}
          initialValues={{ isActive: true }}
          submitLabel="Crear lista"
          onSubmit={async (values) => {
            const priceBook = await create.mutateAsync({ data: values })
            toast.success('Lista creada: ahora define sus precios')
            navigate(`/pricebooks/${priceBook.id}`)
          }}
        />
      )}
    </>
  )
}
