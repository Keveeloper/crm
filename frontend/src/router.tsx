import { Navigate, createBrowserRouter } from 'react-router'
import { ComingSoon } from '@/components/ComingSoon'
import { AccountDetailPage } from '@/features/accounts/AccountDetailPage'
import { AccountsPage } from '@/features/accounts/AccountsPage'
import { ApiKeysPage } from '@/features/api-keys/ApiKeysPage'
import { LoginPage } from '@/features/auth/LoginPage'
import { RegisterPage } from '@/features/auth/RegisterPage'
import { AdminOnly, Guard, GuestOnly, RequireAuth } from '@/features/auth/RequireAuth'
import { ContactDetailPage } from '@/features/contacts/ContactDetailPage'
import { ContactsPage } from '@/features/contacts/ContactsPage'
import { DashboardPage } from '@/features/dashboard/DashboardPage'
import { HistoryPage } from '@/features/history/HistoryPage'
import { LeadDetailPage } from '@/features/leads/LeadDetailPage'
import { LeadsPage } from '@/features/leads/LeadsPage'
import { OpportunitiesPage } from '@/features/opportunities/OpportunitiesPage'
import { OpportunityDetailPage } from '@/features/opportunities/OpportunityDetailPage'
import { CompanyPage } from '@/features/organization/CompanyPage'
import { ProductDetailPage } from '@/features/products/ProductDetailPage'
import { ProductsPage } from '@/features/products/ProductsPage'
import { QuoteDetailPage } from '@/features/quotes/QuoteDetailPage'
import { QuotesPage } from '@/features/quotes/QuotesPage'
import { UserDetailPage } from '@/features/users/UserDetailPage'
import { UsersPage } from '@/features/users/UsersPage'
import { AppLayout } from '@/layouts/AppLayout'
import { NAV_ITEMS } from '@/layouts/nav'
import type { AppModuleKey } from '@/types/api'

/** Módulos ya construidos; el resto muestra "Próximamente". */
const BUILT = ['/', '/leads', '/accounts', '/contacts', '/opportunities', '/quotes', '/products']

/** Registros con historial completo en /<módulo>/:id/history. */
const WITH_HISTORY: AppModuleKey[] = ['leads', 'accounts', 'contacts', 'opportunities', 'quotes', 'products', 'users']

export const router = createBrowserRouter([
  {
    element: <GuestOnly />,
    children: [
      { path: '/login', element: <LoginPage /> },
      { path: '/register', element: <RegisterPage /> },
    ],
  },
  {
    element: <RequireAuth />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { index: true, element: <DashboardPage /> },
          { path: 'users', element: <Guard module="users"><UsersPage /></Guard> },
          { path: 'users/:id', element: <Guard module="users"><UserDetailPage /></Guard> },
          { path: 'leads', element: <Guard module="leads"><LeadsPage /></Guard> },
          { path: 'leads/:id', element: <Guard module="leads"><LeadDetailPage /></Guard> },
          { path: 'accounts', element: <Guard module="accounts"><AccountsPage /></Guard> },
          { path: 'accounts/:id', element: <Guard module="accounts"><AccountDetailPage /></Guard> },
          { path: 'contacts', element: <Guard module="contacts"><ContactsPage /></Guard> },
          { path: 'contacts/:id', element: <Guard module="contacts"><ContactDetailPage /></Guard> },
          { path: 'opportunities', element: <Guard module="opportunities"><OpportunitiesPage /></Guard> },
          { path: 'opportunities/:id', element: <Guard module="opportunities"><OpportunityDetailPage /></Guard> },
          { path: 'quotes', element: <Guard module="quotes"><QuotesPage /></Guard> },
          { path: 'quotes/:id', element: <Guard module="quotes"><QuoteDetailPage /></Guard> },
          { path: 'products', element: <Guard module="products"><ProductsPage /></Guard> },
          { path: 'products/:id', element: <Guard module="products"><ProductDetailPage /></Guard> },
          { path: 'company', element: <AdminOnly><CompanyPage /></AdminOnly> },
          { path: 'api-keys', element: <AdminOnly><ApiKeysPage /></AdminOnly> },
          ...WITH_HISTORY.map((module) => ({
            path: `${module}/:id/history`,
            element: <Guard module={module}><HistoryPage key={module} entityType={module} /></Guard>,
          })),
          // Módulos de las siguientes fases.
          ...NAV_ITEMS.filter((i) => !BUILT.includes(i.to)).map((i) => ({
            path: i.to.slice(1),
            element: <Guard module={i.module}><ComingSoon title={i.label} /></Guard>,
          })),
          { path: '*', element: <Navigate to="/" replace /> },
        ],
      },
    ],
  },
])
