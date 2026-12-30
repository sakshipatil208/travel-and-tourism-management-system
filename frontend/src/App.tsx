import React from 'react'
import { BrowserRouter, HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider, useAuth, roleHomePath } from './context/AuthContext'
import { ThemeProvider } from './context/ThemeContext'
import { CurrencyProvider } from './context/CurrencyContext'
import { I18nProvider } from './context/I18nContext'
import AppShell from './components/layout/AppShell'
import AuthPage from './pages/auth/AuthPage'
import SuperAdminDashboard from './pages/dashboards/SuperAdminDashboard'
import CustomerDashboard from './pages/dashboards/CustomerDashboard'
import AgencyDashboard from './pages/dashboards/AgencyDashboard'
import HotelProviderDashboard from './pages/dashboards/HotelProviderDashboard'
import TourOperatorDashboard from './pages/dashboards/TourOperatorDashboard'
import GovernmentDashboard from './pages/dashboards/GovernmentDashboard'
import DestinationsPage from './pages/destinations/DestinationsPage'
import WorldMapPage from './pages/destinations/WorldMapPage'
import BookingsPage from './pages/bookings/BookingsPage'
import TripPlannerPage from './pages/itineraries/TripPlannerPage'
import WalletPage from './pages/itineraries/WalletPage'
import AiAssistantPage from './pages/ai/AiAssistantPage'
import AnalyticsPage from './pages/analytics/AnalyticsPage'
import IntegrationsPage from './pages/analytics/IntegrationsPage'

function Protected({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth()
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F4F8FB] dark:bg-navy-950">
        <div className="h-10 w-10 rounded-full border-4 border-ocean-600 border-t-transparent animate-spin" />
      </div>
    )
  }
  if (!user) return <Navigate to="/auth" replace />
  return <AppShell>{children}</AppShell>
}

function HomeRedirect() {
  const { user, loading } = useAuth()
  if (loading) return null
  if (!user) return <Navigate to="/auth" replace />
  return <Navigate to={roleHomePath(user.role)} replace />
}

export default function App() {
  const Router = import.meta.env.VITE_STATIC_PAGES === 'true' ? HashRouter : BrowserRouter
  return (
    <ThemeProvider>
      <I18nProvider>
        <AuthProvider>
          <CurrencyProvider>
            <Router>
              <Routes>
                <Route path="/auth" element={<AuthPage />} />
                <Route path="/" element={<HomeRedirect />} />

                {/* 6 Role-Based Dashboards */}
                <Route path="/admin" element={<Protected><SuperAdminDashboard /></Protected>} />
                <Route path="/customer" element={<Protected><CustomerDashboard /></Protected>} />
                <Route path="/agency" element={<Protected><AgencyDashboard /></Protected>} />
                <Route path="/hotel" element={<Protected><HotelProviderDashboard /></Protected>} />
                <Route path="/operator" element={<Protected><TourOperatorDashboard /></Protected>} />
                <Route path="/government" element={<Protected><GovernmentDashboard /></Protected>} />

                {/* Shared Feature Modules */}
                <Route path="/destinations" element={<Protected><DestinationsPage /></Protected>} />
                <Route path="/map" element={<Protected><WorldMapPage /></Protected>} />
                <Route path="/bookings" element={<Protected><BookingsPage /></Protected>} />
                <Route path="/planner" element={<Protected><TripPlannerPage /></Protected>} />
                <Route path="/wallet" element={<Protected><WalletPage /></Protected>} />
                <Route path="/ai" element={<Protected><AiAssistantPage /></Protected>} />
                <Route path="/analytics" element={<Protected><AnalyticsPage /></Protected>} />
                <Route path="/integrations" element={<Protected><IntegrationsPage /></Protected>} />

                <Route path="*" element={<HomeRedirect />} />
              </Routes>
            </Router>
          </CurrencyProvider>
        </AuthProvider>
      </I18nProvider>
    </ThemeProvider>
  )
}
