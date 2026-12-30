import React, { useEffect, useState } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import {
  Search, Heart, MapPin, ShieldCheck, Leaf, Sparkles, Globe2, X,
  CloudSun, Phone, Award, Gem, CalendarCheck, AlertTriangle
} from 'lucide-react'
import api from '../../api/client'
import { useCurrency } from '../../context/CurrencyContext'
import { StatusBadge, EmptyState } from '../../components/ui/Common'
import type { Destination } from '../../types'

const CATEGORIES = ['', 'HERITAGE', 'BEACH', 'MOUNTAIN', 'WILDLIFE', 'RELIGIOUS', 'ADVENTURE', 'URBAN', 'ISLAND', 'CULTURAL', 'HIDDEN_GEM']

export default function DestinationsPage() {
  const { format } = useCurrency()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [tab, setTab] = useState<'destinations' | 'countries' | 'india'>('destinations')
  const [destinations, setDestinations] = useState<Destination[]>([])
  const [countries, setCountries] = useState<any[]>([])
  const [indiaRegions, setIndiaRegions] = useState<any[]>([])
  const [geoSummary, setGeoSummary] = useState<any>(null)

  const [q, setQ] = useState(params.get('q') || '')
  const [category, setCategory] = useState('')
  const [continent, setContinent] = useState('')
  const [unescoOnly, setUnescoOnly] = useState(false)
  const [hiddenGemOnly, setHiddenGemOnly] = useState(false)
  const [countryQ, setCountryQ] = useState('')
  const [countryCont, setCountryCont] = useState('')

  const [selected, setSelected] = useState<Destination | null>(null)
  const [riskData, setRiskData] = useState<any>(null)
  const [reviewForm, setReviewForm] = useState({ rating: 5, title: '', comment: '', travelMonth: 'October' })

  const fetchDestinations = async () => {
    const res = await api.get<Destination[]>('/destinations', {
      params: { q: q || undefined, category: category || undefined, continent: continent || undefined, unescoOnly, hiddenGemOnly },
    })
    setDestinations(res.data)
    const focus = params.get('focus')
    if (focus) {
      const found = res.data.find((d) => String(d.id) === focus)
      if (found) openDetail(found.id)
    }
  }

  useEffect(() => {
    api.get('/geo/summary').then((r) => setGeoSummary(r.data))
    api.get('/geo/countries/IN/regions').then((r) => setIndiaRegions(r.data))
  }, [])

  useEffect(() => { fetchDestinations() }, [category, continent, unescoOnly, hiddenGemOnly])

  useEffect(() => {
    if (tab === 'countries') {
      api.get('/geo/countries', { params: { continent: countryCont || undefined, q: countryQ || undefined } })
        .then((r) => setCountries(r.data))
    }
  }, [tab, countryCont, countryQ])

  const openDetail = async (id: number) => {
    setRiskData(null)
    const res = await api.get<Destination>(`/destinations/${id}`)
    setSelected(res.data)
  }

  const toggleFav = async (id: number, e?: React.MouseEvent) => {
    e?.stopPropagation()
    const { data } = await api.post(`/favorites/${id}/toggle`)
    setDestinations((prev) => prev.map((d) => (d.id === id ? { ...d, favorited: data.favorited } : d)))
    if (selected?.id === id) setSelected({ ...selected, favorited: data.favorited })
  }

  const runRiskAnalysis = async (id: number) => {
    const { data } = await api.get(`/ai/risk-analysis/${id}`)
    setRiskData(data)
  }

  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selected) return
    await api.post(`/destinations/${selected.id}/reviews`, reviewForm)
    setReviewForm({ rating: 5, title: '', comment: '', travelMonth: 'October' })
    openDetail(selected.id)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-900 dark:text-white tracking-tight">Global Destination Explorer</h1>
          <p className="text-sm text-slate-500">
            {geoSummary ? `${geoSummary.totalCountries} UN Countries (${geoSummary.unMemberStates} members + ${geoSummary.unObserverStates} observers) · ${geoSummary.indiaRegions} India States & UTs · ${geoSummary.totalDestinations} curated destinations` : 'Structured global geographical database.'}
          </p>
        </div>

        <div className="inline-flex rounded-xl bg-slate-200/70 dark:bg-navy-800 p-1 text-xs font-semibold">
          {[
            { id: 'destinations', label: 'Destinations' },
            { id: 'countries', label: `All ${geoSummary?.totalCountries ?? 195} Countries` },
            { id: 'india', label: 'India 36 States/UTs' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id as any)}
              className={`px-3.5 py-2 rounded-lg transition ${tab === t.id ? 'bg-white dark:bg-navy-900 text-ocean-600 dark:text-turquoise-400 shadow-sm' : 'text-slate-600 dark:text-slate-300'}`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'destinations' && (
        <>
          <div className="vq-card p-4 flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && fetchDestinations()}
                placeholder="Search city, destination, or country..."
                className="vq-input pl-9"
              />
            </div>
            <select value={category} onChange={(e) => setCategory(e.target.value)} className="vq-input w-auto">
              <option value="">All Categories</option>
              {CATEGORIES.filter(Boolean).map((c) => <option key={c} value={c}>{c.replace('_', ' ')}</option>)}
            </select>
            <select value={continent} onChange={(e) => setContinent(e.target.value)} className="vq-input w-auto">
              <option value="">All Continents</option>
              {['Asia', 'Europe', 'Africa', 'North America', 'South America', 'Oceania'].map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <label className="inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer">
              <input type="checkbox" checked={unescoOnly} onChange={(e) => setUnescoOnly(e.target.checked)} className="rounded accent-ocean-600" /> UNESCO
            </label>
            <label className="inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer">
              <input type="checkbox" checked={hiddenGemOnly} onChange={(e) => setHiddenGemOnly(e.target.checked)} className="rounded accent-turquoise-500" /> Hidden Gems
            </label>
            <button onClick={fetchDestinations} className="vq-btn-primary text-xs">Apply</button>
          </div>

          {destinations.length === 0 ? (
            <EmptyState title="No destinations match" subtitle="Try clearing a filter or broadening your search query." />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {destinations.map((d) => (
                <div
                  key={d.id}
                  onClick={() => openDetail(d.id)}
                  className="vq-card overflow-hidden cursor-pointer group hover:shadow-elevated flex flex-col"
                >
                  <div className="relative h-44 overflow-hidden">
                    <img src={d.imageUrl} alt={d.name} className="w-full h-full object-cover group-hover:scale-105 transition duration-500" />
                    <div className="absolute top-2.5 left-2.5 flex gap-1.5 flex-wrap">
                      <span className="vq-badge bg-navy-900/85 text-white">{d.category.replace('_', ' ')}</span>
                      {d.unesco && <span className="vq-badge bg-amber-400 text-navy-950"><Award className="h-3 w-3" /> UNESCO</span>}
                      {d.hiddenGem && <span className="vq-badge bg-turquoise-500 text-white"><Gem className="h-3 w-3" /> Gem</span>}
                    </div>
                    <button
                      onClick={(e) => toggleFav(d.id, e)}
                      className={`absolute top-2.5 right-2.5 h-8 w-8 rounded-full flex items-center justify-center backdrop-blur transition ${d.favorited ? 'bg-rose-500 text-white' : 'bg-white/85 text-slate-600 hover:text-rose-500'}`}
                    >
                      <Heart className={`h-4 w-4 ${d.favorited ? 'fill-current' : ''}`} />
                    </button>
                    <div className="absolute bottom-2.5 right-2.5 vq-badge bg-white/95 text-navy-900 shadow">
                      {format(d.avgBudgetUsdPerDay)}/day
                    </div>
                  </div>
                  <div className="p-4 flex-1 flex flex-col justify-between">
                    <div>
                      <p className="text-[11px] font-semibold text-ocean-600 dark:text-turquoise-400 flex items-center gap-1">
                        <MapPin className="h-3 w-3" /> {d.city}, {d.countryName}
                      </p>
                      <h3 className="font-bold text-navy-900 dark:text-white mt-0.5 line-clamp-1">{d.name}</h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">{d.description}</p>
                    </div>
                    <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-300">
                      <span className="flex items-center gap-1"><ShieldCheck className="h-3.5 w-3.5 text-emerald-500" /> {d.safetyScore}</span>
                      <span className="flex items-center gap-1"><Leaf className="h-3.5 w-3.5 text-teal-500" /> Eco {d.ecoScore}</span>
                      <span className="font-bold">★ {d.rating}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {tab === 'countries' && (
        <div className="vq-card p-5 space-y-4">
          <div className="flex flex-wrap gap-3">
            <input value={countryQ} onChange={(e) => setCountryQ(e.target.value)} placeholder="Search 195 countries by name, capital or ISO..." className="vq-input flex-1 min-w-[200px]" />
            <select value={countryCont} onChange={(e) => setCountryCont(e.target.value)} className="vq-input w-auto">
              <option value="">All Continents</option>
              {['Africa', 'Asia', 'Europe', 'North America', 'South America', 'Oceania'].map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
            <table className="w-full text-xs">
              <thead className="sticky top-0 bg-white dark:bg-navy-900 text-left uppercase text-slate-500 border-b border-slate-200 dark:border-slate-700">
                <tr><th className="py-2.5 pr-3">ISO</th><th className="py-2.5 pr-3">Country</th><th className="py-2.5 pr-3">Continent</th><th className="py-2.5 pr-3">Capital</th><th className="py-2.5 pr-3">Currency</th><th className="py-2.5 pr-3">Language</th><th className="py-2.5 pr-3">Emergency</th><th className="py-2.5 text-right">Safety</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {countries.map((c) => (
                  <tr key={c.iso2} className="hover:bg-slate-50 dark:hover:bg-navy-800/40">
                    <td className="py-2 pr-3 font-mono font-bold text-ocean-600 dark:text-turquoise-400">{c.iso2}</td>
                    <td className="py-2 pr-3 font-semibold text-navy-900 dark:text-white">{c.name} {c.unStatus === 'OBSERVER' && <span className="text-[10px] text-slate-400">(Observer)</span>}</td>
                    <td className="py-2 pr-3 text-slate-500">{c.continent}</td>
                    <td className="py-2 pr-3">{c.capital}</td>
                    <td className="py-2 pr-3 font-mono">{c.currencyCode}</td>
                    <td className="py-2 pr-3 text-slate-500">{c.primaryLanguage}</td>
                    <td className="py-2 pr-3 font-mono">{c.emergencyPolice} / {c.emergencyAmbulance}</td>
                    <td className="py-2 text-right font-bold">{c.safetyIndex}/100</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'india' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {indiaRegions.map((r) => (
            <div key={r.id} className="vq-card p-4">
              <div className="flex justify-between items-start">
                <div>
                  <span className="vq-badge bg-ocean-600/10 text-ocean-700 dark:text-turquoise-400">{r.regionType.replace('_', ' ')}</span>
                  <h3 className="font-bold text-navy-900 dark:text-white mt-1">{r.name}</h3>
                  <p className="text-xs text-slate-500">Capital: {r.capitalCity}</p>
                </div>
                <span className="font-mono text-xs font-bold text-slate-400">{r.code}</span>
              </div>
              <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 grid grid-cols-3 gap-2 text-xs">
                <div><p className="text-[10px] text-slate-400">Arrivals</p><p className="font-bold">{(r.touristArrivalsAnnual / 1_000_000).toFixed(2)}M</p></div>
                <div><p className="text-[10px] text-slate-400">Infra</p><p className="font-bold">{r.infrastructureScore}/100</p></div>
                <div className="text-right"><p className="text-[10px] text-slate-400">Growth</p><p className="font-bold text-emerald-600">+{r.growthRatePct}%</p></div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Detail Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 bg-navy-950/70 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setSelected(null)}>
          <div className="vq-card max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-elevated" onClick={(e) => e.stopPropagation()}>
            <div className="relative h-60">
              <img src={selected.imageUrl} alt={selected.name} className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-navy-950/85 via-transparent" />
              <button onClick={() => setSelected(null)} className="absolute top-3 right-3 h-9 w-9 rounded-full bg-white/90 text-navy-900 flex items-center justify-center">
                <X className="h-5 w-5" />
              </button>
              <div className="absolute bottom-4 left-5 right-5 text-white">
                <p className="text-xs font-semibold text-turquoise-300 flex items-center gap-1"><Globe2 className="h-3.5 w-3.5" /> {selected.city}, {selected.regionName ? `${selected.regionName}, ` : ''}{selected.countryName}</p>
                <h2 className="text-2xl font-extrabold">{selected.name}</h2>
              </div>
            </div>

            <div className="p-6 space-y-5">
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{selected.description}</p>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="rounded-xl bg-slate-50 dark:bg-navy-800 p-3"><p className="text-slate-400">Est. Daily Budget</p><p className="font-bold text-sm mt-0.5">{format(selected.avgBudgetUsdPerDay)}</p></div>
                <div className="rounded-xl bg-slate-50 dark:bg-navy-800 p-3"><p className="text-slate-400">Best Season</p><p className="font-bold text-sm mt-0.5">{selected.bestSeason}</p></div>
                <div className="rounded-xl bg-slate-50 dark:bg-navy-800 p-3"><p className="text-slate-400">Safety / Eco</p><p className="font-bold text-sm mt-0.5">{selected.safetyScore} / {selected.ecoScore}</p></div>
                <div className="rounded-xl bg-slate-50 dark:bg-navy-800 p-3">
                  <p className="text-slate-400 flex items-center gap-1"><CloudSun className="h-3 w-3" /> Weather</p>
                  {selected.weatherTempC != null ? (
                    <p className="font-bold text-sm mt-0.5">{selected.weatherTempC}°C · {selected.weatherCondition}</p>
                  ) : (
                    <p className="font-semibold text-[11px] text-amber-600 mt-0.5">Unavailable (Run Weather Sync)</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-3.5">
                  <p className="font-bold text-navy-900 dark:text-white mb-1">Top Attractions</p>
                  <p className="text-slate-600 dark:text-slate-300">{selected.attractions}</p>
                </div>
                <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-3.5 space-y-1">
                  <p className="font-bold text-navy-900 dark:text-white flex items-center gap-1"><Phone className="h-3.5 w-3.5 text-rose-500" /> Emergency &amp; Info</p>
                  <p className="text-slate-600 dark:text-slate-300">Police: <strong>{selected.emergencyPolice}</strong> · Ambulance: <strong>{selected.emergencyAmbulance}</strong></p>
                  <p className="text-slate-600 dark:text-slate-300">Language: {selected.localLanguage} · Currency: {selected.currencyCode}</p>
                  <p className="text-[11px] text-slate-500">{selected.visaGuidance}</p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <button onClick={() => navigate(`/bookings?destinationId=${selected.id}`)} className="vq-btn-primary text-xs">
                  <CalendarCheck className="h-4 w-4" /> Book Trip
                </button>
                <button onClick={() => navigate(`/planner?destinationId=${selected.id}`)} className="vq-btn-secondary text-xs">
                  <Sparkles className="h-4 w-4 text-turquoise-500" /> AI Itinerary
                </button>
                <button onClick={() => runRiskAnalysis(selected.id)} className="vq-btn-secondary text-xs">
                  <AlertTriangle className="h-4 w-4 text-amber-500" /> Analyze Travel Risk
                </button>
                <button onClick={() => toggleFav(selected.id)} className="vq-btn-secondary text-xs">
                  <Heart className={`h-4 w-4 ${selected.favorited ? 'fill-rose-500 text-rose-500' : ''}`} /> {selected.favorited ? 'Saved' : 'Save'}
                </button>
              </div>

              {riskData && (
                <div className="rounded-xl border border-amber-300/60 bg-amber-50/70 dark:bg-amber-950/30 p-4 text-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm">AI Risk Assessment: {riskData.riskLevel} ({riskData.riskScore}/100)</span>
                    <StatusBadge status={riskData.riskLevel} />
                  </div>
                  <p className="text-slate-700 dark:text-slate-300">{riskData.safetyNotes}</p>
                  {riskData.saferAlternatives?.length > 0 && (
                    <p><strong>Safer Alternatives:</strong> {riskData.saferAlternatives.map((a: any) => a.name).join(', ')}</p>
                  )}
                </div>
              )}

              {/* Reviews */}
              <div className="pt-3 border-t border-slate-200 dark:border-slate-700 space-y-3">
                <h4 className="font-bold text-sm text-navy-900 dark:text-white">Traveler Reviews ({selected.reviewCount})</h4>
                {(selected.reviews || []).map((r) => (
                  <div key={r.id} className="rounded-xl bg-slate-50 dark:bg-navy-800/60 p-3 text-xs">
                    <div className="flex justify-between"><strong>{r.title}</strong><span className="text-amber-500">{'★'.repeat(r.rating)}</span></div>
                    <p className="text-slate-600 dark:text-slate-300 mt-1">{r.comment}</p>
                    <p className="text-[10px] text-slate-400 mt-1">{r.author} · {r.travelMonth}</p>
                  </div>
                ))}
                <form onSubmit={submitReview} className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2">
                  <input required placeholder="Review title" className="vq-input text-xs sm:col-span-2" value={reviewForm.title} onChange={(e) => setReviewForm({ ...reviewForm, title: e.target.value })} />
                  <select className="vq-input text-xs" value={reviewForm.rating} onChange={(e) => setReviewForm({ ...reviewForm, rating: Number(e.target.value) })}>
                    {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} Stars</option>)}
                  </select>
                  <input required placeholder="Share your experience..." className="vq-input text-xs sm:col-span-2" value={reviewForm.comment} onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })} />
                  <button type="submit" className="vq-btn-primary text-xs">Post Review</button>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
