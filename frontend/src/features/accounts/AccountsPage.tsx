import { useState } from 'react'
import { Plus } from 'lucide-react'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { PageHeader, Tag } from '@/components/PageHeader'
import { RecordFormDialog } from '@/components/records/RecordFormDialog'
import { FilterChips, RecordList, type Column } from '@/components/records/RecordList'
import { Button } from '@/components/ui/button'
import { ACCOUNT_TYPE_LABELS, INDUSTRY_LABELS, statusColor } from '@/lib/labels'
import { useCan } from '@/stores/auth.store'
import type { Account, AccountType } from '@/types/api'
import { ACCOUNT_SECTIONS, accountsApi } from './config'

const COLUMNS: Column<Account>[] = [
  { label: 'Nombre', render: (a) => a.name },
  { label: 'Documento', render: (a) => a.taxId },
  { label: 'Tipo', render: (a) => <Tag color={statusColor(a.type)}>{ACCOUNT_TYPE_LABELS[a.type]}</Tag> },
  { label: 'Industria', render: (a) => a.industry && INDUSTRY_LABELS[a.industry], className: 'hidden md:table-cell' },
  { label: 'Ciudad', render: (a) => a.city, className: 'hidden md:table-cell' },
  { label: 'Propietario', render: (a) => a.owner?.name, className: 'hidden lg:table-cell' },
]

export function AccountsPage() {
  const navigate = useNavigate()
  const canEdit = useCan('accounts', 'edit')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [type, setType] = useState<AccountType | ''>('')
  const [creating, setCreating] = useState(false)
  const accounts = accountsApi.useList({ page, search: search || undefined, type: type || undefined })
  const create = accountsApi.useCreate()

  return (
    <>
      <PageHeader
        kicker="Ventas"
        title="Cuentas"
        actions={
          canEdit && (
            <Button size="lg" onClick={() => setCreating(true)}>
              <Plus /> Nueva cuenta
            </Button>
          )
        }
      />
      <RecordList
        data={accounts.data}
        isLoading={accounts.isPending}
        columns={COLUMNS}
        basePath="/accounts"
        search={search}
        onSearch={setSearch}
        page={page}
        onPage={setPage}
        searchPlaceholder="Buscar por nombre, documento o ciudad"
        emptyText="No hay cuentas. Se crean al convertir candidatos o con «Nueva cuenta»."
        filters={
          <FilterChips
            value={type}
            onChange={(v) => {
              setType(v)
              setPage(1)
            }}
            options={[
              { value: '', label: 'Todas' },
              { value: 'customer', label: 'Clientes' },
              { value: 'prospect', label: 'Prospectos' },
              { value: 'partner', label: 'Socios' },
            ]}
          />
        }
      />
      {creating && (
        <RecordFormDialog
          open
          onOpenChange={setCreating}
          title="Nueva cuenta"
          sections={ACCOUNT_SECTIONS}
          initialValues={{ taxIdType: 'NIT' }}
          submitLabel="Crear cuenta"
          duplicateLinks={{ accounts: '/accounts' }}
          onSubmit={async (values, { allowDuplicates }) => {
            const account = await create.mutateAsync({ data: values, allowDuplicates })
            toast.success('Cuenta creada')
            navigate(`/accounts/${account.id}`)
          }}
        />
      )}
    </>
  )
}
