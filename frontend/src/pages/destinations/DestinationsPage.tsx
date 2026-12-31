import React, { useEffect, useMemo, useState } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import {
  Search, Heart, MapPin, ShieldCheck, Leaf, Sparkles, Globe2, X,
  CloudSun, Phone, Award, Gem, CalendarCheck, AlertTriangle,
  ExternalLink, Compass, Bot, Loader2, ChevronRight, Building2, Map
} from 'lucide-react'
import api from '../../api/client'
import {
  fetchRegionsWithPhotos, fetchDistrictsWithPhotos, fetchAllPlaces,
  type RegionItem, type DistrictItem, type PlaceItem
} from '../../services/discoveryService'
import { useCurrency } from '../../context/CurrencyContext'
import { StatusBadge, EmptyState } from '../../components/ui/Common'
import type { Destination } from '../../types'

const PLACE_CATS = ['ALL', 'RELIGIOUS', 'HERITAGE', 'NATURE', 'CAVES', 'ADVENTURE', 'CULTURAL', 'LANDMARK']
const CAT_GRAD: Record<string, string> = {
  RELIGIOUS: 'from-amber-600 via-orange-600 to-rose-700',
  HERITAGE: 'from-slate-800 via-amber-800 to-stone-900',
  NATURE: 'from-teal-600 via-cyan-600 to-emerald-700',
  CAVES: 'from-stone-700 via-zinc-800 to-neutral-900',
  ADVENTURE: 'from-ocean-700 via-indigo-700 to-slate-900',
  CULTURAL: 'from-fuchsia-700 via-indigo-700 to-navy-900',
  LANDMARK: 'from-navy-900 via-ocean-700 to-turquoise-600',
}

function SafeImage({ src, alt, fallbackLabel, grad = 'from-navy-900 via-ocean-700 to-turquoise-600' }: { src?: string; alt: string; fallbackLabel: string; grad?: string }) {
  const [broken, setBroken] = useState(false)
  if (!src || broken) {
    return (
      <div className={`w-full h-full bg-gradient-to-br ${grad} flex flex-col items-center justify-center p-4 text-center text-white`}>
        <MapPin className="h-7 w-7 text-turquoise-200 mb-1.5 opacity-90" />
        <span className="text-xs font-bold leading-tight line-clamp-2 opacity-95">{fallbackLabel}</span>
      </div>
    )
  }
  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setBroken(true)}
      className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
    />
  )
}

