import React, { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Sparkles, Users, Wallet, CheckCircle2, Circle, Plus, Trash2, Leaf, Globe2 } from 'lucide-react'
import api from '../../api/client'
import { useCurrency } from '../../context/CurrencyContext'
import { StatusBadge } from '../../components/ui/Common'
import type { Destination } from '../../types'

export default function TripPlannerPage() {
  const { format } = useCurrency()
  const [params] = useSearchParams()
  const [itineraries, setItineraries] = useState<any[]>([])
  const [expenses, setExpenses] = useState<any[]>([])
  const [destinations, setDestinations] = useState<Destination[]>([])
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [genMsg, setGenMsg] = useState('')
  const [generating, setGenerating] = useState(false)

  const [genForm, setGenForm] = useState({
    destinationId: params.get('destinationId') || '',
    days: 5,
    travelers: 2,
    travelStyle: 'BALANCED',
    budgetUsd: 1600,
    multiCountryCodes: '',
    isGroupTrip: true,
  })

  const [collabForm, setCollabForm] = useState({ memberName: '', memberEmail: '' })
  const [expForm, setExpForm] = useState({ category: 'HOTEL', description: '', amountUsd: 120, paidBy: '' })

  const load = async () => {
    const [it, ex, d] = await Promise.all([api.get('/itineraries'), api.get('/expenses'), api.get('/destinations')])
    setItineraries(it.data)
    setExpenses(ex.data)
    setDestinations(d.data)
    if (!genForm.destinationId && d.data.length) setGenForm((f) => ({ ...f, destinationId: String(d.data[0].id) }))
    if (!selectedId && it.data.length) setSelectedId(it.data[0].id)
  }

  useEffect(() => { load() }, [])

  const generateTrip = async (e: React.FormEvent) => {
    e.preventDefault()
    setGenerating(true)
    setGenMsg('')
    try {
      const { data } = await api.post('/ai/trip-generator', {
        ...genForm,
        destinationId: Number(genForm.destinationId),
        days: Number(genForm.days),
        travelers: Number(genForm.travelers),
        budgetUsd: Number(genForm.budgetUsd),
      })
      setGenMsg(`${data.title} saved! ${data.budgetAdvice} (Eco Score ${data.ecoScore}/100, ~${data.carbonEstimateKg} kg CO₂)`)
      await load()
      setSelectedId(data.itineraryId)
    } finally {
      setGenerating(false)
    }
  }

  const active = itineraries.find((i) => i.id === selectedId) || itineraries[0]

  const toggleItem = async (itemId: number) => {
    await api.patch(`/itinerary-items/${itemId}/toggle`)
    load()
  }

  const addCollab = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!active) return
    await api.post(`/itineraries/${active.id}/collaborators`, collabForm)
    setCollabForm({ memberName: '', memberEmail: '' })
    load()
  }

  const toggleSettle = async (collabId: number) => {
    await api.patch(`/collaborators/${collabId}/settle`)
    load()
  }

  const addExpense = async (e: React.FormEvent) => {
    e.preventDefault()
    await api.post('/expenses', { ...expForm, amountUsd: Number(expForm.amountUsd), itineraryId: active?.id })
    setExpForm({ category: 'FOOD', description: '', amountUsd: 50, paidBy: '' })
    load()
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-navy-900 dark:text-white">AI Smart Trip Generator &amp; Group Planner</h1>
        <p className="text-sm text-slate-500">Auto-build day-by-day itineraries, optimize budgets, collaborate with friends &amp; track carbon footprint.</p>
      </div>

      {/* AI Trip Generator Card */}
      <form onSubmit={generateTrip} className="vq-card p-5 border-l-4 border-l-turquoise-500 space-y-4">
        <div className="flex items-center gap-2">
          <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-navy-900 to-turquoise-500 text-white flex items-center justify-center">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <h3 className="font-bold text-navy-900 dark:text-white">Generate Instant Multi-Day Itinerary</h3>
            <p className="text-xs text-slate-500">Saved directly to your account with cost optimization &amp; eco impact estimate.</p>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <select className="vq-input lg:col-span-2" value={genForm.destinationId} onChange={(e) => setGenForm({ ...genForm, destinationId: e.target.value })}>
            {destinations.map((d) => <option key={d.id} value={d.id}>{d.name} ({d.countryName})</option>)}
          </select>
          <input type="number" min={2} max={14} className="vq-input" placeholder="Days" value={genForm.days} onChange={(e) => setGenForm({ ...genForm, days: Number(e.target.value) })} />
          <input type="number" min={1} max={12} className="vq-input" placeholder="Travelers" value={genForm.travelers} onChange={(e) => setGenForm({ ...genForm, travelers: Number(e.target.value) })} />
          <select className="vq-input" value={genForm.travelStyle} onChange={(e) => setGenForm({ ...genForm, travelStyle: e.target.value })}>
            {['BUDGET', 'BALANCED', 'ECO', 'PREMIUM', 'LUXURY'].map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <input type="number" className="vq-input" placeholder="Target Budget USD" value={genForm.budgetUsd} onChange={(e) => setGenForm({ ...genForm, budgetUsd: Number(e.target.value) })} />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-4 text-xs">
            <input placeholder="Multi-country codes (e.g. FR,CH,IT)" className="vq-input text-xs w-60" value={genForm.multiCountryCodes} onChange={(e) => setGenForm({ ...genForm, multiCountryCodes: e.target.value })} />
            <label className="inline-flex items-center gap-1.5 font-semibold cursor-pointer">
              <input type="checkbox" checked={genForm.isGroupTrip} onChange={(e) => setGenForm({ ...genForm, isGroupTrip: e.target.checked })} className="accent-ocean-600" /> Group Trip Collaboration
            </label>
          </div>
          <button disabled={generating} type="submit" className="vq-btn-primary text-xs">
            <Sparkles className="h-4 w-4" /> {generating ? 'Generating...' : 'Generate & Save Itinerary'}
          </button>
        </div>
        {genMsg && (
          <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 px-4 py-2.5 text-xs text-emerald-800 dark:text-emerald-200">
            <Leaf className="inline h-3.5 w-3.5 mr-1" /> {genMsg}
          </div>
        )}
      </form>

      {/* Main Split View */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-4 space-y-3">
          <h3 className="font-bold text-sm uppercase tracking-wider text-slate-500">Your Itineraries ({itineraries.length})</h3>
          {itineraries.map((it) => (
            <div
              key={it.id}
              onClick={() => setSelectedId(it.id)}
              className={`vq-card p-4 cursor-pointer ${active?.id === it.id ? 'ring-2 ring-turquoise-500' : ''}`}
            >
              <div className="flex justify-between items-start gap-2">
                <div className="min-w-0">
                  <div className="flex gap-1.5 flex-wrap mb-1">
                    {it.aiGenerated && <span className="vq-badge bg-turquoise-500/15 text-turquoise-700 dark:text-turquoise-300">AI</span>}
                    {it.groupTrip && <span className="vq-badge bg-indigo-500/15 text-indigo-700 dark:text-indigo-300">GROUP</span>}
                  </div>
                  <h4 className="font-bold text-sm text-navy-900 dark:text-white truncate">{it.title}</h4>
                  <p className="text-xs text-slate-500">{it.startDate} → {it.endDate}</p>
                  {it.multiCountryCodes && <p className="text-[11px] font-mono text-ocean-600 dark:text-turquoise-400 mt-0.5"><Globe2 className="inline h-3 w-3 mr-1" />{it.multiCountryCodes}</p>}
                </div>
                <button
                  onClick={async (e) => { e.stopPropagation(); await api.delete(`/itineraries/${it.id}`); load() }}
                  className="text-slate-400 hover:text-rose-500"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-2 pt-2 border-t border-slate-100 dark:border-slate-800 flex justify-between text-xs">
                <span>Est: <strong>{format(it.estimatedCostUsd)}</strong></span>
                <span className="text-slate-500">Budget: {format(it.budgetUsd)}</span>
              </div>
            </div>
          ))}
        </div>

        {active && (
          <div className="lg:col-span-8 space-y-5">
            <div className="vq-card p-5 space-y-4">
              <div className="flex flex-wrap justify-between items-start gap-2">
                <div>
                  <h2 className="text-xl font-extrabold text-navy-900 dark:text-white">{active.title}</h2>
                  <p className="text-xs text-slate-500">Share Code: <code className="font-mono font-bold text-ocean-600 dark:text-turquoise-400">{active.shareCode}</code> · {active.travelersCount} travelers · Style: {active.travelStyle}</p>
                </div>
                <StatusBadge status={active.status} />
              </div>

              <div className="space-y-2">
                {(active.items || []).map((item: any) => (
                  <div
                    key={item.id}
                    onClick={() => toggleItem(item.id)}
                    className={`flex items-start gap-3 rounded-xl border border-slate-200 dark:border-slate-700 p-3 cursor-pointer transition ${item.completed ? 'opacity-60 bg-slate-50 dark:bg-navy-800/30' : 'hover:border-turquoise-400'}`}
                  >
                    {item.completed ? <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" /> : <Circle className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />}
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-navy-900 dark:text-white">
                        Day {item.dayNumber} · {item.timeSlot} — <span className={item.completed ? 'line-through' : ''}>{item.title}</span>
                      </p>
                      <p className="text-[11px] text-slate-500">{item.activityType} · {item.notes}</p>
                    </div>
                    <span className="text-xs font-bold text-ocean-600 dark:text-turquoise-400 whitespace-nowrap">{format(item.estimatedCostUsd)}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Group Trip Collaboration */}
            <div className="vq-card p-5 space-y-3">
              <h3 className="font-bold text-navy-900 dark:text-white flex items-center gap-2"><Users className="h-4 w-4 text-indigo-500" /> Group Trip Collaboration &amp; Equal Split</h3>
              <form onSubmit={addCollab} className="flex flex-wrap gap-2">
                <input required placeholder="Member name" className="vq-input text-xs flex-1 min-w-[140px]" value={collabForm.memberName} onChange={(e) => setCollabForm({ ...collabForm, memberName: e.target.value })} />
                <input required type="email" placeholder="Member email" className="vq-input text-xs flex-1 min-w-[160px]" value={collabForm.memberEmail} onChange={(e) => setCollabForm({ ...collabForm, memberEmail: e.target.value })} />
                <button type="submit" className="vq-btn-primary text-xs"><Plus className="h-3.5 w-3.5" /> Invite &amp; Split</button>
              </form>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {(active.collaborators || []).map((c: any) => (
                  <div key={c.id} className="rounded-xl border border-slate-200 dark:border-slate-700 p-3 text-xs flex justify-between items-center">
                    <div className="min-w-0">
                      <p className="font-semibold truncate">{c.memberName}</p>
                      <p className="text-[11px] text-slate-500">Share: <strong>{format(c.shareAmountUsd)}</strong></p>
                    </div>
                    <button onClick={() => toggleSettle(c.id)} className={`vq-badge ${c.settled ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                      {c.settled ? 'Settled' : 'Pending'}
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Expense Tracker */}
            <div className="vq-card p-5 space-y-3">
              <h3 className="font-bold text-navy-900 dark:text-white flex items-center gap-2"><Wallet className="h-4 w-4 text-teal-500" /> Trip Expense Tracker</h3>
              <form onSubmit={addExpense} className="grid grid-cols-1 sm:grid-cols-5 gap-2">
                <select className="vq-input text-xs" value={expForm.category} onChange={(e) => setExpForm({ ...expForm, category: e.target.value })}>
                  {['FLIGHT', 'HOTEL', 'FOOD', 'TRANSPORT', 'ACTIVITIES', 'SHOPPING', 'OTHER'].map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
                <input required placeholder="Description" className="vq-input text-xs sm:col-span-2" value={expForm.description} onChange={(e) => setExpForm({ ...expForm, description: e.target.value })} />
                <input required type="number" className="vq-input text-xs" placeholder="USD" value={expForm.amountUsd} onChange={(e) => setExpForm({ ...expForm, amountUsd: Number(e.target.value) })} />
                <button type="submit" className="vq-btn-primary text-xs">Add</button>
              </form>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {expenses.slice(0, 6).map((e) => (
                  <div key={e.id} className="py-2 flex justify-between items-center">
                    <span><strong className="text-ocean-600 dark:text-turquoise-400">[{e.category}]</strong> {e.description} · <span className="text-slate-400">{e.paidBy}</span></span>
                    <div className="flex items-center gap-2">
                      <strong>{format(e.amountUsd)}</strong>
                      <button onClick={async () => { await api.delete(`/expenses/${e.id}`); load() }} className="text-slate-400 hover:text-rose-500"><Trash2 className="h-3.5 w-3.5" /></button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
