import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Landmark, TrendingUp, AlertTriangle, Globe2, Plus, CheckCircle2, MapPin } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, ScatterChart, Scatter, ZAxis } from 'recharts'
import api from '../../api/client'
import { fetchRegionsWithPhotos } from '../../services/discoveryService'
import { KpiCard, StatusBadge, AiInsightsPanel } from '../../components/ui/Common'
import type { AiRecommendation } from '../../types'

export default function GovernmentDashboard() {
  const [overview, setOverview] = useState<any>(null)
  const [indiaRegions, setIndiaRegions] = useState<any[]>([])
  const [advisories, setAdvisories] = useState<any[]>([])
  const [insights, setInsights] = useState<AiRecommendation[]>([])
  const [countries, setCountries] = useState<any[]>([])
  const [showNew, setShowNew] = useState(false)
  const [form, setForm] = useState({ countryIso2: 'IN', title: '', severity: 'MODERATE', category: 'WEATHER', summary: '', guidance: '' })

  const load = async () => {
    const [ov, reg, adv, ai, ctry] = await Promise.all([
      api.get('/analytics/overview'),
      api.get('/geo/countries/IN/regions'),
      api.get('/advisories'),
      api.get('/ai/decisions'),
      api.get('/geo/countries'),
    ])
    setOverview(ov.data)
    setIndiaRegions(reg.data)
    setAdvisories(adv.data)
    setInsights(ai.data)
    setCountries(ctry.data)
    fetchRegionsWithPhotos('IN').then((res) => {
      if (res.regions?.length) setIndiaRegions(res.regions)
    }).catch(() => {})
  }

  useEffect(() => { load() }, [])

  const createAdvisory = async (e: React.FormEvent) => {
    e.preventDefault()
    await api.post('/advisories', form)
    setShowNew(false)
    setForm({ countryIso2: 'IN', title: '', severity: 'MODERATE', category: 'WEATHER', summary: '', guidance: '' })
    load()
  }

  const resolveAdvisory = async (id: number) => {
    await api.patch(`/advisories/${id}/resolve`)
    load()
  }

  const totalArrivals = indiaRegions.reduce((s, r) => s + Number(r.touristArrivalsAnnual || 0), 0)
  const totalStateRevB = indiaRegions.reduce((s, r) => s + Number(r.tourismRevenueUsd || 0), 0) / 1_000_000_000
  const emerging = [...indiaRegions].sort((a, b) => Number(b.growthRatePct) - Number(a.growthRatePct)).slice(0, 8)

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-900 dark:text-white">Government Tourism Intelligence Authority</h1>
          <p className="text-sm text-slate-500">All 36 India states &amp; UTs, regional infrastructure monitoring, public advisories &amp; AI policy guidance.</p>
        </div>
        <button onClick={() => setShowNew((v) => !v)} className="vq-btn-primary text-xs">
          <Plus className="h-4 w-4" /> Publish Advisory
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <KpiCard label="India States & UTs Tracked" value={indiaRegions.length} sublabel="28 States + 8 Union Territories" icon={Landmark} accent="from-navy-900 to-ocean-700" />
        <KpiCard label="Annual Arrivals (India)" value={`${(totalArrivals / 1_000_000).toFixed(1)}M`} sublabel="Reference dataset aggregate" icon={TrendingUp} accent="from-ocean-600 to-turquoise-500" />
        <KpiCard label="Regional Tourism Revenue" value={`$${totalStateRevB.toFixed(1)}B`} sublabel="Combined state baseline" icon={Globe2} accent="from-teal-600 to-emerald-500" />
        <KpiCard label="Active Travel Advisories" value={advisories.filter((a) => a.status === 'ACTIVE').length} sublabel={`${advisories.length} total logged`} icon={AlertTriangle} accent="from-amber-500 to-rose-500" />
      </div>

      {showNew && (
        <form onSubmit={createAdvisory} className="vq-card p-5 grid grid-cols-1 md:grid-cols-3 gap-3 border-2 border-amber-500/40">
          <select className="vq-input" value={form.countryIso2} onChange={(e) => setForm({ ...form, countryIso2: e.target.value })}>
            {countries.map((c) => <option key={c.iso2} value={c.iso2}>{c.name} ({c.iso2})</option>)}
          </select>
          <input required placeholder="Advisory Title" className="vq-input md:col-span-2" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <select className="vq-input" value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value })}>
            {['LOW', 'MODERATE', 'HIGH', 'CRITICAL'].map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <select className="vq-input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
            {['WEATHER', 'HEALTH', 'SECURITY', 'INFRASTRUCTURE', 'EVENT', 'REGULATION'].map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <input required placeholder="Guidance for travelers" className="vq-input" value={form.guidance} onChange={(e) => setForm({ ...form, guidance: e.target.value })} />
          <textarea required placeholder="Advisory summary" className="vq-input md:col-span-3" rows={2} value={form.summary} onChange={(e) => setForm({ ...form, summary: e.target.value })} />
          <div className="md:col-span-3 flex justify-end gap-2">
            <button type="button" onClick={() => setShowNew(false)} className="vq-btn-secondary text-xs">Cancel</button>
            <button type="submit" className="vq-btn-primary text-xs">Publish Official Advisory</button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 vq-card p-5">
          <h3 className="font-bold text-navy-900 dark:text-white mb-1">Fastest Emerging Regions (YoY Growth %)</h3>
          <p className="text-xs text-slate-500 mb-3">Identifying priority regions for sustainable development</p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={emerging}>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.15} />
                <XAxis dataKey="code" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="growthRatePct" name="YoY Growth %" fill="#00B8D9" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-6 vq-card p-5">
          <h3 className="font-bold text-navy-900 dark:text-white mb-1">Infrastructure Readiness vs Growth Rate</h3>
          <p className="text-xs text-slate-500 mb-3">Bubble size indicates annual tourist arrivals</p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.15} />
                <XAxis type="number" dataKey="infrastructureScore" name="Infra Score" domain={[50, 100]} tick={{ fontSize: 11 }} />
                <YAxis type="number" dataKey="growthRatePct" name="Growth %" tick={{ fontSize: 11 }} />
                <ZAxis type="number" dataKey="touristArrivalsAnnual" range={[40, 380]} />
                <Tooltip cursor={{ strokeDasharray: '3 3' }} />
                <Scatter data={indiaRegions} fill="#0F52BA" />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <AiInsightsPanel
        items={insights}
        onReview={async (id, status) => { await api.patch(`/ai/decisions/${id}/review`, { status }); load() }}
        onGenerate={async () => { await api.post('/ai/decisions/generate'); load() }}
        title="AI Policy & Sustainable Infrastructure Recommendations"
      />

      {/* Public Safety & Advisories */}
      <div className="vq-card p-5">
        <h3 className="font-bold text-navy-900 dark:text-white mb-4">Public Safety &amp; Travel Advisories</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {advisories.map((a) => (
            <div key={a.id} className="rounded-xl border border-slate-200 dark:border-slate-700 p-4 flex flex-col justify-between gap-2">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-1.5">
                  <StatusBadge status={a.severity} />
                  <span className="vq-badge bg-slate-100 dark:bg-navy-800 text-slate-700 dark:text-slate-300">{a.category}</span>
                  <StatusBadge status={a.status} />
                </div>
                <h4 className="font-bold text-sm text-navy-900 dark:text-white">{a.title}</h4>
                <p className="text-xs text-slate-500">{a.countryName}{a.regionName ? ` — ${a.regionName}` : ''} · Effective {a.effectiveFrom}</p>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1.5">{a.summary}</p>
                {a.guidance && <p className="text-[11px] text-ocean-700 dark:text-turquoise-300 mt-1"><strong>Guidance:</strong> {a.guidance}</p>}
              </div>
              {a.status === 'ACTIVE' && (
                <button onClick={() => resolveAdvisory(a.id)} className="self-end inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 hover:underline">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Mark Resolved
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* State & UT Visual Gallery with Photos */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-bold text-navy-900 dark:text-white text-base">Top Emerging States &amp; UTs Showcase</h3>
            <p className="text-xs text-slate-500">Live photography across India&apos;s fastest-growing tourism regions</p>
          </div>
          <Link to="/destinations" className="text-xs font-bold text-ocean-600 dark:text-turquoise-400 hover:underline">
            Explore all 36 states &amp; districts →
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {emerging.slice(0, 8).map((r) => (
            <Link key={r.name} to="/destinations" className="vq-card overflow-hidden group hover:shadow-elevated transition flex flex-col">
              <div className="relative h-36 overflow-hidden bg-gradient-to-br from-navy-900 via-ocean-700 to-turquoise-600">
                {r.imageUrl ? (
                  <img src={r.imageUrl} alt={r.name} loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition duration-500" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-white/80"><MapPin className="h-7 w-7" /></div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-navy-950/85 via-transparent" />
                <span className="absolute top-2 right-2 vq-badge bg-emerald-500/90 text-white text-[10px]">+{r.growthRatePct}%</span>
                <div className="absolute bottom-2.5 left-3 right-3 text-white">
                  <p className="font-extrabold text-sm leading-tight truncate">{r.name}</p>
                  <p className="text-[10px] text-sky-100/90">Capital: {r.capitalCity}</p>
                </div>
              </div>
              <div className="p-3 flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-300">
                <span><strong>{((r.touristArrivalsAnnual || 0) / 1_000_000).toFixed(2)}M</strong> arrivals</span>
                <span>Infra <strong>{r.infrastructureScore}/100</strong></span>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* Complete 36 India States & UTs reference table */}
      <div className="vq-card p-5">
        <h3 className="font-bold text-navy-900 dark:text-white mb-3">Complete India State &amp; Union Territory Dataset ({indiaRegions.length})</h3>
        <div className="overflow-x-auto max-h-96 overflow-y-auto">
          <table className="w-full text-xs">
            <thead className="sticky top-0 bg-white dark:bg-navy-900 text-left uppercase text-slate-500 border-b border-slate-200 dark:border-slate-700">
              <tr><th className="py-2 pr-3">Code</th><th className="py-2 pr-3">State / UT</th><th className="py-2 pr-3">Type</th><th className="py-2 pr-3">Capital</th><th className="py-2 pr-3">Arrivals/yr</th><th className="py-2 pr-3">Infra</th><th className="py-2 text-right">YoY Growth</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {indiaRegions.map((r) => (
                <tr key={r.id}>
                  <td className="py-2 pr-3 font-mono font-bold text-ocean-600 dark:text-turquoise-400">{r.code}</td>
                  <td className="py-2 pr-3 font-semibold text-navy-900 dark:text-white">{r.name}</td>
                  <td className="py-2 pr-3">{r.regionType}</td>
                  <td className="py-2 pr-3 text-slate-500">{r.capitalCity}</td>
                  <td className="py-2 pr-3">{Number(r.touristArrivalsAnnual).toLocaleString()}</td>
                  <td className="py-2 pr-3">{r.infrastructureScore}/100</td>
                  <td className="py-2 text-right font-bold text-emerald-600">+{r.growthRatePct}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
