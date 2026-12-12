import { RefreshCw } from 'lucide-react'
import { Tag } from '@/components/PageHeader'

/** La cotización que define los productos y el valor de la oportunidad. */
export function SyncedTag() {
  return (
    <Tag color="green">
      <RefreshCw className="mr-1 inline size-3" />
      Sincronizada
    </Tag>
  )
}
