import { Navigate, createBrowserRouter } from 'react-router'
import { ComingSoon } from '@/components/ComingSoon'
import { ApiKeysPage } from '@/features/api-keys/ApiKeysPage'
import { LoginPage } from '@/features/auth/LoginPage'
import { RegisterPage } from '@/features/auth/RegisterPage'
import { AdminOnly, Guard, GuestOnly, RequireAuth } from '@/features/auth/RequireAuth'
import { DashboardPage } from '@/features/dashboard/DashboardPage'
import { UserDetailPage } from '@/features/users/UserDetailPage'
import { UsersPage } from '@/features/users/UsersPage'
import { AppLayout } from '@/layouts/AppLayout'
import { NAV_ITEMS } from '@/layouts/nav'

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
          { path: 'api-keys', element: <AdminOnly><ApiKeysPage /></AdminOnly> },
          // Módulos de las siguientes fases.
          ...NAV_ITEMS.filter((i) => i.to !== '/').map((i) => ({
            path: i.to.slice(1),
            element: <Guard module={i.module}><ComingSoon title={i.label} /></Guard>,
          })),
          { path: '*', element: <Navigate to="/" replace /> },
        ],
      },
    ],
  },
])
