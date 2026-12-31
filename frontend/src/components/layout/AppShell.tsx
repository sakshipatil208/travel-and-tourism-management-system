import React, { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard, Globe2, Map, CalendarCheck, Compass, Wallet, Bot,
  BarChart3, Activity, Bell, Sun, Moon, LogOut, Menu, X, Search,
  Building2, Briefcase, Landmark, Route as RouteIcon, ShieldCheck
} from 'lucide-react'
import { useAuth, roleHomePath } from '../../context/AuthContext'
import { useTheme } from '../../context/ThemeContext'
import { useCurrency } from '../../context/CurrencyContext'
import { useI18n } from '../../context/I18nContext'
import api from '../../api/client'

interface Notif { id: number; title: string; message: string; category: string; read: boolean; actionUrl?: string; createdAt: string }

export default function AppShell({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth()
  const { dark, toggle } = useTheme()
  const { currency, setCurrency, rates, activeRate } = useCurrency()
  const { lang, setLang, t } = useI18n()
  const location = useLocation()
  const navigate = useNavigate()

  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [notifs, setNotifs] = useState<Notif[]>([])
  const [unread, setUnread] = useState(0)
  const [searchQ, setSearchQ] = useState('')

  const roleMeta: Record<string, { label: string; color: string; icon: React.ElementType }> = {
    ROLE_SUPER_ADMIN: { label: 'Super Admin', color: 'from-navy-900 to-ocean-600', icon: ShieldCheck },
    ROLE_CUSTOMER: { label: 'Traveler', color: 'from-ocean-600 to-turquoise-500', icon: Compass },
    ROLE_AGENCY: { label: 'Travel Agency', color: 'from-indigo-700 to-ocean-500', icon: Briefcase },
    ROLE_HOTEL_PROVIDER: { label: 'Hotel Partner', color: 'from-teal-700 to-turquoise-500', icon: Building2 },
    ROLE_TOUR_OPERATOR: { label: 'Tour Operator', color: 'from-sky-700 to-cyan-500', icon: RouteIcon },
    ROLE_GOVERNMENT: { label: 'Gov Tourism', color: 'from-slate-800 to-ocean-700', icon: Landmark },
  }
  const meta = roleMeta[user?.role || 'ROLE_CUSTOMER'] || roleMeta.ROLE_CUSTOMER

  const fetchNotifs = () => {
    if (!user) return
    api.get('/notifications').then((res) => {
      setNotifs(res.data.items || [])
      setUnread(res.data.unreadCount || 0)
    }).catch(() => {})
  }

  useEffect(() => {
    fetchNotifs()
  }, [user, location.pathname])

  const markAllRead = async () => {
    await api.post('/notifications/read-all')
    fetchNotifs()
  }

  const navItems = [
    { to: roleHomePath(user?.role), label: t('dashboard'), icon: LayoutDashboard },
    { to: '/destinations', label: t('destinations'), icon: Globe2 },
    { to: '/map', label: t('worldMap'), icon: Map },
    { to: '/bookings', label: t('bookings'), icon: CalendarCheck },
    { to: '/planner', label: t('itineraries'), icon: Compass },
    { to: '/wallet', label: t('wallet'), icon: Wallet },
    { to: '/ai', label: t('aiAssistant'), icon: Bot },
    ...(user?.role && user.role !== 'ROLE_CUSTOMER'
      ? [{ to: '/analytics', label: t('analytics'), icon: BarChart3 }]
      : []),
    { to: '/integrations', label: t('integrations'), icon: Activity },
  ]

  const onSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (searchQ.trim()) navigate(`/destinations?q=${encodeURIComponent(searchQ.trim())}`)
  }

  return (
    <div className="min-h-screen flex bg-[#F4F8FB] dark:bg-navy-950">
      {/* Mobile backdrop */}
      {sidebarOpen && (
        <div onClick={() => setSidebarOpen(false)} className="fixed inset-0 bg-navy-950/60 z-40 lg:hidden backdrop-blur-sm" />
      )}

      {/* Sidebar */}
      <aside className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-64 shrink-0 bg-navy-900 text-white flex flex-col transition-transform duration-200 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}>
        <div className="flex items-center justify-between px-5 h-16 border-b border-white/10">
          <Link to={roleHomePath(user?.role)} className="flex items-center gap-2.5">
            <img
              src={`${import.meta.env.BASE_URL}hunter-logo.jpg`}
              alt="Hunter Logo"
              className="h-9 w-9 rounded-xl object-cover shadow-lg border border-turquoise-400/30"
            />
            <div>
              <span className="font-extrabold tracking-tight text-lg leading-none block">Hunt<span className="text-turquoise-400">er</span></span>
              <span className="text-[10px] tracking-wide text-turquoise-300/85">Hunt Your Next Horizon.</span>
            </div>
          </Link>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden text-slate-300 hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Role indicator chip */}
        <div className="px-4 py-3">
          <div className={`rounded-xl bg-gradient-to-r ${meta.color} p-3 flex items-center gap-2.5 shadow-inner border border-white/15`}>
            <meta.icon className="h-4 w-4 text-turquoise-200 shrink-0" />
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-wider text-white/75">Active Workspace</p>
              <p className="text-xs font-bold truncate">{meta.label}</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-2 space-y-1">
          {navItems.map((item) => {
            const active = location.pathname === item.to || (item.to !== '/' && location.pathname.startsWith(item.to + '/'))
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  active
                    ? 'bg-gradient-to-r from-ocean-600/90 to-turquoise-600/80 text-white shadow-sm'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <item.icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </Link>
            )
          })}
        </nav>

        <div className="p-3 border-t border-white/10">
          <div className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl bg-white/5 mb-2">
            <div className="h-8 w-8 rounded-full bg-turquoise-500/25 border border-turquoise-400/40 flex items-center justify-center text-xs font-bold text-turquoise-300">
              {(user?.fullName || 'U').charAt(0)}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold truncate">{user?.fullName}</p>
              <p className="text-[11px] text-slate-400 truncate">{user?.email}</p>
            </div>
          </div>
          <button
            onClick={async () => { await logout(); navigate('/auth') }}
            className="w-full flex items-center justify-center gap-2 rounded-xl py-2 text-xs font-semibold text-slate-300 hover:text-white hover:bg-rose-500/20 transition"
          >
            <LogOut className="h-3.5 w-3.5" /> {t('signOut')}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar */}
        <header className="sticky top-0 z-30 h-16 bg-white/85 dark:bg-navy-900/85 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-700/60 px-4 lg:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-1 max-w-lg">
            <button onClick={() => setSidebarOpen(true)} className="lg:hidden p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-navy-800">
              <Menu className="h-5 w-5" />
            </button>
            <form onSubmit={onSearchSubmit} className="relative flex-1 hidden sm:block">
              <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={searchQ}
                onChange={(e) => setSearchQ(e.target.value)}
                placeholder={t('searchPlaceholder')}
                className="w-full pl-9 pr-3 py-2 text-sm rounded-xl bg-slate-100 dark:bg-navy-800 border border-transparent focus:border-turquoise-500 focus:bg-white dark:focus:bg-navy-900 focus:outline-none transition"
              />
            </form>
          </div>

          <div className="flex items-center gap-2">
            {/* Currency selector with honest live/baseline indicator */}
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              title={activeRate?.sourceName || 'Currency source'}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-navy-800 px-2.5 py-1.5 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-turquoise-500/40"
            >
              {rates.map((r) => (
                <option key={r.code} value={r.code}>
                  {r.code} {r.live ? '●' : '○'}
                </option>
              ))}
            </select>

            {/* Language selector */}
            <select
              value={lang}
              onChange={(e) => setLang(e.target.value as 'en' | 'hi' | 'es' | 'fr')}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-navy-800 px-2.5 py-1.5 text-xs font-semibold focus:outline-none"
            >
              <option value="en">EN</option>
              <option value="hi">HI</option>
              <option value="es">ES</option>
              <option value="fr">FR</option>
            </select>

            {/* Dark/Light toggle */}
            <button onClick={toggle} className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-navy-800 transition" aria-label="Toggle theme">
              {dark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-navy-900" />}
            </button>

            {/* Notifications */}
            <div className="relative">
              <button
                onClick={() => setNotifOpen((o) => !o)}
                className="relative p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-navy-800 transition"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {unread > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 h-4 min-w-4 px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
                    {unread > 9 ? '9+' : unread}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 vq-card shadow-elevated z-50 overflow-hidden">
                  <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-slate-700">
                    <span className="font-bold text-sm">Notifications ({unread})</span>
                    {unread > 0 && (
                      <button onClick={markAllRead} className="text-xs font-semibold text-ocean-600 dark:text-turquoise-400 hover:underline">
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                    {notifs.length === 0 ? (
                      <p className="p-4 text-xs text-slate-500 text-center">You are all caught up.</p>
                    ) : notifs.slice(0, 8).map((n) => (
                      <div key={n.id} className={`p-3.5 text-xs ${n.read ? 'opacity-70' : 'bg-turquoise-500/5'}`}>
                        <p className="font-semibold text-navy-900 dark:text-white">{n.title}</p>
                        <p className="mt-0.5 text-slate-600 dark:text-slate-300">{n.message}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6 max-w-[1600px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  )
}
