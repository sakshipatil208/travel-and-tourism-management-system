import React, { useEffect, useState } from 'react'
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
  BarChart, Bar, PieChart, Pie, Cell
} from 'recharts'
import {
  Users, DollarSign, CalendarCheck, Globe2, Download, RefreshCw,
  CheckCircle2, XCircle, ShieldAlert, Settings2, FileSpreadsheet
} from 'lucide-react'
import api from '../../api/client'
import { KpiCard, StatusBadge, SkeletonGrid, AiInsightsPanel } from '../../components/ui/Common'
import { useCurrency } from '../../context/CurrencyContext'
import type { AiRecommendation, User } from '../../types'

const COLORS = ['#0B1F3A', '#0F52BA', '#00B8D9', '#14B8A6', '#6366F1', '#F59E0B']

export default function SuperAdminDashboard() {
  const { format } = useCurrency()
  const [data, setData] = useState<any>(null)
  const [users, setUsers] = useState<User[]>([])
  const [insights, setInsights] = useState<AiRecommendation[]>([])
  const [auditLogs, setAuditLogs] = useState<any[]>([])
  const [settings, setSettings] = useState<any[]>([])
  const [syncMsg, setSyncMsg] = useState('')
  const [loading, setLoading] = useState(true)

  const loadAll = async () => {
    setLoading(true)
    try {
      const [ov, us, ai, al, st] = await Promise.all([
        api.get('/analytics/overview'),
        api.get('/admin/users'),
        api.get('/ai/decisions'),
        api.get('/admin/audit-logs'),
        api.get('/admin/settings'),
      ])
      setData(ov.data)
      setUsers(us.data)
      setInsights(ai.data)
      setAuditLogs(al.data)
      setSettings(st.data)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadAll() }, [])

  const updateUser = async (id: number, status: string) => {
    await api.patch(`/admin/users/${id}/status`, { status })
    loadAll()
  }

  const reviewInsight = async (id: number, status: 'APPROVED' | 'DISMISSED') => {
    await api.patch(`/ai/decisions/${id}/review`, { status, note: `Reviewed by Super Admin` })
    loadAll()
  }

  const generateInsights = async () => {
    await api.post('/ai/decisions/generate')
    setSyncMsg('Generated fresh AI decision insights from live database metrics.')
    loadAll()
  }

  const runJob = async (job: string) => {
    setSyncMsg(`Running ${job} sync...`)
    const { data: res } = await api.post(`/admin/sync/${job}`)
    setSyncMsg(`${res.integration}: ${res.status} — ${res.message}`)
    loadAll()
  }

  const downloadFile = async (type: 'pdf' | 'excel') => {
    const res = await api.get(`/analytics/export/${type}`, { responseType: 'blob' })
    const url = URL.createObjectURL(res.data)
    const a = document.createElement('a')
    a.href = url
    a.download = type === 'pdf' ? 'VoyageIQ-Analytics-Report.pdf' : 'VoyageIQ-Analytics-Report.xlsx'
    a.click()
    URL.revokeObjectURL(url)
  }

  const toggleSetting = async (key: string, currentVal: string) => {
    const next = currentVal === 'true' ? 'false' : 'true'
    await api.put(`/admin/settings/${key}`, { settingValue: next })
    loadAll()
  }

  if (loading && !data) return <SkeletonGrid count={4} />

  const combinedSeries = [
    ...(data?.monthlySeries || []).map((m: any) => ({ ...m, actual: m.revenue, forecast: null })),
    ...(data?.forecastSeries || []).map((f: any) => ({ month: f.month, actual: null, forecast: f.projectedRevenue })),
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-900 dark:text-white tracking-tight">Super Admin Command Center</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Global platform governance, revenue forecasting, partner approvals &amp; AI oversight.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => runJob('offers')} className="vq-btn-secondary text-xs"><RefreshCw className="h-3.5 w-3.5" /> Expire Offers</button>
          <button onClick={() => runJob('currency')} className="vq-btn-secondary text-xs"><RefreshCw className="h-3.5 w-3.5" /> Sync FX</button>
          <button onClick={() => runJob('weather')} className="vq-btn-secondary text-xs"><RefreshCw className="h-3.5 w-3.5" /> Sync Weather</button>
          <button onClick={() => downloadFile('pdf')} className="vq-btn-secondary text-xs"><Download className="h-3.5 w-3.5" /> PDF</button>
          <button onClick={() => downloadFile('excel')} className="vq-btn-primary text-xs"><FileSpreadsheet className="h-3.5 w-3.5" /> Excel</button>
        </div>
      </div>

      {syncMsg && (
        <div className="rounded-xl bg-turquoise-500/10 border border-turquoise-500/30 px-4 py-2.5 text-xs font-medium text-navy-900 dark:text-turquoise-200 flex justify-between items-center">
          <span>{syncMsg}</span>
          <button onClick={() => setSyncMsg('')} className="font-bold">×</button>
        </div>
      )}

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <KpiCard label="Total Platform Revenue" value={format(data?.totalRevenueUsd)} sublabel={`Pending: ${format(data?.pendingPaymentsUsd)}`} icon={DollarSign} trend={`Forecast next mo: ${format(data?.predictedNextMonthRevenueUsd)}`} />
        <KpiCard label="Total Bookings" value={data?.totalBookings ?? 0} sublabel={`Cancelled: ${data?.cancelledBookings ?? 0} (${data?.cancellationRatePct ?? 0}%)`} icon={CalendarCheck} accent="from-ocean-600 to-indigo-600" />
        <KpiCard label="Registered Accounts" value={data?.totalUsers ?? 0} sublabel={`${data?.totalCustomers} customers · ${data?.totalAgencies} agencies · ${data?.pendingApprovals} pending`} icon={Users} accent="from-teal-600 to-turquoise-500" />
        <KpiCard label="Global Coverage" value={`${data?.totalCountries ?? 195} Countries`} sublabel={`${data?.totalDestinations ?? 0} curated destinations · ${data?.activeAdvisories ?? 0} active advisories`} icon={Globe2} accent="from-navy-900 to-ocean-600" />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 vq-card p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="font-bold text-navy-900 dark:text-white">Revenue Trend &amp; 3-Month AI Demand Forecast</h3>
              <p className="text-xs text-slate-500">{data?.forecastMethodology}</p>
            </div>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={combinedSeries}>
                <defs>
                  <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0F52BA" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#0F52BA" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="fcGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#00B8D9" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#00B8D9" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.18} />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Area type="monotone" dataKey="actual" name="Actual Revenue (USD)" stroke="#0F52BA" fill="url(#revGrad)" strokeWidth={2.5} connectNulls />
                <Area type="monotone" dataKey="forecast" name="Projected Revenue (USD)" stroke="#00B8D9" strokeDasharray="5 4" fill="url(#fcGrad)" strokeWidth={2.5} connectNulls />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 vq-card p-5">
          <h3 className="font-bold text-navy-900 dark:text-white mb-1">Revenue by Booking Type</h3>
          <p className="text-xs text-slate-500 mb-3">Live breakdown across active orders</p>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={data?.revenueByType || []} dataKey="revenue" nameKey="type" cx="50%" cy="50%" innerRadius={48} outerRadius={80} paddingAngle={4}>
                  {(data?.revenueByType || []).map((_: any, i: number) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap gap-2 justify-center">
            {(data?.revenueByType || []).map((t: any, i: number) => (
              <span key={t.type} className="inline-flex items-center gap-1.5 text-[11px] font-medium">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: COLORS[i % COLORS.length] }} />
                {t.type}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Country & India State Stats + AI Insights */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 vq-card p-5">
          <h3 className="font-bold text-navy-900 dark:text-white mb-1">Top India States &amp; UTs by Arrivals</h3>
          <p className="text-xs text-slate-500 mb-3">Annual visitor volume across reference dataset</p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={(data?.indiaStateStats || []).slice(0, 8)} layout="vertical" margin={{ left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.15} />
                <XAxis type="number" tick={{ fontSize: 10 }} />
                <YAxis type="category" dataKey="name" width={105} tick={{ fontSize: 10 }} />
                <Tooltip />
                <Bar dataKey="arrivals" fill="#00B8D9" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-7">
          <AiInsightsPanel items={insights} onReview={reviewInsight} onGenerate={generateInsights} title="Global AI Decision Intelligence" />
        </div>
      </div>

      {/* Users & Partner Approvals */}
      <div className="vq-card p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-navy-900 dark:text-white flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-ocean-600" /> User Governance &amp; Partner Approval Queue
          </h3>
          <span className="text-xs text-slate-500">{users.filter((u) => u.status === 'PENDING_APPROVAL').length} awaiting approval</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs uppercase text-slate-500 border-b border-slate-200 dark:border-slate-700">
              <tr>
                <th className="py-2.5 pr-4">User</th>
                <th className="py-2.5 pr-4">Role</th>
                <th className="py-2.5 pr-4">Organization</th>
                <th className="py-2.5 pr-4">Status</th>
                <th className="py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50/70 dark:hover:bg-navy-800/40">
                  <td className="py-3 pr-4">
                    <p className="font-semibold text-navy-900 dark:text-white">{u.fullName}</p>
                    <p className="text-xs text-slate-500">{u.email}</p>
                  </td>
                  <td className="py-3 pr-4 text-xs font-mono">{u.role.replace('ROLE_', '')}</td>
                  <td className="py-3 pr-4 text-xs text-slate-600 dark:text-slate-300">{u.organizationName || '—'}</td>
                  <td className="py-3 pr-4"><StatusBadge status={u.status} /></td>
                  <td className="py-3 text-right space-x-1.5 whitespace-nowrap">
                    {u.status === 'PENDING_APPROVAL' && (
                      <>
                        <button onClick={() => updateUser(u.id, 'ACTIVE')} className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 text-white px-2.5 py-1 text-xs font-semibold hover:bg-emerald-700"><CheckCircle2 className="h-3.5 w-3.5" /> Approve</button>
                        <button onClick={() => updateUser(u.id, 'REJECTED')} className="inline-flex items-center gap-1 rounded-lg bg-rose-600 text-white px-2.5 py-1 text-xs font-semibold hover:bg-rose-700"><XCircle className="h-3.5 w-3.5" /> Reject</button>
                      </>
                    )}
                    {u.status === 'ACTIVE' && u.role !== 'ROLE_SUPER_ADMIN' && (
                      <button onClick={() => updateUser(u.id, 'SUSPENDED')} className="text-xs font-semibold text-rose-600 hover:underline">Suspend</button>
                    )}
                    {u.status === 'SUSPENDED' && (
                      <button onClick={() => updateUser(u.id, 'ACTIVE')} className="text-xs font-semibold text-emerald-600 hover:underline">Reactivate</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Platform Settings + Recent Audit Logs */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 vq-card p-5">
          <h3 className="font-bold text-navy-900 dark:text-white flex items-center gap-2 mb-3">
            <Settings2 className="h-4 w-4 text-ocean-600" /> Global Platform Settings
          </h3>
          <div className="space-y-2.5">
            {settings.map((s) => (
              <div key={s.settingKey} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-700/70 p-3">
                <div className="min-w-0">
                  <p className="text-xs font-mono font-semibold text-navy-900 dark:text-white truncate">{s.settingKey}</p>
                  <p className="text-[11px] text-slate-500">{s.description}</p>
                </div>
                {s.settingValue === 'true' || s.settingValue === 'false' ? (
                  <button
                    onClick={() => toggleSetting(s.settingKey, s.settingValue)}
                    className={`rounded-full px-3 py-1 text-[11px] font-bold ${s.settingValue === 'true' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300' : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300'}`}
                  >
                    {s.settingValue === 'true' ? 'ON' : 'OFF'}
                  </button>
                ) : (
                  <span className="font-mono text-xs font-bold text-ocean-600 dark:text-turquoise-400">{s.settingValue}</span>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-7 vq-card p-5">
          <h3 className="font-bold text-navy-900 dark:text-white mb-3">Security &amp; Operations Audit Trail</h3>
          <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
            {auditLogs.slice(0, 18).map((l) => (
              <div key={l.id} className="py-2.5 flex items-start justify-between gap-3 text-xs">
                <div>
                  <span className="font-mono font-bold text-ocean-700 dark:text-turquoise-400">{l.action}</span>
                  <span className="text-slate-500"> · {l.actorEmail}</span>
                  <p className="text-slate-600 dark:text-slate-300 mt-0.5">{l.details}</p>
                </div>
                <span className="text-[10px] text-slate-400 whitespace-nowrap">{new Date(l.createdAt).toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
