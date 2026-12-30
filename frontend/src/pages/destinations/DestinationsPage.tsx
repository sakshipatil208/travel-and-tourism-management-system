import React, { useEffect, useState } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import {
  Search, Heart, MapPin, ShieldCheck, Leaf, Sparkles, Globe2, X,
  CloudSun, Phone, Award, Gem, CalendarCheck, AlertTriangle, ArrowLeft,
  ExternalLink, Compass, Bot, Loader2
} from 'lucide-react'
import api from '../../api/client'
import { useCurrency } from '../../context/CurrencyContext'
import { StatusBadge, EmptyState } from '../../components/ui/Common'
import type { Destination } from '../../types'

const CATEGORIES = ['', 'HERITAGE', 'BEACH', 'MOUNTAIN', 'WILDLIFE', 'RELIGIOUS', 'ADVENTURE', 'URBAN', 'ISLAND', 'CULTURAL', 'HIDDEN_GEM']

interface DiscoveredPlace {
  title: string
  imageUrl: string
  summary: string
  countryName: string
  countryIso2: string
  regionName?: string
  source: string
  wikiUrl: string
  latitude?: number
  longitude?: number
}

interface DiscoveryResult {
  country: any
  region?: any
  scopeLabel: string
  curatedDestinations: Destination[]
  discoveredPlaces: DiscoveredPlace[]
  totalCount: number
  source: string
  note?: string
}

