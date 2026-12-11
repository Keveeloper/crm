import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'
import type { Organization } from '@/types/api'

/** Datos de la empresa, con el logo. */
export function useOrganization() {
  return useQuery({
    queryKey: ['organization'],
    queryFn: async () => (await api.get<Organization>('/organization')).data,
  })
}
