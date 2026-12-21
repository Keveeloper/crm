import { Navigate, createBrowserRouter } from 'react-router'
import { AccountDetailPage } from '@/features/accounts/AccountDetailPage'
import { AccountsPage } from '@/features/accounts/AccountsPage'
import { ApiKeysPage } from '@/features/api-keys/ApiKeysPage'
import { LoginPage } from '@/features/auth/LoginPage'
import { RegisterPage } from '@/features/auth/RegisterPage'
import { SetPasswordPage } from '@/features/auth/SetPasswordPage'
import { AdminOnly, Guard, GuestOnly, RequireAuth } from '@/features/auth/RequireAuth'
import { EventDetailPage } from '@/features/calendar/EventDetailPage'
import { LazyCalendarPage } from '@/features/calendar/LazyCalendarPage'
import { CaseDetailPage } from '@/features/cases/CaseDetailPage'
import { CasesPage } from '@/features/cases/CasesPage'
import { ContactDetailPage } from '@/features/contacts/ContactDetailPage'
import { ContactsPage } from '@/features/contacts/ContactsPage'
import { DashboardPage } from '@/features/dashboard/DashboardPage'
import { HistoryPage } from '@/features/history/HistoryPage'
import { LeadDetailPage } from '@/features/leads/LeadDetailPage'
import { LeadsPage } from '@/features/leads/LeadsPage'
import { LogDetailPage } from '@/features/logs/LogDetailPage'
import { LogsPage } from '@/features/logs/LogsPage'
import { CALLS, NOTES } from '@/features/logs/config'
import { OpportunitiesPage } from '@/features/opportunities/OpportunitiesPage'
import { OpportunityDetailPage } from '@/features/opportunities/OpportunityDetailPage'
import { CompanyPage } from '@/features/organization/CompanyPage'
import { PriceBookDetailPage } from '@/features/pricebooks/PriceBookDetailPage'
import { PriceBooksPage } from '@/features/pricebooks/PriceBooksPage'
import { ProductDetailPage } from '@/features/products/ProductDetailPage'
import { ProductsPage } from '@/features/products/ProductsPage'
import { ConnectionsPage } from '@/features/connections/ConnectionsPage'
import { ConnectPage } from '@/features/connections/ConnectPage'
import { QuoteTemplatePage } from '@/features/quote-templates/QuoteTemplatePage'
import { QuoteTemplatesPage } from '@/features/quote-templates/QuoteTemplatesPage'
import { QuoteDetailPage } from '@/features/quotes/QuoteDetailPage'
import { QuotesPage } from '@/features/quotes/QuotesPage'
import { SecurityPage } from '@/features/security/SecurityPage'
import { TaskDetailPage } from '@/features/tasks/TaskDetailPage'
import { TasksPage } from '@/features/tasks/TasksPage'
import { UserDetailPage } from '@/features/users/UserDetailPage'
import { UsersPage } from '@/features/users/UsersPage'
import { AppLayout } from '@/layouts/AppLayout'
import type { AppModuleKey } from '@/types/api'

/** Registros con historial completo en /<módulo>/:id/history. */
const WITH_HISTORY: AppModuleKey[] = [
  'tasks',
  'calendar',
  'calls',
  'notes',
  'leads',
  'accounts',
  'contacts',
  'opportunities',
  'quotes',
  'products',
  'pricebooks',
  'cases',
  'users',
]

export const router = createBrowserRouter([
  // Desde el correo: sirve con o sin sesión abierta.
  { path: '/set-password', element: <SetPasswordPage /> },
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
      { path: '/connect', element: <ConnectPage /> },
      {
        element: <AppLayout />,
        children: [
          { index: true, element: <DashboardPage /> },
          { path: 'users', element: <Guard module="users"><UsersPage /></Guard> },
          { path: 'users/:id', element: <Guard module="users"><UserDetailPage /></Guard> },
          { path: 'tasks', element: <Guard module="tasks"><TasksPage /></Guard> },
          { path: 'tasks/:id', element: <Guard module="tasks"><TaskDetailPage /></Guard> },
          { path: 'calendar', element: <Guard module="calendar"><LazyCalendarPage /></Guard> },
          { path: 'calendar/:id', element: <Guard module="calendar"><EventDetailPage /></Guard> },
          { path: 'calls', element: <Guard module="calls"><LogsPage key="calls" config={CALLS} /></Guard> },
          { path: 'calls/:id', element: <Guard module="calls"><LogDetailPage key="calls" config={CALLS} /></Guard> },
          { path: 'notes', element: <Guard module="notes"><LogsPage key="notes" config={NOTES} /></Guard> },
          { path: 'notes/:id', element: <Guard module="notes"><LogDetailPage key="notes" config={NOTES} /></Guard> },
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
          { path: 'pricebooks', element: <Guard module="pricebooks"><PriceBooksPage /></Guard> },
          { path: 'pricebooks/:id', element: <Guard module="pricebooks"><PriceBookDetailPage /></Guard> },
          { path: 'cases', element: <Guard module="cases"><CasesPage /></Guard> },
          { path: 'cases/:id', element: <Guard module="cases"><CaseDetailPage /></Guard> },
          { path: 'company', element: <AdminOnly><CompanyPage /></AdminOnly> },
          { path: 'quote-templates', element: <AdminOnly><QuoteTemplatesPage /></AdminOnly> },
          { path: 'quote-templates/new', element: <AdminOnly><QuoteTemplatePage /></AdminOnly> },
          { path: 'quote-templates/:id', element: <AdminOnly><QuoteTemplatePage /></AdminOnly> },
          { path: 'connections', element: <ConnectionsPage /> },
          { path: 'security', element: <SecurityPage /> },
          { path: 'api-keys', element: <AdminOnly><ApiKeysPage /></AdminOnly> },
          ...WITH_HISTORY.map((module) => ({
            path: `${module}/:id/history`,
            element: <Guard module={module}><HistoryPage key={module} entityType={module} /></Guard>,
          })),
          { path: '*', element: <Navigate to="/" replace /> },
        ],
      },
    ],
  },
])
