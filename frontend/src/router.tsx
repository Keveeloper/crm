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
import { LeadDetailPage } from '@/features/leads/LeadDetailPage'
import { LeadsPage } from '@/features/leads/LeadsPage'
import { UserDetailPage } from '@/features/users/UserDetailPage'
import { UsersPage } from '@/features/users/UsersPage'
import { AppLayout } from '@/layouts/AppLayout'
import { NAV_ITEMS } from '@/layouts/nav'

/** Módulos ya construidos; el resto muestra "Próximamente". */
const BUILT = ['/', '/leads', '/accounts', '/contacts']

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
          { path: 'api-keys', element: <AdminOnly><ApiKeysPage /></AdminOnly> },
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