export default function DestinationsPage() {
  const { format } = useCurrency()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [tab, setTab] = useState<'destinations' | 'countries' | 'india'>('destinations')
  const [destinations, setDestinations] = useState<Destination[]>([])
  const [allCountries, setAllCountries] = useState<any[]>([])
  const [regionsForCountry, setRegionsForCountry] = useState<any[]>([])
  const [indiaRegions, setIndiaRegions] = useState<any[]>([])
  const [geoSummary, setGeoSummary] = useState<any>(null)

  const [q, setQ] = useState(params.get('q') || '')
  const [category, setCategory] = useState('')
  const [continent, setContinent] = useState('')
  const [selectedCountryIso2, setSelectedCountryIso2] = useState('')
  const [selectedRegionId, setSelectedRegionId] = useState('')
  const [unescoOnly, setUnescoOnly] = useState(false)
  const [hiddenGemOnly, setHiddenGemOnly] = useState(false)
  const [countryQ, setCountryQ] = useState('')
  const [countryCont, setCountryCont] = useState('')

  // Live Country/State Photo Explorer state
  const [discovery, setDiscovery] = useState<DiscoveryResult | null>(null)
  const [discovering, setDiscovering] = useState(false)

  const [selected, setSelected] = useState<Destination | null>(null)
  const [riskData, setRiskData] = useState<any>(null)
  const [reviewForm, setReviewForm] = useState({ rating: 5, title: '', comment: '', travelMonth: 'October' })

  const fetchDestinations = async () => {
    const res = await api.get<Destination[]>('/destinations', {
      params: {
        q: q || undefined,
        category: category || undefined,
        continent: continent || undefined,
        countryIso2: selectedCountryIso2 || undefined,
        regionId: selectedRegionId || undefined,
        unescoOnly,
        hiddenGemOnly,
      },
    })
    setDestinations(res.data)
    const focus = params.get('focus')
    if (focus) {
      const found = res.data.find((d) => String(d.id) === focus)
      if (found) openDetail(found.id)
    }
  }

  const explorePlace = async (countryIso2: string, regionId?: number, regionName?: string) => {
    setDiscovering(true)
    setDiscovery(null)
    try {
      const res = await api.get<DiscoveryResult>('/destinations/discover', {
        params: {
          countryIso2,
          regionId: regionId || undefined,
          regionName: regionName || undefined,
        },
      })
      setDiscovery(res.data)
    } finally {
      setDiscovering(false)
    }
  }

  useEffect(() => {
    api.get('/geo/summary').then((r) => setGeoSummary(r.data))
    api.get('/geo/countries').then((r) => setAllCountries(r.data))
    api.get('/geo/countries/IN/regions').then((r) => setIndiaRegions(r.data))
  }, [])

  useEffect(() => {
    if (!selectedCountryIso2) {
      setRegionsForCountry([])
      setSelectedRegionId('')
      setDiscovery(null)
      return
    }
    api.get(`/geo/countries/${selectedCountryIso2}/regions`).then((r) => setRegionsForCountry(r.data || []))
  }, [selectedCountryIso2])

  useEffect(() => { fetchDestinations() }, [category, continent, selectedCountryIso2, selectedRegionId, unescoOnly, hiddenGemOnly])

  // Auto-discover real places with photos whenever a specific country or state is chosen in the Destinations filter
  useEffect(() => {
    if (selectedCountryIso2 && tab === 'destinations') {
      const regObj = regionsForCountry.find((r) => String(r.id) === selectedRegionId)
      explorePlace(selectedCountryIso2, regObj?.id, regObj?.name)
    }
  }, [selectedCountryIso2, selectedRegionId, tab])

  const filteredCountries = allCountries.filter((c) => {
    const matchCont = !countryCont || c.continent === countryCont
    const ql = countryQ.toLowerCase()
    const matchQ = !ql || c.name.toLowerCase().includes(ql) || c.iso2.toLowerCase().includes(ql) || (c.capital || '').toLowerCase().includes(ql)
    return matchCont && matchQ
  })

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
    if (discovery) {
      setDiscovery({
        ...discovery,
        curatedDestinations: discovery.curatedDestinations.map((d) => (d.id === id ? { ...d, favorited: data.favorited } : d)),
      })
    }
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

  const renderCuratedCard = (d: Destination) => (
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
            <MapPin className="h-3 w-3" /> {d.city}, {d.regionName ? `${d.regionName}, ` : ''}{d.countryName}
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
  )

  const renderDiscoveryView = () => {
    if (discovering) {
      return (
        <div className="vq-card p-8 space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-ocean-600 dark:text-turquoise-400">
            <Loader2 className="h-4 w-4 animate-spin" /> Discovering travel places &amp; real photography...
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 animate-pulse">
                <div className="h-44 bg-slate-200 dark:bg-navy-800" />
                <div className="p-4 space-y-2">
                  <div className="h-4 w-2/3 bg-slate-200 dark:bg-navy-800 rounded" />
                  <div className="h-3 w-full bg-slate-100 dark:bg-navy-800/60 rounded" />
                </div>
              </div>
            ))}
          </div>
        </div>
      )
    }

    if (!discovery) return null
    const c = discovery.country
    const r = discovery.region

    return (
      <div className="space-y-5">
        {/* Location Hero Banner */}
        <div className="rounded-2xl bg-gradient-to-r from-navy-900 via-ocean-700 to-turquoise-600 text-white p-5 lg:p-6 shadow-elevated">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1.5">
              <button
                onClick={() => { setDiscovery(null); setSelectedCountryIso2(''); setSelectedRegionId('') }}
                className="inline-flex items-center gap-1 text-xs font-semibold text-turquoise-200 hover:text-white mb-1"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Back to All
              </button>
              <div className="flex flex-wrap items-center gap-2">
                <span className="vq-badge bg-white/15 text-turquoise-200 border border-white/20">
                  {c.continent} · {c.iso2}
                </span>
                <span className="vq-badge bg-emerald-500/25 text-emerald-100 border border-emerald-300/30">
                  {discovery.totalCount} Places Found
                </span>
                <span className="vq-badge bg-white/10 text-white text-[10px]">
                  {discovery.source.replaceAll('_', ' ')}
                </span>
              </div>
              <h2 className="text-2xl lg:text-3xl font-extrabold tracking-tight">Places to Explore in {discovery.scopeLabel}</h2>
              {discovery.note && <p className="text-xs text-sky-100/85">{discovery.note}</p>}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs bg-navy-950/35 backdrop-blur rounded-xl p-3 border border-white/15">
              <div><p className="text-[10px] text-sky-200/75 uppercase">Capital</p><p className="font-bold">{r?.capitalCity || c.capital}</p></div>
              <div><p className="text-[10px] text-sky-200/75 uppercase">Currency</p><p className="font-bold font-mono">{c.currencyCode}</p></div>
              <div><p className="text-[10px] text-sky-200/75 uppercase">Safety</p><p className="font-bold">{c.safetyIndex}/100</p></div>
              <div><p className="text-[10px] text-sky-200/75 uppercase">Language</p><p className="font-bold truncate max-w-[110px]">{c.primaryLanguage}</p></div>
              <div className="col-span-2"><p className="text-[10px] text-sky-200/75 uppercase">Emergency (Police / Med)</p><p className="font-bold font-mono">{c.emergencyPolice} / {c.emergencyAmbulance}</p></div>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              onClick={() => navigate(`/ai?prompt=${encodeURIComponent(`Plan a 5-day trip to ${discovery.scopeLabel} with top sights and estimated budget`)}`)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white text-navy-900 px-3.5 py-2 text-xs font-bold hover:bg-turquoise-50 transition"
            >
              <Bot className="h-3.5 w-3.5 text-ocean-600" /> Plan {discovery.scopeLabel} with AI
            </button>
            <button
              onClick={() => navigate('/map')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 border border-white/25 text-white px-3.5 py-2 text-xs font-semibold hover:bg-white/25 transition"
            >
              <Compass className="h-3.5 w-3.5" /> Open World Map
            </button>
          </div>
        </div>

        {/* Curated Hunter Destinations */}
        {discovery.curatedDestinations.length > 0 && (
          <div className="space-y-3">
            <h3 className="font-bold text-navy-900 dark:text-white flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-turquoise-500" /> Hunter Curated Destinations ({discovery.curatedDestinations.length})
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {discovery.curatedDestinations.map(renderCuratedCard)}
            </div>
          </div>
        )}

        {/* Live Discovered Places with Real Photos */}
        {discovery.discoveredPlaces.length > 0 && (
          <div className="space-y-3">
            <h3 className="font-bold text-navy-900 dark:text-white flex items-center gap-2">
              <Globe2 className="h-4 w-4 text-ocean-600" /> More Top Places &amp; Landmarks in {discovery.scopeLabel} ({discovery.discoveredPlaces.length})
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {discovery.discoveredPlaces.map((p) => (
                <div key={p.title} className="vq-card overflow-hidden group hover:shadow-elevated flex flex-col">
                  <div className="relative h-48 overflow-hidden bg-slate-100 dark:bg-navy-800">
                    <img
                      src={p.imageUrl}
                      alt={p.title}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                    />
                    <span className="absolute top-2.5 left-2.5 vq-badge bg-navy-900/80 text-white backdrop-blur text-[10px]">
                      {p.source} Photo
                    </span>
                  </div>
                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-semibold text-ocean-600 dark:text-turquoise-400 flex items-center gap-1">
                        <MapPin className="h-3 w-3" /> {p.regionName ? `${p.regionName}, ` : ''}{p.countryName}
                      </p>
                      <h4 className="font-bold text-navy-900 dark:text-white mt-0.5">{p.title}</h4>
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 line-clamp-3">{p.summary}</p>
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                      <button
                        onClick={() => navigate(`/ai?prompt=${encodeURIComponent(`Tell me about visiting ${p.title} in ${discovery.scopeLabel}: best season, tips, and budget`)}`)}
                        className="text-xs font-bold text-ocean-600 dark:text-turquoise-400 hover:underline inline-flex items-center gap-1"
                      >
                        <Bot className="h-3.5 w-3.5" /> Ask AI
                      </button>
                      <a
                        href={p.wikiUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs font-semibold text-slate-500 hover:text-navy-900 dark:hover:text-white inline-flex items-center gap-1"
                      >
                        Learn more <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {discovery.curatedDestinations.length === 0 && discovery.discoveredPlaces.length === 0 && (
          <EmptyState
            title={`No photos loaded for ${discovery.scopeLabel}`}
            subtitle={discovery.note || 'Try asking our AI Travel Agent to suggest the top attractions and itinerary for this location.'}
            action={
              <button
                onClick={() => navigate(`/ai?prompt=${encodeURIComponent(`Top places to visit in ${discovery.scopeLabel}`)}`)}
                className="vq-btn-primary text-xs"
              >
                <Bot className="h-4 w-4" /> Ask Hunter AI
              </button>
            }
          />
        )}
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-900 dark:text-white tracking-tight">Global Destination Explorer</h1>
          <p className="text-sm text-slate-500">
            {geoSummary
              ? `Choose any of ${geoSummary.totalCountries} UN countries or ${geoSummary.indiaRegions} India states/UTs to explore real places with photography.`
              : 'Structured global geographical database.'}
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
              onClick={() => { setTab(t.id as any); setDiscovery(null) }}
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

            {/* Country selector (All 195 countries) */}
            <select
              value={selectedCountryIso2}
              onChange={(e) => { setSelectedCountryIso2(e.target.value); setSelectedRegionId('') }}
              className="vq-input w-auto max-w-[210px]"
            >
              <option value="">All 195 Countries</option>
              {allCountries.map((c) => (
                <option key={c.iso2} value={c.iso2}>{c.name} ({c.iso2})</option>
              ))}
            </select>

            {/* Dynamic State/Region selector */}
            {regionsForCountry.length > 0 && (
              <select
                value={selectedRegionId}
                onChange={(e) => setSelectedRegionId(e.target.value)}
                className="vq-input w-auto max-w-[210px]"
              >
                <option value="">All States / Regions</option>
                {regionsForCountry.map((r) => (
                  <option key={r.id} value={r.id}>{r.name}</option>
                ))}
              </select>
            )}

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

          {selectedCountryIso2 ? (
            renderDiscoveryView()
          ) : destinations.length === 0 ? (
            <EmptyState title="No destinations match" subtitle="Try clearing a filter or select any country above to discover live places with photos." />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {destinations.map(renderCuratedCard)}
            </div>
          )}
        </>
      )}

      {tab === 'countries' && (
        discovery || discovering ? (
          renderDiscoveryView()
        ) : (
          <div className="vq-card p-5 space-y-4">
            <div className="flex flex-wrap gap-3 items-center">
              <input value={countryQ} onChange={(e) => setCountryQ(e.target.value)} placeholder="Search 195 countries by name, capital or ISO..." className="vq-input flex-1 min-w-[200px]" />
              <select value={countryCont} onChange={(e) => setCountryCont(e.target.value)} className="vq-input w-auto">
                <option value="">All Continents</option>
                {['Africa', 'Asia', 'Europe', 'North America', 'South America', 'Oceania'].map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <p className="text-xs text-slate-500">Click any country below to explore its tourist places with real photographs.</p>
            <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
              <table className="w-full text-xs">
                <thead className="sticky top-0 bg-white dark:bg-navy-900 text-left uppercase text-slate-500 border-b border-slate-200 dark:border-slate-700">
                  <tr>
                    <th className="py-2.5 pr-3">ISO</th>
                    <th className="py-2.5 pr-3">Country</th>
                    <th className="py-2.5 pr-3">Continent</th>
                    <th className="py-2.5 pr-3">Capital</th>
                    <th className="py-2.5 pr-3">Currency</th>
                    <th className="py-2.5 pr-3">Safety</th>
                    <th className="py-2.5 text-right">Explore</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredCountries.map((c) => (
                    <tr
                      key={c.iso2}
                      onClick={() => explorePlace(c.iso2)}
                      className="cursor-pointer hover:bg-turquoise-500/10 transition"
                    >
                      <td className="py-2.5 pr-3 font-mono font-bold text-ocean-600 dark:text-turquoise-400">{c.iso2}</td>
                      <td className="py-2.5 pr-3 font-semibold text-navy-900 dark:text-white">{c.name} {c.unStatus === 'OBSERVER' && <span className="text-[10px] text-slate-400">(Observer)</span>}</td>
                      <td className="py-2.5 pr-3 text-slate-500">{c.continent}</td>
                      <td className="py-2.5 pr-3">{c.capital}</td>
                      <td className="py-2.5 pr-3 font-mono">{c.currencyCode}</td>
                      <td className="py-2.5 pr-3 font-bold">{c.safetyIndex}/100</td>
                      <td className="py-2.5 text-right">
                        <span className="inline-flex items-center gap-1 rounded-lg bg-ocean-600/10 text-ocean-700 dark:text-turquoise-300 px-2.5 py-1 text-[11px] font-bold">
                          View Places →
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )
      )}

      {tab === 'india' && (
        discovery || discovering ? (
          renderDiscoveryView()
        ) : (
          <div className="space-y-3">
            <p className="text-xs text-slate-500">Click any State or Union Territory below to view travel places and landmarks with real photography.</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {indiaRegions.map((r) => (
                <div
                  key={r.id}
                  onClick={() => explorePlace('IN', r.id, r.name)}
                  className="vq-card p-4 cursor-pointer group hover:shadow-elevated hover:border-turquoise-400 transition"
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="vq-badge bg-ocean-600/10 text-ocean-700 dark:text-turquoise-400">{r.regionType.replace('_', ' ')}</span>
                      <h3 className="font-bold text-navy-900 dark:text-white mt-1 group-hover:text-ocean-600 dark:group-hover:text-turquoise-400 transition">{r.name}</h3>
                      <p className="text-xs text-slate-500">Capital: {r.capitalCity}</p>
                    </div>
                    <span className="font-mono text-xs font-bold text-slate-400">{r.code}</span>
                  </div>
                  <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 grid grid-cols-3 gap-2 text-xs">
                    <div><p className="text-[10px] text-slate-400">Arrivals</p><p className="font-bold">{(r.touristArrivalsAnnual / 1_000_000).toFixed(2)}M</p></div>
                    <div><p className="text-[10px] text-slate-400">Infra</p><p className="font-bold">{r.infrastructureScore}/100</p></div>
                    <div className="text-right"><p className="text-[10px] text-slate-400">Growth</p><p className="font-bold text-emerald-600">+{r.growthRatePct}%</p></div>
                  </div>
                  <p className="mt-3 text-[11px] font-bold text-ocean-600 dark:text-turquoise-400 flex items-center justify-end gap-1">
                    Explore Places &amp; Photos →
                  </p>
                </div>
              ))}
            </div>
          </div>
        )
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
