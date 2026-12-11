import { useState } from 'react'
import { Plus } from 'lucide-react'
import { toast } from 'sonner'
import { PageHeader, Tag } from '@/components/PageHeader'
import { RecordFormDialog } from '@/components/records/RecordFormDialog'
import { FilterChips, RecordList, type Column } from '@/components/records/RecordList'
import { Button } from '@/components/ui/button'
import { fmtMoney, fmtPercent } from '@/lib/format'
import { BILLING_PERIOD_LABELS, PRODUCT_FAMILY_LABELS, optionsOf } from '@/lib/labels'
import { useCan } from '@/stores/auth.store'
import type { Product, ProductFamily } from '@/types/api'
import { NEW_PRODUCT, PRODUCT_SECTIONS, productsApi } from './config'

const COLUMNS: Column<Product>[] = [
  { label: 'Nombre', render: (p) => p.name },
  { label: 'Código', render: (p) => p.code },
  { label: 'Familia', render: (p) => PRODUCT_FAMILY_LABELS[p.family], className: 'hidden md:table-cell' },
  { label: 'Precio sin IVA', render: (p) => fmtMoney(p.price), className: 'text-right' },
  { label: 'IVA', render: (p) => fmtPercent(p.taxRate), className: 'hidden text-right md:table-cell' },
  { label: 'Cobro', render: (p) => BILLING_PERIOD_LABELS[p.billingPeriod], className: 'hidden md:table-cell' },
  { label: 'Estado', render: (p) => <Tag color={p.isActive ? 'green' : 'gray'}>{p.isActive ? 'Activo' : 'Inactivo'}</Tag> },
]

export function ProductsPage() {
  const canEdit = useCan('products', 'edit')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [family, setFamily] = useState<ProductFamily | ''>('')
  const [creating, setCreating] = useState(false)
  const products = productsApi.useList({ page, search: search || undefined, family: family || undefined })
  const create = productsApi.useCreate()

  return (
    <>
      <PageHeader
        kicker="Ventas"
        title="Productos"
        actions={
          canEdit && (
            <Button size="lg" onClick={() => setCreating(true)}>
              <Plus /> Nuevo producto
            </Button>
          )
        }
      />
      <RecordList
        data={products.data}
        isLoading={products.isPending}
        columns={COLUMNS}
        basePath="/products"
        search={search}
        onSearch={setSearch}
        page={page}
        onPage={setPage}
        searchPlaceholder="Buscar por nombre o código"
        emptyText="No hay productos. Crea el primero para poder cotizar."
        filters={
          <FilterChips
            value={family}
            onChange={(v) => {
              setFamily(v)
              setPage(1)
            }}
            options={[{ value: '', label: 'Todos' }, ...optionsOf(PRODUCT_FAMILY_LABELS)]}
          />
        }
      />
      {creating && (
        <RecordFormDialog
          open
          mode="create"
          onOpenChange={setCreating}
          title="Nuevo producto"
          sections={PRODUCT_SECTIONS}
          initialValues={NEW_PRODUCT}
          submitLabel="Crear producto"
          onSubmit={async (values) => {
            await create.mutateAsync({ data: values })
            toast.success('Producto creado')
          }}
        />
      )}
    </>
  )
}
