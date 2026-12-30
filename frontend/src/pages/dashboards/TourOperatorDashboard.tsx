import React, { useEffect, useState } from 'react'
import { Route as RouteIcon, Users, Clock, Plus, Send, Bus } from 'lucide-react'
import api from '../../api/client'
import { KpiCard, StatusBadge } from '../../components/ui/Common'
import { useCurrency } from '../../context/CurrencyContext'
import type { Destination, Tour } from '../../types'

export default function TourOperatorDashboard() {
  const { format } = useCurrency()
  const [tours, setTours] = useState<Tour[]>([])
  const [destinations, setDestinations] = useState<Destination[]>([])
  const [showNew, setShowNew] = useState(false)
  const [noteMap, setNoteMap] = useState<Record<number, string>>({})
  const [msg, setMsg] = useState('')
  const [form, setForm] = useState({
    title: '', destinationId: '', category: 'SIGHTSEEING', meetingPoint: '', durationHours: 4,
    capacity: 14, priceUsd: 65, guideName: '', guidePhone: '', transportVehicle: '',
  })

  const load = async () => {
    const [t, d] = await Promise.all([api.get('/tours'), api.get('/destinations')])
    setTours(t.data)
    setDestinations(d.data)
    if (!form.destinationId && d.data.length) setForm((f) => ({ ...f, destinationId: String(d.data[0].id) }))
  }

  useEffect(() => { load() }, [])

  const createTour = async (e: React.FormEvent) => {
    e.preventDefault()
    await api.post('/tours', form)
    setShowNew(false)
    setForm({ ...form, title: '', meetingPoint: '', guideName: '', transportVehicle: '' })
    load()
  }

  const pushScheduleUpdate = async (t: Tour, scheduleStatus: string) => {
    await api.patch(`/tours/${t.id}/schedule`, {
      scheduleStatus,
      note: noteMap[t.id] || `Schedule automatically updated to ${scheduleStatus}.`,
    })
    setMsg(`Updated "${t.title}" to ${scheduleStatus} and broadcast alert to travelers.`)
    load()
  }

  const totalCap = tours.reduce((s, t) => s + t.capacity, 0)
  const totalBooked = tours.reduce((s, t) => s + t.bookedCount, 0)

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-900 dark:text-white">Tour Operator Dispatch Hub</h1>
          <p className="text-sm text-slate-500">Schedules, guides, fleet assignments, capacity tracking &amp; automated traveler notifications.</p>
        </div>
        <button onClick={() => setShowNew((v) => !v)} className="vq-btn-primary text-xs">
          <Plus className="h-4 w-4" /> Schedule New Tour
        </button>
      </div>

      {msg && (
        <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-4 py-2.5 text-xs font-semibold text-emerald-800 dark:text-emerald-200 flex justify-between">
          <span>{msg}</span>
          <button onClick={() => setMsg('')}>×</button>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <KpiCard label="Active Schedules" value={tours.length} sublabel="Sightseeing & experiences" icon={RouteIcon} accent="from-sky-600 to-cyan-500" />
        <KpiCard label="Group Utilization" value={`${Math.round((totalBooked * 100) / Math.max(1, totalCap))}%`} sublabel={`${totalBooked} / ${totalCap} seats booked`} icon={Users} accent="from-ocean-600 to-indigo-600" />
        <KpiCard label="Assigned Vehicles" value={new Set(tours.map((t) => t.transportVehicle).filter(Boolean)).size} sublabel="Fleet ready" icon={Bus} accent="from-teal-600 to-turquoise-500" />
        <KpiCard label="Delayed / Alerts" value={tours.filter((t) => t.scheduleStatus === 'DELAYED').length} sublabel="Auto-notifies travelers" icon={Clock} accent="from-amber-500 to-orange-500" />
      </div>

      {showNew && (
        <form onSubmit={createTour} className="vq-card p-5 grid grid-cols-1 md:grid-cols-3 gap-3 border-2 border-sky-500/30">
          <input required placeholder="Tour Title" className="vq-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <select className="vq-input" value={form.destinationId} onChange={(e) => setForm({ ...form, destinationId: e.target.value })}>
            {destinations.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
          <select className="vq-input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
            {['SIGHTSEEING', 'HERITAGE', 'ADVENTURE', 'WILDLIFE', 'BOAT', 'CULTURAL', 'FOOD'].map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <input placeholder="Meeting Point" className="vq-input" value={form.meetingPoint} onChange={(e) => setForm({ ...form, meetingPoint: e.target.value })} />
          <input placeholder="Guide Name" className="vq-input" value={form.guideName} onChange={(e) => setForm({ ...form, guideName: e.target.value })} />
          <input placeholder="Transport Vehicle" className="vq-input" value={form.transportVehicle} onChange={(e) => setForm({ ...form, transportVehicle: e.target.value })} />
          <input type="number" placeholder="Capacity" className="vq-input" value={form.capacity} onChange={(e) => setForm({ ...form, capacity: Number(e.target.value) })} />
          <input type="number" placeholder="Price USD" className="vq-input" value={form.priceUsd} onChange={(e) => setForm({ ...form, priceUsd: Number(e.target.value) })} />
          <input type="number" placeholder="Duration (hrs)" className="vq-input" value={form.durationHours} onChange={(e) => setForm({ ...form, durationHours: Number(e.target.value) })} />
          <div className="md:col-span-3 flex justify-end gap-2">
            <button type="button" onClick={() => setShowNew(false)} className="vq-btn-secondary text-xs">Cancel</button>
            <button type="submit" className="vq-btn-primary text-xs">Create Schedule</button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {tours.map((t) => {
          const pct = Math.min(100, Math.round((t.bookedCount * 100) / Math.max(1, t.capacity)))
          return (
            <div key={t.id} className="vq-card p-5 space-y-3">
              <div className="flex flex-wrap justify-between items-start gap-2">
                <div>
                  <span className="vq-badge bg-ocean-600/10 text-ocean-700 dark:text-turquoise-400 mb-1">{t.category}</span>
                  <h3 className="font-bold text-navy-900 dark:text-white">{t.title}</h3>
                  <p className="text-xs text-slate-500">{t.destinationName}, {t.countryName} · {t.durationHours}h · {format(t.priceUsd)}/guest</p>
                </div>
                <StatusBadge status={t.scheduleStatus} />
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50 dark:bg-navy-800/60 rounded-xl p-3">
                <div><span className="text-slate-500">Guide:</span> <strong>{t.guideName}</strong></div>
                <div><span className="text-slate-500">Vehicle:</span> <strong>{t.transportVehicle}</strong></div>
                <div className="col-span-2"><span className="text-slate-500">Meeting:</span> {t.meetingPoint}</div>
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-500">Capacity</span>
                  <span className="font-bold">{t.bookedCount} / {t.capacity} ({pct}%)</span>
                </div>
                <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-ocean-600 to-turquoise-400" style={{ width: `${pct}%` }} />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <input
                  placeholder="Broadcast note to travelers..."
                  value={noteMap[t.id] || ''}
                  onChange={(e) => setNoteMap({ ...noteMap, [t.id]: e.target.value })}
                  className="vq-input text-xs py-1.5 flex-1 min-w-[160px]"
                />
                <button onClick={() => pushScheduleUpdate(t, 'SCHEDULED')} className="vq-btn-secondary text-[11px] py-1.5 px-2.5">On Time</button>
                <button onClick={() => pushScheduleUpdate(t, 'DELAYED')} className="rounded-lg bg-amber-500 text-white text-[11px] font-semibold px-2.5 py-1.5 hover:bg-amber-600">Delay</button>
                <button onClick={() => pushScheduleUpdate(t, 'IN_PROGRESS')} className="vq-btn-primary text-[11px] py-1.5 px-2.5"><Send className="h-3 w-3" /> Start</button>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
