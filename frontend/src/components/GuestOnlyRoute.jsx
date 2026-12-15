import { Navigate, Outlet, useLocation } from 'react-router-dom'

import { useAuth } from '../hooks/useAuth'
import { AuthLoadingScreen } from './ProtectedRoute'

export default function GuestOnlyRoute() {
  const { isAuthenticated, isLoading } = useAuth()
  const location = useLocation()

  if (isLoading) {
    return <AuthLoadingScreen />
  }

  if (isAuthenticated) {
    const fromLocation = location.state?.from
    const targetPath = fromLocation?.pathname
      ? `${fromLocation.pathname}${fromLocation.search || ''}${fromLocation.hash || ''}`
      : '/profile'
    return <Navigate to={targetPath} replace />
  }

  return <Outlet />
}
