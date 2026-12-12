import { useState } from 'react'
import { ArrowLeft, Pencil, Trash2 } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { PageHeader, Section, Tag } from '@/components/PageHeader'
import { RecordDetails } from '@/components/records/RecordDetails'
import { formValuesOf } from '@/components/records/fields'
import { RecordFormDialog } from '@/components/records/RecordFormDialog'
import { Button } from '@/components/ui/button'
import { AuditInfo, RecordHistory } from '@/features/history/RecordHistory'
import { errorMessage } from '@/lib/api'
import { useCan } from '@/stores/auth.store'
import { PRODUCT_SECTIONS, productsApi } from './config'
import { ProposalSection } from './ProposalSection'

export function ProductDetailPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const product = productsApi.useOne(id)
  const update = productsApi.useUpdate(id)
  const remove = productsApi.useRemove()
  const canEdit = useCan('products', 'edit')
  const canDelete = useCan('products', 'delete')
  const [editing, setEditing] = useState(false)
  const [deleting, setDeleting] = useState(false)

  if (product.isPending) return <p className="text-muted-foreground">Cargando…</p>
  if (product.isError) return <p className="text-destructive">{errorMessage(product.error)}</p>
  const p = product.data

  return (
    <>
      <Link to="/products" className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-brand hover:underline">
        <ArrowLeft className="size-4" /> Productos
      </Link>
      <PageHeader
        kicker={p.code ? `Producto · ${p.code}` : 'Producto'}
        title={p.name}
        actions={
          <>
            {canEdit && (
              <Button size="lg" variant="outline" onClick={() => setEditing(true)}>
                <Pencil /> Editar
              </Button>
            )}
            {canDelete && (
              <Button size="lg" variant="ghost" className="text-destructive" onClick={() => setDeleting(true)}>
                <Trash2 /> Eliminar
              </Button>
            )}
          </>
        }
      />
      <div>
        <Tag color={p.isActive ? 'green' : 'gray'}>{p.isActive ? 'Activo' : 'Inactivo'}</Tag>
      </div>
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
        <div className="flex flex-col gap-5">
          <RecordDetails sections={PRODUCT_SECTIONS} record={p as unknown as Record<string, unknown>} />
          <Section title="Información del sistema">
            <AuditInfo record={p} />
          </Section>
        </div>
        <div className="flex flex-col gap-5">
          <ProposalSection product={p} canEdit={canEdit} />
          <RecordHistory entityType="products" recordId={p.id} />
        </div>
      </div>

      {editing && (
        <RecordFormDialog
          open
          onOpenChange={setEditing}
          title="Editar producto"
          sections={PRODUCT_SECTIONS}
          initialValues={formValuesOf(PRODUCT_SECTIONS, p as unknown as Record<string, unknown>)}
          onSubmit={async (values) => {
            await update.mutateAsync(values)
            toast.success('Cambios guardados')
          }}
        />
      )}
      <ConfirmDialog
        open={deleting}
        onOpenChange={setDeleting}
        title="Eliminar producto"
        description={`Se eliminará "${p.name}". Las cotizaciones que ya lo usan no cambian. Si solo quieres dejar de ofrecerlo, desactívalo.`}
        pending={remove.isPending}
        onConfirm={() =>
          remove.mutate(p.id, {
            onSuccess: () => {
              toast.success('Producto eliminado')
              navigate('/products')
            },
            onError: (e) => toast.error(errorMessage(e)),
          })
        }
      />
    </>
  )
}
