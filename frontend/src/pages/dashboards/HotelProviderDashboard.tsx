import React, { useEffect, useState } from 'react'
import { Building2, BedDouble, DollarSign, Percent, Plus, CheckSquare } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'
import api from '../../api/client'
import { KpiCard, StatusBadge, AiInsightsPanel } from '../../components/ui/Common'
import { useCurrency } from '../../context/CurrencyContext'
import type { AiRecommendation, Booking, Destination, Hotel } from '../../types'

export default function HotelProviderDashboard() {
  const { format } = useCurrency()
  const [hotels, setHotels] = useState<Hotel[]>([])
  const [rooms, setRooms] = useState<any[]>([])
  const [selectedHotelId, setSelectedHotelId] = useState<number | null>(null)
  const [bookings, setBookings] = useState<Booking[]>([])
  const [destinations, setDestinations] = useState<Destination[]>([])
  const [insights, setInsights] = useState<AiRecommendation[]>([])
  const [showNew, setShowNew] = useState(false)
  const [form, setForm] = useState({ name: '', destinationId: '', starRating: 4, pricePerNightUsd: 175, totalRooms: 24, amenities: 'Pool, Spa, Free Wi-Fi' })

  const load = async () => {
    const [h, b, d, ai] = await Promise.all([
      api.get('/hotels'), api.get('/bookings'), api.get('/destinations'), api.get('/ai/decisions'),
    ])
    setHotels(h.data)
    setBookings(b.data)
    setDestinations(d.data)
    setInsights(ai.data)
    if (!form.destinationId && d.data.length) setForm((f) => ({ ...f, destinationId: String(d.data[0].id) }))
    const targetId = selectedHotelId || h.data[0]?.id
    if (targetId) {
      setSelectedHotelId(targetId)
      const r = await api.get(`/hotels/${targetId}/rooms`)
      setRooms(r.data)
    }
  }

  useEffect(() => { load() }, [])

  const selectHotel = async (id: number) => {
    setSelectedHotelId(id)
    const r = await api.get(`/hotels/${id}/rooms`)
    setRooms(r.data)
  }

  const updateRoom = async (roomId: number, availabilityStatus: string) => {
    await api.patch(`/rooms/${roomId}/status`, { availabilityStatus })
    if (selectedHotelId) selectHotel(selectedHotelId)
  }

  const adjustPrice = async (hotel: Hotel, delta: number) => {
    const nextPrice = Math.max(40, Number(hotel.pricePerNightUsd) + delta)
    await api.patch(`/hotels/${hotel.id}/pricing`, { pricePerNightUsd: nextPrice })
    load()
  }

  const updateBookingStatus = async (id: number, status: string) => {
    await api.patch(`/bookings/${id}/status`, { status })
    load()
  }

  const createHotel = async (e: React.FormEvent) => {
    e.preventDefault()
    await api.post('/hotels', form)
    setShowNew(false)
    setForm({ ...form, name: '' })
    load()
  }

  const totalRooms = hotels.reduce((s, h) => s + h.totalRooms, 0)
  const availRooms = hotels.reduce((s, h) => s + h.availableRooms, 0)
  const avgOcc = hotels.reduce((s, h) => s + Number(h.occupancyPct), 0) / Math.max(1, hotels.length)
  const rev = bookings.reduce((s, b) => s + (b.status !== 'CANCELLED' ? Number(b.totalAmountUsd) : 0), 0)

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-900 dark:text-white">Hotel &amp; Hospitality Operations</h1>
          <p className="text-sm text-slate-500">Room inventory, dynamic pricing, check-in / check-out workflow &amp; AI occupancy forecasts.</p>
        </div>
        <button onClick={() => setShowNew((v) => !v)} className="vq-btn-primary text-xs">
          <Plus className="h-4 w-4" /> Register Property
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <KpiCard label="Properties Managed" value={hotels.length} sublabel={`${totalRooms} total rooms`} icon={Building2} accent="from-teal-700 to-turquoise-500" />
        <KpiCard label="Rooms Available" value={availRooms} sublabel={`${totalRooms - availRooms} occupied / reserved`} icon={BedDouble} accent="from-ocean-600 to-indigo-600" />
        <KpiCard label="Average Occupancy" value={`${avgOcc.toFixed(1)}%`} sublabel="Live portfolio average" icon={Percent} accent="from-emerald-600 to-teal-500" />
        <KpiCard label="Room Revenue" value={format(rev)} sublabel={`${bookings.length} guest reservations`} icon={DollarSign} />
      </div>

      {showNew && (
        <form onSubmit={createHotel} className="vq-card p-5 grid grid-cols-1 md:grid-cols-3 gap-3 border-2 border-turquoise-500/30">
          <input required placeholder="Hotel Name" className="vq-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <select className="vq-input" value={form.destinationId} onChange={(e) => setForm({ ...form, destinationId: e.target.value })}>
            {destinations.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
          <input type="number" placeholder="Price/Night USD" className="vq-input" value={form.pricePerNightUsd} onChange={(e) => setForm({ ...form, pricePerNightUsd: Number(e.target.value) })} />
          <input type="number" placeholder="Total Rooms" className="vq-input" value={form.totalRooms} onChange={(e) => setForm({ ...form, totalRooms: Number(e.target.value) })} />
          <input placeholder="Amenities" className="vq-input md:col-span-2" value={form.amenities} onChange={(e) => setForm({ ...form, amenities: e.target.value })} />
          <div className="md:col-span-3 flex justify-end gap-2">
            <button type="button" onClick={() => setShowNew(false)} className="vq-btn-secondary text-xs">Cancel</button>
            <button type="submit" className="vq-btn-primary text-xs">Add Property</button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 vq-card p-5">
          <h3 className="font-bold text-navy-900 dark:text-white mb-3">Occupancy Rate by Property (%)</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={hotels}>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.15} />
                <XAxis dataKey="city" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="occupancyPct" name="Occupancy %" fill="#00B8D9" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="lg:col-span-5">
          <AiInsightsPanel
            items={insights}
            onReview={async (id, status) => { await api.patch(`/ai/decisions/${id}/review`, { status }); load() }}
            onGenerate={async () => { await api.post('/ai/decisions/generate'); load() }}
            title="AI Demand & Yield Advice"
          />
        </div>
      </div>

      {/* Properties + Dynamic Pricing */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {hotels.map((h) => (
          <div
            key={h.id}
            onClick={() => selectHotel(h.id)}
            className={`vq-card overflow-hidden cursor-pointer ${selectedHotelId === h.id ? 'ring-2 ring-turquoise-500' : ''}`}
          >
            <img src={h.imageUrl} alt={h.name} className="h-32 w-full object-cover" />
            <div className="p-4">
              <div className="flex justify-between items-start gap-2">
                <div>
                  <h4 className="font-bold text-sm text-navy-900 dark:text-white">{h.name}</h4>
                  <p className="text-xs text-slate-500">{h.city}, {h.countryName} · {h.starRating}★</p>
                </div>
                <span className="font-extrabold text-sm text-ocean-600 dark:text-turquoise-400">{format(h.pricePerNightUsd)}/nt</span>
              </div>
              <div className="mt-3 flex items-center justify-between text-xs">
                <span>Avail: <strong>{h.availableRooms}/{h.totalRooms}</strong></span>
                <span className="vq-badge bg-turquoise-500/15 text-turquoise-700 dark:text-turquoise-300">{h.occupancyPct}% occ</span>
              </div>
              <div className="mt-3 flex gap-1.5" onClick={(e) => e.stopPropagation()}>
                <button onClick={() => adjustPrice(h, -15)} className="vq-btn-secondary text-[11px] py-1 px-2 flex-1">-$15 Rate</button>
                <button onClick={() => adjustPrice(h, +15)} className="vq-btn-secondary text-[11px] py-1 px-2 flex-1">+$15 Rate</button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Room Status Board */}
      <div className="vq-card p-5">
        <h3 className="font-bold text-navy-900 dark:text-white mb-3">
          Room Inventory Board — {hotels.find((h) => h.id === selectedHotelId)?.name || 'Select property'}
        </h3>
        {rooms.length === 0 ? (
          <p className="text-sm text-slate-500">No individual rooms mapped for this property yet. Use the portfolio rate controls above.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {rooms.map((r) => (
              <div key={r.id} className="rounded-xl border border-slate-200 dark:border-slate-700 p-3.5">
                <div className="flex justify-between items-center">
                  <span className="font-mono font-bold text-sm">#{r.roomNumber}</span>
                  <StatusBadge status={r.availabilityStatus} />
                </div>
                <p className="text-xs font-semibold mt-1">{r.roomType} · Cap {r.capacity} · {format(r.priceUsd)}</p>
                <p className="text-[11px] text-slate-500 truncate">{r.amenities}</p>
                <div className="mt-2.5 flex gap-1">
                  {['AVAILABLE', 'OCCUPIED', 'MAINTENANCE'].map((st) => (
                    <button key={st} onClick={() => updateRoom(r.id, st)} className="text-[10px] font-semibold px-2 py-1 rounded bg-slate-100 dark:bg-navy-800 hover:bg-ocean-600 hover:text-white transition">
                      {st.slice(0, 5)}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Check-in / Check-out Queue */}
      <div className="vq-card p-5">
        <h3 className="font-bold text-navy-900 dark:text-white flex items-center gap-2 mb-3">
          <CheckSquare className="h-4 w-4 text-teal-500" /> Guest Check-In / Check-Out Queue
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs uppercase text-slate-500 border-b border-slate-200 dark:border-slate-700">
              <tr><th className="py-2 pr-3">Guest</th><th className="py-2 pr-3">Booking</th><th className="py-2 pr-3">Dates</th><th className="py-2 pr-3">Status</th><th className="py-2 text-right">Workflow</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {bookings.slice(0, 8).map((b) => (
                <tr key={b.id}>
                  <td className="py-2.5 pr-3 font-medium">{b.customerName}</td>
                  <td className="py-2.5 pr-3 text-xs">{b.itemTitle}</td>
                  <td className="py-2.5 pr-3 text-xs text-slate-500">{b.startDate} → {b.endDate}</td>
                  <td className="py-2.5 pr-3"><StatusBadge status={b.status} /></td>
                  <td className="py-2.5 text-right space-x-1.5">
                    {b.status === 'CONFIRMED' && (
                      <button onClick={() => updateBookingStatus(b.id, 'CHECKED_IN')} className="text-xs font-semibold text-ocean-600 hover:underline">Check In</button>
                    )}
                    {b.status === 'CHECKED_IN' && (
                      <button onClick={() => updateBookingStatus(b.id, 'COMPLETED')} className="text-xs font-semibold text-emerald-600 hover:underline">Check Out</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