export default function DestinationsPage() {
  const { format } = useCurrency()
  const navigate = useNavigate()
  const [params] = useSearchParams()

  const [view, setView] = useState<'browse' | 'regions' | 'districts' | 'places'>('browse')
  const [allCountries, setAllCountries] = useState<any[]>([])
  const [destinations, setDestinations] = useState<Destination[]>([])
  const [indiaRegions, setIndiaRegions] = useState<RegionItem[]>([])
  const [loadingIndia, setLoadingIndia] = useState(false)
  const [geoSummary, setGeoSummary] = useState<any>(null)

  // Filter bar state for Browse tab
  const [tab, setTab] = useState<'explorer' | 'countries' | 'india'>('explorer')
  const [q, setQ] = useState(params.get('q') || '')
  const [countrySearch, setCountrySearch] = useState('')
  const [countryCont, setCountryCont] = useState('')
  const [filterQ, setFilterQ] = useState('')
  const [placeCat, setPlaceCat] = useState('ALL')

  // Drill-down state (Country -> State/Region -> District/City -> ALL Places)
  const [selCountry, setSelCountry] = useState<any>(null)
  const [selRegion, setSelRegion] = useState<RegionItem | null>(null)
  const [selDistrict, setSelDistrict] = useState<string | null>(null)

  const [regions, setRegions] = useState<RegionItem[]>([])
  const [districts, setDistricts] = useState<DistrictItem[]>([])
  const [places, setPlaces] = useState<PlaceItem[]>([])
  const [curatedHere, setCuratedHere] = useState<Destination[]>([])
  const [placesMeta, setPlacesMeta] = useState<{ totalDiscovered: number; hasMore: boolean; nextOffset: number; source: string; note?: string }>({
    totalDiscovered: 0, hasMore: false, nextOffset: 0, source: '',
  })
  const [loadingStep, setLoadingStep] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)

  // Curated detail modal
  const [selected, setSelected] = useState<Destination | null>(null)
  const [riskData, setRiskData] = useState<any>(null)
  const [reviewForm, setReviewForm] = useState({ rating: 5, title: '', comment: '', travelMonth: 'October' })

  useEffect(() => {
    api.get('/geo/summary').then((r) => setGeoSummary(r.data))
    api.get('/geo/countries').then((r) => setAllCountries(r.data))
    api.get('/destinations').then((r) => {
      setDestinations(r.data)
      const focus = params.get('focus')
      if (focus) {
        const found = r.data.find((d: Destination) => String(d.id) === focus)
        if (found) openDetail(found.id)
      }
    })
    api.get('/geo/countries/IN/regions').then((r) => setIndiaRegions(r.data))
    setLoadingIndia(true)
    fetchRegionsWithPhotos('IN')
      .then((res) => { if (res.regions?.length) setIndiaRegions(res.regions) })
      .catch(() => {})
      .finally(() => setLoadingIndia(false))
  }, [])

  // --- DRILL-DOWN ACTIONS ---
  const openCountry = async (country: any) => {
    setSelCountry(country)
    setSelRegion(null)
    setSelDistrict(null)
    setFilterQ('')
    setView('regions')
    setLoadingStep(true)
    try {
      const res = await fetchRegionsWithPhotos(country.iso2)
      setRegions(res.regions)
    } finally {
      setLoadingStep(false)
    }
  }

  const openRegion = async (region: RegionItem, countryOverride?: any) => {
    const c = countryOverride || selCountry
    if (!c) return
    setSelCountry(c)
    setSelRegion(region)
    setSelDistrict(null)
    setFilterQ('')
    setView('districts')
    setLoadingStep(true)
    try {
      const res = await fetchDistrictsWithPhotos(c.iso2, region.name, region.id)
      setDistricts(res.districts)
    } finally {
      setLoadingStep(false)
    }
  }

  const openDistrict = async (districtName: string) => {
    if (!selCountry) return
    setSelDistrict(districtName)
    setFilterQ('')
    setPlaceCat('ALL')
    setView('places')
    setLoadingStep(true)
    try {
      const res = await fetchAllPlaces(selCountry.iso2, selRegion?.name, districtName, selRegion?.id, 0, 48)
      setCuratedHere(res.curatedDestinations || [])
      setPlaces(res.discoveredPlaces || [])
      setPlacesMeta({
        totalDiscovered: res.totalDiscovered,
        hasMore: res.hasMore,
        nextOffset: res.nextOffset,
        source: res.source,
        note: res.note,
      })
    } finally {
      setLoadingStep(false)
    }
  }

  const loadMorePlaces = async () => {
    if (!selCountry || !selDistrict || loadingMore) return
    setLoadingMore(true)
    try {
      const res = await fetchAllPlaces(selCountry.iso2, selRegion?.name, selDistrict, selRegion?.id, placesMeta.nextOffset, 48)
      setPlaces((prev) => [...prev, ...(res.discoveredPlaces || [])])
      setPlacesMeta({
        totalDiscovered: res.totalDiscovered,
        hasMore: res.hasMore,
        nextOffset: res.nextOffset,
        source: res.source,
        note: res.note,
      })
    } finally {
      setLoadingMore(false)
    }
  }

  const resetToRoot = (targetTab: 'explorer' | 'countries' | 'india' = tab) => {
    setView('browse')
    setSelCountry(null)
    setSelRegion(null)
    setSelDistrict(null)
    setFilterQ('')
    setTab(targetTab)
  }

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

  const filteredCountries = useMemo(() => allCountries.filter((c) => {
    const matchCont = !countryCont || c.continent === countryCont
    const ql = countrySearch.toLowerCase()
    const matchQ = !ql || c.name.toLowerCase().includes(ql) || c.iso2.toLowerCase().includes(ql) || (c.capital || '').toLowerCase().includes(ql)
    return matchCont && matchQ
  }), [allCountries, countryCont, countrySearch])

  const filteredDests = useMemo(() => {
    const ql = q.toLowerCase()
    return destinations.filter((d) => !ql || d.name.toLowerCase().includes(ql) || d.city.toLowerCase().includes(ql) || d.countryName.toLowerCase().includes(ql))
  }, [destinations, q])

  const visibleRegions = regions.filter((r) => !filterQ || r.name.toLowerCase().includes(filterQ.toLowerCase()))
  const visibleDistricts = districts.filter((d) => !filterQ || d.name.toLowerCase().includes(filterQ.toLowerCase()))
  const visiblePlaces = places.filter((p) => {
    const matchCat = placeCat === 'ALL' || p.category === placeCat
    const matchQ = !filterQ || p.title.toLowerCase().includes(filterQ.toLowerCase()) || p.summary.toLowerCase().includes(filterQ.toLowerCase())
    return matchCat && matchQ
  })

  const renderBreadcrumb = () => (
    <nav className="flex flex-wrap items-center gap-1.5 text-xs font-semibold bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 shadow-sm">
      <button onClick={() => resetToRoot('countries')} className="text-ocean-600 dark:text-turquoise-400 hover:underline inline-flex items-center gap-1">
        <Globe2 className="h-3.5 w-3.5" /> World ({geoSummary?.totalCountries ?? 195})
      </button>
      {selCountry && (
        <>
          <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
          <button
            onClick={() => openCountry(selCountry)}
            className={selRegion ? 'text-ocean-600 dark:text-turquoise-400 hover:underline' : 'text-navy-900 dark:text-white font-bold'}
          >
            {selCountry.name}
          </button>
        </>
      )}
      {selRegion && (
        <>
          <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
          <button
            onClick={() => openRegion(selRegion)}
            className={selDistrict ? 'text-ocean-600 dark:text-turquoise-400 hover:underline' : 'text-navy-900 dark:text-white font-bold'}
          >
            {selRegion.name}
          </button>
        </>
      )}
      {selDistrict && (
        <>
          <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
          <span className="text-navy-900 dark:text-white font-bold">{selDistrict}</span>
        </>
      )}
    </nav>
  )

  const renderSkeletons = (count = 8, label = 'Loading...') => (
    <div className="space-y-4">
      <div className="flex items-center gap-2 text-sm font-semibold text-ocean-600 dark:text-turquoise-400">
        <Loader2 className="h-4 w-4 animate-spin" /> {label}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
        {Array.from({ length: count }).map((_, i) => (
          <div key={i} className="vq-card overflow-hidden animate-pulse">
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

  const renderCuratedCard = (d: Destination) => (
    <div key={d.id} onClick={() => openDetail(d.id)} className="vq-card overflow-hidden cursor-pointer group hover:shadow-elevated flex flex-col">
      <div className="relative h-44 overflow-hidden">
        <SafeImage src={d.imageUrl} alt={d.name} fallbackLabel={d.name} />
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
        <div className="absolute bottom-2.5 right-2.5 vq-badge bg-white/95 text-navy-900 shadow">{format(d.avgBudgetUsdPerDay)}/day</div>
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

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-900 dark:text-white tracking-tight">Global Destination Explorer</h1>
          <p className="text-sm text-slate-500">
            Drill down: <strong>Country (195)</strong> → <strong>State / UT</strong> → <strong>Every District with Images</strong> → <strong>Every Place to Visit</strong>.
          </p>
        </div>

        <div className="inline-flex rounded-xl bg-slate-200/70 dark:bg-navy-800 p-1 text-xs font-semibold">
          {[
            { id: 'explorer', label: 'Featured Places' },
            { id: 'countries', label: `All ${geoSummary?.totalCountries ?? 195} Countries` },
            { id: 'india', label: 'India 36 States/UTs' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => resetToRoot(t.id as any)}
              className={`px-3.5 py-2 rounded-lg transition ${view === 'browse' && tab === t.id ? 'bg-white dark:bg-navy-900 text-ocean-600 dark:text-turquoise-400 shadow-sm' : 'text-slate-600 dark:text-slate-300'}`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Persistent Breadcrumb when drilled in */}
      {view !== 'browse' && renderBreadcrumb()}

      {/* ==================== LEVEL 2: STATES / REGIONS WITH IMAGES ==================== */}
      {view === 'regions' && selCountry && (
        <div className="space-y-5">
          <div className="rounded-2xl bg-gradient-to-r from-navy-900 via-ocean-700 to-turquoise-600 text-white p-5 flex flex-wrap items-center justify-between gap-4 shadow-elevated">
            <div>
              <p className="text-xs uppercase tracking-widest text-turquoise-200 font-bold">{selCountry.continent} · {selCountry.iso2}</p>
              <h2 className="text-2xl lg:text-3xl font-extrabold">{selCountry.name} — Choose a State / Region</h2>
              <p className="text-xs text-sky-100 mt-1">Capital: {selCountry.capital} · Currency: {selCountry.currencyCode} · Language: {selCountry.primaryLanguage} · Safety: {selCountry.safetyIndex}/100</p>
            </div>
            <input
              value={filterQ}
              onChange={(e) => setFilterQ(e.target.value)}
              placeholder={`Search states/regions in ${selCountry.name}...`}
              className="rounded-xl bg-white/95 text-navy-900 px-3.5 py-2 text-xs w-64 focus:outline-none"
            />
          </div>

          {loadingStep ? renderSkeletons(8, `Loading states & regions of ${selCountry.name} with photos...`) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {visibleRegions.map((r) => (
                <div
                  key={r.name}
                  onClick={() => openRegion(r)}
                  className="vq-card overflow-hidden cursor-pointer group hover:shadow-elevated hover:border-turquoise-400 transition flex flex-col"
                >
                  <div className="relative h-44 overflow-hidden">
                    <SafeImage src={r.imageUrl} alt={r.name} fallbackLabel={r.name} />
                    <div className="absolute inset-0 bg-gradient-to-t from-navy-950/75 via-transparent" />
                    <span className="absolute top-2.5 left-2.5 vq-badge bg-navy-900/80 text-white text-[10px]">
                      {r.regionType.replace('_', ' ')}
                    </span>
                    {r.districtCount > 0 && (
                      <span className="absolute top-2.5 right-2.5 vq-badge bg-turquoise-500 text-white text-[10px]">
                        {r.districtCount} Districts
                      </span>
                    )}
                    <div className="absolute bottom-3 left-3 right-3 text-white">
                      <h3 className="font-extrabold text-base leading-tight">{r.name}</h3>
                      {r.capitalCity && <p className="text-[11px] text-sky-100">Capital: {r.capitalCity}</p>}
                    </div>
                  </div>
                  <div className="p-3.5 flex-1 flex flex-col justify-between gap-2">
                    <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">
                      {r.summary || `Open to view every district, city, and attraction in ${r.name}.`}
                    </p>
                    <span className="text-xs font-bold text-ocean-600 dark:text-turquoise-400 flex items-center justify-end gap-1">
                      View Districts &amp; Cities →
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ==================== LEVEL 3: ALL DISTRICTS / CITIES WITH IMAGES ==================== */}
      {view === 'districts' && selCountry && selRegion && (
        <div className="space-y-5">
          <div className="rounded-2xl bg-gradient-to-r from-navy-900 via-ocean-700 to-turquoise-600 text-white p-5 flex flex-wrap items-center justify-between gap-4 shadow-elevated">
            <div>
              <p className="text-xs uppercase tracking-widest text-turquoise-200 font-bold flex items-center gap-1.5">
                <Building2 className="h-3.5 w-3.5" /> {selCountry.name} · {districts.length} Districts &amp; Cities
              </p>
              <h2 className="text-2xl lg:text-3xl font-extrabold">{selRegion.name} — Explore Every District</h2>
              <p className="text-xs text-sky-100 mt-1">Click any district (e.g., Nashik, Pune, etc.) to see EVERY temple, fort, waterfall, cave &amp; attraction you can visit.</p>
            </div>
            <input
              value={filterQ}
              onChange={(e) => setFilterQ(e.target.value)}
              placeholder={`Search ${districts.length} districts...`}
              className="rounded-xl bg-white/95 text-navy-900 px-3.5 py-2 text-xs w-64 focus:outline-none"
            />
          </div>

          {loadingStep ? renderSkeletons(12, `Loading ALL districts of ${selRegion.name} with real photographs...`) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {visibleDistricts.map((d) => (
                <div
                  key={d.name}
                  onClick={() => openDistrict(d.name)}
                  className="vq-card overflow-hidden cursor-pointer group hover:shadow-elevated hover:border-turquoise-400 transition flex flex-col"
                >
                  <div className="relative h-44 overflow-hidden">
                    <SafeImage src={d.imageUrl} alt={d.name} fallbackLabel={d.name} />
                    <div className="absolute inset-0 bg-gradient-to-t from-navy-950/80 via-transparent" />
                    <span className="absolute top-2.5 left-2.5 vq-badge bg-navy-900/80 text-turquoise-200 text-[10px]">
                      District / City
                    </span>
                    <h3 className="absolute bottom-3 left-3 right-3 font-extrabold text-lg text-white leading-tight drop-shadow">
                      {d.name}
                    </h3>
                  </div>
                  <div className="p-3.5 flex-1 flex flex-col justify-between gap-2">
                    <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">{d.summary}</p>
                    <span className="text-xs font-bold text-ocean-600 dark:text-turquoise-400 flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
                      <span className="inline-flex items-center gap-1 text-slate-500 text-[11px]"><Map className="h-3 w-3" /> {selRegion.name}</span>
                      <span>See All Places →</span>
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ==================== LEVEL 4: EVERY PLACE TO VISIT IN A DISTRICT ==================== */}
      {view === 'places' && selCountry && (
        <div className="space-y-5">
          <div className="rounded-2xl bg-gradient-to-r from-navy-900 via-ocean-700 to-turquoise-600 text-white p-5 lg:p-6 shadow-elevated space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap gap-2 mb-1.5">
                  <span className="vq-badge bg-white/15 text-turquoise-200">{selRegion?.name ? `${selRegion.name}, ` : ''}{selCountry.name}</span>
                  <span className="vq-badge bg-emerald-400/25 text-emerald-100 border border-emerald-300/40">
                    {placesMeta.totalDiscovered + curatedHere.length} Places Found
                  </span>
                  {placesMeta.source && <span className="vq-badge bg-white/10 text-[10px]">{placesMeta.source.replaceAll('_', ' ')}</span>}
                </div>
                <h2 className="text-2xl lg:text-3xl font-extrabold">Every Place to Visit in {selDistrict}</h2>
                {placesMeta.note && <p className="text-xs text-sky-100/90 mt-1">{placesMeta.note}</p>}
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => navigate(`/ai?prompt=${encodeURIComponent(`Create a complete travel itinerary covering all top places in ${selDistrict}, ${selRegion?.name || ''}, ${selCountry.name}`)}`)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white text-navy-900 px-3.5 py-2 text-xs font-bold hover:bg-turquoise-50"
                >
                  <Bot className="h-3.5 w-3.5 text-ocean-600" /> AI Itinerary for {selDistrict}
                </button>
                <button onClick={() => navigate('/map')} className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 border border-white/25 px-3.5 py-2 text-xs font-semibold hover:bg-white/25">
                  <Compass className="h-3.5 w-3.5" /> Map
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <div className="relative">
                <Search className="h-3.5 w-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  value={filterQ}
                  onChange={(e) => setFilterQ(e.target.value)}
                  placeholder={`Filter places in ${selDistrict}...`}
                  className="rounded-xl bg-white/95 text-navy-900 pl-8 pr-3 py-1.5 text-xs w-60 focus:outline-none"
                />
              </div>
              {PLACE_CATS.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setPlaceCat(cat)}
                  className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
                    placeCat === cat ? 'bg-turquoise-400 text-navy-950' : 'bg-white/15 text-white hover:bg-white/25'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {loadingStep ? renderSkeletons(12, `Searching ALL temples, forts, waterfalls, caves & landmarks in ${selDistrict}...`) : (
            <>
              {curatedHere.length > 0 && (
                <div className="space-y-3">
                  <h3 className="font-bold text-navy-900 dark:text-white flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-turquoise-500" /> Hunter Curated Highlights ({curatedHere.length})
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                    {curatedHere.map(renderCuratedCard)}
                  </div>
                </div>
              )}

              {visiblePlaces.length === 0 ? (
                <EmptyState title={`No places match "${filterQ || placeCat}"`} subtitle="Switch category back to ALL or clear your filter text." />
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                  {visiblePlaces.map((p, idx) => (
                    <div key={`${p.title}-${idx}`} className="vq-card overflow-hidden group hover:shadow-elevated flex flex-col">
                      <div className="relative h-44 overflow-hidden">
                        <SafeImage src={p.imageUrl} alt={p.title} fallbackLabel={p.title} grad={CAT_GRAD[p.category] || CAT_GRAD.LANDMARK} />
                        <span className="absolute top-2.5 left-2.5 vq-badge bg-navy-900/80 text-white backdrop-blur text-[10px]">
                          {p.category}
                        </span>
                        {p.distanceKm != null && (
                          <span className="absolute top-2.5 right-2.5 vq-badge bg-emerald-500/90 text-white text-[10px] backdrop-blur">
                            ✓ {p.distanceKm} km
                          </span>
                        )}
                      </div>
                      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                        <div>
                          <p className="text-[11px] font-semibold text-ocean-600 dark:text-turquoise-400 flex items-center gap-1">
                            <MapPin className="h-3 w-3 shrink-0" />
                            <span className="truncate">
                              {selDistrict}{selRegion ? `, ${selRegion.name}` : ''}
                              {p.latitude != null && p.longitude != null ? ` · ${p.latitude.toFixed(3)}, ${p.longitude.toFixed(3)}` : ''}
                            </span>
                          </p>
                          <h4 className="font-bold text-sm text-navy-900 dark:text-white mt-0.5 line-clamp-1">{p.title}</h4>
                          <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 line-clamp-3">{p.summary}</p>
                        </div>
                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                          <button
                            onClick={() => navigate(`/ai?prompt=${encodeURIComponent(`Guide me on visiting ${p.title} in ${selDistrict}, ${selRegion?.name || ''}, ${selCountry.name}`)}`)}
                            className="font-bold text-ocean-600 dark:text-turquoise-400 hover:underline inline-flex items-center gap-1"
                          >
                            <Bot className="h-3.5 w-3.5" /> Ask AI
                          </button>
                          <div className="flex items-center gap-2.5">
                            {p.latitude != null && p.longitude != null && (
                              <a
                                href={`https://www.google.com/maps?q=${p.latitude},${p.longitude}`}
                                target="_blank"
                                rel="noreferrer"
                                className="font-semibold text-emerald-600 dark:text-emerald-400 hover:underline inline-flex items-center gap-0.5"
                              >
                                <MapPin className="h-3 w-3" /> Map
                              </a>
                            )}
                            <a href={p.wikiUrl} target="_blank" rel="noreferrer" className="font-semibold text-slate-500 hover:text-navy-900 dark:hover:text-white inline-flex items-center gap-1">
                              Info <ExternalLink className="h-3 w-3" />
                            </a>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {placesMeta.hasMore && (
                <div className="flex justify-center pt-2">
                  <button disabled={loadingMore} onClick={loadMorePlaces} className="vq-btn-primary px-6 py-2.5 text-xs">
                    {loadingMore ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                    Load More Places ({placesMeta.totalDiscovered - places.length} more available)
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* ==================== ROOT BROWSE TABS ==================== */}
      {view === 'browse' && tab === 'explorer' && (
        <div className="space-y-5">
          <div className="vq-card p-4 flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search featured places..." className="vq-input pl-9" />
            </div>
            <select
              defaultValue=""
              onChange={(e) => {
                const found = allCountries.find((c) => c.iso2 === e.target.value)
                if (found) openCountry(found)
              }}
              className="vq-input w-auto max-w-[240px]"
            >
              <option value="">Jump to ANY of 195 Countries →</option>
              {allCountries.map((c) => <option key={c.iso2} value={c.iso2}>{c.name} ({c.iso2})</option>)}
            </select>
            <button onClick={() => { const india = allCountries.find((c) => c.iso2 === 'IN'); if (india) openCountry(india) }} className="vq-btn-primary text-xs">
              Explore India States →
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {filteredDests.map(renderCuratedCard)}
          </div>
        </div>
      )}

      {view === 'browse' && tab === 'countries' && (
        <div className="vq-card p-5 space-y-4">
          <div className="flex flex-wrap gap-3 items-center">
            <input value={countrySearch} onChange={(e) => setCountrySearch(e.target.value)} placeholder="Search all 195 countries by name, capital or ISO..." className="vq-input flex-1 min-w-[200px]" />
            <select value={countryCont} onChange={(e) => setCountryCont(e.target.value)} className="vq-input w-auto">
              <option value="">All Continents</option>
              {['Africa', 'Asia', 'Europe', 'North America', 'South America', 'Oceania'].map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <p className="text-xs text-slate-500">Click ANY country to browse its <strong>States / Regions with photos</strong> → <strong>Districts / Cities</strong> → <strong>Every Place to Visit</strong>.</p>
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
                  <tr key={c.iso2} onClick={() => openCountry(c)} className="cursor-pointer hover:bg-turquoise-500/10 transition">
                    <td className="py-2.5 pr-3 font-mono font-bold text-ocean-600 dark:text-turquoise-400">{c.iso2}</td>
                    <td className="py-2.5 pr-3 font-semibold text-navy-900 dark:text-white">{c.name}</td>
                    <td className="py-2.5 pr-3 text-slate-500">{c.continent}</td>
                    <td className="py-2.5 pr-3">{c.capital}</td>
                    <td className="py-2.5 pr-3 font-mono">{c.currencyCode}</td>
                    <td className="py-2.5 pr-3 font-bold">{c.safetyIndex}/100</td>
                    <td className="py-2.5 text-right">
                      <span className="inline-flex items-center gap-1 rounded-lg bg-ocean-600/10 text-ocean-700 dark:text-turquoise-300 px-2.5 py-1 text-[11px] font-bold">
                        Open States →
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {view === 'browse' && tab === 'india' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-slate-500">
              Click ANY State or UT (e.g., <strong>Maharashtra</strong>) to see <strong>ALL its districts with images</strong> (including Nashik, Pune, Mumbai, etc.) and every GPS-verified attraction inside!
            </p>
            {loadingIndia && (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ocean-600 dark:text-turquoise-400">
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> Loading state photos...
              </span>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {indiaRegions.map((r) => (
              <div
                key={r.name}
                onClick={() => {
                  const india = allCountries.find((c) => c.iso2 === 'IN') || { iso2: 'IN', name: 'India', continent: 'Asia', capital: 'New Delhi', currencyCode: 'INR', primaryLanguage: 'Hindi / English', safetyIndex: 76 }
                  openRegion(r, india)
                }}
                className="vq-card overflow-hidden cursor-pointer group hover:shadow-elevated hover:border-turquoise-400 transition flex flex-col"
              >
                <div className="relative h-44 overflow-hidden">
                  <SafeImage src={r.imageUrl} alt={r.name} fallbackLabel={r.name} />
                  <div className="absolute inset-0 bg-gradient-to-t from-navy-950/85 via-navy-950/20 to-transparent" />
                  <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-1.5">
                    <span className="vq-badge bg-navy-900/80 backdrop-blur text-white text-[10px]">
                      {r.regionType.replace('_', ' ')}
                    </span>
                    {r.districtCount > 0 && (
                      <span className="vq-badge bg-turquoise-500 text-white text-[10px]">
                        {r.districtCount} Districts
                      </span>
                    )}
                  </div>
                  <div className="absolute bottom-3 left-3 right-3 text-white">
                    <h3 className="font-extrabold text-base leading-tight drop-shadow">{r.name}</h3>
                    <p className="text-[11px] text-sky-100/90">Capital: {r.capitalCity || '—'} · <span className="font-mono">{r.code}</span></p>
                  </div>
                </div>
                <div className="p-3.5 flex-1 flex flex-col justify-between gap-2">
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div><p className="text-[10px] text-slate-400">Arrivals</p><p className="font-bold">{((r.touristArrivalsAnnual || 0) / 1_000_000).toFixed(2)}M</p></div>
                    <div><p className="text-[10px] text-slate-400">Infra</p><p className="font-bold">{r.infrastructureScore ?? 75}/100</p></div>
                    <div className="text-right"><p className="text-[10px] text-slate-400">Growth</p><p className="font-bold text-emerald-600">+{r.growthRatePct ?? 0}%</p></div>
                  </div>
                  <p className="pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] font-bold text-ocean-600 dark:text-turquoise-400 flex items-center justify-end gap-1">
                    Explore Districts &amp; Places →
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Curated Destination Detail Modal */}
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
                  <p className="font-bold text-sm mt-0.5">{selected.weatherTempC != null ? `${selected.weatherTempC}°C · ${selected.weatherCondition}` : 'Sync to update'}</p>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-3.5">
                  <p className="font-bold text-navy-900 dark:text-white mb-1">Top Attractions</p>
                  <p className="text-slate-600 dark:text-slate-300">{selected.attractions}</p>
                </div>
                <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-3.5 space-y-1">
                  <p className="font-bold text-navy-900 dark:text-white flex items-center gap-1"><Phone className="h-3.5 w-3.5 text-rose-500" /> Emergency &amp; Info</p>
                  <p>Police: <strong>{selected.emergencyPolice}</strong> · Ambulance: <strong>{selected.emergencyAmbulance}</strong></p>
                  <p>Language: {selected.localLanguage} · Currency: {selected.currencyCode}</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button onClick={() => navigate(`/bookings?destinationId=${selected.id}`)} className="vq-btn-primary text-xs"><CalendarCheck className="h-4 w-4" /> Book Trip</button>
                <button onClick={() => navigate(`/planner?destinationId=${selected.id}`)} className="vq-btn-secondary text-xs"><Sparkles className="h-4 w-4 text-turquoise-500" /> AI Itinerary</button>
                <button onClick={() => runRiskAnalysis(selected.id)} className="vq-btn-secondary text-xs"><AlertTriangle className="h-4 w-4 text-amber-500" /> Travel Risk</button>
                <button onClick={() => toggleFav(selected.id)} className="vq-btn-secondary text-xs"><Heart className={`h-4 w-4 ${selected.favorited ? 'fill-rose-500 text-rose-500' : ''}`} /> {selected.favorited ? 'Saved' : 'Save'}</button>
              </div>
              {riskData && (
                <div className="rounded-xl border border-amber-300/60 bg-amber-50/70 dark:bg-amber-950/30 p-4 text-xs space-y-1.5">
                  <div className="flex items-center justify-between"><span className="font-bold text-sm">AI Risk: {riskData.riskLevel} ({riskData.riskScore}/100)</span><StatusBadge status={riskData.riskLevel} /></div>
                  <p>{riskData.safetyNotes}</p>
                </div>
              )}
              <div className="pt-3 border-t border-slate-200 dark:border-slate-700 space-y-3">
                <h4 className="font-bold text-sm">Traveler Reviews ({selected.reviewCount})</h4>
                {(selected.reviews || []).map((r) => (
                  <div key={r.id} className="rounded-xl bg-slate-50 dark:bg-navy-800/60 p-3 text-xs">
                    <div className="flex justify-between"><strong>{r.title}</strong><span className="text-amber-500">{'★'.repeat(r.rating)}</span></div>
                    <p className="mt-1">{r.comment}</p>
                  </div>
                ))}
                <form onSubmit={submitReview} className="grid grid-cols-1 sm:grid-cols-3 gap-2">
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
