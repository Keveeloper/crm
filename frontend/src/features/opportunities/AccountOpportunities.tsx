import { useState } from 'react'
import { Plus } from 'lucide-react'
import { Link, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { Section, Tag } from '@/components/PageHeader'
import { RecordFormDialog } from '@/components/records/RecordFormDialog'
import { Button } from '@/components/ui/button'
import { ListSkeleton } from '@/components/skeletons'
import { fmtMoney } from '@/lib/format'
import { OPPORTUNITY_TYPE_LABELS, STAGE_LABELS, statusColor } from '@/lib/labels'
import { useCan } from '@/stores/auth.store'
import { NEW_OPPORTUNITY_SECTIONS, opportunitiesApi } from './config'

/** Lista relacionada "Oportunidades" de una cuenta. */
export function AccountOpportunities({ account }: { account: { id: string; name: string } }) {
  const canView = useCan('opportunities', 'view')
  return canView ? <List account={account} /> : null
}

function List({ account }: { account: { id: string; name: string } }) {
  const navigate = useNavigate()
  const canEdit = useCan('opportunities', 'edit')
  const opportunities = opportunitiesApi.useList({ accountId: account.id, limit: 100 })
  const create = opportunitiesApi.useCreate()
  const [creating, setCreating] = useState(false)

  return (
    <Section
      title="Oportunidades"
      aside={
        canEdit && (
          <Button size="sm" variant="outline" onClick={() => setCreating(true)}>
            <Plus /> Nueva
          </Button>
        )
      }
    >
      {opportunities.isLoading && <ListSkeleton />}
      {opportunities.data?.data.length === 0 && <p className="px-5 pb-5 text-muted-foreground">Sin oportunidades.</p>}
      <ul>
        {opportunities.data?.data.map((o) => (
          <li key={o.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-[#F0F1F4] px-5 py-3">
            <Link to={`/opportunities/${o.id}`} className="font-semibold text-brand hover:underline">
              {o.name}
            </Link>
            <Tag color={statusColor(o.stage)}>{STAGE_LABELS[o.stage]}</Tag>
            <span className="text-[13px] text-muted-foreground">{OPPORTUNITY_TYPE_LABELS[o.type]}</span>
            <span className="ml-auto font-semibold">{fmtMoney(o.amount)}</span>
          </li>
        ))}
      </ul>
      {creating && (
        <RecordFormDialog
          open
          mode="create"
          onOpenChange={setCreating}
          title="Nueva oportunidad"
          sections={NEW_OPPORTUNITY_SECTIONS}
          initialValues={{ accountId: account.id, type: 'new_business' }}
          initialLabels={{ accountId: account.name }}
          submitLabel="Crear oportunidad"
          onSubmit={async (values) => {
            const opportunity = await create.mutateAsync({ data: values })
            toast.success('Oportunidad creada')
            navigate(`/opportunities/${opportunity.id}`)
          }}
        />
      )}
    </Section>
  )
}
