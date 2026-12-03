import AppLayout from './AppLayout.jsx'
import NotFoundPage from '../pages/NotFoundPage.jsx'
import { useAuth } from '../context/useAuth.js'

export default function NotFoundRoute() {
  const { isAuthenticated } = useAuth()
  return isAuthenticated ? (
    <AppLayout>
      <NotFoundPage />
    </AppLayout>
  ) : (
    <NotFoundPage />
  )
}
