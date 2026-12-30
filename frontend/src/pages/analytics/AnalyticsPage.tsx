import React, { useEffect, useState } from 'react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, AreaChart, Area } from 'recharts'
import { Download, FileSpreadsheet, FileText, Sparkles } from 'lucide-react'
import api from '../../api/client'
import { KpiCard } from '../../components/ui/Common'
import { useCurrency } from '../../context/CurrencyContext'

export default function AnalyticsPage() {
  const { format } = useCurrency()
  const [data, setData] = useState<any>(null)
  const [reports, setReports] = useState<any[]>([])
  const [bookingType, setBookingType] = useState('')
  const [travelScope, setTravelScope] = useState('')

  const load = async () => {
    const [ov, rep] = await Promise.all([
      api.get('/analytics/overview', { params: { bookingType: bookingType || undefined, travelScope: travelScope || undefined } }),
      api.get('/analytics/reports').catch(() => ({ data: [] })),
    ])
    setData(ov.data)
    setReports(rep.data)
  }

  useEffect(() => { load() }, [bookingType, travelScope])

  const exportFile = async (type: 'pdf' | 'excel') => {
    const res = await api.get(`/analytics/export/${type}`, { responseType: 'blob' })
    const url = URL.createObjectURL(res.data)
    const a = document.createElement('a')
    a.href = url
    a.download = type === 'pdf' ? 'VoyageIQ-Analytics-Report.pdf' : 'VoyageIQ-Analytics-Report.xlsx'
    a.click()
    URL.revokeObjectURL(url)
  }

  const generateReport = async () => {
    await api.post('/analytics/reports/generate', { reportType: 'MONTHLY_EXECUTIVE' })
    load()
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-900 dark:text-white">Advanced Analytics &amp; Automated Reporting</h1>
          <p className="text-sm text-slate-500">Filter by booking type or scope, inspect demand forecasts, and export executive PDF / Excel reports.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={generateReport} className="vq-btn-secondary text-xs"><Sparkles className="h-3.5 w-3.5 text-turquoise-500" /> Snapshot Report</button>
          <button onClick={() => exportFile('pdf')} className="vq-btn-secondary text-xs"><Download className="h-3.5 w-3.5" /> Export PDF</button>
          <button onClick={() => exportFile('excel')} className="vq-btn-primary text-xs"><FileSpreadsheet className="h-3.5 w-3.5" /> Export Excel</button>
        </div>
      </div>

      {/* Filters */}
      <div className="vq-card p-4 flex flex-wrap items-center gap-3">
        <select value={bookingType} onChange={(e) => setBookingType(e.target.value)} className="vq-input w-auto text-xs">
          <option value="">All Booking Types</option>
          {['PACKAGE', 'HOTEL', 'TOUR', 'FLIGHT', 'CAR_RENTAL'].map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        <select value={travelScope} onChange={(e) => setTravelScope(e.target.value)} className="vq-input w-auto text-xs">
          <option value="">Domestic &amp; International</option>
          <option value="DOMESTIC">Domestic Only</option>
          <option value="INTERNATIONAL">International Only</option>
        </select>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <KpiCard label="Filtered Revenue" value={format(data?.totalRevenueUsd)} icon={FileText} />
        <KpiCard label="Filtered Bookings" value={data?.totalBookings ?? 0} sublabel={`Cancellation: ${data?.cancellationRatePct ?? 0}%`} icon={FileSpreadsheet} accent="from-indigo-600 to-ocean-600" />
        <KpiCard label="Avg Hotel Occupancy" value={`${data?.avgHotelOccupancyPct ?? 0}%`} icon={Sparkles} accent="from-teal-600 to-turquoise-500" />
        <KpiCard label="Forecast Next Month" value={format(data?.predictedNextMonthRevenueUsd)} sublabel="Seasonal trend model" icon={Download} accent="from-navy-900 to-ocean-600" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="vq-card p-5">
          <h3 className="font-bold text-navy-900 dark:text-white mb-3">Country-wise Tourism Revenue (USD)</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.countryStats || []}>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.15} />
                <XAxis dataKey="country" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="revenue" fill="#0F52BA" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="vq-card p-5">
          <h3 className="font-bold text-navy-900 dark:text-white mb-3">Monthly Booking Volume</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data?.monthlySeries || []}>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.15} />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Area type="monotone" dataKey="bookings" stroke="#00B8D9" fill="#00B8D9" fillOpacity={0.25} strokeWidth={2.5} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Stored automated reports */}
      <div className="vq-card p-5">
        <h3 className="font-bold text-navy-900 dark:text-white mb-3">Generated Report Archive ({reports.length})</h3>
        <div className="space-y-2.5">
          {reports.map((r) => (
            <div key={r.id} className="rounded-xl border border-slate-200 dark:border-slate-700 p-3.5 text-xs">
              <div className="flex justify-between font-bold text-navy-900 dark:text-white">
                <span>{r.title}</span>
                <span className="text-slate-400 font-normal">{new Date(r.createdAt).toLocaleString()}</span>
              </div>
              <p className="text-slate-600 dark:text-slate-300 mt-1">{r.summary}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
