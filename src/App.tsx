import { useEffect } from 'react'
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import { useApp } from './context/AppContext'
import { AdminLayout, CustomerLayout } from './components/layout/PortalLayout'
import Login from './pages/auth/Login'
import Register from './pages/auth/Register'
import Forgot from './pages/auth/Forgot'
import Onboarding from './pages/auth/Onboarding'
import NotFound from './pages/NotFound'
import Overview from './pages/customer/Overview'
import Assets from './pages/customer/Assets'
import Monitoring from './pages/customer/Monitoring'
import Vulnerabilities from './pages/customer/Vulnerabilities'
import Alerts from './pages/customer/Alerts'
import Reports from './pages/customer/Reports'
import Incidents from './pages/customer/Incidents'
import Notifications from './pages/customer/Notifications'
import Subscription from './pages/customer/Subscription'
import Settings from './pages/customer/Settings'
import AdminOverview from './pages/admin/AdminOverview'
import Organizations from './pages/admin/Organizations'
import AdminAssets from './pages/admin/AdminAssets'
import AdminEvents from './pages/admin/AdminEvents'
import AdminVulnerabilities from './pages/admin/AdminVulnerabilities'
import AdminIncidents from './pages/admin/AdminIncidents'
import AdminReports from './pages/admin/AdminReports'
import AdminSubscriptions from './pages/admin/AdminSubscriptions'

const TITLES: Record<string, string> = {
  '/login': 'Sign in', '/register': 'Create account', '/forgot': 'Forgot password', '/onboarding': 'Organization setup',
  '/app': 'Overview', '/app/assets': 'My Assets', '/app/monitoring': 'Monitoring', '/app/vulnerabilities': 'Vulnerabilities',
  '/app/alerts': 'Threat Alerts', '/app/reports': 'Security Reports', '/app/incidents': 'Incidents',
  '/app/notifications': 'Notifications', '/app/subscription': 'Subscription', '/app/settings': 'Settings',
  '/admin': 'Operations Overview', '/admin/organizations': 'Organizations', '/admin/assets': 'Asset Oversight',
  '/admin/events': 'Security Events', '/admin/vulnerabilities': 'Vulnerability Oversight', '/admin/incidents': 'Incident Response',
  '/admin/reports': 'Reports Management', '/admin/subscriptions': 'Subscriptions',
}

function RootRedirect() {
  const { user } = useApp()
  if (!user) return <Navigate to="/login" replace />
  if (user.role === 'platform_admin') return <Navigate to="/admin" replace />
  return <Navigate to={user.orgId ? '/app' : '/onboarding'} replace />
}

function RequireCustomer() {
  const { user } = useApp()
  if (!user) return <Navigate to="/login" replace />
  if (user.role === 'platform_admin') return <Navigate to="/admin" replace />
  if (!user.orgId) return <Navigate to="/onboarding" replace />
  return <Outlet />
}

function RequireAdmin() {
  const { user } = useApp()
  if (!user) return <Navigate to="/login" replace />
  if (user.role !== 'platform_admin') return <Navigate to="/app" replace />
  return <Outlet />
}

export default function App() {
  const { pathname } = useLocation()

  useEffect(() => {
    window.scrollTo(0, 0)
    const label = TITLES[pathname]
    document.title = label ? `${label} · OnGuard Security Platform` : 'OnGuard Security Platform'
  }, [pathname])

  return (
    <Routes>
      <Route path="/" element={<RootRedirect />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot" element={<Forgot />} />
      <Route path="/onboarding" element={<Onboarding />} />

      <Route element={<RequireCustomer />}>
        <Route path="/app" element={<CustomerLayout />}>
          <Route index element={<Overview />} />
          <Route path="assets" element={<Assets />} />
          <Route path="monitoring" element={<Monitoring />} />
          <Route path="vulnerabilities" element={<Vulnerabilities />} />
          <Route path="alerts" element={<Alerts />} />
          <Route path="reports" element={<Reports />} />
          <Route path="incidents" element={<Incidents />} />
          <Route path="notifications" element={<Notifications />} />
          <Route path="subscription" element={<Subscription />} />
          <Route path="settings" element={<Settings />} />
        </Route>
      </Route>

      <Route element={<RequireAdmin />}>
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<AdminOverview />} />
          <Route path="organizations" element={<Organizations />} />
          <Route path="assets" element={<AdminAssets />} />
          <Route path="events" element={<AdminEvents />} />
          <Route path="vulnerabilities" element={<AdminVulnerabilities />} />
          <Route path="incidents" element={<AdminIncidents />} />
          <Route path="reports" element={<AdminReports />} />
          <Route path="subscriptions" element={<AdminSubscriptions />} />
        </Route>
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}
