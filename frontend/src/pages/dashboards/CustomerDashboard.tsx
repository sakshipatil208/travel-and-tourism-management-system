import React, { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts'
import {
  Compass, Heart, Wallet, Sparkles, CalendarCheck, Bot, MapPin, Leaf, ShieldCheck,
  ArrowRight, ChevronLeft, ChevronRight, Download, Globe2, Plane, Gem, Mountain,
  Umbrella, Landmark, Trees, Sun, Users, Send, Star, Ticket, Clock
} from 'lucide-react'
import api from '../../api/client'
import { useAuth } from '../../context/AuthContext'
import { useCurrency } from '../../context/CurrencyContext'
import { StatusBadge, SkeletonGrid } from '../../components/ui/Common'
import type { Booking, Destination } from '../../types'

const VIBES = [
  { id: 'ALL', label: 'For You', icon: Sparkles, color: 'from-ocean-600 to-turquoise-500' },
  { id: 'BEACH', label: 'Beaches', icon: Umbrella, color: 'from-cyan-500 to-sky-600' },
  { id: 'MOUNTAIN', label: 'Peaks', icon: Mountain, color: 'from-indigo-600 to-ocean-600' },
  { id: 'ISLAND', label: 'Islands', icon: Sun, color: 'from-teal-500 to-emerald-500' },
  { id: 'HERITAGE', label: 'Heritage', icon: Landmark, color: 'from-amber-500 to-orange-600' },
  { id: 'WILDLIFE', label: 'Wildlife', icon: Trees, color: 'from-emerald-600 to-green-700' },
  { id: 'HIDDEN_GEM', label: 'Hidden Gems', icon: Gem, color: 'from-fuchsia-600 to-indigo-600' },
]

const EXP_COLORS = ['#0F52BA', '#00B8D9', '#14B8A6', '#6366F1', '#F59E0B', '#EC4899']

export default function CustomerDashboard() {
  const { user } = useAuth()
  const { format } = useCurrency()
  const navigate = useNavigate()

  const [bookings, setBookings] = useState<Booking[]>([])
  const [favorites, setFavorites] = useState<Destination[]>([])
  const [destinations, setDestinations] = useState<Destination[]>([])
  const [recs, setRecs] = useState<any[]>([])
  const [expenses, setExpenses] = useState<any[]>([])
  const [documents, setDocuments] = useState<any[]>([])
  const [itineraries, setItineraries] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  const [activeSlide, setActiveSlide] = useState(0)
  const [vibe, setVibe] = useState('ALL')
  const [aiPrompt, setAiPrompt] = useState('')

  const loadData = async () => {
    try {
      const results = await Promise.allSettled([
        api.get('/bookings'),
        api.get('/favorites'),
        api.get('/destinations'),
        api.get(`/ai/recommendations/destinations?interests=${encodeURIComponent(user?.travelInterests || 'beach,heritage,mountain')}`),
        api.get('/expenses'),
        api.get('/wallet/documents'),
        api.get('/itineraries'),
      ])
      const val = (i: number) => (results[i].status === 'fulfilled' ? (results[i] as PromiseFulfilledResult<any>).value.data : [])
      setBookings(val(0))
      setFavorites(val(1))
      setDestinations(val(2))
      setRecs(val(3))
      setExpenses(val(4))
      setDocuments(val(5))
      setItineraries(val(6))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadData() }, [user])

  const heroSlides = useMemo(() => {
    const featured = destinations.filter((d) => d.featured && d.imageUrl)
    return featured.length ? featured.slice(0, 5) : destinations.slice(0, 5)
  }, [destinations])

  useEffect(() => {
    if (heroSlides.length < 2) return
    const timer = setInterval(() => setActiveSlide((s) => (s + 1) % heroSlides.length), 6500)
    return () => clearInterval(timer)
  }, [heroSlides.length])

  const showcaseList = useMemo(() => {
    if (vibe === 'ALL') return recs.slice(0, 8)
    if (vibe === 'HIDDEN_GEM') return destinations.filter((d) => d.hiddenGem).slice(0, 8)
    return destinations.filter((d) => d.category === vibe).slice(0, 8)
  }, [vibe, recs, destinations])

  const toggleFav = async (destId: number, e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    const { data } = await api.post(`/favorites/${destId}/toggle`)
    setDestinations((prev) => prev.map((d) => (d.id === destId ? { ...d, favorited: data.favorited } : d)))
    const favRes = await api.get('/favorites')
    setFavorites(favRes.data)
  }

  const isFavorited = (id: number) => favorites.some((f) => f.id === id)

  const downloadVoucher = async (b: Booking) => {
    const res = await api.get(`/bookings/${b.id}/voucher.pdf`, { responseType: 'blob' })
    const url = URL.createObjectURL(res.data)
    const a = document.createElement('a')
    a.href = url
    a.download = `VoyageIQ-Voucher-${b.bookingRef}.pdf`
    a.click()
    URL.revokeObjectURL(url)
  }

  const submitAiPrompt = (e: React.FormEvent) => {
    e.preventDefault()
    if (!aiPrompt.trim()) {
      navigate('/ai')
      return
    }
    navigate(`/ai?prompt=${encodeURIComponent(aiPrompt.trim())}`)
  }

  if (loading) return <SkeletonGrid count={4} />

  const slide = heroSlides[activeSlide]
  const totalSpent = expenses.reduce((s, e) => s + Number(e.amountUsd || 0), 0)
  const activeBookings = bookings.filter((b) => ['CONFIRMED', 'CHECKED_IN', 'PENDING'].includes(b.status))
  const nextTrip = activeBookings[0]
  const validDocs = documents.filter((d) => d.status === 'VALID').length
  const readinessPct = Math.min(
    100,
    (validDocs >= 2 ? 40 : validDocs * 20) +
    (activeBookings.length > 0 ? 35 : 0) +
    (itineraries.length > 0 ? 25 : 0)
  )
  const avgEco = favorites.length
    ? Math.round(favorites.reduce((s, f) => s + Number(f.ecoScore || 0), 0) / favorites.length)
    : Math.round(recs.slice(0, 4).reduce((s, r) => s + Number(r.ecoScore || 0), 0) / Math.max(1, Math.min(4, recs.length)))

  const expenseByCat = Object.entries(
    expenses.reduce((acc: Record<string, number>, e) => {
      acc[e.category] = (acc[e.category] || 0) + Number(e.amountUsd || 0)
      return acc
    }, {})
  ).map(([name, value]) => ({ name, value }))

  const favIds = new Set(favorites.map((f) => f.id))
  const ringRadius = 38
  const ringCircumference = 2 * Math.PI * ringRadius
  const ringOffset = ringCircumference * (1 - readinessPct / 100)

  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'

  return (
    <div className="space-y-6 pb-8">
      {/* 1. CINEMATIC HERO CAROUSEL + AI DREAM TRIP BAR */}
      <div className="relative rounded-[28px] overflow-hidden shadow-elevated min-h-[370px] lg:min-h-[410px] flex flex-col justify-between">
        <AnimatePresence mode="wait">
          {slide && (
            <motion.img
              key={slide.id}
              src={slide.imageUrl}
              alt={slide.name}
              initial={{ opacity: 0.35, scale: 1.06 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0.35 }}
              transition={{ duration: 0.75, ease: 'easeOut' }}
              className="absolute inset-0 w-full h-full object-cover"
            />
          )}
        </AnimatePresence>

        {/* Rich cinematic gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-r from-navy-950/92 via-navy-900/68 to-navy-950/35" />
        <div className="absolute inset-0 bg-gradient-to-t from-navy-950/90 via-transparent to-navy-950/30" />

        {/* Top bar inside hero */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 p-6 lg:p-8">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/15 backdrop-blur-md border border-white/25 px-3.5 py-1.5 text-xs font-semibold text-white">
            <Sparkles className="h-3.5 w-3.5 text-turquoise-300" />
            {greeting}, {user?.fullName?.split(' ')[0]} · Hunter — Hunt Your Next Horizon.
          </div>

          {slide && (
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-navy-950/60 backdrop-blur-md border border-white/20 px-3 py-1 text-[11px] font-semibold text-white flex items-center gap-1.5">
                <MapPin className="h-3 w-3 text-turquoise-300" /> {slide.city}, {slide.countryName}
              </span>
              <span className="rounded-full bg-emerald-500/25 backdrop-blur-md border border-emerald-300/40 px-3 py-1 text-[11px] font-bold text-emerald-100 flex items-center gap-1">
                <Leaf className="h-3 w-3" /> Eco {slide.ecoScore}
              </span>
            </div>
          )}
        </div>

        {/* Center / Bottom Hero Content */}
        <div className="relative z-10 p-6 lg:p-8 pt-2 grid lg:grid-cols-12 gap-6 items-end">
          <div className="lg:col-span-8 space-y-4">
            <AnimatePresence mode="wait">
              <motion.div
                key={slide?.id || 'default'}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.4 }}
              >
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-turquoise-300">
                  Featured Spotlight · {slide?.bestSeason || 'Year-Round'}
                </p>
                <h1 className="mt-1 text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-white leading-[1.08]">
                  {slide?.name || 'Discover Your Next Escape'}
                </h1>
                <p className="mt-2.5 max-w-2xl text-sm text-sky-100/90 line-clamp-2">
                  {slide?.description || 'Curated international & domestic journeys powered by live intelligence, transparent budgets, and effortless digital vouchers.'}
                </p>
              </motion.div>
            </AnimatePresence>

            {/* Interactive AI Dream Trip Prompt Bar */}
            <form onSubmit={submitAiPrompt} className="max-w-2xl">
              <div className="flex items-center gap-2 rounded-2xl bg-white/95 dark:bg-navy-900/95 backdrop-blur-xl p-2 shadow-2xl border border-white/40">
                <div className="h-10 w-10 shrink-0 rounded-xl bg-gradient-to-br from-ocean-600 to-turquoise-500 text-white flex items-center justify-center">
                  <Bot className="h-5 w-5" />
                </div>
                <input
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  placeholder="Ask AI: 'Plan a 5-day eco-friendly trip to Kyoto under $1,800'..."
                  className="flex-1 bg-transparent text-sm text-navy-900 dark:text-white placeholder:text-slate-400 focus:outline-none px-1.5"
                />
                <button type="submit" className="vq-btn-primary rounded-xl px-4 py-2.5 text-xs shrink-0">
                  <Send className="h-3.5 w-3.5" /> Plan with AI
                </button>
              </div>
            </form>

            {/* Hero Actions & Carousel Controls */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              {slide && (
                <>
                  <Link
                    to={`/planner?destinationId=${slide.id}`}
                    className="inline-flex items-center gap-2 rounded-xl bg-white text-navy-900 px-4 py-2 text-xs font-bold hover:bg-turquoise-50 transition shadow"
                  >
                    <Compass className="h-4 w-4 text-ocean-600" /> Craft {slide.idealDays}-Day Itinerary
                  </Link>
                  <Link
                    to={`/bookings?destinationId=${slide.id}`}
                    className="inline-flex items-center gap-2 rounded-xl bg-white/15 backdrop-blur border border-white/30 text-white px-4 py-2 text-xs font-semibold hover:bg-white/25 transition"
                  >
                    From {format(slide.avgBudgetUsdPerDay)}/day <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </>
              )}

              <div className="flex items-center gap-2 ml-auto">
                <button
                  onClick={() => setActiveSlide((s) => (s - 1 + heroSlides.length) % Math.max(1, heroSlides.length))}
                  className="h-8 w-8 rounded-full bg-white/15 hover:bg-white/30 backdrop-blur text-white flex items-center justify-center transition"
                  aria-label="Previous destination"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <div className="flex gap-1.5">
                  {heroSlides.map((s, idx) => (
                    <button
                      key={s.id}
                      onClick={() => setActiveSlide(idx)}
                      className={`h-2 rounded-full transition-all ${idx === activeSlide ? 'w-6 bg-turquoise-400' : 'w-2 bg-white/45 hover:bg-white/75'}`}
                      aria-label={`Show ${s.name}`}
                    />
                  ))}
                </div>
                <button
                  onClick={() => setActiveSlide((s) => (s + 1) % Math.max(1, heroSlides.length))}
                  className="h-8 w-8 rounded-full bg-white/15 hover:bg-white/30 backdrop-blur text-white flex items-center justify-center transition"
                  aria-label="Next destination"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Floating Spotlight Glass Stat Card */}
          <div className="hidden lg:block lg:col-span-4">
            <div className="rounded-2xl bg-white/12 backdrop-blur-xl border border-white/25 p-5 text-white space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-turquoise-200">Your Travel Pulse</span>
                <span className="vq-badge bg-emerald-400/20 text-emerald-100 border border-emerald-300/30">Ready {readinessPct}%</span>
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl bg-navy-950/40 p-3">
                  <p className="text-sky-200/75 text-[10px] uppercase">Upcoming Trips</p>
                  <p className="text-2xl font-extrabold mt-0.5">{activeBookings.length}</p>
                </div>
                <div className="rounded-xl bg-navy-950/40 p-3">
                  <p className="text-sky-200/75 text-[10px] uppercase">Wishlist Eco Avg</p>
                  <p className="text-2xl font-extrabold mt-0.5 text-emerald-300">{avgEco}<span className="text-xs font-semibold text-white/70">/100</span></p>
                </div>
              </div>
              <p className="text-[11px] text-sky-100/85">
                {nextTrip ? `Next departure: ${nextTrip.destinationName} on ${nextTrip.startDate}` : 'Pick a destination below to build your next adventure.'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 2. QUICK ACTION LAUNCHPAD */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { to: '/map', title: 'Interactive World Map', sub: 'Pin & chain multi-country routes', icon: Globe2, grad: 'from-ocean-600 to-cyan-500' },
          { to: '/planner', title: 'AI Trip Generator', sub: 'Auto-build day-by-day plans', icon: Sparkles, grad: 'from-indigo-600 to-ocean-600' },
          { to: '/planner', title: 'Group Expense Split', sub: 'Plan & split with friends', icon: Users, grad: 'from-teal-600 to-emerald-500' },
          { to: '/wallet', title: 'Digital Travel Wallet', sub: `${validDocs} verified docs & SOS`, icon: Wallet, grad: 'from-navy-900 to-ocean-700' },
        ].map((q, idx) => (
          <motion.div key={q.title} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.05 }}>
            <Link to={q.to} className="vq-card p-4 flex items-center gap-3.5 group hover:shadow-elevated hover:-translate-y-0.5 transition">
              <div className={`h-11 w-11 shrink-0 rounded-xl bg-gradient-to-br ${q.grad} text-white flex items-center justify-center shadow-sm group-hover:scale-105 transition`}>
                <q.icon className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="font-bold text-sm text-navy-900 dark:text-white truncate">{q.title}</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{q.sub}</p>
              </div>
            </Link>
          </motion.div>
        ))}
      </div>

      {/* 3. UPCOMING BOARDING PASS + TRIP READINESS RING + SPENDING BREAKDOWN */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Boarding Pass Style Upcoming Trip */}
        <div className="lg:col-span-6 vq-card overflow-hidden flex flex-col">
          <div className="bg-gradient-to-r from-navy-900 via-ocean-700 to-turquoise-600 px-5 py-3 flex items-center justify-between text-white">
            <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider">
              <Plane className="h-4 w-4 text-turquoise-300" /> Next Journey Pass
            </span>
            {nextTrip && <span className="font-mono text-xs font-bold bg-white/15 px-2.5 py-0.5 rounded-full">{nextTrip.bookingRef}</span>}
          </div>

          {nextTrip ? (
            <div className="p-5 flex-1 flex flex-col justify-between gap-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] uppercase tracking-wider font-semibold text-ocean-600 dark:text-turquoise-400">{nextTrip.bookingType} · {nextTrip.travelScope}</p>
                  <h3 className="text-xl font-extrabold text-navy-900 dark:text-white mt-0.5">{nextTrip.itemTitle}</h3>
                  <p className="text-xs text-slate-500 flex items-center gap-1 mt-1"><MapPin className="h-3.5 w-3.5" /> {nextTrip.destinationName}, {nextTrip.countryName}</p>
                </div>
                <StatusBadge status={nextTrip.status} />
              </div>

              {/* Ticket divider with notches */}
              <div className="relative border-t-2 border-dashed border-slate-200 dark:border-slate-700 my-1">
                <span className="absolute -left-8 -top-3 h-6 w-6 rounded-full bg-[#F4F8FB] dark:bg-navy-950" />
                <span className="absolute -right-8 -top-3 h-6 w-6 rounded-full bg-[#F4F8FB] dark:bg-navy-950" />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div><p className="text-[10px] uppercase text-slate-400">Check-in / Start</p><p className="font-bold text-navy-900 dark:text-white mt-0.5">{nextTrip.startDate}</p></div>
                <div><p className="text-[10px] uppercase text-slate-400">Return / End</p><p className="font-bold text-navy-900 dark:text-white mt-0.5">{nextTrip.endDate}</p></div>
                <div><p className="text-[10px] uppercase text-slate-400">Travelers</p><p className="font-bold text-navy-900 dark:text-white mt-0.5">{nextTrip.travelersCount} Guests</p></div>
                <div><p className="text-[10px] uppercase text-slate-400">Voucher</p><p className="font-mono font-bold text-ocean-600 dark:text-turquoise-400 mt-0.5">{nextTrip.voucherCode}</p></div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                <span className="text-sm font-extrabold text-navy-900 dark:text-white">
                  {format(nextTrip.totalAmountUsd)} <span className="text-[11px] font-medium text-slate-400">({nextTrip.providerMode.replace('_', ' ')})</span>
                </span>
                <div className="flex gap-2">
                  <button onClick={() => downloadVoucher(nextTrip)} className="vq-btn-secondary text-xs py-1.5 px-3">
                    <Download className="h-3.5 w-3.5" /> PDF Voucher
                  </button>
                  <Link to="/bookings" className="vq-btn-primary text-xs py-1.5 px-3">
                    Manage
                  </Link>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-8 text-center flex-1 flex flex-col items-center justify-center">
              <Ticket className="h-10 w-10 text-turquoise-500 mb-2" />
              <h4 className="font-bold text-navy-900 dark:text-white">No Upcoming Journeys Yet</h4>
              <p className="text-xs text-slate-500 mt-1 max-w-xs">Reserve a curated package, hotel, or tour to see your interactive digital boarding pass here.</p>
              <Link to="/bookings" className="vq-btn-primary text-xs mt-4">Explore Bookings</Link>
            </div>
          )}
        </div>

        {/* Trip Readiness Ring */}
        <div className="lg:col-span-3 vq-card p-5 flex flex-col justify-between">
          <div>
            <h3 className="font-bold text-navy-900 dark:text-white text-sm">Travel Readiness</h3>
            <p className="text-xs text-slate-500">Live checklist from your vault &amp; trips</p>
          </div>
          <div className="flex items-center justify-center my-3 relative">
            <svg width="104" height="104" className="-rotate-90">
              <circle cx="52" cy="52" r={ringRadius} stroke="currentColor" strokeWidth="9" className="text-slate-100 dark:text-navy-800" fill="none" />
              <circle
                cx="52" cy="52" r={ringRadius}
                stroke="url(#readyGrad)" strokeWidth="9" strokeLinecap="round" fill="none"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringOffset}
                className="transition-all duration-700"
              />
              <defs>
                <linearGradient id="readyGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#0F52BA" />
                  <stop offset="100%" stopColor="#00B8D9" />
                </linearGradient>
              </defs>
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl font-extrabold text-navy-900 dark:text-white">{readinessPct}%</span>
              <span className="text-[10px] font-semibold uppercase text-slate-400">Ready</span>
            </div>
          </div>
          <div className="space-y-1.5 text-xs">
            <div className="flex justify-between"><span className="text-slate-500">Valid Wallet Docs</span><strong className="text-navy-900 dark:text-white">{validDocs} / {documents.length || 0}</strong></div>
            <div className="flex justify-between"><span className="text-slate-500">Planned Itineraries</span><strong className="text-navy-900 dark:text-white">{itineraries.length}</strong></div>
            <div className="flex justify-between"><span className="text-slate-500">Active Bookings</span><strong className="text-navy-900 dark:text-white">{activeBookings.length}</strong></div>
          </div>
        </div>

        {/* Expense Breakdown Donut */}
        <div className="lg:col-span-3 vq-card p-5 flex flex-col justify-between">
          <div>
            <h3 className="font-bold text-navy-900 dark:text-white text-sm">Spending Breakdown</h3>
            <p className="text-xs text-slate-500">Total tracked: <strong className="text-ocean-600 dark:text-turquoise-400">{format(totalSpent)}</strong></p>
          </div>
          {expenseByCat.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-6 text-xs text-slate-400">
              <Wallet className="h-8 w-8 mb-2 opacity-40" />
              Log expenses in Trip Planner to visualize spending.
            </div>
          ) : (
            <>
              <div className="h-32">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={expenseByCat} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={30} outerRadius={52} paddingAngle={4}>
                      {expenseByCat.map((_, i) => <Cell key={i} fill={EXP_COLORS[i % EXP_COLORS.length]} />)}
                    </Pie>
                    <Tooltip formatter={(val: any) => format(Number(val))} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] justify-center">
                {expenseByCat.slice(0, 4).map((e, i) => (
                  <span key={e.name} className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full" style={{ background: EXP_COLORS[i % EXP_COLORS.length] }} />
                    {e.name}
                  </span>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* 4. INTERACTIVE VIBE & MOOD EXPLORER */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-extrabold text-navy-900 dark:text-white tracking-tight">Explore by Travel Mood</h2>
            <p className="text-xs text-slate-500">Curated live from our global 42-destination catalog with instant wishlist sync.</p>
          </div>
          <Link to="/destinations" className="text-xs font-bold text-ocean-600 dark:text-turquoise-400 hover:underline inline-flex items-center gap-1">
            Browse all 195 countries <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* Vibe Pills */}
        <div className="flex gap-2 overflow-x-auto pb-1">
          {VIBES.map((v) => {
            const active = vibe === v.id
            return (
              <button
                key={v.id}
                onClick={() => setVibe(v.id)}
                className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold whitespace-nowrap transition border ${
                  active
                    ? `bg-gradient-to-r ${v.color} text-white border-transparent shadow-md scale-[1.02]`
                    : 'bg-white dark:bg-navy-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-turquoise-400'
                }`}
              >
                <v.icon className="h-3.5 w-3.5" /> {v.label}
              </button>
            )
          })}
        </div>

        {/* Rich Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {showcaseList.map((d: any, idx: number) => {
            const fav = favIds.has(d.id) || isFavorited(d.id)
            return (
              <motion.div
                key={d.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.04 }}
              >
                <Link
                  to={`/destinations?focus=${d.id}`}
                  className="vq-card overflow-hidden group hover:shadow-elevated hover:-translate-y-1 transition duration-300 flex flex-col h-full"
                >
                  <div className="relative h-48 overflow-hidden">
                    <img src={d.imageUrl} alt={d.name} className="w-full h-full object-cover group-hover:scale-110 transition duration-700" />
                    <div className="absolute inset-0 bg-gradient-to-t from-navy-950/70 via-transparent to-transparent" />

                    <div className="absolute top-3 left-3 flex gap-1.5">
                      {d.matchScorePct ? (
                        <span className="vq-badge bg-navy-950/80 backdrop-blur text-turquoise-300 border border-turquoise-400/30">
                          <Sparkles className="h-3 w-3" /> {d.matchScorePct}% Match
                        </span>
                      ) : (
                        <span className="vq-badge bg-navy-950/80 backdrop-blur text-white">
                          {d.category?.replace('_', ' ')}
                        </span>
                      )}
                    </div>

                    <button
                      onClick={(e) => toggleFav(d.id, e)}
                      className={`absolute top-3 right-3 h-8 w-8 rounded-full flex items-center justify-center backdrop-blur-md transition ${
                        fav ? 'bg-rose-500 text-white scale-110' : 'bg-white/85 text-slate-700 hover:bg-white hover:text-rose-500'
                      }`}
                      aria-label="Toggle favorite"
                    >
                      <Heart className={`h-4 w-4 ${fav ? 'fill-current' : ''}`} />
                    </button>

                    <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between text-white">
                      <div>
                        <p className="text-[11px] font-medium text-sky-100 flex items-center gap-1">
                          <MapPin className="h-3 w-3 text-turquoise-300" /> {d.country || d.countryName}
                        </p>
                        <h3 className="font-bold text-sm leading-tight line-clamp-1">{d.name}</h3>
                      </div>
                      <span className="rounded-lg bg-white/95 text-navy-900 px-2 py-1 text-[11px] font-extrabold shadow shrink-0">
                        {format(d.avgBudgetUsdPerDay)}/d
                      </span>
                    </div>
                  </div>

                  <div className="p-3.5 flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-300">
                    <span className="flex items-center gap-1 font-semibold"><ShieldCheck className="h-3.5 w-3.5 text-emerald-500" /> {d.safetyScore}</span>
                    <span className="flex items-center gap-1 font-semibold"><Leaf className="h-3.5 w-3.5 text-teal-500" /> Eco {d.ecoScore}</span>
                    <span className="flex items-center gap-1 font-bold text-amber-500"><Star className="h-3.5 w-3.5 fill-current" /> {d.rating}</span>
                  </div>
                </Link>
              </motion.div>
            )
          })}
        </div>
      </div>

      {/* 5. BOTTOM ROW: SAVED WISHLIST & RECENT BOOKING TIMELINE */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 vq-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-navy-900 dark:text-white flex items-center gap-2">
              <CalendarCheck className="h-4 w-4 text-ocean-600" /> Recent Reservations
            </h3>
            <Link to="/bookings" className="text-xs font-semibold text-ocean-600 dark:text-turquoise-400 hover:underline">View all ({bookings.length})</Link>
          </div>
          {bookings.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">No bookings yet. Your travel timeline will appear here.</p>
          ) : (
            <div className="space-y-2.5">
              {bookings.slice(0, 4).map((b) => (
                <div key={b.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/80 dark:border-slate-700/70 p-3.5 hover:border-turquoise-400 transition">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="h-10 w-10 rounded-xl bg-ocean-600/10 text-ocean-600 dark:text-turquoise-400 flex items-center justify-center shrink-0">
                      <Clock className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-sm text-navy-900 dark:text-white truncate">{b.itemTitle}</p>
                      <p className="text-[11px] text-slate-500">{b.bookingRef} · {b.startDate} → {b.endDate}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-right">
                      <p className="font-bold text-sm text-navy-900 dark:text-white">{format(b.totalAmountUsd)}</p>
                      <StatusBadge status={b.status} />
                    </div>
                    <button onClick={() => downloadVoucher(b)} className="p-2 rounded-lg bg-slate-100 dark:bg-navy-800 hover:bg-ocean-600 hover:text-white transition" title="Download PDF Voucher">
                      <Download className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 vq-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-navy-900 dark:text-white flex items-center gap-2">
              <Heart className="h-4 w-4 text-rose-500 fill-rose-500" /> Dream Wishlist ({favorites.length})
            </h3>
            <Link to="/destinations" className="text-xs font-semibold text-ocean-600 dark:text-turquoise-400 hover:underline">Add more</Link>
          </div>
          {favorites.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">Tap the heart on any destination above to build your dream list!</p>
          ) : (
            <div className="space-y-2.5">
              {favorites.slice(0, 4).map((f) => (
                <Link key={f.id} to={`/destinations?focus=${f.id}`} className="flex items-center gap-3 rounded-xl p-2 hover:bg-slate-50 dark:hover:bg-navy-800 transition group">
                  <img src={f.imageUrl} alt={f.name} className="h-14 w-20 rounded-xl object-cover shrink-0 group-hover:scale-105 transition" />
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-sm truncate text-navy-900 dark:text-white">{f.name}</p>
                    <p className="text-[11px] text-slate-500 truncate">{f.countryName} · Best: {f.bestSeason}</p>
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 mt-0.5"><Leaf className="h-3 w-3" /> Eco {f.ecoScore}/100</span>
                  </div>
                  <span className="text-xs font-extrabold text-ocean-600 dark:text-turquoise-400 shrink-0">{format(f.avgBudgetUsdPerDay)}/d</span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
