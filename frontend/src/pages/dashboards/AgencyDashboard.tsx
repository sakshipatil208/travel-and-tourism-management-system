import React, { useEffect, useState } from 'react'
import { Briefcase, DollarSign, Tag, Plus, Trash2, Star, TrendingUp } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'
import api from '../../api/client'
import { KpiCard, StatusBadge, AiInsightsPanel } from '../../components/ui/Common'
import { useCurrency } from '../../context/CurrencyContext'
import type { AiRecommendation, Booking, Destination, TravelPackage } from '../../types'

export default function AgencyDashboard() {
  const { format } = useCurrency()
  const [packages, setPackages] = useState<TravelPackage[]>([])
  const [offers, setOffers] = useState<any[]>([])
  const [bookings, setBookings] = useState<Booking[]>([])
  const [destinations, setDestinations] = useState<Destination[]>([])
  const [insights, setInsights] = useState<AiRecommendation[]>([])
  const [showNewPkg, setShowNewPkg] = useState(false)
  const [pkgForm, setPkgForm] = useState({
    title: '', destinationId: '', packageScope: 'DOMESTIC', durationDays: 5, priceUsd: 790,
    discountPct: 5, maxTravelers: 16, commissionPct: 12, hotelPartner: '', transportPartner: '',
  })
  const [offerForm, setOfferForm] = useState({ code: '', title: '', discountPct: 12, minAmountUsd: 350, endDate: '2027-06-30' })

  const load = async () => {
    const [p, o, b, d, ai] = await Promise.all([
      api.get('/packages'), api.get('/offers'), api.get('/bookings'),
      api.get('/destinations'), api.get('/ai/decisions'),
    ])
    setPackages(p.data)
    setOffers(o.data)
    setBookings(b.data)
    setDestinations(d.data)
    setInsights(ai.data)
    if (!pkgForm.destinationId && d.data.length) {
      setPkgForm((f) => ({ ...f, destinationId: String(d.data[0].id) }))
    }
  }

  useEffect(() => { load() }, [])

  const createPkg = async (e: React.FormEvent) => {
    e.preventDefault()
    await api.post('/packages', pkgForm)
    setShowNewPkg(false)
    setPkgForm({ ...pkgForm, title: '' })
    load()
  }

  const createOffer = async (e: React.FormEvent) => {
    e.preventDefault()
    await api.post('/offers', offerForm)
    setOfferForm({ ...offerForm, code: '', title: '' })
    load()
  }

  const totalRev = bookings.reduce((s, b) => s + (b.status !== 'CANCELLED' ? Number(b.totalAmountUsd) : 0), 0)
  const estCommission = totalRev * 0.115

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-900 dark:text-white">Travel Agency Partner Console</h1>
          <p className="text-sm text-slate-500">Manage domestic &amp; international packages, commissions, partnerships &amp; seasonal promos.</p>
        </div>
        <button onClick={() => setShowNewPkg((v) => !v)} className="vq-btn-primary text-xs">
          <Plus className="h-4 w-4" /> New Tour Package
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <KpiCard label="Package Revenue" value={format(totalRev)} sublabel={`${bookings.length} reservations`} icon={DollarSign} />
        <KpiCard label="Estimated Commission" value={format(estCommission)} sublabel="Avg 11.5% partner rate" icon={TrendingUp} accent="from-indigo-600 to-ocean-600" />
        <KpiCard label="Active Packages" value={packages.length} sublabel="Domestic & International" icon={Briefcase} accent="from-teal-600 to-turquoise-500" />
        <KpiCard label="Avg Package Rating" value={(packages.reduce((s, p) => s + Number(p.rating), 0) / Math.max(1, packages.length)).toFixed(2)} sublabel="Verified customer feedback" icon={Star} accent="from-amber-500 to-orange-500" />
      </div>

      {showNewPkg && (
        <form onSubmit={createPkg} className="vq-card p-5 grid grid-cols-1 md:grid-cols-3 gap-3 border-2 border-ocean-500/30">
          <input required placeholder="Package Title" className="vq-input" value={pkgForm.title} onChange={(e) => setPkgForm({ ...pkgForm, title: e.target.value })} />
          <select className="vq-input" value={pkgForm.destinationId} onChange={(e) => setPkgForm({ ...pkgForm, destinationId: e.target.value })}>
            {destinations.map((d) => <option key={d.id} value={d.id}>{d.name} ({d.countryName})</option>)}
          </select>
          <select className="vq-input" value={pkgForm.packageScope} onChange={(e) => setPkgForm({ ...pkgForm, packageScope: e.target.value })}>
            <option value="DOMESTIC">Domestic</option>
            <option value="INTERNATIONAL">International</option>
          </select>
          <input type="number" className="vq-input" placeholder="Days" value={pkgForm.durationDays} onChange={(e) => setPkgForm({ ...pkgForm, durationDays: Number(e.target.value) })} />
          <input type="number" className="vq-input" placeholder="Price USD" value={pkgForm.priceUsd} onChange={(e) => setPkgForm({ ...pkgForm, priceUsd: Number(e.target.value) })} />
          <input placeholder="Hotel Partner" className="vq-input" value={pkgForm.hotelPartner} onChange={(e) => setPkgForm({ ...pkgForm, hotelPartner: e.target.value })} />
          <div className="md:col-span-3 flex justify-end gap-2">
            <button type="button" onClick={() => setShowNewPkg(false)} className="vq-btn-secondary text-xs">Cancel</button>
            <button type="submit" className="vq-btn-primary text-xs">Publish Package</button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 vq-card p-5">
          <h3 className="font-bold text-navy-900 dark:text-white mb-3">Package Booking Performance</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={packages.slice(0, 7)}>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.15} />
                <XAxis dataKey="destinationName" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="bookingCount" name="Bookings" fill="#0F52BA" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="lg:col-span-5">
          <AiInsightsPanel
            items={insights}
            onReview={async (id, status) => { await api.patch(`/ai/decisions/${id}/review`, { status }); load() }}
            onGenerate={async () => { await api.post('/ai/decisions/generate'); load() }}
            title="AI Package Recommendations"
          />
        </div>
      </div>

      {/* Packages Table */}
      <div className="vq-card p-5">
        <h3 className="font-bold text-navy-900 dark:text-white mb-3">Managed Travel Packages</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs uppercase text-slate-500 border-b border-slate-200 dark:border-slate-700">
              <tr>
                <th className="py-2 pr-4">Package</th>
                <th className="py-2 pr-4">Scope</th>
                <th className="py-2 pr-4">Price</th>
                <th className="py-2 pr-4">Slots</th>
                <th className="py-2 pr-4">Bookings</th>
                <th className="py-2 pr-4">Partners</th>
                <th className="py-2 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {packages.map((p) => (
                <tr key={p.id}>
                  <td className="py-3 pr-4">
                    <p className="font-semibold text-navy-900 dark:text-white">{p.title}</p>
                    <p className="text-xs text-slate-500">{p.destinationName} · {p.durationDays} days · ★ {p.rating}</p>
                  </td>
                  <td className="py-3 pr-4"><StatusBadge status={p.packageScope} /></td>
                  <td className="py-3 pr-4 font-bold">{format(p.priceUsd)}</td>
                  <td className="py-3 pr-4 text-xs">{p.availableSlots}/{p.maxTravelers}</td>
                  <td className="py-3 pr-4 text-xs font-semibold">{p.bookingCount}</td>
                  <td className="py-3 pr-4 text-xs text-slate-500">{p.hotelPartner}</td>
                  <td className="py-3 text-right">
                    <button onClick={async () => { await api.delete(`/packages/${p.id}`); load() }} className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Seasonal Offers */}
      <div className="vq-card p-5">
        <h3 className="font-bold text-navy-900 dark:text-white flex items-center gap-2 mb-3">
          <Tag className="h-4 w-4 text-turquoise-500" /> Seasonal Offers &amp; Promo Codes
        </h3>
        <form onSubmit={createOffer} className="grid grid-cols-1 sm:grid-cols-5 gap-2 mb-4">
          <input required placeholder="CODE (e.g. SPRING15)" className="vq-input text-xs" value={offerForm.code} onChange={(e) => setOfferForm({ ...offerForm, code: e.target.value })} />
          <input required placeholder="Offer Title" className="vq-input text-xs sm:col-span-2" value={offerForm.title} onChange={(e) => setOfferForm({ ...offerForm, title: e.target.value })} />
          <input type="number" className="vq-input text-xs" placeholder="Discount %" value={offerForm.discountPct} onChange={(e) => setOfferForm({ ...offerForm, discountPct: Number(e.target.value) })} />
          <button type="submit" className="vq-btn-primary text-xs">Add Offer</button>
        </form>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          {offers.map((o) => (
            <div key={o.id} className="rounded-xl border border-slate-200 dark:border-slate-700 p-3.5">
              <div className="flex items-center justify-between">
                <code className="font-mono font-bold text-ocean-600 dark:text-turquoise-400 text-xs">{o.code}</code>
                <StatusBadge status={o.status} />
              </div>
              <p className="font-semibold text-sm mt-1 text-navy-900 dark:text-white">{o.title}</p>
              <p className="text-xs text-slate-500 mt-1">{o.discountPct}% off · Ends {o.endDate} · Used {o.usedCount}/{o.usageLimit}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
