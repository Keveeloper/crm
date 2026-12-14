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
import { DetailSkeleton } from '@/components/skeletons'
import { AuditInfo, RecordHistory } from '@/features/history/RecordHistory'
import { errorMessage } from '@/lib/api'
import { useCan } from '@/stores/auth.store'
import { PRICE_BOOK_SECTIONS, priceBooksApi } from './config'
import { PricesSection } from './PricesSection'

export function PriceBookDetailPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const priceBook = priceBooksApi.useOne(id)
  const update = priceBooksApi.useUpdate(id)
  const remove = priceBooksApi.useRemove()
  const canEdit = useCan('pricebooks', 'edit')
  const canDelete = useCan('pricebooks', 'delete')
  const [editing, setEditing] = useState(false)
  const [deleting, setDeleting] = useState(false)

  if (priceBook.isPending) return <DetailSkeleton />
  if (priceBook.isError) return <p className="text-destructive">{errorMessage(priceBook.error)}</p>
  const p = priceBook.data

  return (
    <>
      <Link to="/pricebooks" className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-brand hover:underline">
        <ArrowLeft className="size-4" /> Listas de precios
      </Link>
      <PageHeader
        kicker="Lista de precios"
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
        <Tag color={p.isActive ? 'green' : 'gray'}>{p.isActive ? 'Activa' : 'Inactiva'}</Tag>
      </div>
      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <PricesSection key={p.id} priceBook={p} canEdit={canEdit} />
        <div className="flex flex-col gap-5">
          <RecordDetails sections={PRICE_BOOK_SECTIONS} record={p as unknown as Record<string, unknown>} />
          <Section title="Información del sistema">
            <AuditInfo record={p} />
          </Section>
          <RecordHistory entityType="pricebooks" recordId={p.id} />
        </div>
      </div>

      {editing && (
        <RecordFormDialog
          open
          onOpenChange={setEditing}
          title="Editar lista de precios"
          sections={PRICE_BOOK_SECTIONS}
          initialValues={formValuesOf(PRICE_BOOK_SECTIONS, p as unknown as Record<string, unknown>)}
          onSubmit={async (values) => {
            await update.mutateAsync(values)
            toast.success('Cambios guardados')
          }}
        />
      )}
      <ConfirmDialog
        open={deleting}
        onOpenChange={setDeleting}
        title="Eliminar lista de precios"
        description={`Se eliminará "${p.name}". Las cuentas que la usan vuelven a los precios base; lo ya cotizado no cambia. Si solo quieres dejar de usarla, desactívala.`}
        pending={remove.isPending}
        onConfirm={() =>
          remove.mutate(p.id, {
            onSuccess: () => {
              toast.success('Lista eliminada')
              navigate('/pricebooks')
            },
            onError: (e) => toast.error(errorMessage(e)),
          })
        }
      />
    </>
  )
}
