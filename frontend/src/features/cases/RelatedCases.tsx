import { useState } from 'react'
import { Plus } from 'lucide-react'
import { Link } from 'react-router'
import { Section, Tag } from '@/components/PageHeader'
import { Button } from '@/components/ui/button'
import { ListSkeleton } from '@/components/skeletons'
import { CASE_PRIORITY_LABELS, CASE_STATUS_LABELS, statusColor } from '@/lib/labels'
import { useCan } from '@/stores/auth.store'
import { PRIORITY_COLORS, casesApi } from './config'
import { NewCaseDialog } from './NewCaseDialog'

interface Props {
  account?: { id: string; name: string }
  /** En la página de un contacto: solo sus casos. */
  contactId?: string
}

/** Lista relacionada "Casos" de una cuenta o contacto. */
export function RelatedCases(props: Props) {
  const canView = useCan('cases', 'view')
  return canView ? <List {...props} /> : null
}

function List({ account, contactId }: Props) {
  const canEdit = useCan('cases', 'edit')
  const cases = casesApi.useList({ ...(contactId ? { contactId } : { accountId: account?.id }), limit: 100 })
  const [creating, setCreating] = useState(false)

  return (
    <Section
      title="Casos"
      aside={
        canEdit && (
          <Button size="sm" variant="outline" onClick={() => setCreating(true)}>
            <Plus /> Nuevo
          </Button>
        )
      }
    >
      {cases.isLoading && <ListSkeleton />}
      {cases.data?.data.length === 0 && <p className="px-5 pb-5 text-muted-foreground">Sin casos.</p>}
      <ul>
        {cases.data?.data.map((c) => (
          <li key={c.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-[#F0F1F4] px-5 py-3">
            <Link to={`/cases/${c.id}`} className="font-semibold text-brand hover:underline">
              {c.number}
            </Link>
            <span className="min-w-0 flex-1 truncate">{c.subject}</span>
            {c.status !== 'closed' && <Tag color={PRIORITY_COLORS[c.priority]}>{CASE_PRIORITY_LABELS[c.priority]}</Tag>}
            <Tag color={statusColor(c.status)}>{CASE_STATUS_LABELS[c.status]}</Tag>
          </li>
        ))}
      </ul>
      {creating && <NewCaseDialog account={account} contactId={contactId} onClose={() => setCreating(false)} />}
    </Section>
  )
}
